import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { createClient } from "@/lib/supabase/client";
import { BACKEND_URL } from "@/lib/config";
import { parseLLMResponse } from "@/lib/llm";
import { streamAsk } from "@/lib/stream";
import { Sidebar, type SidebarConversation } from "@/components/Sidebar";
import { Composer } from "@/components/Composer";
import { MessageBubble, type UIMessage } from "@/components/Message";
import { Menu } from "lucide-react";

const supabase = createClient();

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>();
  const [loadingUser, setLoadingUser] = useState(true);

  const [conversations, setConversations] = useState<SidebarConversation[]>([]);
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const getToken = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      navigate("/auth");
      return null;
    }
    return session.access_token;
  }, [navigate]);

  useEffect(() => {
    (async () => {
      const t = await getToken();
      if (!t) return;
      setToken(t);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUserEmail(user?.email ?? undefined);
      setLoadingUser(false);

      const res = await fetch(`${BACKEND_URL}/conversations`, {
        headers: { Authorization: t },
      });
      if (res.ok) {
        const { conversations } = await res.json();
        setConversations(conversations ?? []);
      }
    })();
  }, [getToken]);

  const scrollToBottom = useCallback(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const loadConversation = useCallback(
    async (id: string) => {
      if (!token) return;
      const res = await fetch(`${BACKEND_URL}/conversation/${id}`, {
        headers: { Authorization: token },
      });
      if (!res.ok) return;
      const convo = await res.json();
      setConversationId(id);
      setMessages(
        (convo.messages ?? []).map((m: any) => ({
          id: m.id,
          role: m.role === "User" ? "user" : "assistant",
          content: m.content,
        })),
      );
      setSidebarOpen(false);
    },
    [token],
  );

  const refreshConversations = useCallback(async () => {
    if (!token) return;
    const res = await fetch(`${BACKEND_URL}/conversations`, {
      headers: { Authorization: token },
    });
    if (res.ok) {
      const { conversations } = await res.json();
      setConversations(conversations ?? []);
    }
  }, [token]);

  const sendMessage = useCallback(
    async (text: string, parentId?: string) => {
      if (!token || streaming) return;

      setStreaming(true);
      const userMsg: UIMessage = { id: uid(), role: "user", content: text };
      const assistantMsg: UIMessage = {
        id: uid(),
        role: "assistant",
        content: "",
        streaming: true,
      };
      setMessages((prev) => [...prev, userMsg, assistantMsg]);

      const abort = new AbortController();
      abortRef.current = abort;

      let accumulated = "";
      try {
        const full = await streamAsk(
          "/deepquery_ask",
          { query: text },
          token,
          {
            onChunk: (chunk) => {
              accumulated += chunk;
              const parsed = parseLLMResponse(accumulated);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsg.id
                    ? {
                        ...m,
                        content: parsed.answer,
                        sources: parsed.sources,
                        followUps: parsed.followUps,
                      }
                    : m,
                ),
              );
              scrollToBottom();
            },
          },
          abort.signal,
        );

        const parsed = parseLLMResponse(full);
        if (parsed.conversationId) setConversationId(parsed.conversationId);
      } catch (err: any) {
        console.error(err);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id ? { ...m, content: m.content || "Something went wrong." } : m,
          ),
        );
      } finally {
        abortRef.current = null;
        setStreaming(false);
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsg.id ? { ...m, streaming: false } : m)),
        );
        refreshConversations();
      }
    },
    [token, streaming, refreshConversations, scrollToBottom],
  );

  const sendFollowUp = useCallback(
    async (q: string) => {
      if (!token || streaming) return;
      if (!conversationId) {
        // no persisted conversation yet; ask fresh
        await sendMessage(q);
        return;
      }
      setStreaming(true);
      const userMsg: UIMessage = { id: uid(), role: "user", content: q };
      const assistantMsg: UIMessage = {
        id: uid(),
        role: "assistant",
        content: "",
        streaming: true,
      };
      setMessages((prev) => [...prev, userMsg, assistantMsg]);

      const abort = new AbortController();
      abortRef.current = abort;

      let accumulated = "";
      try {
        await streamAsk(
          "/deepquery_ask/follow_up",
          { conversationId, query: q },
          token,
          {
            onChunk: (chunk) => {
              accumulated += chunk;
              const parsed = parseLLMResponse(accumulated);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsg.id
                    ? {
                        ...m,
                        content: parsed.answer,
                        sources: parsed.sources,
                        followUps: parsed.followUps,
                      }
                    : m,
                ),
              );
              scrollToBottom();
            },
          },
          abort.signal,
        );
      } catch (err: any) {
        console.error(err);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id ? { ...m, content: m.content || "Something went wrong." } : m,
          ),
        );
      } finally {
        abortRef.current = null;
        setStreaming(false);
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsg.id ? { ...m, streaming: false } : m)),
        );
        refreshConversations();
      }
    },
    [token, streaming, conversationId, refreshConversations, scrollToBottom, sendMessage],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setStreaming(false);
    setMessages((prev) =>
      prev.map((m) => (m.streaming ? { ...m, streaming: false } : m)),
    );
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  }, [navigate]);

  if (loadingUser) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        conversations={conversations}
        activeId={conversationId}
        onSelect={loadConversation}
        onNewChat={() => {
          setConversationId(undefined);
          setMessages([]);
        }}
        onSignOut={signOut}
        userEmail={userEmail}
      />

      <main className="flex min-w-0 flex-1 flex-col lg:pl-72">
        <header className="flex min-h-12 items-center gap-3 px-3 py-2 lg:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
            className="rounded-md p-1.5 hover:bg-accent lg:hidden"
          >
            <Menu className="size-5" />
          </button>
          <div className="truncate text-sm font-medium">{conversationId ? "Conversation" : "New chat"}</div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-3 py-6 sm:px-6">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-3 px-4 py-20 text-center sm:py-24">
                <h1 className="text-2xl font-semibold tracking-tight">
                  Deep Query
                </h1>
                <p className="max-w-md text-sm text-muted-foreground">
                  Ask anything. I'll search the web and synthesize an answer with sources.
                </p>
              </div>
            )}
            {messages.map((m) => (
              <MessageBubble key={m.id} msg={m} onFollowUp={sendFollowUp} />
            ))}
          </div>
        </div>

        <Composer onSubmit={sendMessage} onStop={stop} streaming={streaming} />
      </main>
    </div>
  );
}
