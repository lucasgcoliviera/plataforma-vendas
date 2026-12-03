import "server-only";

// Envio de e-mails transacionais pela API do Resend (https://resend.com).
// Sem RESEND_API_KEY, o conteúdo vai para o log do servidor (desenvolvimento).
export async function sendEmail(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email] para=${to} assunto="${subject}"\n${html}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "Plataforma <nao-responda@example.com>", to, subject, html }),
  });
  if (!res.ok) console.error("Falha ao enviar e-mail", res.status, await res.text().catch(() => ""));
}

export function appUrl(path = "") {
  return `${process.env.APP_URL ?? "http://localhost:3000"}${path}`;
}

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
