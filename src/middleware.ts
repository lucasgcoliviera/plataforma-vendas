import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const rules: { prefix: string; roles: string[] }[] = [
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/painel", roles: ["PRODUCER", "ADMIN"] },
  { prefix: "/minha-conta", roles: ["BUYER", "PRODUCER", "ADMIN"] },
];

export async function middleware(req: NextRequest) {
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

export const config = { matcher: ["/admin/:path*", "/painel/:path*", "/minha-conta/:path*"] };
