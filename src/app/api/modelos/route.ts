import { NextResponse } from "next/server";
import { catalogo } from "@/lib/catalogo-banco";
import { rota } from "@/lib/seguranca";

export const GET = rota(async () => NextResponse.json(await catalogo(), { headers: { "cache-control": "public, max-age=60" } }));
