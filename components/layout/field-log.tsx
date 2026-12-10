import Link from "next/link";
import type { ReactNode } from "react";
import { getAllNotes } from "@/lib/notes";
import { getAllExperiments } from "@/lib/experiments";
import { getGadgets } from "@/lib/gadgets";
import { getMembers } from "@/lib/members";
import ctfLog from "@/content/ctf-log.json";
import { RecordDate } from "@/components/reading/record-date";

function Ledger({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="field-ledger" aria-labelledby={id}>
      <h3 className="caps" id={id}>
        {title}
      </h3>
      {children}
    </section>
  );
}

const eventKey = (value: string) =>
  value.replace(/[‘’]/g, "'").trim().toLowerCase();

export async function FieldLog() {
  const [notes, operations, gadgets, members] = await Promise.all([
    getAllNotes(),
    getAllExperiments(),
    getGadgets(),
    getMembers(),
  ]);
  const published = operations.filter((operation) => !operation.draft);
  const recent = [
    ...notes
      .filter(({ draft }) => !draft)
      .map(({ title, slug, date }) => ({
        title,
        date,
        href: "/notes/" + encodeURIComponent(slug),
      })),
    ...published.map(({ title, slug, date }) => ({
      title,
      date,
      href: "/experiments/" + encodeURIComponent(slug),
    })),
    ...gadgets
      .filter(({ frontmatter }) => !frontmatter.draft)
      .map(({ slug, frontmatter }) => ({
        title: frontmatter.title,
        date: frontmatter.finished ?? frontmatter.started,
        href: "/projects/" + encodeURIComponent(slug),
      })),
  ]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 3);
  const events: { name: string; year: number; result?: string }[] = ctfLog;

  return (
    <aside className="field-log" aria-labelledby="field-log-heading">
      <h2 id="field-log-heading" className="caps">
        Field log
      </h2>
      <Ledger id="recent-records" title="Recent records">
        {recent.length ? (
          <ol>
            {recent.map(({ href, title, date }, index) => (
              <li key={href}>
                <span className="index-number" aria-hidden="true">
                  0{index + 1}
                </span>
                <Link href={href} scroll={false} className="folio-link">
                  {title}
                </Link>
                <span className="ledger-leader" aria-hidden="true" />
                <RecordDate iso={date} />
              </li>
            ))}
          </ol>
        ) : (
          <p>No entries logged yet.</p>
        )}
      </Ledger>
      <Ledger id="ctf-log" title="CTF log">
        <ul>
          {events.map(({ name, year, result }) => {
            const count = published.filter(
              ({ ctf }) => ctf && eventKey(ctf) === eventKey(name)
            ).length;
            return (
              <li key={name}>
                <span>
                  {name}
                  <span className="ledger-detail">
                    {" "}
                    {year}
                    {result && " · " + result}
                  </span>
                </span>
                <span className="ledger-leader" aria-hidden="true" />
                <span>
                  <span aria-hidden="true">{count || "–"}</span>
                  <span className="sr-only">{count} published writeups</span>
                </span>
              </li>
            );
          })}
        </ul>
      </Ledger>
      <Ledger id="member-log" title="Lab Members">
        <ul>
          <li>
            <Link href="/members" scroll={false} className="folio-link">
              Member count
            </Link>
            <span className="ledger-leader" aria-hidden="true" />
            <span>{members.length}</span>
          </li>
          {members.slice(0, 3).map(({ id, name }) => (
            <li key={id}>
              <Link href={`/members#member-${id}`} className="folio-link">
                {name}
              </Link>
              <span className="ledger-leader" aria-hidden="true" />
              <span>
                <span className="index-number" aria-hidden="true">
                  {id}
                </span>
                <span className="sr-only">Member {id}</span>
              </span>
            </li>
          ))}
        </ul>
      </Ledger>
    </aside>
  );
}
