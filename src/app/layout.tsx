import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Estante PlayStation — O que vou jogar hoje?",
  description:
    "Sua estante pessoal de jogos PlayStation com capas em destaque, histórico da PSN e sorteador inteligente.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-[#FAF8FF] text-[#1E182E] antialiased selection:bg-violet-200 selection:text-violet-950">
        {children}
      </body>
    </html>
  );
}
