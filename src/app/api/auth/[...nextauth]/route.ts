import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { ownerAuth } from "@/features/owner/auth";

async function handler(
  req: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> },
) {
  const options = ownerAuth();
  if (!options)
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  return NextAuth(req, context, options);
}
export { handler as GET, handler as POST };
