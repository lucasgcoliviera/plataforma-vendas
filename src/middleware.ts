import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const rules: { prefix: string; roles: string[] }[] = [
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/painel", roles: ["PRODUCER", "ADMIN"] },
  { prefix: "/minha-conta", roles: ["BUYER", "PRODUCER", "ADMIN"] },
];

const REF_MAX_AGE = 60 * 60 * 24 * 30;

export async function middleware(req: NextRequest) {
  // Link de afiliado: /p/<slug>?ref=CODIGO. Guarda o código por 30 dias (último clique vence).
  if (req.nextUrl.pathname.startsWith("/p/")) {
    const ref = req.nextUrl.searchParams.get("ref");
    const res = NextResponse.next();
    if (ref && /^[a-f0-9]{6,20}$/.test(ref)) {
      const slug = req.nextUrl.pathname.slice(3);
      res.cookies.set(`ref_${slug}`, ref, { maxAge: REF_MAX_AGE, httpOnly: true, sameSite: "lax", path: "/" });
    }
    for (const k of ["utm_source", "utm_campaign"]) {
      const v = req.nextUrl.searchParams.get(k);
      if (v) res.cookies.set(k, v.slice(0, 60), { maxAge: REF_MAX_AGE, httpOnly: true, sameSite: "lax", path: "/" });
    }
    return res;
  }

  const rule = rules.find((r) => req.nextUrl.pathname.startsWith(r.prefix));
  if (!rule) return NextResponse.next();

  const token = req.cookies.get("session")?.value;
  let role: string | undefined;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET));
      role = payload.role as string;
    } catch {}
  }
  if (!role) return NextResponse.redirect(new URL(`/entrar?next=${req.nextUrl.pathname}`, req.url));
  if (!rule.roles.includes(role)) return NextResponse.redirect(new URL("/", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/painel/:path*", "/minha-conta/:path*", "/p/:path*"] };
