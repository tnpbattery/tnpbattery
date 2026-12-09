# ธนพัฒน์แบตเตอรี่ (TanapatBattery) — Multi-Branch Automotive Battery Platform

แพลตฟอร์มเว็บแอปพลิเคชันสำหรับธุรกิจ **ธนพัฒน์แบตเตอรี่ (TanapatBattery)** ออกแบบตามแนวทาง Production-Ready สำหรับการขายแบตเตอรี่รถยนต์ การจองคิวเปลี่ยนนอกสถานที่ และระบบจัดการหลังบ้านแยกตามสาขา

---

## 1. โครงสร้างธุรกิจ (Business Structure)

ระบบถูกออกแบบเป็น **Hub-and-Spoke Multi-Branch Architecture** เพื่อสร้างแบรนด์หลักให้แข็งแกร่ง พร้อมรองรับการตลาด ราคา สต็อก และการแจ้งเตือนของแต่ละสาขาอย่างอิสระ:

| ลำดับ | ชื่อสาขา | URL หลัก | URL ล็อกอินแอดมิน | Facebook Official |
| :--- | :--- | :--- | :--- | :--- |
| **Hub** | ธนพัฒน์แบตเตอรี่ (หน้าแรกกลาง) | `/` | — | — |
| **สาขา 1** | ธนพัฒน์แบตเตอรี่ สุราษฎร์ธานี | `/surat` | `/surat/login` → `/surat/admin` | https://www.facebook.com/TNPsurat |
| **สาขา 2** | แบตเตอรี่ราคาถูก by ธนพัฒน์แบตเตอรี่ นวมินทร์ | `/nawamin` | `/nawamin/login` → `/nawamin/admin` | https://www.facebook.com/TNPbangkok |

### Customer Conversion Funnel (เส้นทางลูกค้า)
1. **Landing Page (`/`)**: สร้างความน่าเชื่อถือด้วยโมเดล **Three.js 3D Car Battery** แบบแยกชิ้นส่วนได้ (Exploded View) แสดงสเปกเทคนิค (6 เซลล์ 12.6V, ขั้ว +/-, ตาแมว, เคสกันความร้อน) และให้ลูกค้าเลือกเข้าสาขาที่ใกล้ที่สุด
2. **Branch Storefront (`/surat`, `/nawamin`)**: ค้นหาแบตเตอรี่ตามชื่อรุ่นรถ (เช่น `Vios`, `Revo`, `Mazda 2`, `BMW`), กรองตามประเภท `SMF / EFB / AGM / DIN / Hybrid`, คลิกดูโมเดล 3D เฉพาะรุ่นนั้น พร้อมราคาปกติและราคาหลังเทิร์นลูกเก่า
3. **Instant Appointment Booking**: ลูกค้าจองคิว (เปลี่ยนนอกสถานที่ / เข้าหน้าร้าน / เช็คแบต-ไดชาร์จ) พร้อมดึงพิกัด GPS → ระบบสร้างรหัสจอง (`TNP-SRT-...` หรือ `TNP-NWM-...`) และยิงแจ้งเตือนทันทีไปที่:
   - **LINE OA ของสาขาที่จอง** (LINE Messaging API — Flex Message + ข้อความสรุป)
   - **Telegram Group ของทีมช่างสาขานั้น** (Telegram Bot API)

---

## 2. แนวทางเทคโนโลยีและ Best Practices (Tech Stack & Engineering)

> **หมายเหตุเรื่อง `Vue + React` จากไอเดียต้นฉบับ:**
> เพื่อให้ได้สถาปัตยกรรมที่ดีที่สุด (Best Practice) ไม่ซ้ำซ้อนสอง Runtime และใช้งานร่วมกับ **shadcn/ui** ได้เต็มประสิทธิภาพ 100% โปรเจกต์นี้เลือกใช้ **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui + Three.js + Embedded SQLite (`node:sqlite`)** แบบ Full-Stack ใน Repository เดียว

- **Frontend & UI**: Next.js 15 App Router, React 19, TypeScript (Strict Mode), Tailwind CSS v4, shadcn/ui design tokens (`src/components/ui/*`), Lucide Icons, ฟอนต์ภาษาไทย `Noto Sans Thai` + `Inter`
- **3D Interactive Engine**: **Three.js** (`src/components/three/Battery3DViewer.tsx`) สร้างโมเดลแบตเตอรี่รถยนต์แบบ Procedural 3D พร้อมป้ายฉลาก Canvas Texture แบบไดนามิกตามรุ่นสินค้า, โหมด Exploded View แยกฝา/แผ่นธาตุ 6 เซลล์ และปุ่มไฮไลต์โมดูลเทคนิค
- **Embedded Database (Admin-Editable)**: ใช้ **SQLite ฝังในเว็บแอป** (`data/tanapat-battery.db` ผ่าน Node.js 22 native `node:sqlite`, WAL mode) พร้อม **Web Database Studio** ในหน้าแอดมิน (ดู/แก้ไข/เพิ่ม/ลบข้อมูลทุกตาราง + SQL Console สำหรับ Super Admin) โดยไม่ต้องติดตั้ง MySQL/PostgreSQL แยก
- **Security & Public IP Audit Logging**:
  - รหัสผ่านเข้ารหัสด้วย `crypto.scryptSync` + Random Salt และตรวจสอบด้วย `crypto.timingSafeEqual`
  - Session ใช้ HTTP-only Cookie ลงนามด้วย HMAC-SHA256 (`SameSite=Lax`)
  - ทุกการล็อกอินที่ `/[branch]/login` (ทั้งสำเร็จและพลาด) จะบันทึก **Public IP** (`cf-connecting-ip` → `true-client-ip` → `x-forwarded-for` → `x-real-ip` → client/egress public IP probe), แหล่งตรวจจับ, User-Agent และเวลาลงตาราง `login_logs`
- **Validation**: ตรวจสอบ Request ทุกเส้นทางด้วย `Zod`

---

## 3. การติดตั้งและเริ่มต้นใช้งาน (Quick Start)

### ความต้องการของระบบ
- **Node.js v22.5+** (แนะนำ Node.js 22 LTS เพื่อใช้งาน `node:sqlite` ได้ทันทีโดยไม่ต้องคอมไพล์ C++)

### ขั้นตอนรันบนเครื่อง (Local / Server)
```bash
# 1. ติดตั้งแพ็กเกจ
npm install

# 2. (ไม่บังคับ) คัดลอกไฟล์ตั้งค่าแวดล้อมและเปลี่ยน AUTH_SECRET
copy .env.example .env.local

# 3. รันโหมดพัฒนา
npm run dev

# หรือ Build สำหรับ Production
npm run build
npm run start
```

เปิดเบราว์เซอร์ที่ `http://localhost:3000`
ฐานข้อมูล SQLite จะถูกสร้างและ Seed ข้อมูลเริ่มต้น (2 สาขา + รุ่นแบตเตอรี่มาตรฐาน + บัญชีแอดมิน) ให้อัตโนมัติที่ `data/tanapat-battery.db`

### บัญชีผู้ดูแลเริ่มต้น (Default Admin)
- **URL ล็อกอิน**: `/surat/login` หรือ `/nawamin/login`
- **Username**: `admin`
- **Password**: `rattanawatkul`
- *คำแนะนำด้านความปลอดภัย*: หลังเข้าสู่ระบบครั้งแรก ให้ไปที่แท็บ **Public IP Logs & ผู้ดูแล** เพื่อเปลี่ยนรหัสผ่าน และสร้างบัญชี `branch_admin` แยกให้พนักงานแต่ละสาขา (จำกัดสิทธิ์เข้าถึงเฉพาะสาขาของตนเอง)

---

## 4. วิธีตั้งค่า LINE OA และ Telegram Group แยกตามสาขา

ไม่ต้องแก้โค้ด! สามารถตั้งค่าและกดปุ่มทดสอบได้โดยตรงจากหน้า `/surat/admin` และ `/nawamin/admin` → แท็บ **ตั้งค่าสาขา / LINE OA / Telegram**:

### ก. การเชื่อม LINE OA (Messaging API)
1. เข้า [LINE Developers Console](https://developers.line.biz/) → เลือก Provider & Messaging API Channel ของสาขานั้น
2. คัดลอก **Channel access token (long-lived)** มาวางในช่อง `LINE Channel Access Token`
3. เชิญ LINE OA เข้ากลุ่มทำงานของสาขา (หรือใช้ User ID ของแอดมินสาขา) แล้วนำ **Group ID (`C...`) หรือ User ID (`U...`)** มาใส่ในช่อง `LINE Target ID`
4. กด **บันทึกการตั้งค่าทั้งหมด** แล้วกด **ทดสอบส่ง LINE OA**

### ข. การเชื่อม Telegram Group
1. สร้างบอทผ่าน `@BotFather` บน Telegram เพื่อรับ **Bot Token**
2. ดึงบอทเข้ากลุ่ม Telegram ของสาขา แล้วพิมพ์ข้อความทดสอบในกลุ่ม
3. เปิด `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates` เพื่อดูค่า `chat.id` ของกลุ่ม (มักขึ้นต้นด้วย `-100...`)
4. นำทั้งสองค่ามากรอกในหน้าตั้งค่าสาขา กดบันทึก แล้วกด **ทดสอบส่ง Telegram**

---

## 5. แนวทางการใช้งานจริงให้เกิดประสิทธิภาพสูงสุด (Best Way to Use It)

1. **โปรโมตผ่าน Facebook & Google Maps**:
   - เพจ [TNPsurat](https://www.facebook.com/TNPsurat) ลิงก์ตรงมาที่ `https://yourdomain.com/surat`
   - เพจ [TNPbangkok](https://www.facebook.com/TNPbangkok) ลิงก์ตรงมาที่ `https://yourdomain.com/nawamin`
2. **การบริหารงานประจำวันของพนักงานสาขา**:
   - เมื่อมีลูกค้าจองคิว → แจ้งเตือนจะเด้งทั้งใน LINE OA และ Telegram Group ทันที
   - พนักงานกดรับงานและอัปเดตสถานะใน Admin (`รอยืนยัน` → `ยืนยันแล้ว` → `กำลังส่งช่าง` → `เสร็จสิ้น`)
   - ปรับจำนวนสต็อกหรือราคาแบตเตอรี่แบบเรียลไทม์ในแท็บ **สต็อก & ราคาแบตเตอรี่**
3. **การปรับแต่งฐานข้อมูลโดยผู้ดูแล (Admin-Only DB Studio)**:
   - แท็บ **Database Studio** ช่วยให้เจ้าของร้านแก้ไขข้อความ, ราคา, ตาราง `site_settings`, ดู Log แจ้งเตือน, Export JSON หรือรัน SQL Query ได้ทันทีบนเว็บ
   - แนะนำสำรองไฟล์ `data/tanapat-battery.db` อัตโนมัติทุกวัน (เช่น Cron / Scheduled Task ไปยัง Google Drive หรือ NAS)
4. **การนำขึ้น Production (Deployment)**:
   - รันด้วย PM2 หรือ Docker หลัง Reverse Proxy (**Nginx / Caddy / Cloudflare Tunnel**) เพื่อให้มี HTTPS (SSL) และส่ง Header `CF-Connecting-IP` / `X-Forwarded-For` ที่แม่นยำสำหรับการบันทึก Public IP Log

---

## 6. โครงสร้างโฟลเดอร์หลัก (Project Structure)

```text
src/
├── app/
│   ├── page.tsx                     # หน้าแรกกลาง ธนพัฒน์แบตเตอรี่ (3D + เลือกสาขา)
│   ├── [branch]/
│   │   ├── page.tsx                 # หน้าหลักสาขา (/surat, /nawamin) + จองคิว
│   │   ├── login/page.tsx           # หน้าล็อกอินเฉพาะสาขา + เก็บ Public IP
│   │   └── admin/page.tsx           # แดชบอร์ดหลังบ้านเฉพาะสาขา + DB Studio
│   └── api/
│       ├── branches/                # API ข้อมูล & ตั้งค่าสาขา
│       ├── batteries/               # API แคตตาล็อก & สต็อกแบตเตอรี่
│       ├── appointments/            # API จองคิว + ส่ง LINE OA & Telegram
│       ├── auth/                    # API Login (พร้อม IP Audit), Logout, Session
│       └── admin/                   # API Overview, Users, Test Notify, Database Studio
├── components/
│   ├── three/Battery3DViewer.tsx    # โมเดล Three.js 3D แบตเตอรี่รถยนต์แบบ Interactive
│   ├── home/                        # คอมโพเนนต์หน้าแรก
│   ├── branch/                      # แคตตาล็อกสาขา & ฟอร์มจองคิว
│   ├── admin/                       # ฟอร์มล็อกอิน, แดชบอร์ดสาขา, Database Studio
│   ├── layout/                      # Header & Footer
│   └── ui/                          # shadcn/ui Primitives
└── lib/
    ├── db.ts                        # Embedded SQLite Schema, Seed & Queries
    ├── auth.ts                      # scrypt Hashing & Signed HTTP-only Sessions
    ├── ip.ts                        # Public IP Resolver สำหรับ Audit Log
    └── notifications.ts             # LINE Messaging API & Telegram Bot Dispatcher
```
