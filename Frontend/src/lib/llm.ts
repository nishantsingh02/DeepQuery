export interface Source {
  url: string;
  title?: string;
}

export interface ParsedResult {
  /** Raw LLM text (everything before the <Sources> trailer). */
  raw: string;
  /** Markdown answer extracted from <ANSWER>...</ANSWER> (falls back to raw). */
  answer: string;
  /** Follow-up questions extracted from <FOLLOW_UPS>. */
  followUps: string[];
  /** Source URLs parsed from the <Sources>...</source> trailer. */
  sources: Source[];
  /** Conversation id echoed back by the backend after </source>. */
  conversationId?: string;
}

const ANSWER_RE = /<ANSWER>([\s\S]*?)<\/ANSWER>/i;

/**
 * Parses a (possibly still streaming) body of the response from
 * /deepquery_ask or /deepquery_ask/follow_up.
 *
 * The backend streams the LLM answer first, then appends a literal
 * "\n<Sources>\n" followed by a JSON array of `{ url }` objects and finally
 * "\n</source>\n". The LLM itself is instructed to wrap its reply in
 * <ANSWER>...</ANSWER> and <FOLLOW_UPS><question>...</question>...</FOLLOW_UPS>.
 *
 * Anything before `<Sources>` is treated as the answer text; anything between
 * `<Sources>` and `</source>` is parsed as JSON of source URLs.
 */
export function parseLLMResponse(text: string): ParsedResult {
  const sourcesIdx = text.indexOf("<Sources>");

  let raw = text;
  let sourcesRaw = "";
  if (sourcesIdx !== -1) {
    raw = text.slice(0, sourcesIdx);
    const endIdx = text.indexOf("</source>", sourcesIdx);
    sourcesRaw = text.slice(
      sourcesIdx + "<Sources>".length,
      endIdx === -1 ? undefined : endIdx,
    );
  }

  // Fall back to whole text while streaming (before <Sources> appears).
  raw = raw.trim();

  const answerMatch = raw.match(ANSWER_RE);
  const answer = answerMatch
    ? answerMatch[1]!.trim()
    : raw
        .replace(/<\/?ANSWER>/gi, "")
        .replace(/<FOLLOW_UPS>[\s\S]*/i, "")
        .trim();

  // Follow-ups
  const followUps: string[] = [];
  const followUpBlock = raw.match(/<FOLLOW_UPS>([\s\S]*?)<\/FOLLOW_UPS>/i);
  if (followUpBlock?.[1]) {
    const qRe = /<question>([\s\S]*?)<\/question>/gi;
    let m;
    while ((m = qRe.exec(followUpBlock[1])) !== null) {
      if (m[1]?.trim()) followUps.push(m[1].trim());
    }
  }

  // Sources
  let sources: Source[] = [];
  const trimmed = sourcesRaw.trim();
  if (trimmed) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        sources = parsed.map((s: any) => ({
          url: typeof s?.url === "string" ? s.url : String(s ?? ""),
          title: typeof s?.title === "string" ? s.title : undefined,
        }));
      }
    } catch {
      sources = [];
    }
  }

  // Conversation id echoed after the </source> trailer
  const convId = text.match(/<conversationId>\s*([\s\S]*?)\s*<\/conversationId>/i);

  return { raw, answer, followUps, sources, conversationId: convId?.[1]?.trim() };
}

/** Extract the human-facing answer from an <ANSWER>...</ANSWER> wrapper if present. */
export function extractAnswer(raw: string): string {
  const m = raw.match(ANSWER_RE);
  return m ? m[1]!.trim() : raw.trim();
}