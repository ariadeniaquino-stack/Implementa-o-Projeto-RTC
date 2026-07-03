"use client";
// Parse client-side da base PESSOA (.xlsx/.csv). NUNCA versionada no repositório.
// Mapeia CPF/CNPJ (dígitos) → coluna TRIBUTAÇÃO.
import * as XLSX from "xlsx";

function norm(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export async function parsePessoaFile(file: File): Promise<Record<string, string>> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false });
  if (!rows.length) return {};

  // Localiza cabeçalho (linha com "CPF/CNPJ" e "TRIBUTAÇÃO").
  let headerIdx = 0;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const cells = (rows[i] as unknown[]).map((c) => norm(String(c ?? "")));
    if (cells.some((c) => c.includes("cnpj") || c.includes("cpf"))) {
      headerIdx = i;
      break;
    }
  }
  const header = (rows[headerIdx] as unknown[]).map((c) => norm(String(c ?? "")));
  const docCol = header.findIndex((c) => c.includes("cnpj") || c.includes("cpf"));
  const tribCol = header.findIndex((c) => c.includes("tributac"));
  if (docCol < 0 || tribCol < 0) return {};

  const map: Record<string, string> = {};
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i] as unknown[];
    const doc = String(row[docCol] ?? "").replace(/\D/g, "");
    const trib = String(row[tribCol] ?? "").trim();
    if (doc && trib) map[doc] = trib;
  }
  return map;
}
