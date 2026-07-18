---
name: /pushsemua
description: Skill untuk memicu proses deploy kode secara otomatis dengan git add, commit, pull, dan push ke branch master.
---

Saat pengguna mengetikkan perintah `/pushsemua`, Anda harus menjalankan prosedur sinkronisasi dan deploy ke GitHub.

Langkah-langkah yang harus dilakukan menggunakan tool `run_command`:

1. **Tentukan Pesan Commit**:
   - Jika pengguna memberikan teks tambahan setelah perintah `/pushsemua` (misal: `/pushsemua perbaikan UI header`), gunakan teks tersebut sebagai pesan commit.
   - Jika tidak ada teks tambahan, gunakan pesan default seperti "update dari asisten AI".

2. **Eksekusi Perintah Git**:
   Lakukan perintah berikut satu per satu secara berurutan:
   - `git add -A`
   - `git commit -m "<Pesan Commit>"`
   - `git pull origin master` (Pastikan ini dijalankan untuk mengambil update dari action bot Notion)
   - `git push origin master`

3. **Selesai**:
   Beritahu pengguna bahwa proses `push` telah berhasil, dan Vercel sekarang sedang melakukan *build* untuk versi terbaru aplikasi.
