import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { toggleLessonDone } from "@/app/actions/content";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { activeAccess } from "@/lib/orders";
import { videoEmbedUrl } from "@/lib/video";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<{ aula?: string }>;
}) {
  const [{ productId }, { aula }] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const product = await db.product.findUnique({
    where: { id: productId },
    include: {
      producer: true,
      modules: { orderBy: { position: "asc" }, include: { lessons: { orderBy: { position: "asc" } } } },
    },
  });
  if (!product || product.type !== "COURSE") notFound();

  const isOwner = product.producer.userId === user.id;
  const enrolled = await db.enrollment.findFirst({ where: { userId: user.id, productId, ...activeAccess() } });
  if (!enrolled && !isOwner && user.role !== "ADMIN") redirect(`/p/${product.slug}`);

  const lessons = product.modules.flatMap((m) => m.lessons);
  const current = lessons.find((l) => l.id === aula) ?? lessons[0];
  const done = new Set(
    (await db.lessonProgress.findMany({ where: { userId: user.id, lessonId: { in: lessons.map((l) => l.id) } } })).map(
      (p) => p.lessonId,
    ),
  );
  const idx = current ? lessons.indexOf(current) : -1;
  const next = idx >= 0 ? lessons[idx + 1] : undefined;
  const embed = current?.videoId ? videoEmbedUrl(current.videoId) : null;
  const pct = lessons.length ? Math.round((done.size / lessons.length) * 100) : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        {current ? (
          <>
            {embed ? (
              <div className="aspect-video overflow-hidden rounded-xl bg-black">
                <iframe src={embed} className="h-full w-full" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
              </div>
            ) : current.videoId ? (
              <p className="rounded-xl bg-amber-500/10 p-4 text-amber-300">Player de vídeo ainda não configurado (BUNNY_LIBRARY_ID).</p>
            ) : null}
            <h1 className="text-2xl font-bold">{current.title}</h1>
            {current.content && <div className="whitespace-pre-line text-gray-700">{current.content}</div>}
            <div className="flex gap-3">
              <form action={toggleLessonDone.bind(null, current.id)}>
                <button className="rounded-lg border px-4 py-2">{done.has(current.id) ? "✓ Concluída" : "Marcar como concluída"}</button>
              </form>
              {next && (
                <Link href={`?aula=${next.id}`} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white">
                  Próxima aula
                </Link>
              )}
            </div>
          </>
        ) : (
          <p className="text-gray-500">Este curso ainda não tem aulas.</p>
        )}
      </div>
      <aside className="h-fit rounded-xl border bg-card">
        <div className="border-b p-4">
          <p className="font-semibold">{product.title}</p>
          <div className="mt-2 h-2 rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-blue-600" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs text-gray-500">{pct}% concluído</p>
        </div>
        {product.modules.map((m) => (
          <div key={m.id} className="border-b last:border-0">
            <p className="bg-gray-50 px-4 py-2 text-sm font-semibold">{m.title}</p>
            {m.lessons.map((l) => (
              <Link
                key={l.id}
                href={`?aula=${l.id}`}
                className={`flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 ${l.id === current?.id ? "font-semibold text-blue-400" : ""}`}
              >
                <span className={done.has(l.id) ? "text-blue-500" : "text-gray-300"}>●</span>
                {l.title}
              </Link>
            ))}
          </div>
        ))}
      </aside>
    </div>
  );
}
