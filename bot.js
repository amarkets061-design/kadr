require('dotenv').config();

const TelegramBot = require('node-telegram-bot-api');
const express = require('express');
const path = require('path');
const crypto = require('crypto');

const TOKEN = process.env.BOT_TOKEN;
const PORT = process.env.PORT || 3000;
const APP_URL = process.env.MINI_APP_URL;
const ADMIN_IDS = (process.env.ADMIN_IDS || '').split(',').map(id => id.trim()).filter(Boolean);

if (!TOKEN) {
  console.error('BOT_TOKEN topilmadi!');
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });
const app = express();
function verifyTelegramInitData(initData) {
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;

    params.delete('hash');

    const dataCheckString = [...params.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(TOKEN)
      .digest();

    const calculatedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    if (calculatedHash.length !== hash.length) return null;

    if (!crypto.timingSafeEqual(
      Buffer.from(calculatedHash, 'hex'),
      Buffer.from(hash, 'hex')
    )) return null;

    const authDate = Number(params.get('auth_date'));
    if (!authDate || Math.abs(Date.now() / 1000 - authDate) > 86400) {
      return null;
    }

    return JSON.parse(params.get('user') || 'null');
  } catch {
    return null;
  }
}

const fs = require("fs");
const MOVIES_FILE = path.join(__dirname, "data", "movies.json");
function readMovies() {
  try { return JSON.parse(fs.readFileSync(MOVIES_FILE, "utf8")); }
  catch { return []; }
}
app.get("/api/movies", (req, res) => {
  res.json({ success: true, movies: readMovies() });
});

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.post('/api/profile', (req, res) => {
  const user = verifyTelegramInitData(req.body.initData || '');

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Telegram tekshiruvidan o‘tmadi'
    });
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      first_name: user.first_name,
      username: user.username || null
    },
    isAdmin: ADMIN_IDS.includes(String(user.id))
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

bot.onText(/\/admin/, (msg) => { if (!ADMIN_IDS.includes(String(msg.from.id))) return bot.sendMessage(msg.chat.id, "⛔ Siz administrator emassiz!"); bot.sendMessage(msg.chat.id, "👑 KADR ADMIN PANEL"); });

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;

  bot.sendMessage(
    chatId,
    '🎬 KADR kino olamiga xush kelibsiz!\n\nPremium kino platformamizga marhamat!',
    {
      reply_markup: {
        keyboard: [[
          {
            text: '🎬 KADR ilovasini ochish',
            web_app: { url: APP_URL || 'https://example.com' }
          }
        ]],
        resize_keyboard: true
      }
    }
  );
});

app.listen(PORT, () => {
  console.log(`KADR serveri ${PORT}-portda ishlayapti.`);
});

console.log('KADR bot ishga tushdi!');
