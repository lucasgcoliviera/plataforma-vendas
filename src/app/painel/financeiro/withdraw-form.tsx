"use client";

import { useActionState } from "react";
import { withdraw } from "@/app/actions/finance";
import { Field, FormError, SelectField, Submit } from "@/components/form";

export function WithdrawForm() {
  const [state, action] = useActionState(withdraw, undefined);
  const fe = state?.fieldErrors;
  return (
    <form action={action} className="grid gap-4">
      <div>
        <FormError error={state?.error} />
        {state?.values?.ok && <p className="rounded-lg bg-blue-500/10 px-3 py-2 text-sm text-blue-400">Saque solicitado.</p>}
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
      <div>
        <Submit>Sacar via Pix</Submit>
      </div>
    </form>
  );
}
