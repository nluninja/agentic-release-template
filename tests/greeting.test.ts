import { describe, expect, it } from "vitest";
import { greeting, normalizeEnv } from "../lib/greeting";

describe("normalizeEnv", () => {
  it("riconosce gli ambienti noti, ignorando maiuscole e spazi", () => {
    expect(normalizeEnv("test")).toBe("test");
    expect(normalizeEnv(" Production ")).toBe("production");
  });

  it("usa development per valori mancanti o sconosciuti", () => {
    expect(normalizeEnv(undefined)).toBe("development");
    expect(normalizeEnv("staging")).toBe("development");
  });
});

describe("greeting", () => {
  it("indica ambiente e versione", () => {
    expect(greeting("production", "v1.2.3")).toBe(
      "Ciao! Stai guardando PRODUZIONE (versione v1.2.3).",
    );
  });

  it("usa 'dev' se la versione manca", () => {
    expect(greeting("test", undefined)).toContain("versione dev");
  });
});
