import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('es-AR').format(num)
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`
}

const PLATFORM_NAMES: Record<string, string> = { google: 'Google', meta: 'Meta', tiktok: 'TikTok' };

/** Stored enum value (IN_PROGRESS, active) to sentence case. */
export function formatLabel(value: string): string {
  const words = value.replace(/_/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function platformName(platform: string): string {
  return PLATFORM_NAMES[platform.toLowerCase()] ?? formatLabel(platform);
}

/** English dates. Date-only strings are UTC midnight, so format them in UTC to keep the day. */
export function formatDate(
  value: string,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' },
): string {
  const timeZone = /^\d{4}-\d{2}-\d{2}$/.test(value) ? 'UTC' : undefined;
  return new Date(value).toLocaleDateString('en-US', { timeZone, ...options });
}

/** An amount in the client's own currency (ISO code), to the cent. */
export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 2 }).format(amount);
}
