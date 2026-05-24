import { NextResponse } from "next/server";

export type ApiSuccess<T extends Record<string, unknown> = Record<string, unknown>> = {
  ok: true;
} & T;

export type ApiFailure = {
  ok: false;
  error: string;
  code?: string;
};

export function apiOk<T extends Record<string, unknown>>(
  data: T,
  init?: ResponseInit
): NextResponse<ApiSuccess<T>> {
  return NextResponse.json({ ok: true, ...data }, init);
}

export function apiError(
  message: string,
  status = 400,
  code?: string
): NextResponse<ApiFailure> {
  return NextResponse.json(
    { ok: false, error: message, ...(code ? { code } : {}) },
    { status }
  );
}

/** Parse JSON body — évite throw non géré sur body invalide. */
export async function parseJsonBody<T = Record<string, unknown>>(
  request: Request
): Promise<{ data: T } | { error: NextResponse<ApiFailure> }> {
  try {
    const data = (await request.json()) as T;
    return { data };
  } catch {
    return { error: apiError("Corps JSON invalide", 400, "invalid_json") };
  }
}

/** Enveloppe try/catch standard pour handlers API. */
export function withApiHandler(
  handler: (request: Request, ctx: { params?: Record<string, string> }) => Promise<Response>
) {
  return async (request: Request, routeCtx?: { params?: Promise<Record<string, string>> }) => {
    try {
      const params = routeCtx?.params ? await routeCtx.params : undefined;
      return await handler(request, { params });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Erreur serveur";
      console.error("[api]", request.method, new URL(request.url).pathname, message);
      return apiError(message, 500, "internal_error");
    }
  };
}
