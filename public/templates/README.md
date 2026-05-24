# Modèles documentaires CCME (fichiers statiques)

Placez ici les fichiers Word du cabinet. Ils sont servis à l’URL `/templates/<fichier>.docx`.

## Fichiers attendus

| Fichier | Usage | ERP ID |
|---------|--------|--------|
| `statuts.docx` | Statuts de constitution | `tpl-statuts` |
| `rc.docx` | Demande RC | `tpl-rc` |
| `procuration.docx` | Procuration spéciale | `tpl-procuration` |
| `domiciliation.docx` | Demande administrative / domiciliation | `tpl-demande` |
| `bail.docx` | Bail commercial (siège social) | `tpl-bail-commercial` |
| `aac050b.docx` | Formulaire DGI AAC 050b | `tpl-aac-50b` |
| `adm050.docx` | Formulaire DGI ADM 050 | `tpl-adm-50b` |
| `adhesion.docx` | Demande d’adhésion | `tpl-adhesion` |

## Générer les modèles (docx)

```powershell
npm install docx
npm run templates:create
# ou : node scripts/create-templates.js
```

Autres placeholders (PowerShell) :

```powershell
npm run templates:init
```

Remplacez ensuite chaque fichier par votre modèle Word réel (max 5 Mo pour Supabase).

## Import vers Supabase

```powershell
# 1. Créer les .docx locaux
npm run templates:create

# 2. Uploader (service role requis)
npm run upload-templates
```

Variables d’env dans `.env.local` : `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, optionnel `CCME_ORGANIZATION_ID`.
