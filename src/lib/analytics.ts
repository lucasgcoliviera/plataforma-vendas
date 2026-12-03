import "server-only";
import { db } from "./db";

function today() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

export function sourceOf(utmSource?: string | null, ref?: string | null) {
  const s = (utmSource ?? "").toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 40);
  return s || (ref ? "afiliado" : "direto");
}

// Contador diário (visitas à página de vendas e aberturas do checkout)
export async function trackStat(productId: string, kind: "VIEW" | "CHECKOUT", source: string) {
  await db.productStat
    .upsert({
      where: { productId_day_kind_source: { productId, day: today(), kind, source } },
      create: { productId, day: today(), kind, source, count: 1 },
      update: { count: { increment: 1 } },
    })
    .catch(() => {});
}
