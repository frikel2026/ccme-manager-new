/**
 * Types Supabase ERP — compléter via `supabase gen types typescript`.
 * Stub minimal pour compilation stricte des hooks ERP.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      cabinet_settings: {
        Row: {
          id: string;
          raison_sociale: string | null;
          rc: string | null;
          if_numero: string | null;
          ice: string | null;
          cnss: string | null;
          patente: string | null;
          adresse: string | null;
          ville: string | null;
          code_postal: string | null;
          telephone: string | null;
          email: string | null;
          site_web: string | null;
          logo_url: string | null;
          rib_banque: string | null;
          rib_agence: string | null;
          rib_compte: string | null;
          rib_cle: string | null;
          mentions_legales: string | null;
          updated_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["cabinet_settings"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["cabinet_settings"]["Row"]>;
      };
      portal_settings: {
        Row: {
          id: string;
          portail_client_actif: boolean | null;
          portail_employe_actif: boolean | null;
          paiement_cmi: boolean | null;
          paiement_stripe: boolean | null;
          paiement_virement: boolean | null;
          docs_visibles: unknown;
          notif_nouvelle_facture: boolean | null;
          notif_rappel_echeance: boolean | null;
          notif_retard: boolean | null;
          timesheet_mode: "checkin" | "manuel" | null;
          heures_hebdo_cible: number | null;
          geolocalisation: boolean | null;
          validation_manager: boolean | null;
          updated_at: string | null;
          config_extra: unknown;
        };
        Insert: Partial<Database["public"]["Tables"]["portal_settings"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["portal_settings"]["Row"]>;
      };
      erp_clients: {
        Row: {
          id: string;
          clerk_user_id: string | null;
          raison_sociale: string;
          ice: string | null;
          email: string | null;
          statut: string | null;
          created_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["erp_clients"]["Row"]> & {
          raison_sociale: string;
        };
        Update: Partial<Database["public"]["Tables"]["erp_clients"]["Row"]>;
      };
      erp_factures: {
        Row: {
          id: string;
          client_id: string | null;
          numero: string | null;
          montant_ht: number | null;
          tva_pct: number | null;
          montant_ttc: number | null;
          statut: string | null;
          date_emission: string | null;
          date_echeance: string | null;
          pdf_url: string | null;
          lignes: Json | null;
        };
        Insert: Partial<Database["public"]["Tables"]["erp_factures"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["erp_factures"]["Row"]>;
      };
      employes: {
        Row: {
          id: string;
          clerk_user_id: string | null;
          matricule: string | null;
          nom: string;
          prenom: string;
          email: string | null;
          poste: string | null;
          statut: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["employes"]["Row"]> & {
          nom: string;
          prenom: string;
        };
        Update: Partial<Database["public"]["Tables"]["employes"]["Row"]>;
      };
      missions: {
        Row: {
          id: string;
          reference: string | null;
          titre: string;
          description: string | null;
          client_id: string | null;
          type_mission: string;
          responsable_id: string | null;
          statut: string | null;
          avancement: number | null;
          heures_prevues: number | null;
          heures_reelles: number | null;
          date_debut: string | null;
          date_fin_prevue: string | null;
          type_facturation: string | null;
          taux_horaire_defaut: number | null;
          priorite: string | null;
          budget_prevu: number | null;
          updated_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["missions"]["Row"]> & {
          titre: string;
          type_mission: string;
        };
        Update: Partial<Database["public"]["Tables"]["missions"]["Row"]>;
      };
      taches: {
        Row: {
          id: string;
          mission_id: string | null;
          titre: string;
          description: string | null;
          assigne_a: string | null;
          date_echeance: string | null;
          statut: string | null;
          ordre: number | null;
          heures_estimees: number | null;
          heures_reelles: number | null;
          priorite: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["taches"]["Row"]> & { titre: string };
        Update: Partial<Database["public"]["Tables"]["taches"]["Row"]>;
      };
      tache_heures: {
        Row: {
          id: string;
          tache_id: string | null;
          employe_id: string | null;
          mission_id: string | null;
          client_id: string | null;
          staff_id: string | null;
          admin_client_id: number | null;
          timesheet_mission_id: string | null;
          timesheet_task_id: string | null;
          dossier_id: string | null;
          obligation_id: string | null;
          date: string;
          heures: number;
          mode: string | null;
          categorie: string | null;
          sous_categorie: string | null;
          category_code: string | null;
          obligation_code: string | null;
          obligation_label: string | null;
          description: string | null;
          facturable: boolean | null;
          taux_horaire: number | null;
          montant_facturable: number | null;
          facture_statut: string | null;
          facture_id: string | null;
          note: string | null;
          started_at: string | null;
          ended_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["tache_heures"]["Row"]> & {
          date: string;
          heures: number;
        };
        Update: Partial<Database["public"]["Tables"]["tache_heures"]["Row"]>;
      };
      employe_timesheets: {
        Row: {
          id: string;
          employe_id: string | null;
          semaine: number;
          annee: number;
          lundi: number | null;
          mardi: number | null;
          mercredi: number | null;
          jeudi: number | null;
          vendredi: number | null;
          samedi: number | null;
          statut: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["employe_timesheets"]["Row"]> & {
          semaine: number;
          annee: number;
        };
        Update: Partial<Database["public"]["Tables"]["employe_timesheets"]["Row"]>;
      };
      actes_juridiques: {
        Row: {
          id: string;
          client_id: string | null;
          type_acte: string;
          titre: string;
          reference: string | null;
          date_acte: string | null;
          date_depot_rc: string | null;
          statut: string | null;
          tribunal: string | null;
          notaire: string | null;
          montant_honoraires: number | null;
          documents: unknown;
          notes: string | null;
          alerte_renouvellement: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["actes_juridiques"]["Row"]> & {
          type_acte: string;
          titre: string;
        };
        Update: Partial<Database["public"]["Tables"]["actes_juridiques"]["Row"]>;
      };
      pointages: {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
      };
    };
    Views: {
      v_timesheet_facturable: { Row: Record<string, unknown> };
      v_rapport_client: { Row: Record<string, unknown> };
      v_rapport_collaborateur: { Row: Record<string, unknown> };
      v_rapport_mission: { Row: Record<string, unknown> };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
};
