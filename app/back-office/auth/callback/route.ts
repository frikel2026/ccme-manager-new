import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/back-office/reset-password";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      const redirectUrl = new URL("/back-office/reset-password", origin);
      redirectUrl.searchParams.set("error", "invalid_link");
      return NextResponse.redirect(redirectUrl);
    }
  }

  const safeNext = next.startsWith("/") ? next : "/back-office/reset-password";
  return NextResponse.redirect(`${origin}${safeNext}`);
}
