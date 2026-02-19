import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(value: number, unit?: string): string {
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 3,
  }).format(value);
  return unit ? `${formatted} ${unit}` : formatted;
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(date));
}

export function formatDateShort(date: string | Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(date));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function getStockStatus(
  currentStock: number,
  minimumStock: number
): "ok" | "low" | "critical" | "out" {
  if (currentStock === 0) return "out";
  if (currentStock <= minimumStock) return "critical";
  if (currentStock <= minimumStock * 1.5) return "low";
  return "ok";
}

export function getStockStatusColor(status: ReturnType<typeof getStockStatus>): string {
  switch (status) {
    case "ok":
      return "text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-950";
    case "low":
      return "text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-950";
    case "critical":
      return "text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950";
    case "out":
      return "text-gray-900 bg-gray-100 dark:text-gray-100 dark:bg-gray-800";
  }
}

export function getMovementTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    in: "Masuk",
    out: "Keluar",
    adjustment: "Penyesuaian",
    waste: "Sisa/Terbuang",
    return: "Retur",
  };
  return labels[type] ?? type;
}

export function getMovementTypeColor(type: string): string {
  const colors: Record<string, string> = {
    in: "text-green-700 bg-green-100 dark:text-green-400 dark:bg-green-950",
    out: "text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-950",
    adjustment: "text-blue-700 bg-blue-100 dark:text-blue-400 dark:bg-blue-950",
    waste: "text-orange-700 bg-orange-100 dark:text-orange-400 dark:bg-orange-950",
    return: "text-purple-700 bg-purple-100 dark:text-purple-400 dark:bg-purple-950",
  };
  return colors[type] ?? "text-gray-700 bg-gray-100";
}

export function getPOStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: "Draft",
    sent: "Terkirim",
    confirmed: "Dikonfirmasi",
    delivered: "Diterima",
    cancelled: "Dibatalkan",
  };
  return labels[status] ?? status;
}

export function getPOStatusColor(status: string): string {
  const colors: Record<string, string> = {
    draft: "text-gray-700 bg-gray-100 dark:text-gray-300 dark:bg-gray-800",
    sent: "text-blue-700 bg-blue-100 dark:text-blue-400 dark:bg-blue-950",
    confirmed: "text-teal-700 bg-teal-100 dark:text-teal-400 dark:bg-teal-950",
    delivered: "text-green-700 bg-green-100 dark:text-green-400 dark:bg-green-950",
    cancelled: "text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-950",
  };
  return colors[status] ?? "text-gray-700 bg-gray-100";
}
