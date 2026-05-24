import { PublicServicePage } from "@/components/templates/PublicServicePage";
import { fiscaliteContent } from "@/lib/content/public-services";

export default function FiscalitePage() {
  return <PublicServicePage {...fiscaliteContent} />;
}
