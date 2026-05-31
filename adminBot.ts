import TelegramBot from "node-telegram-bot-api";
import { db, keysTable, settingsTable } from "../db";
import { eq } from "drizzle-orm";
import { parseDuration, formatDuration } from "./duration";
import { b } from "./utils";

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

const DEFAULT_ACTIVATE_URL = "http://187.77.224.240:5000/activate";

async function upsertSetting(key: string, value: string): Promise<void> {
  const existing = await db.select().from(settingsTable).where(eq(settingsTable.key, key));
  if (existing.length > 0) {
    await db.update(settingsTable).set({ value }).where(eq(settingsTable.key, key));
  } else {
    await db.insert(settingsTable).values({ key, value });
  }
}

export function startAdminBot(token: string, adminId: string): TelegramBot {
  const bot = new TelegramBot(token, { polling: true });
  const isAdmin = (msg: TelegramBot.Message) => String(msg.chat.id) === adminId;

  type WaitingState = "msg" | "link" | null;
  const waiting: Record<string | number, WaitingState> = {};
  const waitingEditKey: Record<
    string | number,
    { key: string; field: "durationHours" | "maxDevices" } | null
  > = {};

  bot.onText(/\/start/, (msg) => {
    if (!isAdmin(msg)) return;
    bot.sendMessage(
      msg.chat.id,
      `👑 ${b("ADMIN PANEL")}

/addkey ${b("KEY DURATION")} [${b("MAX DEVICES")}]
  ${b("e.g.")} /addkey ABC123 1h
  ${b("e.g.")} /addkey ABC123 2h 500
  ${b("e.g.")} /addkey ABC123 30d
  ${b("e.g.")} /addkey ABC123 1d6h

/delkey ${b("KEY")}
/keys
/editkey ${b("KEY")} — ${b("edit duration, device limit, or reset count")}

/setmsg — ${b("edit approval message")}
/showmsg — ${b("preview approval message")}

/setlink — ${b("edit activation link")}
/showlink — ${b("preview activation link")}`,
    ).catch(console.error);
  });

  bot.onText(/\/addkey (\S+) (\S+)(?:\s+(\d+))?/, async (msg, match) => {
    if (!isAdmin(msg)) return;
    if (!match) return;
    const key = match[1]!.trim();
    const durationStr = match[2]!.trim();
    const maxDevices = match[3] ? parseInt(match[3], 10) : 1000;
    const durationHours = parseDuration(durationStr);
    if (durationHours === null) {
      await bot.sendMessage(msg.chat.id, `❌ ${b("Invalid duration format.")}\n\n${b("Examples")}:\n• 1h, 2h, 12h\n• 1d, 7d, 30d\n• 1d6h`).catch(console.error);
      return;
    }
    await db.insert(keysTable).values({ key, durationHours, maxDevices, deviceCount: 0 })
      .onConflictDoUpdate({ target: keysTable.key, set: { durationHours, maxDevices, deviceCount: 0 } });
    await bot.sendMessage(msg.chat.id, `✅ ${b("Key Added")}\n\n🔑 ${b("Key")}: ${key}\n⏳ ${b("Duration")}: ${formatDuration(durationHours)}\n📱 ${b("Devices")}: 0/${maxDevices}`).catch(console.error);
  });

  bot.onText(/\/delkey (.+)/, async (msg, match) => {
    if (!isAdmin(msg)) return;
    if (!match) return;
    const key = match[1]!.trim();
    const result = await db.delete(keysTable).where(eq(keysTable.key, key)).returning();
    if (result.length === 0) {
      await bot.sendMessage(msg.chat.id, `❌ ${b("Key Not Found")}`).catch(console.error);
      return;
    }
    const deleted = result[0]!;
    await bot.sendMessage(msg.chat.id, `🗑 ${b("Key Deleted")}\n\n🔑 ${b("Key")}: ${deleted.key}\n⏳ ${b("Duration")}: ${formatDuration(deleted.durationHours)}\n📱 ${deleted.deviceCount}/${deleted.maxDevices} ${b("Devices")}`).catch(console.error);
  });

  bot.onText(/\/keys/, async (msg) => {
    if (!isAdmin(msg)) return;
    const keys = await db.select().from(keysTable);
    if (keys.length === 0) {
      await bot.sendMessage(msg.chat.id, `❌ ${b("No Keys")}`).catch(console.error);
      return;
    }
    let text = `🔑 ${b("ALL KEYS")}\n\n`;
    for (const k of keys) {
      text += `🔑 ${b("Key")}: ${k.key}\n⏳ ${b("Duration")}: ${formatDuration(k.durationHours)}\n📱 ${b("Devices")}: ${k.deviceCount}/${k.maxDevices}\n\n`;
    }
    await bot.sendMessage(msg.chat.id, text).catch(console.error);
  });

  bot.onText(/\/editkey (.+)/, async (msg, match) => {
    if (!isAdmin(msg)) return;
    if (!match) return;
    const key = match[1]!.trim();
    const rows = await db.select().from(keysTable).where(eq(keysTable.key, key));
    if (rows.length === 0) {
      await bot.sendMessage(msg.chat.id, `❌ ${b("Key Not Found")}`).catch(console.error);
      return;
    }
    const k = rows[0]!;
    await bot.sendMessage(
      msg.chat.id,
      `✏️ ${b("Editing Key")}: ${k.key}\n⏳ ${b("Duration")}: ${formatDuration(k.durationHours)}\n📱 ${b("Devices")}: ${k.deviceCount}/${k.maxDevices}`,
      {
        reply_markup: {
          inline_keyboard: [
            [
              { text: `⏳ ${b("Edit Duration")}`, callback_data: `editdur_${key}` },
              { text: `📱 ${b("Edit Max Devices")}`, callback_data: `editmaxdev_${key}` },
            ],
            [{ text: `🔄 ${b("Reset Device Count")}`, callback_data: `resetdev_${key}` }],
          ],
        },
      },
    ).catch(console.error);
  });

  bot.onText(/\/setmsg/, async (msg) => {
    if (!isAdmin(msg)) return;
    waiting[msg.chat.id] = "msg";
    await bot.sendMessage(msg.chat.id, `✏️ ${b("Send the new approval message now.")}\n\n${b("Send")} /cancel ${b("to abort.")}`).catch(console.error);
  });

  bot.onText(/\/showmsg/, async (msg) => {
    if (!isAdmin(msg)) return;
    const rows = await db.select().from(settingsTable).where(eq(settingsTable.key, "approval_message"));
    const current = rows[0]?.value ?? DEFAULT_APPROVAL_MSG;
    await bot.sendMessage(msg.chat.id, `📋 ${b("Current approval message")}:\n\n${current}`, { disable_web_page_preview: true }).catch(console.error);
  });

  bot.onText(/\/setlink/, async (msg) => {
    if (!isAdmin(msg)) return;
    waiting[msg.chat.id] = "link";
    const rows = await db.select().from(settingsTable).where(eq(settingsTable.key, "activate_url"));
    const current = rows[0]?.value ?? DEFAULT_ACTIVATE_URL;
    await bot.sendMessage(msg.chat.id, `🔗 ${b("Current activation link")}:\n${current}\n\n✏️ ${b("Send the new activation link now.")}\n\n${b("Format")}: http://IP:PORT/path\n${b("Send")} /cancel ${b("to abort.")}`).catch(console.error);
  });

  bot.onText(/\/showlink/, async (msg) => {
    if (!isAdmin(msg)) return;
    const rows = await db.select().from(settingsTable).where(eq(settingsTable.key, "activate_url"));
    const current = rows[0]?.value ?? DEFAULT_ACTIVATE_URL;
    await bot.sendMessage(msg.chat.id, `🔗 ${b("Current activation link")}:\n\n${current}\n\n${b("Full example with params")}:\n${current}?key=YOURKEY&tid=USERID`, { disable_web_page_preview: true }).catch(console.error);
  });

  bot.onText(/\/cancel/, async (msg) => {
    if (!isAdmin(msg)) return;
    waiting[msg.chat.id] = null;
    waitingEditKey[msg.chat.id] = null;
    await bot.sendMessage(msg.chat.id, `🚫 ${b("Cancelled")}`).catch(console.error);
  });

  bot.on("callback_query", async (query) => {
    if (String(query.from.id) !== adminId) return;
    const data = query.data ?? "";
    const chatId = query.message?.chat.id;
    if (!chatId) return;

    if (data.startsWith("editdur_")) {
      const key = data.slice("editdur_".length);
      waitingEditKey[chatId] = { key, field: "durationHours" };
      await bot.sendMessage(chatId, `⏳ ${b("Send new duration for key")}: ${key}\n\n${b("Examples")}:\n• 1h, 2h, 12h\n• 1d, 7d, 30d\n• 1d6h`).catch(console.error);
    }
    if (data.startsWith("editmaxdev_")) {
      const key = data.slice("editmaxdev_".length);
      waitingEditKey[chatId] = { key, field: "maxDevices" };
      await bot.sendMessage(chatId, `📱 ${b("Send new max device limit for key")}: ${key}`).catch(console.error);
    }
    if (data.startsWith("resetdev_")) {
      const key = data.slice("resetdev_".length);
      await db.update(keysTable).set({ deviceCount: 0 }).where(eq(keysTable.key, key));
      await bot.sendMessage(chatId, `🔄 ${b("Device count reset to")} 0 ${b("for key")}: ${key}`).catch(console.error);
    }
    await bot.answerCallbackQuery(query.id).catch(() => {});
  });

  bot.on("message", async (msg) => {
    if (!isAdmin(msg)) return;
    const text = msg.text;
    if (!text || text.startsWith("/")) return;

    const state = waiting[msg.chat.id];

    if (state === "msg") {
      waiting[msg.chat.id] = null;
      await upsertSetting("approval_message", text);
      await bot.sendMessage(msg.chat.id, `✅ ${b("Approval message updated!")}\n\n${b("Preview")}:\n\n${text}`, { disable_web_page_preview: true }).catch(console.error);
      return;
    }

    if (state === "link") {
      waiting[msg.chat.id] = null;
      const trimmed = text.trim();
      if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
        await bot.sendMessage(msg.chat.id, `❌ ${b("Invalid URL. Must start with http:// or https://")}\n\n${b("Send")} /setlink ${b("to try again.")}`).catch(console.error);
        return;
      }
      await upsertSetting("activate_url", trimmed);
      await bot.sendMessage(msg.chat.id, `✅ ${b("Activation link updated!")}\n\n🔗 ${trimmed}\n\n${b("Full example")}:\n${trimmed}?key=YOURKEY&tid=USERID`, { disable_web_page_preview: true }).catch(console.error);
      return;
    }

    const editing = waitingEditKey[msg.chat.id];
    if (editing) {
      waitingEditKey[msg.chat.id] = null;
      if (editing.field === "durationHours") {
        const hours = parseDuration(text);
        if (hours === null) {
          await bot.sendMessage(msg.chat.id, `❌ ${b("Invalid duration format.")}\n\n${b("Examples")}:\n• 1h, 2h, 12h\n• 1d, 7d, 30d\n• 1d6h`).catch(console.error);
          return;
        }
        await db.update(keysTable).set({ durationHours: hours }).where(eq(keysTable.key, editing.key));
        await bot.sendMessage(msg.chat.id, `✅ ${b("Updated!")}\n\n🔑 ${b("Key")}: ${editing.key}\n⏳ ${b("Duration")}: ${formatDuration(hours)}`).catch(console.error);
      } else {
        const value = parseInt(text, 10);
        if (isNaN(value) || value < 0) {
          await bot.sendMessage(msg.chat.id, `❌ ${b("Please send a valid positive number")}`).catch(console.error);
          return;
        }
        await db.update(keysTable).set({ maxDevices: value }).where(eq(keysTable.key, editing.key));
        await bot.sendMessage(msg.chat.id, `✅ ${b("Updated!")}\n\n🔑 ${b("Key")}: ${editing.key}\n📱 ${b("Max Devices")}: ${value}`).catch(console.error);
      }
    }
  });

  bot.on("polling_error", (err) => console.error("adminBot polling error:", err));
  console.log("✅ Admin bot started");
  return bot;
}
