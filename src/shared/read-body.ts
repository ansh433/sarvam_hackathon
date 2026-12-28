/** Stops reading as soon as the body is too big. Returns null then, so one upload can't fill the memory. */
export async function readBodyUpTo(request: Request, maxBytes: number): Promise<Buffer | null> {
  if (!request.body) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let byteCount = 0;
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    byteCount += chunk.length;
    if (byteCount > maxBytes) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
