import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/auth-context";
import { CurrencyProvider } from "@/context/currency-context";
import { AppLayoutShell } from "@/components/app-layout-shell";
import { CleanConsole } from "@/components/clean-console";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "UGC Marketplace | Plataforma para Criadores e Compradores",
  description: "Marketplace de itens UGC para Roblox. Compre e venda itens 3D exclusivos com segurança.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased light`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-slate-50 text-slate-900 antialiased selection:bg-indigo-500/20 selection:text-indigo-900"
      >
        <CleanConsole />
        <AuthProvider>
          <CurrencyProvider>
            <AppLayoutShell>{children}</AppLayoutShell>
          </CurrencyProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
