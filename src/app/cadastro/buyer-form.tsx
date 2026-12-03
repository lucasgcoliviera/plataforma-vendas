"use client";

import { useActionState } from "react";
import { registerBuyer } from "../actions/auth";
import { Field, FormError, Submit } from "@/components/form";

export function BuyerForm() {
  const [state, action] = useActionState(registerBuyer, undefined);
  const fe = state?.fieldErrors;
  const v = state?.values;
  return (
    <form action={action} className="space-y-4">
      <FormError error={state?.error} />
      <Field label="Nome completo" name="name" defaultValue={v?.name} required errors={fe?.name} />
      <Field label="E-mail" name="email" defaultValue={v?.email} type="email" required errors={fe?.email} />
      <Field label="Senha" name="password" type="password" minLength={8} required errors={fe?.password} />
      <Submit>Criar conta</Submit>
    </form>
  );
}
