import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { CATALOG_SEED_ROWS, type CatalogSeedRow } from "@/lib/compliance/formalities/catalog-seed";
import { TIMESHEET_STATIC_CATALOG } from "./obligation-catalog-static";
import type { TimesheetObligationGroup, TimesheetObligationOption } from "./types";
import { OBL_ID_PREFIX } from "./obligation-selection";

/** Libellés affichés dans le select Timesheet */
export const TIMESHEET_CATEGORY_ORDER = [
  "fiscale",
  "sociale",
  "juridique",
  "office_changes",
  "administrative",
  "cabinet",
  "comptable",
] as const;

export const TIMESHEET_CATEGORY_LABELS: Record<string, string> = {
  fiscale: "Obligations fiscales",
  sociale: "Obligations sociales",
  juridique: "Obligations juridiques",
  office_changes: "Office des Changes",
  office_change: "Office des Changes",
  administrative: "Formalités administratives",
  cabinet: "Autres formalités",
  autre: "Autres formalités",
  comptable: "Autres formalités",
  locale: "Obligations fiscales",
};

/** Compléments catalogue (sans doublon de code) */
const TIMESHEET_CATALOG_EXTRAS: CatalogSeedRow[] = [
  {
    code: "tva_regularisation",
    label: "Déclaration TVA annuelle / régularisation TVA",
    category: "fiscale",
    subcategory_code: "tva",
    periodicity: "annual",
    is_active: true,
  },
  {
    code: "ras_dividendes",
    label: "RAS produits des actions, parts sociales et revenus assimilés",
    category: "fiscale",
    subcategory_code: "ras",
    periodicity: "monthly",
    is_active: true,
  },
  {
    code: "ras_placements_fixe",
    label: "RAS produits de placements à revenu fixe",
    category: "fiscale",
    subcategory_code: "ras",
    periodicity: "monthly",
    is_active: true,
  },
  {
    code: "tableau_deductions_tva",
    label: "Tableau des déductions TVA",
    category: "fiscale",
    subcategory_code: "tva",
    periodicity: "monthly",
    is_active: true,
  },
  {
    code: "attestation_fiscale_ts",
    label: "Demande d'attestation fiscale",
    category: "fiscale",
    subcategory_code: "autres_fiscales",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "suivi_paiement_dgi",
    label: "Suivi paiement DGI",
    category: "fiscale",
    subcategory_code: "autres_fiscales",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "recu_quittance_dgi",
    label: "Dépôt reçu / quittance DGI",
    category: "fiscale",
    subcategory_code: "autres_fiscales",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "cnss_bordereau",
    label: "Bordereau CNSS",
    category: "sociale",
    subcategory_code: "cnss_paie",
    periodicity: "monthly",
    is_active: true,
  },
  {
    code: "contrat_travail",
    label: "Contrat de travail",
    category: "sociale",
    subcategory_code: "contrats_rh",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "suivi_conges",
    label: "Suivi congés",
    category: "sociale",
    subcategory_code: "contrats_rh",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "preparation_paie",
    label: "Préparation paie",
    category: "sociale",
    subcategory_code: "cnss_paie",
    periodicity: "monthly",
    is_active: true,
  },
  {
    code: "dossier_salarie",
    label: "Dossier salarié",
    category: "sociale",
    subcategory_code: "contrats_rh",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "maj_infos_salaries",
    label: "Mise à jour informations salariés",
    category: "sociale",
    subcategory_code: "contrats_rh",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "ago_annuelle",
    label: "AGO annuelle",
    category: "juridique",
    subcategory_code: "ago_annuel",
    periodicity: "annual",
    is_active: true,
  },
  {
    code: "beneficiaires_effectifs",
    label: "Bénéficiaires effectifs",
    category: "juridique",
    subcategory_code: "registres",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "registre_associes",
    label: "Registre des associés",
    category: "juridique",
    subcategory_code: "registres",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "registre_decisions",
    label: "Registre des décisions",
    category: "juridique",
    subcategory_code: "registres",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "legalisation_documents",
    label: "Légalisation documents",
    category: "juridique",
    subcategory_code: "registres",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "certification_conforme",
    label: "Certification conforme",
    category: "juridique",
    subcategory_code: "registres",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "suivi_tribunal",
    label: "Suivi dossier tribunal",
    category: "juridique",
    subcategory_code: "registres",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "archivage_juridique",
    label: "Archivage juridique",
    category: "juridique",
    subcategory_code: "registres",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "oc_services_etrangers",
    label: "Déclaration services étrangers",
    category: "office_changes",
    subcategory_code: "devises",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "oc_assistance_technique",
    label: "Assistance technique étrangère",
    category: "office_changes",
    subcategory_code: "devises",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "oc_redevances_licences",
    label: "Redevances et licences",
    category: "office_changes",
    subcategory_code: "devises",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "oc_paiement_fournisseur",
    label: "Paiement fournisseur étranger",
    category: "office_changes",
    subcategory_code: "devises",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "oc_creances_dettes",
    label: "Déclaration créances et dettes extérieures",
    category: "office_changes",
    subcategory_code: "devises",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "oc_archivage",
    label: "Archivage documents Office des Changes",
    category: "office_changes",
    subcategory_code: "devises",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "creation_ice",
    label: "Demande attestation ICE",
    category: "administrative",
    subcategory_code: "identifiants",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "creation_if",
    label: "Création identifiant fiscal",
    category: "administrative",
    subcategory_code: "identifiants",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "creation_cnss_id",
    label: "Création identifiant CNSS",
    category: "administrative",
    subcategory_code: "identifiants",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "dossier_commune",
    label: "Dossier commune",
    category: "administrative",
    subcategory_code: "divers_admin",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "retrait_doc_admin",
    label: "Retrait document administratif",
    category: "administrative",
    subcategory_code: "divers_admin",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "numerisation_documents",
    label: "Numérisation documents",
    category: "cabinet",
    subcategory_code: "ged",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "upload_ged",
    label: "Upload GED",
    category: "cabinet",
    subcategory_code: "ged",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "rdv_client",
    label: "Rendez-vous client",
    category: "cabinet",
    subcategory_code: "conseil",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "mission_exceptionnelle",
    label: "Mission exceptionnelle",
    category: "cabinet",
    subcategory_code: "missions_cabinet",
    periodicity: "one_off",
    is_active: true,
  },
  {
    code: "autre_intervention",
    label: "Autre intervention",
    category: "cabinet",
    subcategory_code: "missions_cabinet",
    periodicity: "one_off",
    is_active: true,
  },
];

function mergeCatalogRows(rows: CatalogSeedRow[]): CatalogSeedRow[] {
  const byCode = new Map<string, CatalogSeedRow>();
  for (const row of [...TIMESHEET_STATIC_CATALOG, ...CATALOG_SEED_ROWS, ...TIMESHEET_CATALOG_EXTRAS, ...rows]) {
    if (!row.code || !row.label) continue;
    if (!byCode.has(row.code)) byCode.set(row.code, row);
  }
  return [...byCode.values()].sort((a, b) => {
    const ai = TIMESHEET_CATEGORY_ORDER.indexOf(
      a.category as (typeof TIMESHEET_CATEGORY_ORDER)[number]
    );
    const bi = TIMESHEET_CATEGORY_ORDER.indexOf(
      b.category as (typeof TIMESHEET_CATEGORY_ORDER)[number]
    );
    if (ai !== bi) return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    return a.label.localeCompare(b.label, "fr");
  });
}

async function loadCatalogFromDb(
  admin: ReturnType<typeof createAdminClient>
): Promise<CatalogSeedRow[]> {
  const { data, error } = await admin
    .from("obligations_catalog")
    .select("code, label, category, subcategory_code, periodicity, is_active")
    .eq("is_active", true)
    .order("category")
    .limit(500);

  if (error) {
    console.error("[timesheet] obligations_catalog:", error.message);
    return mergeCatalogRows([]);
  }

  return mergeCatalogRows(
    (data ?? []).map((r) => ({
      code: String(r.code),
      label: String(r.label),
      category: String(r.category),
      subcategory_code: String(r.subcategory_code ?? ""),
      periodicity: String(r.periodicity ?? "one_off"),
      is_active: Boolean(r.is_active ?? true),
    }))
  );
}

function catalogToOption(row: CatalogSeedRow): TimesheetObligationOption {
  const cat = row.category;
  return {
    id: `${OBL_ID_PREFIX.catalog}${row.code}`,
    label: row.label,
    category: cat,
    categoryLabel: TIMESHEET_CATEGORY_LABELS[cat] ?? cat,
    source: "catalog",
    catalogCode: row.code,
  };
}

function groupCatalogOptions(options: TimesheetObligationOption[]): TimesheetObligationGroup[] {
  const groups: TimesheetObligationGroup[] = [];
  for (const cat of TIMESHEET_CATEGORY_ORDER) {
    const opts = options.filter((o) => o.category === cat);
    if (opts.length === 0) continue;
    groups.push({
      groupKey: cat,
      label: TIMESHEET_CATEGORY_LABELS[cat] ?? cat,
      options: opts,
    });
  }
  const other = options.filter(
    (o) => !TIMESHEET_CATEGORY_ORDER.includes(o.category as (typeof TIMESHEET_CATEGORY_ORDER)[number])
  );
  if (other.length > 0) {
    groups.push({ groupKey: "autres", label: "Autres", options: other });
  }
  return groups;
}

const OBLIGATION_TERMINAL = "termine,paye,annule,archive,cancelled,completed,submitted,paid";

async function loadFiscalObligationOptions(
  admin: ReturnType<typeof createAdminClient>,
  clientDbId?: number | string | null
): Promise<TimesheetObligationOption[]> {
  try {
    let query = admin
      .from("obligations_fiscales")
      .select("id, code, label, periodicite, client_id")
      .order("label")
      .limit(120);

    if (clientDbId != null && clientDbId !== "") {
      query = query.or(`client_id.is.null,client_id.eq.${clientDbId}`);
    } else {
      query = query.is("client_id", null);
    }

    const { data, error } = await query;
    if (error) {
      console.warn("[timesheet] obligations_fiscales:", error.message);
      return [];
    }

    return (data ?? []).map((row) => ({
      id: String(row.id),
      label: String(row.label),
      category: "fiscale",
      categoryLabel: "Obligations fiscales récurrentes",
      source: "fiscal" as const,
      fiscalObligationId: String(row.id),
      catalogCode: String(row.code),
    }));
  } catch {
    return [];
  }
}

async function loadClientObligationOptions(
  admin: ReturnType<typeof createAdminClient>,
  clientDbId: number | string,
  catalogByCode: Map<string, CatalogSeedRow>
): Promise<TimesheetObligationOption[]> {
  const items: TimesheetObligationOption[] = [];
  const seenCodes = new Set<string>();
  const seenIds = new Set<string>();

  const add = (opt: TimesheetObligationOption) => {
    if (seenIds.has(opt.id)) return;
    seenIds.add(opt.id);
    if (opt.catalogCode) seenCodes.add(opt.catalogCode);
    items.push(opt);
  };

  for (const select of [
    "id, title, obligation_code, subcategory_code, status, due_date",
    "id, obligation_code, status, due_date",
  ]) {
    const { data, error } = await admin
      .from("obligations")
      .select(select)
      .eq("client_id", clientDbId)
      .not("status", "in", `(${OBLIGATION_TERMINAL})`)
      .order("due_date", { ascending: true })
      .limit(80);

    if (!error && data?.length) {
      for (const row of data as unknown as Array<{
        id: string;
        title?: string;
        obligation_code?: string;
        subcategory_code?: string;
      }>) {
        const code = row.obligation_code ?? "";
        const catRow = code ? catalogByCode.get(code) : undefined;
        const cat = catRow?.category ?? "fiscale";
        add({
          id: `${OBL_ID_PREFIX.instance}${row.id}`,
          label: String(row.title ?? catRow?.label ?? code ?? row.id),
          category: cat,
          categoryLabel: TIMESHEET_CATEGORY_LABELS[cat] ?? cat,
          source: "client",
          obligationId: row.id,
          catalogCode: code || null,
        });
      }
      break;
    }
    if (error) console.error("[timesheet] client obligations:", error.message);
  }

  const { data: clientObl } = await admin
    .from("client_obligations")
    .select("id, obligation_code, notes, status")
    .eq("client_id", clientDbId)
    .eq("enabled", true)
    .limit(120);

  for (const row of clientObl ?? []) {
    const code = String(row.obligation_code ?? "");
    if (!code || seenCodes.has(code)) continue;
    const catRow = catalogByCode.get(code);
    const cat = catRow?.category ?? "fiscale";
    add({
      id: `${OBL_ID_PREFIX.clientConfig}${row.id}`,
      label: String(row.notes ?? catRow?.label ?? code),
      category: cat,
      categoryLabel: TIMESHEET_CATEGORY_LABELS[cat] ?? cat,
      source: "client",
      catalogCode: code,
      clientObligationId: String(row.id),
    });
  }

  return items;
}

export type TimesheetObligationLoadResult = {
  groups: TimesheetObligationGroup[];
  flat: TimesheetObligationOption[];
  catalogCount: number;
  clientCount: number;
  error: string | null;
};

export async function loadTimesheetObligationOptions(
  clientDbId?: number | string | null
): Promise<TimesheetObligationLoadResult> {
  const catalogRows = isSupabaseAdminConfigured()
    ? await loadCatalogFromDb(createAdminClient())
    : mergeCatalogRows([]);
  const catalogByCode = new Map(catalogRows.map((r) => [r.code, r]));
  const catalogOptions = catalogRows.map(catalogToOption);

  let clientOptions: TimesheetObligationOption[] = [];
  let fiscalOptions: TimesheetObligationOption[] = [];
  let error: string | null = null;

  if (clientDbId != null && isSupabaseAdminConfigured()) {
    const admin = createAdminClient();
    try {
      [clientOptions, fiscalOptions] = await Promise.all([
        loadClientObligationOptions(admin, clientDbId, catalogByCode),
        loadFiscalObligationOptions(admin, clientDbId),
      ]);
    } catch (e) {
      error = e instanceof Error ? e.message : "Erreur chargement obligations client";
    }
  } else if (isSupabaseAdminConfigured()) {
    fiscalOptions = await loadFiscalObligationOptions(createAdminClient());
  }

  const fiscalCodes = new Set(
    fiscalOptions.map((o) => o.catalogCode).filter(Boolean) as string[]
  );
  const catalogFiltered = catalogOptions.filter(
    (o) => !o.catalogCode || !fiscalCodes.has(o.catalogCode)
  );

  const groups: TimesheetObligationGroup[] = [];

  if (clientOptions.length > 0) {
    groups.push({
      groupKey: "client",
      label: "Obligations du client",
      options: clientOptions,
    });
  }

  if (fiscalOptions.length > 0) {
    groups.push({
      groupKey: "fiscal",
      label: "Obligations fiscales récurrentes",
      options: fiscalOptions,
    });
  }

  const catalogGroups = groupCatalogOptions(catalogFiltered);
  if (catalogGroups.length > 0) {
    groups.push({
      groupKey: "library",
      label: "Bibliothèque générale",
      options: [],
      isSectionHeader: true,
    });
    groups.push(...catalogGroups);
  }

  const flat = [...clientOptions, ...fiscalOptions, ...catalogFiltered];

  return {
    groups,
    flat,
    catalogCount: catalogFiltered.length,
    clientCount: clientOptions.length,
    error: flat.length === 0 ? "Bibliothèque obligations indisponible" : error,
  };
}

export function findObligationOption(
  flat: TimesheetObligationOption[],
  id: string
): TimesheetObligationOption | undefined {
  return flat.find((o) => o.id === id);
}
