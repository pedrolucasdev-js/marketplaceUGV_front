import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ThemeProvider } from "@/context/theme-context";
import { AuthProvider } from "@/context/auth-context";
import { CurrencyProvider } from "@/context/currency-context";
import { AppLayoutShell } from "@/components/app-layout-shell";
import { CleanConsole } from "@/components/clean-console";
import { ChatInboxProvider } from "@/components/seller/chat/chat-inbox";
import { JivoSync } from "@/components/jivo-sync";
import { UploadProgressPanel } from "@/components/upload-progress-panel";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Plataforma de Vendas de Itens Digitais e Modelos 3D",
  description: "Marketplace de modelos 3D e ativos digitais exclusivos. Compre e venda itens digitais com segurança e entrega imediata.",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const t = localStorage.getItem('ugc_marketplace_theme') || 'dark';
                document.documentElement.classList.remove('light', 'dark');
                document.documentElement.classList.add(t);
                document.documentElement.style.colorScheme = t;
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)] antialiased selection:bg-indigo-500/20 selection:text-indigo-900 transition-colors duration-200"
      >
        <CleanConsole />
        <ThemeProvider>
          <AuthProvider>
            <CurrencyProvider>
              <JivoSync />
              <ChatInboxProvider>
                <AppLayoutShell>{children}</AppLayoutShell>
              </ChatInboxProvider>
              <UploadProgressPanel />
            </CurrencyProvider>
          </AuthProvider>
        </ThemeProvider>

        {/* Configuração de Idioma em Português e Parâmetros Oficiais do JivoChat */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.jivo_config = {
                lang: 'pt',
                widget_id: 'AbhwPuwjgP'
              };
            `,
          }}
        />

        {/* Instância oficial do widget JivoChat para atendimento e suporte em tempo real */}
        <Script
          src="//code.jivosite.com/widget/AbhwPuwjgP"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
