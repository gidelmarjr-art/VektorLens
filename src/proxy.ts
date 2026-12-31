import { NextResponse, type NextRequest } from "next/server";

/** CSP com nonce por requisição e bloqueio de escrita vinda de outra origem. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/") && !["GET", "HEAD"].includes(req.method)) {
    const origem = req.headers.get("origin");
    const host = req.headers.get("host");
    let mesma = false;
    try { mesma = !!origem && new URL(origem).host === host; } catch {}
    if (!mesma) return NextResponse.json({ erro: "Origem não permitida." }, { status: 403 });
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      return NextResponse.json({ erro: "Envie JSON." }, { status: 415 });
  }
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'", "worker-src 'self'", "media-src 'self' blob:",
    `connect-src 'self'${dev ? " ws:" : ""} blob: data:`,
    "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
  ].join("; ");
  const h = new Headers(req.headers);
  h.set("x-nonce", nonce);
  h.set("content-security-policy", csp);
  const res = NextResponse.next({ request: { headers: h } });
  res.headers.set("content-security-policy", csp);
  return res;
}

export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|fotos|montagem|modelos/.*\\.glb|favicon).*)" }],
};
