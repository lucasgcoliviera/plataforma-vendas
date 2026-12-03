import "server-only";

export type ShippingQuote = { id: string; service: string; cents: number; days?: number };

type Pkg = { fromPostalCode: string; toPostalCode: string; weightGrams: number; heightCm: number; widthCm: number; lengthCm: number };

// Cotação de frete pelo Melhor Envio. Sem MELHOR_ENVIO_TOKEN, usa um valor fixo (SHIPPING_FLAT_CENTS).
export async function quoteShipping(pkg: Pkg): Promise<ShippingQuote[]> {
  const token = process.env.MELHOR_ENVIO_TOKEN;
  if (!token) return [{ id: "flat", service: "Padrão", cents: Number(process.env.SHIPPING_FLAT_CENTS ?? 2500) }];

  const base = process.env.MELHOR_ENVIO_URL ?? "https://sandbox.melhorenvio.com.br";
  const res = await fetch(`${base}/api/v2/me/shipment/calculate`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "plataforma-vendas",
    },
    body: JSON.stringify({
      from: { postal_code: pkg.fromPostalCode },
      to: { postal_code: pkg.toPostalCode },
      package: {
        height: Math.max(pkg.heightCm, 2),
        width: Math.max(pkg.widthCm, 11),
        length: Math.max(pkg.lengthCm, 16),
        weight: Math.max(pkg.weightGrams, 100) / 1000,
      },
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Melhor Envio ${res.status}`);
  const data = (await res.json()) as {
    id: number;
    name: string;
    price?: string;
    custom_price?: string;
    delivery_time?: number;
    error?: string;
    company?: { name: string };
  }[];
  return data
    .filter((q) => !q.error && (q.custom_price ?? q.price))
    .map((q) => ({
      id: String(q.id),
      service: `${q.company?.name ?? ""} ${q.name}`.trim(),
      cents: Math.round(Number(q.custom_price ?? q.price) * 100),
      days: q.delivery_time,
    }))
    .sort((a, b) => a.cents - b.cents);
}
