import { NextResponse } from "next/server";
import { fecharSessao, rota } from "@/lib/seguranca";
export const POST = rota(async () => { await fecharSessao(); return NextResponse.json({ ok: true }); });
