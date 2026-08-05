import { useState } from "react";
import { ExternalLink, Loader2, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { Markdown } from "./Markdown";
import type { Source } from "@/lib/llm";

export interface UIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  followUps?: string[];
  streaming?: boolean;
}

export function SourceList({
  sources,
  onFollowUp,
}: {
  sources: Source[];
  onFollowUp: (q: string) => void;
}) {
  return (
    <div className="mt-4 space-y-2">
      <div className="flex flex-wrap gap-2">
        {sources.slice(0, 5).map((s, i) => {
          let host = "";
          try {
            host = new URL(s.url).hostname.replace(/^www\./, "");
          } catch {
            host = s.url;
          }
          return (
            <a
              key={i}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              <ExternalLink className="size-3 shrink-0" />
              <span className="truncate">{host}</span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

export function FollowUps({
  questions,
  onPick,
}: {
  questions: string[];
  onPick: (q: string) => void;
}) {
  if (!questions.length) return null;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {questions.map((q, i) => (
        <button
          key={i}
          onClick={() => onPick(q)}
          className="inline-flex items-center gap-1.5 rounded-full border border-muted-foreground/20 bg-background px-3 py-1.5 text-left text-xs text-foreground/80 transition-colors hover:border-primary hover:text-primary"
        >
          <MessageSquare className="size-3 shrink-0" />
          <span>{q}</span>
        </button>
      ))}
    </div>
  );
}

export function MessageBubble({
  msg,
  onFollowUp,
}: {
  msg: UIMessage;
  onFollowUp: (q: string) => void;
}) {
  if (msg.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-secondary px-4 py-2.5 text-sm leading-6">
          {msg.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="prose prose-neutral max-w-none dark:prose-invert prose-pre:overflow-x-auto">
        <Markdown content={msg.content} />
      </div>
      {msg.streaming && (
        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3 animate-spin" />
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-foreground/60" />
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-foreground/40 [animation-delay:150ms]" />
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-foreground/20 [animation-delay:300ms]" />
          </span>
        </div>
      )}
      {msg.sources && msg.sources.length > 0 && !msg.streaming && (
        <SourceList sources={msg.sources} onFollowUp={onFollowUp} />
      )}
      {msg.followUps && msg.followUps.length > 0 && !msg.streaming && (
        <FollowUps questions={msg.followUps} onPick={onFollowUp} />
      )}
    </div>
  );
}
