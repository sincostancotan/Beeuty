import type { Metadata } from "next";
import { Geist, Outfit } from "next/font/google";
import "./globals.css";
import Nav from "./nav";
import Footer from "@/components/Footer";
import PointerFx from "@/components/PointerFx";

// Runs before first paint: light is the default, the saved choice wins.
const THEME_INIT = `try{var t=localStorage.getItem("beeuty.theme");document.documentElement.dataset.theme=t==="dark"?"dark":"light"}catch(e){document.documentElement.dataset.theme="light"}`;

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Outfit({ variable: "--font-display", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Beeuty",
  description: "Analisis kecocokan skincare berbasis aturan yang bisa ditelusuri ke sumbernya.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" data-theme="light" suppressHydrationWarning className={`${geistSans.variable} ${display.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <div className="bg-grid" aria-hidden />
        <PointerFx />
        <Nav />
        {children}
        <Footer />
      </body>
    </html>
  );
}
