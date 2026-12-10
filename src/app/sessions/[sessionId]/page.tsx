import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteSessionButton } from "@/components/delete-session-button";
import {
  formatSessionDate,
  formatSessionTime,
} from "../../../components/session-format";
import { getSession } from "../../../server/sessions";
import { confirmSessionDeletion } from "./actions";

export const dynamic = "force-dynamic";

export default async function SessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = await getSession(sessionId);
  if (!session) notFound();
  const date = formatSessionDate(session.startedAt, session.timezone);
  const time = formatSessionTime(session.startedAt, session.timezone);

  return (
    <>
      <Link href="/sessions" className="back-link">
        ‹ All sessions
      </Link>
      <div className="page-heading session-heading">
        <div>
          <h1>{date}</h1>
          <p className="session-meta">
            <time dateTime={session.startedAt}>{time}</time>
            {session.location && <span>{session.location}</span>}
            <span>{session.sourceName}</span>
            {session.sourceMode && <span>{session.sourceMode}</span>}
          </p>
        </div>
        <DeleteSessionButton
          sessionLabel={`${date} at ${time}`}
          deleteAction={confirmSessionDeletion.bind(null, session.id)}
        />
      </div>
      {session.notes && (
        <p className="session-notes detail-notes">{session.notes}</p>
      )}
      <section className="card chart-card" aria-labelledby="session-breakdown">
        <div className="section-heading">
          <h2 id="session-breakdown">Session summary</h2>
          <p>
            {session.shotCount} {session.shotCount === 1 ? "shot" : "shots"}
          </p>
        </div>
        <ul className="chip-list" aria-label="Clubs and shot counts">
          {session.clubs.map((club) => (
            <li className="chip" key={club.id}>
              {club.name} · {club.shotCount}
            </li>
          ))}
        </ul>
        <Link href="/" className="button button-primary">
          View performance
        </Link>
      </section>
    </>
  );
}
