# CCME Copilot interne — Architecture & plan d'implémentation

> **Statut** : Rapport d'analyse validé — Étapes 2 et 4 livrées (ce document + migration `118_ai_copilot_phase1.sql`).  
> **Cible** : Back-office `/admin` (Supabase Auth + `staff_profiles`).  
> **Phase en cours** : Phase 2 — outils lecture seule (clients, obligations, dossiers).

---

## 1. Validation du rapport d'analyse

Le rapport d'analyse (architecture existante, auth, RAG, risques) est **validé** comme base de travail avec les précisions suivantes :

| Point | Décision validée |
|-------|------------------|
| Auth Copilot | **Supabase staff uniquement** (`requireStaffAdminApi`) — pas Clerk |
| Tenancy | `organization_id` + `current_profile_org_id()` — mono-org aujourd'hui, schéma multi-org prêt |
| `clients.id` | **`bigint`** — FK `client_id` sur les tables `ai_*` |
| Embeddings | Réutiliser `text-embedding-3-small` / 1536 dims (`lib/rag/embed.ts`) |
| Tables legacy RAG | `rag_cgi` / `rag_juridique` **conservées** — pont de migration optionnel vers `ai_documents` |
| API admin | Service role + garde applicative (pattern existant) — RLS en défense en profondeur |
| Next.js | **16.2.6** App Router — lire `node_modules/next/dist/docs/` avant toute API framework |

---

## 2. Décisions d'architecture (ADR)

### ADR-001 — Nom et périmètre

**CCME Copilot interne** : assistant IA pour collaborateurs CCME (comptabilité, fiscal, social, juridique, admin).  
Intégré à CCME Manager, soumis aux permissions staff.

### ADR-002 — Couche fournisseur IA abstraite

Créer `lib/ai/provider.ts` comme **façade unique** côté serveur :

```typescript
generateAnswer()
generateEmbedding()  // délègue à lib/rag/embed.ts
runAgent()
summarizeText()
classifyDocument()
```

Implémentation initiale : wrapper autour de `lib/ai/complete.ts` + OpenAI embeddings.  
**Jamais** d'appel direct au fournisseur depuis un composant client.

### ADR-003 — Stockage vectoriel unifié (Phase 1)

Nouvelles tables `ai_documents` + `ai_document_chunks` remplacent progressivement l'usage direct de `rag_cgi` pour le Copilot, avec :

- statut document (`validated` requis pour réponses officielles),
- `organization_id`, rôles, confidentialité,
- citations riches (titre, version, section, page).

Les tables `rag_*` restent pour CGI consultation / assistant-rag legacy.

### ADR-004 — Sécurité en couches

```
Requête → proxy.ts (session staff)
        → requireStaffAdminApi() (garde API)
        → safety.ts (prompt injection)
        → permissions.ts (rôle, client, confidentialité)
        → retrieval.ts (RPC search_ai_document_chunks)
        → agent.ts → provider.ts
        → audit.ts (persistance messages/sources)
```

RLS Postgres active sur toutes les tables `ai_*` même si les routes admin utilisent le service role.

### ADR-005 — Phases incrémentales

| Phase | Contenu | Statut |
|-------|---------|--------|
| **1** | RAG documentaire, chat, conversations, ingestion, audit | **Livré** |
| **2** | Outils lecture seule (clients, missions, obligations…) | **En cours** |
| **3** | Préparation d'actions (brouillons) | Planifié |
| **4** | Exécution contrôlée + approbations | Planifié |

Ne pas démarrer Phase 2 avant validation des critères d'acceptation Phase 1.

### ADR-006 — Microsoft 365 / SharePoint

Couche `lib/microsoft/*` **prévue mais non implémentée** en Phase 1.  
Ingestion initiale : upload admin + pont depuis GED / modèles validés.

---

## 3. Architecture cible Phase 1

```mermaid
flowchart TB
  subgraph ui [UI /admin]
    Panel[CopilotPanel.tsx]
    Page[admin/assistant/page.tsx]
  end

  subgraph api [API Routes]
    Chat[POST /api/ai/chat]
    Conv[GET/POST /api/ai/conversations]
    Ingest[POST /api/ai/documents/ingest]
    Feedback[POST /api/ai/feedback]
  end

  subgraph lib [lib/ai]
    AuthZ[permissions.ts]
    Safe[safety.ts]
    Ret[retrieval.ts]
    Agent[agent.ts]
    Prov[provider.ts]
    Prompt[prompts.ts]
    Cit[citations.ts]
    Aud[audit.ts]
  end

  subgraph db [Supabase PostgreSQL]
    Docs[ai_documents]
    Chunks[ai_document_chunks]
    Convs[ai_conversations]
    Msgs[ai_messages]
    Src[ai_message_sources]
    RPC[search_ai_document_chunks]
  end

  Panel --> Chat
  Chat --> AuthZ --> Safe --> Ret
  Ret --> RPC --> Chunks
  Chunks --> Docs
  Ret --> Agent --> Prov
  Agent --> Aud --> Msgs
  Aud --> Src
  Ingest --> Docs
```

---

## 4. Schéma de données Phase 1

Migration : `supabase/118_ai_copilot_phase1.sql`

| Table | Rôle |
|-------|------|
| `ai_documents` | Métadonnées document, statut, confidentialité, rôles autorisés |
| `ai_document_chunks` | Passages + `embedding vector(1536)` |
| `ai_conversations` | Fil de discussion par utilisateur |
| `ai_messages` | Messages user/assistant/system |
| `ai_message_sources` | Citations RAG par message |
| `ai_tool_executions` | Journal outils (Phase 2+, table prête) |
| `ai_approvals` | Approbations humaines (Phase 4, table prête) |
| `ai_feedback` | Retours utilisateur |
| `ai_ingestion_jobs` | Suivi pipeline ingestion |

**RPC** : `search_ai_document_chunks(query_embedding, …)` — filtre org, `validated`, rôles, confidentialité.

**Index** : HNSW sur `ai_document_chunks.embedding` (cosine).

---

## 5. Modèle de sécurité (RLS)

### Principes

1. Utilisateur authentifié + `is_back_office_user()` pour tout accès `ai_*`.
2. `organization_id = current_profile_org_id()` sur toutes les lignes.
3. Conversations : **propriétaire uniquement** (`user_id = auth.uid()`), sauf admins org (lecture).
4. Documents : lecture staff ; écriture `super_admin` / `admin` / `manager` (`is_ai_document_manager()`).
5. Recherche vectorielle : **uniquement** documents `status = 'validated'`, non `archived` / `rejected`.
6. `allowed_roles` vide = tous les rôles back-office ; sinon intersection avec `normalize_staff_role()`.
7. `allowed_user_ids` non vide = restriction supplémentaire par utilisateur.

### Fonctions SQL ajoutées

| Fonction | Usage |
|----------|-------|
| `is_ai_document_manager()` | Ingestion / validation documents |
| `ai_user_can_read_document(doc_id)` | Contrôle lecture document |
| `search_ai_document_chunks(...)` | RAG sécurisé |

---

## 6. Contrat API Phase 1 (prévu)

### `POST /api/ai/chat`

**Auth** : `requireStaffAdminApi()` + `AI_AGENT_ENABLED=true`

**Entrée** :
```json
{
  "conversationId": "uuid?",
  "message": "string",
  "clientId": "number?",
  "domain": "fiscal?"
}
```

**Sortie** :
```json
{
  "conversationId": "uuid",
  "messageId": "uuid",
  "answer": "string",
  "sources": [
    {
      "documentId": "uuid",
      "title": "string",
      "version": "string?",
      "section": "string?",
      "page": "number?",
      "similarity": 0.85
    }
  ],
  "suggestedActions": [],
  "requiresApproval": false,
  "warnings": []
}
```

### Routes complémentaires Phase 1

| Route | Méthode | Rôle |
|-------|---------|------|
| `/api/ai/conversations` | GET, POST | Liste / création |
| `/api/ai/conversations/[id]` | GET, PATCH, DELETE | Historique, titre, archivage |
| `/api/ai/documents/ingest` | POST | Ingestion (managers+) |
| `/api/ai/feedback` | POST | Rating + commentaire |

---

## 7. Fichiers à créer (prochaines étapes)

### Étape 5 — Couche fournisseur & sécurité

```
lib/ai/types.ts
lib/ai/provider.ts
lib/ai/openai-provider.ts
lib/ai/embeddings.ts          # réexport createEmbedding
lib/ai/permissions.ts
lib/ai/safety.ts
lib/ai/prompts.ts
lib/ai/citations.ts
```

### Étape 6 — Retrieval & ingestion

```
lib/ai/retrieval.ts
lib/ai/ingest/extract-text.ts
lib/ai/ingest/chunk-text.ts
lib/ai/ingest/pipeline.ts
```

### Étape 7–8 — Agent & API

```
lib/ai/agent.ts
lib/ai/audit.ts
app/api/ai/chat/route.ts
app/api/ai/conversations/route.ts
app/api/ai/conversations/[conversationId]/route.ts
app/api/ai/documents/ingest/route.ts
app/api/ai/feedback/route.ts
```

### Étape 9 — UI

```
components/ai/CopilotPanel.tsx
app/admin/assistant/page.tsx
```

### Étape 10 — Tests

```
lib/ai/safety.test.ts
lib/ai/permissions.test.ts
lib/ai/retrieval.test.ts
```

### Phase 2 — Outils lecture seule ✅

```
lib/ai-tools/types.ts
lib/ai-tools/registry.ts
lib/ai-tools/planner.ts
lib/ai-tools/format-results.ts
lib/ai-tools/search-clients.ts
lib/ai-tools/get-client.ts
lib/ai-tools/list-client-obligations.ts
lib/ai-tools/list-client-dossiers.ts
lib/ai/tool-executions.ts
```

**Outils** : `search_clients`, `get_client`, `list_client_obligations`, `list_client_dossiers`  
**Audit** : journal `ai_tool_executions`  
**Env** : `AI_TOOLS_ENABLED=true`, `AI_MAX_TOOL_CALLS=4`

---

## 8. Fichiers à modifier (impact minimal)

| Fichier | Changement |
|---------|------------|
| `package.json` | Script `db:ai-copilot` ✅ |
| `lib/supabase/env.ts` | Validation vars `AI_*` (étape 5) |
| `lib/navigation/module-nav.ts` | Entrée nav Copilot (étape 9) |
| `components/layout/AdminLayoutShell.tsx` | Panneau Copilot (étape 9) |
| `lib/ai/complete.ts` | Refactor vers `provider.ts` (étape 5) |

**Ne pas modifier** : missions, billing, CGI, collab-compta (sauf branchements nav).

---

## 9. Variables d'environnement

À ajouter dans `.env.local` (et `.env.example` à l'étape 5) :

```env
# Fournisseur IA
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
AI_PROVIDER=openai

# Limites Copilot
AI_AGENT_ENABLED=true
AI_MAX_INPUT_TOKENS=8000
AI_MAX_OUTPUT_TOKENS=2000
AI_MAX_RETRIEVAL_RESULTS=8
AI_MIN_SIMILARITY=0.72
AI_REQUESTS_PER_MINUTE=20

# Phase 2 — outils lecture seule
AI_TOOLS_ENABLED=true
AI_MAX_TOOL_CALLS=4

# Organisation (existant)
CCME_ORGANIZATION_ID=00000000-0000-4000-8000-000000000001
```

**Jamais** de préfixe `NEXT_PUBLIC_` sur les clés secrètes.

---

## 10. Application de la migration

```powershell
npm run db:ai-copilot
```

Ou manuellement :

```powershell
node scripts/run-sql-file.js supabase/118_ai_copilot_phase1.sql
```

**Prérequis** : `002_staff_profiles.sql`, extension `vector` (via `105_rag_juridique.sql` ou cette migration).

**Réversibilité** : voir section « Rollback » en fin de `118_ai_copilot_phase1.sql`.

---

## 11. Critères d'acceptation Phase 1

- [ ] Migration `118` appliquée sans erreur
- [ ] RLS active sur les 9 tables `ai_*`
- [ ] `search_ai_document_chunks` retourne 0 ligne si aucun document `validated`
- [ ] `POST /api/ai/chat` fonctionnel (étape 8)
- [ ] Réponses avec sources citées
- [ ] Message standard si information insuffisante
- [ ] Conversations persistées
- [ ] Aucune clé secrète exposée au client
- [ ] `npm run build` + `npm run lint` OK
- [ ] Tests critiques passent

---

## 12. Risques résiduels & mitigations

| Risque | Mitigation |
|--------|------------|
| Service role bypass RLS | `permissions.ts` + RPC filtrée |
| Corpus vide au démarrage | Script seed pont `rag_cgi` → `ai_documents` (étape 6) |
| Coût tokens | Limites env + `token_usage` dans `ai_messages` |
| Prompt injection | `safety.ts` + délimiteurs documents dans prompt |
| Double auth Clerk/Supabase | Copilot exclusivement `/admin` |

---

## 13. Ordre d'implémentation (suite)

| # | Étape | Livrable |
|---|-------|----------|
| ✅ 1 | Analyse | Rapport validé |
| ✅ 2 | Architecture | Ce document |
| ✅ 4 | Migration DB | `118_ai_copilot_phase1.sql` |
| ⏳ 5 | Provider + safety + permissions | `lib/ai/*.ts` |
| ⏳ 6 | Ingestion + retrieval | Pipeline + seed optionnel |
| ⏳ 7 | Agent + audit | `agent.ts`, `audit.ts` |
| ⏳ 8 | API chat + conversations | Routes `/api/ai/*` |
| ⏳ 9 | UI CopilotPanel | `/admin/assistant` |
| ⏳ 10 | Tests + `.env.example` | Jest + doc |

---

*Dernière mise à jour : juin 2026 — CCME Manager*
