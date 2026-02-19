import { getAllStoredReleases } from "../services/database";
import { sendNotification } from "../services/telegram";

const repoArg = process.argv[2];

const releases = getAllStoredReleases();
if (releases.length === 0) {
  console.error("No releases in database. Run 'bun run check' first.");
  process.exit(1);
}

const release = repoArg
  ? releases.find((r) => r.repo === repoArg)
  : releases[0];

if (!release) {
  console.error(`Repo not found: ${repoArg}`);
  console.error("Available repos:", releases.map((r) => r.repo).join(", "));
  process.exit(1);
}

const url = `https://github.com/${release.repo}/releases/tag/${encodeURIComponent(release.tag_name)}`;

console.log(`Sending test notification for ${release.repo} (${release.tag_name})…`);

sendNotification({
  repo: release.repo,
  tag: release.tag_name,
  name: release.release_name || release.tag_name,
  url,
  body: release.body,
  publishedAt: release.published_at,
  createdAt: release.created_at,
  updatedAt: release.updated_at,
  targetCommitish: release.target_commitish,
  releaseId: release.release_id,
  authorLogin: release.author_login,
  authorAvatarUrl: release.author_avatar_url,
  authorUrl: release.author_url,
})
  .then(() => {
    console.log("Message sent.");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
