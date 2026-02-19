import cron from "node-cron";
import { config } from "./config";
import { checkAllRepos } from "./services/releaseChecker";
import { closeDatabase } from "./services/database";

const HEALTH_PORT = parseInt(process.env.HEALTH_PORT ?? "8080", 10);

let isShuttingDown = false;
let checkInProgress = false;

const server = Bun.serve({
  port: HEALTH_PORT,
  fetch(req) {
    if (req.url.endsWith("/health") || req.url.endsWith("/health/")) {
      return new Response("OK", { status: 200 });
    }
    return new Response("Not Found", { status: 404 });
  },
});

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`\n${signal} received, shutting down…`);
  server.stop();
  if (checkInProgress) {
    console.log("Waiting for current check to finish…");
    while (checkInProgress) {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  closeDatabase();
  console.log("Goodbye.");
  process.exit(0);
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

cron.schedule(config.schedule, async () => {
  if (isShuttingDown) return;
  checkInProgress = true;
  try {
    console.log(`[${new Date().toISOString()}] Checking releases…`);
    await checkAllRepos();
  } finally {
    checkInProgress = false;
  }
});

console.log(`Schedule: ${config.schedule}`);
console.log(`Repos: ${config.githubRepos.join(", ")}`);
console.log(`Health check: http://localhost:${HEALTH_PORT}/health`);
console.log("Server started. Running initial check…");

checkInProgress = true;
checkAllRepos()
  .finally(() => {
    checkInProgress = false;
  });
