import { redirect } from "next/navigation";
import { ClientMobileNav, ClientSidebar } from "@/components/layout/ClientSidebar";
import { Header } from "@/components/layout/Header";
import { APP_NAME } from "@/lib/constants";
import { isSupabasePublicConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Portail client — exige une session Supabase Auth.
 * TODO: ajouter une table public.client_profiles pour valider le statut "client" et
 * lier l'utilisateur à un dossier (similaire à staff_profiles côté back-office).
 */
export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (isSupabasePublicConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      redirect("/back-office/login?redirectTo=/client/dashboard");
    }
  } else if (process.env.NODE_ENV !== "development") {
    redirect("/back-office/login");
  }
  return (
    <div className="flex min-h-full bg-[var(--ccme-surface)]">
      <div className="hidden md:block">
        <ClientSidebar />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <ClientMobileNav />
        <Header title={APP_NAME} subtitle="Espace client" />
        <div className="flex-1 overflow-auto">{children}</div>
      </div>
    </div>
  );
}
