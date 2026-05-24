/**
 * API Route: /api/documents/generate
 * POST endpoint pour générer un document avec variables
 * 
 * Localisation: app/api/documents/generate/route.js
 */

import { createClient } from '@supabase/supabase-js';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * POST /api/documents/generate
 * Génère un document à partir d'un template et de variables
 * 
 * Body:
 * {
 *   templateKey: string - Clé du template
 *   variables: object - Variables à remplacer
 *   documentName: string - Nom du document à générer
 * }
 */
export async function POST(request) {
  try {
    const { templateKey, variables, documentName } = await request.json();

    // Validation
    if (!templateKey || !variables || !documentName) {
      return Response.json(
        { message: 'Paramètres manquants: templateKey, variables, documentName' },
        { status: 400 }
      );
    }

    // 1. Charger le template depuis Supabase
    const { data: template, error: templateError } = await supabase
      .from('document_templates')
      .select('*')
      .eq('template_key', templateKey)
      .single();

    if (templateError || !template) {
      return Response.json(
        { message: `Template ${templateKey} non trouvé` },
        { status: 404 }
      );
    }

    // 2. Convertir le buffer BYTEA en Buffer Node.js
    let templateBuffer;
    if (typeof template.template_file === 'string') {
      // Si c'est une chaîne base64 depuis Supabase
      templateBuffer = Buffer.from(template.template_file, 'base64');
    } else {
      // Si c'est déjà un Buffer
      templateBuffer = Buffer.from(template.template_file);
    }

    // 3. Créer un objet ZIP et docx-templater
    let zip, doc;
    try {
      zip = new PizZip(templateBuffer);
      doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
        nullGetter: (part) => {
          // Comportement pour les variables manquantes
          return part.value || '';
        }
      });
    } catch (error) {
      return Response.json(
        { message: `Erreur lors de la lecture du template: ${error.message}` },
        { status: 500 }
      );
    }

    // 4. Remplacer les variables
    try {
      // Préparer les données (gérer les variables imbriquées)
      const preparedData = flattenVariables(variables);
      doc.setData(preparedData);
      doc.render();
    } catch (error) {
      return Response.json(
        { 
          message: `Erreur lors du remplissage du document: ${error.message}`,
          details: error.properties || {}
        },
        { status: 400 }
      );
    }

    // 5. Générer le fichier
    let generatedBuffer;
    try {
      generatedBuffer = doc.getZip().generate({ type: 'nodebuffer' });
    } catch (error) {
      return Response.json(
        { message: `Erreur lors de la génération du fichier: ${error.message}` },
        { status: 500 }
      );
    }

    // 6. Sauvegarder dans Supabase (optionnel, pour historique)
    const userId = request.headers.get('x-user-id'); // À obtenir depuis auth
    if (userId) {
      const { error: saveError } = await supabase
        .from('generated_documents')
        .insert({
          template_id: template.id,
          template_key: templateKey,
          document_name: documentName,
          generated_file: generatedBuffer.toString('base64'),
          variables_used: variables,
          created_by: userId
        });

      if (saveError) {
        console.error('Erreur lors de la sauvegarde du document:', saveError);
        // Ne pas interrompre si la sauvegarde échoue
      }
    }

    // 7. Retourner le fichier généré
    return Response.json({
      success: true,
      documentName: documentName,
      fileName: `${documentName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.docx`,
      buffer: generatedBuffer.toString('base64'),
      contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

  } catch (error) {
    console.error('Erreur non gérée:', error);
    return Response.json(
      { message: 'Erreur interne du serveur', error: error.message },
      { status: 500 }
    );
  }
}

/**
 * Fonction utilitaire pour aplatir les variables imbriquées
 * Ex: { mandant: { nom: 'MANSOURI' } } => { 'mandant.nom': 'MANSOURI' }
 */
function flattenVariables(obj, prefix = '') {
  const flattened = {};

  for (const key in obj) {
    const value = obj[key];
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (value === null || value === undefined) {
      flattened[fullKey] = '';
    } else if (typeof value === 'object' && !Array.isArray(value)) {
      // Récursivement aplatir les objets imbriqués
      Object.assign(flattened, flattenVariables(value, fullKey));
    } else if (Array.isArray(value)) {
      flattened[fullKey] = value;
    } else {
      flattened[fullKey] = String(value);
    }
  }

  return flattened;
}

// ============================================
// ALTERNATIVE: Utiliser avec le backend Node.js
// ============================================

/**
 * Si vous préférez utiliser un backend Node.js séparé:
 * 
 * 1. Créer un endpoint Express:
 * 
 * app.post('/api/documents/generate', async (req, res) => {
 *   const { templateKey, variables, documentName } = req.body;
 *   const templateManager = new TemplateManager();
 *   
 *   try {
 *     const result = await templateManager.generateDocument(
 *       templateKey,
 *       variables,
 *       documentName
 *     );
 *     res.json(result);
 *   } catch (error) {
 *     res.status(400).json({ error: error.message });
 *   }
 * });
 * 
 * 2. Appeler depuis le frontend (même code)
 */
