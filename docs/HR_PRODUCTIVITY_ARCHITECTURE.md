# HR & Productivity Center — Architecture CCME Manager

## Vue d'ensemble

Le **Human Resources & Productivity Center** (`/admin/hr`) étend CCME Manager sans supprimer les modules existants (comptabilité, actes juridiques, GED, CRM clients/dossiers, échéances).

```
app/admin/hr/                    → 14 sections UI
app/api/admin/hr/                → API REST protégées staff
lib/hr/                          → Types, engines, permissions, data loaders
components/hr/                   → UI premium (dashboard, timer, kanban)
supabase/020_hr_productivity_center.sql
```

## Sections (14)

| # | Route | Tables principales |
|---|-------|-------------------|
| 1 | `/admin/hr/dashboard` | attendance, timesheets, hr_tasks, obligations |
| 2 | `/admin/hr/employees` | staff_profiles, employee_profiles |
| 3 | `/admin/hr/planning` | planning_slots |
| 4 | `/admin/hr/attendance` | attendance_records |
| 5 | `/admin/hr/timesheets` | timesheets, timesheet_sessions |
| 6 | `/admin/hr/tasks` | hr_tasks, hr_missions |
| 7 | `/admin/hr/analytics` | productivity_logs, employee_performance |
| 8 | `/admin/hr/assignments` | dossier_assignments, dossiers |
| 9 | `/admin/hr/payroll` | payroll_metrics |
| 10 | `/admin/hr/notifications` | hr_notifications |
| 11 | `/admin/hr/leaves` | leave_requests |
| 12 | `/admin/hr/costs` | timesheets + hourly_rate |
| 13 | `/admin/hr/reports` | vues agrégées + export |
| 14 | `/admin/hr/assistant` | AI insights (rule-based → LLM) |

## Schéma base de données

Migration : `supabase/020_hr_productivity_center.sql`

- **Extensions** : `staff_profiles` (department, hourly_rate, manager_id…)
- **employee_profiles** : contrat, CNSS, soldes congés, scores
- **attendance_records** : pointage, GPS, retards
- **timesheet_sessions** : chronomètre actif (start/pause/stop)
- **timesheets** (étendu) : mission_id, time_category, timer fields
- **hr_missions**, **hr_tasks** : workflow Kanban
- **planning_slots**, **leave_requests**, **payroll_metrics**
- **hr_notifications**, **hr_activity_logs**, **workload_snapshots**
- **Vues** : `employee_profitability_summary`, `hr_team_dashboard_stats`, `dossier_cost_summary` (coût réel)

Activation :

```powershell
npm run db:activate-hr
```

## API Routes

| Endpoint | Méthodes |
|----------|----------|
| `/api/admin/hr/dashboard` | GET |
| `/api/admin/hr/employees` | GET |
| `/api/admin/hr/attendance` | GET, POST |
| `/api/admin/hr/timesheets` | GET, POST |
| `/api/admin/hr/timesheets/sessions` | GET, POST (start/pause/stop) |
| `/api/admin/hr/tasks` | GET, POST |
| `/api/admin/hr/leaves` | GET, POST |
| `/api/admin/hr/ai-insights` | GET |

Auth : `getStaffSessionFromRequest()` — même modèle que comptabilité.

## Engines

| Engine | Fichier | Rôle |
|--------|---------|------|
| Productivity | `lib/hr/engines/productivity.ts` | Scores efficacité, présence, rentabilité |
| Timesheet | `lib/hr/engines/timesheet.ts` | Timer, durées, conversion heures |
| Cost | `lib/hr/engines/cost.ts` | Coût dossier / collaborateur, marges |
| AI Insights | `lib/hr/engines/ai-insights.ts` | Alertes surcharge, retards, redistribution |

## State management

- **Zustand** : `lib/hr/stores/timesheet-timer.ts` — session chronomètre côté client
- **Server Components** : pages dashboard, employees (Supabase admin)
- **Client** : timer, analytics charts, assistant panel

## RBAC

`lib/hr/permissions.ts` — matrice par rôle (`super_admin` → `viewer`).

Intégration avec `staff_profiles.role` existant.

## Intégrations modules existants

| Module CCME | Lien HR |
|-------------|---------|
| Dossiers | `timesheets.dossier_id`, `hr_tasks.dossier_id`, assignments |
| Clients | `timesheets.client_id`, portfolio |
| Obligations / échéances | `obligation_id`, dashboard retards |
| Comptabilité | `accounting_tasks` parallèle à `hr_tasks` |
| staff_profiles | Source identité + RBAC |

## Notifications (architecture)

Table `hr_notifications.channels` :

```json
{ "in_app": true, "email": false, "whatsapp": false }
```

Extension future : webhooks WhatsApp Business API, Resend/SendGrid email.

## AI Assistant

Phase 1 : règles métier (`generateAiInsights`).
Phase 2 : endpoint OpenAI/Anthropic avec contexte équipe + dossiers.

## Performance

- Index sur `(staff_id, date)`, `(dossier_id)`, statuts tâches
- Vues matérialisables recommandées à scale (>10k timesheets/mois)
- RLS `is_back_office_user()` sur toutes tables HR

## Redirections legacy

- `/admin/timesheet` → `/admin/hr/timesheets`
- `/admin/staff-productivity` → `/admin/hr/dashboard`
