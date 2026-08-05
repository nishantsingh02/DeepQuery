import { createClient } from "@/lib/supabase/client";
import { Github, Globe } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

const supabase = createClient();

export default function Auth() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate("/dashboard");
    });
  }, [navigate]);

  async function login(provider: "github" | "google") {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + "/dashboard" },
    });
    if (error) {
      console.error(error);
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Globe className="size-5" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Deep Query</h1>
          <p className="text-sm text-muted-foreground">
            Sign in to start searching.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => login("google")}
            disabled={loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50"
          >
            <svg className="size-4" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="currentColor"
                d="M12 5.04c1.62 0 3.06.56 4.2 1.65l3.12-3.12C17.45 1.8 14.97.75 12 .75 7.66.75 3.94 3.24 2.19 6.86l3.64 2.83C6.72 7.16 9.12 5.04 12 5.04Z"
              />
              <path
                fill="currentColor"
                d="M23.25 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.31a5.7 5.7 0 0 1-2.48 3.75v3.12h3.71c2.32-2.14 3.71-5.29 3.71-9.05Z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.3a6.72 6.72 0 0 1 0-4.62L2.2 6.85a11.22 11.22 0 0 0 0 10.3l3.64-2.85Z"
              />
              <path
                fill="currentColor"
                d="M12 23.25c3.03 0 5.56-1 7.42-2.72l-3.71-3.12c-1.03.7-2.36 1.1-3.71 1.1-2.88 0-5.28-2.12-5.82-4.92l-3.63 2.82c1.74 3.62 5.45 6.84 9.45 6.84Z"
              />
            </svg>
            Continue with Google
          </button>

          <button
            onClick={() => login("github")}
            disabled={loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50"
          >
            <Github className="size-4" />
            Continue with GitHub
          </button>
        </div>
      </div>
    </div>
  );
}
