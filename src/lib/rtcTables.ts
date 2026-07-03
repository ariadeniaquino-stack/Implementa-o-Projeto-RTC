// Tabelas de referência da Reforma (dados públicos, embutidos).
// - CFOP → "Operação onerosa?" (Sim/Não)
// - NCM  → "Redução de Alíquota" (0 / 60 / 100), com match hierárquico por prefixo.
import cfopOnerosidade from "@/data/cfopOnerosidade.json";
import ncmBeneficio from "@/data/ncmBeneficio.json";

const CFOP: Record<string, boolean> = cfopOnerosidade as Record<string, boolean>;
const NCM: Record<string, number> = ncmBeneficio as Record<string, number>;

/** Normaliza para dígitos. */
function digits(v: string | undefined): string {
  return (v ?? "").replace(/\D/g, "");
}

/**
 * Operação onerosa? Busca exata na tabela CFOP.
 * CFOP desconhecido → assume onerosa (true) para não subestimar a base,
 * exceto quando explicitamente marcado "Não".
 */
export function isOnerousCfop(cfop: string | undefined): boolean {
  const c = digits(cfop).slice(0, 4);
  if (!c) return false;
  if (c in CFOP) return CFOP[c];
  return true;
}

/** CFOP existe na tabela? (para distinguir "desconhecido"). */
export function cfopKnown(cfop: string | undefined): boolean {
  return digits(cfop).slice(0, 4) in CFOP;
}

/**
 * Benefício de NCM: percentual de redução (0, 60 ou 100).
 * Match hierárquico: do código mais específico (8 díg.) ao capítulo (2 díg.).
 */
export function ncmReduction(ncm: string | undefined): number {
  const c = digits(ncm).slice(0, 8);
  for (let len = c.length; len >= 2; len--) {
    const key = c.slice(0, len);
    if (key in NCM) return NCM[key];
  }
  return 0;
}
