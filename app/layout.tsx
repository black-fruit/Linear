import type { Metadata } from "next";
import '@primer/primitives/dist/css/functional/themes/light.css'
import '@primer/css/dist/primer.css'
import "./globals.css";
import { Providers } from './providers'

export const metadata: Metadata = {
  title: "Linear - Postgres 管理平台",
  description: "企业级 Postgres 数据库管理 SaaS 平台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
