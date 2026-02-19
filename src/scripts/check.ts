import { config } from "../config";
import { checkAllRepos } from "../services/releaseChecker";

console.log("Manual release check…");
console.log(`Repos: ${config.githubRepos.join(", ")}\n`);

checkAllRepos()
  .then(() => {
    console.log("\nDone.");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
