import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/src/lib/supabase";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

/** Retourne l'URL PDF signée d'une facture ERP. */
export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from("erp_factures")
      .select("pdf_url, numero")
      .eq("id", id)
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const row = data as { pdf_url: string | null; numero: string | null } | null;
    if (!row?.pdf_url) {
      return NextResponse.json({ error: "PDF non disponible" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, pdf_url: row.pdf_url, numero: row.numero });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
