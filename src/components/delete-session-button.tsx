"use client";

import { useActionState, useId, useRef } from "react";

export function DeleteSessionButton({
  sessionLabel,
  deleteAction,
}: {
  sessionLabel: string;
  deleteAction: () => Promise<string>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const description = useId();
  const [error, submit, pending] = useActionState(deleteAction, "");

  return (
    <>
      <button
        type="button"
        className="button button-danger"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        Delete session
      </button>
      <dialog
        ref={dialog}
        className="card session-delete-dialog"
        aria-labelledby={title}
        aria-describedby={description}
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        <form action={submit}>
          <h2 id={title}>Delete this session?</h2>
          <p id={description}>
            The {sessionLabel} session and all its shots will be removed. The
            original CSV archive will be kept.
          </p>
          {error && (
            <p className="notice notice-error" role="alert">
              {error}
            </p>
          )}
          <div className="session-delete-actions">
            <button
              type="button"
              className="button"
              disabled={pending}
              onClick={() => dialog.current?.close()}
              autoFocus
            >
              Cancel
            </button>
            <button
              type="submit"
              className="button button-danger"
              disabled={pending}
            >
              {pending ? "Deleting…" : "Delete session"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
