import cron from "node-cron";

function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val?.trim()) throw new Error(`Missing required env: ${key}`);
  return val.trim();
}

function optionalEnv(key: string, fallback: string): string {
  return process.env[key]?.trim() || fallback;
}

const REPO_PATTERN = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;

function validateConfig(): void {
  const schedule = requireEnv("SCHEDULE");
  if (!cron.validate(schedule)) {
    throw new Error(`Invalid cron schedule: ${schedule}`);
  }

  const chatId = requireEnv("TELEGRAM_CHAT_ID");
  if (!/^-?\d+$/.test(chatId)) {
    throw new Error(`TELEGRAM_CHAT_ID must be numeric, got: ${chatId}`);
  }

  const raw = requireEnv("GITHUB_REPO");
  const repos = raw.split(",").map((r) => r.trim()).filter(Boolean);
  for (const repo of repos) {
    if (!REPO_PATTERN.test(repo)) {
      throw new Error(`Invalid repo format (expected owner/repo): ${repo}`);
    }
  }
}

export const config = (() => {
  const token = requireEnv("GITHUB_TOKEN");
  if (token.length < 10) {
    throw new Error(
      "GITHUB_TOKEN must be a valid token (min 10 chars). " +
        "Get one at https://github.com/settings/tokens"
    );
  }

  validateConfig();

  return {
    telegram: {
      botToken: requireEnv("TELEGRAM_BOT_TOKEN"),
      chatId: requireEnv("TELEGRAM_CHAT_ID"),
    },
    github: {
      token,
    },
    schedule: requireEnv("SCHEDULE"),
    githubRepos: (() => {
      const raw = requireEnv("GITHUB_REPO");
      return raw.split(",").map((r) => r.trim()).filter(Boolean);
    })(),
    database: {
      path: optionalEnv("DATABASE_URL", "./data/releases.db"),
    },
  } as const;
})();
