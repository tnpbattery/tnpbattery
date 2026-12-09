import Link from "next/link";
import {
  ArrowRight,
  BatteryCharging,
  BellRing,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Facebook,
  Lock,
  MapPin,
  ShieldCheck,
  Truck,
  Zap,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { LandingBatteryShowcase } from "@/components/home/LandingBatteryShowcase";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listBatteries, listBranches, toPublicBranch } from "@/lib/db";
import { formatTHB } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const branches = listBranches().map(toPublicBranch);
  const allBatteries = listBatteries();

  const suratBranch = branches.find((b) => b.slug === "surat");
  const nawaminBranch = branches.find((b) => b.slug === "nawamin");

  const suratBatteries = allBatteries.filter((b) => b.branch_slug === "surat");
  const nawaminBatteries = allBatteries.filter((b) => b.branch_slug === "nawamin");

  const featuredShowcase = suratBatteries.filter((b) => b.is_featured === 1).slice(0, 4);

  const branchCards = [
    {
      branch: suratBranch,
      count: suratBatteries.length,
      minPrice: Math.min(
        ...suratBatteries.map((b) => b.price_thb - b.trade_in_discount_thb),
        1750
      ),
      accent: "amber" as const,
      badge: "สาขาภาคใต้ • สุราษฎร์ธานี",
    },
    {
      branch: nawaminBranch,
      count: nawaminBatteries.length,
      minPrice: Math.min(
        ...nawaminBatteries.map((b) => b.price_thb - b.trade_in_discount_thb),
        1590
      ),
      accent: "sky" as const,
      badge: "สาขากรุงเทพฯ • นวมินทร์",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-800/80 bg-grid-pattern">
          <div className="pointer-events-none absolute top-0 left-1/4 h-96 w-96 rounded-full bg-amber-500/15 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl" />

          <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">
                    <Zap className="w-3.5 h-3.5" />
                    ธนพัฒน์แบตเตอรี่ • TanapatBattery
                  </Badge>
                  <Badge variant="secondary">2 สาขาหลัก: สุราษฎร์ธานี & นวมินทร์</Badge>
                </div>

                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.15]">
                  แบตเตอรี่รถยนต์สดใหม่
                  <span className="block bg-gradient-to-r from-amber-400 via-amber-300 to-sky-400 bg-clip-text text-transparent mt-1">
                    ส่งเปลี่ยนด่วนถึงที่ มาตรฐานศูนย์
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                  เลือกสาขาใกล้คุณ ตรวจสอบโครงสร้างและสเปกแบตเตอรี่แบบ{" "}
                  <strong className="text-white">3D Interactive (Three.js)</strong>{" "}
                  เทียบค่า CCA / Ah ให้ตรงรุ่นรถ พร้อมจองคิวออนไลน์ที่แจ้งเตือนเข้า{" "}
                  <strong className="text-emerald-400">LINE OA สาขา</strong> และ{" "}
                  <strong className="text-sky-400">Telegram ทีมช่าง</strong> ทันที
                </p>

                <div className="flex flex-wrap gap-3 pt-1">
                  <Link href="/surat">
                    <Button size="lg" variant="default">
                      <MapPin className="w-4 h-4" />
                      เข้าสาขาสุราษฎร์ธานี
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Link href="/nawamin">
                    <Button size="lg" variant="sky">
                      <MapPin className="w-4 h-4" />
                      เข้าสาขานวมินทร์ (กทม.)
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800/80">
                  <div>
                    <div className="text-2xl font-extrabold text-amber-400">30 นาที</div>
                    <div className="text-xs text-slate-400">เฉลี่ยส่งช่างถึงจุดนัดหมาย</div>
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-white">100%</div>
                    <div className="text-xs text-slate-400">สำรองไฟขณะเปลี่ยนทุกรุ่น</div>
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-emerald-400">12-18 ด.</div>
                    <div className="text-xs text-slate-400">รับประกันแบตแท้จากศูนย์</div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <LandingBatteryShowcase batteries={featuredShowcase} />
              </div>
            </div>
          </div>
        </section>

        {/* Branch Selector Hub */}
        <section id="branches" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <Badge variant="default">เลือกสาขาที่ต้องการรับบริการ</Badge>
            <h2 className="text-3xl font-bold text-white">
              2 สาขาอย่างเป็นทางการของ ธนพัฒน์แบตเตอรี่
            </h2>
            <p className="text-sm text-slate-400">
              แต่ละสาขามีหน้าแคตตาล็อกราคา สต็อกสินค้า การนัดหมายออนไลน์ และการแจ้งเตือน LINE OA / Telegram แยกเฉพาะสาขา
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {branchCards.map(({ branch, count, minPrice, accent, badge }) => {
              if (!branch) return null;
              const isSky = accent === "sky";
              return (
                <Card
                  key={branch.slug}
                  className={`relative overflow-hidden transition-all hover:-translate-y-1 ${
                    isSky
                      ? "border-sky-500/30 hover:border-sky-400/60 glow-sky"
                      : "border-amber-500/30 hover:border-amber-400/60 glow-amber"
                  }`}
                >
                  <CardContent className="p-6 sm:p-8 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant={isSky ? "sky" : "default"}>{badge}</Badge>
                      <span className="text-xs font-mono text-slate-400">
                        /{branch.slug}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-2xl font-bold text-white">
                        {branch.name_th}
                      </h3>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        {branch.tagline}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-4 text-xs">
                      <div>
                        <div className="text-slate-500">รุ่นแบตเตอรี่พร้อมบริการ</div>
                        <div className="text-base font-bold text-white mt-0.5">
                          {count} รุ่นหลัก (SMF/EFB/AGM)
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">ราคาเริ่มต้น (หลังเทิร์น)</div>
                        <div
                          className={`text-base font-bold mt-0.5 ${
                            isSky ? "text-sky-400" : "text-amber-400"
                          }`}
                        >
                          {formatTHB(minPrice)}
                        </div>
                      </div>
                      <div className="col-span-2 pt-2 border-t border-slate-800/80 text-slate-300">
                        <span className="text-slate-500">พื้นที่บริการ: </span>
                        {branch.service_area}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <Link href={`/${branch.slug}`} className="flex-1 min-w-[180px]">
                        <Button
                          size="lg"
                          variant={isSky ? "sky" : "default"}
                          className="w-full"
                        >
                          เข้าหน้าหลัก & จองคิวสาขานี้
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                      </Link>
                      <a
                        href={branch.facebook_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Button size="lg" variant="outline">
                          <Facebook className="w-4 h-4 text-blue-400" />
                          Facebook
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                      </a>
                      <Link href={`/${branch.slug}/login`}>
                        <Button size="lg" variant="ghost" title="เข้าสู่ระบบผู้ดูแลสาขา">
                          <Lock className="w-4 h-4" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Technical Guide & Business Value */}
        <section className="border-y border-slate-800/80 bg-slate-900/35">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-2">
              <Badge variant="secondary">
                <Cpu className="w-3.5 h-3.5" />
                คู่มือเลือกประเภทแบตเตอรี่รถยนต์
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                เลือกเทคโนโลยีแบตเตอรี่ให้ตรงกับรถของคุณ
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-4">
              {[
                {
                  type: "SMF (กึ่งแห้ง/แห้ง)",
                  bestFor: "รถเก๋ง-รถกระบะทั่วไป (Toyota, Honda, Isuzu)",
                  highlight: "ไม่ต้องเติมน้ำกลั่น ราคาคุ้มค่า ดูแลง่าย",
                  cca: "400 - 750 CCA",
                },
                {
                  type: "EFB (Start-Stop)",
                  bestFor: "Mazda Skyactiv i-Stop, Almera Turbo, Swift",
                  highlight: "ชาร์จไฟกลับเร็ว ทนรอบสตาร์ทบ่อยกว่าแบตธรรมดา 2 เท่า",
                  cca: "550 - 700 CCA",
                },
                {
                  type: "AGM (ยุโรป/พรีเมียม)",
                  bestFor: "Mercedes-Benz, BMW, Audi, Volvo, Porsche",
                  highlight: "แผ่นใยแก้วดูดซับกรด จ่ายกระแส CCA สูง ปลอดภัยสูงสุด",
                  cca: "760 - 950 CCA",
                },
                {
                  type: "Hybrid Auxiliary",
                  bestFor: "Toyota Prius, Camry/Cross Hybrid, Lexus",
                  highlight: "มีท่อระบายก๊าซและรองรับเซ็นเซอร์อุณหภูมิในห้องโดยสาร",
                  cca: "350 - 450 CCA",
                },
              ].map((item) => (
                <Card key={item.type} className="bg-slate-950/75">
                  <CardContent className="p-5 space-y-2.5">
                    <Badge variant="default">{item.type}</Badge>
                    <div className="text-xs font-mono text-amber-300">{item.cca}</div>
                    <p className="text-sm font-medium text-white">{item.bestFor}</p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {item.highlight}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 4-Step Workflow */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <Badge variant="success">มาตรฐานการทำงานธนพัฒน์แบตเตอรี่</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              4 ขั้นตอนรวดเร็ว ตั้งแต่จองคิวจนสตาร์ทติดพร้อมเดินทาง
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: MapPin,
                title: "1. เลือกสาขา & รุ่นแบต",
                desc: "เข้าสาขาสุราษฎร์ธานี หรือ นวมินทร์ ตรวจสอบรุ่นรถและดูโมเดล 3D พร้อมราคาหลังเทิร์นชัดเจน",
              },
              {
                icon: BellRing,
                title: "2. จองคิวแจ้ง LINE & Telegram",
                desc: "ยืนยันการจองออนไลน์ ระบบส่งแจ้งเตือนตรงเข้า LINE OA สาขาและกลุ่ม Telegram ทีมช่างทันที",
              },
              {
                icon: Truck,
                title: "3. ช่างออกบริการพร้อมสำรองไฟ",
                desc: "ติดตั้งพร้อมระบบสำรองไฟเลี้ยงกล่อง ECU ไม่ให้หน้าจอ นาฬิกา หรือระบบความจำรถรีเซ็ต",
              },
              {
                icon: CheckCircle2,
                title: "4. เช็คไดชาร์จ & รับประกันศูนย์",
                desc: "ทดสอบแรงดันไดชาร์จและค่า CCA ด้วยเครื่องดิจิทัล พร้อมออกใบรับประกัน 12-18 เดือน",
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.title}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-semibold text-white">{step.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {step.desc}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

