import "server-only";
import { createHash, randomBytes } from "crypto";
import { db } from "./db";
import { appUrl, esc, sendEmail } from "./email";

const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export async function sendPasswordLink(userId: string, kind: "reset" | "welcome") {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const token = randomBytes(32).toString("base64url");
  await db.passwordResetToken.create({
    data: { userId, tokenHash: hash(token), expiresAt: new Date(Date.now() + (kind === "welcome" ? 7 : 1) * 86400000) },
  });
  const link = appUrl(`/redefinir-senha/${token}`);
  const subject = kind === "welcome" ? "Crie sua senha de acesso" : "Redefinição de senha";
  await sendEmail(
    user.email,
    subject,
    `<p>Olá, ${esc(user.name)}.</p><p>${
      kind === "welcome" ? "Sua compra foi registrada. Crie uma senha para acessar seus conteúdos:" : "Para criar uma nova senha, clique no link:"
    }</p><p><a href="${link}">${link}</a></p>`,
  );
}

export async function consumeToken(token: string) {
  const row = await db.passwordResetToken.findUnique({ where: { tokenHash: hash(token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) return null;
  return row;
}
