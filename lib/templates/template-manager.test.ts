import {
  MAX_TEMPLATE_BYTES,
  TemplateManager,
} from "@/lib/templates/template-manager";

describe("TemplateManager", () => {
  const manager = new TemplateManager();

  describe("validateFileSize", () => {
    it("accepte un fichier <= 5 Mo", () => {
      expect(() => manager.validateFileSize(MAX_TEMPLATE_BYTES)).not.toThrow();
    });

    it("rejette un fichier > 5 Mo", () => {
      expect(() => manager.validateFileSize(MAX_TEMPLATE_BYTES + 1)).toThrow(
        /trop volumineux/
      );
    });
  });

  describe("validateVariables", () => {
    it("retourne valid si toutes les clés requises sont présentes", () => {
      const result = manager.validateVariables(
        [
          { key: "denomination_sociale", is_required: true },
          { key: "siege_social", is_required: true },
        ],
        {
          denomination_sociale: "ALPHA SARL",
          siege_social: "Tanger",
        }
      );
      expect(result.valid).toBe(true);
      expect(result.missing).toEqual([]);
    });

    it("liste les clés manquantes", () => {
      const result = manager.validateVariables(
        [{ key: "gerant_cin", is_required: true }],
        {}
      );
      expect(result.valid).toBe(false);
      expect(result.missing).toContain("gerant_cin");
    });
  });

  describe("mergePlaceholders", () => {
    it("remplace {{cle}} et {cle}", () => {
      const { output, replacedKeys } = manager.mergePlaceholders(
        "Société {{denomination_sociale}} — Gérant {gerant_nom}",
        {
          denomination_sociale: "ALPHA SARL",
          gerant_nom: "Benali",
        }
      );
      const text = new TextDecoder().decode(output);
      expect(text).toBe("Société ALPHA SARL — Gérant Benali");
      expect(replacedKeys).toContain("denomination_sociale");
      expect(replacedKeys).toContain("gerant_nom");
    });

    it("signale les placeholders restants", () => {
      const { warnings } = manager.mergePlaceholders("{{manquant}}", {});
      expect(warnings.some((w) => w.includes("manquant"))).toBe(true);
    });
  });

  describe("generate", () => {
    it("fusionne un modèle texte", async () => {
      const input = new TextEncoder().encode("Dénomination : {{denomination_sociale}}");
      const result = await manager.generate(input, {
        denomination_sociale: "BETA SARL",
      });
      const text = new TextDecoder().decode(result.output);
      expect(text).toBe("Dénomination : BETA SARL");
    });

    it("renvoie le modèle original si la fusion DOCX échoue", async () => {
      const zipHeader = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00]);
      const result = await manager.generate(zipHeader, { test: "x" });
      expect(result.output).toEqual(zipHeader);
      expect(
        result.warnings.some((w) => /Fusion des variables|échouée/i.test(w))
      ).toBe(true);
    });
  });

  describe("buildOutputFileName", () => {
    it("génère un nom de sortie", () => {
      expect(manager.buildOutputFileName("STATUTS.doc")).toBe("STATUTS_genere.doc");
    });
  });
});
