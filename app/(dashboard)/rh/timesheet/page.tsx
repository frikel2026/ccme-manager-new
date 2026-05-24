import { redirect } from "next/navigation";

/** Portail ERP Clerk — timesheet géré dans le back-office admin */
export default function ErpTimesheetPage() {
  redirect("/admin/hr/timesheets");
}
