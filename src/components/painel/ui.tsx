import Link from "next/link";

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-gray-200 bg-card ${className}`}>{children}</div>;
}

export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "up" | "down" }) {
  return (
    <Card className="p-5">
      <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">{label}</p>
      <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
      {hint && <p className={`mt-1 text-xs ${tone === "down" ? "text-red-400" : tone === "up" ? "text-blue-400" : "text-gray-500"}`}>{hint}</p>}
    </Card>
  );
}

export function PeriodFilter({ value, base, extra = {} }: { value: number; base: string; extra?: Record<string, string | undefined> }) {
  const opts = [
    [7, "7 dias"],
    [30, "30 dias"],
    [90, "90 dias"],
    [365, "12 meses"],
  ] as const;
  return (
    <div className="flex rounded-xl border border-gray-200 bg-card p-1 text-sm">
      {opts.map(([d, label]) => {
        const q = new URLSearchParams({ ...Object.fromEntries(Object.entries(extra).filter(([, v]) => v) as [string, string][]), dias: String(d) });
        return (
          <Link
            key={d}
            href={`${base}?${q}`}
            className={`rounded-lg px-3 py-1.5 ${value === d ? "bg-blue-600 font-semibold text-white" : "text-gray-500 hover:text-gray-800"}`}
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}

export function Badge({ children, tone = "gray" }: { children: React.ReactNode; tone?: "gray" | "blue" | "red" | "amber" | "green" }) {
  const map = {
    gray: "bg-gray-100 text-gray-600",
    blue: "bg-blue-500/15 text-blue-300",
    red: "bg-red-500/15 text-red-300",
    amber: "bg-amber-500/15 text-amber-300",
    green: "bg-emerald-500/15 text-emerald-300",
  };
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${map[tone]}`}>{children}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-4 py-10 text-center text-sm text-gray-500">{children}</p>;
}

export const btn = "rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500";
export const btnGhost = "rounded-xl border border-gray-200 bg-card px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-100";
export const input = "w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30";
