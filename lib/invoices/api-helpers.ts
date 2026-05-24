import { NextResponse } from "next/server";
import { requireBillingApi } from "@/lib/billing/api-auth";

export async function requireInvoiceApi() {
  return requireBillingApi();
}

export function getBaseUrl(request: Request): string {
  const env = process.env.NEXT_PUBLIC_APP_URL ?? process.env.VERCEL_URL;
  if (env) {
    return env.startsWith("http") ? env : `https://${env}`;
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
