export type BoundedBodyResult =
  | { ok: true; text: string }
  | { ok: false; reason: "too_large" | "unreadable" };

/**
 * Reads a request body while counting actual bytes. Stops reading (and cancels
 * the stream) as soon as the limit is exceeded, so an oversized or
 * length-lying body never has to be fully buffered. The Content-Length header
 * is only an early hint; it is never trusted as the limit.
 */
export async function readBodyWithLimit(
  request: Request,
  maxBytes: number,
): Promise<BoundedBodyResult> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, reason: "too_large" };
  }

  if (request.body === null) return { ok: true, text: "" };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  for (;;) {
    let chunk: ReadableStreamReadResult<Uint8Array>;
    try {
      chunk = await reader.read();
    } catch {
      // Client disconnected or the stream errored mid-read.
      return { ok: false, reason: "unreadable" };
    }

    const { done, value } = chunk;
    if (done) break;

    received += value.byteLength;
    if (received > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return { ok: false, reason: "too_large" };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, text: new TextDecoder().decode(bytes) };
}
