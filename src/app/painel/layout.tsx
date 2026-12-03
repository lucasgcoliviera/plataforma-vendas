import { SectionTabs, Sidebar } from "@/components/painel/sidebar";

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-4 -my-8 flex min-h-[calc(100vh-57px)] flex-col lg:mx-[calc(50%-50vw)] lg:flex-row">
      <Sidebar />
      <div className="min-w-0 flex-1 px-4 py-8 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <SectionTabs />
          {children}
        </div>
      </div>
    </div>
  );
}
