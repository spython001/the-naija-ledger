import { NextResponse } from "next/server";
import { isAdminAuthenticated, isAdminConfigured } from "@/lib/adminAuth";
import { readRepoJsonFile, writeRepoJsonFile } from "@/lib/repoDataStore";
import type { Election2027Data } from "@/types/election";

const ELECTION_2027_REL = "data/election2027Data.json";

export async function GET() {
  try {
    const parsed = await readRepoJsonFile<Election2027Data>(ELECTION_2027_REL);
    return NextResponse.json(parsed, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to read election2027Data.json", detail: String(err) },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ error: "Admin authentication is not configured on the server." }, { status: 503 });
  }

  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Election2027Data;
    if (!body || !Array.isArray(body.tickets) || !Array.isArray(body.polls) || !body.voterStats) {
      return NextResponse.json({ error: "Invalid Election2027Data payload" }, { status: 400 });
    }

    // Auto-calculate uncastMargin whenever both totalRegisteredVoters and totalVotesCast are present
    const reg = body.voterStats.totalRegisteredVoters;
    const cast = body.voterStats.totalVotesCast;
    body.voterStats.uncastMargin = reg != null && cast != null ? reg - cast : null;

    await writeRepoJsonFile(ELECTION_2027_REL, body, "chore(admin): update 2027 election data");
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save election2027Data.json" },
      { status: 500 },
    );
  }
}
