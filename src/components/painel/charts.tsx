import { brl } from "@/lib/format";

// Gráfico de barras em SVG puro (sem bibliotecas). Valores em centavos.
export function BarChart({ data, height = 220 }: { data: { label: string; value: number }[]; height?: number }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const w = 100 / data.length;
  const ticks = [1, 0.5, 0];
  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-6">
        {ticks.map((t) => (
          <div key={t} className="flex items-center gap-2">
            <span className="w-16 shrink-0 text-right text-[10px] text-gray-400">{brl(Math.round(max * t))}</span>
            <div className="h-px flex-1 bg-gray-200/70" />
          </div>
        ))}
      </div>
      <div className="ml-[72px]">
        <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }} role="img" aria-label="Receita por dia">
          {data.map((d, i) => {
            const h = (d.value / max) * (height - 24);
            return (
              <rect key={i} x={i * w + w * 0.18} y={height - 24 - h} width={w * 0.64} height={Math.max(h, d.value ? 1 : 0)} rx={0.6} className="fill-blue-500">
                <title>{`${d.label}: ${brl(d.value)}`}</title>
              </rect>
            );
          })}
        </svg>
        <div className="-mt-5 flex justify-between text-[10px] text-gray-400">
          <span>{data[0]?.label}</span>
          <span>{data[Math.floor(data.length / 2)]?.label}</span>
          <span>{data[data.length - 1]?.label}</span>
        </div>
      </div>
    </div>
  );
}

// Barras horizontais para rankings e distribuições
export function HBars({ rows, format = brl }: { rows: { label: string; value: number; sub?: string }[]; format?: (n: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  if (rows.length === 0) return <p className="py-6 text-center text-sm text-gray-500">Sem dados no período.</p>;
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1 flex justify-between gap-3 text-sm">
            <span className="truncate text-gray-700">{r.label}</span>
            <span className="shrink-0 font-medium text-gray-900">
              {format(r.value)}
              {r.sub && <span className="ml-1 text-xs text-gray-500">{r.sub}</span>}
            </span>
          </div>
          <div className="h-2 rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-gradient-to-r from-blue-700 to-blue-400" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
