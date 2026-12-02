import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, LogOut } from "lucide-react";

const darkBtn =
  "inline-flex items-center gap-1.5 rounded-[3px] border border-white/40 px-3 py-1.5 text-sm text-[#f4efe6] transition hover:bg-white/10";
import { Button } from "@/components/ui/button";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { primeSharedEdits, pushSharedEdit } from "@/lib/shared-edits";

const PAGES = [
  { slug: "index", label: "Home" },
  { slug: "about", label: "About" },
  { slug: "service", label: "Treatments" },
  { slug: "appoinment", label: "Appointment" },
  { slug: "contact", label: "Contact" },
] as const;

const CONTENT_KEY = "site_local_content_v2";

type LocalContent = {
  langs: Record<string, Record<string, string>>;
  images: Record<string, string>;
};

function readContent(): LocalContent {
  if (typeof window === "undefined") return { langs: {}, images: {} };
  try {
    const raw = window.localStorage.getItem(CONTENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<LocalContent>) : null;
    return { langs: parsed?.langs ?? {}, images: parsed?.images ?? {} };
  } catch {
    return { langs: {}, images: {} };
  }
}

function writeContent(next: LocalContent): Promise<boolean> {
  window.localStorage.setItem(CONTENT_KEY, JSON.stringify(next));
  return pushSharedEdit(CONTENT_KEY, next);
}

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Teko:wght@500;600&display=swap" }],
    meta: [
      { title: "Admin Panel | Dr. Lama Ghassan" },
      { name: "description", content: "Manage Dr. Lama Ghassan website content, treatments and appointment requests." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Admin Panel | Dr. Lama Ghassan" },
      { property: "og:description", content: "Manage Dr. Lama Ghassan website content, treatments and appointment requests." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

type Status = { tone: "idle" | "busy" | "ok" | "error"; message: string };

function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // The sign-in cookie is httpOnly, so the server is asked who is signed in.
    fetch("/api/public/admin/session", { credentials: "same-origin" })
      .then(async (res) => {
        if (res.ok) await primeSharedEdits();
        setAuthed(res.ok);
      })
      .catch(() => setAuthed(false))
      .finally(() => setChecked(true));
  }, []);

  const [editing, setEditing] = useState<string | null>(null);
  const signOut = () => {
    fetch("/api/public/admin/session", { method: "DELETE", credentials: "same-origin" }).finally(
      () => {
        setAuthed(false);
        setEditing(null);
      },
    );
  };
  if (!checked) return null;
  if (!authed)
    return (
      <LoginScreen onSuccess={() => void primeSharedEdits().then(() => setAuthed(true))} />
    );
  if (editing)
    return <Editor initialPage={editing} onBack={() => setEditing(null)} onSignOut={signOut} />;
  return <AdminDashboard onEditPage={setEditing} onSignOut={signOut} />;
}

function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div lang="en" dir="ltr" className="flex min-h-dvh items-center justify-center bg-muted px-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          fetch("/api/public/admin/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ username: user.trim(), password }),
          })
            .then(async (res) => {
              const data = await res.json().catch(() => ({}));
              if (!res.ok) throw new Error(data.error || "Sign in failed. Please try again.");
              onSuccess();
            })
            .catch((err: Error) => setError(err.message))
            .finally(() => setBusy(false));
        }}
        className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-sm"
      >
        <h1 className="text-lg font-semibold text-card-foreground">Dr. Lama Ghassan Admin</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign in to manage the website.</p>

        <label className="mt-5 block text-xs font-medium text-muted-foreground">
          Username
          <input
            value={user}
            onChange={(e) => setUser(e.target.value)}
            autoComplete="username"
            className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </label>
        <label className="mt-3 block text-xs font-medium text-muted-foreground">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </label>

        {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}

        <Button type="submit" className="mt-5 w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
}

function Editor({ onSignOut, onBack, initialPage }: { onSignOut: () => void; onBack: () => void; initialPage: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [page, setPage] = useState<string>(initialPage);
  const [lang, setLang] = useState<string>("en");
  const [dirty, setDirty] = useState<Record<string, string>>({});
  // New photos wait here until "Save changes" so nothing goes live by itself.
  const [pendingImages, setPendingImages] = useState<Record<string, string>>({});
  const [frameNonce, setFrameNonce] = useState(0);
  const [status, setStatus] = useState<Status>({ tone: "idle", message: "" });
  const [, setImages] = useState<{ slot: string; url: string }[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingSlot = useRef<string | null>(null);

  const dirtyCount = useMemo(
    () => Object.keys(dirty).length + Object.keys(pendingImages).length,
    [dirty, pendingImages],
  );

  useEffect(() => {
    if (!dirtyCount) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyCount]);
  const frameSrc = `/${page}.html?edit=1&lang=${lang}`;

  const saveImage = useCallback(async (slot: string, file: File) => {
    if (file.size > 1_500_000) {
      setStatus({ tone: "error", message: "Image is too large (maximum 1.5 MB)." });
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the file."));
      reader.readAsDataURL(file);
    }).catch(() => "");
    if (!dataUrl) {
      setStatus({ tone: "error", message: "Could not read the image." });
      return;
    }
    setPendingImages((prev) => ({ ...prev, [slot]: dataUrl }));
    frameRef.current?.contentWindow?.postMessage(
      { source: "cms-admin", type: "image-saved", slot, url: dataUrl },
      "*",
    );
    setStatus({ tone: "idle", message: "Photo changed — press Save changes to publish it." });
  }, []);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const data = event.data;
      if (!data || data.source !== "cms-editor") return;
      if (data.type === "lang-changed" && typeof data.lang === "string") {
        setLang(data.lang);
        return;
      }
      if (data.type === "navigate" && typeof data.page === "string") {
        if (PAGES.some((p) => p.slug === data.page)) navigateRef.current(data.page);
        return;
      }
      if (data.type === "images" && Array.isArray(data.images)) {
        setImages(data.images);
        return;
      }
      if (data.type === "text") {
        setDirty((prev) => ({ ...prev, [data.key]: data.value }));
      } else if (data.type === "image" && data.file instanceof File) {
        void saveImage(data.slot, data.file);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [saveImage]);

  async function handleSave() {
    if (!dirtyCount) return;
    setStatus({ tone: "busy", message: "Saving…" });
    try {
      const current = readContent();
      const forLang = { ...(current.langs[lang] ?? {}) };
      for (const [key, value] of Object.entries(dirty)) forLang[key] = value;
      current.langs[lang] = forLang;
      current.images = { ...current.images, ...pendingImages };
      if (!(await writeContent(current))) throw new Error("save failed");
      setDirty({});
      setPendingImages({});
      setStatus({ tone: "ok", message: "Changes saved — live for every visitor." });
    } catch {
      setStatus({ tone: "error", message: "Could not save changes." });
    }
  }

  /** Throws away only the changes made since the last save. */
  function handleDiscard() {
    if (!dirtyCount) return;
    if (!window.confirm("Discard your unsaved changes?")) return;
    setDirty({});
    setPendingImages({});
    setStatus({ tone: "ok", message: "Unsaved changes discarded." });
    setFrameNonce((n) => n + 1);
  }

  function leave(go: () => void) {
    if (dirtyCount && !window.confirm("You have unsaved changes. Leave without saving?")) return;
    go();
  }

  const navigateRef = useRef<(page: string) => void>(() => {});
  navigateRef.current = (next: string) => switchTo({ page: next });

  function switchTo(next: { page?: string; lang?: string }) {
    if (dirtyCount && !window.confirm("You have unsaved changes. Continue without saving?")) return;
    setDirty({});
    setPendingImages({});
    if (next.page) setPage(next.page);
    if (next.lang) setLang(next.lang);
  }

  return (
    <div lang="en" dir="ltr" className="flex h-dvh min-h-0 flex-col bg-[#0b0a08]">
      <header className="sticky top-0 z-50 flex shrink-0 flex-wrap items-center gap-2.5 bg-[#17140f] px-4 py-3 text-[#f4efe6] shadow-[0_6px_20px_rgba(0,0,0,.25)]">
        <button type="button" onClick={() => leave(onBack)} className={darkBtn}>
          <ArrowLeft className="size-4" aria-hidden="true" /> Dashboard
        </button>
        <div className="mr-auto flex min-w-0 flex-col leading-tight">
          <span className="truncate text-sm">
            Editing:{" "}
            <select
              aria-label="Page to edit"
              value={page}
              onChange={(e) => switchTo({ page: e.target.value })}
              className="cursor-pointer bg-transparent font-bold text-[#f4efe6] outline-hidden [&>option]:text-black"
            >
              {PAGES.map((p) => (
                <option key={p.slug} value={p.slug}>{p.label}</option>
              ))}
            </select>
          </span>
          <small className="hidden text-xs opacity-65 md:inline">
            Click any text to type · click any photo to replace it
          </small>
        </div>
        {status.message ? (
          <span className={"text-xs " + (status.tone === "error" ? "text-red-400" : "text-[#c9a36a]")}>
            {status.message}
          </span>
        ) : null}
        <div className="flex overflow-hidden rounded-[3px] border border-white/40">
          {(
            [
              ["en", "English"],
              ["ar", "العربية"],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => switchTo({ lang: code })}
              className={"px-2.5 py-1 text-sm " + (lang === code ? "bg-[#c9a36a] text-[#17140f]" : "hover:bg-white/10")}
            >
              {label}
            </button>
          ))}
        </div>
        <a href={`/${page}.html`} target="_blank" rel="noreferrer" className={darkBtn}>
          View live
        </a>
        <button type="button" onClick={handleDiscard} disabled={!dirtyCount} className={darkBtn + " disabled:opacity-50"}>
          Discard
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!dirtyCount || status.tone === "busy"}
          className="rounded-[3px] bg-[#c9a36a] px-4 py-1.5 text-sm font-semibold text-[#17140f] transition hover:bg-[#d8b781] disabled:opacity-60"
        >
          {status.tone === "busy" ? "Saving…" : dirtyCount ? `Save changes •` : "Saved"}
        </button>
        <button type="button" onClick={() => leave(onSignOut)} className={darkBtn} aria-label="Sign out">
          <LogOut className="size-4" aria-hidden="true" />
        </button>
      </header>

      <iframe
        ref={frameRef}
        key={frameSrc + "#" + frameNonce}
        src={frameSrc}
        title="Dr. Lama Ghassan website preview"
        className="min-h-0 w-full flex-1 border-0 bg-background"
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file && pendingSlot.current) void saveImage(pendingSlot.current, file);
        }}
      />
    </div>
  );
}
