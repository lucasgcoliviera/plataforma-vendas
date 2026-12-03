"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { activeAccess } from "@/lib/orders";
import { deleteObject, putObject } from "@/lib/storage";

async function ownProduct(productId: string) {
  const user = await requireUser(["PRODUCER"]);
  const product = await db.product.findFirst({ where: { id: productId, producerId: user.producer!.id } });
  if (!product) redirect("/painel/produtos");
  return product;
}

const done = (productId: string) => revalidatePath(`/painel/produtos/${productId}`);

// ---------- Cursos ----------
export async function addModule(productId: string, formData: FormData) {
  const product = await ownProduct(productId);
  const title = z.string().trim().min(1).max(120).parse(formData.get("title"));
  const position = await db.courseModule.count({ where: { productId: product.id } });
  await db.courseModule.create({ data: { productId: product.id, title, position } });
  done(productId);
}

export async function deleteModule(productId: string, moduleId: string) {
  await ownProduct(productId);
  await db.courseModule.deleteMany({ where: { id: moduleId, productId } });
  done(productId);
}

const lessonSchema = z.object({
  title: z.string().trim().min(1).max(160),
  videoId: z.string().trim().max(100).optional(),
  content: z.string().trim().max(20000).optional(),
});

export async function addLesson(productId: string, moduleId: string, formData: FormData) {
  await ownProduct(productId);
  const mod = await db.courseModule.findFirst({ where: { id: moduleId, productId } });
  if (!mod) return;
  const d = lessonSchema.parse(Object.fromEntries(formData));
  const position = await db.lesson.count({ where: { moduleId } });
  await db.lesson.create({
    data: { moduleId, title: d.title, videoId: d.videoId || null, content: d.content || null, position },
  });
  done(productId);
}

export async function deleteLesson(productId: string, lessonId: string) {
  await ownProduct(productId);
  await db.lesson.deleteMany({ where: { id: lessonId, module: { productId } } });
  done(productId);
}

// ---------- E-books ----------
const ALLOWED = ["application/pdf", "application/epub+zip", "application/zip", "application/x-mobipocket-ebook"];

export async function uploadEbook(productId: string, formData: FormData) {
  const product = await ownProduct(productId);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return;
  if (file.size > 50 * 1024 * 1024) throw new Error("Arquivo maior que 50 MB");
  if (!ALLOWED.includes(file.type) && !/\.(pdf|epub|mobi|zip)$/i.test(file.name)) throw new Error("Formato não suportado");

  const safeName = file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120);
  const key = `ebooks/${product.id}/${randomUUID()}-${safeName}`;
  await putObject(key, Buffer.from(await file.arrayBuffer()), file.type || "application/octet-stream");
  await db.ebookFile.create({ data: { productId: product.id, fileName: safeName, storageKey: key, sizeBytes: file.size } });
  done(productId);
}

export async function deleteEbook(productId: string, fileId: string) {
  await ownProduct(productId);
  const f = await db.ebookFile.findFirst({ where: { id: fileId, productId } });
  if (!f) return;
  await deleteObject(f.storageKey);
  await db.ebookFile.delete({ where: { id: f.id } });
  done(productId);
}

// ---------- Aluno ----------
export async function toggleLessonDone(lessonId: string) {
  const user = await requireUser();
  const lesson = await db.lesson.findUnique({ where: { id: lessonId }, include: { module: true } });
  if (!lesson) return;
  const enrolled = await db.enrollment.findFirst({
    where: { userId: user.id, productId: lesson.module.productId, ...activeAccess() },
  });
  if (!enrolled) return;
  const key = { userId_lessonId: { userId: user.id, lessonId } };
  const existing = await db.lessonProgress.findUnique({ where: key });
  if (existing) await db.lessonProgress.delete({ where: key });
  else await db.lessonProgress.create({ data: { userId: user.id, lessonId } });
  revalidatePath(`/aprender/${lesson.module.productId}`);
}
