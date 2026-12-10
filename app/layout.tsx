import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const heebo = Heebo({ subsets: ["hebrew", "latin"], display: "swap" });

export const metadata: Metadata = {
  title: "להתקדם בלי להחמיר את הפציעה",
  description: "מאמן או בדיקה מבוססת AI עוברים על הטכניקה שלך משלוש זוויות, בהתאם לפציעה, ואומרים לך מה לשנות בסט הבא ואם להעלות משקל.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body className={heebo.className}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
