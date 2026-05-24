import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { validateSupabasePublicConfig } from "@/lib/supabase/env";

export async function updateSession(request: NextRequest) {
  const validated = validateSupabasePublicConfig();

  if (!validated.ok) {
    return NextResponse.next({ request });
  }

  const { url, anonKey } = validated.config;

  // En-tête utilisé par les Server Components pour connaître le chemin courant.
  request.headers.set("x-pathname", request.nextUrl.pathname);

  let supabaseResponse = NextResponse.next({ request });
  supabaseResponse.headers.set("x-pathname", request.nextUrl.pathname);

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        supabaseResponse.headers.set("x-pathname", request.nextUrl.pathname);
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isAdmin = pathname.startsWith("/admin");
  const isLogin =
    pathname.startsWith("/admin/login") ||
    pathname.startsWith("/back-office/login");
  const isBackOfficeAuth =
    pathname.startsWith("/back-office/forgot-password") ||
    pathname.startsWith("/back-office/reset-password") ||
    pathname.startsWith("/back-office/auth/");

  if (isAdmin && !isLogin && !user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/admin/login";
    redirectUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (isLogin && user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname =
      request.nextUrl.searchParams.get("redirectTo") || "/admin/dashboard";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  if (isBackOfficeAuth) {
    return supabaseResponse;
  }

  return supabaseResponse;
}
