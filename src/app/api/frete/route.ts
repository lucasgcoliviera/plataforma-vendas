import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { onlyDigits } from "@/lib/format";
import { quoteShipping } from "@/lib/shipping";

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug") ?? "";
  const cep = onlyDigits(req.nextUrl.searchParams.get("cep") ?? "");
  if (cep.length !== 8) return NextResponse.json({ error: "CEP inválido" }, { status: 400 });

  const product = await db.product.findFirst({
    where: { slug, status: "PUBLISHED", type: "PHYSICAL" },
    include: { producer: true },
  });
  if (!product) return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });

  try {
    const quotes = await quoteShipping({
      fromPostalCode: product.producer.postalCode ?? "",
      toPostalCode: cep,
      weightGrams: product.weightGrams ?? 0,
      heightCm: product.heightCm ?? 0,
      widthCm: product.widthCm ?? 0,
      lengthCm: product.lengthCm ?? 0,
    });
    return NextResponse.json({ quotes });
  } catch {
    return NextResponse.json({ error: "Não foi possível calcular o frete" }, { status: 502 });
  }
}
