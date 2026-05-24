import { NextResponse } from "next/server";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const field = formData.get("field") as string | null;

  if (!file || !field) {
    return NextResponse.json({ error: "file and field required" }, { status: 400 });
  }

  const validFields = ["logo_url", "stamp_url", "signature_url"];
  if (!validFields.includes(field)) {
    return NextResponse.json({ error: "Invalid field" }, { status: 400 });
  }

  const ext = file.name.split(".").pop() ?? "png";
  const fileName = `${field.replace("_url", "")}-${Date.now()}.${ext}`;
  const filePath = `company/${fileName}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = new Uint8Array(arrayBuffer);

  const { error: uploadError } = await ctx.admin.storage
    .from("company-assets")
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    // Try creating the bucket first
    await ctx.admin.storage.createBucket("company-assets", { public: true });
    const { error: retryError } = await ctx.admin.storage
      .from("company-assets")
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: true,
      });
    if (retryError) {
      return NextResponse.json({ error: retryError.message }, { status: 500 });
    }
  }

  const { data: urlData } = ctx.admin.storage
    .from("company-assets")
    .getPublicUrl(filePath);

  const publicUrl = urlData.publicUrl;

  // Update company settings with the new URL
  const { data: existing } = await ctx.admin
    .from("company_settings")
    .select("id")
    .limit(1)
    .single();

  if (existing) {
    await ctx.admin
      .from("company_settings")
      .update({ [field]: publicUrl, updated_at: new Date().toISOString() })
      .eq("id", existing.id);
  } else {
    await ctx.admin
      .from("company_settings")
      .insert({ company_name: "Consulting Maghreb Expertise", [field]: publicUrl } as Record<string, unknown>);
  }

  return NextResponse.json({ ok: true, url: publicUrl });
}
