import "server-only";

// Cotação de frete. A etapa 4 liga isso ao Melhor Envio; por enquanto usa um valor fixo configurável.
export async function quoteShipping(_args: {
  toPostalCode: string;
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  lengthCm: number;
}): Promise<{ service: string; cents: number }[]> {
  const flat = Number(process.env.SHIPPING_FLAT_CENTS ?? 2500);
  return [{ service: "Padrão", cents: flat }];
}
