/**
 * Template Manager pour CCME Manager
 * Intègre les documents avec variables remplaçables
 * Utilise: Supabase JS client, adm-zip, PizZip pour manipulation .docx
 */

import { createClient } from '@supabase/supabase-js';
import JSZip from 'adm-zip';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import fs from 'fs';
import path from 'path';

// Configuration
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// ============================================
// STRUCTURE DES TEMPLATES DANS SUPABASE
// ============================================

/**
 * Table: document_templates
 * Colonnes:
 * - id (uuid, pk)
 * - template_key (text) - ex: "PROCURATION_SPECIALE"
 * - category (text) - ex: "Procurations & Mandats"
 * - template_name (text) - nom humain
 * - template_file (bytea) - fichier .docx binaire
 * - variables (jsonb) - structure des variables requises
 * - is_dgi_official (boolean) - si c'est un formulaire DGI (ne pas modifier)
 * - created_at (timestamp)
 * - updated_at (timestamp)
 */

// ============================================
// MIGRATION SQL POUR SUPABASE
// ============================================

const createTablesSQL = `
-- Table des templates de document
CREATE TABLE IF NOT EXISTS document_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  template_name TEXT NOT NULL,
  description TEXT,
  template_file BYTEA NOT NULL,
  variables JSONB NOT NULL,
  is_dgi_official BOOLEAN DEFAULT FALSE,
  sections TEXT[] NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Table des documents générés
CREATE TABLE IF NOT EXISTS generated_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID NOT NULL REFERENCES document_templates(id) ON DELETE CASCADE,
  template_key TEXT NOT NULL,
  document_name TEXT NOT NULL,
  generated_file BYTEA NOT NULL,
  variables_used JSONB NOT NULL,
  status TEXT DEFAULT 'draft', -- draft, completed, archived
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Index pour performances
CREATE INDEX idx_templates_category ON document_templates(category);
CREATE INDEX idx_templates_key ON document_templates(template_key);
CREATE INDEX idx_generated_template ON generated_documents(template_id);
CREATE INDEX idx_generated_status ON generated_documents(status);

-- Permissions RLS
ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_documents ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "templates_read_policy" ON document_templates
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "templates_write_policy" ON document_templates
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND auth.role() = 'authenticated');

CREATE POLICY "generated_docs_read_policy" ON generated_documents
  FOR SELECT USING (auth.uid() = created_by OR auth.role() = 'authenticated');

CREATE POLICY "generated_docs_write_policy" ON generated_documents
  FOR INSERT WITH CHECK (auth.uid() = created_by);
`;

// ============================================
// CLASSE TEMPLATE MANAGER
// ============================================

class TemplateManager {
  /**
   * Charger un template depuis Supabase
   */
  async loadTemplate(templateKey) {
    try {
      const { data, error } = await supabase
        .from('document_templates')
        .select('*')
        .eq('template_key', templateKey)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error(`Erreur lors du chargement du template ${templateKey}:`, error);
      throw error;
    }
  }

  /**
   * Générer un document avec variables
   * @param templateKey - Clé du template
   * @param variables - Objet avec les variables à remplacer
   * @param documentName - Nom du document généré
   */
  async generateDocument(templateKey, variables, documentName) {
    try {
      // 1. Charger le template
      const template = await this.loadTemplate(templateKey);
      
      if (!template) {
        throw new Error(`Template ${templateKey} non trouvé`);
      }

      // 2. Valider les variables requises
      this.validateVariables(template.variables, variables);

      // 3. Convertir le buffer BYTEA en objet manipulable
      const templateBuffer = Buffer.from(template.template_file, 'base64');
      const zip = new PizZip(templateBuffer);
      const doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true
      });

      // 4. Remplacer les variables
      doc.setData(variables);
      
      try {
        doc.render();
      } catch (error) {
        console.error('Erreur lors du rendu du document:', error);
        throw new Error(`Erreur lors du remplissage du document: ${error.message}`);
      }

      // 5. Générer le fichier
      const generatedBuffer = doc.getZip().generate({ type: 'nodebuffer' });

      // 6. Sauvegarder dans Supabase
      const { data: generated, error: saveError } = await supabase
        .from('generated_documents')
        .insert({
          template_id: template.id,
          template_key: templateKey,
          document_name: documentName,
          generated_file: generatedBuffer.toString('base64'),
          variables_used: variables,
          created_by: (await supabase.auth.getUser()).data.user.id
        })
        .select()
        .single();

      if (saveError) throw saveError;

      return {
        success: true,
        documentId: generated.id,
        documentName: documentName,
        fileName: `${documentName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.docx`,
        buffer: generatedBuffer
      };
    } catch (error) {
      console.error('Erreur lors de la génération du document:', error);
      throw error;
    }
  }

  /**
   * Télécharger un fichier template dans Supabase
   */
  async uploadTemplate(templateKey, filePath, metadata) {
    try {
      // Lire le fichier
      const fileBuffer = fs.readFileSync(filePath);

      // Sauvegarder dans Supabase
      const { data, error } = await supabase
        .from('document_templates')
        .insert({
          template_key: templateKey,
          category: metadata.category,
          template_name: metadata.template_name,
          description: metadata.description,
          template_file: fileBuffer.toString('base64'),
          variables: metadata.variables,
          is_dgi_official: metadata.is_dgi_official || false,
          sections: metadata.sections || []
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        templateId: data.id,
        message: `Template ${templateKey} uploadé avec succès`
      };
    } catch (error) {
      console.error(`Erreur lors de l'upload du template ${templateKey}:`, error);
      throw error;
    }
  }

  /**
   * Valider que toutes les variables requises sont fournies
   */
  validateVariables(requiredVariables, providedVariables) {
    const flattenVariables = (obj, prefix = '') => {
      const flat = {};
      for (const key in obj) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        if (typeof obj[key] === 'object' && !Array.isArray(obj[key])) {
          Object.assign(flat, flattenVariables(obj[key], fullKey));
        } else {
          flat[fullKey] = true;
        }
      }
      return flat;
    };

    const required = flattenVariables(requiredVariables);
    const provided = flattenVariables(providedVariables);

    const missing = [];
    for (const key in required) {
      if (!provided[key]) {
        missing.push(key);
      }
    }

    if (missing.length > 0) {
      throw new Error(`Variables manquantes: ${missing.join(', ')}`);
    }
  }

  /**
   * Lister tous les templates disponibles
   */
  async listTemplates(category = null) {
    try {
      let query = supabase.from('document_templates').select('*');
      
      if (category) {
        query = query.eq('category', category);
      }

      const { data, error } = await query;
      if (error) throw error;

      return data.map(template => ({
        key: template.template_key,
        name: template.template_name,
        category: template.category,
        description: template.description,
        isDGIOfficial: template.is_dgi_official,
        variablesCount: Object.keys(template.variables).length
      }));
    } catch (error) {
      console.error('Erreur lors de la lecture des templates:', error);
      throw error;
    }
  }

  /**
   * Obtenir les détails d'un template
   */
  async getTemplateDetails(templateKey) {
    try {
      const { data, error } = await supabase
        .from('document_templates')
        .select('*')
        .eq('template_key', templateKey)
        .single();

      if (error) throw error;

      return {
        key: data.template_key,
        name: data.template_name,
        category: data.category,
        description: data.description,
        isDGIOfficial: data.is_dgi_official,
        sections: data.sections,
        variables: data.variables,
        requiredVariables: this.extractRequiredVariables(data.variables)
      };
    } catch (error) {
      console.error(`Erreur lors de la récupération des détails du template:`, error);
      throw error;
    }
  }

  /**
   * Extraire les noms de variables d'un objet imbriqué
   */
  extractRequiredVariables(obj, prefix = '') {
    const vars = [];
    for (const key in obj) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (typeof obj[key] === 'object' && !Array.isArray(obj[key])) {
        vars.push(...this.extractRequiredVariables(obj[key], fullKey));
      } else {
        vars.push(fullKey);
      }
    }
    return vars;
  }

  /**
   * Archiver un document généré
   */
  async archiveDocument(documentId) {
    try {
      const { error } = await supabase
        .from('generated_documents')
        .update({ status: 'archived' })
        .eq('id', documentId);

      if (error) throw error;

      return { success: true, message: 'Document archivé' };
    } catch (error) {
      console.error('Erreur lors de l\'archivage du document:', error);
      throw error;
    }
  }
}

// ============================================
// EXEMPLE D'UTILISATION
// ============================================

async function exampleUsage() {
  const templateManager = new TemplateManager();

  try {
    // 1. Lister les templates disponibles
    console.log('=== Templates disponibles ===');
    const templates = await templateManager.listTemplates();
    console.log(templates);

    // 2. Générer un document - PROCURATION
    console.log('\n=== Génération d\'une procuration ===');
    const procurationResult = await templateManager.generateDocument(
      'PROCURATION_SPECIALE',
      {
        mandant: {
          nom: 'MANSOURI',
          prenom: 'Achraf',
          nationalite: 'Marocaine',
          date_naissance: '06/08/1990',
          cin: 'T228095',
          adresse: 'HAY RAHRAH COMP MESNANA GOLF IMM 46 ET 1 N° 218- TANGER'
        },
        fiduciaire: {
          denomination: 'CONSULTING MAGHREB EXPERTISE',
          statut_juridique: 'SARL-AU'
        },
        societe: {
          nom: 'A & J HOSPITALITY',
          statut_juridique: 'SARL'
        }
      },
      'Procuration_A&J_MANSOURI_2026'
    );

    console.log('Document généré:', procurationResult);

    // 3. Générer un document - CONTRAT DE BAIL
    console.log('\n=== Génération d\'un contrat de bail commercial ===');
    const bailResult = await templateManager.generateDocument(
      'CONTRAT_BAIL_COMMERCIAL',
      {
        bailleur: {
          nom: 'CHATBI',
          prenom: 'Asma',
          nationalite: 'Marocaine',
          date_naissance: '25/06/1990',
          cin: 'S675026',
          adresse: 'COMP MESNANA GOLF IMM 46 ET 1 N° 218- TANGER'
        },
        preneur: {
          denomination: 'A & J HOSPITALITY',
          statut_juridique: 'SARL',
          capital: '100.000,00',
          adresse: 'LOCAL COMMERCIAL N°66 -66A, RDC ET MEZZANINE, IMMEUBLE 102, MESNANA GOLF TRANCHE 14 - TANGER',
          representant_nom: 'MANSOURI',
          representant_prenom: 'Achraf',
          representant_nationalite: 'Marocaine',
          representant_cin: 'T228095',
          representant_adresse: 'HAY RAHRAH COMP MESNANA GOLF IMM 46 ET 1 N° 218- TANGER'
        },
        caution: {
          nom: 'MANSOURI',
          prenom: 'Achraf',
          nationalite: 'Marocaine',
          date_naissance: '06/08/1990',
          cin: 'T228095',
          adresse: 'HAY RAHRAH COMP MESNANA GOLF IMM 46 ET 1 N° 218- TANGER'
        },
        immeuble: {
          titre_foncier: '262.882/06',
          adresse: 'LOCAL COMMERCIAL N°66 -66A, RDC ET MEZZANINE, IMMEUBLE 102, MESNANA GOLF TRANCHE 14 - TANGER',
          designation_locale: 'Local commercial'
        },
        activite: {
          type: 'commercial',
          designation: 'exploitation de restaurants, snacks, pizzerias, cafés, pâtisseries et boulangeries'
        },
        loyer: {
          montant_mensuel: '3500,00',
          devise: 'DH',
          tsc_pourcentage: '10,50',
          tsc_montant: '367,50',
          montant_total: '3867,50',
          modalites_paiement: 'Virement bancaire'
        },
        revision: {
          pourcentage: '10',
          periode_ans: '3'
        },
        duree: {
          nombre_ans: '2',
          date_debut: '01/06/2026',
          date_fin: '31/05/2028'
        },
        depot_garantie: {
          montant: '3867,50',
          calcul: 'un mois de loyer toutes taxes et charges comprises'
        }
      },
      'Bail_Commercial_AJ_CHATBI_2026'
    );

    console.log('Document généré:', bailResult);

  } catch (error) {
    console.error('Erreur:', error.message);
  }
}

// Export pour utilisation dans d'autres modules
export { TemplateManager, createTablesSQL };

// Exécuter l'exemple si c'est le fichier principal
if (import.meta.url === `file://${process.argv[1]}`) {
  exampleUsage();
}
