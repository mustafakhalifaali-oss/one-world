import MotionShell from "./components/motion-shell";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ONE WORLD MATRIX — One World. Every Service.",
  description: "A unified global matrix for services, opportunities and execution.",
  applicationName: "ONE WORLD MATRIX",
  keywords: [
    "global services",
    "international marketplace",
    "global opportunities",
    "AI orchestration",
    "ONE WORLD MATRIX"
  ]
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#070910"
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><MotionShell>{children}</MotionShell></body>
    </html>
  );
}
