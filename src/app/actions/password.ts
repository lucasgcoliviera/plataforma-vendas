"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { consumeToken, sendPasswordLink } from "@/lib/password-reset";
import { createSession } from "@/lib/session";
import type { FormState } from "./auth";

export async function requestReset(_: FormState, formData: FormData): Promise<FormState> {
  const email = z.string().trim().toLowerCase().email().safeParse(formData.get("email"));
  if (!email.success) return { fieldErrors: { email: ["E-mail inválido"] } };
  const user = await db.user.findUnique({ where: { email: email.data } });
  if (user) await sendPasswordLink(user.id, "reset");
  // Mesma resposta exista ou não a conta, para não revelar e-mails cadastrados
  return { error: undefined, values: { sent: "1" } };
}

export async function resetPassword(token: string, _: FormState, formData: FormData): Promise<FormState> {
  const password = z.string().min(8).safeParse(formData.get("password"));
  if (!password.success) return { fieldErrors: { password: ["A senha precisa de pelo menos 8 caracteres"] } };
  const row = await consumeToken(token);
  if (!row) return { error: "Link inválido ou expirado. Peça um novo." };

  const user = await db.$transaction(async (tx) => {
    await tx.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } });
    return tx.user.update({ where: { id: row.userId }, data: { passwordHash: await bcrypt.hash(password.data, 12) } });
  });
  await createSession({ userId: user.id, role: user.role });
  redirect(user.role === "BUYER" ? "/minha-conta" : "/painel");
}
