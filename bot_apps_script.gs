// Задача №2 для Google Apps Script (привязать к Google Таблице с листом "Задача 2").
// 1. Вставьте свой токен от @BotFather в BOT_TOKEN.
// 2. Разверните как Web App (Выполнять от имени: Я, У кого есть доступ: Все).
// 3. Подставьте полученный Web App URL в WEB_APP_URL, сохраните и один раз запустите setWebhook().
// После правки кода обязательно: Deploy -> Manage deployments -> Edit -> Version: New version -> Deploy.

const BOT_TOKEN = 'PASTE_TELEGRAM_BOT_TOKEN_HERE';
const SHEET_NAME = 'Задача 2';
const WEB_APP_URL = 'PASTE_DEPLOYED_WEB_APP_URL_HERE';

function doGet() {
  return HtmlService.createHtmlOutput('OK: Telegram webhook for "' + SHEET_NAME + '" is running.');
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return HtmlService.createHtmlOutput('OK');
    }
    const update = JSON.parse(e.postData.contents);

    // Защита от повторной доставки одного и того же сообщения от Telegram
    if (update.update_id !== undefined) {
      const cache = CacheService.getScriptLock ? CacheService.getScriptCache() : null;
      const key = 'tg_upd_' + update.update_id;
      if (cache) {
        if (cache.get(key)) {
          return HtmlService.createHtmlOutput('OK');
        }
        cache.put(key, '1', 21600);
      }
    }

    const msg = update.message || update.edited_message;
    if (!msg || !msg.text) return HtmlService.createHtmlOutput('OK');

    const chatId = msg.chat.id;
    const text = msg.text.trim();
    const user = msg.from
      ? (msg.from.username ? '@' + msg.from.username : (msg.from.first_name || ''))
      : '';

    if (text.startsWith('/start')) {
      sendMessage(
        chatId,
        'Привет! Отправь мне любой email, и я сохраню его в Google Таблицу на лист «Задача 2».'
      );
      return HtmlService.createHtmlOutput('OK');
    }

    // Находим email как при прямом вводе, так и внутри короткой фразы (без хвостовой пунктуации)
    const match = text.match(/[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    if (!match) {
      sendMessage(chatId, 'Не нашёл email в сообщении. Пришли адрес в формате name@example.com');
      return HtmlService.createHtmlOutput('OK');
    }
    const email = match[0];
    const safeUser = /^[=+\-@]/.test(user) ? "'" + user : user;

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      let sheet = ss.getSheetByName(SHEET_NAME);
      if (!sheet) {
        sheet = ss.insertSheet(SHEET_NAME);
      }
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(['Дата и время', 'Email', 'От кого (Telegram)', 'Chat ID']);
      }
      sheet.appendRow([new Date(), email, safeUser, String(chatId)]);
    } finally {
      lock.releaseLock();
    }
    sendMessage(chatId, 'Сохранил ' + email + ' в таблицу (лист «Задача 2»).');
  } catch (err) {
    console.error(err);
  }
  return HtmlService.createHtmlOutput('OK');
}

function sendMessage(chatId, text) {
  UrlFetchApp.fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ chat_id: chatId, text: text }),
    muteHttpExceptions: true
  });
}

function setWebhook() {
  if (BOT_TOKEN.includes('PASTE_') || WEB_APP_URL.includes('PASTE_')) {
    throw new Error('Заполните BOT_TOKEN и WEB_APP_URL перед вызовом setWebhook().');
  }
  const url = 'https://api.telegram.org/bot' + BOT_TOKEN
    + '/setWebhook?url=' + encodeURIComponent(WEB_APP_URL)
    + '&drop_pending_updates=true';
  const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  Logger.log(res.getContentText());
}

function getWebhookInfo() {
  const res = UrlFetchApp.fetch(
    'https://api.telegram.org/bot' + BOT_TOKEN + '/getWebhookInfo',
    { muteHttpExceptions: true }
  );
  Logger.log(res.getContentText());
}
