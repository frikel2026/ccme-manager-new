import { redirect } from "next/navigation";

// /comptabilite → /comptabilite-en-ligne (page principale)
export default function ComptabilitePage() {
  redirect("/comptabilite-en-ligne");
}
