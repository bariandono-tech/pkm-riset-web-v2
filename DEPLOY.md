# Cara Deploy — Panduan untuk Pemula

Panduan singkat: setelah kamu (atau Claude) mengubah kode, apa yang harus dilakukan
supaya perubahan itu **tayang di situs live**.

## Ringkasan 10 detik

Aplikasi ini terhubung ke **Vercel lewat GitHub**. Aturannya cuma satu:

> **Setiap kali kode di-`push` ke GitHub (branch `master`), Vercel otomatis mem-build
> dan men-deploy versi baru ke situs live.**

Jadi "deploy" = **push ke GitHub**. Tidak ada tombol khusus yang harus ditekan.

---

## Alur normal setiap selesai mengubah sesuatu

Kerjakan 3 langkah ini di terminal (di folder `pkm-riset-web`), berurutan.

### 1. `commit` — menyimpan perubahan sebagai satu "paket"

```bash
git add -A
git commit -m "feat: tombol hide di halaman referensi"
```

- `git add -A` = tandai semua file yang berubah untuk disimpan.
- `git commit -m "..."` = bungkus jadi satu snapshot dengan catatan.

> ⚠️ **Teks di antara tanda kutip adalah CONTOH — ganti dengan penjelasanmu
> sendiri**, jangan di-copy-paste mentah. (Sudah dua kali ada commit di repo ini
> berjudul "tulis penjelasan singkat perubahannya di sini" 🙂.) Isinya bebas,
> singkat saja: apa yang berubah, mis. `"fix: warna heatmap dark mode"`.

> Kalau Claude yang mengerjakan, biasanya langkah commit sudah dia lakukan.
> Kamu tinggal lanjut ke langkah 2.

### 2. `pull` dulu — ambil perubahan dari GitHub (PENTING)

```bash
git pull origin master
```

**Kenapa wajib?** Repo ini punya robot (GitHub Action) yang otomatis meng-commit
pembaruan data Notion beberapa kali sehari ke GitHub. Kalau kamu langsung `push`
tanpa `pull`, GitHub akan **menolak** dengan pesan `! [rejected] ... (fetch first)`.

`git pull` menggabungkan pekerjaan robot itu ke komputermu dulu. Kalau kamu hanya
mengubah file kode, biasanya langsung selesai sendiri.

**TAPI**: robot menyentuh `data/snapshot.json` — dan file itu juga berubah di
komputermu setiap kali `npm run sync` dijalankan. Kalau dua-duanya berubah,
`git pull` akan berhenti dengan pesan **CONFLICT**. Itu **normal dan gampang
dibereskan sendiri** — lihat bagian "Kalau `git pull` menyebutkan CONFLICT"
di bawah, lalu kembali ke langkah 3.

### 3. `push` — kirim ke GitHub → Vercel deploy otomatis

```bash
git push origin master
```

Setelah ini, Vercel langsung mulai membangun versi baru. Selesai. 🎉

---

## Cara memastikan deploy berhasil

1. Buka **[vercel.com](https://vercel.com)** → masuk → pilih project **pkm-riset-web**.
2. Lihat tab **Deployments**. Deployment paling atas adalah yang barusan.
   - 🟡 **Building** — sedang diproses (biasanya 1–3 menit).
   - 🟢 **Ready** — sudah tayang di situs live.
   - 🔴 **Error** — gagal build; klik untuk baca log errornya.
3. Kalau hijau, buka alamat situsmu — perubahan sudah ada di sana.

---

## ⚠️ Satu hal yang sering bikin situs live "rusak": Environment Variables

Token Notion dan ID database ada di file **`.env.local`** di komputermu. File ini
**sengaja TIDAK dikirim ke GitHub** (demi keamanan — token itu rahasia). Artinya:

> Vercel **tidak tahu** isi `.env.local`. Kamu harus memasukkan variabel yang sama
> secara manual di dashboard Vercel, **satu kali saja**.

**Cara set (kalau situs live error "token undefined" atau data kosong):**

1. Vercel → project **pkm-riset-web** → **Settings** → **Environment Variables**.
2. Tambahkan satu per satu (nama harus persis sama seperti di `.env.local`):
   - `NOTION_TOKEN`
   - `NOTION_DB_NOTES`
   - `NOTION_DB_PROJECTS`
   - `NOTION_DB_TASKS`
   - `NOTION_DB_AREAS`
3. Pilih environment **Production** (dan Preview kalau mau).
4. Setelah menambah/mengubah variabel, **deploy ulang**: tab Deployments →
   deployment teratas → menu titik-tiga → **Redeploy**. (Perubahan env baru berlaku
   setelah redeploy, bukan langsung.)

> Kalau situs sudah pernah jalan normal, kemungkinan besar variabel ini **sudah
> di-set** dan kamu tidak perlu menyentuhnya lagi. Bagian ini untuk jaga-jaga.

---

## Kalau `git pull` menyebutkan "CONFLICT" — bereskan sendiri

Artinya kamu dan robot mengubah file yang sama. Cek dulu file mana yang bentrok:

```bash
git status
```

Cari baris **"both modified:"** (atau "Unmerged paths").

### Kasus A — yang bentrok cuma `data/snapshot.json` (hampir selalu ini)

File ini **aman dikorbankan**: isinya hasil generate `npm run sync` dan bisa
dibuat ulang kapan saja. Pakai versi punyamu (yang lebih cocok dengan kode
terbaru di komputermu), lalu selesaikan merge:

```bash
git checkout --ours data/snapshot.json
git add data/snapshot.json
git commit --no-edit
git push origin master
```

- `--ours` = "pakai versi punyaku, buang versi robot".
- `--no-edit` = pakai pesan merge otomatis, tak perlu mengetik apa-apa.

Selesai — deploy jalan seperti biasa. 🎉

### Kasus B — yang bentrok file kode (`.ts`, `.tsx`, `.css`, dll.)

Ini jarang dan lebih riskan. Jangan `push` dulu — minta bantuan Claude:
_"git pull-ku konflik di file X, tolong bereskan"_.

### Kalau panik / merasa salah langkah

```bash
git merge --abort
```

Ini **membatalkan** pull yang konflik dan mengembalikan semuanya seperti
sebelum `git pull` — tidak ada yang hilang, kamu bisa mulai lagi dari tenang.

---

## Contoh lengkap dari awal sampai akhir

```bash
# (setelah ada perubahan kode)
git add -A
git commit -m "feat: tambah tombol filter di halaman today"   # ← ganti pesannya!
git pull origin master      # ambil pekerjaan robot dulu
git push origin master      # kirim → Vercel deploy otomatis
```

Kalau `git pull` bilang CONFLICT di `data/snapshot.json`, sisipkan ini sebelum push:

```bash
git checkout --ours data/snapshot.json
git add data/snapshot.json
git commit --no-edit
```

Lalu cek Vercel → Deployments → tunggu jadi 🟢 **Ready**. Beres.

---

## Istilah singkat

| Istilah  | Artinya sederhana |
|----------|-------------------|
| commit   | Menyimpan perubahan jadi satu snapshot berlabel di komputer. |
| push     | Mengirim commit ke GitHub. Inilah yang memicu deploy. |
| pull     | Mengambil commit dari GitHub ke komputer. |
| deploy   | Vercel membangun & menayangkan versi baru situs (otomatis setelah push). |
| env var  | Rahasia/pengaturan (token Notion) yang disimpan di Vercel, bukan di kode. |
