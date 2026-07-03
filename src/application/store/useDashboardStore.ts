"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import JSZip from "jszip";
import type { DashLine } from "@/domain/models/DashboardTypes";
import { DashboardExtractor } from "@/application/services/DashboardExtractor";

interface DashState {
  companyName: string;
  companyCnpj: string;
  monthlyAliquotas: number[]; // 12 posições
  pessoaMap: Record<string, string>;
  pessoaCount: number;
  lines: DashLine[];
  errors: Array<{ filename: string; message: string }>;
  isProcessing: boolean;
  setCompanyName: (v: string) => void;
  setCompanyCnpj: (v: string) => void;
  setAliquota: (month: number, value: number) => void;
  setAliquotaAll: (value: number) => void;
  setPessoaMap: (m: Record<string, string>) => void;
  addFiles: (files: File[]) => Promise<void>;
  clearDocs: () => void;
}

async function readXmls(files: File[]) {
  const out: Array<{ name: string; content: string }> = [];
  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".zip")) {
      const zip = await JSZip.loadAsync(file);
      for (const entry of Object.values(zip.files)) {
        if (!entry.dir && entry.name.toLowerCase().endsWith(".xml")) {
          out.push({ name: entry.name, content: await entry.async("string") });
        }
      }
    } else if (lower.endsWith(".xml")) {
      out.push({ name: file.name, content: await file.text() });
    }
  }
  return out;
}

export const useDashboardStore = create<DashState>()(
  persist(
    (set, get) => ({
      companyName: "",
      companyCnpj: "",
      monthlyAliquotas: Array(12).fill(0),
      pessoaMap: {},
      pessoaCount: 0,
      lines: [],
      errors: [],
      isProcessing: false,

      setCompanyName: (v) => set({ companyName: v }),
      setCompanyCnpj: (v) => set({ companyCnpj: v }),
      setAliquota: (month, value) =>
        set((s) => {
          const a = [...s.monthlyAliquotas];
          a[month] = value;
          return { monthlyAliquotas: a };
        }),
      setAliquotaAll: (value) => set({ monthlyAliquotas: Array(12).fill(value) }),
      setPessoaMap: (m) => set({ pessoaMap: m, pessoaCount: Object.keys(m).length }),

      addFiles: async (files) => {
        set({ isProcessing: true });
        const parsed: DashLine[] = [];
        const errors: DashState["errors"] = [];
        try {
          const raw = await readXmls(files);
          for (const { name, content } of raw) {
            try {
              parsed.push(...DashboardExtractor.extract(content, name));
            } catch (e) {
              errors.push({ filename: name, message: e instanceof Error ? e.message : "erro" });
            }
          }
          // dedupe por chave+ncm+descrição+valor
          const existing = get().lines;
          const seen = new Set<string>();
          const merged: DashLine[] = [];
          for (const l of [...existing, ...parsed]) {
            const k = `${l.accessKey}|${l.ncm}|${l.descricao}|${l.valor}`;
            if (seen.has(k)) continue;
            seen.add(k);
            merged.push(l);
          }
          set((s) => ({ lines: merged, errors: [...s.errors, ...errors], isProcessing: false }));
        } catch (e) {
          set((s) => ({
            isProcessing: false,
            errors: [...s.errors, { filename: "lote", message: e instanceof Error ? e.message : "falha" }],
          }));
        }
      },

      clearDocs: () => set({ lines: [], errors: [] }),
    }),
    {
      name: "rtc-dashboard",
      partialize: (s) => ({
        companyName: s.companyName,
        companyCnpj: s.companyCnpj,
        monthlyAliquotas: s.monthlyAliquotas,
      }),
    },
  ),
);
