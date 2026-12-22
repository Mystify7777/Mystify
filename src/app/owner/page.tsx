import Link from "next/link";
import type { Metadata } from "next";
import { LockKeyhole, Orbit } from "lucide-react";
import { readDashboard } from "@/features/owner/access";
import { SignIn, SignOut, Refresh } from "@/features/owner/actions";
import { DashboardView } from "@/features/owner/dashboard-view";
import { filters } from "@/features/owner/model";
import s from "@/features/owner/owner.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Owner · Mystify Observatory",
  robots: { index: false, follow: false },
};

export default async function OwnerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const selection = filters(params);
  const result = await readDashboard(
    selection,
    process.env.CONTACT_DELIVERY === "inbox"
      ? filters({ page: params.contactPage, status: params.contactStatus })
      : undefined,
  );
  const authenticated =
    result.state === "ready" || result.state === "unavailable";

  return (
    <main className={s.owner}>
      <header className={s.header}>
        <div className={s.wrap}>
          <Link prefetch={false} href="/" className={s.brand}>
            <Orbit size={25} strokeWidth={1.6} /> Mystify{" "}
            <span>Observatory</span>
          </Link>
          <div className={s.tools}>
            <span className={s.private}>
              <LockKeyhole size={13} />
              Owner only
            </span>
            {authenticated && <SignOut />}
          </div>
        </div>
      </header>
      {result.state === "ready" ? (
        <DashboardView
          contacts={result.inbox}
          report={result.report}
          selection={selection}
        />
      ) : (
        <div className={s.gate}>
          <section className={s.signin}>
            <div className={s.dial} aria-hidden="true">
              <span />
              <LockKeyhole size={30} strokeWidth={1.5} />
            </div>
            <h1>{authenticated ? "Data unavailable" : "Owner dashboard"}</h1>
            {result.state === "unavailable" ? (
              <>
                <p>
                  The reporting database is unavailable. No figures have been
                  loaded.
                </p>
                <Refresh />
              </>
            ) : result.state === "unconfigured" ? (
              <p>
                Private access is locked. GitHub sign-in hasn’t been configured
                for this environment.
              </p>
            ) : (
              <>
                <p>
                  Sign in with the authorized GitHub account to view visitor
                  activity and feedback.
                </p>
                {params.error && (
                  <p role="alert">
                    Access denied or sign-in interrupted. Check your GitHub
                    account and try again.
                  </p>
                )}
                <SignIn />
              </>
            )}
            <Link prefetch={false} href="/" className={s.back}>
              Return to Observatory
            </Link>
          </section>
        </div>
      )}
    </main>
  );
}
