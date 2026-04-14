"use client";

import { useEffect, useState } from "react";
import { DEFAULT_PROPOSAL_PROMPT } from "@/lib/prompt";
import { supabase, PROMPT_SLOT } from "@/lib/supabase";

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>("");
  const [error, setError] = useState<string>("");

  const [prompt, setPrompt] = useState<string>(DEFAULT_PROPOSAL_PROMPT);
  const [promptOpen, setPromptOpen] = useState(false);
  const [savedToast, setSavedToast] = useState<string>("");
  const [syncStatus, setSyncStatus] = useState<"idle" | "loading" | "saving">("idle");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!supabase) return;
      setSyncStatus("loading");
      const { data, error } = await supabase
        .from("prompts")
        .select("body")
        .eq("name", PROMPT_SLOT)
        .maybeSingle();
      if (cancelled) return;
      if (!error && data?.body) setPrompt(data.body);
      setSyncStatus("idle");
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function savePrompt() {
    if (!supabase) {
      setSavedToast("Supabase 미설정");
      setTimeout(() => setSavedToast(""), 1500);
      return;
    }
    setSyncStatus("saving");
    const { error } = await supabase
      .from("prompts")
      .upsert({ name: PROMPT_SLOT, body: prompt, updated_at: new Date().toISOString() }, { onConflict: "name" });
    setSyncStatus("idle");
    if (error) {
      setSavedToast("저장 실패");
    } else {
      setSavedToast("SAVED");
    }
    setTimeout(() => setSavedToast(""), 1500);
  }

  async function resetPrompt() {
    setPrompt(DEFAULT_PROPOSAL_PROMPT);
    if (supabase) {
      await supabase
        .from("prompts")
        .upsert(
          { name: PROMPT_SLOT, body: DEFAULT_PROPOSAL_PROMPT, updated_at: new Date().toISOString() },
          { onConflict: "name" }
        );
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setResult("");
    setError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "생성 실패");
      } else {
        setResult(data.proposal);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  const isCustomPrompt = prompt.trim() !== DEFAULT_PROPOSAL_PROMPT.trim();

  return (
    <div className="relative flex flex-1 flex-col items-center overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-bg" aria-hidden />

      {/* Status bar */}
      <div className="z-10 mx-auto mt-3 flex w-full max-w-6xl items-center justify-between px-6 text-[10px] tracking-[0.3em] text-zinc-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="animate-pulse-dot inline-block h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
            SYSTEM · ONLINE
          </span>
          <span className="hidden sm:inline">MODEL · OPUS-4.6</span>
        </div>
        <div className="hidden items-center gap-4 sm:flex">
          <span>LAT · 24ms</span>
          <span>v0.1.0</span>
        </div>
      </div>

      {/* Top nav */}
      <header className="z-10 mx-auto mt-4 flex w-full max-w-6xl items-center justify-between px-6">
        <div className="flex items-center gap-2 text-sm tracking-widest text-zinc-300">
          <span className="inline-block h-2 w-2 rounded-full bg-zinc-200" />
          AI · PROPOSAL
        </div>
        <nav className="hidden items-center gap-6 text-xs tracking-widest text-zinc-400 sm:flex">
          <a className="hover:text-white" href="#generate">GENERATE</a>
          <a className="hover:text-white" href="#prompt">PROMPT</a>
          <a className="hover:text-white" href="#about">ABOUT</a>
        </nav>
        <button
          onClick={() => setPromptOpen((v) => !v)}
          className="glass rounded-full px-4 py-2 text-xs tracking-widest text-zinc-200 hover:text-white"
        >
          {promptOpen ? "CLOSE" : "PROMPT"}
        </button>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto mt-16 flex w-full max-w-6xl flex-col items-center gap-10 px-6 sm:mt-24">
        <div className="relative flex h-64 w-64 items-center justify-center sm:h-80 sm:w-80">
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(220,225,235,0.22),transparent_60%)] blur-2xl" />
          <div className="animate-spin-slow absolute inset-0">
            <svg viewBox="0 0 200 200" className="h-full w-full">
              <defs>
                <path
                  id="ring"
                  d="M100,100 m-86,0 a86,86 0 1,1 172,0 a86,86 0 1,1 -172,0"
                />
              </defs>
              <text fill="rgba(230,234,242,0.7)" fontSize="9" letterSpacing="6">
                <textPath href="#ring">
                  AI · PROPOSAL · GENERATOR · GLASS · MONOCHROME ·
                </textPath>
              </text>
            </svg>
          </div>
          <div className="glass-strong relative flex h-40 w-40 items-center justify-center rounded-full sm:h-48 sm:w-48">
            <div className="text-center">
              <div className="text-[10px] tracking-[0.3em] text-zinc-400">POWERED BY</div>
              <div className="mt-1 text-lg font-semibold tracking-wide text-zinc-100">
                Opus 4.6
              </div>
            </div>
          </div>
        </div>

        <div className="text-center">
          <h1 className="text-5xl font-bold tracking-tight text-zinc-50 sm:text-7xl">
            AI PROPOSAL
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-zinc-400 sm:text-base">
            URL 하나만 붙여넣으면, 당신의 제안서 양식에 맞춰 AI가 초안을 생성합니다.
          </p>
        </div>

        {/* Stat badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {[
            { k: "MODEL", v: "Opus 4.6" },
            { k: "AVG · GEN", v: "8.2s" },
            { k: "FORMAT", v: isCustomPrompt ? "Custom" : "Default" },
          ].map((b) => (
            <div
              key={b.k}
              className="glass flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] tracking-[0.25em] text-zinc-300"
            >
              <span className="text-zinc-500">{b.k}</span>
              <span className="h-3 w-px bg-white/10" />
              <span className="text-zinc-100">{b.v}</span>
            </div>
          ))}
        </div>

        {/* Input card */}
        <form
          id="generate"
          onSubmit={handleGenerate}
          className="glass noise relative w-full max-w-2xl rounded-2xl p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-3 rounded-xl bg-black/30 px-4 py-3 ring-1 ring-white/5">
              <span className="text-xs tracking-widest text-zinc-500">URL</span>
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/product"
                className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="glass-strong group rounded-xl px-5 py-3 text-sm font-medium tracking-wide text-zinc-50 transition-all hover:bg-white/20 disabled:opacity-60"
            >
              {loading ? "생성 중..." : "제안서 생성 →"}
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between px-1 text-[11px] tracking-widest">
            <button
              type="button"
              onClick={() => setPromptOpen((v) => !v)}
              className="text-zinc-400 hover:text-zinc-100"
            >
              {promptOpen ? "▾ 프롬프트 닫기" : "▸ 프롬프트 편집"}
              {isCustomPrompt && (
                <span className="ml-2 text-emerald-400/80">● CUSTOM</span>
              )}
            </button>
            {error && <span className="text-rose-400">! {error}</span>}
          </div>
        </form>

        {/* Prompt editor drawer */}
        {promptOpen && (
          <div
            id="prompt"
            className="glass noise relative w-full max-w-3xl rounded-2xl p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="text-xs tracking-widest text-zinc-300">
                SYSTEM · PROMPT
              </div>
              <div className="flex items-center gap-2">
                {syncStatus !== "idle" && (
                  <span className="text-[10px] tracking-widest text-zinc-400">
                    {syncStatus === "loading" ? "LOADING..." : "SAVING..."}
                  </span>
                )}
                {savedToast && (
                  <span className="text-[10px] tracking-widest text-emerald-400/80">
                    {savedToast}
                  </span>
                )}
                <button
                  type="button"
                  onClick={resetPrompt}
                  className="rounded-full border border-white/10 px-3 py-1 text-[10px] tracking-widest text-zinc-300 hover:bg-white/5"
                >
                  RESET
                </button>
                <button
                  type="button"
                  onClick={savePrompt}
                  className="glass-strong rounded-full px-3 py-1 text-[10px] tracking-widest text-zinc-50 hover:bg-white/20"
                >
                  SAVE
                </button>
              </div>
            </div>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              spellCheck={false}
              rows={14}
              className="w-full resize-y rounded-xl bg-black/40 p-4 font-mono text-[12.5px] leading-6 text-zinc-100 ring-1 ring-white/5 focus:outline-none focus:ring-white/15"
            />
            <p className="mt-2 px-1 text-[10px] tracking-widest text-zinc-500">
              Supabase에 저장 · 링크 공유 시 동일 프롬프트 사용 {isCustomPrompt ? "· CUSTOM" : "· DEFAULT"}
            </p>
          </div>
        )}

        {/* Result card */}
        <div className="glass noise relative w-full max-w-3xl rounded-2xl p-6 min-h-48">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-xs tracking-widest text-zinc-400">
              PROPOSAL · OUTPUT
            </div>
            <div className="flex gap-1.5">
              <span className="h-2 w-2 rounded-full bg-zinc-600" />
              <span className="h-2 w-2 rounded-full bg-zinc-700" />
              <span className="h-2 w-2 rounded-full bg-zinc-800" />
            </div>
          </div>
          {result ? (
            <pre className="whitespace-pre-wrap text-sm leading-6 text-zinc-200">
              {result}
            </pre>
          ) : (
            <div className="py-10 text-center text-sm text-zinc-500">
              {loading ? "생성 중..." : "생성된 제안서가 여기에 표시됩니다."}
            </div>
          )}
        </div>

        <footer className="mb-10 mt-8 text-[11px] tracking-widest text-zinc-600">
          GLASSMORPHISM · MONOCHROME · v0.1
        </footer>
      </section>
    </div>
  );
}
