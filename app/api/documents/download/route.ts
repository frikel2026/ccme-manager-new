import { NextResponse } from "next/server";
import { verifyStaffApiAccess } from "@/lib/auth/verify-staff-api";
import { createClientFromRequest } from "@/lib/supabase/route-client";
import {
  assertDocxZipBuffer,
  decodeSupabaseBytea,
} from "@/lib/templates/decode-bytea";

export const runtime = "nodejs";

/**
 * GET /api/documents/download?id=<generated_document_uuid>
 * Télécharge le fichier généré (output_data BYTEA).
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Paramètre id requis" }, { status: 400 });
    }

    const supabase = await createClientFromRequest(request);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const staff = await verifyStaffApiAccess(supabase, user.id);

    if (!staff) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    const { data: doc, error } = await supabase
      .from("generated_documents")
      .select("output_file_name, output_mime_type, output_data, organization_id")
      .eq("id", id)
      .eq("organization_id", staff.organizationId)
      .single();

    if (error || !doc?.output_data) {
      return NextResponse.json({ error: "Document introuvable" }, { status: 404 });
    }

    const buffer = decodeSupabaseBytea(doc.output_data, "output_data");
    assertDocxZipBuffer(buffer, "document téléchargé");
    const fileName = (doc.output_file_name ?? "document_genere.docx").replace(
      /[^\w.\- ]+/g,
      "_"
    );
    const mime =
      doc.output_mime_type ??
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": String(buffer.byteLength),
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
