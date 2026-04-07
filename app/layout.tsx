import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SOLVEX IMOB API",
  description: "Backend API para SOLVEX IMOB - SaaS de IA para imobiliárias",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
