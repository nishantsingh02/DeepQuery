import { LogOut, Plus, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SidebarConversation {
  id: string;
  title: string | null;
  slug: string;
}

export function Sidebar({
  open,
  onClose,
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onSignOut,
  userEmail,
}: {
  open: boolean;
  onClose: () => void;
  conversations: SidebarConversation[];
  activeId?: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onSignOut: () => void;
  userEmail?: string;
}) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[85vw] max-w-xs flex-col border-r bg-sidebar text-sidebar-foreground shadow-lg transition-transform duration-200 lg:w-72 lg:max-w-none lg:translate-x-0 lg:shadow-none",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-3 py-3 lg:px-4 lg:py-4">
          <button
            onClick={onNewChat}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
          >
            <Plus className="size-4" />
            New Chat
          </button>
          <button onClick={onClose} className="rounded-md p-1.5 hover:bg-accent lg:hidden">
            <X className="size-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 pb-4 lg:px-3">
          <p className="px-2 pb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            History
          </p>
          <ul className="space-y-1">
            {conversations.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => onSelect(c.id)}
                  className={cn(
                    "w-full truncate rounded-lg px-3 py-2.5 text-left text-sm transition-colors lg:py-2",
                    c.id === activeId
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-accent/60",
                  )}
                >
                  {c.title || "Untitled"}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t p-3">
          <div className="flex items-center gap-2 rounded-lg px-2 py-1.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {userEmail?.[0]?.toUpperCase() ?? "U"}
            </div>
            <span className="min-w-0 flex-1 truncate text-sm">{userEmail}</span>
            <button
              onClick={onSignOut}
              aria-label="Sign out"
              className="rounded-md p-1.5 hover:bg-accent"
            >
              <LogOut className="size-4" />
            </button>
          </div>
          <div className="mt-2 flex items-center gap-1.5 px-2 text-[11px] text-muted-foreground">
            <Sparkles className="size-3" />
            Deep Query · AI Search
          </div>
        </div>
      </aside>
    </>
  );
}
