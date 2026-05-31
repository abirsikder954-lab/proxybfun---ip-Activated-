const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');

const adminToken = '8761080028:AAHXio0Q7coGHnAS9VZ7Hlw_pEDtm88D7R8';
const adminId = '8245269289';

const bot = new TelegramBot(adminToken, { polling: true });

bot.onText(/\/start/, (msg) => {

if(String(msg.chat.id) !== adminId) return;

bot.sendMessage(msg.chat.id,

`👑 ADMIN PANEL

/addkey KEY DAYS
/delkey KEY
/keys`);

});

bot.onText(/\/addkey (.+) (.+)/, (msg, match) => {

if(String(msg.chat.id) !== adminId) return;

const key = match[1];
const days = match[2];

let keys = JSON.parse(fs.readFileSync('keys.json'));

keys.push({
key:key,
days:days,
used:false
});

fs.writeFileSync('keys.json',

JSON.stringify(keys,null,2));

bot.sendMessage(msg.chat.id,

`✅ Key Added

🔑 ${key}
⏳ ${days} Days`);
});

bot.onText(/\/delkey (.+)/, (msg, match) => {

if(String(msg.chat.id) !== adminId) return;

const key = match[1];

let keys = JSON.parse(fs.readFileSync('keys.json'));

keys = keys.filter(k => k.key !== key);

fs.writeFileSync('keys.json',

JSON.stringify(keys,null,2));

bot.sendMessage(msg.chat.id,

'🗑 Key Deleted');
});

bot.onText(/\/keys/, (msg) => {

if(String(msg.chat.id) !== adminId) return;

let keys = JSON.parse(fs.readFileSync('keys.json'));

if(keys.length === 0) {

return bot.sendMessage(msg.chat.id,

'❌ No Keys');
}

let text = '🔑 ALL KEYS\n\n';

keys.forEach(k => {

text += `🔑 ${k.key}
⏳ ${k.days} Days
📌 Used: ${k.used}

`;
});

bot.sendMessage(msg.chat.id,text);

});
