import { describe, expect, it } from "vitest";
import { createAppRegistry } from "@/components/shell/apps/registry";
import { certificationsApp } from "@/features/certifications/app";

describe("certificationsApp", () => {
  it("is a valid registrable definition surfaced in every mode", () => {
    const registry = createAppRegistry([certificationsApp]);
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      expect(registry.forMode(mode).map((a) => a.id)).toEqual([
        "certifications",
      ]);
    }
  });

  it("is named for what it holds: competition and award records, not certifications", () => {
    expect(certificationsApp.title).toBe("Credentials");
    expect(certificationsApp.id).toBe("certifications");
    expect(certificationsApp.description).toMatch(/competition/i);
    expect(certificationsApp.description).toMatch(/award/i);
    expect(certificationsApp.description).not.toMatch(/certificat/i);
  });

  it("takes no registry target", () => {
    expect(certificationsApp.accepts).toBeUndefined();
  });
});
