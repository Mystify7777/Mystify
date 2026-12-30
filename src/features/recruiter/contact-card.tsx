"use client";

import { clientId } from "@/lib/client-id";
import { SocialIcon } from "@/components/shell/social-links";
import React, { useRef, useState, type FormEvent } from "react";
import {
  CONTACT_LIMITS,
  submitContact,
  validateContactInput,
  type ContactField,
} from "@/features/recruiter/contact";
import { RECRUITER_CONTACT } from "@/features/recruiter/recruiter-content";

type FormStatus =
  "idle" | "submitting" | "sent" | "unavailable" | "rate_limited" | "failed";

type FieldErrors = Partial<Record<ContactField, string>>;

const FIELD_ORDER: readonly ContactField[] = ["name", "email", "message"];

const FAILURE_MESSAGES: Partial<Record<FormStatus, string>> = {
  unavailable: "Message delivery isn't available right now.",
  rate_limited: "Too many messages were sent from this connection.",
  failed: "That didn't go through.",
};

const FIELD_CLASS =
  "mt-1 w-full rounded-xl border border-white/10 bg-observatory-surface px-3 py-2 text-base lg:text-sm text-observatory-ink placeholder:text-observatory-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber";

const LABEL_CLASS =
  "font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted";

const FORM_ID = "recruiter-contact-form";

export function RecruiterContactCard({
  compact = false,
  defaultOpen = false,
  delivery = "webhook",
}: {
  /** True where opening the card was already the visitor's request. */
  compact?: boolean;
  defaultOpen?: boolean;
  delivery?: "inbox" | "webhook" | null;
} = {}) {
  const retry = useRef<{ content: string; id: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errors, setErrors] = useState<FieldErrors>({});

  function showErrors(next: FieldErrors) {
    setErrors(next);
    const first = FIELD_ORDER.find((field) => next[field]);
    if (first) {
      (
        formRef.current?.elements.namedItem(first) as HTMLElement | null
      )?.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // aria-disabled keeps the button focusable, so guard re-entry here.
    if (status === "submitting") return;

    const data = new FormData(event.currentTarget);
    const input = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
      website: String(data.get("website") ?? ""),
    };

    const validation = validateContactInput(input);
    if (!validation.ok) {
      setStatus("idle");
      showErrors(validation.errors);
      return;
    }

    setErrors({});
    setStatus("submitting");
    const content = JSON.stringify(validation.value);
    if (delivery === "inbox" && retry.current?.content !== content)
      retry.current = { content, id: clientId() };
    const result = await submitContact({
      ...input,
      submissionId: retry.current?.id,
    });
    if (result.status === "sent") retry.current = null;

    if (result.status === "invalid") {
      setStatus("idle");
      showErrors(result.errors);
      return;
    }
    setStatus(result.status);
  }

  const failureMessage = FAILURE_MESSAGES[status];

  return (
    <section
      aria-labelledby="recruiter-contact-heading"
      className="rounded-observatory border border-white/10 bg-observatory-panel p-6 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            id="recruiter-contact-heading"
            className="text-xl font-medium text-observatory-ink"
          >
            {RECRUITER_CONTACT.headline}
          </h2>
          <p className="mt-1 text-xs text-observatory-muted">
            {delivery
              ? compact
                ? "Send a private message or use the links below."
                : RECRUITER_CONTACT.responseTime
              : "Message me on LinkedIn or explore my work on GitHub."}
          </p>
        </div>
        {delivery && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={FORM_ID}
            onClick={() => setOpen((current) => !current)}
            className="rounded-xl bg-observatory-amber px-4 py-2 font-mono text-xs text-black transition duration-observatory ease-observatory hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber"
          >
            {open ? "Hide form" : "Start Conversation"}
          </button>
        )}
      </div>

      {/* Always rendered so aria-controls resolves in both states; `hidden`
          removes it from layout, focus order and the accessibility tree, and
          keeps typed values if the visitor collapses and reopens it. */}
      {delivery && (
        <div id={FORM_ID} hidden={!open} className="mt-5">
          <p
            role="status"
            aria-live="polite"
            className="text-sm text-observatory-ink"
          >
            {status === "submitting"
              ? "Sending…"
              : status === "sent"
                ? compact
                  ? "Message sent."
                  : `Message sent. ${RECRUITER_CONTACT.responseTime}.`
                : null}
          </p>

          {status === "sent" ? null : (
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              noValidate
              className="space-y-4"
            >
              <div>
                <label htmlFor="contact-name" className={LABEL_CLASS}>
                  Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  maxLength={CONTACT_LIMITS.nameMax}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={
                    errors.name ? "contact-name-error" : undefined
                  }
                  className={FIELD_CLASS}
                />
                {errors.name ? (
                  <p
                    id="contact-name-error"
                    className="mt-1 text-xs text-observatory-amber"
                  >
                    {errors.name}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="contact-email" className={LABEL_CLASS}>
                  Email
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={CONTACT_LIMITS.emailMax}
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={
                    errors.email ? "contact-email-error" : undefined
                  }
                  className={FIELD_CLASS}
                />
                {errors.email ? (
                  <p
                    id="contact-email-error"
                    className="mt-1 text-xs text-observatory-amber"
                  >
                    {errors.email}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="contact-message" className={LABEL_CLASS}>
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  rows={compact ? 3 : 5}
                  maxLength={CONTACT_LIMITS.messageMax}
                  aria-invalid={errors.message ? true : undefined}
                  aria-describedby={
                    errors.message ? "contact-message-error" : undefined
                  }
                  className={FIELD_CLASS}
                />
                {errors.message ? (
                  <p
                    id="contact-message-error"
                    className="mt-1 text-xs text-observatory-amber"
                  >
                    {errors.message}
                  </p>
                ) : null}
              </div>

              {/* Honeypot: hidden from people and assistive tech. */}
              <div aria-hidden="true" className="hidden">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              {delivery === "inbox" && (
                <p className="text-xs leading-5 text-observatory-muted">
                  Your name, email and message go to my private inbox so I can
                  reply. Messages are kept for up to 90 days.
                </p>
              )}
              {failureMessage ? (
                <p role="alert" className="text-sm text-observatory-amber">
                  {failureMessage}{" "}
                  {status === "rate_limited"
                    ? "Wait before trying again, or reach me on LinkedIn or GitHub below."
                    : "You can try again, or reach me on LinkedIn or GitHub below."}
                </p>
              ) : null}

              <button
                type="submit"
                aria-disabled={status === "submitting"}
                className="rounded-xl border border-white/10 px-4 py-2 font-mono text-xs text-observatory-ink transition duration-observatory ease-observatory hover:bg-white/5 aria-disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber"
              >
                {compact && failureMessage ? "Try again" : "Send message"}
              </button>
            </form>
          )}
        </div>
      )}

      {compact && (failureMessage || !delivery) && (
        <label className="mt-4 block text-sm">
          LinkedIn profile URL
          <input
            type="text"
            readOnly
            value={
              RECRUITER_CONTACT.links.find((link) => link.id === "linkedin")
                ?.href
            }
            onFocus={(e) => e.target.select()}
            className={FIELD_CLASS}
          />
        </label>
      )}
      <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs text-observatory-muted">
        {RECRUITER_CONTACT.links.map((link) => (
          <a
            key={link.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 underline-offset-4 transition duration-observatory ease-observatory hover:text-observatory-ink hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber"
          >
            <SocialIcon id={link.id} />
            {link.label}
          </a>
        ))}
      </p>
    </section>
  );
}
