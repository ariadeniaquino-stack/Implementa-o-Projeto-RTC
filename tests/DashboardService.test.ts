import { describe, it, expect } from "vitest";
import { DashboardExtractor } from "@/application/services/DashboardExtractor";
import { DashboardService } from "@/application/services/DashboardService";
import { loadFixture } from "./helpers";

const COMPANY = "33712450000166"; // MENIN (emitente das NF-e/NFC-e)
const ALIQ = Array(12).fill(10); // 10% em todos os meses

function allLines() {
  return [
    "real_nfe55.xml", "real_nfce65.xml", "real_cte57.xml", "real_nfse.xml",
  ].flatMap((f) => DashboardExtractor.extract(loadFixture(f), f));
}

describe("DashboardService", () => {
  it("direção pela comparação com o CNPJ da empresa", () => {
    const rows = DashboardService.computeRows(allLines(), COMPANY, {}, ALIQ);
    const nfce = rows.find((r) => r.docType === "NFC-e")!;
    const cte = rows.find((r) => r.docType === "CT-e")!;
    expect(nfce.direcao).toBe("Saída"); // emitida pela empresa
    expect(cte.direcao).toBe("Entrada"); // emitida por terceiro
  });

  it("calcula alíquota aplicada (redução multiplicativa) e IBS/CBS", () => {
    const rows = DashboardService.computeRows(allLines(), COMPANY, {}, ALIQ);
    const nfce = rows.find((r) => r.docType === "NFC-e")!;
    expect(nfce.operacaoOnerosa).toBe(true);
    expect(nfce.ncmBeneficio).toBe(0);
    expect(nfce.aliquotaAplicada).toBeCloseTo(10, 2);
    expect(nfce.valorIbsCbs).toBeCloseTo(3, 2); // 30 * 10%
  });

  it("regime do destinatário via base PESSOA, com fallback", () => {
    const pessoa = { "57468822000119": "1 - Simples Nacional" };
    const rows = DashboardService.computeRows(allLines(), COMPANY, pessoa, ALIQ);
    const nfe = rows.find((r) => r.destCnpj === "57468822000119")!;
    expect(nfe.regimeDestinatario).toBe("1 - Simples Nacional");
    const cte = rows.find((r) => r.docType === "CT-e")!;
    expect(cte.regimeDestinatario).toBe("Não identificado");
  });

  it("resumo do mês: receita, despesa e saldo de impostos", () => {
    const rows = DashboardService.computeRows(allLines(), COMPANY, {}, ALIQ);
    const maio = DashboardService.summarize(DashboardService.rowsForMonth(rows, 4));
    // Receita = NF-e (4114.71) + NFC-e (30) = 4144.71 (saídas onerosas)
    expect(maio.receita).toBeCloseTo(4144.71, 2);
    // Despesa = CT-e 6708.87 (entrada onerosa)
    expect(maio.despesa).toBeCloseTo(6708.87, 2);
    expect(maio.debitos).toBeGreaterThan(0);
    expect(maio.saldoImpostos).toBeCloseTo(maio.debitos - maio.creditos, 2);
  });

  it("série mensal tem 12 posições", () => {
    const rows = DashboardService.computeRows(allLines(), COMPANY, {}, ALIQ);
    expect(DashboardService.monthlySeries(rows)).toHaveLength(12);
  });
});
