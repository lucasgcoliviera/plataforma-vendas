import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

// Cria o usuário administrador. Uso: ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:seed
const db = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Defina ADMIN_EMAIL e ADMIN_PASSWORD");
  await db.user.upsert({
    where: { email },
    update: { role: "ADMIN" },
    create: { email, name: "Administrador", role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`Admin pronto: ${email}`);
}

main().finally(() => db.$disconnect());
