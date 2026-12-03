"use client";

import { useActionState } from "react";
import { withdraw } from "@/app/actions/finance";
import { Field, FormError, SelectField, Submit } from "@/components/form";

export function WithdrawForm() {
  const [state, action] = useActionState(withdraw, undefined);
  const fe = state?.fieldErrors;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3">
      <div className="sm:col-span-3">
        <FormError error={state?.error} />
        {state?.values?.ok && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Saque solicitado.</p>}
      </div>
      <Field label="Valor (R$)" name="value" inputMode="decimal" required errors={fe?.value} />
      <SelectField label="Tipo de chave" name="pixKeyType" defaultValue="CPF">
        <option value="CPF">CPF</option>
        <option value="CNPJ">CNPJ</option>
        <option value="EMAIL">E-mail</option>
        <option value="PHONE">Celular</option>
        <option value="EVP">Aleatória</option>
      </SelectField>
      <Field label="Chave Pix" name="pixKey" required errors={fe?.pixKey} />
      <div className="sm:col-span-3 sm:max-w-xs">
        <Submit>Sacar via Pix</Submit>
      </div>
    </form>
  );
}
