"use client";

import { useActionState } from "react";
import { saveInvoiceSettings } from "@/app/actions/invoices";
import { Field, FormError, Submit } from "@/components/form";

type Props = { code?: string | null; name?: string | null; issBp?: number | null; description?: string | null; auto: boolean };

export function InvoiceSettingsForm({ code, name, issBp, description, auto }: Props) {
  const [state, action] = useActionState(saveInvoiceSettings, undefined);
  const fe = state?.fieldErrors;
  return (
    <form action={action} className="space-y-5">
      <FormError error={state?.error} />
      {state?.values?.ok && <p className="rounded-lg bg-blue-500/10 px-3 py-2 text-sm text-blue-300">Configurações salvas.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Código do serviço municipal" name="nfServiceCode" defaultValue={code ?? ""} placeholder="ex.: 1.03" required errors={fe?.nfServiceCode} />
        <Field label="Alíquota de ISS (%)" name="nfIss" type="number" step="0.01" min={0} max={5} defaultValue={issBp != null ? issBp / 100 : 2} errors={fe?.nfIss} />
      </div>
      <Field label="Nome do serviço (como aparece na nota)" name="nfServiceName" defaultValue={name ?? ""} placeholder="ex.: Treinamento online" errors={fe?.nfServiceName} />
      <Field label="Descrição da nota" name="nfDescription" defaultValue={description ?? "Venda de {produto}"} errors={fe?.nfDescription} />
      <p className="-mt-3 text-xs text-gray-500">Use {"{produto}"} para inserir o nome do produto vendido.</p>
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" name="nfAutoIssue" defaultChecked={auto} />
        Emitir nota automaticamente a cada venda aprovada
      </label>
      <div className="max-w-xs">
        <Submit>Salvar</Submit>
      </div>
    </form>
  );
}
