import { CreationDetailTemplate } from "@/components/creation-entreprise/CreationDetailTemplate";
import { creationDetailBySlug } from "@/lib/content/creation-entreprise";

export default function Page() {
  return <CreationDetailTemplate content={creationDetailBySlug["societe-civile"]} />;
}
