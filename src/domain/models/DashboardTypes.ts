// Tipos do Dashboard de Impactos da Reforma Tributária.

export type DashDocType = "NF-e" | "NFC-e" | "CT-e" | "NFS-e";
export type Direcao = "Entrada" | "Saída";

/** Uma linha do relatório detalhado = um produto/serviço de um documento. */
export interface DashLine {
  docType: DashDocType;
  accessKey: string;
  issueDate: string; // ISO
  month: number; // 0-11
  year: number;
  emitCnpj: string; // dígitos
  emitName: string;
  emitRegime: string; // do XML (CRT/opSimpNac)
  destCnpj: string; // dígitos
  destName: string;
  ncm: string;
  descricao: string;
  cfop: string;
  valor: number;
}

/** Linha enriquecida com direção, lookups e cálculos (dado CNPJ da empresa + alíquota). */
export interface DashRow extends DashLine {
  direcao: Direcao;
  regimeDestinatario: string; // via PESSOA ou "Não identificado"
  ncmBeneficio: number; // 0 | 60 | 100
  operacaoOnerosa: boolean;
  aliquotaAplicada: number; // % efetivo após benefício (0 se não onerosa)
  valorIbsCbs: number; // valor * aliquotaAplicada
}

export interface MonthlySummary {
  receita: number;
  despesa: number;
  creditos: number;
  debitos: number;
  saldoOperacional: number; // receita - despesa
  saldoImpostos: number; // débitos - créditos
  oneracao: number; // saldoImpostos / receita (%)
}

export interface BeneficioTotais {
  reducao60Receita: number;
  reducao60Despesa: number;
  reducao100Receita: number;
  reducao100Despesa: number;
}
