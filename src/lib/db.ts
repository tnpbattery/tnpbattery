import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./auth";
import type {
  AdminUser,
  Appointment,
  Battery,
  Branch,
  BranchSlug,
  LoginLog,
  NotificationLog,
  PublicBranch,
  SafeAdminUser,
} from "./types";

const globalForDb = globalThis as unknown as {
  __tnpDb?: DatabaseSync;
};

function getDbPath(): string {
  const custom = process.env.DATABASE_PATH;
  if (custom) {
    return path.isAbsolute(custom) ? custom : path.join(process.cwd(), custom);
  }
  return path.join(process.cwd(), "data", "tanapat-battery.db");
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS branches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name_th TEXT NOT NULL,
      name_en TEXT NOT NULL,
      short_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      description TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      service_area TEXT NOT NULL,
      opening_hours TEXT NOT NULL,
      facebook_url TEXT NOT NULL,
      google_maps_url TEXT NOT NULL,
      line_oa_id TEXT NOT NULL,
      line_oa_url TEXT NOT NULL,
      line_channel_access_token TEXT NOT NULL DEFAULT '',
      line_target_id TEXT NOT NULL DEFAULT '',
      telegram_bot_token TEXT NOT NULL DEFAULT '',
      telegram_chat_id TEXT NOT NULL DEFAULT '',
      accent_color TEXT NOT NULL DEFAULT '#f59e0b',
      is_active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS batteries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_slug TEXT NOT NULL,
      sku TEXT NOT NULL,
      brand TEXT NOT NULL,
      model_name TEXT NOT NULL,
      battery_type TEXT NOT NULL,
      voltage REAL NOT NULL DEFAULT 12,
      capacity_ah INTEGER NOT NULL,
      cca INTEGER NOT NULL,
      terminal_type TEXT NOT NULL,
      dimensions_mm TEXT NOT NULL,
      warranty_months INTEGER NOT NULL DEFAULT 12,
      compatible_cars TEXT NOT NULL,
      price_thb INTEGER NOT NULL,
      trade_in_discount_thb INTEGER NOT NULL DEFAULT 400,
      stock_qty INTEGER NOT NULL DEFAULT 10,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      case_color TEXT NOT NULL DEFAULT '#18181b',
      top_color TEXT NOT NULL DEFAULT '#f59e0b',
      description TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT UNIQUE NOT NULL,
      branch_slug TEXT NOT NULL,
      service_type TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_line_id TEXT NOT NULL DEFAULT '',
      car_brand TEXT NOT NULL,
      car_model TEXT NOT NULL,
      car_year TEXT NOT NULL DEFAULT '',
      license_plate TEXT NOT NULL DEFAULT '',
      battery_id INTEGER,
      battery_label TEXT NOT NULL DEFAULT 'ให้ช่างแนะนำรุ่นที่เหมาะสม',
      appointment_date TEXT NOT NULL,
      appointment_time TEXT NOT NULL,
      location_address TEXT NOT NULL DEFAULT '',
      location_map_url TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      admin_notes TEXT NOT NULL DEFAULT '',
      line_notify_status TEXT NOT NULL DEFAULT 'pending',
      telegram_notify_status TEXT NOT NULL DEFAULT 'pending',
      client_ip TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      branch_slug TEXT NOT NULL DEFAULT 'all',
      role TEXT NOT NULL DEFAULT 'branch_admin',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS login_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_slug TEXT NOT NULL,
      username TEXT NOT NULL,
      status TEXT NOT NULL,
      failure_reason TEXT NOT NULL DEFAULT '',
      public_ip TEXT NOT NULL,
      forwarded_ip TEXT NOT NULL DEFAULT '',
      remote_ip TEXT NOT NULL DEFAULT '',
      ip_source TEXT NOT NULL DEFAULT '',
      geo_hint TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notification_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_slug TEXT NOT NULL,
      appointment_id INTEGER,
      channel TEXT NOT NULL,
      status TEXT NOT NULL,
      http_status INTEGER,
      message_preview TEXT NOT NULL,
      response_detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_batteries_branch ON batteries(branch_slug);
    CREATE INDEX IF NOT EXISTS idx_appointments_branch ON appointments(branch_slug, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_login_logs_branch ON login_logs(branch_slug, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_notification_logs_branch ON notification_logs(branch_slug, created_at DESC);
  `);
}

function seedInitialData(db: DatabaseSync) {
  const now = new Date().toISOString();

  const branchCount = db
    .prepare("SELECT COUNT(*) as count FROM branches")
    .get() as { count: number };

  if (branchCount.count === 0) {
    const insertBranch = db.prepare(`
      INSERT INTO branches (
        slug, name_th, name_en, short_name, tagline, description, phone, address,
        service_area, opening_hours, facebook_url, google_maps_url, line_oa_id,
        line_oa_url, line_channel_access_token, line_target_id, telegram_bot_token,
        telegram_chat_id, accent_color, is_active, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    insertBranch.run(
      "surat",
      "ธนพัฒน์แบตเตอรี่ สุราษฎร์ธานี",
      "TanapatBattery Surat Thani",
      "สาขาสุราษฎร์ธานี",
      "ศูนย์รวมแบตเตอรี่รถยนต์ครบวงจร บริการเปลี่ยนนอกสถานที่ด่วนทั่วเมืองสุราษฎร์ธานี",
      "จำหน่ายและติดตั้งแบตเตอรี่รถยนต์ทุกรุ่น รถเก๋ง รถกระบะ รถยุโรป และระบบ Start-Stop (EFB/AGM) พร้อมเช็คไดชาร์จและระบบไฟฟรี โดยช่างผู้เชี่ยวชาญ ทีมงานพร้อมออกบริการนอกสถานที่รวดเร็ว ตรงเวลา",
      "077-000-888 / 089-000-8888",
      "อำเภอเมืองสุราษฎร์ธานี จังหวัดสุราษฎร์ธานี 84000",
      "ตัวเมืองสุราษฎร์ธานี, มะขามเตี้ย, บางกุ้ง, วัดประดู่, พุนพิน, กาญจนดิษฐ์ และพื้นที่ใกล้เคียง",
      "เปิดบริการทุกวัน 07:30 - 20:30 น.",
      "https://www.facebook.com/TNPsurat",
      "https://maps.google.com/?q=ธนพัฒน์แบตเตอรี่+สุราษฎร์ธานี",
      "@tnpsurat",
      "https://line.me/R/ti/p/@tnpsurat",
      process.env.SURAT_LINE_CHANNEL_ACCESS_TOKEN || "",
      process.env.SURAT_LINE_TARGET_ID || "",
      process.env.SURAT_TELEGRAM_BOT_TOKEN || "",
      process.env.SURAT_TELEGRAM_CHAT_ID || "",
      "#f59e0b",
      now
    );

    insertBranch.run(
      "nawamin",
      "แบตเตอรี่ราคาถูก by ธนพัฒน์แบตเตอรี่ นวมินทร์",
      "TanapatBattery Nawamin (Bangkok)",
      "สาขานวมินทร์ (กรุงเทพฯ)",
      "แบตเตอรี่รถยนต์ราคาส่ง-ราคาถูก บริการส่งเปลี่ยนด่วนถึงบ้าน ย่านนวมินทร์ รามอินทรา ลาดพร้าว",
      "ศูนย์บริการแบตเตอรี่รถยนต์ราคาคุ้มค่าจากธนพัฒน์แบตเตอรี่ คัดสรรแบตสดใหม่จากโรงงานทุกลูก รองรับรถญี่ปุ่น รถยุโรป รถไฮบริด พร้อมบริการสำรองไฟขณะเปลี่ยนไม่ให้ระบบรถรีเซ็ต และเช็คไดชาร์จด้วยเครื่องทดสอบดิจิทัล",
      "02-000-9999 / 086-000-9999",
      "ถนนนวมินทร์ เขตบึงกุ่ม กรุงเทพมหานคร 10240",
      "นวมินทร์, บึงกุ่ม, รามอินทรา, เกษตร-นวมินทร์, ลาดพร้าว, บางกะปิ, เสรีไทย, คันนายาว",
      "เปิดบริการทุกวัน 07:00 - 22:00 น.",
      "https://www.facebook.com/TNPbangkok",
      "https://maps.google.com/?q=ธนพัฒน์แบตเตอรี่+นวมินทร์",
      "@tnpbangkok",
      "https://line.me/R/ti/p/@tnpbangkok",
      process.env.NAWAMIN_LINE_CHANNEL_ACCESS_TOKEN || "",
      process.env.NAWAMIN_LINE_TARGET_ID || "",
      process.env.NAWAMIN_TELEGRAM_BOT_TOKEN || "",
      process.env.NAWAMIN_TELEGRAM_CHAT_ID || "",
      "#0ea5e9",
      now
    );
  }

  const batteryCount = db
    .prepare("SELECT COUNT(*) as count FROM batteries")
    .get() as { count: number };

  if (batteryCount.count === 0) {
    const insertBattery = db.prepare(`
      INSERT INTO batteries (
        branch_slug, sku, brand, model_name, battery_type, voltage, capacity_ah,
        cca, terminal_type, dimensions_mm, warranty_months, compatible_cars,
        price_thb, trade_in_discount_thb, stock_qty, is_featured, is_active,
        case_color, top_color, description, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
    `);

    const baseCatalog = [
      {
        sku: "GS-MFX60L",
        brand: "GS Battery",
        model_name: "MFX 60L (46B24L)",
        battery_type: "SMF",
        voltage: 12,
        capacity_ah: 50,
        cca: 460,
        terminal_type: "ขั้วซ้าย (L) ขั้วเล็ก/ใหญ่",
        dimensions_mm: "238 x 129 x 227",
        warranty_months: 12,
        compatible_cars: "Toyota Vios, Yaris, Altis, Honda Civic, CR-V, HRV, Mazda 2",
        price_surat: 2150,
        price_nawamin: 1990,
        trade_in: 400,
        stock: 18,
        featured: 1,
        case_color: "#18181b",
        top_color: "#eab308",
        description: "แบตเตอรี่กึ่งแห้งพร้อมใช้ (Maintenance Free) กำลังสตาร์ทสูง ไม่ต้องเติมน้ำกลั่นบ่อย เหมาะกับรถเก๋งญี่ปุ่นยอดนิยม",
      },
      {
        sku: "AMARON-HI-85D23L",
        brand: "Amaron",
        model_name: "Hi-Life Pro 85D23L",
        battery_type: "SMF",
        voltage: 12,
        capacity_ah: 65,
        cca: 580,
        terminal_type: "ขั้วซ้าย (L) ขั้วใหญ่",
        dimensions_mm: "232 x 173 x 225",
        warranty_months: 18,
        compatible_cars: "Toyota Camry, Innova, Honda Accord, Nissan Teana, Mitsubishi Lancer, Subaru XV",
        price_surat: 3150,
        price_nawamin: 2950,
        trade_in: 500,
        stock: 14,
        featured: 1,
        case_color: "#14532d",
        top_color: "#22c55e",
        description: "แบตเตอรี่แห้งเกรดพรีเมียม แผ่นธาตุซิลเวอร์อัลลอยด์ (SILVEN X) ทนความร้อนสูง อายุการใช้งานยาวนานพิเศษ",
      },
      {
        sku: "FB-GOLD-105D31L",
        brand: "FB Battery",
        model_name: "Gold SMF 105D31L",
        battery_type: "SMF",
        voltage: 12,
        capacity_ah: 85,
        cca: 720,
        terminal_type: "ขั้วซ้าย (L) ขั้วใหญ่",
        dimensions_mm: "305 x 173 x 225",
        warranty_months: 12,
        compatible_cars: "Isuzu D-Max, MU-X, Toyota Revo, Fortuner, Mitsubishi Triton, Pajero Sport",
        price_surat: 3350,
        price_nawamin: 3150,
        trade_in: 600,
        stock: 22,
        featured: 1,
        case_color: "#1c1917",
        top_color: "#f97316",
        description: "กำลังไฟแกร่งพิเศษสำหรับรถกระบะและ PPV ดีเซล เครื่องยนต์ 2.4 - 3.0 ลิตร แรงสตาร์ทจัดเต็มทุกสภาพอากาศ",
      },
      {
        sku: "GS-Q85-EFB",
        brand: "GS Battery",
        model_name: "Q-85 EFB Start-Stop",
        battery_type: "EFB",
        voltage: 12,
        capacity_ah: 65,
        cca: 620,
        terminal_type: "ขั้วซ้าย (L) ขั้วใหญ่",
        dimensions_mm: "232 x 173 x 225",
        warranty_months: 12,
        compatible_cars: "Mazda 2 Skyactiv, Mazda 3, CX-3, CX-5, Nissan Almera Turbo, Suzuki Swift",
        price_surat: 3450,
        price_nawamin: 3250,
        trade_in: 500,
        stock: 11,
        featured: 1,
        case_color: "#1e293b",
        top_color: "#38bdf8",
        description: "เทคโนโลยี Enhanced Flooded Battery รองรับระบบ i-Stop / Idling Stop ชาร์จไฟกลับเร็ว ทนรอบการสตาร์ทถี่สูง",
      },
      {
        sku: "PUMA-AGM-LN4",
        brand: "Puma",
        model_name: "AGM LN4 (DIN80)",
        battery_type: "AGM",
        voltage: 12,
        capacity_ah: 80,
        cca: 800,
        terminal_type: "ขั้วจม (DIN ซ้าย)",
        dimensions_mm: "315 x 175 x 190",
        warranty_months: 18,
        compatible_cars: "Mercedes-Benz C/E/GLC, BMW Series 3/5/X3, Audi, Volvo, Porsche",
        price_surat: 7900,
        price_nawamin: 7500,
        trade_in: 700,
        stock: 6,
        featured: 1,
        case_color: "#09090b",
        top_color: "#ef4444",
        description: "แบตเตอรี่ AGM (Absorbent Glass Mat) มาตรฐานรถยุโรป จ่ายกระแส CCA สูงมาก 800A ปลอดภัยไร้การรั่วซึม 100%",
      },
      {
        sku: "3K-VS120L-DIN75",
        brand: "3K Battery",
        model_name: "Active Hybrid DIN75 (LN3)",
        battery_type: "DIN",
        voltage: 12,
        capacity_ah: 75,
        cca: 680,
        terminal_type: "ขั้วจม (DIN ซ้าย)",
        dimensions_mm: "278 x 175 x 190",
        warranty_months: 12,
        compatible_cars: "Ford Ranger, Everest, Chevrolet Colorado, Toyota Revo (ขั้วจม), MG HS, MG ZS",
        price_surat: 3490,
        price_nawamin: 3290,
        trade_in: 550,
        stock: 15,
        featured: 0,
        case_color: "#27272a",
        top_color: "#dc2626",
        description: "แบตเตอรี่ขั้วจม DIN75 รองรับรถกระบะยุคใหม่และ SUV ที่ใช้ฐานขั้วจม จ่ายไฟนิ่ง เสถียรต่อระบบกล่อง ECU",
      },
      {
        sku: "PANASONIC-S46B24R-HV",
        brand: "Panasonic",
        model_name: "Hybrid Auxiliary S46B24R",
        battery_type: "Hybrid",
        voltage: 12,
        capacity_ah: 45,
        cca: 380,
        terminal_type: "ขั้วขวา (R) พร้อมท่อระบายก๊าซ",
        dimensions_mm: "238 x 129 x 227",
        warranty_months: 12,
        compatible_cars: "Toyota Prius, Camry Hybrid, C-HR Hybrid, Corolla Cross Hybrid, Lexus CT200h",
        price_surat: 4950,
        price_nawamin: 4690,
        trade_in: 400,
        stock: 5,
        featured: 0,
        case_color: "#1e3a8a",
        top_color: "#60a5fa",
        description: "แบตเตอรี่ลูกเล็ก (12V Auxiliary) สำหรับรถยนต์ไฮบริดโดยเฉพาะ มีช่องต่อท่อระบายไอและเซ็นเซอร์อุณหภูมิตรงรุ่น",
      },
    ];

    for (const item of baseCatalog) {
      insertBattery.run(
        "surat",
        `${item.sku}-SRT`,
        item.brand,
        item.model_name,
        item.battery_type,
        item.voltage,
        item.capacity_ah,
        item.cca,
        item.terminal_type,
        item.dimensions_mm,
        item.warranty_months,
        item.compatible_cars,
        item.price_surat,
        item.trade_in,
        item.stock,
        item.featured,
        item.case_color,
        item.top_color,
        item.description,
        now
      );

      insertBattery.run(
        "nawamin",
        `${item.sku}-NWM`,
        item.brand,
        item.model_name,
        item.battery_type,
        item.voltage,
        item.capacity_ah,
        item.cca,
        item.terminal_type,
        item.dimensions_mm,
        item.warranty_months,
        item.compatible_cars,
        item.price_nawamin,
        item.trade_in,
        item.stock + 4,
        item.featured,
        item.case_color,
        item.top_color,
        item.description,
        now
      );
    }
  }

  const adminCount = db
    .prepare("SELECT COUNT(*) as count FROM admin_users")
    .get() as { count: number };

  if (adminCount.count === 0) {
    const insertAdmin = db.prepare(`
      INSERT INTO admin_users (username, password_hash, display_name, branch_slug, role, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);

    // Default admin requested in myidea.md: user: admin / pass: rattanawatkul
    insertAdmin.run(
      "admin",
      hashPassword("rattanawatkul"),
      "ผู้ดูแลระบบหลัก (TanapatBattery)",
      "all",
      "super_admin",
      now
    );
  }

  const settingsCount = db
    .prepare("SELECT COUNT(*) as count FROM site_settings")
    .get() as { count: number };

  if (settingsCount.count === 0) {
    const insertSetting = db.prepare(`
      INSERT INTO site_settings (key, value, description, updated_at)
      VALUES (?, ?, ?, ?)
    `);
    insertSetting.run(
      "brand_name_th",
      "ธนพัฒน์แบตเตอรี่",
      "ชื่อแบรนด์ภาษาไทยบนหน้าแรกและส่วนหัวเว็บไซต์",
      now
    );
    insertSetting.run(
      "brand_name_en",
      "TanapatBattery",
      "ชื่อแบรนด์ภาษาอังกฤษ",
      now
    );
    insertSetting.run(
      "emergency_response_minutes",
      "30",
      "เวลาเฉลี่ยในการส่งช่างเปลี่ยนแบตเตอรี่นอกสถานที่ (นาที)",
      now
    );
    insertSetting.run(
      "warranty_policy",
      "รับประกันศูนย์แท้ 12-18 เดือน พร้อมบริการสำรองไฟฟรีและตรวจเช็คไดชาร์จทุกครั้ง",
      "ข้อความนโยบายการรับประกัน",
      now
    );
  }
}

export function getDb(): DatabaseSync {
  if (globalForDb.__tnpDb) {
    return globalForDb.__tnpDb;
  }
  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  initSchema(db);
  seedInitialData(db);
  globalForDb.__tnpDb = db;
  return db;
}

export function toPublicBranch(branch: Branch): PublicBranch {
  const {
    line_channel_access_token,
    line_target_id,
    telegram_bot_token,
    telegram_chat_id,
    ...rest
  } = branch;
  return {
    ...rest,
    has_line_integration: Boolean(line_channel_access_token && line_target_id),
    has_telegram_integration: Boolean(telegram_bot_token && telegram_chat_id),
  };
}

function toPlain<T>(row: unknown): T {
  return { ...(row as Record<string, unknown>) } as T;
}

function toPlainList<T>(rows: unknown[]): T[] {
  return rows.map((row) => ({ ...(row as Record<string, unknown>) }) as T);
}

export function listBranches(): Branch[] {
  const db = getDb();
  return toPlainList<Branch>(
    db.prepare("SELECT * FROM branches ORDER BY id ASC").all()
  );
}

export function getBranchBySlug(slug: BranchSlug): Branch | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM branches WHERE slug = ?").get(slug);
  return row ? toPlain<Branch>(row) : null;
}

export function listBatteries(
  branchSlug?: BranchSlug,
  includeInactive = false
): Battery[] {
  const db = getDb();
  if (branchSlug) {
    const sql = includeInactive
      ? "SELECT * FROM batteries WHERE branch_slug = ? ORDER BY is_featured DESC, id ASC"
      : "SELECT * FROM batteries WHERE branch_slug = ? AND is_active = 1 ORDER BY is_featured DESC, id ASC";
    return toPlainList<Battery>(db.prepare(sql).all(branchSlug));
  }
  const sql = includeInactive
    ? "SELECT * FROM batteries ORDER BY branch_slug ASC, is_featured DESC, id ASC"
    : "SELECT * FROM batteries WHERE is_active = 1 ORDER BY branch_slug ASC, is_featured DESC, id ASC";
  return toPlainList<Battery>(db.prepare(sql).all());
}

export function getBatteryById(id: number): Battery | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM batteries WHERE id = ?").get(id);
  return row ? toPlain<Battery>(row) : null;
}

export function listAppointments(branchSlug?: BranchSlug): Appointment[] {
  const db = getDb();
  if (branchSlug) {
    return toPlainList<Appointment>(
      db
        .prepare(
          "SELECT * FROM appointments WHERE branch_slug = ? ORDER BY created_at DESC LIMIT 200"
        )
        .all(branchSlug)
    );
  }
  return toPlainList<Appointment>(
    db
      .prepare("SELECT * FROM appointments ORDER BY created_at DESC LIMIT 200")
      .all()
  );
}

export function getAppointmentById(id: number): Appointment | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id);
  return row ? toPlain<Appointment>(row) : null;
}

export function getAdminByUsername(username: string): AdminUser | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM admin_users WHERE username = ?")
    .get(username);
  return row ? toPlain<AdminUser>(row) : null;
}

export function listSafeAdmins(): SafeAdminUser[] {
  const db = getDb();
  return toPlainList<SafeAdminUser>(
    db
      .prepare(
        "SELECT id, username, display_name, branch_slug, role, is_active, created_at, last_login_at FROM admin_users ORDER BY id ASC"
      )
      .all()
  );
}

export function recordLoginLog(entry: {
  branch_slug: string;
  username: string;
  status: "success" | "failed";
  failure_reason?: string;
  public_ip: string;
  forwarded_ip?: string;
  remote_ip?: string;
  ip_source?: string;
  geo_hint?: string;
  user_agent?: string;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO login_logs (
      branch_slug, username, status, failure_reason, public_ip,
      forwarded_ip, remote_ip, ip_source, geo_hint, user_agent, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    entry.branch_slug,
    entry.username,
    entry.status,
    entry.failure_reason ?? "",
    entry.public_ip,
    entry.forwarded_ip ?? "",
    entry.remote_ip ?? "",
    entry.ip_source ?? "",
    entry.geo_hint ?? "",
    entry.user_agent ?? "",
    new Date().toISOString()
  );
}

export function listLoginLogs(branchSlug?: string, limit = 100): LoginLog[] {
  const db = getDb();
  if (branchSlug && branchSlug !== "all") {
    return toPlainList<LoginLog>(
      db
        .prepare(
          "SELECT * FROM login_logs WHERE branch_slug = ? ORDER BY id DESC LIMIT ?"
        )
        .all(branchSlug, limit)
    );
  }
  return toPlainList<LoginLog>(
    db.prepare("SELECT * FROM login_logs ORDER BY id DESC LIMIT ?").all(limit)
  );
}

export function listNotificationLogs(
  branchSlug?: string,
  limit = 100
): NotificationLog[] {
  const db = getDb();
  if (branchSlug && branchSlug !== "all") {
    return toPlainList<NotificationLog>(
      db
        .prepare(
          "SELECT * FROM notification_logs WHERE branch_slug = ? ORDER BY id DESC LIMIT ?"
        )
        .all(branchSlug, limit)
    );
  }
  return toPlainList<NotificationLog>(
    db
      .prepare("SELECT * FROM notification_logs ORDER BY id DESC LIMIT ?")
      .all(limit)
  );
}

export function getSiteSettings(): Record<string, string> {
  const db = getDb();
  const rows = db
    .prepare("SELECT key, value FROM site_settings")
    .all() as unknown as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export const ALLOWED_DB_TABLES = [
  "branches",
  "batteries",
  "appointments",
  "admin_users",
  "login_logs",
  "notification_logs",
  "site_settings",
] as const;

export type AllowedDbTable = (typeof ALLOWED_DB_TABLES)[number];

export function isAllowedDbTable(table: string): table is AllowedDbTable {
  return (ALLOWED_DB_TABLES as readonly string[]).includes(table);
}

