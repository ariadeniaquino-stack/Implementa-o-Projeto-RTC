"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { useDashboardStore } from "@/application/store/useDashboardStore";
import { DashboardService } from "@/application/services/DashboardService";
import { formatBRL, formatPercent } from "@/lib/utils";

const MESES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

export default function MonthPage() {
  const params = useParams();
  const mes = Math.min(12, Math.max(1, Number(params.mes) || 1));
  const monthIdx = mes - 1;
  const s = useDashboardStore();

  const rows = useMemo(
    () => DashboardService.computeRows(s.lines, s.companyCnpj, s.pessoaMap, s.monthlyAliquotas),
    [s.lines, s.companyCnpj, s.pessoaMap, s.monthlyAliquotas],
  );
  const monthRows = DashboardService.rowsForMonth(rows, monthIdx);
  const sum = DashboardService.summarize(monthRows);

  const prev = mes > 1 ? mes - 1 : null;
  const next = mes < 12 ? mes + 1 : null;

  return (
    <div>
      <div className="card card-pad mb">
        <div className="row between wrap" style={{ gap: 12 }}>
          <div className="row" style={{ gap: 12 }}>
            <Link href="/dashboard" className="btn btn-ghost btn-sm"><ArrowLeft size={15} /> Resumo Anual</Link>
            <div>
              <h1 style={{ fontSize: 19 }}>{MESES[monthIdx]} — {s.companyName || "Empresa"}</h1>
              <p style={{ color: "var(--muted)", margin: "2px 0 0", fontSize: 13 }}>
                {monthRows.length} linha(s) de documento no mês
              </p>
            </div>
          </div>
          <div style={{ maxWidth: 220 }}>
            <label className="field-label">Alíquota Base IBS/CBS (%)</label>
            <input className="input" type="number" step="0.01" min="0"
              value={s.monthlyAliquotas[monthIdx] || ""}
              onChange={(e) => s.setAliquota(monthIdx, Number(e.target.value) || 0)}
              placeholder="ex.: 26,5" />
          </div>
        </div>
      </div>

      {/* Resumo do mês */}
      <div className="grid grid-kpi mb">
        <div className="kpi"><div className="kpi-label">Receita do Mês</div><div className="kpi-value kpi-accent-credit" style={{ fontSize: 20 }}>{formatBRL(sum.receita)}</div></div>
        <div className="kpi"><div className="kpi-label">Despesa do Mês</div><div className="kpi-value kpi-accent-debit" style={{ fontSize: 20 }}>{formatBRL(sum.despesa)}</div></div>
        <div className="kpi"><div className="kpi-label">Total de Créditos</div><div className="kpi-value" style={{ fontSize: 20 }}>{formatBRL(sum.creditos)}</div></div>
        <div className="kpi"><div className="kpi-label">Total de Débitos</div><div className="kpi-value" style={{ fontSize: 20 }}>{formatBRL(sum.debitos)}</div></div>
        <div className="kpi"><div className="kpi-label">Saldo (Receitas − Despesas)</div><div className="kpi-value kpi-accent-brand" style={{ fontSize: 20 }}>{formatBRL(sum.saldoOperacional)}</div></div>
        <div className="kpi"><div className="kpi-label">Saldo de Impostos</div><div className="kpi-value kpi-accent-brand" style={{ fontSize: 20 }}>{formatBRL(sum.saldoImpostos)}</div></div>
      </div>

      {/* Grid detalhado */}
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Tipo</th><th>Emissão</th><th>Direção</th><th>Emitente</th>
              <th>Reg. Emit.</th><th>Reg. Dest.</th><th>NCM</th><th>Descrição</th>
              <th className="num">Valor</th><th className="num">Benef. NCM</th>
              <th>Onerosa</th><th className="num">Alíq. Aplic.</th><th className="num">IBS/CBS</th>
            </tr>
          </thead>
          <tbody>
            {monthRows.length === 0 ? (
              <tr><td colSpan={13} style={{ textAlign: "center", color: "var(--muted)", padding: 28 }}>
                Sem documentos neste mês. Carregue XMLs e informe o CNPJ da empresa.
              </td></tr>
            ) : monthRows.map((r, i) => (
              <tr key={`${r.accessKey}-${i}`}>
                <td><span className="badge badge-brand">{r.docType}</span></td>
                <td className="mono">{fmtDate(r.issueDate)}</td>
                <td>
                  <span className={`badge ${r.direcao === "Saída" ? "badge-ok" : "badge-muted"}`}>{r.direcao}</span>
                </td>
                <td style={{ maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.emitName}</td>
                <td style={{ fontSize: 12.5 }}>{r.emitRegime}</td>
                <td style={{ fontSize: 12.5 }}>{r.regimeDestinatario}</td>
                <td className="mono">{r.ncm || "—"}</td>
                <td style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.descricao}</td>
                <td className="num">{formatBRL(r.valor)}</td>
                <td className="num">{r.ncmBeneficio ? `${r.ncmBeneficio}%` : "—"}</td>
                <td>{r.operacaoOnerosa ? "Sim" : "Não"}</td>
                <td className="num">{r.operacaoOnerosa ? formatPercent(r.aliquotaAplicada) : "—"}</td>
                <td className="num">{formatBRL(r.valorIbsCbs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="row between mt">
        {prev ? <Link href={`/dashboard/${prev}`} className="btn btn-ghost btn-sm"><ChevronLeft size={15} /> {MESES[prev - 1]}</Link> : <span />}
        {next ? <Link href={`/dashboard/${next}`} className="btn btn-ghost btn-sm">{MESES[next - 1]} <ChevronRight size={15} /></Link> : <span />}
      </div>
    </div>
  );
}
