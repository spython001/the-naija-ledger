import { readFile, writeFile } from "fs/promises";
import path from "path";

const GITHUB_API_VERSION = "2026-03-10";

interface GitHubTarget {
  owner: string;
  repo: string;
  branch: string;
  token: string;
}

function getGitHubTarget(): GitHubTarget {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    throw new Error("GITHUB_TOKEN is not configured in Vercel environment variables.");
  }

  let owner = process.env.GITHUB_OWNER?.trim() || process.env.VERCEL_GIT_REPO_OWNER?.trim() || "";
  let repo = process.env.GITHUB_REPO_NAME?.trim() || process.env.VERCEL_GIT_REPO_SLUG?.trim() || "";

  // Also support combined GITHUB_REPO="owner/repo"
  const combined = process.env.GITHUB_REPO?.trim();
  if (combined && combined.includes("/")) {
    const [o, r] = combined.split("/");
    if (o && r) {
      owner = o.trim();
      repo = r.trim();
    }
  }

  if (!owner || !repo) {
    throw new Error(
      "GitHub repository owner/name not configured. Set GITHUB_REPO (owner/repo) or link the GitHub repo in Vercel.",
    );
  }

  const branch = process.env.GITHUB_BRANCH?.trim() || "main";
  return { owner, repo, branch, token };
}

function githubHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": GITHUB_API_VERSION,
    "User-Agent": "TheNaijaLedger-Admin",
  };
}

/**
 * Reads a JSON file from the repository.
 * On Vercel (when GITHUB_TOKEN is configured), reads the latest committed version from GitHub
 * so updates saved via /admin are visible immediately before a redeploy finishes; falls back to disk.
 */
export async function readRepoJsonFile<T>(repoRelativePath: string): Promise<T> {
  const normalizedPath = repoRelativePath.replace(/^\/+/, "");

  if (process.env.VERCEL && process.env.GITHUB_TOKEN?.trim()) {
    try {
      const { owner, repo, branch, token } = getGitHubTarget();
      const url = `https://api.github.com/repos/${owner}/${repo}/contents/${normalizedPath}?ref=${encodeURIComponent(branch)}`;
      const res = await fetch(url, {
        method: "GET",
        headers: githubHeaders(token),
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as { content?: string; encoding?: string };
        if (json.content) {
          const decoded = Buffer.from(json.content.replace(/\n/g, ""), "base64").toString("utf-8");
          return JSON.parse(decoded) as T;
        }
      }
    } catch {
      // Fall through to bundled read-only filesystem copy
    }
  }

  const diskPath = path.join(process.cwd(), normalizedPath);
  const raw = await readFile(diskPath, "utf-8");
  return JSON.parse(raw) as T;
}

/**
 * Writes a JSON file back to the repository.
 * - On Vercel (process.env.VERCEL set): NEVER touches the read-only filesystem; commits via GitHub Contents API.
 * - Locally (process.env.VERCEL unset): Writes directly to disk using fs/promises.
 */
export async function writeRepoJsonFile(
  repoRelativePath: string,
  data: unknown,
  commitMessage: string,
): Promise<void> {
  const normalizedPath = repoRelativePath.replace(/^\/+/, "");
  const serialized = JSON.stringify(data, null, 2) + "\n";

  if (!process.env.VERCEL) {
    const diskPath = path.join(process.cwd(), normalizedPath);
    await writeFile(diskPath, serialized, "utf-8");
    return;
  }

  const { owner, repo, branch, token } = getGitHubTarget();
  const baseUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${normalizedPath}`;
  const headers = githubHeaders(token);

  // 1. Fetch current file sha on target branch
  let sha: string | undefined;
  const getRes = await fetch(`${baseUrl}?ref=${encodeURIComponent(branch)}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (getRes.ok) {
    const existing = (await getRes.json()) as { sha?: string };
    sha = existing.sha;
  } else if (getRes.status !== 404) {
    const errText = await getRes.text().catch(() => "");
    throw new Error(`GitHub GET ${normalizedPath} failed (${getRes.status}): ${errText.slice(0, 200)}`);
  }

  // 2. Base64-encode JSON and PUT commit back to branch
  const contentBase64 = Buffer.from(serialized, "utf-8").toString("base64");
  const putRes = await fetch(baseUrl, {
    method: "PUT",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: commitMessage,
      content: contentBase64,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => "");
    throw new Error(`GitHub PUT ${normalizedPath} failed (${putRes.status}): ${errText.slice(0, 200)}`);
  }
}
