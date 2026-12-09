import { NextResponse } from "next/server";
import { listBranches, toPublicBranch } from "@/lib/db";

export async function GET() {
  try {
    const branches = listBranches().map(toPublicBranch);
    return NextResponse.json({ branches });
  } catch (error) {
    console.error("GET /api/branches error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถโหลดข้อมูลสาขาได้" },
      { status: 500 }
    );
  }
}

