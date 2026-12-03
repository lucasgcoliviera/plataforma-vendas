import { timingSafeEqual } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { markOrderCanceled, markOrderPaid, markOrderReversed } from "@/lib/orders";
import { orderForSubscriptionPayment, setSubscriptionOverdue, setSubscriptionPaid } from "@/lib/subscriptions";

// Configure no Asaas: URL https://SEU_DOMINIO/api/webhooks/asaas e o mesmo token de ASAAS_WEBHOOK_TOKEN.
function validToken(received: string | null) {
  const expected = process.env.ASAAS_WEBHOOK_TOKEN;
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

type AsaasWebhook = {
  id: string;
  event: string;
  payment?: { id: string; externalReference?: string; status: string; subscription?: string; dueDate?: string };
};

export async function POST(req: NextRequest) {
  if (!validToken(req.headers.get("asaas-access-token")))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json()) as AsaasWebhook;
  if (!body?.id || !body.event) return NextResponse.json({ error: "invalid" }, { status: 400 });

  try {
    await db.webhookEvent.create({ data: { id: body.id, event: body.event, payload: body as unknown as Prisma.InputJsonValue } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return NextResponse.json({ ok: true, duplicate: true });
    throw e;
  }

  const p = body.payment;
  if (!p) return NextResponse.json({ ok: true });
  let order = await db.order.findFirst({
    where: { OR: [{ asaasPaymentId: p.id }, ...(p.externalReference && !p.subscription ? [{ id: p.externalReference }] : [])] },
  });
  // Nova cobrança de uma assinatura (2º ciclo em diante)
  if (!order && p.subscription) order = await orderForSubscriptionPayment(p.subscription, p.id, p.dueDate);
  if (!order) return NextResponse.json({ ok: true, ignored: true });

  switch (body.event) {
    case "PAYMENT_CONFIRMED":
    case "PAYMENT_RECEIVED":
      await markOrderPaid(order.id);
      if (order.subscriptionId) await setSubscriptionPaid(order.subscriptionId);
      break;
    case "PAYMENT_REFUNDED":
      await markOrderReversed(order.id, "REFUNDED");
      break;
    case "PAYMENT_CHARGEBACK_REQUESTED":
      await markOrderReversed(order.id, "CHARGEBACK");
      break;
    case "PAYMENT_OVERDUE":
      if (order.subscriptionId) await setSubscriptionOverdue(order.subscriptionId);
      else await markOrderCanceled(order.id);
      break;
    case "PAYMENT_DELETED":
      await markOrderCanceled(order.id);
      break;
  }
  return NextResponse.json({ ok: true });
}
