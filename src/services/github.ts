import type { GitHubRelease } from "../types";
import { config } from "../config";
import { withRetry } from "../utils/retry";

const API_BASE = "https://api.github.com";

export async function fetchLatestRelease(
  owner: string,
  repo: string
): Promise<GitHubRelease | null> {
  return withRetry(async () => {
    const url = `${API_BASE}/repos/${owner}/${repo}/releases/latest`;
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      Authorization: `Bearer ${config.github.token}`,
    };

    const res = await fetch(url, { headers });
    if (res.status === 404) return null;
    if (!res.ok) {
      throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
    }
    return (await res.json()) as GitHubRelease;
  });
}
