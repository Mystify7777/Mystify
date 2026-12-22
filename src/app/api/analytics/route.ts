import { ingest } from "@/features/insights/ingest";

export function POST(request: Request) {
  return ingest(request, "analytics");
}
