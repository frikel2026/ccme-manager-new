-- CCME ERP complet — tables nouvelles (préfixe erp_ / noms dédiés pour éviter conflits avec l'existant)
-- Migration: supabase/migrations/20260521120000_ccme_erp_complet.sql

-- ════════════════════════════════
-- CONFIG
-- ════════════════════════════════
CREATE TABLE IF NOT EXISTS public.cabinet_settings (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  raison_sociale   text,
  rc               text,
  if_numero        text,
  ice              text,
  cnss             text,
  patente          text,
  adresse          text,
  ville            text,
  code_postal      text,
  telephone        text,
  email            text,
  site_web         text,
  logo_url         text,
  rib_banque       text,
  rib_agence       text,
  rib_compte       text,
  rib_cle          text,
  mentions_legales text,
  updated_at       timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.portal_settings (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  portail_client_actif    boolean DEFAULT false,
  portail_employe_actif   boolean DEFAULT false,
  paiement_cmi            boolean DEFAULT false,
  paiement_stripe         boolean DEFAULT false,
  paiement_virement       boolean DEFAULT true,
  docs_visibles           jsonb DEFAULT '["factures"]',
  notif_nouvelle_facture  boolean DEFAULT true,
  notif_rappel_echeance   boolean DEFAULT true,
  notif_retard            boolean DEFAULT true,
  timesheet_mode          text DEFAULT 'manuel'
    CHECK (timesheet_mode IN ('checkin', 'manuel')),
  heures_hebdo_cible      int DEFAULT 40,
  geolocalisation         boolean DEFAULT false,
  validation_manager      boolean DEFAULT false,
  updated_at              timestamptz DEFAULT now()
);

-- ════════════════════════════════
-- CLIENTS & FACTURATION (erp_* — table clients existante conservée)
-- ════════════════════════════════
CREATE TABLE IF NOT EXISTS public.erp_clients (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id   text UNIQUE,
  raison_sociale  text NOT NULL,
  ice             text,
  if_numero       text,
  rc              text,
  email           text,
  telephone       text,
  adresse         text,
  ville           text,
  type_client     text DEFAULT 'sarl'
    CHECK (type_client IN ('sa', 'sarl', 'snc', 'auto_entrepreneur', 'particulier', 'autre')),
  statut          text DEFAULT 'actif'
    CHECK (statut IN ('actif', 'inactif', 'prospect')),
  created_at      timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.erp_factures (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id       uuid REFERENCES public.erp_clients(id) ON DELETE SET NULL,
  numero          text UNIQUE,
  montant_ht      numeric(12, 2) DEFAULT 0,
  tva_pct         numeric(4, 2) DEFAULT 20,
  tva_montant     numeric(12, 2) GENERATED ALWAYS AS (montant_ht * tva_pct / 100) STORED,
  montant_ttc     numeric(12, 2) GENERATED ALWAYS AS (montant_ht + montant_ht * tva_pct / 100) STORED,
  date_emission   date DEFAULT CURRENT_DATE,
  date_echeance   date,
  date_paiement   date,
  statut          text DEFAULT 'brouillon'
    CHECK (statut IN ('brouillon', 'envoyee', 'en_attente', 'payee', 'retard', 'annulee')),
  pdf_url         text,
  lignes          jsonb DEFAULT '[]',
  notes           text,
  created_by      uuid,
  created_at      timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.paiements (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  facture_id          uuid REFERENCES public.erp_factures(id) ON DELETE CASCADE,
  montant             numeric(12, 2) NOT NULL,
  mode                text CHECK (mode IN ('cmi', 'virement', 'especes', 'cheque')),
  reference_externe   text,
  date_paiement       date DEFAULT CURRENT_DATE,
  created_at          timestamptz DEFAULT now()
);

-- lettres_mission : table existante conservée (schéma cabinet missions)

CREATE TABLE IF NOT EXISTS public.documents_ged (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id       uuid REFERENCES public.erp_clients(id) ON DELETE SET NULL,
  nom             text NOT NULL,
  type_doc        text,
  storage_path    text NOT NULL,
  partage_client  boolean DEFAULT false,
  ocr_text        text,
  taille_bytes    int,
  created_by      uuid,
  created_at      timestamptz DEFAULT now()
);

-- ════════════════════════════════
-- RH (employes avant missions)
-- ════════════════════════════════
CREATE TABLE IF NOT EXISTS public.employes (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id   text UNIQUE,
  matricule       text UNIQUE,
  nom             text NOT NULL,
  prenom          text NOT NULL,
  email           text UNIQUE,
  telephone       text,
  poste           text,
  departement     text,
  date_embauche   date,
  type_contrat    text CHECK (type_contrat IN ('CDI', 'CDD', 'Stage', 'Freelance')),
  salaire_base    numeric(10, 2),
  cnss_numero     text,
  statut          text DEFAULT 'actif'
    CHECK (statut IN ('actif', 'inactif', 'conge')),
  avatar_url      text,
  created_at      timestamptz DEFAULT now()
);

-- ════════════════════════════════
-- MISSIONS & TÂCHES
-- ════════════════════════════════
CREATE TABLE IF NOT EXISTS public.missions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference           text UNIQUE,
  titre               text NOT NULL,
  description         text,
  client_id           uuid REFERENCES public.erp_clients(id) ON DELETE SET NULL,
  type_mission        text NOT NULL
    CHECK (type_mission IN (
      'audit', 'comptabilite', 'fiscalite', 'juridique',
      'social', 'conseil', 'formation', 'autre'
    )),
  responsable_id      uuid REFERENCES public.employes(id) ON DELETE SET NULL,
  equipe              uuid[] DEFAULT '{}',
  date_debut          date,
  date_fin_prevue     date,
  date_fin_reelle     date,
  budget_prevu        numeric(12, 2),
  honoraires          numeric(12, 2),
  heures_prevues      numeric(6, 1) DEFAULT 0,
  heures_reelles      numeric(6, 1) DEFAULT 0,
  taux_horaire_defaut numeric(8, 2) DEFAULT 0,
  type_facturation    text DEFAULT 'regie'
    CHECK (type_facturation IN ('regie', 'forfait', 'abonnement', 'non_facturable')),
  montant_facture     numeric(12, 2) DEFAULT 0,
  avancement          int DEFAULT 0 CHECK (avancement BETWEEN 0 AND 100),
  statut              text DEFAULT 'en_attente'
    CHECK (statut IN (
      'en_attente', 'en_cours', 'en_revision',
      'terminee', 'suspendue', 'annulee'
    )),
  priorite            text DEFAULT 'normale'
    CHECK (priorite IN ('haute', 'normale', 'basse')),
  notes               text,
  created_by          uuid,
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.taches (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id      uuid REFERENCES public.missions(id) ON DELETE CASCADE,
  titre           text NOT NULL,
  description     text,
  assigne_a       uuid REFERENCES public.employes(id) ON DELETE SET NULL,
  date_echeance   date,
  heures_estimees numeric(5, 1) DEFAULT 0,
  heures_reelles  numeric(5, 1) DEFAULT 0,
  priorite        text DEFAULT 'normale'
    CHECK (priorite IN ('haute', 'normale', 'basse')),
  statut          text DEFAULT 'todo'
    CHECK (statut IN ('todo', 'en_cours', 'revision', 'termine', 'bloque')),
  ordre           int DEFAULT 0,
  tags            text[] DEFAULT '{}',
  created_by      uuid,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tache_heures (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tache_id            uuid REFERENCES public.taches(id) ON DELETE CASCADE,
  employe_id          uuid REFERENCES public.employes(id) ON DELETE SET NULL,
  mission_id          uuid REFERENCES public.missions(id) ON DELETE SET NULL,
  client_id           uuid REFERENCES public.erp_clients(id) ON DELETE SET NULL,
  date                date NOT NULL DEFAULT CURRENT_DATE,
  heures              numeric(4, 1) NOT NULL,
  mode                text DEFAULT 'manuel'
    CHECK (mode IN ('chrono', 'manuel')),
  facturable          boolean DEFAULT true,
  taux_horaire        numeric(8, 2) DEFAULT 0,
  montant_facturable  numeric(10, 2) GENERATED ALWAYS AS (
    CASE WHEN facturable THEN heures * taux_horaire ELSE 0 END
  ) STORED,
  facture_id          uuid REFERENCES public.erp_factures(id) ON DELETE SET NULL,
  facture_statut      text DEFAULT 'non_facture'
    CHECK (facture_statut IN ('non_facture', 'en_attente', 'facture', 'annule')),
  note                text,
  created_at          timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tache_commentaires (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tache_id    uuid REFERENCES public.taches(id) ON DELETE CASCADE,
  auteur_id   uuid REFERENCES public.employes(id) ON DELETE SET NULL,
  contenu     text NOT NULL,
  created_at  timestamptz DEFAULT now()
);

-- Timesheet hebdomadaire RH (distinct de public.timesheets existant)
CREATE TABLE IF NOT EXISTS public.employe_timesheets (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employe_id  uuid REFERENCES public.employes(id) ON DELETE CASCADE,
  semaine     int NOT NULL,
  annee       int NOT NULL,
  lundi       numeric(4, 1) DEFAULT 0,
  mardi       numeric(4, 1) DEFAULT 0,
  mercredi    numeric(4, 1) DEFAULT 0,
  jeudi       numeric(4, 1) DEFAULT 0,
  vendredi    numeric(4, 1) DEFAULT 0,
  samedi      numeric(4, 1) DEFAULT 0,
  statut      text DEFAULT 'saisie'
    CHECK (statut IN ('saisie', 'attente', 'valide', 'absent')),
  valide_par  uuid,
  valide_le   timestamptz,
  UNIQUE (employe_id, semaine, annee)
);

CREATE TABLE IF NOT EXISTS public.pointages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employe_id      uuid REFERENCES public.employes(id) ON DELETE CASCADE,
  date            date NOT NULL,
  heure_arrivee   timestamptz,
  heure_depart    timestamptz,
  duree_minutes   int,
  latitude        numeric(9, 6),
  longitude       numeric(9, 6),
  statut          text DEFAULT 'present'
    CHECK (statut IN ('present', 'absent', 'conge', 'correction')),
  note            text,
  created_at      timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.conges (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employe_id    uuid REFERENCES public.employes(id) ON DELETE CASCADE,
  type_conge    text CHECK (type_conge IN ('annuel', 'maladie', 'sans_solde', 'exceptionnel')),
  date_debut    date NOT NULL,
  date_fin      date NOT NULL,
  nb_jours      int,
  motif         text,
  statut        text DEFAULT 'demande'
    CHECK (statut IN ('demande', 'approuve', 'refuse', 'annule')),
  approuve_par  uuid,
  created_at    timestamptz DEFAULT now()
);

-- ════════════════════════════════
-- JURIDIQUE
-- ════════════════════════════════
CREATE TABLE IF NOT EXISTS public.actes_juridiques (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id               uuid REFERENCES public.erp_clients(id) ON DELETE SET NULL,
  type_acte               text NOT NULL
    CHECK (type_acte IN (
      'constitution', 'modification', 'dissolution', 'cession_parts',
      'pv_ag', 'contrat', 'convention', 'autre'
    )),
  titre                   text NOT NULL,
  reference               text UNIQUE,
  date_acte               date,
  date_depot_rc           date,
  statut                  text DEFAULT 'brouillon'
    CHECK (statut IN ('brouillon', 'en_cours', 'depose', 'valide', 'archive')),
  tribunal                text,
  notaire                 text,
  montant_honoraires      numeric(10, 2),
  documents               jsonb DEFAULT '[]',
  notes                   text,
  alerte_renouvellement   date,
  created_by              uuid,
  created_at              timestamptz DEFAULT now(),
  updated_at              timestamptz DEFAULT now()
);

-- ════════════════════════════════
-- TRIGGERS
-- ════════════════════════════════
CREATE OR REPLACE FUNCTION public.fill_tache_heures_refs()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  SELECT t.mission_id, m.client_id, m.taux_horaire_defaut
  INTO NEW.mission_id, NEW.client_id, NEW.taux_horaire
  FROM public.taches t
  JOIN public.missions m ON m.id = t.mission_id
  WHERE t.id = NEW.tache_id;
  IF NEW.taux_horaire = 0 OR NEW.taux_horaire IS NULL THEN
    SELECT taux_horaire_defaut INTO NEW.taux_horaire
    FROM public.missions WHERE id = NEW.mission_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_fill_refs ON public.tache_heures;
CREATE TRIGGER trg_fill_refs
  BEFORE INSERT ON public.tache_heures
  FOR EACH ROW EXECUTE FUNCTION public.fill_tache_heures_refs();

CREATE OR REPLACE FUNCTION public.sync_mission_avancement()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.missions SET
    heures_reelles = (
      SELECT COALESCE(SUM(h.heures), 0) FROM public.tache_heures h
      JOIN public.taches t ON t.id = h.tache_id
      WHERE t.mission_id = NEW.mission_id
    ),
    avancement = (
      SELECT CASE WHEN COUNT(*) = 0 THEN 0
        ELSE ROUND(COUNT(*) FILTER (WHERE statut = 'termine') * 100.0 / COUNT(*))
      END FROM public.taches WHERE mission_id = NEW.mission_id
    ),
    updated_at = now()
  WHERE id = NEW.mission_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_avancement ON public.taches;
CREATE TRIGGER trg_sync_avancement
  AFTER UPDATE OF statut ON public.taches
  FOR EACH ROW EXECUTE FUNCTION public.sync_mission_avancement();

CREATE OR REPLACE FUNCTION public.gen_reference(prefix text, tbl text, col text)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE n int; yr text;
BEGIN
  yr := to_char(now(), 'YYYY');
  EXECUTE format('SELECT count(*) FROM %I WHERE %I LIKE $1', tbl, col)
    INTO n USING prefix || '-' || yr || '-%';
  RETURN prefix || '-' || yr || '-' || lpad((n + 1)::text, 4, '0');
END;
$$;

CREATE OR REPLACE FUNCTION public.set_mission_reference()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.reference IS NULL THEN
    NEW.reference := public.gen_reference('MIS', 'missions', 'reference');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_mission_ref ON public.missions;
CREATE TRIGGER trg_mission_ref
  BEFORE INSERT ON public.missions
  FOR EACH ROW EXECUTE FUNCTION public.set_mission_reference();

CREATE OR REPLACE FUNCTION public.set_acte_reference()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.reference IS NULL THEN
    NEW.reference := public.gen_reference('ACT', 'actes_juridiques', 'reference');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_acte_ref ON public.actes_juridiques;
CREATE TRIGGER trg_acte_ref
  BEFORE INSERT ON public.actes_juridiques
  FOR EACH ROW EXECUTE FUNCTION public.set_acte_reference();

-- ════════════════════════════════
-- VUES
-- ════════════════════════════════
CREATE OR REPLACE VIEW public.v_timesheet_facturable AS
SELECT
  th.id, th.date, th.heures, th.facturable, th.taux_horaire,
  th.montant_facturable, th.facture_statut, th.facture_id, th.mode, th.note,
  e.id AS employe_id, e.nom AS employe_nom, e.prenom AS employe_prenom, e.poste,
  ta.id AS tache_id, ta.titre AS tache_titre, ta.statut AS tache_statut,
  m.id AS mission_id, m.reference AS mission_ref, m.titre AS mission_titre,
  m.type_facturation, m.taux_horaire_defaut, m.heures_prevues, m.budget_prevu,
  c.id AS client_id, c.raison_sociale AS client_nom, c.email AS client_email
FROM public.tache_heures th
JOIN public.employes e ON e.id = th.employe_id
JOIN public.taches ta ON ta.id = th.tache_id
JOIN public.missions m ON m.id = th.mission_id
JOIN public.erp_clients c ON c.id = th.client_id;

CREATE OR REPLACE VIEW public.v_rapport_client AS
SELECT
  client_id, client_nom,
  SUM(heures) AS heures_total,
  SUM(CASE WHEN facturable THEN heures ELSE 0 END) AS heures_facturables,
  SUM(montant_facturable) AS montant_facturable,
  SUM(CASE WHEN facture_statut = 'facture' THEN montant_facturable ELSE 0 END) AS montant_facture,
  SUM(CASE WHEN facture_statut = 'non_facture' AND facturable THEN montant_facturable ELSE 0 END) AS reste_a_facturer,
  COUNT(DISTINCT employe_id) AS nb_collaborateurs,
  COUNT(DISTINCT mission_id) AS nb_missions
FROM public.v_timesheet_facturable
GROUP BY client_id, client_nom;

CREATE OR REPLACE VIEW public.v_rapport_collaborateur AS
SELECT
  employe_id, employe_nom, employe_prenom, poste,
  SUM(heures) AS heures_total,
  SUM(CASE WHEN facturable THEN heures ELSE 0 END) AS heures_facturables,
  ROUND(SUM(CASE WHEN facturable THEN heures ELSE 0 END) / NULLIF(SUM(heures), 0) * 100, 1) AS taux_facturation,
  SUM(montant_facturable) AS valeur_produite,
  COUNT(DISTINCT mission_id) AS nb_missions,
  COUNT(DISTINCT client_id) AS nb_clients
FROM public.v_timesheet_facturable
GROUP BY employe_id, employe_nom, employe_prenom, poste;

CREATE OR REPLACE VIEW public.v_rapport_mission AS
SELECT
  mission_id, mission_ref, mission_titre, client_id, client_nom,
  type_facturation, heures_prevues, budget_prevu,
  SUM(heures) AS heures_reelles,
  SUM(CASE WHEN facturable THEN heures ELSE 0 END) AS heures_facturables,
  SUM(montant_facturable) AS montant_facturable,
  SUM(CASE WHEN facture_statut = 'facture' THEN montant_facturable ELSE 0 END) AS montant_facture,
  SUM(CASE WHEN facture_statut = 'non_facture' AND facturable THEN montant_facturable ELSE 0 END) AS reste_a_facturer,
  COUNT(DISTINCT employe_id) AS nb_collaborateurs
FROM public.v_timesheet_facturable
GROUP BY mission_id, mission_ref, mission_titre, client_id, client_nom,
  type_facturation, heures_prevues, budget_prevu;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_erp_factures_client ON public.erp_factures(client_id);
CREATE INDEX IF NOT EXISTS idx_taches_mission ON public.taches(mission_id);
CREATE INDEX IF NOT EXISTS idx_th_employe ON public.tache_heures(employe_id);
CREATE INDEX IF NOT EXISTS idx_th_mission ON public.tache_heures(mission_id);
CREATE INDEX IF NOT EXISTS idx_th_facture_statut ON public.tache_heures(facture_statut);
CREATE INDEX IF NOT EXISTS idx_employe_timesheets_employe ON public.employe_timesheets(employe_id, semaine, annee);

NOTIFY pgrst, 'reload schema';
