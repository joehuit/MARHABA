import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MARHABA — Integriertes Handels- & E-Commerce-Ökosystem",
  description:
    "MARHABA verbindet Ihr lokales Windows-Kassensystem (POS), unabhängige Online-Shops und die sichere MARHABA Cloud in einem modernen Handelsökosystem.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
      <body className="min-h-screen antialiased selection:bg-[#38CAC8]/30 selection:text-[#0B1528]">
        {children}
      </body>
    </html>
  );
}
