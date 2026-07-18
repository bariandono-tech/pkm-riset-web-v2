"use server";

// Server Actions — satu-satunya jalur TULIS ke Notion dari UI.
//
// V2 Auth: setiap action WAJIB memanggil assertOwner() sebagai baris
// pertama — memastikan hanya pemilik yang sudah login (session Supabase
// aktif) yang bisa menulis ke Notion. Tanpa session → langsung ditolak.

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import {
  updateNotionActionStatus,
  updateNotionStageStatus,
  updateNotionReferenceRead,
  updateNotionReferenceHidden,
  updateNotionReferenceProgress,
  addNotionPageComment,
  createNotionQuickPage,
} from "@/lib/notion";
import { createClient } from "@/lib/supabase";
import type { ActionStatus, StageStatus } from "@/lib/types";

// ── Auth guard ──────────────────────────────────────────────
async function assertOwner(): Promise<void> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Unauthorized — sign in required.");
  }
}

const ALLOWED_STATUS: ActionStatus[] = ["To Do", "Doing", "Done"];
const ALLOWED_STAGE_STATUS: StageStatus[] = ["Planned", "Ongoing", "Done"];

export type MutationResult = { ok: true } | { ok: false; error: string };


/**
 * Ubah status satu Task di Notion (write-back Papan Kerja).
 * Mengembalikan hasil, bukan melempar, supaya klien mudah rollback + lapor.
 */
export async function setActionStatus(
  pageId: string,
  status: ActionStatus
): Promise<MutationResult> {
  await assertOwner();
  if (typeof pageId !== "string" || pageId.length < 10) {
    return { ok: false, error: "Invalid task ID." };
  }
  if (!ALLOWED_STATUS.includes(status)) {
    return { ok: false, error: "Unknown status." };
  }

  try {
    await updateNotionActionStatus(pageId, status);
  } catch (err) {
    console.error("setActionStatus gagal:", err);
    return { ok: false, error: "Failed to save to Notion. Try again." };
  }

  // Segarkan cache baca rute LAIN yang menampilkan status tugas (Beranda,
  // hub Area, halaman Tahap) agar fresh saat dikunjungi. Sengaja TIDAK
  // merevalidasi "/tasks": halaman ini sudah dijaga UI optimistik, dan
  // memaksanya fetch-ulang seluruh Notion tiap klik bikin aksi lambat 2–5
  // detik + memicu race saat klik beruntun.
  revalidatePath("/");
  revalidatePath("/topic/[id]", "page");
  revalidatePath("/stage/[id]", "page");
  return { ok: true };
}

/**
 * Ubah status satu Project/Stage di Notion. Dipakai kontrol status di halaman
 * detail tahap (`/stage/[id]`). Perubahan status memengaruhi warna node Peta
 * Riset, hub Area, dan tahap "berjalan" di Beranda.
 */
export async function setStageStatus(
  pageId: string,
  status: StageStatus
): Promise<MutationResult> {
  await assertOwner();
  if (typeof pageId !== "string" || pageId.length < 10) {
    return { ok: false, error: "Invalid stage ID." };
  }
  if (!ALLOWED_STAGE_STATUS.includes(status)) {
    return { ok: false, error: "Unknown status." };
  }

  try {
    await updateNotionStageStatus(pageId, status);
  } catch (err) {
    console.error("setStageStatus gagal:", err);
    return { ok: false, error: "Failed to save to Notion. Try again." };
  }

  // Segarkan rute LAIN yang menampilkan status tahap, termasuk halaman detail
  // `/stage/[id]` itu sendiri agar Research Flow statis menangkap perubahan
  // dari Research Map atau Lead Project.
  revalidatePath("/");
  revalidatePath("/stage/[id]", "page");
  revalidatePath("/topic/[id]", "page");
  return { ok: true };
}

const ALLOWED_PROGRESS = [25, 50, 75];

/**
 * Write-back progres baca otomatis: milestone scroll (25/50/75) dari halaman
 * referensi. Nilai dibatasi ketat ke milestone yang sah; guard "hanya naik"
 * ada di klien (ChapterReader tak mengirim milestone ≤ progres awal, dan
 * halaman tak memasang aksi ini untuk referensi Completed). Sengaja TANPA
 * revalidatePath: progres bukan data kritis lintas-halaman — biarkan ISR 60
 * dtk yang menyegarkan, supaya aksi tetap ringan saat dipicu scroll.
 */
export async function setReferenceProgress(
  referenceId: string,
  progress: number
): Promise<MutationResult> {
  await assertOwner();
  if (typeof referenceId !== "string" || referenceId.length < 10) {
    return { ok: false, error: "Invalid reference ID." };
  }
  if (!ALLOWED_PROGRESS.includes(progress)) {
    return { ok: false, error: "Invalid progress value." };
  }

  try {
    await updateNotionReferenceProgress(referenceId, progress);
  } catch (err) {
    console.error("setReferenceProgress gagal:", err);
    return { ok: false, error: "Failed to save to Notion. Try again." };
  }
  return { ok: true };
}

const MAX_TITLE_LENGTH = 200;

/**
 * Quick capture dari Command Palette: buat Note/Task baru di Notion dengan
 * judul dari input palette. Task baru muncul di Work Board — revalidasi
 * "/tasks" & "/today" supaya kunjungan berikutnya fresh. Note dibuat dengan
 * StudiOS ✅ sehingga (model opt-out di getNotionReferences) LANGSUNG tampil
 * di Perpustakaan — karena itu "/" ikut direvalidasi.
 * V2-3: task bisa membawa hasil parsing palette — `due` (tanggal ISO) dan
 * `projectId` (relasi) — divalidasi ketat di sini sebelum ke Notion.
 */
export async function quickCapture(
  target: "note" | "task",
  title: string,
  opts?: { due?: string; projectId?: string }
): Promise<MutationResult> {
  await assertOwner();
  if (target !== "note" && target !== "task") {
    return { ok: false, error: "Unknown capture target." };
  }
  const trimmed = typeof title === "string" ? title.trim() : "";
  if (!trimmed) {
    return { ok: false, error: "Title is empty." };
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return { ok: false, error: "Title is too long." };
  }
  const clean: { due?: string; projectId?: string } = {};
  if (target === "task" && opts) {
    if (opts.due !== undefined) {
      if (typeof opts.due !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(opts.due)) {
        return { ok: false, error: "Invalid due date." };
      }
      clean.due = opts.due;
    }
    if (opts.projectId !== undefined) {
      if (typeof opts.projectId !== "string" || opts.projectId.length < 10) {
        return { ok: false, error: "Invalid stage." };
      }
      clean.projectId = opts.projectId;
    }
  }

  try {
    await createNotionQuickPage(target, trimmed, clean);
  } catch (err) {
    console.error("quickCapture gagal:", err);
    return { ok: false, error: "Failed to save to Notion. Try again." };
  }

  if (target === "task") {
    revalidatePath("/tasks");
    revalidatePath("/today");
  } else {
    revalidatePath("/");
  }
  return { ok: true };
}

const MAX_COMMENT_LENGTH = 2000;

/**
 * Kirim catatan Marginalia sebagai komentar asli di halaman Notion
 * (stage/reference). Teks dibatasi panjangnya; tanpa revalidatePath —
 * komentar belum dibaca-balik oleh situs, jadi tak ada cache yang basi.
 */
export async function addPageComment(
  pageId: string,
  text: string
): Promise<MutationResult> {
  await assertOwner();
  if (typeof pageId !== "string" || pageId.length < 10) {
    return { ok: false, error: "Invalid page ID." };
  }
  const trimmed = typeof text === "string" ? text.trim() : "";
  if (!trimmed) {
    return { ok: false, error: "Note is empty." };
  }
  if (trimmed.length > MAX_COMMENT_LENGTH) {
    return { ok: false, error: "Note is too long for a Notion comment." };
  }

  try {
    await addNotionPageComment(pageId, trimmed);
  } catch (err) {
    console.error("addPageComment gagal:", err);
    return { ok: false, error: "Failed to save to Notion. Try again." };
  }
  return { ok: true };
}

/**
 * Tandai satu Reference selesai dibaca (Read Status = Completed di Notion).
 * Dipicu dari halaman baca `/reference/[id]` saat bacaan tuntas (auto di 80%
 * scroll ATAU tombol "Tandai selesai dibaca").
 */
export async function markReferenceRead(referenceId: string): Promise<MutationResult> {
  await assertOwner();
  if (typeof referenceId !== "string" || referenceId.length < 10) {
    return { ok: false, error: "Invalid reference ID." };
  }

  try {
    await updateNotionReferenceRead(referenceId);
  } catch (err) {
    console.error("markReferenceRead gagal:", err);
    return { ok: false, error: "Failed to save to Notion. Try again." };
  }

  // Segarkan rute lain yang menampilkan status baca (Perpustakaan di Beranda,
  // hub Area). Bukan "/reference/[id]" yang sedang dibuka — biar aksi ringan.
  revalidatePath("/");
  revalidatePath("/topic/[id]", "page");
  return { ok: true };
}

/**
 * Sembunyikan satu Reference dari situs: centang checkbox `Hidden` di Notion
 * (tombol "Hide from site" di halaman `/reference/[id]`). Item tersaring
 * keluar dari getNotionReferences — hilang dari Perpustakaan, Shelf, hub Area,
 * dan URL langsungnya jadi 404. Re-enable: hapus centang `Hidden` di Notion.
 */
export async function hideReference(referenceId: string): Promise<MutationResult> {
  await assertOwner();
  if (typeof referenceId !== "string" || referenceId.length < 10) {
    return { ok: false, error: "Invalid reference ID." };
  }

  try {
    await updateNotionReferenceHidden(referenceId);
  } catch (err) {
    console.error("hideReference gagal:", err);
    return { ok: false, error: "Failed to save to Notion. Try again." };
  }

  // Segarkan semua rute yang menampilkan daftar referensi + halaman detailnya
  // sendiri (supaya kunjungan berikutnya langsung notFound, bukan konten basi).
  revalidatePath("/");
  revalidatePath("/shelf");
  revalidatePath("/today");
  revalidatePath("/topic/[id]", "page");
  revalidatePath("/reference/[id]", "page");
  return { ok: true };
}
