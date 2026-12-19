"use server";
import { getServerSession } from "next-auth";
import { setFeedbackStatus } from "@mystify/insights/dashboard";
import { ownerAuth, ownerSession } from "./auth";

export async function updateFeedback(id: string, status: string) {
  const options = ownerAuth();
  if (!options || !ownerSession(await getServerSession(options))) return false;
  if (
    typeof id !== "string" ||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id) ||
    (status !== "unread" && status !== "reviewed" && status !== "archived")
  )
    return false;
  try {
    return await setFeedbackStatus(id, status);
  } catch {
    return false;
  }
}
