// Owner-only endpoint that runs SQL against the LiteBans MySQL database.
// Uses secrets: LITEBANS_MYSQL_HOST, LITEBANS_MYSQL_PORT, LITEBANS_MYSQL_USER,
// LITEBANS_MYSQL_PASSWORD, LITEBANS_MYSQL_DATABASE.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import mysql from "npm:mysql2@3.11.3/promise";
import { resolveMysqlDestination } from '../_shared/mysql-destination.ts';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "method not allowed" });

  // --- Auth: require owner role ---
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { error: "missing bearer token" });

  const supaUrl = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const userClient = createClient(supaUrl, anon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) return json(401, { error: "invalid session" });

  const admin = createClient(supaUrl, service);
  const { data: roles } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", userData.user.id);
  const isOwner = (roles ?? []).some((r: any) => r.role === "owner");
  if (!isOwner) return json(403, { error: "owner only" });

  // --- Parse body ---
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "invalid json" });
  }
  // --- Test connection action (locked to the write-allowed account) ---
  if (body?.action === "test_connection") {
    const WRITE_ALLOWED_USER_ID = "a9ff5e2f-cad4-4805-9acd-095065d18179";
    if (userData.user.id !== WRITE_ALLOWED_USER_ID) return json(403, { error: "not allowed" });
    const c = body?.config ?? {};
    const { data: saved } = await admin
      .from("litebans_mysql_config")
      .select("host, port, username, password, database_name")
      .eq("id", true)
      .maybeSingle();
    const tHost = String(c.host ?? "").trim() || saved?.host || Deno.env.get("LITEBANS_MYSQL_HOST");
    const tPort = Number(c.port ?? saved?.port ?? Deno.env.get("LITEBANS_MYSQL_PORT") ?? "3306");
    const tUser = String(c.username ?? "").trim() || saved?.username || Deno.env.get("LITEBANS_MYSQL_USER");
    const tPass = String(c.password ?? "") || saved?.password || Deno.env.get("LITEBANS_MYSQL_PASSWORD");
    const tDb = String(c.database_name ?? "").trim() || saved?.database_name || Deno.env.get("LITEBANS_MYSQL_DATABASE");
    const savedHost = saved?.host || Deno.env.get("LITEBANS_MYSQL_HOST");
    const savedPort = Number(saved?.port ?? Deno.env.get("LITEBANS_MYSQL_PORT") ?? "3306");
    // Tests only reach the saved database server; save a new host/port first.
    if (!savedHost || tHost !== savedHost || tPort !== savedPort) {
      return json(400, { error: "Save the new host and port first, then test the connection." });
    }
    if (!tHost || !tUser || !tPass || !tDb) {
      return json(200, { ok: false, error: "Missing host, username, password or database." });
    }
    let tConn: mysql.Connection | null = null;
    const tStarted = Date.now();
    try {
      const destination = await resolveMysqlDestination(tHost, tPort);
      tConn = await mysql.createConnection({
        host: destination, port: tPort, user: tUser, password: tPass, database: tDb,
        connectTimeout: 8000, multipleStatements: false,
      });
      await tConn.query("SELECT 1");
      return json(200, { ok: true, durationMs: Date.now() - tStarted, server: `${tHost}:${tPort}`, database: tDb });
    } catch (e: any) {
      const code = e?.code ?? null;
      const unreachable = code === "ECONNREFUSED" || code === "ETIMEDOUT" || code === "ENOTFOUND" || code === "EHOSTUNREACH";
      return json(200, {
        ok: false,
        error: unreachable
          ? `Cannot reach ${tHost}:${tPort} — check the database is online and allows external connections.`
          : String(e?.message ?? e),
        code,
      });
    } finally {
      try { await tConn?.end(); } catch { /* ignore */ }
    }
  }

  const sql: string = String(body?.sql ?? "").trim();
  const params: unknown[] = Array.isArray(body?.params) ? body.params : [];
  if (!sql) return json(400, { error: "sql required" });
  if (sql.length > 20000) return json(400, { error: "sql too long" });
  const stripped = sql.replace(/;\s*$/, "");
  if (stripped.includes(";")) return json(400, { error: "only a single statement is allowed" });
  const writeMode = body?.write === true;
  const confirmed = body?.confirm === true;
  const isRead = /^(select|show|describe|desc|explain)\s/i.test(stripped);

  if (!isRead) {
    // Write mode is locked to a single account (WillNorbury).
    const WRITE_ALLOWED_USER = "a9ff5e2f-cad4-4805-9acd-095065d18179";
    if (userData.user.id !== WRITE_ALLOWED_USER) {
      return json(403, { error: "write mode is restricted to the site owner account" });
    }
    if (!writeMode) {
      return json(400, { error: "only read-only queries (SELECT/SHOW/DESCRIBE/EXPLAIN) are allowed" });
    }
    if (!confirmed) {
      return json(400, { error: "write queries require explicit confirmation" });
    }
    // Write mode: only allow row-level changes on litebans_% tables.
    if (!/^(insert|update|delete|replace)\s/i.test(stripped)) {
      return json(400, { error: "write mode only allows INSERT, UPDATE, DELETE or REPLACE" });
    }
    if (!/\blitebans_\w+/i.test(stripped)) {
      return json(400, { error: "write queries must target a litebans_ table" });
    }
    // UPDATE/DELETE must be scoped with a WHERE clause — no full-table changes.
    if (/^(update|delete)\s/i.test(stripped) && !/\bwhere\b/i.test(stripped)) {
      return json(400, { error: "UPDATE and DELETE require a WHERE clause" });
    }
  }
  if (/\b(into\s+(out|dump)file|load_file|sleep|benchmark|for\s+update|lock\s+in\s+share)\b/i.test(stripped)) {
    return json(400, { error: "query contains a disallowed clause" });
  }

  // --- Load MySQL connection: DB-stored config first, env secrets as fallback ---
  const { data: cfg } = await admin
    .from("litebans_mysql_config")
    .select("host, port, username, password, database_name")
    .eq("id", true)
    .maybeSingle();
  const host = cfg?.host || Deno.env.get("LITEBANS_MYSQL_HOST");
  const port = Number(cfg?.port ?? Deno.env.get("LITEBANS_MYSQL_PORT") ?? "3306");
  const user = cfg?.username || Deno.env.get("LITEBANS_MYSQL_USER");
  const password = cfg?.password || Deno.env.get("LITEBANS_MYSQL_PASSWORD");
  const database = cfg?.database_name || Deno.env.get("LITEBANS_MYSQL_DATABASE");
  if (!host || !user || !password || !database) {
    return json(500, { error: "MySQL connection not configured" });
  }

  let conn: mysql.Connection | null = null;
  const started = Date.now();
  try {
    const destination = await resolveMysqlDestination(host, port);
    conn = await mysql.createConnection({
      host: destination,
      port,
      user,
      password,
      database,
      connectTimeout: 8000,
      multipleStatements: false,
      dateStrings: true,
    });
    if (isRead) {
      await conn.query("SET SESSION TRANSACTION READ ONLY");
      await conn.query("START TRANSACTION READ ONLY");
    }
    const [result, fields] = await conn.query(stripped, params);
    if (isRead) {
      await conn.query("ROLLBACK");
    }
    const durationMs = Date.now() - started;

    // SELECT → array of row objects; write → OkPacket
    if (Array.isArray(result)) {
      const rows = result as any[];
      // If multiStatement returned nested arrays, flatten first result set.
      const first =
        rows.length && Array.isArray(rows[0]) && !(rows[0] as any).length === undefined
          ? rows[0]
          : rows;
      return json(200, {
        ok: true,
        kind: "rows",
        rows: first,
        rowCount: Array.isArray(first) ? first.length : 0,
        fields: (fields as any[])?.map((f) => ({ name: f.name, type: f.type })) ?? [],
        durationMs,
      });
    }
    const ok = result as any;
    return json(200, {
      ok: true,
      kind: "write",
      affectedRows: ok.affectedRows ?? 0,
      changedRows: ok.changedRows ?? 0,
      insertId: ok.insertId ?? 0,
      info: ok.info ?? null,
      durationMs,
    });
  } catch (e: any) {
    const code = e?.code ?? null;
    const unreachable =
      code === "ECONNREFUSED" || code === "ETIMEDOUT" || code === "ENOTFOUND" || code === "EHOSTUNREACH";
    // Return 200 so the client can render a friendly state instead of a thrown 400.
    return json(200, {
      ok: false,
      unavailable: unreachable,
      error: unreachable
        ? `Cannot reach the LiteBans MySQL server (${host}:${port}). Check that the database is online and allows external connections.`
        : String(e?.message ?? e),
      code,
      sqlState: e?.sqlState ?? null,
    });
  } finally {
    try {
      await conn?.end();
    } catch {
      /* ignore */
    }
  }
});
