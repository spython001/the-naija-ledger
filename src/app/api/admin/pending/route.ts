import { NextResponse } from "next/server";
import { readFile, writeFile } from "fs/promises";
import path from "path";
import { isAdminAuthenticated, isAdminConfigured } from "@/lib/adminAuth";
import type { Election2027Data, Pending2027Store, Poll2027Record } from "@/types/election";

const PENDING_PATH = path.join(process.cwd(), "data", "pending2027.json");
const ELECTION_2027_PATH = path.join(process.cwd(), "data", "election2027Data.json");

async function readPending(): Promise<Pending2027Store> {
  try {
    const raw = await readFile(PENDING_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Pending2027Store;
    return {
      lastCheckedAt: parsed.lastCheckedAt ?? null,
      items: Array.isArray(parsed.items) ? parsed.items : [],
      dismissedUrls: Array.isArray(parsed.dismissedUrls) ? parsed.dismissedUrls : [],
    };
  } catch {
    return { lastCheckedAt: null, items: [], dismissedUrls: [] };
  }
}

export async function GET() {
  if (!isAdminConfigured()) {
    return NextResponse.json({ error: "Admin authentication is not configured." }, { status: 503 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const store = await readPending();
  return NextResponse.json(store, { headers: { "Cache-Control": "no-store" } });
}

type ActionBody =
  | { action: "dismiss"; id: string }
  | {
      action: "approve";
      id: string;
      poll?: {
        pollsterName: string;
        publishDate: string;
        fieldDates: string;
        sampleSize: number;
        methodology: string;
        undecidedPercentage: number;
        headline: string;
        predictions: Record<string, number>;
      };
    };

export async function POST(req: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ error: "Admin authentication is not configured." }, { status: 503 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as ActionBody;
    const store = await readPending();
    const item = store.items.find((i) => i.id === body.id);
    if (!item) {
      return NextResponse.json({ error: "Pending item not found." }, { status: 404 });
    }

    if (body.action === "dismiss") {
      const nextStore: Pending2027Store = {
        ...store,
        items: store.items.filter((i) => i.id !== item.id),
        dismissedUrls: Array.from(new Set([...store.dismissedUrls, item.sourceUrl])),
      };
      await writeFile(PENDING_PATH, JSON.stringify(nextStore, null, 2) + "\n", "utf-8");
      return NextResponse.json({ pending: nextStore }, { headers: { "Cache-Control": "no-store" } });
    }

    if (body.action === "approve") {
      const raw2027 = await readFile(ELECTION_2027_PATH, "utf-8");
      const electionData = JSON.parse(raw2027) as Election2027Data;

      const today = new Date().toISOString().slice(0, 10);
      const p = body.poll;
      const newPoll: Poll2027Record = {
        id: `p27-${Date.now()}`,
        pollsterName: p?.pollsterName?.trim() || item.pollsterOrSource,
        publishDate: p?.publishDate || item.publishDate || today,
        dateAdded: today,
        fieldDates: p?.fieldDates?.trim() || item.publishDate || today,
        sampleSize: Math.max(100, Number(p?.sampleSize) || item.suggestedSampleSize || 1000),
        methodology: p?.methodology?.trim() || item.suggestedMethodology || "Survey (review details)",
        sourceUrl: item.sourceUrl,
        status: "Verified",
        undecidedPercentage: Math.max(0, Number(p?.undecidedPercentage) || 0),
        headline: p?.headline?.trim() || item.title,
        predictions: p?.predictions ?? Object.fromEntries(electionData.tickets.map((t) => [t.id, 0])),
      };

      const nextElection: Election2027Data = {
        ...electionData,
        polls: [newPoll, ...electionData.polls],
      };

      const nextStore: Pending2027Store = {
        ...store,
        items: store.items.filter((i) => i.id !== item.id),
        dismissedUrls: Array.from(new Set([...store.dismissedUrls, item.sourceUrl])),
      };

      await writeFile(ELECTION_2027_PATH, JSON.stringify(nextElection, null, 2) + "\n", "utf-8");
      await writeFile(PENDING_PATH, JSON.stringify(nextStore, null, 2) + "\n", "utf-8");

      return NextResponse.json(
        { pending: nextStore, election2027: nextElection },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: "Failed to process pending update", detail: String(err) }, { status: 500 });
  }
}
