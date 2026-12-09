export type BranchSlug = "surat" | "nawamin";

export interface Branch {
  id: number;
  slug: BranchSlug;
  name_th: string;
  name_en: string;
  short_name: string;
  tagline: string;
  description: string;
  phone: string;
  address: string;
  service_area: string;
  opening_hours: string;
  facebook_url: string;
  google_maps_url: string;
  line_oa_id: string;
  line_oa_url: string;
  line_channel_access_token: string;
  line_target_id: string;
  telegram_bot_token: string;
  telegram_chat_id: string;
  accent_color: string;
  is_active: number;
  updated_at: string;
}

export type PublicBranch = Omit<
  Branch,
  "line_channel_access_token" | "line_target_id" | "telegram_bot_token" | "telegram_chat_id"
> & {
  has_line_integration: boolean;
  has_telegram_integration: boolean;
};

export type BatteryType = "SMF" | "EFB" | "AGM" | "DIN" | "JIS" | "Hybrid";

export interface Battery {
  id: number;
  branch_slug: BranchSlug;
  sku: string;
  brand: string;
  model_name: string;
  battery_type: BatteryType;
  voltage: number;
  capacity_ah: number;
  cca: number;
  terminal_type: string;
  dimensions_mm: string;
  warranty_months: number;
  compatible_cars: string;
  price_thb: number;
  trade_in_discount_thb: number;
  stock_qty: number;
  is_featured: number;
  is_active: number;
  case_color: string;
  top_color: string;
  description: string;
  updated_at: string;
}

export type ServiceType = "onsite_delivery" | "in_store" | "diagnostic_check";
export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface Appointment {
  id: number;
  booking_code: string;
  branch_slug: BranchSlug;
  service_type: ServiceType;
  customer_name: string;
  customer_phone: string;
  customer_line_id: string;
  car_brand: string;
  car_model: string;
  car_year: string;
  license_plate: string;
  battery_id: number | null;
  battery_label: string;
  appointment_date: string;
  appointment_time: string;
  location_address: string;
  location_map_url: string;
  notes: string;
  status: AppointmentStatus;
  admin_notes: string;
  line_notify_status: string;
  telegram_notify_status: string;
  client_ip: string;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: number;
  username: string;
  password_hash: string;
  display_name: string;
  branch_slug: "all" | BranchSlug;
  role: "super_admin" | "branch_admin";
  is_active: number;
  created_at: string;
  last_login_at: string | null;
}

export interface SafeAdminUser {
  id: number;
  username: string;
  display_name: string;
  branch_slug: "all" | BranchSlug;
  role: "super_admin" | "branch_admin";
  is_active: number;
  created_at: string;
  last_login_at: string | null;
}

export interface LoginLog {
  id: number;
  branch_slug: string;
  username: string;
  status: "success" | "failed";
  failure_reason: string;
  public_ip: string;
  forwarded_ip: string;
  remote_ip: string;
  ip_source: string;
  geo_hint: string;
  user_agent: string;
  created_at: string;
}

export interface NotificationLog {
  id: number;
  branch_slug: string;
  appointment_id: number | null;
  channel: "line_oa" | "telegram";
  status: "sent" | "skipped_unconfigured" | "failed";
  http_status: number | null;
  message_preview: string;
  response_detail: string;
  created_at: string;
}

export interface SessionPayload {
  uid: number;
  username: string;
  displayName: string;
  role: "super_admin" | "branch_admin";
  allowedBranch: "all" | BranchSlug;
  activeBranch: BranchSlug;
  exp: number;
}

