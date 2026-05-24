import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  canAccessErpPath,
  getRoleFromSessionClaims,
  resolveErpPermission,
} from "@/src/lib/roles";

const isErpRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/clients(.*)",
  "/erp/facturation(.*)",
  "/erp/comptabilite(.*)",
  "/conformite(.*)",
  "/juridique(.*)",
  "/missions(.*)",
  "/rh(.*)",
  "/ged(.*)",
  "/admin/parametres(.*)",
  "/admin/logiciels(.*)",
  "/portail/employe(.*)",
  "/portail/client(.*)",
]);

function signInRedirect(request: Request, returnPath: string) {
  const url = new URL("/sign-in", request.url);
  url.searchParams.set("redirect_url", returnPath);
  return NextResponse.redirect(url);
}

export default clerkMiddleware(async (auth, request) => {
  const pathname = request.nextUrl.pathname;

  if (!isErpRoute(request)) {
    return NextResponse.next();
  }

  const permission = resolveErpPermission(pathname);
  if (!permission) {
    return NextResponse.next();
  }

  const { userId, sessionClaims } = await auth();

  if (!userId) {
    return signInRedirect(request, pathname);
  }

  const role = getRoleFromSessionClaims(sessionClaims);

  if (!canAccessErpPath(pathname, role)) {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/clients/:path*",
    "/erp/facturation/:path*",
    "/erp/comptabilite/:path*",
    "/conformite/:path*",
    "/juridique/:path*",
    "/missions/:path*",
    "/rh/:path*",
    "/ged/:path*",
    "/admin/parametres/:path*",
    "/admin/logiciels/:path*",
    "/portail/employe/:path*",
    "/portail/client/:path*",
  ],
};
