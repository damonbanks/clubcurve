import Link from "next/link";
import type { Metadata } from "next";
import {
  formatSessionDate,
  formatSessionTime,
} from "../../components/session-format";
import { listSessions } from "../../server/sessions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Practice sessions" };

export default async function SessionsPage() {
  const sessions = await listSessions();

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Practice sessions</h1>
          <p>Review imported practice sessions and shot counts.</p>
        </div>
        <Link className="button button-primary" href="/imports">
          Import CSV
        </Link>
      </div>

      {sessions.length === 0 ? (
        <section className="card empty-state" aria-labelledby="no-sessions">
          <h2 id="no-sessions">No sessions yet</h2>
          <p>Import a Square Golf CSV to view your first session.</p>
          <Link className="button button-primary" href="/imports">
            Import a session
          </Link>
        </section>
      ) : (
        <ul className="session-list" aria-label="Saved sessions">
          {sessions.map((session) => {
            const date = formatSessionDate(session.startedAt, session.timezone);
            return (
              <li key={session.id} className="card">
                <article className="session-row">
                  <div className="session-main">
                    <h2>
                      <Link href={`/sessions/${session.id}`}>{date}</Link>
                    </h2>
                    <p className="session-meta">
                      <time dateTime={session.startedAt}>
                        {formatSessionTime(session.startedAt, session.timezone)}
                      </time>
                      {session.location && <span>{session.location}</span>}
                      <span>{session.sourceName}</span>
                      {session.sourceMode && <span>{session.sourceMode}</span>}
                    </p>
                    <ul className="chip-list" aria-label="Clubs">
                      {session.clubs.map((club) => (
                        <li className="chip" key={club.id}>
                          {club.name}
                        </li>
                      ))}
                    </ul>
                    {session.notes && (
                      <p className="session-notes">{session.notes}</p>
                    )}
                  </div>
                  <div className="session-totals">
                    <strong>{session.shotCount}</strong>
                    <span>{session.shotCount === 1 ? "shot" : "shots"}</span>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
