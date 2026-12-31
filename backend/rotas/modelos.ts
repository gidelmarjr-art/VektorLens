import { NextResponse } from "next/server";
import { catalogo } from "../servicos/catalogo";
import { rota } from "../seguranca/seguranca";

export const GET = rota(async () => NextResponse.json(await catalogo(), { headers: { "cache-control": "public, max-age=60" } }));
