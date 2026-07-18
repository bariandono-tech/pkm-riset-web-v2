// Satu perintah: sync Notion -> commit -> push, kalau ada perubahan data.
//
// Ditulis sebagai script Node (bukan shell script) supaya sintaksnya sama
// persis dari PowerShell, cmd, atau bash — tak ada masalah "&&" vs ";".
//
// Jalankan:  npm run publish

import { spawnSync } from "node:child_process";

// Windows butuh shell:true HANYA untuk "npm" (sebenarnya npm.cmd, perlu resolve
// lewat cmd.exe). "git" adalah executable langsung (git.exe) di kedua platform —
// shell:true untuknya justru membuat cmd.exe memecah ulang argumen yang sudah
// di-array (mis. pesan commit multi-kata jadi terpotong per spasi). Jadi git
// SELALU shell:false, apa pun platformnya.
const isWindows = process.platform === "win32";

function run(cmd: string, args: string[]): { status: number; stdout: string } {
  const result = spawnSync(cmd, args, { encoding: "utf8", shell: false });
  const stdout = (result.stdout ?? "") + (result.stderr ?? "");
  return { status: result.status ?? 1, stdout };
}

function main() {
  console.log("1/4 — menarik data dari Notion...");
  const sync = spawnSync("npm", ["run", "sync"], { stdio: "inherit", shell: isWindows });
  if (sync.status !== 0) {
    console.error("❌ Sync gagal, berhenti (tidak commit/push apa pun).");
    process.exit(1);
  }

  console.log("\n2/4 — cek apakah ada perubahan data...");
  const diff = run("git", ["status", "--porcelain", "--", "data/snapshot.json"]);
  if (!diff.stdout.trim()) {
    console.log("✅ Tidak ada perubahan — data sudah sama dengan sebelumnya. Selesai, tidak perlu push.");
    return;
  }

  console.log("Perubahan terdeteksi di data/snapshot.json.");

  console.log("\n3/4 — commit...");
  run("git", ["add", "data/snapshot.json"]);
  const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
  const commit = run("git", ["commit", "-m", `sync: update data Notion (${stamp})`]);
  console.log(commit.stdout.trim());
  if (commit.status !== 0) {
    console.error("❌ Commit gagal, berhenti (tidak push).");
    process.exit(1);
  }

  console.log("\n4/4 — push ke GitHub...");
  const push = spawnSync("git", ["push"], { stdio: "inherit", shell: false });
  if (push.status !== 0) {
    console.error("❌ Push gagal — commit tetap tersimpan lokal, coba `git push` manual setelah ini beres.");
    process.exit(1);
  }

  console.log("\n✅ Selesai — data terbaru sudah di GitHub, Vercel akan auto-deploy dalam 1-2 menit.");
}

main();
