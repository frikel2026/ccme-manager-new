import { describe, expect, it } from "@jest/globals";
import {
  assertCopilotAccess,
  canIngestDocuments,
  canReadConversation,
  canUseCopilot,
  CopilotAccessDeniedError,
  documentAllowedForRole,
  resolveCopilotOrganizationId,
} from "./permissions";

describe("copilot permissions", () => {
  const accountant = { userId: "u-1", role: "accountant", organizationId: null };
  const admin = { userId: "u-2", role: "admin", organizationId: null };
  const viewer = { userId: "u-3", role: "viewer", organizationId: null };

  it("allows back-office roles", () => {
    expect(canUseCopilot(accountant)).toBe(true);
    expect(canUseCopilot({ ...accountant, role: "Comptable" })).toBe(true);
  });

  it("denies unknown roles", () => {
    expect(canUseCopilot({ ...accountant, role: "client_portal" })).toBe(false);
    expect(() => assertCopilotAccess({ ...accountant, role: "guest" })).toThrow(
      CopilotAccessDeniedError
    );
  });

  it("restricts ingestion to managers+", () => {
    expect(canIngestDocuments("manager")).toBe(true);
    expect(canIngestDocuments("admin")).toBe(true);
    expect(canIngestDocuments("accountant")).toBe(false);
  });

  it("lets admins read any conversation", () => {
    expect(canReadConversation(admin, "other-user")).toBe(true);
    expect(canReadConversation(viewer, "other-user")).toBe(false);
    expect(canReadConversation(viewer, viewer.userId)).toBe(true);
  });

  it("filters documents by allowed roles", () => {
    expect(documentAllowedForRole([], "accountant")).toBe(true);
    expect(documentAllowedForRole(["admin", "manager"], "accountant")).toBe(false);
    expect(documentAllowedForRole(["Comptable"], "accountant")).toBe(true);
  });

  it("resolves default organization id", () => {
    expect(resolveCopilotOrganizationId(accountant)).toBe(
      "00000000-0000-4000-8000-000000000001"
    );
  });
});
