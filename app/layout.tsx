import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Run Plan",
  description: "Training plan to Two Oceans and Comrades",
  appleWebApp: { capable: true, title: "Run Plan", statusBarStyle: "default" },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fff4f8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <Link href="/">🌸 Today</Link>
          <Link href="/plan">Plan</Link>
          <Link href="/settings">Settings</Link>
        </nav>
        <main className="main">{children}</main>
      </body>
    </html>
  );
}
