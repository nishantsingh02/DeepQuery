import { BACKEND_URL } from "./config";

export interface StreamCallbacks {
  onChunk?: (text: string) => void;
  onComplete?: () => void;
  onError?: (err: Error) => void;
}

/** POSTs to a backend endpoint and yields the raw text stream chunk by chunk. */
export async function streamAsk(
  path: string,
  body: Record<string, unknown>,
  token: string,
  cb: StreamCallbacks = {},
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed with status ${response.status}`);
  }

  if (!response.body) {
    throw new Error("No response body");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let full = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      full += chunk;
      cb.onChunk?.(chunk);
    }
  } catch (err) {
    cb.onError?.(err as Error);
    throw err;
  } finally {
    reader.releaseLock();
  }

  cb.onComplete?.();
  return full;
}
