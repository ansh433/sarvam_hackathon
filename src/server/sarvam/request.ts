import { REQUEST_TIMEOUT_MS, SARVAM_API_KEY, SARVAM_URL } from "./sarvam.config.ts";

export async function postToSarvam(path: string, body: Record<string, unknown> | FormData): Promise<Response> {
  const isForm = body instanceof FormData;
  const response = await fetch(SARVAM_URL + path, {
    method: "POST",
    headers: { "api-subscription-key": SARVAM_API_KEY, ...(isForm ? {} : { "content-type": "application/json" }) },
    body: isForm ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Sarvam ${path} answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
  return response;
}
