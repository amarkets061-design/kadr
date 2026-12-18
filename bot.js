require('dotenv').config();

const TelegramBot = require('node-telegram-bot-api');
const express = require('express');
const path = require('path');

const TOKEN = process.env.BOT_TOKEN;
const PORT = process.env.PORT || 3000;
const APP_URL = process.env.MINI_APP_URL;

if (!TOKEN) {
  console.error('BOT_TOKEN topilmadi!');
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });
const app = express();

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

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
