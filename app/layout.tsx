import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "恋语 — AI 陪伴",
  description: "创造属于你的陪伴者",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="h-screen overflow-hidden">{children}</body>
    </html>
  );
}
