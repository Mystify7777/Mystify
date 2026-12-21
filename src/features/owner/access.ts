import "server-only";
import { getServerSession } from "next-auth";
import {
  contactInbox,
  ownerReport,
  type Filters,
} from "@mystify/insights/dashboard";
import { ownerAuth, ownerSession } from "./auth";

// Keep the access check next to the dashboard read. Shell modes are public.
export async function readDashboard(filters: Filters, contacts?: Filters) {
  const options = ownerAuth();
  if (!options) return { state: "unconfigured" } as const;
  const session = await getServerSession(options);
  if (!ownerSession(session)) return { state: "locked" } as const;
  try {
    const report = await ownerReport(filters);
    const inbox = contacts
      ? await contactInbox(contacts.status, contacts.page).catch(() => null)
      : undefined;
    return { state: "ready", report, inbox } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
}
