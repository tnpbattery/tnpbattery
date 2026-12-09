import type { Metadata } from "next";
import { Inter, Noto_Sans_Thai } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-noto-sans-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ธนพัฒน์แบตเตอรี่ (TanapatBattery) — ศูนย์บริการแบตเตอรี่รถยนต์ครบวงจร สุราษฎร์ธานี & นวมินทร์",
  description:
    "ธนพัฒน์แบตเตอรี่ จำหน่ายและติดตั้งแบตเตอรี่รถยนต์นอกสถานที่ด่วน เช็คไดชาร์จฟรี สำรองไฟทุกรุ่น มีบริการ 2 สาขา: สาขาสุราษฎร์ธานี และ สาขานวมินทร์ กรุงเทพฯ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${inter.variable} ${notoSansThai.variable}`}>
      <body className="antialiased selection:bg-amber-500/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}

