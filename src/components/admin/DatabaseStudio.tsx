"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Database,
  Download,
  Edit3,
  Play,
  Plus,
  RefreshCw,
  Save,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/form-controls";

interface ColumnInfo {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
}

interface DbResponse {
  table: string;
  primaryKey: string;
  columns: ColumnInfo[];
  rows: Record<string, unknown>[];
  tables: string[];
  counts: Record<string, number>;
}

interface DatabaseStudioProps {
  isSuperAdmin: boolean;
  branchSlug: string;
}

export function DatabaseStudio({
  isSuperAdmin,
  branchSlug,
}: DatabaseStudioProps) {
  const [activeTable, setActiveTable] = useState("batteries");
  const [data, setData] = useState<DbResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [editingRow, setEditingRow] = useState<Record<string, unknown> | null>(
    null
  );
  const [creatingRow, setCreatingRow] = useState<Record<string, string> | null>(
    null
  );

  const [sqlText, setSqlText] = useState(
    `SELECT id, booking_code, branch_slug, customer_name, status, created_at FROM appointments ORDER BY id DESC LIMIT 20;`
  );
  const [sqlResult, setSqlResult] = useState<string | null>(null);
  const [runningSql, setRunningSql] = useState(false);

  const loadTable = useCallback(async (tableName: string) => {
    setLoading(true);
    setErrorMsg(null);
    setEditingRow(null);
    setCreatingRow(null);
    try {
      const res = await fetch(`/api/admin/db?table=${encodeURIComponent(tableName)}`);
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "ไม่สามารถโหลดข้อมูลตารางได้");
        return;
      }
      setData(json);
    } catch {
      setErrorMsg("เชื่อมต่อ Database Studio API ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTable(activeTable);
  }, [activeTable, loadTable]);

  const handleSaveEdit = async () => {
    if (!editingRow || !data) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const pkVal = editingRow[data.primaryKey];
    try {
      const res = await fetch("/api/admin/db", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: data.table,
          pkValue: pkVal,
          updates: editingRow,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "บันทึกข้อมูลไม่สำเร็จ");
        return;
      }
      setStatusMsg(`อัปเดตแถว ${data.primaryKey}=${String(pkVal)} สำเร็จ`);
      setEditingRow(null);
      await loadTable(activeTable);
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการบันทึกข้อมูล");
    }
  };

  const handleInsertRow = async () => {
    if (!creatingRow || !data) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "insert",
          table: data.table,
          record: creatingRow,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "เพิ่มแถวใหม่ไม่สำเร็จ");
        return;
      }
      setStatusMsg(`เพิ่มข้อมูลใหม่ในตาราง ${data.table} เรียบร้อยแล้ว`);
      setCreatingRow(null);
      await loadTable(activeTable);
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเพิ่มแถวข้อมูล");
    }
  };

  const handleDeleteRow = async (pkVal: unknown) => {
    if (!data) return;
    if (!window.confirm(`ยืนยันลบแถว ${data.primaryKey}=${String(pkVal)} จากตาราง ${data.table}?`)) {
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/db", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: data.table,
          pkValue: pkVal,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "ลบข้อมูลไม่สำเร็จ");
        return;
      }
      setStatusMsg(`ลบแถว ${data.primaryKey}=${String(pkVal)} แล้ว`);
      await loadTable(activeTable);
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการลบข้อมูล");
    }
  };

  const handleRunSql = async () => {
    setRunningSql(true);
    setSqlResult(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "sql", sql: sqlText }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "รัน SQL ไม่สำเร็จ");
        return;
      }
      setSqlResult(JSON.stringify(json, null, 2));
      if (json.type === "mutation") {
        await loadTable(activeTable);
      }
    } catch {
      setErrorMsg("เชื่อมต่อ SQL Console ไม่สำเร็จ");
    } finally {
      setRunningSql(false);
    }
  };

  const handleExportJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data.rows, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tanapat-${data.table}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const startCreateRow = () => {
    if (!data) return;
    const blank: Record<string, string> = {};
    for (const col of data.columns) {
      if (col.pk === 1 && col.name === "id") continue;
      if (col.name === "branch_slug") {
        blank[col.name] = branchSlug;
      } else {
        blank[col.name] = col.dflt_value?.replace(/^'|'$/g, "") || "";
      }
    }
    setCreatingRow(blank);
    setEditingRow(null);
  };

  const visibleTables = data?.tables?.filter((t) =>
    isSuperAdmin ? true : t !== "admin_users" && t !== "site_settings"
  ) ?? ["branches", "batteries", "appointments", "login_logs", "notification_logs"];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Table Picker Sidebar */}
        <Card className="lg:col-span-3 h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-400" />
              SQLite Tables
            </CardTitle>
            <CardDescription className="text-xs">
              Embedded DB ภายในเว็บ (แก้ไขเฉพาะ Admin)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {visibleTables.map((tbl) => (
              <button
                key={tbl}
                type="button"
                onClick={() => setActiveTable(tbl)}
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-mono transition-colors cursor-pointer ${
                  activeTable === tbl
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    : "text-slate-300 hover:bg-slate-800/80 border border-transparent"
                }`}
              >
                <span>{tbl}</span>
                <Badge variant="secondary" className="text-[10px]">
                  {data?.counts?.[tbl] ?? "-"}
                </Badge>
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Table Explorer & Editor */}
        <Card className="lg:col-span-9 overflow-hidden">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg font-mono text-white">
                table: {activeTable}
              </CardTitle>
              <CardDescription className="text-xs">
                คลิกปุ่มแก้ไขที่แต่ละแถวเพื่อปรับแต่งข้อมูลในฐานข้อมูลโดยตรง
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => loadTable(activeTable)}
                disabled={loading}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                รีเฟรช
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleExportJson}
                disabled={!data}
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </Button>
              {activeTable !== "branches" && (
                <Button type="button" size="sm" onClick={startCreateRow}>
                  <Plus className="w-3.5 h-3.5" />
                  เพิ่มแถวใหม่
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {errorMsg && (
              <div className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-300">
                {errorMsg}
              </div>
            )}
            {statusMsg && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-300">
                {statusMsg}
              </div>
            )}

            {/* Inline Edit Drawer */}
            {editingRow && data && (
              <div className="rounded-xl border border-amber-500/40 bg-slate-950/90 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-amber-300">
                    แก้ไขแถว {data.primaryKey} = {String(editingRow[data.primaryKey])}
                  </span>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setEditingRow(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {data.columns.map((col) => {
                    const isPk = col.name === data.primaryKey;
                    const val = editingRow[col.name];
                    return (
                      <div key={col.name} className="space-y-1">
                        <Label className="font-mono text-[11px]">
                          {col.name} ({col.type})
                        </Label>
                        <Input
                          disabled={isPk}
                          value={val === null || val === undefined ? "" : String(val)}
                          onChange={(e) =>
                            setEditingRow((prev) =>
                              prev ? { ...prev, [col.name]: e.target.value } : null
                            )
                          }
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingRow(null)}
                  >
                    ยกเลิก
                  </Button>
                  <Button type="button" size="sm" onClick={handleSaveEdit}>
                    <Save className="w-3.5 h-3.5" />
                    บันทึกการแก้ไขลง DB
                  </Button>
                </div>
              </div>
            )}

            {/* Inline Insert Drawer */}
            {creatingRow && data && (
              <div className="rounded-xl border border-sky-500/40 bg-slate-950/90 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-sky-300">
                    เพิ่มแถวใหม่ในตาราง {data.table}
                  </span>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setCreatingRow(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.keys(creatingRow).map((colName) => (
                    <div key={colName} className="space-y-1">
                      <Label className="font-mono text-[11px]">{colName}</Label>
                      <Input
                        value={creatingRow[colName]}
                        onChange={(e) =>
                          setCreatingRow((prev) =>
                            prev ? { ...prev, [colName]: e.target.value } : null
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setCreatingRow(null)}
                  >
                    ยกเลิก
                  </Button>
                  <Button type="button" size="sm" variant="sky" onClick={handleInsertRow}>
                    <Plus className="w-3.5 h-3.5" />
                    เพิ่มข้อมูลลง DB
                  </Button>
                </div>
              </div>
            )}

            {/* Data Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-3 py-2.5 sticky left-0 bg-slate-950">จัดการ</th>
                    {data?.columns.map((col) => (
                      <th key={col.name} className="px-3 py-2.5 font-mono whitespace-nowrap">
                        {col.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-slate-900/40">
                  {!data || data.rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={(data?.columns.length ?? 0) + 1}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        {loading ? "กำลังโหลดข้อมูล..." : "ไม่มีแถวข้อมูลในตารางนี้"}
                      </td>
                    </tr>
                  ) : (
                    data.rows.map((row, rIdx) => {
                      const pkVal = row[data.primaryKey];
                      return (
                        <tr key={String(pkVal ?? rIdx)} className="hover:bg-slate-800/40">
                          <td className="px-2 py-2 whitespace-nowrap sticky left-0 bg-slate-950/90 border-r border-slate-800/60">
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                onClick={() => setEditingRow({ ...row })}
                                title="แก้ไขแถวนี้"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                              </Button>
                              {activeTable !== "branches" && (
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  onClick={() => handleDeleteRow(pkVal)}
                                  title="ลบแถวนี้"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                </Button>
                              )}
                            </div>
                          </td>
                          {data.columns.map((col) => {
                            const cell = row[col.name];
                            const text =
                              cell === null || cell === undefined ? "NULL" : String(cell);
                            return (
                              <td
                                key={col.name}
                                className="px-3 py-2 max-w-[240px] truncate text-slate-200 font-mono"
                                title={text}
                              >
                                {text}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Super Admin SQL Console */}
      {isSuperAdmin && (
        <Card className="border-slate-800">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Terminal className="w-4 h-4 text-sky-400" />
              SQLite Query Console (Super Admin Only)
            </CardTitle>
            <CardDescription className="text-xs">
              รันคำสั่ง SQL (SELECT, PRAGMA, UPDATE, INSERT) โดยตรงกับฐานข้อมูลในเว็บ (ระบบบล็อก DROP TABLE อัตโนมัติ)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              className="font-mono text-xs min-h-[96px]"
              value={sqlText}
              onChange={(e) => setSqlText(e.target.value)}
            />
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="sky"
                onClick={handleRunSql}
                disabled={runningSql}
              >
                <Play className="w-3.5 h-3.5" />
                {runningSql ? "กำลังประมวลผล..." : "Execute SQL"}
              </Button>
            </div>
            {sqlResult && (
              <pre className="max-h-72 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs font-mono text-emerald-300">
                {sqlResult}
              </pre>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

