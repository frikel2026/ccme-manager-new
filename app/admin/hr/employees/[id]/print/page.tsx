import { notFound } from "next/navigation";
import { loadStaffCompleteProfile } from "@/lib/hr/staff-complete/repository";
import { staffFullName } from "@/lib/auth/staff-roles";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canViewSensitiveHrData } from "@/lib/hr/permissions";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string; section?: string }>;
};

export default async function EmployeePrintPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { lang = "fr", section = "general" } = await searchParams;
  const session = await getStaffSessionFromRequest();
  const { profile } = await loadStaffCompleteProfile(id);
  if (!profile) notFound();

  const canSensitive = session ? canViewSensitiveHrData(session.role) : false;
  const name = staffFullName(profile.first_name, profile.last_name);
  const isAr = lang === "ar";

  return (
    <div className="print-page mx-auto max-w-3xl bg-white p-8 text-slate-900" dir={isAr ? "rtl" : "ltr"}>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-page, .print-page * { visibility: visible; }
          .print-page { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>
      <h1 className="text-2xl font-semibold">
        {isAr ? "بطاقة الموظف" : "Fiche collaborateur"}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        CCME Manager · {new Date().toLocaleDateString(isAr ? "ar-MA" : "fr-FR")}
      </p>

      {isAr && profile.arabic ? (
        <table className="mt-8 w-full text-sm">
          <tbody>
            <tr className="border-b"><th className="py-2 text-slate-500">النسب</th><td>{profile.arabic.arabic_last_name}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">الاسم</th><td>{profile.arabic.arabic_first_name}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">العنوان</th><td>{profile.arabic.arabic_address}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">المدينة</th><td>{profile.arabic.arabic_city}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">رقم البطاقة الوطنية</th><td>{profile.arabic.arabic_cin}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">المنصب</th><td>{profile.arabic.arabic_position}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">رقم الضمان الاجتماعي</th><td>{profile.arabic.arabic_cnss_number}</td></tr>
            {canSensitive && (
              <tr className="border-b"><th className="py-2 text-slate-500">الأجرة</th><td>{profile.arabic.arabic_salary}</td></tr>
            )}
          </tbody>
        </table>
      ) : section === "compensation" && canSensitive ? (
        <table className="mt-8 w-full text-sm">
          <tbody>
            <tr className="border-b"><th className="py-2 text-slate-500">Salaire de base</th><td>{profile.compensation?.base_salary ?? "—"}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">Net à payer</th><td>{profile.compensation?.net_pay ?? "—"}</td></tr>
          </tbody>
        </table>
      ) : section === "social" ? (
        <table className="mt-8 w-full text-sm">
          <tbody>
            <tr className="border-b"><th className="py-2 text-slate-500">CNSS</th><td>{profile.social?.cnss_number ?? "—"}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">CIMR</th><td>{profile.social?.cimr_number ?? "—"}</td></tr>
          </tbody>
        </table>
      ) : (
        <table className="mt-8 w-full text-sm">
          <tbody>
            <tr className="border-b"><th className="py-2 text-slate-500">Nom</th><td>{name}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">Email</th><td>{profile.email}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">Département</th><td>{profile.department ?? "—"}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">Poste</th><td>{profile.job_title ?? "—"}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">Embauche</th><td>{profile.hire_date ?? "—"}</td></tr>
            <tr className="border-b"><th className="py-2 text-slate-500">CNSS</th><td>{profile.social?.cnss_number ?? "—"}</td></tr>
          </tbody>
        </table>
      )}

      <script
        dangerouslySetInnerHTML={{
          __html: "if (typeof window !== 'undefined') setTimeout(() => window.print(), 400);",
        }}
      />
    </div>
  );
}
