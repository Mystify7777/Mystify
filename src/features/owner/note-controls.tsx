"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Status } from "@mystify/insights/dashboard";
import { updateContact, updateFeedback } from "./update";
import s from "./owner.module.css";

export function NoteControls({
  id,
  status,
  contact = false,
}: {
  id: string;
  status: Status;
  contact?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  function change(next: Status) {
    setFailed(false);
    start(async () => {
      try {
        const save = contact ? updateContact : updateFeedback;
        if (await save(id, next)) {
          router.refresh();
          return;
        }
      } catch {
        /* Keep the current message visible for retry. */
      }
      setFailed(true);
    });
  }
  return (
    <div className={s.controls} aria-busy={pending}>
      <strong data-status={status}>{status}</strong>
      {(["unread", "reviewed", "archived"] as const)
        .filter((v) => v !== status)
        .map((v) => (
          <button key={v} disabled={pending} onClick={() => change(v)}>
            {v === "archived"
              ? "Archive"
              : (status === "archived" ? "Restore as " : "Mark ") + v}
          </button>
        ))}
      {failed && (
        <span role="alert">Couldn’t save. Check sign-in and retry.</span>
      )}
    </div>
  );
}
