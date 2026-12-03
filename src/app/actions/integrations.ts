"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireProducer } from "@/lib/painel";
import { safeWebhookUrl, sendWebhook } from "@/lib/producer-webhooks";
import type { FormState } from "./auth";

const opt = (re: RegExp, msg: string) => z.string().trim().regex(re, msg).optional().or(z.literal(""));

const pixelSchema = z.object({
  fbPixelId: opt(/^\d{6,20}$/, "O ID do Pixel do Facebook tem só números"),
  gaMeasurementId: opt(/^(G|AW)-[A-Z0-9]{4,15}$/, "Use o formato G-XXXXXXX ou AW-XXXXXXX"),
  tiktokPixelId: opt(/^[A-Z0-9]{10,30}$/, "ID do Pixel do TikTok inválido"),
});

export async function savePixels(_: FormState, formData: FormData): Promise<FormState> {
  const { producer } = await requireProducer();
  const parsed = pixelSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;
  await db.producerProfile.update({
    where: { id: producer.id },
    data: { fbPixelId: d.fbPixelId || null, gaMeasurementId: d.gaMeasurementId || null, tiktokPixelId: d.tiktokPixelId || null },
  });
  revalidatePath("/painel/integracoes");
  return { values: { ok: "1" } };
}

export async function saveWebhook(_: FormState, formData: FormData): Promise<FormState> {
  const { producer } = await requireProducer();
  const url = String(formData.get("webhookUrl") ?? "").trim();
  if (url) {
    const err = await safeWebhookUrl(url);
    if (err) return { fieldErrors: { webhookUrl: [err] }, values: { webhookUrl: url } };
  }
  await db.producerProfile.update({
    where: { id: producer.id },
    data: { webhookUrl: url || null, webhookSecret: producer.webhookSecret ?? randomBytes(24).toString("hex") },
  });
  revalidatePath("/painel/integracoes/webhooks");
  return { values: { ok: "1", webhookUrl: url } };
}

export async function rotateWebhookSecret() {
  const { producer } = await requireProducer();
  await db.producerProfile.update({ where: { id: producer.id }, data: { webhookSecret: randomBytes(24).toString("hex") } });
  revalidatePath("/painel/integracoes/webhooks");
}

export async function testWebhook() {
  const { producer } = await requireProducer();
  await sendWebhook(producer.id, "test", { event: "test", created_at: new Date().toISOString(), data: { message: "Webhook configurado com sucesso" } });
  revalidatePath("/painel/integracoes/webhooks");
}
