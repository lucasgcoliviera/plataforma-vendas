"use server";

import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { PaymentMethod } from "@prisma/client";
import { db } from "@/lib/db";
import { getSession, createSession } from "@/lib/session";
import {
  AsaasError,
  asaasConfigured,
  createCustomer,
  createPayment,
  createSubscription,
  listSubscriptionPayments,
  type AsaasPayment,
  type SplitRule,
} from "@/lib/asaas";
import { isValidCnpj, isValidCpf, onlyDigits } from "@/lib/format";
import { keep } from "@/lib/form-values";
import { markOrderCanceled, markOrderPaid } from "@/lib/orders";
import { sendPasswordLink } from "@/lib/password-reset";
import { computeSplit, splitPercentages } from "@/lib/pricing";
import { quoteShipping } from "@/lib/shipping";
import type { FormState } from "./auth";

const buyerSchema = z.object({
  name: z.string().trim().min(3, "Informe seu nome completo"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  cpfCnpj: z
    .string()
    .transform(onlyDigits)
    .refine((v) => (v.length === 11 ? isValidCpf(v) : isValidCnpj(v)), "CPF ou CNPJ inválido"),
  phone: z.string().transform(onlyDigits).refine((v) => v.length >= 10 && v.length <= 11, "Celular inválido"),
  method: z.enum(["PIX", "CREDIT_CARD", "BOLETO"]),
});

const addressSchema = z.object({
  postalCode: z.string().transform(onlyDigits).refine((v) => v.length === 8, "CEP inválido"),
  address: z.string().trim().min(3, "Informe o endereço"),
  addressNumber: z.string().trim().min(1, "Informe o número"),
  complement: z.string().trim().optional(),
  province: z.string().trim().min(2, "Informe o bairro"),
  city: z.string().trim().min(2, "Informe a cidade"),
  state: z.string().trim().length(2, "UF com 2 letras").transform((s) => s.toUpperCase()),
});

const cardSchema = z.object({
  cardHolder: z.string().trim().min(3, "Nome como está no cartão"),
  cardNumber: z.string().transform(onlyDigits).refine((v) => v.length >= 13 && v.length <= 19, "Número inválido"),
  cardExpiry: z.string().regex(/^\d{2}\/\d{2}$/, "Use MM/AA"),
  cardCvv: z.string().regex(/^\d{3,4}$/, "CVV inválido"),
  installments: z.coerce.number().int().min(1).max(12),
  holderPostalCode: z.string().transform(onlyDigits).refine((v) => v.length === 8, "CEP inválido"),
  holderAddressNumber: z.string().trim().min(1, "Informe o número"),
});

const SAFE_KEYS = (v: Record<string, string>) => {
  // nunca devolve dados do cartão ao navegador
  const { cardNumber: _n, cardCvv: _c, cardExpiry: _e, ...rest } = v;
  return rest;
};

function dueDate(daysAhead: number) {
  const d = new Date(Date.now() + daysAhead * 86400000);
  return d.toISOString().slice(0, 10);
}

async function resolveBuyer(name: string, email: string, cpfCnpj: string, phone: string) {
  const session = await getSession();
  if (session) {
    const user = await db.user.findUniqueOrThrow({ where: { id: session.userId } });
    if (!user.cpfCnpj || !user.phone) await db.user.update({ where: { id: user.id }, data: { cpfCnpj, phone } });
    return user;
  }
  const existing = await db.user.findUnique({ where: { email } });
  // Conta existente: o pedido fica vinculado a ela, mas não fazemos login sem senha.
  if (existing) return existing;
  const user = await db.user.create({
    data: { name, email, cpfCnpj, phone, passwordHash: await bcrypt.hash(randomBytes(24).toString("hex"), 12) },
  });
  await createSession({ userId: user.id, role: user.role });
  await sendPasswordLink(user.id, "welcome"); // para voltar depois em outro aparelho
  return user;
}

export async function checkout(slug: string, ref: string | undefined, _: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  // Produto físico: o endereço do titular do cartão usa o de entrega
  raw.holderPostalCode ||= raw.postalCode ?? "";
  raw.holderAddressNumber ||= raw.addressNumber ?? "";
  const values = SAFE_KEYS(keep(formData));
  const fail = (s: NonNullable<FormState>): FormState => ({ ...s, values });

  const product = await db.product.findFirst({ where: { slug, status: "PUBLISHED" }, include: { producer: true } });
  if (!product) return fail({ error: "Produto indisponível" });
  if (product.producer.status !== "APPROVED" || !product.producer.asaasWalletId)
    return fail({ error: "Este produtor ainda não pode receber pagamentos" });
  const physical = product.type === "PHYSICAL";
  if (physical && (product.stock ?? 0) <= 0) return fail({ error: "Produto esgotado" });

  const buyer = buyerSchema.safeParse(raw);
  const addr = physical ? addressSchema.safeParse(raw) : null;
  const card = raw.method === "CREDIT_CARD" ? cardSchema.safeParse(raw) : null;
  const fieldErrors = {
    ...(buyer.success ? {} : buyer.error.flatten().fieldErrors),
    ...(addr && !addr.success ? addr.error.flatten().fieldErrors : {}),
    ...(card && !card.success ? card.error.flatten().fieldErrors : {}),
  };
  if (!buyer.success || (addr && !addr.success) || (card && !card.success)) return fail({ fieldErrors });
  const b = buyer.data;
  const a = addr?.success ? addr.data : null;
  const c = card?.success ? card.data : null;
  if (c && c.installments > product.maxInstallments) return fail({ error: "Parcelamento indisponível" });

  if (!asaasConfigured()) return fail({ error: "Pagamentos ainda não configurados na plataforma" });

  const user = await resolveBuyer(b.name, b.email, b.cpfCnpj, b.phone);

  // Afiliado: precisa ter carteira Asaas e não pode ser o próprio comprador ou produtor
  let affiliation = null;
  if (ref && product.affiliateEnabled) {
    const found = await db.affiliation.findUnique({
      where: { code: ref },
      include: { user: { include: { producer: true } } },
    });
    if (
      found?.approved &&
      found.productId === product.id &&
      found.userId !== user.id &&
      found.userId !== product.producer.userId &&
      found.user.producer?.asaasWalletId
    )
      affiliation = found;
  }

  let shippingCents = 0;
  let shippingService: string | undefined;
  if (physical && a) {
    // Recalcula no servidor para o comprador não alterar o valor do frete
    const quotes = await quoteShipping({
      fromPostalCode: product.producer.postalCode ?? "",
      toPostalCode: a.postalCode,
      weightGrams: product.weightGrams ?? 0,
      heightCm: product.heightCm ?? 0,
      widthCm: product.widthCm ?? 0,
      lengthCm: product.lengthCm ?? 0,
    }).catch(() => []);
    const chosen = quotes.find((q) => q.id === raw.shippingId) ?? null;
    if (!chosen) return fail({ fieldErrors: { shippingId: ["Calcule e escolha o frete"] } });
    shippingCents = chosen.cents;
    shippingService = chosen.service;
  }

  const split = computeSplit(product.priceCents, product.affiliateCommissionBp, !!affiliation);
  const amountCents = product.priceCents + shippingCents;
  const producerTotal = split.producerCents + shippingCents; // frete vai para o produtor, que despacha
  const { producerPct, affiliatePct } = splitPercentages(amountCents, producerTotal, split.affiliateCents);

  const jar = await cookies();
  const recurring = !!product.recurrence && !physical;
  const subscription = recurring
    ? await db.subscription.create({
        data: {
          buyerId: user.id,
          productId: product.id,
          affiliationId: affiliation?.id,
          cycle: product.recurrence!,
          paymentMethod: b.method as PaymentMethod,
          valueCents: amountCents,
        },
      })
    : null;

  const order = await db.order.create({
    data: {
      subscriptionId: subscription?.id,
      utmSource: jar.get("utm_source")?.value ?? null,
      utmCampaign: jar.get("utm_campaign")?.value ?? null,
      buyerId: user.id,
      productId: product.id,
      affiliationId: affiliation?.id,
      paymentMethod: b.method as PaymentMethod,
      installments: c?.installments ?? 1,
      amountCents,
      shippingCents,
      platformFeeCents: split.platformFeeCents,
      affiliateCents: split.affiliateCents,
      producerCents: producerTotal,
      shipment: a
        ? { create: { recipientName: b.name, service: shippingService, ...a, complement: a.complement || null } }
        : undefined,
    },
  });

  const rules: SplitRule[] = [{ walletId: product.producer.asaasWalletId, percentualValue: producerPct }];
  if (affiliation && affiliatePct > 0)
    rules.push({ walletId: affiliation.user.producer!.asaasWalletId!, percentualValue: affiliatePct });

  try {
    const customer = await createCustomer({ name: b.name, email: b.email, cpfCnpj: b.cpfCnpj, mobilePhone: b.phone });
    const total = amountCents / 100;
    const h = await headers();
    const [month, year] = c ? c.cardExpiry.split("/") : [];
    const cardData = c && {
      creditCard: { holderName: c.cardHolder, number: c.cardNumber, expiryMonth: month, expiryYear: `20${year}`, ccv: c.cardCvv },
      creditCardHolderInfo: {
        name: b.name,
        email: b.email,
        cpfCnpj: b.cpfCnpj,
        postalCode: c.holderPostalCode,
        addressNumber: c.holderAddressNumber,
        phone: b.phone,
      },
      remoteIp: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1",
    };
    const firstDue = dueDate(b.method === "BOLETO" ? 3 : b.method === "PIX" ? 1 : 0);

    let payment: AsaasPayment;
    if (subscription) {
      // Assinatura: o Asaas gera uma cobrança por ciclo, todas com o mesmo split
      const sub = await createSubscription({
        customer: customer.id,
        billingType: b.method,
        value: total,
        nextDueDate: firstDue,
        cycle: subscription.cycle,
        description: product.title,
        externalReference: subscription.id,
        split: rules,
        ...cardData,
      });
      await db.subscription.update({
        where: { id: subscription.id },
        data: { asaasSubscriptionId: sub.id, asaasCustomerId: customer.id, nextDueDate: new Date(sub.nextDueDate) },
      });
      const first = (await listSubscriptionPayments(sub.id)).data[0];
      if (!first) throw new AsaasError("Assinatura criada sem cobrança inicial", 0, null);
      payment = first;
    } else {
      payment = await createPayment({
        customer: customer.id,
        billingType: b.method,
        ...(c && c.installments > 1 ? { installmentCount: c.installments, totalValue: total } : { value: total }),
        dueDate: firstDue,
        description: product.title,
        externalReference: order.id,
        split: rules,
        ...cardData,
      });
    }

    await db.order.update({
      where: { id: order.id },
      data: {
        asaasCustomerId: customer.id,
        asaasPaymentId: payment.id,
        asaasInstallmentId: payment.installment ?? null,
        invoiceUrl: payment.invoiceUrl,
        bankSlipUrl: payment.bankSlipUrl,
      },
    });
    if (["CONFIRMED", "RECEIVED"].includes(payment.status)) await markOrderPaid(order.id);
  } catch (e) {
    await markOrderCanceled(order.id);
    if (subscription) await db.subscription.update({ where: { id: subscription.id }, data: { status: "CANCELED", canceledAt: new Date() } });
    console.error("Falha no pagamento", e);
    return fail({ error: e instanceof AsaasError ? e.message : "Não foi possível processar o pagamento" });
  }

  redirect(`/pedido/${order.publicToken}`);
}
