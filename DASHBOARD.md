# Dashboard RTC — Impactos da Reforma Tributária

Nova seção (menu **Dashboard RTC**) que simula o impacto de IBS/CBS por documento
fiscal, com visão executiva anual e 12 páginas de detalhamento mensal. Baseada nas
instruções do cliente (arquivo "Instruções").

## Como usar

1. Abra **Dashboard RTC** no menu.
2. Informe o **Nome da Empresa** e o **CPF/CNPJ** analisado (define entrada/saída).
3. Clique em **Carregar XMLs** (NF-e, NFC-e, CT-e, NFS-e — arquivos ou .zip).
4. (Opcional) Clique em **Base PESSOA** e envie o `.xlsx`/`.csv` com as colunas
   `CPF/CNPJ` e `TRIBUTAÇÃO` para exibir o regime do destinatário.
5. Defina a **Alíquota Base IBS/CBS (%)** — globalmente na página anual ou por mês.

## Página anual (Resumo Executivo)

- KPIs: Receita Total, Despesa Total, Saldo de Impostos (Débitos − Créditos),
  % Oneração (Saldo de Impostos / Receita).
- Cards de produtos beneficiados (totais): reduções de 60% e 100%, em receita e despesa.
- Gráfico combinado: barras (Receita e Saldo de Impostos) + linha (Oneração %), por mês.
- Navegação para os 12 meses.

## Página mensal (Detalhamento)

- Cards: Receita, Despesa, Créditos, Débitos, Saldo (Receitas − Despesas), Saldo de Impostos.
- Grid detalhado (1 linha por produto/serviço) com as 13 colunas obrigatórias:
  Tipo, Emissão, Direção, Emitente, Regime do Emitente, Regime do Destinatário, NCM,
  Descrição, Valor, Benefício NCM, Operação onerosa, Alíquota Aplicada, Valor IBS/CBS.

## Regras e premissas adotadas

- **Direção:** emitente = CNPJ informado → **Saída** (receita); caso contrário → **Entrada** (despesa).
- **Receita/Despesa:** somente operações **onerosas** (lookup na tabela CFOP) entram nos cálculos.
- **Alíquota Aplicada = Alíquota Base × (1 − redução NCM)** — leitura fiscalmente correta de
  "redução de alíquota" (60% → 40% da base; 100% → isento). A alíquota base é uma **simulação**
  que o usuário altera por mês.
- **Valor IBS/CBS = Valor do Produto × Alíquota Aplicada.**
- **Benefício de NCM:** match hierárquico por prefixo do código (do mais específico ao capítulo)
  na tabela `Tabela_NCM_Vigente_20260106_RTC`.
- **NFS-e / serviços** (sem CFOP) são considerados operações onerosas.
- **Regime do Destinatário:** buscado na base PESSOA pelo CPF/CNPJ; se ausente, "Não identificado".

## Fontes de dados

| Tabela | Origem | No repositório? |
|---|---|---|
| CFOP (operação onerosa) | `160314_Tabela_CFOP.xlsx` (pública) | Sim — convertida em `src/data/cfopOnerosidade.json` |
| NCM (redução de alíquota) | `Tabela_NCM_Vigente_20260106_RTC.xlsx` (pública) | Sim — `src/data/ncmBeneficio.json` |
| PESSOA (regime por CNPJ) | base de clientes | **Não** — enviada em runtime, nunca versionada (LGPD) |

Para atualizar as tabelas públicas, regenere os JSON a partir das planilhas oficiais.
