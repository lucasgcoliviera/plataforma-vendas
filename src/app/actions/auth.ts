"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";
import { isValidCnpj, isValidCpf, onlyDigits, slugify } from "@/lib/format";
import { provisionProducerAccount } from "@/lib/producers";
import { keep } from "@/lib/form-values";
import { requireUser } from "@/lib/auth";

export type FormState =
  | { error?: string; fieldErrors?: Record<string, string[] | undefined>; values?: Record<string, string> }
  | undefined;


const baseSchema = z.object({
  name: z.string().trim().min(3, "Informe seu nome completo"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(8, "A senha precisa de pelo menos 8 caracteres"),
});

function homeFor(role: string) {
  return role === "ADMIN" ? "/admin" : role === "PRODUCER" ? "/painel" : "/minha-conta";
}

export async function registerBuyer(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = baseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors, values: keep(formData) };
  const { name, email, password } = parsed.data;

  if (await db.user.findUnique({ where: { email } })) return { error: "Este e-mail já está cadastrado", values: keep(formData) };

  const user = await db.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 12) },
  });
  await createSession({ userId: user.id, role: user.role });
  redirect("/minha-conta");
}

const receivingFields = z.object({
  displayName: z.string().trim().min(2, "Informe o nome que aparecerá para os compradores"),
  cpfCnpj: z
    .string()
    .transform(onlyDigits)
    .refine((v) => (v.length === 11 ? isValidCpf(v) : isValidCnpj(v)), "CPF ou CNPJ inválido"),
  phone: z.string().transform(onlyDigits).refine((v) => v.length >= 10 && v.length <= 11, "Celular inválido"),
  birthDate: z.string().optional(),
  companyType: z.enum(["MEI", "LIMITED", "INDIVIDUAL", "ASSOCIATION"]).optional().or(z.literal("")),
  incomeValue: z.coerce.number().int().positive("Informe a renda/faturamento mensal"),
  postalCode: z.string().transform(onlyDigits).refine((v) => v.length === 8, "CEP inválido"),
  address: z.string().trim().min(3, "Informe o endereço"),
  addressNumber: z.string().trim().min(1, "Informe o número"),
  province: z.string().trim().min(2, "Informe o bairro"),
});

type Receiving = z.infer<typeof receivingFields>;

function docRules(d: Receiving, ctx: z.RefinementCtx) {
  if (d.cpfCnpj.length === 11 && !d.birthDate)
    ctx.addIssue({ path: ["birthDate"], code: "custom", message: "Data de nascimento obrigatória para CPF" });
  if (d.cpfCnpj.length === 14 && !d.companyType)
    ctx.addIssue({ path: ["companyType"], code: "custom", message: "Tipo de empresa obrigatório para CNPJ" });
}

const producerSchema = baseSchema.merge(receivingFields).superRefine(docRules);
const activateSchema = receivingFields.superRefine(docRules);

async function producerSlug(displayName: string) {
  const slug = slugify(displayName) || "produtor";
  return (await db.producerProfile.findUnique({ where: { slug } })) ? `${slug}-${Date.now().toString(36)}` : slug;
}

function profileData(d: Receiving) {
  return {
    displayName: d.displayName,
    birthDate: d.birthDate ? new Date(d.birthDate) : null,
    companyType: d.companyType || null,
    incomeValue: d.incomeValue,
    postalCode: d.postalCode,
    address: d.address,
    addressNumber: d.addressNumber,
    province: d.province,
  };
}

// Comprador já logado ativa a conta de recebimento (para vender ou ser afiliado)
export async function activateReceiving(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.producer) redirect("/painel");
  const parsed = activateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors, values: keep(formData) };
  const d = parsed.data;

  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      role: user.role === "ADMIN" ? "ADMIN" : "PRODUCER",
      cpfCnpj: d.cpfCnpj,
      phone: d.phone,
      producer: { create: { ...profileData(d), slug: await producerSlug(d.displayName) } },
    },
    include: { producer: true },
  });
  await provisionProducerAccount(updated.producer!.id);
  await createSession({ userId: updated.id, role: updated.role });
  const next = String(formData.get("next") || "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/painel");
}

export async function registerProducer(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = producerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors, values: keep(formData) };
  const d = parsed.data;

  if (await db.user.findUnique({ where: { email: d.email } })) return { error: "Este e-mail já está cadastrado", values: keep(formData) };

  const user = await db.user.create({
    data: {
      name: d.name,
      email: d.email,
      passwordHash: await bcrypt.hash(d.password, 12),
      role: "PRODUCER",
      cpfCnpj: d.cpfCnpj,
      phone: d.phone,
      producer: { create: { ...profileData(d), slug: await producerSlug(d.displayName) } },
    },
    include: { producer: true },
  });

  // Cria a subconta Asaas. Se falhar, o cadastro fica pendente e o admin pode tentar de novo.
  await provisionProducerAccount(user.producer!.id);

  await createSession({ userId: user.id, role: user.role });
  redirect("/painel");
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(1, "Informe a senha"),
});

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors, values: keep(formData) };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash)))
    return { error: "E-mail ou senha incorretos", values: keep(formData) };

  await createSession({ userId: user.id, role: user.role });
  redirect(homeFor(user.role));
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
