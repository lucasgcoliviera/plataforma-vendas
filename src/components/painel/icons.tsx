// Ícones em SVG (traço), no estilo do menu lateral
const base = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const icons = {
  dashboard: (
    <svg {...base}><path d="M12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" /><path d="m13.4 9.6 3.6-3.6" /><path d="M3.5 17a9 9 0 1 1 17 0" /></svg>
  ),
  produtos: (
    <svg {...base}><path d="M6 8h12l-1 12H7L6 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
  ),
  vitrine: (
    <svg {...base}><circle cx="9" cy="20" r="1.3" /><circle cx="18" cy="20" r="1.3" /><path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.5L22 7H6" /></svg>
  ),
  vendas: (
    <svg {...base}><path d="M5 8h14l-1.2 12H6.2L5 8Z" /><path d="M9 11V6a3 3 0 0 1 6 0v5" /></svg>
  ),
  assinaturas: (
    <svg {...base}><circle cx="12" cy="12" r="9" /><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5" /><path d="M12 6.5V8m0 8v1.5" /></svg>
  ),
  afiliados: (
    <svg {...base}><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18a6 6 0 0 1 11 0" /></svg>
  ),
  financeiro: (
    <svg {...base}><path d="M3 10 12 4l9 6" /><path d="M5 10v8m4.5-8v8m5-8v8M19 10v8" /><path d="M3 20h18" /></svg>
  ),
  notaFiscal: (
    <svg {...base}><path d="M6 3h9l4 4v14H6V3Z" /><path d="M14 3v5h5" /><path d="m10 15 2-2 2 2m-2-2v5" /></svg>
  ),
  integracoes: (
    <svg {...base}><circle cx="6" cy="5" r="2" /><circle cx="18" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><path d="M6 7v10" /><path d="M18 7c0 6-12 3-12 10" /></svg>
  ),
  analytics: (
    <svg {...base}><path d="M4 20h16" /><path d="M7 16v-5m5 5V7m5 9v-8" /></svg>
  ),
  chevron: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m9 6 6 6-6 6" /></svg>
  ),
};
