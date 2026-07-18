"use client";

/** Tombol print — SATU-SATUNYA komponen client di halaman edition. */
export default function EditionPrintBtn() {
  return (
    <button
      className="edition-print"
      onClick={() => window.print()}
      aria-label="Print this edition"
    >
      Print this edition
    </button>
  );
}
