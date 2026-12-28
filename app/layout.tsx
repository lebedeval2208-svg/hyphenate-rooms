import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./journey.css";
import "./phone.css";
import RegisterServiceWorker from "./pwa";

export const metadata: Metadata = {
  title: "Rooms — Hyphenate",
  description: "A little space to do your best work. Find and reserve a room at Hyphenate.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Rooms", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fcfbf8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}<RegisterServiceWorker /></body>
    </html>
  );
}
