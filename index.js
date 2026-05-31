const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');

const token = '8883392296:AAErAcRtJFepB3Jisn0VqUu-rfjYSEiOd0c';
const adminId = '8245269289';

const bot = new TelegramBot(token, { polling: true });

let waitingKey = {};

bot.onText(/\/start/, (msg) => {

const chatId = msg.chat.id;

bot.sendMessage(chatId,

`🔥 BFUN IOS SYSTEM

🟢 Status: Online`,

{
reply_markup: {
keyboard: [
['🔐 Activate IP'],
['📡 My IP']
],
resize_keyboard: true
}
});

});

bot.on('message', async (msg) => {

const chatId = msg.chat.id;
const text = msg.text;

if(text === '🔐 Activate IP') {

waitingKey[chatId] = true;

return bot.sendMessage(chatId,

'🔑 Send Your Key');
}

if(waitingKey[chatId]) {

waitingKey[chatId] = false;

let keys = JSON.parse(fs.readFileSync('keys.json'));

const found = keys.find(k => k.key === text);

if(!found) {

return bot.sendMessage(chatId,

'❌ Invalid Key');
}

if(found.used) {

return bot.sendMessage(chatId,

'⚠️ Key Already Used');
}

found.used = true;

fs.writeFileSync('keys.json',

JSON.stringify(keys,null,2));

bot.sendMessage(adminId,

`🔥 New User

👤 ${msg.from.first_name}
🆔 ${chatId}
🔑 ${text}`,

{
reply_markup: {
inline_keyboard: [
[
{
text:'✅ Approve',
callback_data:`approve_${chatId}`
},
{
text:'❌ Reject',
callback_data:`reject_${chatId}`
}
]
]
}
});

bot.sendMessage(chatId,

'⌛ Waiting For Approval');
}

});

bot.on('callback_query', (query) => {

const data = query.data;

if(data.startsWith('approve_')) {

const id = data.split('_')[1];

bot.sendMessage(id,

'✅ Approved Successfully');
}

if(data.startsWith('reject_')) {

const id = data.split('_')[1];

bot.sendMessage(id,

'❌ Rejected');
}

});
