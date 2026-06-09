import { PortalPage } from "@/components/templates/PortalPage";
import { CopilotPanel } from "@/components/ai/CopilotPanel";

export const dynamic = "force-dynamic";

export default function AdminAssistantPage() {
  return (
    <PortalPage
      title="CCME Copilot"
      description="Assistant interne sécurisé — réponses documentées à partir de la base validée du cabinet (fiscal, juridique, paie, missions)."
      hideHeader={false}
    >
      <CopilotPanel layout="page" />
    </PortalPage>
  );
}
