export type EmployeeTabId =
  | "general"
  | "dates"
  | "assignments"
  | "civil"
  | "compensation"
  | "social"
  | "documents"
  | "allocations"
  | "arabic"
  | "notes"
  | "history";

export type EmployeeTabDef = {
  id: EmployeeTabId;
  label: string;
  sensitive?: boolean;
};

export const EMPLOYEE_TABS: EmployeeTabDef[] = [
  { id: "general", label: "Informations générales" },
  { id: "dates", label: "Dates" },
  { id: "assignments", label: "Affectations" },
  { id: "civil", label: "État civil" },
  { id: "compensation", label: "Rémunération", sensitive: true },
  { id: "social", label: "Cotisations sociales", sensitive: true },
  { id: "documents", label: "Documents" },
  { id: "allocations", label: "Répartition analytique" },
  { id: "arabic", label: "Fiche arabe" },
  { id: "notes", label: "Notes RH" },
  { id: "history", label: "Historique" },
];
