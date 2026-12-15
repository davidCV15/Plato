import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { AuthProvider } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "Plato · Gestión integral de restaurantes",
  description:
    "Administra mesas, pedidos, pagos y facturación de tu restaurante con control y datos reales.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">
        <AuthProvider>
          <SiteHeader />
          <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">{children}</main>
          <footer className="mx-auto w-full max-w-6xl px-4 pb-10 text-xs text-stone-500 sm:px-6">
            Plato · Gestión integral de restaurantes · MVP Fase 1
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
