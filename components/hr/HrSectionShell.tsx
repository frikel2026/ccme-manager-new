import type { ReactNode } from "react";
import { PortalPage } from "@/components/templates/PortalPage";
import { HrModuleNav } from "./HrModuleNav";

type HrSectionShellProps = {
  title: string;
  description?: string;
  children: ReactNode;
  banner?: ReactNode;
};

export function HrSectionShell({ title, description, children, banner }: HrSectionShellProps) {
  return (
    <PortalPage title={title} description={description}>
      <HrModuleNav />
      {banner}
      {children}
    </PortalPage>
  );
}
