import "server-only";
import { getServerSession } from "next-auth";
import { ownerReport, type Filters } from "@mystify/insights/dashboard";
import { ownerAuth, ownerSession } from "./auth";

// Keep the access check next to the only private read. Shell modes are public.
export async function readDashboard(filters: Filters) {
  const options = ownerAuth();
  if (!options) return { state: "unconfigured" } as const;
  const session = await getServerSession(options);
  if (!ownerSession(session)) return { state: "locked" } as const;
  try {
    return { state: "ready", report: await ownerReport(filters) } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
}
