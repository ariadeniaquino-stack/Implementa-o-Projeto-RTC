"use client";

import { useMemo, useRef } from "react";
import Link from "next/link";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import {
  UploadCloud, Users, Loader2, Building2, Percent, TrendingUp, Wallet, Gauge,
} from "lucide-react";
import { useDashboardStore } from "@/application/store/useDashboardStore";
import { DashboardService } from "@/application/services/DashboardService";
import { parsePessoaFile } from "@/lib/pessoa";
import { formatBRL, formatPercent } from "@/lib/utils";

const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

export default function DashboardPage() {
  const s = useDashboardStore();
  const xmlRef = useRef<HTMLInputElement>(null);
  const pessoaRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(
    () => DashboardService.computeRows(s.lines, s.companyCnpj, s.pessoaMap, s.monthlyAliquotas),
    [s.lines, s.companyCnpj, s.pessoaMap, s.monthlyAliquotas],
  );
  const annual = DashboardService.summarize(rows);
  const benef = DashboardService.beneficioTotais(rows);
  const series = DashboardService.monthlySeries(rows);

  async function onPessoa(files: FileList | null) {
    if (!files?.[0]) return;
    const map = await parsePessoaFile(files[0]);
    s.setPessoaMap(map);
  }

  return (
    <div>
      {/* Cabeçalho */}
      <div className="card card-pad mb">
        <div className="row between wrap" style={{ gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 20 }}>Impactos da Reforma Tributária</h1>
            <p style={{ color: "var(--muted)", margin: "4px 0 0", fontSize: 13.5 }}>
              Simulação de IBS/CBS por documento fiscal — visão executiva anual e mensal.
            </p>
          </div>
          <div className="row wrap" style={{ gap: 10 }}>
            <input ref={xmlRef} type="file" accept=".xml,.zip" multiple hidden
              onChange={(e) => s.addFiles(Array.from(e.target.files ?? []))} />
            <button className="btn btn-primary" onClick={() => xmlRef.current?.click()} disabled={s.isProcessing}>
              {s.isProcessing ? <Loader2 size={16} className="spin" /> : <UploadCloud size={16} />}
              Carregar XMLs
            </button>
            <input ref={pessoaRef} type="file" accept=".xlsx,.xls,.csv" hidden
              onChange={(e) => onPessoa(e.target.files)} />
            <button className="btn btn-ghost" onClick={() => pessoaRef.current?.click()}>
              <Users size={16} /> Base PESSOA{s.pessoaCount ? ` (${s.pessoaCount})` : ""}
            </button>
          </div>
        </div>

        <div className="grid grid-2 mt" style={{ gap: 14 }}>
          <div>
            <label className="field-label"><Building2 size={13} /> Nome da Empresa em Análise</label>
            <input className="input" value={s.companyName}
              onChange={(e) => s.setCompanyName(e.target.value)} placeholder="Razão social" />
          </div>
          <div>
            <label className="field-label"><Percent size={13} /> CPF/CNPJ da Empresa</label>
            <input className="input" value={s.companyCnpj}
              onChange={(e) => s.setCompanyCnpj(e.target.value)} placeholder="Somente números" />
          </div>
        </div>

        <div className="row wrap mt" style={{ gap: 10, alignItems: "flex-end" }}>
          <div style={{ maxWidth: 260 }}>
            <label className="field-label">Alíquota Base IBS/CBS (%) — todos os meses</label>
            <input className="input" type="number" step="0.01" min="0"
              placeholder="ex.: 26,5"
              onChange={(e) => s.setAliquotaAll(Number(e.target.value) || 0)} />
          </div>
          <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
            Você pode ajustar a alíquota de cada mês na página do mês.
          </span>
        </div>
      </div>

      {s.lines.length === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="empty-icon"><UploadCloud size={26} /></div>
            <h3>Nenhum documento carregado</h3>
            <p>Carregue XMLs (NF-e, NFC-e, CT-e, NFS-e) para montar o dashboard.</p>
          </div>
        </div>
      ) : (
        <>
          {/* KPIs anuais */}
          <div className="grid grid-kpi">
            <div className="kpi">
              <div className="kpi-label"><TrendingUp size={14} /> Receita Total Anual</div>
              <div className="kpi-value kpi-accent-credit">{formatBRL(annual.receita)}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label"><Wallet size={14} /> Despesa Total Anual</div>
              <div className="kpi-value kpi-accent-debit">{formatBRL(annual.despesa)}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">Saldo de Impostos Anual</div>
              <div className="kpi-value kpi-accent-brand">{formatBRL(annual.saldoImpostos)}</div>
              <div className="kpi-sub">débitos − créditos</div>
            </div>
            <div className="kpi">
              <div className="kpi-label"><Gauge size={14} /> Oneração s/ Receita</div>
              <div className="kpi-value">{formatPercent(annual.oneracao)}</div>
            </div>
          </div>

          {/* Produtos beneficiados */}
          <div className="card card-pad mt">
            <div className="card-title">Produtos com benefício fiscal (totais anuais)</div>
            <div className="grid grid-kpi">
              <div className="kpi">
                <div className="kpi-label">Redução 60% — Receita</div>
                <div className="kpi-value" style={{ fontSize: 20 }}>{formatBRL(benef.reducao60Receita)}</div>
              </div>
              <div className="kpi">
                <div className="kpi-label">Redução 60% — Despesa</div>
                <div className="kpi-value" style={{ fontSize: 20 }}>{formatBRL(benef.reducao60Despesa)}</div>
              </div>
              <div className="kpi">
                <div className="kpi-label">Redução 100% — Receita</div>
                <div className="kpi-value" style={{ fontSize: 20 }}>{formatBRL(benef.reducao100Receita)}</div>
              </div>
              <div className="kpi">
                <div className="kpi-label">Redução 100% — Despesa</div>
                <div className="kpi-value" style={{ fontSize: 20 }}>{formatBRL(benef.reducao100Despesa)}</div>
              </div>
            </div>
          </div>

          {/* Gráfico anual */}
          <div className="card card-pad mt">
            <div className="card-title">Evolução mensal — Receita, Saldo de Impostos e Oneração</div>
            <ResponsiveContainer width="100%" height={360}>
              <ComposedChart data={series} margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f1" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#74878a" }} />
                <YAxis yAxisId="l" tick={{ fontSize: 12, fill: "#74878a" }}
                  tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
                <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 12, fill: "#74878a" }}
                  tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  formatter={(v: number, n: string) => (n === "Oneração (%)" ? formatPercent(v) : formatBRL(v))}
                  contentStyle={{ borderRadius: 10, border: "1px solid #e3ebe9", fontSize: 13 }} />
                <Legend wrapperStyle={{ fontSize: 13 }} />
                <Bar yAxisId="l" dataKey="receita" name="Receita" fill="#2f9e7f" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="l" dataKey="saldoImpostos" name="Saldo de Impostos" fill="#149a8a" radius={[4, 4, 0, 0]} />
                <Line yAxisId="r" dataKey="oneracao" name="Oneração (%)" stroke="#c8861f" strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Navegação mensal */}
          <div className="card card-pad mt">
            <div className="card-title">Detalhamento mensal</div>
            <div className="row wrap" style={{ gap: 8 }}>
              {MESES.map((m, i) => (
                <Link key={m} href={`/dashboard/${i + 1}`} className="btn btn-ghost btn-sm">
                  {m}
                </Link>
              ))}
            </div>
          </div>
        </>
      )}

      {s.errors.length > 0 && (
        <div className="notice notice-warn mt" style={{ fontSize: 13 }}>
          {s.errors.length} arquivo(s) não processado(s): {s.errors.slice(0, 3).map((e) => e.filename).join(", ")}
        </div>
      )}
    </div>
  );
}
