import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import BottomNav from "@/components/BottomNav";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "ADHD Cal",
  description: "Your focus-friendly calendar and alarm companion",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-white text-gray-900`}
      >
        {/* Max-width container centred — looks good on desktop, native on 390px */}
        <div className="relative mx-auto flex min-h-screen max-w-[430px] flex-col">
          {/* Scrollable page content — padded so it doesn't hide behind the nav */}
          <main className="flex-1 overflow-y-auto pb-20">
            {children}
          </main>

          {/* Fixed bottom navigation */}
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
