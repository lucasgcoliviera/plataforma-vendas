export type NavItem = { key: string; label: string; href: string; icon: string; children?: { label: string; href: string }[] };

export const painelNav: NavItem[] = [
  { key: "dashboard", label: "Dashboard", href: "/painel", icon: "dashboard" },
  { key: "produtos", label: "Produtos", href: "/painel/produtos", icon: "produtos" },
  { key: "vitrine", label: "Vitrine", href: "/painel/vitrine", icon: "vitrine" },
  {
    key: "vendas",
    label: "Minhas Vendas",
    href: "/painel/vendas",
    icon: "vendas",
    children: [
      { label: "Todas as vendas", href: "/painel/vendas" },
      { label: "Para enviar", href: "/painel/vendas/envios" },
      { label: "Reembolsos", href: "/painel/vendas/reembolsos" },
      { label: "Carrinhos abandonados", href: "/painel/vendas/abandonos" },
    ],
  },
  { key: "assinaturas", label: "Assinaturas", href: "/painel/assinaturas", icon: "assinaturas" },
  {
    key: "afiliados",
    label: "Afiliados",
    href: "/painel/afiliados",
    icon: "afiliados",
    children: [
      { label: "Meus afiliados", href: "/painel/afiliados" },
      { label: "Minhas afiliações", href: "/painel/afiliados/minhas" },
    ],
  },
  { key: "financeiro", label: "Financeiro", href: "/painel/financeiro", icon: "financeiro" },
  {
    key: "nota",
    label: "Nota Fiscal",
    href: "/painel/nota-fiscal",
    icon: "notaFiscal",
    children: [
      { label: "Notas emitidas", href: "/painel/nota-fiscal" },
      { label: "Configurações", href: "/painel/nota-fiscal/configuracoes" },
    ],
  },
  {
    key: "integracoes",
    label: "Integrações",
    href: "/painel/integracoes",
    icon: "integracoes",
    children: [
      { label: "Pixels de rastreamento", href: "/painel/integracoes" },
      { label: "Webhooks", href: "/painel/integracoes/webhooks" },
    ],
  },
  { key: "analytics", label: "Analytics Pro", href: "/painel/analytics", icon: "analytics" },
];
