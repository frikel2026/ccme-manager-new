"use client";

import { useEffect, useState } from "react";
import type { ReferentialOptions } from "./EmployeeFormPanels";

export function useEmployeeReferentialOptions(enabled = true) {
  const [options, setOptions] = useState<ReferentialOptions>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const r = await fetch("/api/admin/hr/referentials/options");
        const data = await r.json();
        if (!cancelled && data.ok && data.options) setOptions(data.options);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { options, loading };
}
