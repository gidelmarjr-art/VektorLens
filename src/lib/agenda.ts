import "server-only";
import type { Pool, PoolClient } from "pg";

export const FUSO = "America/Sao_Paulo";
const ABRE = 9, FECHA = 18, ALMOCO = [12, 13] as const, PASSO = 30, DIAS_A_FRENTE = 60;

export type Horario = { inicio: string; livre: boolean };

/** Grade do dia calculada no banco (fuso e ocupação), do mesmo jeito para listar e para validar. */
export async function horarios(db: Pool | PoolClient, especialista: number, servico: number, data: string): Promise<Horario[] | null> {
  const s = await db.query("SELECT duracao_min FROM servicos WHERE id=$1", [servico]);
  const e = await db.query("SELECT 1 FROM especialistas WHERE id=$1 AND ativo", [especialista]);
  if (!s.rowCount || !e.rowCount) return null;
  const { rows } = await db.query(
    `WITH grade AS (
       SELECT g AS loc, g AT TIME ZONE $4 AS ini, (g + make_interval(mins => $3)) AS loc_fim
       FROM generate_series($2::date + make_interval(hours => $5), $2::date + make_interval(hours => $6) - make_interval(mins => $3), make_interval(mins => $9)) g
     )
     SELECT to_char(ini AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"') AS inicio,
            ini > now() + interval '30 minutes' AND NOT EXISTS (
              SELECT 1 FROM agendamentos a WHERE a.especialista_id=$1 AND a.status IN ('pendente','confirmado')
                AND a.inicio_em < ini + make_interval(mins => $3) AND a.fim_em > ini) AS livre
     FROM grade
     WHERE extract(isodow FROM $2::date) < 7
       AND $2::date <= (now() AT TIME ZONE $4)::date + $10::int
       AND NOT (loc < $2::date + make_interval(hours => $8) AND loc_fim > $2::date + make_interval(hours => $7))
     ORDER BY ini`,
    [especialista, data, s.rows[0].duracao_min, FUSO, ABRE, FECHA, ALMOCO[0], ALMOCO[1], PASSO, DIAS_A_FRENTE],
  );
  return rows;
}
