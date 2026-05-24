/**
 * Configuration unique des onglets client utilisée partout :
 *   - création client (mode "create")
 *   - modification client (mode "edit")
 *   - fiche détail client (mode "detail")
 *
 * La même barre d'onglets est rendue partout pour garantir une expérience cohérente.
 * En mode "create", tous les onglets sont accessibles : l'utilisateur peut préparer
 * toutes les informations en brouillon avant de cliquer sur "Créer le client".
 * Les sections sont alors persistées séquentiellement après création du client.
 */

export const CLIENT_TABS = [
  { id: "general", label: "Informations générales" },
  { id: "legal", label: "Identifiants légaux" },
  { id: "obligations", label: "Obligations du client" },
  { id: "accounting", label: "Comptabilité" },
  { id: "representative", label: "Représentant légal" },
  { id: "credentials", label: "Accès portails" },
  { id: "billing", label: "Honoraires" },
  { id: "extra", label: "Frais extra" },
  { id: "invoices", label: "Factures" },
  { id: "documents", label: "Documents" },
  { id: "crm", label: "Notes / CRM" },
] as const;

export type ClientTabId = (typeof CLIENT_TABS)[number]["id"];

export type ClientTabMode = "create" | "edit" | "detail";

/**
 * Onglets qui nécessitent obligatoirement un client persisté en base.
 * En mode "create", ces onglets restent cliquables mais affichent un message
 * informatif expliquant qu'ils seront disponibles après création.
 */
export const REQUIRES_PERSISTED_CLIENT: ClientTabId[] = ["invoices", "documents"];

export function isTabDisabled(_tabId: ClientTabId, _mode: ClientTabMode): boolean {
  // Tous les onglets sont accessibles partout. Les onglets qui nécessitent un client
  // persisté affichent leur propre état informatif dans le contenu.
  return false;
}
