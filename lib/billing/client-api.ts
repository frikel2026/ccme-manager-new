"use client";

import { useRouter } from "next/navigation";

export async function billingApi<T = Record<string, unknown>>(
  path: string,
  init?: RequestInit
): Promise<{ ok: boolean; error?: string; data?: T }> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", ...init?.headers },
    ...init,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: (json as { error?: string }).error ?? res.statusText };
  return { ok: true, data: json as T };
}

export function useBillingRefresh() {
  const router = useRouter();
  return () => router.refresh();
}
