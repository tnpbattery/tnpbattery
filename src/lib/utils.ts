import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { BranchSlug } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function isValidBranchSlug(value: string): value is BranchSlug {
  return value === "surat" || value === "nawamin";
}

export function formatTHB(amount: number): string {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatThaiDateTime(iso: string | null | undefined): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("th-TH", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Bangkok",
  }).format(d);
}

export function serviceTypeLabel(type: string): string {
  switch (type) {
    case "onsite_delivery":
      return "เปลี่ยนแบตนอกสถานที่ (Delivery)";
    case "in_store":
      return "เข้าเปลี่ยนที่หน้าร้าน";
    case "diagnostic_check":
      return "ตรวจเช็คแบตเตอรี่ & ไดชาร์จ";
    default:
      return type;
  }
}

export function appointmentStatusLabel(status: string): string {
  switch (status) {
    case "pending":
      return "รอยืนยัน";
    case "confirmed":
      return "ยืนยันแล้ว";
    case "in_progress":
      return "กำลังดำเนินการ/ส่งช่าง";
    case "completed":
      return "เสร็จสิ้น";
    case "cancelled":
      return "ยกเลิก";
    default:
      return status;
  }
}

