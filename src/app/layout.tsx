import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CCXP Autograph Tracker",
  description:
    "Planeje, pesquise e calcule o orçamento completo dos seus autógrafos de quadrinhos na CCXP.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased selection:bg-yellow-400 selection:text-zinc-950">
        {children}
      </body>
    </html>
  );
}
