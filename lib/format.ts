const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function parseIsoDateParts(iso: string): { y: number; m: number; d: number } | null {
  const [y, m, d] = (iso ?? "").slice(0, 10).split("-").map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  return { y, m, d };
}

/** "2026-06-28" atau "2026-06-28T10:00:00.000Z" → "Jun 28" */
export function formatDateShort(iso: string): string {
  const parts = parseIsoDateParts(iso);
  if (!parts) return "—";
  return `${MONTHS_SHORT[parts.m - 1]} ${parts.d}`;
}

/** "2026-06" atau "2026-06-28" → "Jun 2026" */
export function formatMonthYear(iso: string): string {
  const parts = parseIsoDateParts(iso);
  if (!parts) return "—";
  return `${MONTHS_SHORT[parts.m - 1]} ${parts.y}`;
}

/** "2026-06-28" atau "2026-06-28T10:00:00.000Z" → "June 28, 2026" */
export function formatDateLong(iso: string): string {
  const parts = parseIsoDateParts(iso);
  if (!parts) return "—";
  return `${MONTHS_LONG[parts.m - 1]} ${parts.d}, ${parts.y}`;
}

/**
 * Estimasi menit baca dari teks markdown (≈220 kata/menit, minimal 1).
 * Dipakai untuk mengganti label progres/kata yang dulu hardcode palsu —
 * angka ini dihitung dari konten Notion asli halaman tersebut.
 */
export function readingMinutes(md: string): number {
  const words = md.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/**
 * Selisih hari kalender dari hari ini ke tanggal ISO (negatif = sudah lewat,
 * 0 = hari ini). Dipakai countdown deadline "D-{n}" pada The Docket.
 */
export function daysUntil(iso: string): number {
  const parts = parseIsoDateParts(iso);
  if (!parts) return 0;
  const target = new Date(parts.y, parts.m - 1, parts.d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** Label countdown gaya "D-day": `D-7` (7 hari lagi), `D-day`, `D+3` (lewat). */
export function deadlineLabel(iso: string): string {
  const d = daysUntil(iso);
  if (d === 0) return "D-day";
  return d > 0 ? `D-${d}` : `D+${-d}`;
}

const ROMAN_UNITS: [number, string][] = [
  [1000, "m"], [900, "cm"], [500, "d"], [400, "cd"],
  [100, "c"], [90, "xc"], [50, "l"], [40, "xl"],
  [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"],
];

/** 1 → "i." (penomoran item Perpustakaan, gaya Forge). Berlaku untuk n berapa pun. */
export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1) return `${n}.`;
  let rest = n;
  let out = "";
  for (const [value, symbol] of ROMAN_UNITS) {
    while (rest >= value) {
      out += symbol;
      rest -= value;
    }
  }
  return `${out}.`;
}

// ============================================================
// Helpers untuk The Sunday Edition
// ============================================================

/**
 * Hitung minggu ISO dari tanggal JS.
 * `editionNo` = jumlah minggu sejak reference tertua (addedDate) + 1.
 * Mengembalikan `{ isoWeek, start: Date, end: Date, editionNo }`.
 */
export function weekOf(date: Date, epochStart: Date): {
  isoWeek: string;
  start: Date;
  end: Date;
  editionNo: number;
} {
  // Week number ISO (1–53)
  const getIsoWeek = (d: Date) => {
    const Mon = 1;
    const base = new Date(d.getFullYear(), 0, 4); // nearest Thursday
    const diff = d.getTime() - base.getTime();
    const day = Math.floor(diff / 86_400_000);
    return Math.floor((day + 4) / 7);
  };

  // Senin sebagai awal minggu (offset dari Sunday=0)
  const dayOfWeek = date.getDay(); // 0=Sun, 1=Mon, ...
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(date);
  monday.setDate(date.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const isoWeek = `${date.getFullYear()}-W${String(getIsoWeek(date)).padStart(2, "0")}`;

  // editionNo: minggu sejak epochStart
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  const weeksDiff = Math.floor((monday.getTime() - epochStart.getTime()) / msPerWeek);
  const editionNo = Math.max(1, weeksDiff + 1);

  return { isoWeek, start: monday, end: sunday, editionNo };
}

/** Cek apakah ISO datetime string masuk dalam rentang Date start–end. */
export function inWeek(isoDateTime: string, start: Date, end: Date): boolean {
  if (!isoDateTime) return false;
  const d = new Date(isoDateTime);
  return d >= start && d <= end;
}

/** Konversi Date ke string ISO tanggal (yyyy-mm-dd), tanpa jam. */
export function toIsoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
