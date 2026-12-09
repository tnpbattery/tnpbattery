import { getDb } from "./db";
import type { Appointment, Branch } from "./types";
import { serviceTypeLabel } from "./utils";

interface DispatchResult {
  channel: "line_oa" | "telegram";
  status: "sent" | "skipped_unconfigured" | "failed";
  httpStatus: number | null;
  detail: string;
}

function logNotification(params: {
  branchSlug: string;
  appointmentId: number | null;
  channel: "line_oa" | "telegram";
  status: "sent" | "skipped_unconfigured" | "failed";
  httpStatus: number | null;
  messagePreview: string;
  responseDetail: string;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO notification_logs (
      branch_slug, appointment_id, channel, status, http_status,
      message_preview, response_detail, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    params.branchSlug,
    params.appointmentId,
    params.channel,
    params.status,
    params.httpStatus,
    params.messagePreview.slice(0, 600),
    params.responseDetail.slice(0, 1000),
    new Date().toISOString()
  );
}

function buildAppointmentPlainMessage(branch: Branch, appt: Appointment): string {
  const lines = [
    `🔋 แจ้งเตือนการจองคิวใหม่ — ${branch.name_th}`,
    `รหัสจอง: ${appt.booking_code}`,
    `ประเภทบริการ: ${serviceTypeLabel(appt.service_type)}`,
    `วัน-เวลานัดหมาย: ${appt.appointment_date} เวลา ${appt.appointment_time}`,
    `ลูกค้า: ${appt.customer_name} (โทร: ${appt.customer_phone})`,
    appt.customer_line_id ? `LINE ID ลูกค้า: ${appt.customer_line_id}` : "",
    `รถยนต์: ${appt.car_brand} ${appt.car_model} ${appt.car_year}`.trim(),
    appt.license_plate ? `ทะเบียนรถ: ${appt.license_plate}` : "",
    `แบตเตอรี่ที่เลือก: ${appt.battery_label}`,
    appt.location_address ? `สถานที่/จุดนัดหมาย: ${appt.location_address}` : "",
    appt.location_map_url ? `แผนที่: ${appt.location_map_url}` : "",
    appt.notes ? `หมายเหตุ: ${appt.notes}` : "",
    `สาขาที่รับงาน: ${branch.short_name} (${branch.slug})`,
  ].filter(Boolean);
  return lines.join("\n");
}

function buildLineFlexMessage(branch: Branch, appt: Appointment) {
  return {
    type: "flex",
    altText: `จองคิวใหม่ ${appt.booking_code} - ${branch.short_name}`,
    contents: {
      type: "bubble",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: branch.slug === "surat" ? "#B45309" : "#0369A1",
        paddingAll: "16px",
        contents: [
          {
            type: "text",
            text: branch.name_th,
            color: "#FFFFFF",
            weight: "bold",
            size: "md",
            wrap: true,
          },
          {
            type: "text",
            text: `รหัสจอง: ${appt.booking_code}`,
            color: "#FDE68A",
            size: "xs",
            margin: "xs",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        paddingAll: "16px",
        contents: [
          {
            type: "text",
            text: serviceTypeLabel(appt.service_type),
            weight: "bold",
            size: "sm",
            color: "#111827",
            wrap: true,
          },
          {
            type: "separator",
            margin: "sm",
          },
          {
            type: "text",
            text: `ลูกค้า: ${appt.customer_name}`,
            size: "sm",
            wrap: true,
          },
          {
            type: "text",
            text: `โทร: ${appt.customer_phone}`,
            size: "sm",
            wrap: true,
          },
          {
            type: "text",
            text: `รถ: ${appt.car_brand} ${appt.car_model} ${appt.car_year}`.trim(),
            size: "sm",
            wrap: true,
          },
          {
            type: "text",
            text: `แบต: ${appt.battery_label}`,
            size: "sm",
            wrap: true,
          },
          {
            type: "text",
            text: `นัดหมาย: ${appt.appointment_date} (${appt.appointment_time})`,
            size: "sm",
            weight: "bold",
            color: "#D97706",
            wrap: true,
          },
          ...(appt.location_address
            ? [
                {
                  type: "text",
                  text: `พิกัด/ที่อยู่: ${appt.location_address}`,
                  size: "xs",
                  color: "#4B5563",
                  wrap: true,
                },
              ]
            : []),
        ],
      },
    },
  };
}

export async function sendLineNotification(
  branch: Branch,
  messageText: string,
  appointment?: Appointment | null
): Promise<DispatchResult> {
  const token = branch.line_channel_access_token?.trim();
  const targetId = branch.line_target_id?.trim();

  if (!token || !targetId) {
    const detail =
      "ยังไม่ได้ตั้งค่า LINE Channel Access Token หรือ LINE Target ID ในหน้าตั้งค่าสาขา";
    logNotification({
      branchSlug: branch.slug,
      appointmentId: appointment?.id ?? null,
      channel: "line_oa",
      status: "skipped_unconfigured",
      httpStatus: null,
      messagePreview: messageText,
      responseDetail: detail,
    });
    return {
      channel: "line_oa",
      status: "skipped_unconfigured",
      httpStatus: null,
      detail,
    };
  }

  try {
    const messages = appointment
      ? [buildLineFlexMessage(branch, appointment), { type: "text", text: messageText }]
      : [{ type: "text", text: messageText }];

    const res = await fetch("https://api.line.me/v2/bot/message/push", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to: targetId,
        messages,
      }),
    });

    const responseText = await res.text();
    const status = res.ok ? "sent" : "failed";

    logNotification({
      branchSlug: branch.slug,
      appointmentId: appointment?.id ?? null,
      channel: "line_oa",
      status,
      httpStatus: res.status,
      messagePreview: messageText,
      responseDetail: responseText || (res.ok ? "OK" : res.statusText),
    });

    return {
      channel: "line_oa",
      status,
      httpStatus: res.status,
      detail: responseText || res.statusText,
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    logNotification({
      branchSlug: branch.slug,
      appointmentId: appointment?.id ?? null,
      channel: "line_oa",
      status: "failed",
      httpStatus: null,
      messagePreview: messageText,
      responseDetail: detail,
    });
    return {
      channel: "line_oa",
      status: "failed",
      httpStatus: null,
      detail,
    };
  }
}

export async function sendTelegramNotification(
  branch: Branch,
  messageText: string,
  appointment?: Appointment | null
): Promise<DispatchResult> {
  const botToken = branch.telegram_bot_token?.trim();
  const chatId = branch.telegram_chat_id?.trim();

  if (!botToken || !chatId) {
    const detail =
      "ยังไม่ได้ตั้งค่า Telegram Bot Token หรือ Group Chat ID ในหน้าตั้งค่าสาขา";
    logNotification({
      branchSlug: branch.slug,
      appointmentId: appointment?.id ?? null,
      channel: "telegram",
      status: "skipped_unconfigured",
      httpStatus: null,
      messagePreview: messageText,
      responseDetail: detail,
    });
    return {
      channel: "telegram",
      status: "skipped_unconfigured",
      httpStatus: null,
      detail,
    };
  }

  try {
    const url = `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: messageText,
        disable_web_page_preview: true,
      }),
    });

    const responseText = await res.text();
    const status = res.ok ? "sent" : "failed";

    logNotification({
      branchSlug: branch.slug,
      appointmentId: appointment?.id ?? null,
      channel: "telegram",
      status,
      httpStatus: res.status,
      messagePreview: messageText,
      responseDetail: responseText || (res.ok ? "OK" : res.statusText),
    });

    return {
      channel: "telegram",
      status,
      httpStatus: res.status,
      detail: responseText || res.statusText,
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    logNotification({
      branchSlug: branch.slug,
      appointmentId: appointment?.id ?? null,
      channel: "telegram",
      status: "failed",
      httpStatus: null,
      messagePreview: messageText,
      responseDetail: detail,
    });
    return {
      channel: "telegram",
      status: "failed",
      httpStatus: null,
      detail,
    };
  }
}

export async function dispatchAppointmentNotifications(
  branch: Branch,
  appointment: Appointment
): Promise<{ line: DispatchResult; telegram: DispatchResult }> {
  const messageText = buildAppointmentPlainMessage(branch, appointment);
  const [line, telegram] = await Promise.all([
    sendLineNotification(branch, messageText, appointment),
    sendTelegramNotification(branch, messageText, appointment),
  ]);

  const db = getDb();
  db.prepare(
    `UPDATE appointments
     SET line_notify_status = ?, telegram_notify_status = ?, updated_at = ?
     WHERE id = ?`
  ).run(line.status, telegram.status, new Date().toISOString(), appointment.id);

  return { line, telegram };
}

