import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import ToasterProvider from "@/components/ToasterProvider";

// Poppins: sans geometris yang umum dipakai website perusahaan Indonesia, tegas di ketebalan bold
const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Jobora: Job + Opportunity, info loker terbaru dari perusahaan",
    template: "%s | Jobora",
  },
  description:
    "Cari lowongan kerja terbaru dari berbagai perusahaan di Indonesia, atau pasang lowongan perusahaanmu secara gratis di Jobora.",
};

export const viewport: Viewport = {
  themeColor: "#034EAD",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={poppins.variable}>
      <body>
        <ToasterProvider />
        {children}
      </body>
    </html>
  );
}
