import type { CourseModule, EbookFile, Lesson } from "@prisma/client";
import { addLesson, addModule, deleteEbook, deleteLesson, deleteModule, uploadEbook } from "@/app/actions/content";

const input = "rounded-lg border border-gray-300 px-3 py-2";
const btn = "rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white";

export function CourseEditor({ productId, modules }: { productId: string; modules: (CourseModule & { lessons: Lesson[] })[] }) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Conteúdo do curso</h2>
      <p className="text-sm text-gray-500">
        Envie seus vídeos para o Bunny Stream e cole aqui o ID do vídeo. O aluno assiste dentro da área de membros.
      </p>
      {modules.map((m) => (
        <div key={m.id} className="rounded-xl border p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">{m.position + 1}. {m.title}</h3>
            <form action={deleteModule.bind(null, productId, m.id)}>
              <button className="text-sm text-red-600">Excluir módulo</button>
            </form>
          </div>
          <ul className="mb-3 divide-y">
            {m.lessons.map((l) => (
              <li key={l.id} className="flex items-center justify-between py-2 text-sm">
                <span>
                  {l.title} {l.videoId ? <span className="text-gray-400">· vídeo</span> : null}
                </span>
                <form action={deleteLesson.bind(null, productId, l.id)}>
                  <button className="text-red-600">Excluir</button>
                </form>
              </li>
            ))}
          </ul>
          <form action={addLesson.bind(null, productId, m.id)} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input name="title" placeholder="Título da aula" required className={input} />
            <input name="videoId" placeholder="ID do vídeo (Bunny)" className={input} />
            <button className={btn}>Adicionar aula</button>
            <textarea name="content" placeholder="Texto ou materiais da aula (opcional)" rows={2} className={`${input} sm:col-span-3`} />
          </form>
        </div>
      ))}
      <form action={addModule.bind(null, productId)} className="flex gap-2">
        <input name="title" placeholder="Nome do novo módulo" required className={`${input} flex-1`} />
        <button className={btn}>Adicionar módulo</button>
      </form>
    </div>
  );
}

export function EbookEditor({ productId, files }: { productId: string; files: EbookFile[] }) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Arquivos do e-book</h2>
      <ul className="divide-y rounded-xl border">
        {files.map((f) => (
          <li key={f.id} className="flex items-center justify-between px-4 py-2 text-sm">
            <span>{f.fileName} <span className="text-gray-400">· {(f.sizeBytes / 1024 / 1024).toFixed(1)} MB</span></span>
            <form action={deleteEbook.bind(null, productId, f.id)}>
              <button className="text-red-600">Excluir</button>
            </form>
          </li>
        ))}
        {files.length === 0 && <li className="px-4 py-3 text-sm text-gray-500">Nenhum arquivo enviado.</li>}
      </ul>
      <form action={uploadEbook.bind(null, productId)} className="flex flex-wrap items-center gap-2">
        <input type="file" name="file" accept=".pdf,.epub,.mobi,.zip" required className="text-sm" />
        <button className={btn}>Enviar arquivo</button>
      </form>
    </div>
  );
}
