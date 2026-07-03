import { describe, it, expect } from "vitest";
import { isOnerousCfop, ncmReduction } from "@/lib/rtcTables";

describe("Tabelas de referência RTC", () => {
  it("CFOP onerosidade", () => {
    expect(isOnerousCfop("5102")).toBe(true);
    expect(isOnerousCfop("5.102")).toBe(true);
    expect(isOnerousCfop("")).toBe(false);
  });
  it("NCM benefício com match hierárquico por prefixo", () => {
    expect(ncmReduction("01029000")).toBe(60); // bovinos vivos
    expect(ncmReduction("02013000")).toBe(100); // carne bovina
    expect(ncmReduction("59061000")).toBe(0); // sem benefício
    expect(ncmReduction("")).toBe(0);
  });
});
