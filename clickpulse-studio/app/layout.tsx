import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { getAiMode } from "@/lib/ai";

export const metadata: Metadata = {
  title: "ClickPulse Studio",
  description: "클릭 심리 기반 유튜브 썸네일·제목 CTR 스튜디오",
};

export const viewport: Viewport = { themeColor: "#07080c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const mode = getAiMode();
  return (
    <html lang="ko">
      <body className="min-h-screen antialiased">
        <Nav mode={mode} />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
