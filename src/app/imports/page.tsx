import type { Metadata } from "next";
import { ImportQueue } from "../../components/import-queue";

export const metadata: Metadata = { title: "Import session" };

export default function ImportsPage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Import sessions</h1>
          <p>
            Upload Square Golf CSV exports and review each session before saving
            it.
          </p>
        </div>
      </div>
      <ImportQueue />
    </>
  );
}
