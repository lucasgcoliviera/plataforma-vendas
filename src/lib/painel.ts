import "server-only";
import { redirect } from "next/navigation";
import { requireUser } from "./auth";

export async function requireProducer() {
  const user = await requireUser(["PRODUCER", "ADMIN"]);
  if (!user.producer) redirect("/ativar-conta?next=/painel");
  return { user, producer: user.producer };
}

export function periodStart(days: number) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (days - 1));
  return d;
}

export function parsePeriod(v?: string) {
  const n = Number(v);
  return [7, 30, 90, 365].includes(n) ? n : 30;
}

export function dayKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function daysBetween(start: Date, days: number) {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export const methodLabel = { PIX: "Pix", CREDIT_CARD: "Cartão", BOLETO: "Boleto" } as const;
export const orderStatusLabel = {
  PENDING: "Pendente",
  PAID: "Pago",
  REFUNDED: "Reembolsado",
  CANCELED: "Cancelado",
  CHARGEBACK: "Contestado",
} as const;
export const cycleLabel: Record<string, string> = {
  MONTHLY: "Mensal",
  QUARTERLY: "Trimestral",
  SEMIANNUALLY: "Semestral",
  YEARLY: "Anual",
};
