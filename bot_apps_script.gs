// Задача №2 для Google Apps Script (привязать к Google Таблице с листом "Задача 2").
// 1. Вставьте свой токен от @BotFather в BOT_TOKEN.
// 2. Разверните как Web App (Execute as: Me, Who has access: Anyone).
// 3. Вызовите один раз setWebhook(), подставив полученный Web App URL.

const BOT_TOKEN = 'PASTE_TELEGRAM_BOT_TOKEN_HERE';
const SHEET_NAME = 'Задача 2';
const WEB_APP_URL = 'PASTE_DEPLOYED_WEB_APP_URL_HERE';

function doPost(e) {
  try {
    const update = JSON.parse(e.postData.contents);
    const msg = update.message;
    if (!msg || !msg.text) return ContentService.createTextOutput('OK');

    const chatId = msg.chat.id;
    const text = msg.text.trim();
    const user = msg.from ? (msg.from.username ? '@' + msg.from.username : msg.from.first_name) : '';

    if (text === '/start') {
      sendMessage(chatId, 'Привет! Отправь мне любой email, и я сохраню его в Google Таблицу на лист «Задача 2».');
      return ContentService.createTextOutput('OK');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(text)) {
      sendMessage(chatId, 'Похоже, это не email. Пришли адрес в формате name@example.com');
      return ContentService.createTextOutput('OK');
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(['Дата и время', 'Email', 'От кого (Telegram)', 'Chat ID']);
    }
    sheet.appendRow([new Date(), text, user, String(chatId)]);
    sendMessage(chatId, 'Сохранил ' + text + ' в таблицу (лист «Задача 2»).');
  } catch (err) {
    console.error(err);
  }
  return ContentService.createTextOutput('OK');
}

function sendMessage(chatId, text) {
  UrlFetchApp.fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ chat_id: chatId, text: text })
  });
}

function setWebhook() {
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/setWebhook?url=' + encodeURIComponent(WEB_APP_URL));
  Logger.log(res.getContentText());
}
