import { STATUS_COLORS, STATUS_LABELS } from "@/lib/compliance/constants";
import type { ObligationStatus } from "@/lib/compliance/types";
import { cn } from "@/lib/utils";

export function ObligationStatusBadge({ status }: { status: ObligationStatus | string }) {
  const s = status in STATUS_LABELS ? (status as ObligationStatus) : "a_preparer";
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold leading-tight",
        STATUS_COLORS[s] ?? STATUS_COLORS.a_preparer
      )}
    >
      {STATUS_LABELS[s] ?? status}
    </span>
  );
}
