"use client";

import { useActionState } from "react";
import { savePixels, saveWebhook } from "@/app/actions/integrations";
import { Field, FormError, Submit } from "@/components/form";

const Ok = ({ show }: { show?: string }) =>
  show ? <p className="rounded-lg bg-blue-500/10 px-3 py-2 text-sm text-blue-300">Salvo.</p> : null;

export function PixelsForm(p: { fb?: string | null; ga?: string | null; tt?: string | null }) {
  const [state, action] = useActionState(savePixels, undefined);
  const fe = state?.fieldErrors;
  return (
    <form action={action} className="space-y-4">
      <FormError error={state?.error} />
      <Ok show={state?.values?.ok} />
      <Field label="Meta (Facebook) Pixel ID" name="fbPixelId" defaultValue={p.fb ?? ""} placeholder="123456789012345" errors={fe?.fbPixelId} />
      <Field label="Google Analytics 4 / Google Ads" name="gaMeasurementId" defaultValue={p.ga ?? ""} placeholder="G-XXXXXXXXXX" errors={fe?.gaMeasurementId} />
      <Field label="TikTok Pixel ID" name="tiktokPixelId" defaultValue={p.tt ?? ""} placeholder="CXXXXXXXXXXXXXXXXXXX" errors={fe?.tiktokPixelId} />
      <div className="max-w-xs"><Submit>Salvar pixels</Submit></div>
    </form>
  );
}

export function WebhookForm({ url }: { url?: string | null }) {
  const [state, action] = useActionState(saveWebhook, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormError error={state?.error} />
      <Ok show={state?.values?.ok} />
      <Field label="URL que recebe os eventos" name="webhookUrl" type="url" defaultValue={state?.values?.webhookUrl ?? url ?? ""} placeholder="https://seusistema.com/webhook" errors={state?.fieldErrors?.webhookUrl} />
      <div className="max-w-xs"><Submit>Salvar</Submit></div>
    </form>
  );
}
