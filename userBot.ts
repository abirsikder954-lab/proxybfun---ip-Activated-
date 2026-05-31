import TelegramBot from "node-telegram-bot-api";
import { db, keysTable, settingsTable } from "../db";
import { eq, sql } from "drizzle-orm";
import { formatDuration } from "./duration";
import { b } from "./utils";

const DEFAULT_ACTIVATE_BASE = "http://187.77.224.240:5000/activate";

const DEFAULT_APPROVAL_MSG = `✅ ${b("Approved Successfully")}

${b("NEW BFUN IOS PROXY IOS FREE BODY FFTH")} 💀

${b("PROXY TYPE")}: ${b("HTTP")}

${b("SERVER")}: 162.220.167.141
${b("PORT")}: 9090

${b("CERTIFICATE")}: https://www.mediafire.com/file/o2ggqnmvxsiu6ya/BFUN+IOS+PROXY+💀.cer/file


${b("XIT VIA WIFI")} 🛜


                      ✅ ${b("Contact for buy")} ✅

                                 ⬇️⬇️⬇️

                  https://t.me/bfuniosproxy2`;

async function getApprovalMessage(): Promise<string> {
  const rows = await db.select().from(settingsTable).where(eq(settingsTable.key, "approval_message"));
  return rows[0]?.value ?? DEFAULT_APPROVAL_MSG;
}

async function getActivateBase(): Promise<string> {
  const rows = await db.select().from(settingsTable).where(eq(settingsTable.key, "activate_url"));
  return rows[0]?.value ?? DEFAULT_ACTIVATE_BASE;
}

export function startUserBot(token: string, adminId: string): TelegramBot {
  const bot = new TelegramBot(token, { polling: true });
  const waitingKey: Record<string | number, boolean> = {};

  bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    const firstName = msg.from?.first_name ?? "User";
    bot.sendMessage(
      chatId,
      `👋 ${b("Welcome")} ${firstName}!\n\n` +
      `💀 ${b("BFUN IOS PROXY SYSTEM")} 💀\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `🟢 ${b("Status")}: ${b("Online")}\n\n` +
      `📌 ${b("Press")} 🔐 ${b("Activate IP to get started")}\n` +
      `📌 ${b("Press")} 📡 ${b("My IP to check your status")}`,
      { reply_markup: { keyboard: [["🔐 Activate IP"], ["📡 My IP"]], resize_keyboard: true } },
    ).catch(console.error);
  });

  bot.on("message", async (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text;
    if (!text) return;

    if (text === "🔐 Activate IP") {
      waitingKey[chatId] = true;
      await bot.sendMessage(chatId, `🔑 ${b("Send Your Key")}`).catch(console.error);
      return;
    }

    if (waitingKey[chatId]) {
      waitingKey[chatId] = false;

      const rows = await db.select().from(keysTable).where(eq(keysTable.key, text));
      const found = rows[0];

      if (!found) {
        await bot.sendMessage(chatId, `❌ ${b("Invalid Key")}`).catch(console.error);
        return;
      }

      if (found.deviceCount >= found.maxDevices) {
        await bot.sendMessage(
          chatId,
          `⛔ ${b("Device Limit Reached")}\n\n🔑 ${b("Key")}: ${found.key}\n📱 ${b("Devices")}: ${found.deviceCount}/${found.maxDevices}`,
        ).catch(console.error);
        return;
      }

      await db.update(keysTable).set({ deviceCount: sql`${keysTable.deviceCount} + 1` }).where(eq(keysTable.id, found.id));

      const newCount = found.deviceCount + 1;
      const userName = msg.from?.first_name ?? "Unknown";
      const activateBase = await getActivateBase();
      const activateUrl = `${activateBase}?key=${encodeURIComponent(found.key)}&tid=${encodeURIComponent(String(chatId))}`;

      await bot.sendMessage(
        chatId,
        `✅ ${b("Key Valid!")}\n\n` +
        `🔑 ${b("Key")}: ${found.key}\n` +
        `⏳ ${b("Duration")}: ${formatDuration(found.durationHours)}\n` +
        `📱 ${b("Device")}: ${newCount}/${found.maxDevices}\n\n` +
        `👇 ${b("Click the button below to activate your IP")}`,
        { reply_markup: { inline_keyboard: [[{ text: `🔐 ${b("Activate IP")}`, url: activateUrl }]] } },
      ).catch(console.error);

      const approvalMsg = await getApprovalMessage();
      await bot.sendMessage(chatId, approvalMsg, { disable_web_page_preview: true }).catch(console.error);

      await bot.sendMessage(
        adminId,
        `🔔 ${b("New Activation")}\n\n` +
        `👤 ${b("Name")}: ${userName}\n` +
        `🆔 ${b("ID")}: ${chatId}\n` +
        `🔑 ${b("Key")}: ${found.key}\n` +
        `⏳ ${b("Duration")}: ${formatDuration(found.durationHours)}\n` +
        `📱 ${b("Device")}: ${newCount}/${found.maxDevices}\n` +
        `🔗 ${b("Link")}: ${activateUrl}`,
      ).catch(console.error);
    }
  });

  bot.on("polling_error", (err) => console.error("userBot polling error:", err));
  console.log("✅ User bot started");
  return bot;
}
