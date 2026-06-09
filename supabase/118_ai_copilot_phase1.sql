-- =============================================================================
-- 118: CCME Copilot interne — Phase 1 (schéma documentaire + conversations)
-- Agent IA lecture seule : documents validés, RAG sécurisé, audit.
--
-- Application :
--   npm run db:ai-copilot
--   node scripts/run-sql-file.js supabase/118_ai_copilot_phase1.sql
--
-- Prérequis : auth.users, staff_profiles (002), clients (bigint id), touch_updated_at
-- Extension  : vector (pgvector) — compatible 105_rag_juridique.sql
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS vector;

-- Dépendance souple : normalize_staff_role (définie aussi dans 20260521130000_staff_role_normalize_rls.sql)
CREATE OR REPLACE FUNCTION public.normalize_staff_role(raw text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE lower(trim(replace(replace(replace(coalesce(raw, ''), '-', '_'), ' ', '_'), 'é', 'e')))
    WHEN '' THEN ''
    WHEN 'superadmin' THEN 'super_admin'
    WHEN 'super_administrator' THEN 'super_admin'
    WHEN 'superadministrateur' THEN 'super_admin'
    WHEN 'super_administrateur' THEN 'super_admin'
    WHEN 'super_administrateur_ccme' THEN 'super_admin'
    WHEN 'owner' THEN 'super_admin'
    WHEN 'administrateur' THEN 'admin'
    WHEN 'administrator' THEN 'admin'
    WHEN 'gestionnaire' THEN 'manager'
    WHEN 'comptable' THEN 'accountant'
    WHEN 'assistant_ccme' THEN 'assistant'
    WHEN 'lecteur' THEN 'viewer'
    ELSE lower(trim(replace(replace(coalesce(raw, ''), '-', '_'), ' ', '_')))
  END;
$$;

-- ---------------------------------------------------------------------------
-- Helpers sécurité Copilot
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_ai_document_manager()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_profiles sp
    WHERE sp.id = auth.uid()
      AND sp.is_active = true
      AND public.normalize_staff_role(sp.role) IN ('super_admin', 'admin', 'manager')
  );
$$;

COMMENT ON FUNCTION public.is_ai_document_manager IS
  'Peut ingérer / valider des documents CCME Copilot (super_admin, admin, manager).';

CREATE OR REPLACE FUNCTION public.current_staff_role_normalized()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.normalize_staff_role(sp.role)
  FROM public.staff_profiles sp
  WHERE sp.id = auth.uid()
    AND sp.is_active = true
  LIMIT 1;
$$;

-- Prérequis souple (défini aussi dans 002_staff_profiles.sql) — absent sur certains déploiements
CREATE OR REPLACE FUNCTION public.current_profile_org_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (
      SELECT sp.organization_id
      FROM public.staff_profiles sp
      WHERE sp.id = auth.uid()
        AND sp.is_active = true
    ),
    '00000000-0000-4000-8000-000000000001'::uuid
  );
$$;

-- ---------------------------------------------------------------------------
-- A. Documents IA
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ai_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  title text NOT NULL,
  source_type text NOT NULL DEFAULT 'manual'
    CHECK (source_type IN (
      'manual', 'upload', 'ged', 'legal_master', 'document_template',
      'rag_legacy', 'sharepoint'
    )),
  source_id text,
  source_url text,
  file_name text,
  mime_type text,
  domain text NOT NULL DEFAULT 'general'
    CHECK (domain IN (
      'general', 'comptabilite', 'fiscal', 'paie', 'juridique',
      'constitution', 'administration', 'missions', 'obligations'
    )),
  version text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'validated', 'archived', 'rejected')),
  confidentiality_level text NOT NULL DEFAULT 'internal'
    CHECK (confidentiality_level IN ('public', 'internal', 'restricted', 'confidential')),
  allowed_roles jsonb NOT NULL DEFAULT '[]'::jsonb,
  allowed_user_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  validated_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  validated_at timestamptz,
  effective_date date,
  content_hash text,
  source_modified_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_documents_org_status
  ON public.ai_documents (organization_id, status, domain);

CREATE INDEX IF NOT EXISTS idx_ai_documents_content_hash
  ON public.ai_documents (organization_id, content_hash)
  WHERE content_hash IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_documents_org_source_hash
  ON public.ai_documents (organization_id, source_type, source_id, content_hash)
  WHERE source_id IS NOT NULL AND content_hash IS NOT NULL;

-- ---------------------------------------------------------------------------
-- B. Chunks + embeddings
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ai_document_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  document_id uuid NOT NULL REFERENCES public.ai_documents (id) ON DELETE CASCADE,
  chunk_index int NOT NULL CHECK (chunk_index >= 0),
  content text NOT NULL,
  token_count int,
  embedding vector(1536),
  page_number int,
  section_title text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_ai_document_chunks_document
  ON public.ai_document_chunks (document_id, chunk_index);

-- Index vectoriel (HNSW cosine) — ignoré si version pgvector incompatible
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'idx_ai_document_chunks_embedding_hnsw'
  ) THEN
    EXECUTE '
      CREATE INDEX idx_ai_document_chunks_embedding_hnsw
      ON public.ai_document_chunks
      USING hnsw (embedding vector_cosine_ops)
    ';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'HNSW index skipped (pgvector version or rights): %', SQLERRM;
END;
$$;

-- ---------------------------------------------------------------------------
-- C. Conversations & messages
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  user_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  client_id bigint REFERENCES public.clients (id) ON DELETE SET NULL,
  title text NOT NULL DEFAULT 'Nouvelle conversation',
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'archived')),
  context_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_user
  ON public.ai_conversations (organization_id, user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_client
  ON public.ai_conversations (client_id)
  WHERE client_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations (id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  role text NOT NULL CHECK (role IN ('system', 'user', 'assistant', 'tool')),
  content text NOT NULL,
  model text,
  token_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
  latency_ms int,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_messages_conversation
  ON public.ai_messages (conversation_id, created_at);

CREATE TABLE IF NOT EXISTS public.ai_message_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  message_id uuid NOT NULL REFERENCES public.ai_messages (id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES public.ai_documents (id) ON DELETE CASCADE,
  chunk_id uuid REFERENCES public.ai_document_chunks (id) ON DELETE SET NULL,
  similarity_score double precision,
  citation_label text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_message_sources_message
  ON public.ai_message_sources (message_id);

-- ---------------------------------------------------------------------------
-- D. Outils, approbations, feedback (schéma prêt — Phase 2+)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ai_tool_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  conversation_id uuid REFERENCES public.ai_conversations (id) ON DELETE SET NULL,
  message_id uuid REFERENCES public.ai_messages (id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  client_id bigint REFERENCES public.clients (id) ON DELETE SET NULL,
  tool_name text NOT NULL,
  arguments jsonb NOT NULL DEFAULT '{}'::jsonb,
  result_summary text,
  status text NOT NULL DEFAULT 'requested'
    CHECK (status IN (
      'requested', 'awaiting_approval', 'approved', 'rejected',
      'executed', 'failed', 'cancelled'
    )),
  requires_approval boolean NOT NULL DEFAULT false,
  approved_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  approved_at timestamptz,
  executed_at timestamptz,
  error_message text,
  idempotency_key text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_tool_executions_idempotency
  ON public.ai_tool_executions (organization_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.ai_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  tool_execution_id uuid NOT NULL REFERENCES public.ai_tool_executions (id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  approved_by uuid REFERENCES public.staff_profiles (id) ON DELETE SET NULL,
  decision text NOT NULL DEFAULT 'pending'
    CHECK (decision IN ('pending', 'approved', 'rejected')),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.ai_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  conversation_id uuid REFERENCES public.ai_conversations (id) ON DELETE SET NULL,
  message_id uuid REFERENCES public.ai_messages (id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.staff_profiles (id) ON DELETE CASCADE,
  rating smallint CHECK (rating BETWEEN -1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_feedback_message
  ON public.ai_feedback (message_id);

-- ---------------------------------------------------------------------------
-- E. Jobs d'ingestion
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ai_ingestion_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  document_id uuid REFERENCES public.ai_documents (id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'processing', 'done', 'failed', 'cancelled')),
  started_at timestamptz,
  completed_at timestamptz,
  error_message text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_ingestion_jobs_status
  ON public.ai_ingestion_jobs (organization_id, status, created_at DESC);

-- Helper lecture document (après création ai_documents)
CREATE OR REPLACE FUNCTION public.ai_user_can_read_document(p_document_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.ai_documents d
    WHERE d.id = p_document_id
      AND d.organization_id = public.current_profile_org_id()
      AND public.is_back_office_user()
      AND d.status = 'validated'
      AND (
        d.allowed_user_ids IS NULL
        OR cardinality(d.allowed_user_ids) = 0
        OR auth.uid() = ANY (d.allowed_user_ids)
      )
      AND (
        d.allowed_roles IS NULL
        OR jsonb_array_length(d.allowed_roles) = 0
        OR d.allowed_roles ? public.current_staff_role_normalized()
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- F. Recherche vectorielle sécurisée (RAG Phase 1)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.search_ai_document_chunks(
  query_embedding vector(1536),
  match_threshold double precision DEFAULT 0.72,
  match_count int DEFAULT 8,
  filter_domain text DEFAULT NULL
)
RETURNS TABLE (
  document_id uuid,
  chunk_id uuid,
  title text,
  content text,
  source_url text,
  version text,
  section_title text,
  page_number int,
  domain text,
  similarity double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    d.id AS document_id,
    c.id AS chunk_id,
    d.title,
    c.content,
    d.source_url,
    d.version,
    c.section_title,
    c.page_number,
    d.domain,
    (1 - (c.embedding <=> query_embedding))::double precision AS similarity
  FROM public.ai_document_chunks c
  INNER JOIN public.ai_documents d ON d.id = c.document_id
  WHERE c.embedding IS NOT NULL
    AND d.organization_id = public.current_profile_org_id()
    AND d.status = 'validated'
    AND public.is_back_office_user()
    AND (filter_domain IS NULL OR d.domain = filter_domain)
    AND (d.effective_date IS NULL OR d.effective_date <= CURRENT_DATE)
    AND (
      d.allowed_user_ids IS NULL
      OR cardinality(d.allowed_user_ids) = 0
      OR auth.uid() = ANY (d.allowed_user_ids)
    )
    AND (
      d.allowed_roles IS NULL
      OR jsonb_array_length(d.allowed_roles) = 0
      OR d.allowed_roles ? public.current_staff_role_normalized()
    )
    AND (1 - (c.embedding <=> query_embedding)) > match_threshold
  ORDER BY c.embedding <=> query_embedding
  LIMIT GREATEST(1, LEAST(match_count, 25));
$$;

COMMENT ON FUNCTION public.search_ai_document_chunks IS
  'RAG CCME Copilot : recherche sémantique filtrée (org, validated, rôles, confidentialité implicite via statut).';

REVOKE ALL ON FUNCTION public.search_ai_document_chunks(vector, double precision, int, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_ai_document_chunks(vector, double precision, int, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_ai_document_chunks(vector, double precision, int, text) TO service_role;

-- ---------------------------------------------------------------------------
-- G. Triggers updated_at
-- ---------------------------------------------------------------------------

DROP TRIGGER IF EXISTS trg_ai_documents_updated_at ON public.ai_documents;
CREATE TRIGGER trg_ai_documents_updated_at
  BEFORE UPDATE ON public.ai_documents
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_ai_conversations_updated_at ON public.ai_conversations;
CREATE TRIGGER trg_ai_conversations_updated_at
  BEFORE UPDATE ON public.ai_conversations
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Synchroniser organization_id des chunks avec le document parent
CREATE OR REPLACE FUNCTION public.ai_document_chunks_sync_org()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  SELECT d.organization_id INTO NEW.organization_id
  FROM public.ai_documents d
  WHERE d.id = NEW.document_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ai_document_chunks_sync_org ON public.ai_document_chunks;
CREATE TRIGGER trg_ai_document_chunks_sync_org
  BEFORE INSERT OR UPDATE OF document_id ON public.ai_document_chunks
  FOR EACH ROW EXECUTE FUNCTION public.ai_document_chunks_sync_org();

-- ---------------------------------------------------------------------------
-- H. Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE public.ai_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_message_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_tool_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_ingestion_jobs ENABLE ROW LEVEL SECURITY;

-- ai_documents
DROP POLICY IF EXISTS ai_documents_select_staff ON public.ai_documents;
CREATE POLICY ai_documents_select_staff ON public.ai_documents
  FOR SELECT TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND public.is_back_office_user()
    AND (
      status IN ('validated', 'archived')
      OR public.is_ai_document_manager()
    )
  );

DROP POLICY IF EXISTS ai_documents_write_manager ON public.ai_documents;
CREATE POLICY ai_documents_write_manager ON public.ai_documents
  FOR ALL TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND public.is_ai_document_manager()
  )
  WITH CHECK (
    organization_id = public.current_profile_org_id()
    AND public.is_ai_document_manager()
  );

-- ai_document_chunks (via document)
DROP POLICY IF EXISTS ai_document_chunks_select_staff ON public.ai_document_chunks;
CREATE POLICY ai_document_chunks_select_staff ON public.ai_document_chunks
  FOR SELECT TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND public.is_back_office_user()
    AND public.ai_user_can_read_document(document_id)
  );

DROP POLICY IF EXISTS ai_document_chunks_write_manager ON public.ai_document_chunks;
CREATE POLICY ai_document_chunks_write_manager ON public.ai_document_chunks
  FOR ALL TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND public.is_ai_document_manager()
  )
  WITH CHECK (
    organization_id = public.current_profile_org_id()
    AND public.is_ai_document_manager()
  );

-- ai_conversations (propriétaire ; admins lisent tout l'org)
DROP POLICY IF EXISTS ai_conversations_select ON public.ai_conversations;
CREATE POLICY ai_conversations_select ON public.ai_conversations
  FOR SELECT TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND public.is_back_office_user()
    AND (user_id = auth.uid() OR public.is_user_admin())
  );

DROP POLICY IF EXISTS ai_conversations_insert ON public.ai_conversations;
CREATE POLICY ai_conversations_insert ON public.ai_conversations
  FOR INSERT TO authenticated
  WITH CHECK (
    organization_id = public.current_profile_org_id()
    AND public.is_back_office_user()
    AND user_id = auth.uid()
  );

DROP POLICY IF EXISTS ai_conversations_update ON public.ai_conversations;
CREATE POLICY ai_conversations_update ON public.ai_conversations
  FOR UPDATE TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND user_id = auth.uid()
  )
  WITH CHECK (
    organization_id = public.current_profile_org_id()
    AND user_id = auth.uid()
  );

DROP POLICY IF EXISTS ai_conversations_delete ON public.ai_conversations;
CREATE POLICY ai_conversations_delete ON public.ai_conversations
  FOR DELETE TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND (user_id = auth.uid() OR public.is_user_admin())
  );

-- ai_messages (via conversation)
DROP POLICY IF EXISTS ai_messages_access ON public.ai_messages;
CREATE POLICY ai_messages_access ON public.ai_messages
  FOR ALL TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = conversation_id
        AND c.organization_id = public.current_profile_org_id()
        AND (c.user_id = auth.uid() OR public.is_user_admin())
    )
  )
  WITH CHECK (
    organization_id = public.current_profile_org_id()
    AND EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = conversation_id
        AND c.user_id = auth.uid()
    )
  );

-- ai_message_sources
DROP POLICY IF EXISTS ai_message_sources_access ON public.ai_message_sources;
CREATE POLICY ai_message_sources_access ON public.ai_message_sources
  FOR ALL TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND EXISTS (
      SELECT 1
      FROM public.ai_messages m
      JOIN public.ai_conversations c ON c.id = m.conversation_id
      WHERE m.id = message_id
        AND (c.user_id = auth.uid() OR public.is_user_admin())
    )
  )
  WITH CHECK (
    organization_id = public.current_profile_org_id()
    AND EXISTS (
      SELECT 1
      FROM public.ai_messages m
      JOIN public.ai_conversations c ON c.id = m.conversation_id
      WHERE m.id = message_id
        AND c.user_id = auth.uid()
    )
  );

-- ai_tool_executions
DROP POLICY IF EXISTS ai_tool_executions_access ON public.ai_tool_executions;
CREATE POLICY ai_tool_executions_access ON public.ai_tool_executions
  FOR ALL TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND (user_id = auth.uid() OR public.is_user_admin())
  )
  WITH CHECK (
    organization_id = public.current_profile_org_id()
    AND user_id = auth.uid()
  );

-- ai_approvals
DROP POLICY IF EXISTS ai_approvals_access ON public.ai_approvals;
CREATE POLICY ai_approvals_access ON public.ai_approvals
  FOR ALL TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND (
      requested_by = auth.uid()
      OR public.is_user_admin()
      OR public.is_ai_document_manager()
    )
  )
  WITH CHECK (
    organization_id = public.current_profile_org_id()
  );

-- ai_feedback
DROP POLICY IF EXISTS ai_feedback_access ON public.ai_feedback;
CREATE POLICY ai_feedback_access ON public.ai_feedback
  FOR ALL TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND (user_id = auth.uid() OR public.is_user_admin())
  )
  WITH CHECK (
    organization_id = public.current_profile_org_id()
    AND user_id = auth.uid()
  );

-- ai_ingestion_jobs
DROP POLICY IF EXISTS ai_ingestion_jobs_manager ON public.ai_ingestion_jobs;
CREATE POLICY ai_ingestion_jobs_manager ON public.ai_ingestion_jobs
  FOR ALL TO authenticated
  USING (
    organization_id = public.current_profile_org_id()
    AND public.is_ai_document_manager()
  )
  WITH CHECK (
    organization_id = public.current_profile_org_id()
    AND public.is_ai_document_manager()
  );

-- Grants service_role (routes admin API)
GRANT ALL ON public.ai_documents TO service_role;
GRANT ALL ON public.ai_document_chunks TO service_role;
GRANT ALL ON public.ai_conversations TO service_role;
GRANT ALL ON public.ai_messages TO service_role;
GRANT ALL ON public.ai_message_sources TO service_role;
GRANT ALL ON public.ai_tool_executions TO service_role;
GRANT ALL ON public.ai_approvals TO service_role;
GRANT ALL ON public.ai_feedback TO service_role;
GRANT ALL ON public.ai_ingestion_jobs TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_documents TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_document_chunks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_message_sources TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_tool_executions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_approvals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_feedback TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_ingestion_jobs TO authenticated;

-- ---------------------------------------------------------------------------
-- Rollback manuel (réversibilité)
-- ---------------------------------------------------------------------------
-- DROP FUNCTION IF EXISTS public.search_ai_document_chunks(vector, double precision, int, text);
-- DROP FUNCTION IF EXISTS public.ai_user_can_read_document(uuid);
-- DROP FUNCTION IF EXISTS public.current_staff_role_normalized();
-- DROP FUNCTION IF EXISTS public.is_ai_document_manager();
-- DROP FUNCTION IF EXISTS public.ai_document_chunks_sync_org() CASCADE;
-- DROP TABLE IF EXISTS public.ai_ingestion_jobs CASCADE;
-- DROP TABLE IF EXISTS public.ai_feedback CASCADE;
-- DROP TABLE IF EXISTS public.ai_approvals CASCADE;
-- DROP TABLE IF EXISTS public.ai_tool_executions CASCADE;
-- DROP TABLE IF EXISTS public.ai_message_sources CASCADE;
-- DROP TABLE IF EXISTS public.ai_messages CASCADE;
-- DROP TABLE IF EXISTS public.ai_conversations CASCADE;
-- DROP TABLE IF EXISTS public.ai_document_chunks CASCADE;
-- DROP TABLE IF EXISTS public.ai_documents CASCADE;

NOTIFY pgrst, 'reload schema';
