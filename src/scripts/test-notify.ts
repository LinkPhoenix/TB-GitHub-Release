import { sendNotification } from "../services/telegram";

const now = new Date().toISOString();
const payload = {
  repo: "owner/repo-test",
  tag: "v1.0.0",
  name: "Test Release",
  url: "https://github.com/owner/repo/releases/tag/v1.0.0",
  body: "## Test\n\nThis is a **test** message with [a link](https://example.com) and `code`.",
  publishedAt: now,
  createdAt: now,
  updatedAt: now,
  targetCommitish: "main",
  releaseId: 12345,
  authorLogin: "test-user",
  authorAvatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
  authorUrl: "https://github.com/test-user",
};

console.log("Sending test message to Telegram…");

sendNotification(payload)
  .then(() => {
    console.log("Message sent.");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
