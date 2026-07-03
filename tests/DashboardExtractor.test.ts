import { describe, it, expect } from "vitest";
import { DashboardExtractor } from "@/application/services/DashboardExtractor";
import { loadFixture } from "./helpers";

describe("DashboardExtractor — XMLs reais", () => {
  it("NF-e mod 55: emitente, itens e valores", () => {
    const lines = DashboardExtractor.extract(loadFixture("real_nfe55.xml"), "nfe55");
    expect(lines[0].docType).toBe("NF-e");
    expect(lines[0].emitCnpj).toBe("33712450000166");
    expect(lines).toHaveLength(39);
    expect(lines[0].month).toBe(4); // maio (0-based)
    expect(lines[0].ncm).toBe("85444200");
    expect(lines[0].cfop).toBe("5405");
    const soma = lines.reduce((s, l) => s + l.valor, 0);
    expect(soma).toBeCloseTo(4114.71, 2);
  });

  it("NFC-e mod 65: consumidor, 1 item", () => {
    const lines = DashboardExtractor.extract(loadFixture("real_nfce65.xml"), "nfce65");
    expect(lines[0].docType).toBe("NFC-e");
    expect(lines).toHaveLength(1);
    expect(lines[0].ncm).toBe("59061000");
    expect(lines[0].cfop).toBe("5102");
    expect(lines[0].valor).toBeCloseTo(30, 2);
  });

  it("CT-e mod 57 v4: natOp como descrição, vTPrest como valor", () => {
    const lines = DashboardExtractor.extract(loadFixture("real_cte57.xml"), "cte57");
    expect(lines[0].docType).toBe("CT-e");
    expect(lines[0].emitCnpj).toBe("46747730000151");
    expect(lines[0].cfop).toBe("5360");
    expect(lines[0].valor).toBeCloseTo(6708.87, 2);
    expect(lines[0].descricao).toContain("TRANSPORTE");
  });

  it("NFS-e nacional real: prestador, serviço e valor", () => {
    const lines = DashboardExtractor.extract(loadFixture("real_nfse.xml"), "nfse");
    expect(lines[0].docType).toBe("NFS-e");
    expect(lines[0].emitCnpj).toBe("22540940000106");
    expect(lines[0].valor).toBeCloseTo(7294.50, 2);
    expect(lines[0].descricao).toContain("HONORARIO");
    expect(lines[0].emitRegime).toBe("MEI");
    expect(lines[0].month).toBe(5); // junho
  });
});
