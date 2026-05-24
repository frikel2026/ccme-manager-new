// app/api/dashboard/badges/route.ts
// Endpoint léger qui retourne tous les compteurs pour les badges sidebar

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const revalidate = 0;

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({}, { status: 401 });
    }

    const supabase = await createClient();

    const [dossierRetard, tachesRetard, echeancesUrgent, obligationsRetard] =
      await Promise.all([
        supabase
          .from("requests")
          .select("id", { count: "exact", head: true })
          .eq("statut", "EN RETARD"),
        supabase
          .from("tasks")
          .select("id", { count: "exact", head: true })
          .eq("status", "a_faire")
          .lt("due_date", new Date().toISOString()),
        supabase
          .from("monthly_status")
          .select("id", { count: "exact", head: true })
          .in("status", ["En retard", "Non commencé"])
          .lt(
            "deadline",
            new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
          ),
        supabase
          .from("monthly_status")
          .select("id", { count: "exact", head: true })
          .eq("status", "À contacter"),
      ]);

    const counts = {
      dossiers_retard: dossierRetard.count || 0,
      taches_retard: tachesRetard.count || 0,
      echeances_urgent: echeancesUrgent.count || 0,
      obligations_retard: obligationsRetard.count || 0,
      relances_ouvertes: 0,
    };

    return NextResponse.json(counts, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Badge counts error:", error);
    return NextResponse.json({
      dossiers_retard: 0,
      taches_retard: 0,
      echeances_urgent: 0,
      obligations_retard: 0,
      relances_ouvertes: 0,
    });
  }
}
