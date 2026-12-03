// React 19 limpa o formulário após a action; devolvemos os valores (sem senha) para repreencher.
export function keep(formData: FormData) {
  const values: Record<string, string> = {};
  formData.forEach((v, k) => {
    if (typeof v === "string" && k !== "password" && !k.startsWith("$")) values[k] = v;
  });
  return values;
}
