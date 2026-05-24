import { createAdminClient } from "@/lib/supabase/admin";
import { createHrTask } from "./repository";

type GenerateInput = {
  period?: string;
  sources?: ("obligations" | "payroll" | "documents")[];
  createdBy: string | null;
};

function periodKey(period?: string): string {
  const d = period ? new Date(`${period}-01`) : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

async function hasSimilarActiveTask(criteria: {
  client_id?: string | null;
  obligation_id?: string | null;
  task_type?: string;
  periodKey: string;
  titlePrefix: string;
}): Promise<boolean> {
  const admin = createAdminClient();
  let q = admin
    .from("hr_tasks")
    .select("id")
    .not("status", "in", '("completed","cancelled","archived")')
    .ilike("title", `${criteria.titlePrefix}%`);

  if (criteria.client_id) q = q.eq("client_id", criteria.client_id);
  if (criteria.obligation_id) q = q.eq("obligation_id", criteria.obligation_id);
  if (criteria.task_type) q = q.eq("task_type", criteria.task_type);

  const { data } = await q.limit(1);
  if (data?.length) return true;

  const { data: metaMatch } = await admin
    .from("hr_tasks")
    .select("id, metadata")
    .contains("metadata", { auto_period: criteria.periodKey, auto_source: criteria.titlePrefix })
    .not("status", "in", '("completed","cancelled","archived")')
    .limit(1);

  return (metaMatch?.length ?? 0) > 0;
}

const OBLIGATION_TYPE_MAP: Record<string, { task_type: string; label: string }> = {
  tva: { task_type: "fiscal", label: "Déclaration TVA" },
  is: { task_type: "fiscal", label: "Déclaration IS" },
  ir: { task_type: "fiscal", label: "Déclaration IR" },
  cnss: { task_type: "social", label: "Déclaration CNSS" },
  payroll: { task_type: "payroll", label: "Paie mensuelle" },
  legal: { task_type: "legal", label: "Formalité juridique" },
  accounting: { task_type: "client", label: "Suivi comptable" },
};

export async function generateHrTasksAutomatic(
  input: GenerateInput
): Promise<{ created: number; skipped: number; errors: string[] }> {
  const admin = createAdminClient();
  const pk = periodKey(input.period);
  const sources = input.sources ?? ["obligations"];
  let created = 0;
  let skipped = 0;
  const errors: string[] = [];

  if (sources.includes("obligations")) {
    const monthEnd = new Date(pk + "-01");
    monthEnd.setMonth(monthEnd.getMonth() + 1);
    const { data: obligations, error } = await admin
      .from("obligations")
      .select("id, obligation_code, client_id, due_date, status")
      .gte("due_date", `${pk}-01`)
      .lt("due_date", monthEnd.toISOString().slice(0, 10))
      .not("status", "in", '("submitted","paid","cancelled")');

    if (error) errors.push(error.message);
    else {
      for (const ob of obligations ?? []) {
        const code = (ob.obligation_code as string)?.toLowerCase() ?? "";
        const typeKey = code.includes("tva")
          ? "tva"
          : code.includes("cnss")
            ? "cnss"
            : code.includes("ir")
              ? "ir"
              : code.includes("is")
                ? "is"
                : "client";
        const mapping = OBLIGATION_TYPE_MAP[typeKey] ?? {
          task_type: "client",
          label: "Obligation client",
        };
        const title = `${mapping.label} — ${ob.obligation_code} (${pk})`;
        const exists = await hasSimilarActiveTask({
          client_id: ob.client_id as string,
          obligation_id: ob.id,
          task_type: mapping.task_type,
          periodKey: pk,
          titlePrefix: mapping.label,
        });
        if (exists) {
          skipped += 1;
          continue;
        }
        const res = await createHrTask(
          {
            title,
            description: `Tâche auto — obligation ${ob.id}`,
            task_type: mapping.task_type,
            status: "todo",
            priority: "high",
            client_id: ob.client_id,
            obligation_id: ob.id,
            due_date: ob.due_date,
            metadata: { auto_period: pk, auto_source: mapping.label, obligation_id: ob.id },
          },
          input.createdBy
        );
        if (res.error) errors.push(res.error);
        else created += 1;
      }
    }
  }

  if (sources.includes("payroll")) {
    const title = `Préparation paie — ${pk}`;
    const exists = await hasSimilarActiveTask({
      task_type: "payroll",
      periodKey: pk,
      titlePrefix: "Préparation paie",
    });
    if (!exists) {
      const res = await createHrTask(
        {
          title,
          task_type: "payroll",
          status: "todo",
          priority: "high",
          due_date: `${pk}-25`,
          metadata: { auto_period: pk, auto_source: "payroll_cycle" },
        },
        input.createdBy
      );
      if (res.error) errors.push(res.error);
      else created += 1;
    } else skipped += 1;
  }

  return { created, skipped, errors };
}
