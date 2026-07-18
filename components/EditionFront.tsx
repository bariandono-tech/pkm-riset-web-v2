/**
 * EditionFront — komponen utama halaman /edition.
 * Server component murni: semua data sudah di-pass sebagai prop.
 *
 * RSS note: edisi BUKAN item feed — ia kompilasi dari konten yang sudah ada,
 * bukan konten baru. Menggunakannya sebagai item feed akan menduplikat
 * referensi/stage yang sudah ada di feed. Link ke /edition tetap ada
 * di Colophon, masthead, dan kaki Pulse.
 */
import Link from "next/link";
import { formatDateLong } from "@/lib/format";
import type { EditionData } from "@/lib/data";
import EditionPrintBtn from "./EditionPrintBtn";
import { site } from "@/lib/site";

interface Props {
  data: EditionData;
  printedAt: string; // ISO datetime string
}

export default function EditionFront({ data, printedAt }: Props) {
  const {
    editionNo,
    isoWeek,
    startDate,
    endDate,
    lead,
    newRefs,
    movements,
    ledger,
    numbers,
    marginalia,
  } = data;

  return (
    <main className="edition-page">
      {/* Kop koran */}
      <header className="edition-masthead">
        <h1 className="edition-nameplate">{site.brandName}</h1>
        <div className="edition-rule-double" aria-hidden="true">
          <span className="rule-thick" />
          <span className="rule-thin" />
        </div>
        <p className="edition-kicker">
          The Sunday Edition &middot; No. {editionNo} &middot; Week {isoWeek} &middot;{" "}
          {formatDateLong(startDate)}&ndash;{formatDateLong(endDate)}
        </p>
      </header>

      <div className="edition-body">
        {/* Lead story */}
        <section className="edition-lead" aria-label="Lead story">
          {lead ? (
            lead.kind === "stage" ? (
              <>
                <p className="edition-lead-label">Lead Story</p>
                <h1 className="edition-lead-title">{lead.title}</h1>
                <p className="edition-lead-deck">{lead.deck}</p>
                <p className="edition-lead-meta">
                  {lead.readingMin} min read
                  {lead.tasksTotal > 0 && (
                    <>
                      {" "}&middot; {lead.tasksDone}/{lead.tasksTotal} tasks
                    </>
                  )}
                </p>
              </>
            ) : (
              <>
                <p className="edition-lead-label">Lead Story</p>
                <h1 className="edition-lead-title">{lead.reference.title}</h1>
                <p className="edition-lead-deck">
                  {lead.reference.type} &middot; {lead.reference.author}
                  {lead.reference.year && `, ${lead.reference.year}`}
                </p>
                <p className="edition-lead-meta">{lead.reference.readStatus}</p>
              </>
            )
          ) : (
            <>
              <p className="edition-lead-label">Lead Story</p>
              <h1 className="edition-lead-title">A quiet week at the desk.</h1>
              <p className="edition-lead-deck">
                No stage completed, no ongoing stage, no new references added this week.
              </p>
            </>
          )}
        </section>

        {/* By the Numbers */}
        <aside className="edition-numbers" aria-label="By the numbers">
          <p className="edition-col-head">By the Numbers</p>
          <dl className="edition-stats">
            <div className="stat-row">
              <dt>References</dt>
              <dd>{numbers.refsCompleted}/{numbers.refsTotal} completed</dd>
            </div>
            <div className="stat-row">
              <dt>Stages</dt>
              <dd>{numbers.stagesDone}/{numbers.stagesTotal} done</dd>
            </div>
            <div className="stat-row">
              <dt>This week</dt>
              <dd>
                {numbers.weekActivity.reduce((s, d) => s + d.count, 0)} events
              </dd>
            </div>
          </dl>
          {/* Mini heatmap */}
          {numbers.weekActivity.length > 0 && (
            <div className="edition-heatmap" aria-label="7-day activity">
              {numbers.weekActivity.map((d) => (
                <div
                  key={d.date}
                  className={`e-heat-cell ${
                    d.count === 0 ? "" : d.count === 1 ? "e-heat-1" : d.count === 2 ? "e-heat-2" : "e-heat-3"
                  }`}
                  title={`${d.date}: ${d.count}`}
                />
              ))}
            </div>
          )}
        </aside>

        {/* Rule divider */}
        <hr className="edition-rule" />

        {/* Tiga rubrik kolom */}
        <div className="edition-columns">
          {/* New on the Desk */}
          <section className="edition-rubric" aria-label="New on the desk">
            <p className="edition-col-head">New on the Desk</p>
            {newRefs.length > 0 ? (
              <ul className="edition-ref-list">
                {newRefs.map(({ reference }) => (
                  <li key={reference.id} className="edition-ref-item">
                    <span className="edition-ref-title">
                      <Link href={`/reference/${reference.id}`}>{reference.title}</Link>
                    </span>
                    <span className="edition-ref-meta">
                      ({reference.type}) &middot; {reference.author}
                      {reference.year ? `, ${reference.year}` : ""}{" "}
                      &mdash; {reference.readStatus.toLowerCase()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="edition-empty">A quiet week at the desk.</p>
            )}
          </section>

          {/* Movements */}
          <section className="edition-rubric" aria-label="Movements">
            <p className="edition-col-head">Movements</p>
            {movements.length > 0 ? (
              <ul className="edition-mov-list">
                {movements.map(({ stage, stageNo, status }) => (
                  <li key={stage.id} className="edition-mov-item">
                    <span className="edition-mov-num">Stage {stageNo}</span>
                    <span className="edition-mov-title">{stage.title}</span>
                    <span className="edition-mov-status">{status}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="edition-empty">No movements this week.</p>
            )}
          </section>

          {/* The Ledger */}
          <section className="edition-rubric" aria-label="The ledger">
            <p className="edition-col-head">The Ledger</p>
            <dl className="edition-ledger-snapshot">
              <div className="ledger-cell">
                <dt>To Do</dt>
                <dd>{ledger.todo}</dd>
              </div>
              <div className="ledger-cell">
                <dt>Doing</dt>
                <dd>{ledger.doing}</dd>
              </div>
              <div className="ledger-cell">
                <dt>Done</dt>
                <dd>{ledger.done}</dd>
              </div>
            </dl>
            {ledger.dueThisWeek.length > 0 ? (
              <ul className="edition-due-list">
                {ledger.dueThisWeek.map(({ action, overdue }) => (
                  <li key={action.action.id} className={`edition-due-item${overdue ? " overdue" : ""}`}>
                    <span className="edition-due-title">{action.action.title}</span>
                    {action.target && (
                      <span className="edition-due-target">
                        <Link href={action.target.href}>{action.target.label}</Link>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="edition-empty">No tasks due this week.</p>
            )}
          </section>
        </div>

        {/* Marginalia — hilang bila kosong */}
        {marginalia.length > 0 && (
          <>
            <hr className="edition-rule" />
            <section className="edition-marginalia" aria-label="Marginalia of the week">
              <p className="edition-col-head">Marginalia of the Week</p>
              <ul className="edition-marg-list">
                {marginalia.map((c, i) => (
                  <li key={i} className="edition-marg-item">
                    <span className="edition-marg-avatar" aria-hidden="true">
                      {c.initials}
                    </span>
                    <div className="edition-marg-body">
                      <span className="edition-marg-author">{c.author}</span>
                      <span className="edition-marg-target"> on {c.targetTitle}</span>
                      <p className="edition-marg-text">{c.content}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        {/* Footer */}
        <footer className="edition-foot">
          <p>
            Compiled automatically from Notion &middot; printed{" "}
            {formatDateLong(printedAt)}
          </p>
          <p>
            <a href="/feed.xml">RSS Feed</a>
          </p>
        </footer>
      </div>

      {/* Tombol print */}
      <div className="edition-print-zone">
        <EditionPrintBtn />
      </div>
    </main>
  );
}
