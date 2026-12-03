import "server-only";
import type { Prisma } from "@prisma/client";
import { periodStart } from "./painel";

export type SalesFilters = { q?: string; status?: string; metodo?: string; produto?: string; dias?: string };

export function salesWhere(producerId: string, f: SalesFilters): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = { product: { producerId } };
  if (f.status && ["PENDING", "PAID", "REFUNDED", "CANCELED", "CHARGEBACK"].includes(f.status)) where.status = f.status as never;
  else where.status = { not: "CANCELED" };
  if (f.metodo && ["PIX", "CREDIT_CARD", "BOLETO"].includes(f.metodo)) where.paymentMethod = f.metodo as never;
  if (f.produto) where.productId = f.produto;
  const days = Number(f.dias);
  if ([7, 30, 90, 365].includes(days)) where.createdAt = { gte: periodStart(days) };
  if (f.q?.trim()) {
    const q = f.q.trim();
    where.OR = [
      { buyer: { name: { contains: q, mode: "insensitive" } } },
      { buyer: { email: { contains: q, mode: "insensitive" } } },
      { product: { title: { contains: q, mode: "insensitive" } } },
      { id: q },
    ];
  }
  return where;
}
