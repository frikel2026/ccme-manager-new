import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { AiAssistantPanel } from "@/components/hr/AiAssistantPanel";

export default function HrAssistantPage() {
  return (
    <HrSectionShell
      title="Assistant Productivité IA"
      description="Surcharge, retards prédictifs, redistribution tâches et rapports automatiques."
    >
      <AiAssistantPanel />
    </HrSectionShell>
  );
}
