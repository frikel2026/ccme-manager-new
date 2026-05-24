import { createErpClient } from "@/src/lib/supabase";

export type ModeleVariable = {
  id: string;
  modele_id: string;
  cle: string;
  libelle: string;
  description: string | null;
  exemple: string | null;
  obligatoire: boolean;
  ordre: number;
};

export type ModeleJuridique = {
  id: string;
  nom: string;
  code: string;
  type_doc: string;
  operation: string;
  fichier_nom: string | null;
  storage_path: string | null;
  statut: "actif" | "inactif" | "brouillon";
  description: string | null;
  created_at?: string;
  updated_at?: string;
  variables?: ModeleVariable[];
};

type ModeleRow = ModeleJuridique & {
  modele_variables?: ModeleVariable[];
};

function mapModele(row: ModeleRow): ModeleJuridique {
  const vars = row.variables ?? row.modele_variables ?? [];
  return {
    id: row.id,
    nom: row.nom,
    code: row.code,
    type_doc: row.type_doc,
    operation: row.operation,
    fichier_nom: row.fichier_nom,
    storage_path: row.storage_path,
    statut: row.statut,
    description: row.description,
    created_at: row.created_at,
    updated_at: row.updated_at,
    variables: [...vars].sort((a, b) => a.ordre - b.ordre),
  };
}

export async function fetchModeles(): Promise<ModeleJuridique[]> {
  const supabase = createErpClient();
  const { data, error } = await supabase
    .from("modeles_juridiques")
    .select("*, modele_variables(*)")
    .order("nom");
  if (error) throw new Error(error.message);
  return ((data ?? []) as ModeleRow[]).map(mapModele);
}

export async function fetchModele(id: string): Promise<ModeleJuridique> {
  const supabase = createErpClient();
  const { data, error } = await supabase
    .from("modeles_juridiques")
    .select("*, modele_variables(*)")
    .eq("id", id)
    .single();
  if (error) throw new Error(error.message);
  return mapModele(data as ModeleRow);
}

export async function createModele(
  payload: Partial<
    Pick<
      ModeleJuridique,
      "nom" | "code" | "type_doc" | "operation" | "fichier_nom" | "statut" | "description"
    >
  >
) {
  const supabase = createErpClient();
  const { data, error } = await supabase
    .from("modeles_juridiques")
    .insert({
      nom: payload.nom,
      code: payload.code?.toUpperCase(),
      type_doc: payload.type_doc,
      operation: payload.operation,
      fichier_nom: payload.fichier_nom ?? null,
      statut: payload.statut ?? "brouillon",
      description: payload.description ?? null,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ModeleJuridique;
}

export async function updateModele(id: string, payload: Partial<ModeleJuridique>) {
  const supabase = createErpClient();
  const { variables: _v, id: _id, created_at: _c, ...rest } = payload;
  const { data, error } = await supabase
    .from("modeles_juridiques")
    .update({ ...rest, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ModeleJuridique;
}

export async function deleteModele(id: string) {
  const supabase = createErpClient();
  const { error } = await supabase.from("modeles_juridiques").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function addVariable(payload: Partial<ModeleVariable>) {
  const supabase = createErpClient();
  const { data, error } = await supabase
    .from("modele_variables")
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ModeleVariable;
}

export async function updateVariable(id: string, payload: Partial<ModeleVariable>) {
  const supabase = createErpClient();
  const { data, error } = await supabase
    .from("modele_variables")
    .update(payload)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ModeleVariable;
}

export async function deleteVariable(id: string) {
  const supabase = createErpClient();
  const { error } = await supabase.from("modele_variables").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function reorderVariables(updates: { id: string; ordre: number }[]) {
  const supabase = createErpClient();
  await Promise.all(
    updates.map(({ id, ordre }) =>
      supabase.from("modele_variables").update({ ordre }).eq("id", id)
    )
  );
}
