// Identitas situs — diisi SEKALI oleh pemilik saat deploy, lewat env var.
// Tanpa env var, fallback ke identitas default sehingga dev/demo tetap jalan.
// Desain (layout, tipografi, struktur) tetap terkunci; hanya identitas yang bisa diganti.
export const site = {
  /** Logo teks di masthead (SITE_BRAND_MARK), mis. "R." */
  brandMark: process.env.NEXT_PUBLIC_SITE_BRAND_MARK ?? process.env.SITE_BRAND_MARK ?? "R.",
  /** Nama situs (SITE_BRAND_NAME): masthead, nameplate Sunday Edition, judul RSS, metadata */
  brandName: process.env.NEXT_PUBLIC_SITE_BRAND_NAME ?? process.env.SITE_BRAND_NAME ?? "Research",
};
