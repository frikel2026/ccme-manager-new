import { redirect } from "next/navigation";
import { FORMALITIES_BASE } from "@/lib/compliance/constants";

export const dynamic = "force-dynamic";

/** Ancienne route « Tâches & missions » → module cabinet Obligations & Formalités */
export default function HrTasksRedirectPage() {
  redirect(FORMALITIES_BASE);
}
