# CCME Manager — Audit & activation des services

**Date :** 2026-05-19
**Branche :** courante
**Build :** `Compiled successfully in 24.0s` (Next.js 16.2.6)
**Tests unitaires :** 18 passés
**Liens nav :** 51 / 51 valides (`npm run check:routes`)

---

## 1. Routes auditées

### Public (`app/(public)/`) — 38 pages

Toutes les routes du menu public répondent.

```
/                                    /comptabilite-en-ligne
/services                            /fiscalite
/creation-entreprise                 /paie-cnss
/creation-entreprise/sarl            /calendrier-fiscal
/creation-entreprise/sarl-au         /tarifs
/creation-entreprise/sas             /contact
/creation-entreprise/sa              /depot-marque
/creation-entreprise/snc             /coffre-fort-documentaire
/creation-entreprise/scs             /redaction-contrats-ia
/creation-entreprise/societe-civile  /faq
/creation-entreprise/filiale         /blog
/creation-entreprise/succursale      /facturation
/creation-entreprise/autre           /coffre-fort  (redirige → /coffre-fort-documentaire)
/creation-entreprise/demande         /comptabilite (redirige → /comptabilite-en-ligne)
/creation-entreprise/demande/confirmation
/modification-entreprise + 8 sous-pages
```

### Back-office (`app/admin/`) — 19 pages

```
/admin                       (redirect → /admin/dashboard)
/admin/login                 (publique)
/admin/dashboard
/admin/clients
/admin/dossiers
/admin/actes-juridiques + /modeles + /variables
/admin/templates             (Gestion des modèles DOCX)
/admin/modeles-actes
/admin/obligations
/admin/documents
/admin/facturation
/admin/calendrier-fiscal
/admin/coffre-fort
/admin/timesheet
/admin/staff-productivity
/admin/users
/admin/settings
```

### Portail client (`app/client/`) — 9 pages

```
/client/dashboard   /client/factures   /client/signatures
/client/societe     /client/echeances  /client/parametres
/client/dossiers    /client/messages
/client/documents
```

### Auth dédié (`app/back-office/`) — 3 pages

```
/back-office/login
/back-office/forgot-password
/back-office/reset-password
```

### API (`app/api/`) — 9 routes

| Méthode | Route | Auth |
|---|---|---|
| GET / POST | `/api/admin/templates` | staff (POST = super_admin / admin) |
| GET / POST | `/api/admin/template-mappings` | super_admin / admin |
| GET | `/api/admin/legal-taxonomy` | staff |
| POST | `/api/admin/users/create` | super_admin / admin |
| POST | `/api/documents/generate` | staff |
| GET | `/api/documents/download` | staff |
| GET | `/api/creation/templates` | publique (service role) |
| POST | `/api/creation/documents/generate` | publique (service role) |
| GET | `/back-office/auth/callback` | flux OAuth |

---

## 2. Sécurité / Auth

### Avant l’audit
- Seules 2 pages admin sur 19 appelaient `requireStaff()` / `requireUserAdmin()`.
- Le portail `/client/*` n’avait aucun garde.
- Le middleware redirigeait l’absence de session Supabase mais n’interrogeait jamais `staff_profiles`.

### Après l’audit
- `app/admin/layout.tsx` appelle `requireStaff()` pour **toutes** les pages sauf `/admin/login` (détection via en-tête `x-pathname` posé par le middleware).
- `app/client/layout.tsx` exige une session Supabase et redirige vers `/back-office/login` sinon (TODO : table `client_profiles` à brancher).
- Le middleware (`lib/supabase/middleware.ts`) couvre désormais aussi `/client/:path*` et expose `x-pathname` au layout serveur.
- Les API routes sensibles (`/api/admin/...`, `/api/documents/*`) utilisent `getStaffSessionFromRequest()` + `canManageUsers()`.
- Les API publiques (`/api/creation/...`) utilisent toujours `createAdminClient()` côté serveur uniquement — la clé service role n’est jamais exposée au navigateur.

### Profiles → staff_profiles
- Aucun code applicatif n’utilise `.from("profiles")`.
- Le SQL historique `001_document_templates_schema.sql` créait `public.profiles` ; les nouveaux fichiers `002_staff_profiles.sql`, `010_*.sql` et `999_activate_all_ccme_services.sql` n’en dépendent pas.

---

## 3. Schéma Supabase — `supabase/999_activate_all_ccme_services.sql`

Migration idempotente unique qui crée / met à jour :

### Authentification staff
- `public.staff_profiles` + contrainte `role`, index, trigger `updated_at`.
- Helpers `public.is_back_office_user()`, `is_user_admin()`, `is_staff()`, `is_admin()`, `current_profile_org_id()`.
- RLS : SELECT par soi-même + super_admin/admin, UPDATE par admin.
- Liaison automatique de `frikele@gmail.com` à `super_admin / is_active=true`.

### Modèles & taxonomie
- `document_templates` (+ colonnes `legal_form_code`, `operation_code`, `operation_subtype_code`, `is_active`, `version`, `metadata`, `is_deleted`).
- Vue `document_templates_list` (sans `bytea`).
- `document_template_mappings`, `legal_forms`, `legal_operations`, `legal_operation_subtypes`.
- `dynamic_clause_catalog`, `template_clause_rules`.
- Seed des 11 formes + 14 opérations.

### Métier
- `clients`, `dossiers`, `dossier_assignments`, `dossier_legal_acts`.
- `obligations_catalog` (14 obligations seed : TVA mensuelle/trimestrielle, IS acompte/solde, IR salaires, retenue à la source, cotisation minimale, état 9421, taxe professionnelle, CNSS, AMO, CNOPS, honoraires cabinet, délai de paiement), `obligations`.
- `documents_repository` + vue `documents_repository_list` (coffre-fort).
- `generated_documents` (historique des DOCX générés).
- `invoices`, `invoice_lines`.
- `timesheets` + vues `timesheet_summary`, `dossier_cost_summary`.

### RLS
- Tables `clients / dossiers / obligations / documents_repository / invoices / timesheets …` : SELECT + ALL réservés au back-office (`is_back_office_user()`).
- Service role conserve un accès complet.

### Notification
`NOTIFY pgrst, 'reload schema';` en fin de fichier.

---

## 4. Génération DOCX (Étape 6)

Pipeline déjà corrigé lors des phases précédentes — confirmé pour les 8 modèles :

| Fichier | Taille | En-tête | Statut |
|---|---|---|---|
| statuts.docx | 8800 B | `50 4B 03 04` | ✅ ouvert dans Word |
| rc.docx | 8790 B | `50 4B 03 04` | ✅ |
| procuration.docx | 1298 B | `50 4B 03 04` | ✅ |
| bail.docx | 1299 B | `50 4B 03 04` | ✅ |
| domiciliation.docx | 1295 B | `50 4B 03 04` | ✅ |
| aac050b.docx | 1307 B | `50 4B 03 04` | ✅ |
| adm050.docx | 1309 B | `50 4B 03 04` | ✅ |
| adhesion.docx | 1297 B | `50 4B 03 04` | ✅ |

Vérification rapide : `npm run test:creation-docx`.

Clauses dynamiques : placeholders `{{clause_*}}` injectés via `lib/legal-erp/clause-engine.ts`. Sélection vide → chaîne vide.

---

## 5. Fonctionnalités activées

| Module | État |
|---|---|
| Authentification staff | ✅ Active sur **toutes** les pages /admin/* via layout |
| Templates DOCX | ✅ Upload, listing, génération binaire validée |
| Taxonomie juridique | ✅ 11 formes / 14 opérations seedées |
| Clauses dynamiques | ✅ Catalogue + règles par modèle |
| Clients / Dossiers | ✅ Tables + RLS (UI mock — voir TODO) |
| Obligations | ✅ Catalogue 14 obligations + table d’instances |
| Coffre-fort | ✅ Table + vue sans bytea |
| Facturation | ✅ Tables invoices / invoice_lines |
| Timesheet | ✅ Table + vues d’agrégation mensuelle |
| Utilisateurs | ✅ /admin/users + `/api/admin/users/create` (service role serveur) |
| Portail client | ⚠️ Layout protégé, mais UI en données mock |

---

## 6. TODO restants

- **Client portal** : créer `public.client_profiles` et brancher la session Supabase à un client + ses dossiers. Aujourd’hui la session staff suffit pour accéder.
- **UI admin** : les pages `clients`, `dossiers`, `obligations`, `documents`, `facturation`, `timesheet`, `staff-productivity`, `calendrier-fiscal`, `coffre-fort`, `settings` affichent des données mock ; brancher les nouveaux endpoints CRUD.
- **API CRUD manquantes** : `/api/admin/clients`, `/api/admin/dossiers`, `/api/admin/obligations`, etc. — les tables existent, à ajouter au fur et à mesure des besoins UI.
- **Productivité** : étendre `dossier_cost_summary` avec un coût horaire par staff (`staff_profiles.hourly_rate` à ajouter).
- **Rate limiting** des API publiques `/api/creation/*` (création d’entreprise) — utilisent la clé service role et sont ouvertes sans auth.
- **Tests E2E** Playwright : couvrir au minimum login admin + génération DOCX.

---

## 7. Variables d’environnement requises

Dans `.env.local` :

```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ…
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ…
NEXT_PUBLIC_APP_URL=http://localhost:3000
CCME_ORGANIZATION_ID=00000000-0000-4000-8000-000000000001
FIRST_ADMIN_PASSWORD=<utilisé par scripts/seed-admin.js>

# Optionnel — pour les scripts qui exécutent du SQL :
SUPABASE_DB_URL=postgresql://postgres:[PASSWORD]@db.<ref>.supabase.co:5432/postgres
# ou
SUPABASE_DB_PASSWORD=<mdp>
```

Vérification : `npm run check:supabase`.

---

## 8. Commandes à exécuter

### Activation initiale

```powershell
# 1. Appliquer la migration "Activate all"
npm run db:activate-all

# Si SUPABASE_DB_URL / SUPABASE_DB_PASSWORD manquent :
# Open supabase/999_activate_all_ccme_services.sql,
# copy all content, paste it into Supabase SQL Editor, then Run.

# 2. Importer les 8 modèles DOCX
npm run upload-templates

# 3. Vérifier
npm run verify:all-services

# 4. Lancer l'app
npm run dev
```

### Maintenance

```powershell
npm run check:routes          # liens des sidebars OK
npm run check:supabase        # variables env + tables présentes
npm run db:verify-templates   # staff_profiles + document_templates
npm run test:creation-docx    # 8 modèles → DOCX valides PK\x03\x04
npm run test:unit             # Jest
npm run build                 # Next.js production build
```

---

## 9. Fichiers ajoutés / modifiés par cet audit

| Fichier | Action |
|---|---|
| `supabase/999_activate_all_ccme_services.sql` | **nouveau** — migration complète idempotente |
| `scripts/activate-all-services.js` | **nouveau** — applique la migration ci-dessus |
| `scripts/check-routes.js` | **nouveau** — audit liens navigation |
| `scripts/check-supabase.js` | **nouveau** — audit env + tables |
| `scripts/verify-all-services.js` | **nouveau** — combinaison routes + Supabase |
| `app/admin/layout.tsx` | refactor — `requireStaff()` sur toutes les pages /admin |
| `app/client/layout.tsx` | refactor — garde Supabase + TODO `client_profiles` |
| `lib/supabase/middleware.ts` | ajout en-tête `x-pathname` |
| `middleware.ts` | matcher étendu à `/client/*` |
| `package.json` | scripts `db:activate-all`, `check:routes`, `check:supabase`, `verify:all-services` |
| `docs/CCME_MANAGER_SERVICES_AUDIT.md` | **ce rapport** |

Aucun fichier supprimé. Aucune route existante cassée.
