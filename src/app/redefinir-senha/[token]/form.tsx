"use client";

import { useActionState } from "react";
import { resetPassword } from "@/app/actions/password";
import { Field, FormError, Submit } from "@/components/form";

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPassword.bind(null, token), undefined);
  return (
    <form action={action} className="space-y-4">
      <FormError error={state?.error} />
      <Field label="Nova senha" name="password" type="password" minLength={8} required errors={state?.fieldErrors?.password} />
      <Submit>Salvar senha</Submit>
    </form>
  );
}
