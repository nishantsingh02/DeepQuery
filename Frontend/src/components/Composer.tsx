import { useEffect, useRef, useState } from "react";
import { ArrowUp, Square } from "lucide-react";
import { cn } from "@/lib/utils";

export function Composer({
  onSubmit,
  onStop,
  streaming,
  disabled,
}: {
  onSubmit: (text: string) => void;
  onStop: () => void;
  streaming: boolean;
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.style.height = "0px";
      ref.current.style.height = `${ref.current.scrollHeight}px`;
    }
  }, [value]);

  const send = () => {
    const text = value.trim();
    if (!text || streaming || disabled) return;
    onSubmit(text);
    setValue("");
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-4">
      <div className="rounded-2xl border bg-background shadow-sm focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
        <textarea
          ref={ref}
          rows={1}
          value={value}
          disabled={disabled}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Ask anything..."
          className="field-sizing-content max-h-40 w-full resize-none bg-transparent px-4 py-3 text-sm leading-6 outline-none placeholder:text-muted-foreground disabled:opacity-50"
        />
        <div className="flex items-center justify-between px-3 pb-2">
          <span className="px-1 text-[11px] text-muted-foreground">
            Enter to send · Shift+Enter for new line
          </span>
          <button
            onClick={streaming ? onStop : send}
            disabled={disabled && !streaming}
            aria-label={streaming ? "Stop generating" : "Send"}
            className={cn(
              "flex size-8 items-center justify-center rounded-full transition-colors",
              streaming
                ? "bg-muted text-foreground hover:bg-secondary"
                : "bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40",
            )}
          >
            {streaming ? <Square className="size-3.5 fill-current" /> : <ArrowUp className="size-4" />}
          </button>
        </div>
      </div>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">
        AI can make mistakes. Verify important information.
      </p>
    </div>
  );
}
