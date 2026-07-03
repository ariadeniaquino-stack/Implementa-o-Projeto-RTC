// Extrai linhas (produto/serviço) dos XMLs reais para o Dashboard RTC.
// Trata NF-e 55, NFC-e 65, CT-e 57 (v3/v4) e NFS-e nacional (SNNFSe real).
import { createXmlParser } from "@/infrastructure/parsers/xmlConfig";
import { DocumentDetector } from "@/infrastructure/parsers/DocumentDetector";
import { num, str, toArray } from "@/lib/utils";
import type { DashLine, DashDocType } from "@/domain/models/DashboardTypes";

function regimeFromCRT(crt: unknown): string {
  const c = str(crt);
  if (c === "1" || c === "2") return "Simples Nacional";
  if (c === "4") return "MEI";
  if (c === "3") return "Regime Normal";
  return "Não informado";
}
function regimeFromOpSimpNac(op: unknown): string {
  const c = str(op);
  if (c === "1") return "MEI";
  if (c === "2" || c === "3") return "Simples Nacional";
  if (c === "0") return "Regime Normal";
  return "Não informado";
}
function dateParts(iso: string): { month: number; year: number } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { month: 0, year: 0 };
  return { month: d.getMonth(), year: d.getFullYear() };
}

function parseNFe(root: any, filename: string): DashLine[] {
  const nfe = root?.nfeProc?.NFe ?? root?.NFe;
  const inf = nfe?.infNFe;
  if (!inf) throw new Error(`NF-e inválida em ${filename}`);
  const ide = inf.ide ?? {};
  const emit = inf.emit ?? {};
  const dest = inf.dest ?? {};
  const docType: DashDocType = str(ide.mod) === "65" ? "NFC-e" : "NF-e";
  const issueDate = str(ide.dhEmi || ide.dEmi);
  const { month, year } = dateParts(issueDate);
  const accessKey = str(inf["@_Id"]).replace(/^NFe/i, "");
  const base = {
    docType,
    accessKey,
    issueDate,
    month,
    year,
    emitCnpj: str(emit.CNPJ || emit.CPF).replace(/\D/g, ""),
    emitName: str(emit.xNome),
    emitRegime: regimeFromCRT(emit.CRT),
    destCnpj: str(dest.CNPJ || dest.CPF).replace(/\D/g, ""),
    destName: str(dest.xNome) || "CONSUMIDOR FINAL",
  };
  return toArray(inf.det).map((det: any) => {
    const prod = det?.prod ?? {};
    return {
      ...base,
      ncm: str(prod.NCM),
      descricao: str(prod.xProd),
      cfop: str(prod.CFOP),
      valor: num(prod.vProd),
    } as DashLine;
  });
}

function parseCTe(root: any, filename: string): DashLine[] {
  const cte = root?.cteProc?.CTe ?? root?.CTe;
  const inf = cte?.infCte;
  if (!inf) throw new Error(`CT-e inválido em ${filename}`);
  const ide = inf.ide ?? {};
  const emit = inf.emit ?? {};
  const dest = inf.dest ?? {};
  const issueDate = str(ide.dhEmi);
  const { month, year } = dateParts(issueDate);
  return [
    {
      docType: "CT-e",
      accessKey: str(inf["@_Id"]).replace(/^CTe/i, ""),
      issueDate,
      month,
      year,
      emitCnpj: str(emit.CNPJ || emit.CPF).replace(/\D/g, ""),
      emitName: str(emit.xNome),
      emitRegime: regimeFromCRT(emit.CRT),
      destCnpj: str(dest.CNPJ || dest.CPF).replace(/\D/g, ""),
      destName: str(dest.xNome),
      ncm: "",
      descricao: str(ide.natOp) || "Serviço de transporte",
      cfop: str(ide.CFOP),
      valor: num(inf.vPrest?.vTPrest),
    } as DashLine,
  ];
}

function parseNFSe(root: any, filename: string): DashLine[] {
  const nfse = root?.NFSe ?? root?.nfse;
  const inf = nfse?.infNFSe ?? root?.infNFSe;
  if (!inf) throw new Error(`NFS-e inválida em ${filename}`);
  const dps = inf.DPS?.infDPS ?? {};
  const emit = inf.emit ?? dps.prest ?? {};
  const prest = dps.prest ?? {};
  const toma = dps.toma ?? {};
  const serv = dps.serv ?? {};
  const cServ = serv.cServ ?? {};
  const issueDate = str(dps.dhEmi || inf.dhProc || dps.dCompet);
  const { month, year } = dateParts(issueDate);
  const valor =
    num(dps.valores?.vServPrest?.vServ) ||
    num(inf.valores?.vLiq) ||
    num(inf.valores?.vBC);
  return [
    {
      docType: "NFS-e",
      accessKey: str(inf["@_Id"]).replace(/^NFS/i, ""),
      issueDate,
      month,
      year,
      emitCnpj: str(emit.CNPJ || emit.CPF).replace(/\D/g, ""),
      emitName: str(emit.xNome),
      emitRegime: regimeFromOpSimpNac(prest.regTrib?.opSimpNac),
      destCnpj: str(toma.CNPJ || toma.CPF).replace(/\D/g, ""),
      destName: str(toma.xNome) || "—",
      ncm: "",
      descricao: str(cServ.xDescServ || inf.xTribNac) || "Serviço",
      cfop: "",
      valor,
    } as DashLine,
  ];
}

export class DashboardExtractor {
  static extract(xml: string, filename: string): DashLine[] {
    const type = DocumentDetector.detect(xml);
    const parser = createXmlParser(
      (name) => name === "det" || name === "Comp",
    );
    const root = parser.parse(xml);
    if (type === "CTE") return parseCTe(root, filename);
    if (type === "NFSE") return parseNFSe(root, filename);
    if (type === "NFE" || type === "NFCE") return parseNFe(root, filename);
    throw new Error(`Tipo não suportado (${type}) em ${filename}`);
  }
}
