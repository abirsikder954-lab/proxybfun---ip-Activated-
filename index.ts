import { initDb } from "./db";
import { startUserBot } from "./bots/userBot";
import { startAdminBot } from "./bots/adminBot";

const botToken = process.env["BFUN_BOT_TOKEN"];
const adminBotToken = process.env["BFUN_ADMIN_BOT_TOKEN"];
const adminId = process.env["BFUN_ADMIN_ID"] ?? "";

if (!botToken) throw new Error("BFUN_BOT_TOKEN is required");
if (!adminBotToken) throw new Error("BFUN_ADMIN_BOT_TOKEN is required");
if (!process.env["DATABASE_URL"]) throw new Error("DATABASE_URL is required");
if (!adminId) console.warn("⚠️  BFUN_ADMIN_ID not set — admin notifications will not work");

(async () => {
  console.log("🔌 Connecting to database...");
  await initDb();
  console.log("✅ Database ready");

  startUserBot(botToken, adminId);
  startAdminBot(adminBotToken, adminId);
})();
