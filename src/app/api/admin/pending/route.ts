import { NextResponse } from "next/server";
import { isAdminAuthenticated, isAdminConfigured } from "@/lib/adminAuth";
import { readRepoJsonFile, writeRepoJsonFile } from "@/lib/repoDataStore";
import type { Election2027Data, Pending2027Store, Poll2027Record } from "@/types/election";

const PENDING_REL = "data/pending2027.json";
const ELECTION_2027_REL = "data/election2027Data.json";

async function readPending(): Promise<Pending2027Store> {
  try {
    const parsed = await readRepoJsonFile<Pending2027Store>(PENDING_REL);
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
      await writeRepoJsonFile(PENDING_REL, nextStore, `chore(admin): dismiss pending item "${item.title.slice(0, 60)}"`);
      return NextResponse.json({ pending: nextStore }, { headers: { "Cache-Control": "no-store" } });
    }

    if (body.action === "approve") {
      const electionData = await readRepoJsonFile<Election2027Data>(ELECTION_2027_REL);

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

      // Sequential writes so GitHub Contents API commits never conflict on branch head
      await writeRepoJsonFile(
        ELECTION_2027_REL,
        nextElection,
        `feat(data): approve and publish 2027 poll "${newPoll.pollsterName}"`,
      );
      await writeRepoJsonFile(
        PENDING_REL,
        nextStore,
        `chore(admin): remove approved item "${newPoll.pollsterName}" from pending queue`,
      );

      return NextResponse.json(
        { pending: nextStore, election2027: nextElection },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process pending update" },
      { status: 500 },
    );
  }
}
