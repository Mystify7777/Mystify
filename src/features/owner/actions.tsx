"use client";

import { signIn, signOut } from "next-auth/react";
import { LogOut, RefreshCw } from "lucide-react";
import { useState } from "react";
import s from "./owner.module.css";

export function SignIn() {
  const [status, setStatus] = useState<"idle" | "waiting" | "error">("idle");
  return (
    <>
      <button
        className={s.primary}
        disabled={status === "waiting"}
        onClick={async () => {
          setStatus("waiting");
          try {
            await signIn("github", { callbackUrl: "/owner" });
          } catch {
            setStatus("error");
          }
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width="19"
          height="19"
          aria-hidden="true"
          fill="currentColor"
        >
          <path d="M12 .6a11.7 11.7 0 0 0-3.7 22.8c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.7-1.3-1.7-1.1-.8.1-.8.1-.8 1.2.1 1.8 1.3 1.8 1.3 1.1 1.9 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.4-1.3-5.4-5.8 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.2-3.1 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.6.3 2.8.2 3.1.8.8 1.2 1.9 1.2 3.2 0 4.5-2.8 5.5-5.4 5.8.5.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.7 11.7 0 0 0 12 .6Z" />
        </svg>
        {status === "waiting" ? "Connecting…" : "Continue with GitHub"}
      </button>
      {status === "error" && <p role="alert">Couldn’t connect. Try again.</p>}
    </>
  );
}

export function SignOut() {
  return (
    <button
      className={s.ghost}
      onClick={() => void signOut({ callbackUrl: "/owner" })}
    >
      <LogOut size={16} />
      Sign out
    </button>
  );
}

export function Refresh() {
  return (
    <button
      className={s.icon}
      aria-label="Refresh dashboard"
      title="Refresh dashboard"
      onClick={() => window.location.reload()}
    >
      <RefreshCw size={16} />
    </button>
  );
}
