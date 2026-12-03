import "server-only";
import { createHmac } from "crypto";
import { lookup } from "dns/promises";
import { isIP } from "net";
import { db } from "./db";

// Bloqueia endereços internos (proteção contra SSRF)
function privateIp(ip: string) {
  if (isIP(ip) === 6) return ip === "::1" || ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80") || ip.startsWith("::ffff:");
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

export async function safeWebhookUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "URL inválida";
  }
  if (url.protocol !== "https:") return "Use uma URL https://";
  const addrs = await lookup(url.hostname, { all: true }).catch(() => []);
  if (addrs.length === 0) return "Não foi possível resolver o endereço";
  if (addrs.some((a) => privateIp(a.address))) return "Endereço não permitido";
  return null;
}

async function buildPayload(event: string, orderId: string) {
  const o = await db.order.findUnique({
    where: { id: orderId },
    include: { product: true, buyer: true, affiliation: { include: { user: true } }, shipment: true },
  });
  if (!o) return null;
  return {
    event,
    created_at: new Date().toISOString(),
    data: {
      order_id: o.id,
      status: o.status,
      payment_method: o.paymentMethod,
      installments: o.installments,
      amount: o.amountCents / 100,
      shipping: o.shippingCents / 100,
      producer_amount: o.producerCents / 100,
      affiliate_amount: o.affiliateCents / 100,
      subscription_id: o.subscriptionId,
      product: { id: o.product.id, title: o.product.title, type: o.product.type },
      buyer: { name: o.buyer.name, email: o.buyer.email, phone: o.buyer.phone, document: o.buyer.cpfCnpj },
      affiliate: o.affiliation ? { name: o.affiliation.user.name, code: o.affiliation.code } : null,
      utm: { source: o.utmSource, campaign: o.utmCampaign },
      paid_at: o.paidAt,
    },
  };
}

export async function sendWebhook(producerId: string, event: string, payload: object) {
  const p = await db.producerProfile.findUnique({ where: { id: producerId } });
  if (!p?.webhookUrl || !p.webhookSecret) return;
  if (await safeWebhookUrl(p.webhookUrl)) return;
  const body = JSON.stringify(payload);
  const signature = createHmac("sha256", p.webhookSecret).update(body).digest("hex");
  let statusCode: number | null = null;
  try {
    const res = await fetch(p.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Signature": `sha256=${signature}`, "X-Event": event },
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    statusCode = res.status;
  } catch {}
  await db.webhookDelivery.create({
    data: { producerId, event, url: p.webhookUrl, statusCode, ok: statusCode !== null && statusCode < 300, payload: payload as object },
  });
}

export async function dispatchEvent(producerId: string, event: string, orderId: string) {
  const payload = await buildPayload(event, orderId);
  if (payload) await sendWebhook(producerId, event, payload);
}
