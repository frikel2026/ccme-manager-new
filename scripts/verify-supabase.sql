-- CCME Manager — Vérifications Supabase avant production
-- Exécuter dans Supabase SQL Editor

-- 1. Tables présentes
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'profiles',
    'document_templates',
    'template_variable_definitions',
    'generated_documents',
    'audit_log',
    'variable_catalog'
  )
ORDER BY table_name;

-- 2. RLS activé
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN (
    'profiles',
    'document_templates',
    'template_variable_definitions',
    'generated_documents',
    'audit_log'
  )
ORDER BY c.relname;

-- 3. Policies document_templates
SELECT policyname, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'document_templates';

-- 4. Comptages seed
SELECT status, COUNT(*) FROM document_templates WHERE NOT is_deleted GROUP BY status;
SELECT COUNT(*) AS variables_count FROM template_variable_definitions;
SELECT COUNT(*) AS generated_count FROM generated_documents;

-- 5. Taille max fichiers (doit être <= 5 Mo)
SELECT slug, file_size_bytes,
       CASE WHEN file_size_bytes <= 5242880 THEN 'OK' ELSE 'TROP GROS' END AS size_check
FROM document_templates_list
ORDER BY file_size_bytes DESC
LIMIT 10;

-- 6. Dernier document généré
SELECT id, dossier_ref, output_file_name, output_size_bytes, generation_status, created_at
FROM generated_documents_list
ORDER BY created_at DESC
LIMIT 5;

-- 7. Audit trail récent
SELECT table_name, action, actor_id, created_at
FROM audit_log
ORDER BY created_at DESC
LIMIT 10;
