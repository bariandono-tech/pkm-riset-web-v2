import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.join(__dirname),
  },
  experimental: {
    viewTransition: true,
  },
  // Izinkan akses dev server dari HP di WiFi yang sama (LAN). Tanpa ini, Next 16
  // memblokir resource dev (HMR/JS) untuk origin non-localhost, sehingga widget
  // client-side (Clock, Weather) tampil kosong di HP. Hanya berlaku saat `next
  // dev` — tak berpengaruh ke build/produksi (Vercel).
  allowedDevOrigins: ["192.168.100.17", "192.168.100.*"],
};

export default nextConfig;
