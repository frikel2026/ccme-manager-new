# Checklist pré-production — CCME Manager (templates & documents)

## Environnement

- [ ] `.env.local` configuré en staging (pas de clés prod en local)
- [ ] `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` valides
- [ ] `SUPABASE_SERVICE_ROLE_KEY` **uniquement** sur le serveur (Vercel/hosting), jamais `NEXT_PUBLIC_`
- [ ] `NEXT_PUBLIC_APP_URL` pointe vers l’URL de déploiement

## Supabase

- [ ] Script `supabase/001_document_templates_schema.sql` exécuté
- [ ] `scripts/verify-supabase.sql` exécuté — RLS `true` sur toutes les tables
- [ ] Au moins un utilisateur `profiles.role` = `admin` ou `staff`
- [ ] `organization_id` aligné entre profil et seed
- [ ] Seed : 8 modèles `tpl-*` visibles dans `document_templates_list`

## Tests automatisés

- [ ] `npm run test:unit` — Jest `template-manager` OK
- [ ] `npm run build` — sans erreur
- [ ] `npm run test:e2e` — avec `E2E_USER_EMAIL` / `E2E_USER_PASSWORD`
- [ ] `.\scripts\test-dev.ps1` — pipeline local OK

## UI TemplateManager

- [ ] `/admin/login` — connexion staff
- [ ] `/admin/templates` — liste des modèles
- [ ] Import `.docx` < 5 Mo
- [ ] Bouton « Générer test » → message succès

## API

- [ ] `POST /api/documents/generate` — 401 sans token
- [ ] `POST /api/documents/generate` — 200 avec token staff
- [ ] `GET /api/documents/download?id=` — fichier téléchargé
- [ ] Historique dans `generated_documents` + `variables_snapshot`

## Sécurité

- [ ] Client non-staff ne peut pas générer (403)
- [ ] RLS : un utilisateur ne voit pas les docs d’une autre `organization_id`
- [ ] Audit : entrées dans `audit_log` après insert/update template

## Performance

- [ ] Fichiers > 5 Mo rejetés (API + contrainte SQL)
- [ ] Listes admin via vues `*_list` (sans BYTEA)

## Documentation / déploiement

- [ ] Variables d’env documentées (`.env.example`)
- [ ] Migration DOCX réelle (docxtemplater) planifiée si passthrough insuffisant
- [ ] Backup Supabase activé
