// Divisão de uma venda entre plataforma, afiliado e produtor.
// No Asaas o split é feito em percentual sobre o valor líquido (após a taxa do Asaas),
// então os valores em centavos aqui são estimativas sobre o valor bruto, para exibição e relatórios.

export function platformFeeBp() {
  const v = Number(process.env.PLATFORM_FEE_BP ?? 1000);
  return Number.isFinite(v) && v >= 0 && v < 10000 ? v : 1000;
}

export function computeSplit(productCents: number, affiliateCommissionBp: number, hasAffiliate: boolean) {
  const feeBp = platformFeeBp();
  const platformFeeCents = Math.round((productCents * feeBp) / 10000);
  const afterFee = productCents - platformFeeCents;
  const affiliateCents = hasAffiliate ? Math.round((afterFee * affiliateCommissionBp) / 10000) : 0;
  const producerCents = afterFee - affiliateCents;

  // Percentuais para o Asaas (sobre o total cobrado). Frete vai inteiro para o produtor.
  return { platformFeeCents, affiliateCents, producerCents };
}

export function splitPercentages(totalCents: number, producerCents: number, affiliateCents: number) {
  const pct = (c: number) => Math.floor((c / totalCents) * 1e6) / 1e4; // 4 casas, arredonda p/ baixo
  return { producerPct: pct(producerCents), affiliatePct: pct(affiliateCents) };
}
