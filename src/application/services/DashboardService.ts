// Serviço de cálculo do Dashboard RTC. A tabela detalhada é a base de tudo.
import type {
  DashLine, DashRow, MonthlySummary, BeneficioTotais,
} from "@/domain/models/DashboardTypes";
import { isOnerousCfop, ncmReduction } from "@/lib/rtcTables";

const round = (n: number) => Math.round(n * 100) / 100;

export class DashboardService {
  /** Enriquece uma linha com direção, lookups e cálculo de IBS/CBS. */
  static computeRow(
    line: DashLine,
    companyCnpj: string,
    pessoaMap: Record<string, string>,
    monthlyAliquotas: number[],
  ): DashRow {
    const company = companyCnpj.replace(/\D/g, "");
    const direcao = company && line.emitCnpj === company ? "Saída" : "Entrada";
    const regimeDestinatario = pessoaMap[line.destCnpj] || "Não identificado";
    const ncmBeneficio = line.ncm ? ncmReduction(line.ncm) : 0;
    // Sem CFOP (NFS-e) → serviço tratado como operação onerosa.
    const operacaoOnerosa = line.cfop ? isOnerousCfop(line.cfop) : true;
    const base = monthlyAliquotas[line.month] ?? 0;
    const aliquotaAplicada = operacaoOnerosa ? base * (1 - ncmBeneficio / 100) : 0;
    const valorIbsCbs = operacaoOnerosa ? (line.valor * aliquotaAplicada) / 100 : 0;
    return {
      ...line,
      direcao,
      regimeDestinatario,
      ncmBeneficio,
      operacaoOnerosa,
      aliquotaAplicada: round(aliquotaAplicada),
      valorIbsCbs: round(valorIbsCbs),
    };
  }

  static computeRows(
    lines: DashLine[],
    companyCnpj: string,
    pessoaMap: Record<string, string>,
    monthlyAliquotas: number[],
  ): DashRow[] {
    return lines.map((l) => this.computeRow(l, companyCnpj, pessoaMap, monthlyAliquotas));
  }

  /** Resumo de um conjunto de linhas (mês ou ano). Só operações onerosas entram. */
  static summarize(rows: DashRow[]): MonthlySummary {
    let receita = 0, despesa = 0, debitos = 0, creditos = 0;
    for (const r of rows) {
      if (!r.operacaoOnerosa) continue;
      if (r.direcao === "Saída") {
        receita += r.valor;
        debitos += r.valorIbsCbs;
      } else {
        despesa += r.valor;
        creditos += r.valorIbsCbs;
      }
    }
    const saldoImpostos = debitos - creditos;
    return {
      receita: round(receita),
      despesa: round(despesa),
      creditos: round(creditos),
      debitos: round(debitos),
      saldoOperacional: round(receita - despesa),
      saldoImpostos: round(saldoImpostos),
      oneracao: receita ? round((saldoImpostos / receita) * 100) : 0,
    };
  }

  static rowsForMonth(rows: DashRow[], month: number): DashRow[] {
    return rows.filter((r) => r.month === month);
  }

  static beneficioTotais(rows: DashRow[]): BeneficioTotais {
    let r60r = 0, r60d = 0, r100r = 0, r100d = 0;
    for (const r of rows) {
      if (!r.operacaoOnerosa) continue;
      const isSaida = r.direcao === "Saída";
      if (r.ncmBeneficio === 60) isSaida ? (r60r += r.valor) : (r60d += r.valor);
      else if (r.ncmBeneficio === 100) isSaida ? (r100r += r.valor) : (r100d += r.valor);
    }
    return {
      reducao60Receita: round(r60r),
      reducao60Despesa: round(r60d),
      reducao100Receita: round(r100r),
      reducao100Despesa: round(r100d),
    };
  }

  /** Série mensal (12 meses) para o gráfico do resumo anual. */
  static monthlySeries(rows: DashRow[]) {
    const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
    return MESES.map((label, m) => {
      const s = this.summarize(this.rowsForMonth(rows, m));
      return { label, month: m, receita: s.receita, saldoImpostos: s.saldoImpostos, oneracao: s.oneracao };
    });
  }
}
