require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");
const http = require("http");

// ── Config ────────────────────────────────────────────────────────────────
const TOKEN = process.env.BOT_TOKEN;
const WEB_APP_URL = process.env.WEB_APP_URL;
const RENDER_URL = process.env.RENDER_URL; // e.g. https://dorkbot-bot.onrender.com
const PORT = process.env.PORT || 3000;

if (!TOKEN) throw new Error("❌ BOT_TOKEN not set in .env");
if (!WEB_APP_URL) throw new Error("❌ WEB_APP_URL not set in .env");

// ── HTTP Server (Render requires a port to keep service alive) ────────────
const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", bot: "DorkBot", uptime: Math.floor(process.uptime()) + "s" }));
  } else {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("🤖 DorkBot is alive!");
  }
});

server.listen(PORT, () => {
  console.log(`✅ HTTP server running on port ${PORT}`);
});

// ── Self-ping every 14 min (prevents Render free tier from sleeping) ──────
if (RENDER_URL) {
  const pingUrl = new URL("/health", RENDER_URL);
  setInterval(() => {
    http.get(pingUrl.href, (res) => {
      console.log(`💓 Keep-alive ping OK — ${new Date().toISOString()} [${res.statusCode}]`);
    }).on("error", (err) => {
      console.error("Keep-alive ping failed:", err.message);
    });
  }, 14 * 60 * 1000); // every 14 minutes
  console.log(`💓 Keep-alive enabled → ${pingUrl.href}`);
} else {
  console.warn("⚠️  RENDER_URL not set — add it in Render environment variables");
}

// ── Telegram Bot ──────────────────────────────────────────────────────────
const bot = new TelegramBot(TOKEN, { polling: true });
console.log("🤖 DorkBot Telegram bot running...");
console.log(`🌐 Mini App: ${WEB_APP_URL}`);

// ── Inline keyboard ───────────────────────────────────────────────────────
const mainKeyboard = {
  inline_keyboard: [
    [{ text: "🔍 Open DorkBot", web_app: { url: WEB_APP_URL } }],
    [
      { text: "⚡ AI Generator", callback_data: "tab_ai" },
      { text: "🔧 Manual Builder", callback_data: "tab_manual" },
    ],
    [{ text: "📋 Templates", callback_data: "tab_templates" }],
    [{ text: "ℹ️ Help", callback_data: "help" }],
  ],
};

// ── /start ────────────────────────────────────────────────────────────────
bot.onText(/\/start/, (msg) => {
  const name = msg.from?.first_name || "Hacker";
  bot.sendMessage(
    msg.chat.id,
    `*🔍 Welcome to DorkBot, ${name}!*\n\n` +
      `Advanced Google dorking powered by AI.\n\n` +
      `*What you can do:*\n` +
      `• ⚡ Describe what you want — AI builds the query\n` +
      `• 🔧 Build queries manually with operator buttons\n` +
      `• 📋 Use 12 pre-built recon templates\n\n` +
      `_For ethical security research only._`,
    { parse_mode: "Markdown", reply_markup: mainKeyboard }
  );
});

// ── /help ─────────────────────────────────────────────────────────────────
bot.onText(/\/help/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    `*🛠️ DorkBot Help*\n\n` +
      `*Commands:*\n` +
      `/start — Launch the bot\n` +
      `/dork — Open the Mini App directly\n` +
      `/operators — List all Google operators\n` +
      `/templates — Show quick templates\n` +
      `/help — Show this message\n\n` +
      `*Supported Operators:*\n` +
      "`site:` `filetype:` `inurl:` `intitle:`\n" +
      "`intext:` `ext:` `cache:` `related:`\n" +
      '`"exact"` `-exclude` `OR`\n\n' +
      `*Example:*\n\`site:gov filetype:pdf intext:confidential\``,
    { parse_mode: "Markdown" }
  );
});

// ── /dork ─────────────────────────────────────────────────────────────────
bot.onText(/\/dork/, (msg) => {
  bot.sendMessage(msg.chat.id, "🔍 *Launch DorkBot:*", {
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [[{ text: "🚀 Open DorkBot", web_app: { url: WEB_APP_URL } }]],
    },
  });
});

// ── /operators ────────────────────────────────────────────────────────────
bot.onText(/\/operators/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    `*📖 Google Dork Operators*\n\n` +
      `\`site:example.com\` — Limit to domain\n` +
      `\`filetype:pdf\` — File type\n` +
      `\`inurl:admin\` — Word in URL\n` +
      `\`intitle:login\` — Word in title\n` +
      `\`intext:password\` — Word in body\n` +
      `\`ext:log\` — File extension\n` +
      `\`cache:example.com\` — Cached version\n` +
      `\`related:example.com\` — Related sites\n` +
      `\`"exact phrase"\` — Exact match\n` +
      `\`-word\` — Exclude term\n` +
      `\`term1 OR term2\` — Either term\n\n` +
      `\`site:gov filetype:xls intext:salary\``,
    { parse_mode: "Markdown" }
  );
});

// ── /templates ────────────────────────────────────────────────────────────
bot.onText(/\/templates/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    `*📋 Quick Dork Templates*\n\n` +
      `📂 *Open Dirs:*\n\`intitle:"index of" "parent directory"\`\n\n` +
      `🔑 *Exposed Configs:*\n\`filetype:env "DB_PASSWORD"\`\n\n` +
      `📋 *Login Pages:*\n\`inurl:login intitle:login\`\n\n` +
      `📝 *Exposed Logs:*\n\`ext:log intext:"error"\`\n\n` +
      `🗄️ *SQL Dumps:*\n\`filetype:sql intext:"INSERT INTO"\`\n\n` +
      `_Open the app for all 12 templates_ ↓`,
    {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [[{ text: "📋 All Templates", web_app: { url: WEB_APP_URL } }]],
      },
    }
  );
});

// ── Callback query handler ────────────────────────────────────────────────
bot.on("callback_query", (query) => {
  const chatId = query.message.chat.id;
  if (query.data === "help") {
    bot.answerCallbackQuery(query.id);
    bot.sendMessage(chatId, "Use /help to see all commands.");
    return;
  }
  if (query.data?.startsWith("tab_")) {
    bot.answerCallbackQuery(query.id, { text: "Opening DorkBot..." });
    bot.sendMessage(chatId, "🔍 *Tap to open:*", {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [[{ text: "🚀 Open DorkBot", web_app: { url: WEB_APP_URL } }]],
      },
    });
    return;
  }
  bot.answerCallbackQuery(query.id);
});

// ── Persistent menu button (shows in Telegram chat input bar) ─────────────
bot.setChatMenuButton({
  menu_button: { type: "web_app", text: "🔍 DorkBot", web_app: { url: WEB_APP_URL } },
}).then(() => console.log("✅ Menu button set"))
  .catch((e) => console.error("Menu button error:", e.message));

bot.on("polling_error", (err) => console.error("Polling error:", err.message));
