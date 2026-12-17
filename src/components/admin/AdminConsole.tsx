"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useElection2027 } from "@/components/Election2027Provider";
import { SourceLink } from "@/components/ui/SourceLink";
import { TbdBadge } from "@/components/ui/TbdBadge";
import { SITE_CONFIG } from "@/config/site";
import { fmtDate, fmtInt, fmtPct } from "@/lib/format";
import {
  PARTY_KEYS_2023,
  type Election2027Data,
  type PartyKey2023,
  type Pending2027Store,
  type PendingUpdateItem,
  type Poll2027Record,
  type Poll2027Status,
  type Ticket2027,
} from "@/types/election";

type AdminTab = "pending" | "polls" | "tickets" | "voterStats" | "importExport";

const STATUS_OPTIONS: Poll2027Status[] = ["Newly Dropped", "Verified", "Methodology Pending"];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function pollsToCsv(data: Election2027Data): string {
  const ticketIds = data.tickets.map((t) => t.id);
  const headers = [
    "id",
    "pollsterName",
    "publishDate",
    "dateAdded",
    "fieldDates",
    "sampleSize",
    "methodology",
    "marginOfError",
    "status",
    "undecidedPercentage",
    "sourceUrl",
    "headline",
    ...ticketIds,
  ];
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = data.polls.map((p) =>
    [
      p.id,
      p.pollsterName,
      p.publishDate,
      p.dateAdded,
      p.fieldDates,
      p.sampleSize,
      p.methodology,
      p.marginOfError ?? "",
      p.status,
      p.undecidedPercentage,
      p.sourceUrl,
      p.headline,
      ...ticketIds.map((id) => p.predictions[id] ?? 0),
    ]
      .map(esc)
      .join(","),
  );
  return [headers.join(","), ...rows].join("\n");
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQ = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === ",") {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function AdminConsole() {
  const { data, setData } = useElection2027();
  const [inputPass, setInputPass] = useState("");
  const [authError, setAuthError] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  const [tab, setTab] = useState<AdminTab>("pending");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [pendingStore, setPendingStore] = useState<Pending2027Store>({
    lastCheckedAt: null,
    items: [],
    dismissedUrls: [],
  });
  const [pendingDrafts, setPendingDrafts] = useState<
    Record<
      string,
      {
        pollsterName: string;
        sampleSize: string;
        methodology: string;
        undecidedPercentage: string;
        predictions: Record<string, string>;
      }
    >
  >({});

  // New poll form state
  const [pollsterName, setPollsterName] = useState("");
  const [publishDate, setPublishDate] = useState(todayIso());
  const [fieldDates, setFieldDates] = useState("");
  const [sampleSize, setSampleSize] = useState("2500");
  const [methodology, setMethodology] = useState("Phone (CATI)");
  const [marginOfError, setMarginOfError] = useState("2.0");
  const [status, setStatus] = useState<Poll2027Status>("Newly Dropped");
  const [sourceUrl, setSourceUrl] = useState("");
  const [undecided, setUndecided] = useState("5");
  const [headline, setHeadline] = useState("");
  const [predictions, setPredictions] = useState<Record<string, string>>({});

  // Voter stats form state
  const [regInput, setRegInput] = useState("");
  const [castInput, setCastInput] = useState("");
  const [validInput, setValidInput] = useState("");
  const [voterSource, setVoterSource] = useState("");

  // Tickets editor state
  const [ticketsDraft, setTicketsDraft] = useState<Ticket2027[]>(data.tickets);

  // Import text area
  const [importText, setImportText] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { authenticated: false }))
      .then((body: { authenticated?: boolean }) => {
        if (active) setUnlocked(Boolean(body.authenticated));
      })
      .catch(() => {
        if (active) setUnlocked(false);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    fetch("/api/admin/pending", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((store: Pending2027Store | null) => {
        if (store) setPendingStore(store);
      })
      .catch(() => {});
  }, [unlocked]);

  const getDraft = (item: PendingUpdateItem) => {
    return (
      pendingDrafts[item.id] ?? {
        pollsterName: item.pollsterOrSource,
        sampleSize: item.suggestedSampleSize ? String(item.suggestedSampleSize) : "1500",
        methodology: item.suggestedMethodology ?? "Survey (verified)",
        undecidedPercentage: "0",
        predictions: Object.fromEntries(data.tickets.map((t) => [t.id, ""])),
      }
    );
  };

  const updateDraft = (
    item: PendingUpdateItem,
    patch: Partial<{
      pollsterName: string;
      sampleSize: string;
      methodology: string;
      undecidedPercentage: string;
      predictions: Record<string, string>;
    }>,
  ) => {
    setPendingDrafts((prev) => ({
      ...prev,
      [item.id]: { ...getDraft(item), ...patch },
    }));
  };

  const handleApprovePending = async (item: PendingUpdateItem) => {
    setSaving(true);
    try {
      const draft = getDraft(item);
      const preds: Record<string, number> = {};
      for (const t of data.tickets) preds[t.id] = Number(draft.predictions[t.id] || 0);
      const res = await fetch("/api/admin/pending", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve",
          id: item.id,
          poll: {
            pollsterName: draft.pollsterName,
            publishDate: item.publishDate,
            fieldDates: item.publishDate,
            sampleSize: Number(draft.sampleSize) || 1000,
            methodology: draft.methodology,
            undecidedPercentage: Number(draft.undecidedPercentage) || 0,
            headline: item.title,
            predictions: preds,
          },
        }),
      });
      if (!res.ok) {
        const b = (await res.json().catch(() => ({}))) as { error?: string };
        showToast("err", b.error ?? "Approve failed.");
        return;
      }
      const out = (await res.json()) as { pending: Pending2027Store; election2027?: Election2027Data };
      setPendingStore(out.pending);
      if (out.election2027) setData(out.election2027);
      showToast("ok", `Approved and published "${draft.pollsterName}" to live 2027 polls.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDismissPending = async (item: PendingUpdateItem) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pending", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dismiss", id: item.id }),
      });
      if (res.ok) {
        const out = (await res.json()) as { pending: Pending2027Store };
        setPendingStore(out.pending);
        showToast("ok", "Dismissed pending update.");
      }
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    setRegInput(data.voterStats.totalRegisteredVoters != null ? String(data.voterStats.totalRegisteredVoters) : "");
    setCastInput(data.voterStats.totalVotesCast != null ? String(data.voterStats.totalVotesCast) : "");
    setValidInput(data.voterStats.validVotes != null ? String(data.voterStats.validVotes) : "");
    setVoterSource(data.voterStats.source ?? "");
    setTicketsDraft(data.tickets);
    setPredictions((prev) => {
      const next: Record<string, string> = {};
      for (const t of data.tickets) next[t.id] = prev[t.id] ?? "";
      return next;
    });
  }, [data]);

  const showToast = (kind: "ok" | "err", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4000);
  };

  const persist = async (next: Election2027Data, successMsg: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/election2027", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (res.status === 401) {
        setUnlocked(false);
        showToast("err", "Session expired. Please sign in again.");
        return false;
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        showToast("err", body.error ?? "Save failed");
        return false;
      }
      const saved = (await res.json()) as Election2027Data;
      setData(saved);
      showToast("ok", successMsg);
      return true;
    } catch (err) {
      showToast("err", `Network error: ${String(err)}`);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: inputPass }),
      });
      if (res.ok) {
        setInputPass("");
        setUnlocked(true);
      } else {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setAuthError(body.error ?? "Incorrect passcode. Try again.");
      }
    } catch {
      setAuthError("Unable to reach authentication server.");
    }
  };

  const handleLock = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" }).catch(() => {});
    setInputPass("");
    setUnlocked(false);
  };

  const handleAddPoll = async (e: FormEvent) => {
    e.preventDefault();
    if (!pollsterName.trim()) {
      showToast("err", "Pollster name is required.");
      return;
    }
    const preds: Record<string, number> = {};
    for (const t of data.tickets) {
      preds[t.id] = Number(predictions[t.id] || 0);
    }
    const newPoll: Poll2027Record = {
      id: `p27-${Date.now()}`,
      pollsterName: pollsterName.trim(),
      publishDate: publishDate || todayIso(),
      dateAdded: todayIso(),
      fieldDates: fieldDates.trim() || publishDate,
      sampleSize: Math.max(100, Number(sampleSize) || 2000),
      methodology: methodology.trim() || "Phone (CATI)",
      marginOfError: marginOfError ? Number(marginOfError) : undefined,
      sourceUrl: sourceUrl.trim(),
      status,
      undecidedPercentage: Math.max(0, Number(undecided) || 0),
      headline: headline.trim() || `${pollsterName.trim()} releases latest 2027 presidential survey.`,
      predictions: preds,
    };
    const next: Election2027Data = { ...data, polls: [newPoll, ...data.polls] };
    const ok = await persist(next, `Logged poll from ${newPoll.pollsterName} and updated live averages.`);
    if (ok) {
      setPollsterName("");
      setFieldDates("");
      setSourceUrl("");
      setHeadline("");
      setPredictions(Object.fromEntries(data.tickets.map((t) => [t.id, ""])));
    }
  };

  const handleDeletePoll = async (id: string) => {
    const next: Election2027Data = { ...data, polls: data.polls.filter((p) => p.id !== id) };
    await persist(next, "Poll removed.");
  };

  const handlePollStatus = async (id: string, nextStatus: Poll2027Status) => {
    const next: Election2027Data = {
      ...data,
      polls: data.polls.map((p) => (p.id === id ? { ...p, status: nextStatus } : p)),
    };
    await persist(next, `Status updated to ${nextStatus}.`);
  };

  const handleSaveVoterStats = async (e: FormEvent) => {
    e.preventDefault();
    const reg = regInput.trim() === "" ? null : Number(regInput.replace(/,/g, ""));
    const cast = castInput.trim() === "" ? null : Number(castInput.replace(/,/g, ""));
    const valid = validInput.trim() === "" ? null : Number(validInput.replace(/,/g, ""));
    if ((reg != null && Number.isNaN(reg)) || (cast != null && Number.isNaN(cast))) {
      showToast("err", "Enter valid numbers or leave blank for TBD.");
      return;
    }
    const next: Election2027Data = {
      ...data,
      voterStats: {
        totalRegisteredVoters: reg,
        totalVotesCast: cast,
        uncastMargin: reg != null && cast != null ? reg - cast : null,
        validVotes: valid,
        lastUpdated: todayIso(),
        source: voterSource.trim() || "INEC official release",
      },
    };
    await persist(next, "2027 INEC voter stats updated — live cards refreshed.");
  };

  const handleResetVoterTbd = async () => {
    const next: Election2027Data = {
      ...data,
      voterStats: {
        totalRegisteredVoters: null,
        totalVotesCast: null,
        uncastMargin: null,
        validVotes: null,
        lastUpdated: null,
        source: "Awaiting INEC release",
      },
    };
    await persist(next, "2027 voter stats reset to ⏳ TBD.");
  };

  const updateTicketField = <K extends keyof Ticket2027>(index: number, key: K, val: Ticket2027[K]) => {
    setTicketsDraft((prev) => prev.map((t, i) => (i === index ? { ...t, [key]: val } : t)));
  };

  const toggleBaselineKey = (index: number, key: PartyKey2023) => {
    setTicketsDraft((prev) =>
      prev.map((t, i) => {
        if (i !== index) return t;
        const cur = new Set(t.baseline2023CombinedKeys ?? []);
        if (cur.has(key)) cur.delete(key);
        else cur.add(key);
        return { ...t, baseline2023CombinedKeys: Array.from(cur) };
      }),
    );
  };

  const addBlankTicket = () => {
    const id = `PARTY_${ticketsDraft.length + 1}`;
    setTicketsDraft((prev) => [
      ...prev,
      {
        id,
        partyCode: "NEW",
        partyName: "New Party / Coalition",
        presidentialCandidate: "Candidate Name",
        shortLabel: "Candidate",
        color: "#008751",
        tint: "#e4f4ea",
        baseline2023CombinedKeys: [],
      },
    ]);
  };

  const handleSaveTickets = async () => {
    if (ticketsDraft.length === 0) {
      showToast("err", "Keep at least one ticket.");
      return;
    }
    const next: Election2027Data = { ...data, tickets: ticketsDraft };
    await persist(next, "2027 party tickets saved.");
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImportText(String(reader.result ?? ""));
    reader.readAsText(file);
  };

  const handleImportJson = async () => {
    try {
      const parsed = JSON.parse(importText) as Election2027Data;
      if (!parsed.tickets || !parsed.polls || !parsed.voterStats) {
        showToast("err", "JSON must contain voterStats, tickets, and polls.");
        return;
      }
      await persist(parsed, "Imported full election2027Data.json.");
    } catch (err) {
      showToast("err", `Invalid JSON: ${String(err)}`);
    }
  };

  const handleImportCsvPolls = async () => {
    const lines = importText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      showToast("err", "CSV needs a header row and at least one poll row.");
      return;
    }
    const headers = parseCsvLine(lines[0]);
    const idx = (name: string) => headers.findIndex((h) => h.toLowerCase() === name.toLowerCase());
    const ticketIds = data.tickets.map((t) => t.id);

    const added: Poll2027Record[] = [];
    for (let r = 1; r < lines.length; r++) {
      const cols = parseCsvLine(lines[r]);
      const get = (name: string) => {
        const i = idx(name);
        return i >= 0 ? cols[i] ?? "" : "";
      };
      const name = get("pollsterName");
      if (!name) continue;
      const preds: Record<string, number> = {};
      for (const tid of ticketIds) {
        preds[tid] = Number(get(tid)) || 0;
      }
      const rawStatus = get("status") as Poll2027Status;
      added.push({
        id: get("id") || `p27-csv-${Date.now()}-${r}`,
        pollsterName: name,
        publishDate: get("publishDate") || todayIso(),
        dateAdded: get("dateAdded") || todayIso(),
        fieldDates: get("fieldDates") || get("publishDate") || todayIso(),
        sampleSize: Number(get("sampleSize")) || 2000,
        methodology: get("methodology") || "Phone (CATI)",
        marginOfError: get("marginOfError") ? Number(get("marginOfError")) : undefined,
        status: STATUS_OPTIONS.includes(rawStatus) ? rawStatus : "Newly Dropped",
        undecidedPercentage: Number(get("undecidedPercentage")) || 0,
        sourceUrl: get("sourceUrl"),
        headline: get("headline") || `${name} 2027 survey`,
        predictions: preds,
      });
    }

    if (added.length === 0) {
      showToast("err", "No valid poll rows found in CSV.");
      return;
    }

    const next: Election2027Data = { ...data, polls: [...added, ...data.polls] };
    await persist(next, `Imported ${added.length} polls from CSV.`);
  };

  if (checkingSession) {
    return (
      <div className="mx-auto max-w-md py-12">
        <div className="card p-6 text-center text-sm text-muted">Checking session…</div>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md py-12">
        <form onSubmit={handleLogin} className="card space-y-5 p-6 shadow-sm">
          <div>
            <p className="kicker text-naija">{SITE_CONFIG.title} · Admin</p>
            <h2 className="mt-1 font-serif text-2xl font-bold">Passcode Required</h2>
            <p className="mt-1 text-xs text-muted">
              Enter the admin passcode to log 2027 polls, edit tickets, or publish official INEC voter numbers.
            </p>
          </div>

          <label className="block">
            <span className="kicker mb-1 block">Admin Passcode</span>
            <input
              type="password"
              value={inputPass}
              onChange={(e) => setInputPass(e.target.value)}
              placeholder="Enter passcode…"
              className="select"
              autoComplete="current-password"
              autoFocus
            />
          </label>

          {authError && <p className="text-xs font-semibold text-red-700">{authError}</p>}

          <button
            type="submit"
            className="w-full rounded-md bg-ink py-2.5 text-sm font-bold text-white transition hover:bg-naija active:scale-[0.99]"
          >
            Unlock Admin Updater
          </button>
        </form>
      </div>
    );
  }

  // Live preview math for Voter Stats tab
  const previewReg = regInput.trim() ? Number(regInput.replace(/,/g, "")) : null;
  const previewCast = castInput.trim() ? Number(castInput.replace(/,/g, "")) : null;
  const previewGap =
    previewReg != null && previewCast != null && !Number.isNaN(previewReg) && !Number.isNaN(previewCast)
      ? previewReg - previewCast
      : null;
  const previewTurnout =
    previewReg != null && previewCast != null && previewReg > 0 && !Number.isNaN(previewCast)
      ? (previewCast / previewReg) * 100
      : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-4">
        <div>
          <p className="kicker text-naija">{SITE_CONFIG.title} · Data Updater</p>
          <h2 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">2027 Election Admin Console</h2>
          <p className="mt-1 text-sm text-muted">
            Changes write directly to <code className="font-mono">data/election2027Data.json</code> and update every
            page immediately.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLock}
          className="rounded-full border-2 border-ink px-4 py-1.5 text-xs font-bold transition hover:bg-ink hover:text-white"
        >
          Lock Admin
        </button>
      </header>

      {toast && (
        <div
          className={`animate-fade-up rounded-md border px-4 py-3 text-sm font-semibold ${
            toast.kind === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["pending", `Pending Auto-Discovered Updates (${pendingStore.items.length})`],
            ["polls", `Log 2027 Polls (${data.polls.length})`],
            ["tickets", `2027 Tickets (${data.tickets.length})`],
            ["voterStats", "2027 INEC Voter Stats"],
            ["importExport", "JSON / CSV Import and Export"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`chip cursor-pointer ${
              tab === id ? "border-ink bg-ink text-white" : "border-rule bg-white text-muted hover:border-ink hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 0: PENDING AUTO-DISCOVERED UPDATES */}
      {tab === "pending" && (
        <div className="space-y-4">
          <div className="card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
            <div>
              <p className="font-bold text-ink">Automated Discovery Queue (data/pending2027.json)</p>
              <p className="mt-0.5 text-muted">
                Populated daily via GitHub Actions or locally with <code className="font-mono">npm run fetch-polls</code>.
                Existing verified polls are never overwritten.
              </p>
            </div>
            <span className="text-muted">
              Last checked:{" "}
              <strong className="text-ink">
                {pendingStore.lastCheckedAt ? fmtDate(pendingStore.lastCheckedAt) : "Not yet run"}
              </strong>
            </span>
          </div>

          {pendingStore.items.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="font-serif text-xl font-bold">No pending updates to review</p>
              <p className="mt-1 text-xs text-muted">
                Run <code className="font-mono font-bold text-ink">npm run fetch-polls</code> locally or wait for the
                daily GitHub Actions check to surface newly published 2027 polls and INEC announcements.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingStore.items.map((item) => {
                const draft = getDraft(item);
                return (
                  <article key={item.id} className="card group space-y-4 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold tracking-wider uppercase">
                          <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-amber-800">
                            {item.status}
                          </span>
                          <span className="rounded-full bg-paper px-2 py-0.5 text-muted">
                            {item.kind === "inec_update" ? "INEC Update" : "Poll Candidate"}
                          </span>
                          <span className="text-muted">
                            via {item.discoveredVia} · Published {fmtDate(item.publishDate)}
                          </span>
                        </div>
                        <h3 className="font-serif text-lg font-bold">
                          <SourceLink href={item.sourceUrl}>{item.title}</SourceLink>
                        </h3>
                        <p className="text-xs text-muted">{item.summary}</p>
                      </div>
                    </div>

                    <div className="grid gap-3 border-t border-dashed border-rule pt-4 sm:grid-cols-4">
                      <label className="block">
                        <span className="kicker mb-1 block">Pollster / Source</span>
                        <input
                          className="select"
                          value={draft.pollsterName}
                          onChange={(e) => updateDraft(item, { pollsterName: e.target.value })}
                        />
                      </label>
                      <label className="block">
                        <span className="kicker mb-1 block">Sample Size</span>
                        <input
                          type="number"
                          className="select"
                          value={draft.sampleSize}
                          onChange={(e) => updateDraft(item, { sampleSize: e.target.value })}
                        />
                      </label>
                      <label className="block">
                        <span className="kicker mb-1 block">Methodology</span>
                        <input
                          className="select"
                          value={draft.methodology}
                          onChange={(e) => updateDraft(item, { methodology: e.target.value })}
                        />
                      </label>
                      <label className="block">
                        <span className="kicker mb-1 block">Undecided %</span>
                        <input
                          type="number"
                          step="0.1"
                          className="select"
                          value={draft.undecidedPercentage}
                          onChange={(e) => updateDraft(item, { undecidedPercentage: e.target.value })}
                        />
                      </label>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-5">
                      {data.tickets.map((t) => (
                        <label key={t.id} className="block">
                          <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold">
                            <span className="h-2 w-2 rounded-full" style={{ background: t.color }} />
                            {t.partyCode} %
                          </span>
                          <input
                            type="number"
                            step="0.1"
                            className="select"
                            placeholder="0"
                            value={draft.predictions[t.id] ?? ""}
                            onChange={(e) =>
                              updateDraft(item, {
                                predictions: { ...draft.predictions, [t.id]: e.target.value },
                              })
                            }
                          />
                        </label>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-rule pt-3">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDismissPending(item)}
                        className="rounded-md border-2 border-rule px-4 py-2 text-xs font-bold text-muted transition hover:border-red-500 hover:text-red-700 disabled:opacity-50"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleApprovePending(item)}
                        className="rounded-md bg-naija px-4 py-2 text-xs font-bold text-white transition hover:bg-naija-dark disabled:opacity-50"
                      >
                        Approve and Publish
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: LOG 2027 POLLS */}
      {tab === "polls" && (
        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
          <form onSubmit={handleAddPoll} className="card space-y-4 p-6">
            <h3 className="font-serif text-xl font-bold">Log New 2027 Poll Drop</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="kicker mb-1 block">Pollster Name *</span>
                <input
                  className="select"
                  value={pollsterName}
                  onChange={(e) => setPollsterName(e.target.value)}
                  placeholder="e.g. NOI Polls"
                  required
                />
              </label>
              <label className="block">
                <span className="kicker mb-1 block">Status</span>
                <select className="select" value={status} onChange={(e) => setStatus(e.target.value as Poll2027Status)}>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="kicker mb-1 block">Publish Date</span>
                <input type="date" className="select" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} />
              </label>
              <label className="block">
                <span className="kicker mb-1 block">Field Dates</span>
                <input
                  className="select"
                  value={fieldDates}
                  onChange={(e) => setFieldDates(e.target.value)}
                  placeholder="e.g. Dec 1–10, 2026"
                />
              </label>
              <label className="block">
                <span className="kicker mb-1 block">Sample Size</span>
                <input type="number" className="select" value={sampleSize} onChange={(e) => setSampleSize(e.target.value)} />
              </label>
              <label className="block">
                <span className="kicker mb-1 block">Methodology</span>
                <input className="select" value={methodology} onChange={(e) => setMethodology(e.target.value)} />
              </label>
              <label className="block">
                <span className="kicker mb-1 block">Margin of Error (±%)</span>
                <input
                  type="number"
                  step="0.1"
                  className="select"
                  value={marginOfError}
                  onChange={(e) => setMarginOfError(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="kicker mb-1 block">Undecided %</span>
                <input type="number" step="0.5" className="select" value={undecided} onChange={(e) => setUndecided(e.target.value)} />
              </label>
            </div>

            <label className="block">
              <span className="kicker mb-1 block">Original Source URL</span>
              <input
                type="url"
                className="select"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
              />
            </label>

            <label className="block">
              <span className="kicker mb-1 block">Headline / Takeaway</span>
              <input
                className="select"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="One-sentence summary of the poll drop"
              />
            </label>

            <div className="border-t border-dashed border-rule pt-4">
              <p className="kicker mb-2">Vote Share Predictions (%) by 2027 Ticket</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {data.tickets.map((t) => (
                  <label key={t.id} className="block">
                    <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
                      {t.shortLabel} ({t.partyCode})
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      className="select"
                      value={predictions[t.id] ?? ""}
                      onChange={(e) => setPredictions((p) => ({ ...p, [t.id]: e.target.value }))}
                      placeholder="0"
                    />
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-md bg-ink py-2.5 text-sm font-bold text-white transition hover:bg-naija disabled:opacity-50"
            >
              {saving ? "Saving…" : "Publish Poll to 2027 Tracker"}
            </button>
          </form>

          <div className="card p-6">
            <h3 className="font-serif text-xl font-bold">Existing 2027 Polls ({data.polls.length})</h3>
            <ul className="mt-4 divide-y divide-rule">
              {data.polls.map((p) => (
                <li key={p.id} className="flex flex-col gap-2 py-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold">{p.pollsterName}</p>
                      <p className="text-xs text-muted">
                        {p.publishDate} · n={fmtInt(p.sampleSize)} · {p.methodology}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePoll(p.id)}
                      className="text-xs font-bold text-red-700 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      className="h-7 rounded border border-rule bg-paper px-2 text-xs font-semibold"
                      value={p.status}
                      onChange={(e) => handlePollStatus(p.id, e.target.value as Poll2027Status)}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <span className="truncate text-xs text-muted">{p.sourceUrl || "No source URL"}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 2: EDIT 2027 TICKETS */}
      {tab === "tickets" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              Configure 2027 party tickets and map each ticket to one or more 2023 party keys for automatic baseline
              comparisons (e.g. NDC → LP + NNPP).
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={addBlankTicket}
                className="rounded-md border-2 border-ink px-3.5 py-1.5 text-xs font-bold hover:bg-ink hover:text-white"
              >
                + Add Ticket
              </button>
              <button
                type="button"
                onClick={handleSaveTickets}
                disabled={saving}
                className="rounded-md bg-naija px-4 py-1.5 text-xs font-bold text-white hover:bg-naija-dark disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save All Tickets"}
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {ticketsDraft.map((t, i) => (
              <div key={t.id} className="card space-y-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={t.color}
                      onChange={(e) => updateTicketField(i, "color", e.target.value)}
                      className="h-7 w-7 cursor-pointer rounded border border-rule"
                      aria-label="Ticket color"
                    />
                    <span className="font-mono text-xs font-bold text-muted">ID: {t.id}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTicketsDraft((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-xs font-bold text-red-700 hover:underline"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="block">
                    <span className="kicker mb-1 block">Party Code</span>
                    <input
                      className="select"
                      value={t.partyCode}
                      onChange={(e) => updateTicketField(i, "partyCode", e.target.value)}
                    />
                  </label>
                  <label className="block">
                    <span className="kicker mb-1 block">Short Label</span>
                    <input
                      className="select"
                      value={t.shortLabel}
                      onChange={(e) => updateTicketField(i, "shortLabel", e.target.value)}
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="kicker mb-1 block">Party / Coalition Name</span>
                    <input
                      className="select"
                      value={t.partyName}
                      onChange={(e) => updateTicketField(i, "partyName", e.target.value)}
                    />
                  </label>
                  <label className="block">
                    <span className="kicker mb-1 block">Presidential Candidate</span>
                    <input
                      className="select"
                      value={t.presidentialCandidate}
                      onChange={(e) => updateTicketField(i, "presidentialCandidate", e.target.value)}
                    />
                  </label>
                  <label className="block">
                    <span className="kicker mb-1 block">Running Mate (optional)</span>
                    <input
                      className="select"
                      value={t.runningMate ?? ""}
                      onChange={(e) => updateTicketField(i, "runningMate", e.target.value)}
                    />
                  </label>
                </div>

                <div className="border-t border-dashed border-rule pt-2.5">
                  <span className="kicker mb-1.5 block">2023 Baseline Keys (combined)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {PARTY_KEYS_2023.map((k) => {
                      const active = (t.baseline2023CombinedKeys ?? []).includes(k);
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => toggleBaselineKey(i, k)}
                          className={`chip cursor-pointer ${
                            active ? "border-ink bg-ink text-white" : "border-rule bg-white text-muted hover:border-ink"
                          }`}
                        >
                          {k}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: 2027 INEC VOTER STATS */}
      {tab === "voterStats" && (
        <div className="grid gap-8 lg:grid-cols-2">
          <form onSubmit={handleSaveVoterStats} className="card space-y-4 p-6">
            <h3 className="font-serif text-xl font-bold">Update 2027 INEC Voter Registration and Turnout</h3>
            <p className="text-xs text-muted">
              Leave fields blank to keep <TbdBadge size="sm" />. Entering numbers immediately switches Turnout Cards
              across the app from TBD to live figures.
            </p>

            <label className="block">
              <span className="kicker mb-1 block">Total Registered Voters (2027)</span>
              <input
                type="text"
                inputMode="numeric"
                className="select"
                value={regInput}
                onChange={(e) => setRegInput(e.target.value)}
                placeholder="e.g. 102500000 (leave blank for TBD)"
              />
            </label>

            <label className="block">
              <span className="kicker mb-1 block">Total Votes Cast (2027)</span>
              <input
                type="text"
                inputMode="numeric"
                className="select"
                value={castInput}
                onChange={(e) => setCastInput(e.target.value)}
                placeholder="e.g. 34200000 (leave blank for TBD)"
              />
            </label>

            <label className="block">
              <span className="kicker mb-1 block">Valid Votes (optional)</span>
              <input
                type="text"
                inputMode="numeric"
                className="select"
                value={validInput}
                onChange={(e) => setValidInput(e.target.value)}
                placeholder="e.g. 33100000"
              />
            </label>

            <label className="block">
              <span className="kicker mb-1 block">Source Citation</span>
              <input
                className="select"
                value={voterSource}
                onChange={(e) => setVoterSource(e.target.value)}
                placeholder="e.g. INEC Final Register Press Release"
              />
            </label>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-ink px-5 py-2.5 text-sm font-bold text-white transition hover:bg-naija disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save 2027 Voter Stats"}
              </button>
              <button
                type="button"
                onClick={handleResetVoterTbd}
                disabled={saving}
                className="rounded-md border-2 border-rule px-4 py-2 text-xs font-bold text-muted transition hover:border-ink hover:text-ink"
              >
                Reset to ⏳ TBD
              </button>
            </div>
          </form>

          <div className="card space-y-4 p-6">
            <p className="kicker">Auto-calculated live preview</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-md bg-paper p-4">
                <p className="kicker">Registered Voters</p>
                <div className="num mt-2 font-serif text-2xl font-bold">
                  {previewReg != null && !Number.isNaN(previewReg) ? fmtInt(previewReg) : <TbdBadge />}
                </div>
              </div>
              <div className="rounded-md bg-paper p-4">
                <p className="kicker">Total Votes Cast</p>
                <div className="num mt-2 font-serif text-2xl font-bold">
                  {previewCast != null && !Number.isNaN(previewCast) ? fmtInt(previewCast) : <TbdBadge />}
                </div>
              </div>
              <div className="rounded-md bg-paper p-4">
                <p className="kicker">Uncast Margin / Gap</p>
                <div className="num mt-2 font-serif text-2xl font-bold text-red-700">
                  {previewGap != null ? fmtInt(previewGap) : <TbdBadge />}
                </div>
              </div>
              <div className="rounded-md bg-paper p-4">
                <p className="kicker">Turnout %</p>
                <div className="num mt-2 font-serif text-2xl font-bold text-naija">
                  {previewTurnout != null ? fmtPct(previewTurnout, 2) : <TbdBadge />}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: JSON / CSV IMPORT & EXPORT */}
      {tab === "importExport" && (
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="card space-y-4 p-6">
            <h3 className="font-serif text-xl font-bold">Export 2027 Data</h3>
            <p className="text-xs text-muted">
              Download the complete structured JSON file or export all 2027 polls as a spreadsheet-ready CSV.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  downloadFile("election2027Data.json", JSON.stringify(data, null, 2), "application/json")
                }
                className="rounded-md bg-ink px-4 py-2.5 text-xs font-bold text-white hover:bg-naija"
              >
                Download election2027Data.json
              </button>
              <button
                type="button"
                onClick={() => downloadFile("polls2027.csv", pollsToCsv(data), "text/csv;charset=utf-8;")}
                className="rounded-md border-2 border-ink px-4 py-2 text-xs font-bold hover:bg-ink hover:text-white"
              >
                Download 2027 Polls (.csv)
              </button>
            </div>
          </div>

          <div className="card space-y-4 p-6">
            <h3 className="font-serif text-xl font-bold">Import JSON or CSV</h3>
            <p className="text-xs text-muted">
              Upload a file or paste content below. JSON replaces the full 2027 dataset; CSV appends poll rows matching
              the exported column headers.
            </p>
            <input type="file" accept=".json,.csv,text/csv,application/json" onChange={handleFileUpload} className="text-xs" />
            <textarea
              rows={7}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste JSON or CSV here…"
              className="w-full rounded-md border border-rule bg-paper p-3 font-mono text-xs focus:border-naija focus:outline-none"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleImportJson}
                disabled={saving || !importText.trim()}
                className="rounded-md bg-ink px-4 py-2 text-xs font-bold text-white hover:bg-naija disabled:opacity-40"
              >
                Import as Full JSON
              </button>
              <button
                type="button"
                onClick={handleImportCsvPolls}
                disabled={saving || !importText.trim()}
                className="rounded-md border-2 border-ink px-4 py-2 text-xs font-bold hover:bg-ink hover:text-white disabled:opacity-40"
              >
                Append Polls from CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
