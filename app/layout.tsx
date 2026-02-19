import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { TRPCProvider } from "@/lib/trpc/client";

const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "StokPintar — Manajemen Stok Bahan Baku UMKM",
    template: "%s | StokPintar",
  },
  description:
    "Sistem manajemen inventori bahan baku real-time untuk UMKM dengan notifikasi WhatsApp otomatis ketika stok menipis.",
  keywords: ["inventory", "stok bahan baku", "UMKM", "warung", "bakery", "manajemen stok"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={plusJakartaSans.className}>
        <TRPCProvider>
          {children}
          <Toaster richColors position="top-right" />
        </TRPCProvider>
      </body>
    </html>
  );
}
