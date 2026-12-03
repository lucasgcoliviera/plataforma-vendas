"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { icons } from "./icons";
import { painelNav, type NavItem } from "./nav";

function isActive(item: NavItem, path: string) {
  if (item.href === "/painel") return path === "/painel";
  return path === item.href || path.startsWith(item.href + "/") || !!item.children?.some((c) => path.startsWith(c.href));
}

export function Sidebar() {
  const path = usePathname();
  return (
    <nav className="sticky top-0 z-20 flex gap-1 overflow-x-auto border-b border-gray-200 bg-[#0b0b0e] px-2 py-2 lg:h-[calc(100vh-57px)] lg:w-28 lg:flex-col lg:overflow-visible lg:border-r lg:border-b-0 lg:py-3">
      {painelNav.map((item) => {
        const active = isActive(item, path);
        return (
          <div key={item.key} className="group relative shrink-0">
            <Link
              href={item.href}
              className={`relative flex min-w-20 flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-center text-[11px] font-medium transition ${
                active ? "bg-blue-600/15 text-blue-400" : "text-gray-500 hover:bg-gray-100 hover:text-gray-800"
              }`}
            >
              <span className={active ? "text-blue-400" : "text-gray-600"}>{icons[item.icon as keyof typeof icons]}</span>
              <span className="leading-tight">{item.label}</span>
              {item.children && <span className="absolute top-3 right-2 hidden opacity-70 lg:block">{icons.chevron}</span>}
            </Link>
            {item.children && (
              <div className="invisible absolute top-0 left-full z-30 ml-2 hidden w-52 rounded-xl border border-gray-200 bg-card p-1.5 opacity-0 shadow-2xl shadow-black transition group-hover:visible group-hover:opacity-100 lg:block">
                <p className="px-3 py-1.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">{item.label}</p>
                {item.children.map((c) => (
                  <Link
                    key={c.href}
                    href={c.href}
                    className={`block rounded-lg px-3 py-2 text-sm ${path === c.href ? "bg-blue-600/15 text-blue-400" : "text-gray-700 hover:bg-gray-100"}`}
                  >
                    {c.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

// Abas da seção atual (submenus), mostradas no topo da página
export function SectionTabs() {
  const path = usePathname();
  const item = painelNav.find((i) => i.children && isActive(i, path));
  if (!item?.children) return null;
  return (
    <div className="mb-6 flex gap-1 overflow-x-auto border-b border-gray-200">
      {item.children.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          className={`shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium ${
            path === c.href ? "border-blue-500 text-blue-400" : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          {c.label}
        </Link>
      ))}
    </div>
  );
}
