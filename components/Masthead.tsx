import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import MobileNav from "./MobileNav";
import ProgressLine from "./ProgressLine";
import CommandPalette, { type PaletteItem } from "./CommandPalette";
import UserMenu from "./UserMenu";
import "./UserMenu.css";
import { quickCapture } from "@/app/actions";
import { site } from "@/lib/site";
import { getOwnerEmail } from "@/lib/auth";
import {
  getAllActions,
  getAllReferences,
  getAllStages,
  getAllTopics,
  getWidgets,
} from "@/lib/data";

export default async function Masthead({ isOwner }: { isOwner: boolean }) {
  // Indeks ringan untuk Command Palette (judul + tautan saja). Fetch di sini
  // memakai cache data yang sama dengan halaman (ISR 60 dtk) — tanpa payload
  // konten, jadi murah walau masthead dirender di semua rute.
  const [topics, references, stages, actions, widgets, email] = await Promise.all([
    getAllTopics(),
    getAllReferences(),
    getAllStages(),
    getAllActions(),
    getWidgets(),
    isOwner ? getOwnerEmail() : Promise.resolve(null),
  ]);

  // Ambil foto profil & nama dari widget Profile (jika ada)
  const profileWidget = widgets.find((w) => w.type === "Profile");
  const profilePhoto = profileWidget?.url || profileWidget?.iconUrl || undefined;
  const profileName = profileWidget
    ? (profileWidget.content.split(/\n|\s*\|\s*/)[0] || profileWidget.name)
    : undefined;

  const paletteItems: PaletteItem[] = [
    ...references.map((r): PaletteItem => ({
      kind: "reference",
      id: r.id,
      title: r.title,
      sub: `${r.type} · ${r.readStatus.toLowerCase()}`,
      href: `/reference/${r.id}`,
    })),
    ...stages.map((s): PaletteItem => ({
      kind: "project",
      id: s.id,
      title: `${s.sortOrder}. ${s.title}`,
      sub: s.status.toLowerCase(),
      href: `/stage/${s.id}`,
    })),
    ...topics.map((t): PaletteItem => ({
      kind: "area",
      id: t.id,
      title: t.name,
      sub: t.type.toLowerCase(),
      href: `/topic/${t.id}`,
    })),
    ...actions.map((a): PaletteItem => ({
      kind: "task",
      id: a.id,
      title: a.title,
      sub: a.status.toLowerCase(),
      href: "/tasks",
    })),
  ];

  return (
    <header className="masthead">
      <div className="wrap">
        <div className="masthead-row">
          <div className="brand">
            <Link href="/" aria-label="Home">
              <span className="brand-mark">{site.brandMark}</span>
            </Link>
            <Link href="/">
              <span className="brand-name">{site.brandName}</span>
            </Link>
          </div>
          <nav className="primary-nav">
            {/* ≤1024px: semua link disembunyikan, pindah ke panel hamburger (MobileNav) */}
            <Link href="/today" className="nav-key">Today</Link>
            <Link href="/#library">Library</Link>
            <Link href="/topic" className="nav-key">Areas</Link>
            <Link href="/tasks" className="nav-key">Work Board</Link>
            <Link href="/shelf" className="nav-key">Shelf</Link>
            <Link href="/edition" className="nav-key">Edition</Link>
            <Link href="/#series">Research Map</Link>
            <Link href="/#chapter">Read</Link>
            <Link href="/#discussion">Notes</Link>
            <CommandPalette items={paletteItems} onCaptureAction={quickCapture} isOwner={isOwner} />
            <ThemeToggle />
            <UserMenu
              isOwner={isOwner}
              profilePhoto={profilePhoto}
              profileName={profileName}
              email={email ?? undefined}
            />
            <MobileNav />
          </nav>
        </div>
      </div>
      <ProgressLine />
    </header>
  );
}
