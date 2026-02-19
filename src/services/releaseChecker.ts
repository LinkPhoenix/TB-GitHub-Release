import type { StoredRelease } from "../types";
import { config } from "../config";
import { fetchLatestRelease } from "./github";
import { getStoredRelease, upsertRelease } from "./database";
import { sendNotification } from "./telegram";

export async function checkAllRepos(): Promise<void> {
  for (const fullRepo of config.githubRepos) {
    const [owner, repo] = fullRepo.split("/");
    if (!owner || !repo) continue;

    try {
      const latest = await fetchLatestRelease(owner, repo);
      if (!latest || latest.draft || latest.prerelease) continue;

      const stored = getStoredRelease(fullRepo);
      const isNew = stored !== null && stored.tag_name !== latest.tag_name;

      const author = latest.author;
      const storedRelease: StoredRelease = {
        repo: fullRepo,
        tag_name: latest.tag_name,
        published_at: latest.published_at,
        release_id: latest.id,
        release_name: latest.name,
        body: latest.body,
        target_commitish: latest.target_commitish,
        created_at: latest.created_at,
        updated_at: latest.updated_at,
        author_login: author?.login ?? null,
        author_avatar_url: author?.avatar_url ?? null,
        author_url: author?.html_url ?? null,
      };

      upsertRelease(storedRelease);

      if (isNew) {
        const name = latest.name || latest.tag_name;
        await sendNotification({
          repo: fullRepo,
          tag: latest.tag_name,
          name,
          url: latest.html_url,
          body: latest.body,
          publishedAt: latest.published_at,
          createdAt: latest.created_at,
          updatedAt: latest.updated_at,
          targetCommitish: latest.target_commitish,
          releaseId: latest.id,
          authorLogin: author?.login ?? null,
          authorAvatarUrl: author?.avatar_url ?? null,
          authorUrl: author?.html_url ?? null,
        });
      }
    } catch (err) {
      console.error(`[${fullRepo}]`, err);
    }
  }
}
