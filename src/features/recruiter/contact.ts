export const CONTACT_LIMITS = {
  nameMax: 100,
  emailMax: 254,
  messageMin: 10,
  messageMax: 2000,
} as const;

export interface ContactInput {
  name: string;
  email: string;
  message: string;
  /** Honeypot. Real visitors never see or fill this field. */
  website?: string;
  submissionId?: string;
}

export type ContactField = "name" | "email" | "message";

export type ContactValidation =
  | { ok: true; value: Required<Pick<ContactInput, ContactField>> }
  | { ok: false; errors: Partial<Record<ContactField, string>> };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function isHoneypotTripped(input: unknown): boolean {
  if (typeof input !== "object" || input === null) return false;
  return asTrimmedString((input as Record<string, unknown>).website) !== "";
}

export function validateContactInput(input: unknown): ContactValidation {
  const source =
    typeof input === "object" && input !== null
      ? (input as Record<string, unknown>)
      : {};
  const name = asTrimmedString(source.name);
  const email = asTrimmedString(source.email);
  const message = asTrimmedString(source.message);
  const errors: Partial<Record<ContactField, string>> = {};

  if (name.length === 0) errors.name = "Please add your name.";
  else if (name.length > CONTACT_LIMITS.nameMax)
    errors.name = `Keep your name under ${CONTACT_LIMITS.nameMax} characters.`;

  if (email.length === 0) errors.email = "Please add an email address.";
  else if (email.length > CONTACT_LIMITS.emailMax || !EMAIL_PATTERN.test(email))
    errors.email = "That email address doesn't look right.";

  if (Array.from(message).length < CONTACT_LIMITS.messageMin)
    errors.message = `Please write at least ${CONTACT_LIMITS.messageMin} characters.`;
  else if (message.length > CONTACT_LIMITS.messageMax)
    errors.message = `Keep your message under ${CONTACT_LIMITS.messageMax} characters.`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, email, message } };
}

export type ContactSubmitResult =
  | { status: "sent" }
  | { status: "unavailable" }
  | { status: "rate_limited" }
  | { status: "invalid"; errors: Partial<Record<ContactField, string>> }
  | { status: "failed" };

/**
 * Client-side transport. Delivery lives behind /api/contact so the provider
 * can change without touching the UI. Failures are reported honestly; the
 * UI never pretends a message was sent.
 */
export async function submitContact(
  input: ContactInput,
  fetchImpl: typeof fetch = fetch,
): Promise<ContactSubmitResult> {
  try {
    const response = await fetchImpl("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    if (response.ok) return { status: "sent" };
    if (response.status === 503) return { status: "unavailable" };
    if (response.status === 429) return { status: "rate_limited" };
    if (response.status === 422) {
      const body = (await response.json().catch(() => null)) as {
        errors?: Partial<Record<ContactField, string>>;
      } | null;
      return { status: "invalid", errors: body?.errors ?? {} };
    }
    return { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}
