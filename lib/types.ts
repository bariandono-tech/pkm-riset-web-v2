// Pemetaan entitas dari PARA Dashboard Notion:
//   Topic      ⇄ Areas/Resources [PARA]  (Type: Area/Resource)
//   Reference  ⇄ Notes [PARA]            (StudiOS ✅ ATAU URL terisi, non-Journal, Hidden ≠ ✅)
//   Stage      ⇄ Projects [PARA]         (Status: Planned/Ongoing/Done)
//   Action     ⇄ Tasks [PARA]            (Status: To Do/Doing/Done, relasi Project maks 1)
//   Reflection ⇄ Notes [PARA]            (Tags: Journal, relasi Project/Note)

export type ReadStatus = "Unread" | "In Progress" | "Completed";
export type StageStatus = "Planned" | "Ongoing" | "Done";
export type ActionStatus = "To Do" | "Doing" | "Done";
export type ReferenceType = "Journal" | "Book" | "Web Clip";
export type TargetType = "stage" | "reference";

export interface Topic {
  id: string;
  name: string;
  type: "Area" | "Resource";
  description: string;
}

export interface Reference {
  id: string;
  title: string;
  tagline: string; // bagian miring pada judul halaman baca
  description: string;
  type: ReferenceType;
  author: string;
  year: number;
  url?: string;
  readStatus: ReadStatus;
  readProgress: number; // 0–100
  topicIds: string[]; // relasi Notes.Area/Resource (banyak)
  addedDate: string; // ISO
  content: string; // Markdown
  // The Shelf (S1). Opsional & fail-soft:
  //   coverUrl   — page.cover Notion, atau gambar pertama isi catatan; kosong
  //                → fallback kain CSS di komponen buku.
  //   visibility — properti Multi-select "Visibility": properti apa yang tampil
  //                di bawah cover. Undefined/kosong → default Status + Tags.
  coverUrl?: string;
  visibility?: string[];
}

export interface Stage {
  id: string;
  title: string;
  subtitle: string; // bagian miring pada hero/judul baca
  status: StageStatus;
  description: string;
  // Relasi Projects.Area → Areas/Resources [PARA]. Opsional karena snapshot
  // lama belum punya field ini; lib/data.ts menormalkan jadi [] sehingga
  // konsumen boleh mengandalkan keberadaannya. Kosong = belum dipetakan.
  topicIds?: string[];
  posX: number;
  posY: number;
  labelBelow?: boolean;
  dependencyIds: string[]; // edge solid (wajib)
  recommendedIds: string[]; // edge putus-putus (disarankan)
  sortOrder: number;
  updatedDate: string; // ISO
  content: string; // Markdown
  // P2 — properti opsional Projects [PARA]. undefined bila propertinya belum
  // dibuat user di Notion; UI menyembunyikan yang kosong.
  deadline?: string; // ISO (properti Date "Deadline")
  startDate?: string; // ISO (properti Date "Start Date")
  endDate?: string; // ISO (properti Date "End Date")
  priority?: "P1" | "P2" | "P3"; // select "Priority"
  outcome?: string; // rich text "Outcome" — definition of done
}

export interface Action {
  id: string;
  title: string;
  status: ActionStatus;
  targetType: TargetType; // relasi Tasks.Project (maks 1 target)
  targetId: string;
  due?: string; // ISO
}

export interface Reflection {
  id: string;
  author: string;
  initials: string;
  badge?: string;
  targetType: TargetType;
  targetId: string;
  citeLabel?: string; // mis. "kutip §2"
  content: string;
  createdAt: string; // teks relatif, mis. "3 hari lalu"
  starred: boolean;
}

// The Deck (W1) — strip widget Notion-driven di bawah header. Dari database
// baru `Widgets [NaNOS]`, satu baris = satu widget. Kosmetik & fail-soft:
// tanpa env NOTION_DB_WIDGETS / DB belum dibuat → tak ada widget, deck hilang.
export type WidgetType = "Background" | "Clock" | "Profile" | "Callout" | "Calendar" | "Activity" | "Weather" | "Chart";

export interface Widget {
  id: string;
  name: string;
  type: WidgetType;
  enabled: boolean;
  order: number;
  content: string; // Callout: kutipan · Profile: "nama\ntagline"
  url?: string; // Profile: URL foto
  config: Record<string, string>; // opsi key=value dari properti Config
  html?: string; // Background: HTML interaktif dari body halaman (fence ```html)
  iconUrl?: string; // fallback foto Profile: cover/icon halaman Notion
}
