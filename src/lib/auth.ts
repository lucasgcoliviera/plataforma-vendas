import "server-only";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { getSession } from "./session";

export async function currentUser() {
  const session = await getSession();
  if (!session) return null;
  return db.user.findUnique({
    where: { id: session.userId },
    include: { producer: true },
  });
}

export async function requireUser(roles?: Role[]) {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  if (roles && !roles.includes(user.role)) redirect("/");
  return user;
}
