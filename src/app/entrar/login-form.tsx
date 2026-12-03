"use client";

import { useActionState } from "react";
import { login } from "../actions/auth";
import { Field, FormError, Submit } from "@/components/form";

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  const v = state?.values;
  return (
    <form action={action} className="space-y-4">
      <FormError error={state?.error} />
      <Field label="E-mail" name="email" defaultValue={v?.email} type="email" required errors={state?.fieldErrors?.email} />
      <Field label="Senha" name="password" type="password" required errors={state?.fieldErrors?.password} />
      <Submit>Entrar</Submit>
    </form>
  );
}
