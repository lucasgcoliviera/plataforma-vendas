import "server-only";
import { db } from "./db";
import { AsaasError, refundInstallment, refundPayment } from "./asaas";
import { markOrderReversed } from "./orders";

// Estorna no Asaas (o split é desfeito proporcionalmente) e remove o acesso.
export async function refundOrder(orderId: string): Promise<string | null> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order || order.status !== "PAID" || !order.asaasPaymentId) return "Pedido não pode ser reembolsado";
  try {
    if (order.asaasInstallmentId) await refundInstallment(order.asaasInstallmentId);
    else await refundPayment(order.asaasPaymentId);
  } catch (e) {
    console.error("Falha no reembolso", e);
    return e instanceof AsaasError ? e.message : "Falha ao reembolsar";
  }
  await markOrderReversed(order.id, "REFUNDED");
  return null;
}

export function guaranteeDays() {
  return Number(process.env.REFUND_GUARANTEE_DAYS ?? 7);
}
