# Guide d'Implémentation : Gestionnaire de Templates CCME Manager

## 📋 Vue d'ensemble

Système complet de gestion de documents avec variables pour votre application CCME Manager. Intègre 6 templates majeurs adaptés à votre cabinet d'expertise comptable.

---

## 📁 Structure des fichiers

```
your-project/
├── app/
│   ├── api/
│   │   └── documents/
│   │       ├── generate/
│   │       │   └── route.js          # API pour générer les documents
│   │       ├── list/
│   │       │   └── route.js          # API pour lister les templates
│   │       └── upload/
│   │           └── route.js          # API pour uploader des templates
│   └── admin/
│       └── templates/
│           └── page.jsx              # Page d'administration des templates
│
├── components/
│   └── TemplateManager.jsx            # Composant principal de gestion
│
├── lib/
│   ├── supabase.js                   # Client Supabase
│   └── template-manager.js           # Classe de gestion (côté serveur)
│
└── scripts/
    └── setup-templates.js            # Script d'initialisation
```

---

## 🔧 Étapes d'installation

### 1. Dépendances

```bash
npm install @supabase/supabase-js pizzip docxtemplater adm-zip
```

### 2. Variables d'environnement (.env.local)

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Configuration Supabase

Exécuter les migrations SQL (voir ci-dessous).

### 4. Uploader les templates

Les 6 fichiers .docx originaux doivent être uploadés dans Supabase.

---

## 🗄️ Schéma Supabase

### Table: `document_templates`

```sql
CREATE TABLE document_templates (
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
```

### Table: `generated_documents`

```sql
CREATE TABLE generated_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID NOT NULL REFERENCES document_templates(id),
  template_key TEXT NOT NULL,
  document_name TEXT NOT NULL,
  generated_file BYTEA NOT NULL,
  variables_used JSONB NOT NULL,
  status TEXT DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);
```

### Index et Policies

```sql
-- Index
CREATE INDEX idx_templates_category ON document_templates(category);
CREATE INDEX idx_templates_key ON document_templates(template_key);
CREATE INDEX idx_generated_template ON generated_documents(template_id);
CREATE INDEX idx_generated_status ON generated_documents(status);

-- RLS
ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "templates_read" ON document_templates
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "generated_read" ON generated_documents
  FOR SELECT USING (auth.uid() = created_by OR auth.role() = 'authenticated');

CREATE POLICY "generated_write" ON generated_documents
  FOR INSERT WITH CHECK (auth.uid() = created_by);
```

---

## 📄 Templates implémentés

### 1. PROCURATION_SPECIALE
- **Catégorie**: Procurations & Mandats
- **Variables clés**: mandant, fiduciaire, societe
- **Type DGI**: Non

### 2. CONTRAT_DOMICILIATION
- **Catégorie**: Contrats commerciaux
- **Variables clés**: domiciliataire, domicilie, contrat (loyer, durée)
- **Type DGI**: Non

### 3. CONTRAT_BAIL_COMMERCIAL
- **Catégorie**: Contrats commerciaux
- **Variables clés**: bailleur, preneur, caution, immeuble, loyer, duree
- **Type DGI**: Non

### 4. DEMANDE_INSCRIPTION_TP (AAC050B)
- **Catégorie**: Formulaires DGI
- **Variables clés**: identification, objet_demande
- **Type DGI**: OUI ⚠️ **Préserver la mise en page officielle**
- **Note**: Formulaire officiel - mise en page DGI conservée

### 5. DECLARATION_EXISTENCE (ADM050)
- **Catégorie**: Formulaires DGI
- **Variables clés**: contribuable, regime_imposition, dirigeants
- **Type DGI**: OUI ⚠️ **Préserver la mise en page officielle**
- **Note**: Formulaire officiel - mise en page DGI conservée

### 6. DEMANDE_INSCRIPTION_ADHESION
- **Catégorie**: Formulaires administratifs
- **Variables clés**: entreprise, associes_gerants, contact
- **Type DGI**: Non

---

## 💻 Utilisation

### Mode développement (côté client)

```jsx
// Dans votre composant React
import TemplateManager from '@/components/TemplateManager';

export default function Page() {
  return <TemplateManager />;
}
```

### Mode avancé (côté serveur)

```javascript
import { TemplateManager } from '@/lib/template-manager.js';

const manager = new TemplateManager();

// Générer un document
const result = await manager.generateDocument(
  'PROCURATION_SPECIALE',
  {
    mandant: {
      nom: 'MANSOURI',
      prenom: 'Achraf',
      // ... autres variables
    }
  },
  'Procuration_Mansouri_2026'
);

// Télécharger le fichier
response.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
response.setHeader('Content-Disposition', `attachment; filename="${result.fileName}"`);
response.send(result.buffer);
```

---

## 🔄 Flux d'utilisation complet

```
1. USER SELECTS TEMPLATE
   ↓
2. FORM FIELDS POPULATE (basé sur variables requises)
   ↓
3. USER FILLS IN VARIABLES
   ↓
4. USER CLICKS "GENERATE" BUTTON
   ↓
5. API POST /api/documents/generate
   ├─ Load template from Supabase
   ├─ Replace variables using PizZip + Docxtemplater
   ├─ Generate .docx file
   ├─ Save to generated_documents table
   └─ Return buffer
   ↓
6. CLIENT DOWNLOADS FILE
   ↓
7. DOCUMENT SAVED IN HISTORY
```

---

## ⚠️ Points importants

### Formulaires DGI
Les formulaires AAC050B et ADM050 doivent **conserver exactement** la mise en page officielle DGI. 

**Stratégie**:
1. ✅ Utiliser les fichiers .docx originaux sans modification structurelle
2. ✅ Remplacer UNIQUEMENT les données des champs
3. ✅ Conserver tous les cadres, tableaux, zones grises officielles
4. ❌ NE PAS modifier la mise en page

### Variables imbriquées
Les variables suivent une structure imbriquée qui est aplatie avant remplissage:

```javascript
// Structure originale
{
  mandant: {
    nom: 'MANSOURI',
    prenom: 'Achraf'
  }
}

// Applatie pour docxtemplater
{
  'mandant.nom': 'MANSOURI',
  'mandant.prenom': 'Achraf'
}
```

### Gestion des erreurs
- Variables manquantes: affichent une erreur
- Template non trouvé: erreur 404
- Erreur de rendu: détails de la variable problématique

---

## 🚀 Déploiement

### 1. Préparer les templates

```bash
# Exporter les fichiers .docx depuis Word
# Assurer que tous les champs sont correctement nommés
# Tester chaque template avec des données de test
```

### 2. Script d'initialisation

```javascript
// scripts/setup-templates.js
import { TemplateManager } from '@/lib/template-manager';

async function setupTemplates() {
  const manager = new TemplateManager();

  const templates = [
    {
      key: 'PROCURATION_SPECIALE',
      filePath: './templates/procuration.docx',
      metadata: { /* ... */ }
    },
    // ... autres templates
  ];

  for (const template of templates) {
    await manager.uploadTemplate(template.key, template.filePath, template.metadata);
  }
}

setupTemplates();
```

### 3. Exécuter

```bash
npm run setup-templates
```

---

## 📊 Statistiques et suivi

### Requête pour voir les documents générés

```sql
SELECT 
  d.document_name,
  t.template_name,
  d.created_at,
  COUNT(*) as count
FROM generated_documents d
JOIN document_templates t ON d.template_id = t.id
GROUP BY d.document_name, t.template_name, d.created_at
ORDER BY d.created_at DESC;
```

### API pour lister les templates

```javascript
// GET /api/documents/list?category=Procurations%20&%20Mandats
// Retourne tous les templates d'une catégorie
```

---

## 🔐 Sécurité

- ✅ RLS (Row Level Security) activé sur Supabase
- ✅ Authentification requise pour générer
- ✅ Historique complet des documents générés
- ✅ Variables utilisées sauvegardées pour audit

---

## 📝 Notes d'implémentation

### Choix technologiques

**PizZip + Docxtemplater** plutôt que **docx library**:
- ✅ Meilleure gestion des variables complexes
- ✅ Support des images
- ✅ Moins de limitations sur la structure

**Supabase JS Client** plutôt que **ORM**:
- ✅ Contrôle fins du stockage BYTEA
- ✅ Flexibilité pour JSONB
- ✅ Pas de dépendance Prisma requise

**Variables imbriquées**:
- ✅ Structure plus claire pour l'utilisateur
- ✅ Validation facile
- ✅ Support des sections logiques

---

## ✅ Checklist de déploiement

- [ ] Migrations SQL exécutées
- [ ] Dépendances installées
- [ ] Variables d'environnement configurées
- [ ] Templates originaux (.docx) préparés
- [ ] Script d'upload des templates exécuté
- [ ] API route testée
- [ ] Composant React intégré
- [ ] Tests avec données réelles effectués
- [ ] Formulaires DGI vérifiés pour mise en page
- [ ] Documentation partagée avec l'équipe

---

## 🆘 Dépannage

### Erreur: "Template not found"
→ Vérifier que l'upload du template s'est bien effectué

### Erreur: "Missing variables"
→ Vérifier les noms des variables dans le formulaire

### Document généré avec variables non remplacées
→ Assurez-vous que les noms de variables dans le .docx correspondent exactement

### Performance lente pour gros fichiers
→ Envisager une file d'attente pour la génération asynchrone

---

## 📞 Support

Pour toute question spécifique à votre implémentation, consultez:
1. La documentation Supabase
2. La documentation docxtemplater
3. Les exemples dans ce guide

---

**Créé pour**: Consulting Maghreb Expertise (CCME)  
**Date**: 2026  
**Version**: 1.0
