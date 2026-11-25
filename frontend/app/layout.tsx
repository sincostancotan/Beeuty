import type { Metadata } from "next";
import { Geist, Outfit } from "next/font/google";
import "./globals.css";
import Nav from "./nav";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Outfit({ variable: "--font-display", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SkinMatch",
  description: "Analisis kecocokan skincare berbasis aturan yang bisa ditelusuri ke sumbernya.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geistSans.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Nav />
        {children}
      </body>
    </html>
  );
}
