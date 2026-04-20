import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import React from "react";
import "./globals.css";
import BottomNav from "@/components/BottomNav";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: "Frocus",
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
        className={`${outfit.variable} font-sans antialiased text-slate-800 bg-slate-50 selection:bg-indigo-100`}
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
