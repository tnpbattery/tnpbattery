import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, hashPassword } from "@/lib/auth";
import {
  ALLOWED_DB_TABLES,
  getDb,
  isAllowedDbTable,
  type AllowedDbTable,
} from "@/lib/db";

interface ColumnInfo {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
}

function getTableColumns(table: AllowedDbTable): ColumnInfo[] {
  const db = getDb();
  return db
    .prepare(`PRAGMA table_info(${table})`)
    .all() as unknown as ColumnInfo[];
}

function getPrimaryKeyColumn(columns: ColumnInfo[]): string {
  return columns.find((c) => c.pk === 1)?.name || "id";
}

function sanitizeRowForOutput(
  table: AllowedDbTable,
  row: Record<string, unknown>
): Record<string, unknown> {
  const plain = { ...row };
  if (table === "admin_users") {
    return { ...plain, password_hash: "[HASHED — ใส่รหัสใหม่เพื่อเปลี่ยน]" };
  }
  return plain;
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบผู้ดูแล" }, { status: 401 });
  }

  const tableParam = req.nextUrl.searchParams.get("table") || "batteries";
  if (!isAllowedDbTable(tableParam)) {
    return NextResponse.json(
      { error: "ชื่อตารางไม่ได้รับอนุญาต", allowedTables: ALLOWED_DB_TABLES },
      { status: 400 }
    );
  }

  if (
    (tableParam === "admin_users" || tableParam === "site_settings") &&
    session.role !== "super_admin"
  ) {
    return NextResponse.json(
      { error: "เฉพาะ Super Admin เท่านั้นที่เข้าถึงตารางนี้ได้" },
      { status: 403 }
    );
  }

  const db = getDb();
  const columns = getTableColumns(tableParam);
  const pk = getPrimaryKeyColumn(columns);

  let rows: Record<string, unknown>[];
  const hasBranchSlug = columns.some((c) => c.name === "branch_slug");
  const hasSlug = tableParam === "branches";

  if (session.allowedBranch !== "all" && hasBranchSlug) {
    rows = db
      .prepare(
        `SELECT * FROM ${tableParam} WHERE branch_slug = ? ORDER BY ${pk} DESC LIMIT 200`
      )
      .all(session.allowedBranch) as unknown as Record<string, unknown>[];
  } else if (session.allowedBranch !== "all" && hasSlug) {
    rows = db
      .prepare(`SELECT * FROM branches WHERE slug = ?`)
      .all(session.allowedBranch) as unknown as Record<string, unknown>[];
  } else {
    rows = db
      .prepare(`SELECT * FROM ${tableParam} ORDER BY ${pk} DESC LIMIT 200`)
      .all() as unknown as Record<string, unknown>[];
  }

  const counts: Record<string, number> = {};
  for (const tbl of ALLOWED_DB_TABLES) {
    const res = db
      .prepare(`SELECT COUNT(*) as c FROM ${tbl}`)
      .get() as { c: number };
    counts[tbl] = res.c;
  }

  return NextResponse.json({
    table: tableParam,
    primaryKey: pk,
    columns,
    rows: rows.map((r) => sanitizeRowForOutput(tableParam, r)),
    tables: ALLOWED_DB_TABLES,
    counts,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบผู้ดูแล" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      table?: string;
      pkValue?: string | number;
      updates?: Record<string, unknown>;
    };

    if (!body.table || !isAllowedDbTable(body.table)) {
      return NextResponse.json({ error: "ตารางไม่ถูกต้อง" }, { status: 400 });
    }
    if (
      (body.table === "admin_users" || body.table === "site_settings") &&
      session.role !== "super_admin"
    ) {
      return NextResponse.json(
        { error: "ต้องเป็น Super Admin เพื่อแก้ไขตารางนี้" },
        { status: 403 }
      );
    }
    if (body.pkValue === undefined || body.pkValue === null || !body.updates) {
      return NextResponse.json({ error: "ข้อมูลไม่ครบถ้วน" }, { status: 400 });
    }

    const columns = getTableColumns(body.table);
    const validColNames = new Set(columns.map((c) => c.name));
    const pk = getPrimaryKeyColumn(columns);

    const setClauses: string[] = [];
    const values: (string | number | null)[] = [];

    for (const [col, rawVal] of Object.entries(body.updates)) {
      if (!validColNames.has(col) || col === pk) continue;
      if (body.table === "admin_users" && col === "password_hash") {
        const strVal = String(rawVal ?? "").trim();
        if (!strVal || strVal.startsWith("[HASHED")) continue;
        setClauses.push("password_hash = ?");
        values.push(hashPassword(strVal));
        continue;
      }
      setClauses.push(`${col} = ?`);
      if (rawVal === null || rawVal === undefined) {
        values.push(null);
      } else if (typeof rawVal === "number") {
        values.push(rawVal);
      } else {
        values.push(String(rawVal));
      }
    }

    if (validColNames.has("updated_at") && !("updated_at" in body.updates)) {
      setClauses.push("updated_at = ?");
      values.push(new Date().toISOString());
    }

    if (setClauses.length === 0) {
      return NextResponse.json({ error: "ไม่มีคอลัมน์ที่เปลี่ยนแปลง" }, { status: 400 });
    }

    const db = getDb();
    values.push(typeof body.pkValue === "number" ? body.pkValue : String(body.pkValue));
    db.prepare(
      `UPDATE ${body.table} SET ${setClauses.join(", ")} WHERE ${pk} = ?`
    ).run(...values);

    const updated = db
      .prepare(`SELECT * FROM ${body.table} WHERE ${pk} = ?`)
      .get(
        typeof body.pkValue === "number" ? body.pkValue : String(body.pkValue)
      ) as unknown as Record<string, unknown>;

    return NextResponse.json({
      ok: true,
      row: updated ? sanitizeRowForOutput(body.table, updated) : null,
    });
  } catch (error) {
    console.error("PATCH /api/admin/db error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "แก้ไขข้อมูลไม่สำเร็จ" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบผู้ดูแล" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      mode?: "sql" | "insert";
      sql?: string;
      table?: string;
      record?: Record<string, unknown>;
    };

    const db = getDb();

    if (body.mode === "sql") {
      if (session.role !== "super_admin") {
        return NextResponse.json(
          { error: "เฉพาะ Super Admin เท่านั้นที่รัน SQL Console ได้" },
          { status: 403 }
        );
      }
      const query = (body.sql || "").trim();
      if (!query) {
        return NextResponse.json({ error: "กรุณาระบุคำสั่ง SQL" }, { status: 400 });
      }
      const upper = query.toUpperCase();
      if (
        upper.includes("DROP TABLE") ||
        upper.includes("ATTACH DATABASE") ||
        upper.includes("DETACH DATABASE")
      ) {
        return NextResponse.json(
          { error: "ไม่อนุญาตคำสั่ง DROP TABLE หรือ ATTACH/DETACH DATABASE เพื่อความปลอดภัย" },
          { status: 400 }
        );
      }

      if (upper.startsWith("SELECT") || upper.startsWith("PRAGMA")) {
        const rows = db.prepare(query).all() as unknown as Record<string, unknown>[];
        const masked = rows.map((r) => {
          if ("password_hash" in r) {
            return { ...r, password_hash: "[HASHED]" };
          }
          return r;
        });
        return NextResponse.json({
          type: "query",
          rowCount: masked.length,
          rows: masked.slice(0, 200),
        });
      }

      const result = db.prepare(query).run();
      return NextResponse.json({
        type: "mutation",
        changes: Number(result.changes),
        lastInsertRowid: Number(result.lastInsertRowid),
      });
    }

    if (!body.table || !isAllowedDbTable(body.table) || !body.record) {
      return NextResponse.json({ error: "คำขอไม่ถูกต้อง" }, { status: 400 });
    }
    if (
      (body.table === "admin_users" || body.table === "site_settings") &&
      session.role !== "super_admin"
    ) {
      return NextResponse.json(
        { error: "เฉพาะ Super Admin เท่านั้น" },
        { status: 403 }
      );
    }

    const columns = getTableColumns(body.table);
    const validCols = new Set(columns.map((c) => c.name));
    const pk = getPrimaryKeyColumn(columns);

    const cols: string[] = [];
    const vals: (string | number | null)[] = [];

    for (const [k, v] of Object.entries(body.record)) {
      if (!validCols.has(k)) continue;
      if (k === pk && pk === "id" && (v === "" || v === null || v === undefined)) {
        continue;
      }
      cols.push(k);
      if (body.table === "admin_users" && k === "password_hash") {
        vals.push(hashPassword(String(v ?? "changeme123")));
      } else if (v === null || v === undefined) {
        vals.push(null);
      } else if (typeof v === "number") {
        vals.push(v);
      } else {
        vals.push(String(v));
      }
    }

    if (validCols.has("updated_at") && !cols.includes("updated_at")) {
      cols.push("updated_at");
      vals.push(new Date().toISOString());
    }
    if (validCols.has("created_at") && !cols.includes("created_at")) {
      cols.push("created_at");
      vals.push(new Date().toISOString());
    }

    const placeholders = cols.map(() => "?").join(", ");
    const res = db
      .prepare(`INSERT INTO ${body.table} (${cols.join(", ")}) VALUES (${placeholders})`)
      .run(...vals);

    return NextResponse.json(
      { ok: true, lastInsertRowid: Number(res.lastInsertRowid) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/db error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "ดำเนินการไม่สำเร็จ" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบผู้ดูแล" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      table?: string;
      pkValue?: string | number;
    };

    if (!body.table || !isAllowedDbTable(body.table) || body.pkValue === undefined) {
      return NextResponse.json({ error: "คำขอลบไม่ถูกต้อง" }, { status: 400 });
    }
    if (body.table === "branches") {
      return NextResponse.json(
        { error: "ไม่อนุญาตให้ลบสาขาหลักออกจากตาราง branches" },
        { status: 400 }
      );
    }
    if (body.table === "admin_users") {
      if (session.role !== "super_admin") {
        return NextResponse.json({ error: "เฉพาะ Super Admin เท่านั้น" }, { status: 403 });
      }
      if (Number(body.pkValue) === session.uid) {
        return NextResponse.json(
          { error: "ไม่สามารถลบบัญชีที่กำลังล็อกอินอยู่ได้" },
          { status: 400 }
        );
      }
    }

    const columns = getTableColumns(body.table);
    const pk = getPrimaryKeyColumn(columns);
    const db = getDb();
    db.prepare(`DELETE FROM ${body.table} WHERE ${pk} = ?`).run(
      typeof body.pkValue === "number" ? body.pkValue : String(body.pkValue)
    );

    return NextResponse.json({ ok: true, deleted: body.pkValue });
  } catch (error) {
    console.error("DELETE /api/admin/db error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "ลบข้อมูลไม่สำเร็จ" },
      { status: 500 }
    );
  }
}

