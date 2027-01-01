
const DB_NAME = 'NexDatabase';
const DB_VERSION = 3;

let db = null;
let dbPromise = null;

// راه‌اندازی دیتابیس
function initDatabase() {
    if (db) return Promise.resolve(db);
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            dbPromise = null;
            reject(new Error('مرورگر از IndexedDB پشتیبانی نمی‌کند.'));
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);
        let settled = false;

        request.onupgradeneeded = (event) => {
            const database = event.target.result;

            let store;

            if (!database.objectStoreNames.contains('messages')) {
                store = database.createObjectStore('messages', {
                    keyPath: 'id',
                    autoIncrement: true
                });
            } else {
                store = event.target.transaction.objectStore('messages');
            }

            if (!store.indexNames.contains('chatId')) {
                store.createIndex('chatId', 'chatId', {
                    unique: false
                });
            }
        };

        request.onsuccess = (event) => {
            const database = event.target.result;

            db = database;

            database.onversionchange = () => {
                database.close();
                db = null;
                dbPromise = null;
            };

            if (!settled) {
                settled = true;
                resolve(database);
            }
        };

        request.onerror = () => {
            if (!settled) {
                settled = true;
                dbPromise = null;
                reject(request.error);
            }
        };

        request.onblocked = () => {
            console.warn('دیتابیس منتظر بسته‌شدن اتصال قبلی است.');
        };
    });

    return dbPromise;
}

// ذخیره پیام
async function saveMessage(chatId, text, sender, status = 'sent', replyTo = null) {
    const database = await initDatabase();
    if (!chatId || typeof text !== 'string' || !sender) throw new Error('اطلاعات پیام معتبر نیست.');
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['messages'], 'readwrite');
        const store = transaction.objectStore('messages');
        const record = {
            chatId: String(chatId), text, sender: String(sender),
            timestamp: Date.now(), status: String(status || 'sent')
        };
        if (replyTo && typeof replyTo === 'object') record.replyTo = replyTo;
        const request = store.add(record);
        transaction.oncomplete = () => resolve(request.result);
        transaction.onerror = () => reject(transaction.error || new Error('خطا در ذخیره پیام'));
        transaction.onabort = () => reject(transaction.error || new Error('ذخیره پیام لغو شد'));
    });
}

async function updateMessageStatus(messageId, status) {
    const database = await initDatabase();
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['messages'], 'readwrite');
        const store = transaction.objectStore('messages');
        const request = store.get(Number(messageId));
        request.onsuccess = () => {
            const message = request.result;
            if (!message) return;
            message.status = String(status);
            store.put(message);
        };
        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error || new Error('خطا در به‌روزرسانی وضعیت پیام'));
        transaction.onabort = () => reject(transaction.error || new Error('به‌روزرسانی وضعیت پیام لغو شد'));
    });
}

async function updateMessageText(messageId, text) {
    const database = await initDatabase();
    if (!messageId || typeof text !== 'string' || !text.trim()) {
        throw new Error('متن یا شناسه پیام معتبر نیست.');
    }
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['messages'], 'readwrite');
        const store = transaction.objectStore('messages');
        const request = store.get(Number(messageId));
        request.onsuccess = () => {
            const message = request.result;
            if (!message) {
                reject(new Error('پیام موردنظر پیدا نشد.'));
                return;
            }
            message.text = text;
            message.editedAt = Date.now();
            store.put(message);
        };
        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error || new Error('خطا در ویرایش پیام'));
        transaction.onabort = () => reject(transaction.error || new Error('ویرایش پیام لغو شد'));
    });
}

// حذف یک پیام از یک گفتگوی مشخص
async function deleteMessage(chatId, messageId) {
    const database = await initDatabase();
    if (!chatId || messageId === undefined || messageId === null || messageId === '') {
        throw new Error('شناسه پیام معتبر نیست.');
    }
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['messages'], 'readwrite');
        const store = transaction.objectStore('messages');
        const request = store.get(Number(messageId));
        let removed = false;
        request.onsuccess = () => {
            const record = request.result;
            if (!record || String(record.chatId) !== String(chatId)) return;
            store.delete(Number(messageId));
            removed = true;
        };
        transaction.oncomplete = () => resolve(removed);
        transaction.onerror = () => reject(transaction.error || new Error('حذف پیام انجام نشد.'));
        transaction.onabort = () => reject(transaction.error || new Error('حذف پیام لغو شد.'));
    });
}

// دریافت پیام‌های یک گفتگو
async function getMessages(chatId) {
    const database = await initDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(
            ['messages'],
            'readonly'
        );

        const store = transaction.objectStore('messages');
        const index = store.index('chatId');

        const request = index.getAll(
            IDBKeyRange.only(String(chatId))
        );
        let messages = [];

        request.onsuccess = () => {
            messages = request.result || [];
            messages.sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0));
        };

        request.onerror = () => {
            reject(request.error || new Error('خطا در دریافت پیام‌ها'));
        };

        transaction.oncomplete = () => resolve(messages);
        transaction.onerror = () => reject(transaction.error || new Error('تراکنش دریافت پیام ناموفق بود.'));
        transaction.onabort = () => reject(transaction.error || new Error('تراکنش دریافت پیام لغو شد.'));
    });
}

// تغییر شناسه گفتگو هنگام تغییر نام کانال؛ تاریخچه پیام‌ها حفظ می‌شود.
async function renameChatMessages(oldChatId, newChatId) {
    const database = await initDatabase();
    if (!oldChatId || !newChatId || oldChatId === newChatId) return true;
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['messages'], 'readwrite');
        const store = transaction.objectStore('messages');
        const index = store.index('chatId');
        const request = index.openCursor(IDBKeyRange.only(String(oldChatId)));
        request.onsuccess = () => {
            const cursor = request.result;
            if (!cursor) return;
            const message = cursor.value;
            message.chatId = String(newChatId);
            cursor.update(message);
            cursor.continue();
        };
        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error || new Error('خطا در انتقال تاریخچه گفتگو'));
        transaction.onabort = () => reject(transaction.error || new Error('انتقال تاریخچه گفتگو لغو شد'));
    });
}

// پاک‌کردن پیام‌های یک گفتگو
async function clearMessages(chatId) {
    const database = await initDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['messages'], 'readwrite');
        const store = transaction.objectStore('messages');
        const index = store.index('chatId');
        const request = index.openCursor(IDBKeyRange.only(String(chatId)));

        request.onsuccess = () => {
            const cursor = request.result;
            if (cursor) {
                cursor.delete();
                cursor.continue();
            }
        };

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error || new Error('خطا در پاک‌کردن تاریخچه'));
        transaction.onabort = () => reject(transaction.error || new Error('پاک‌کردن تاریخچه لغو شد'));
    });
}

// رابط عمومی دیتابیس
const DB = Object.freeze({
    initDatabase,
    saveMessage,
    getMessages,
    updateMessageStatus,
    updateMessageText,
    deleteMessage,
    renameChatMessages,
    clearMessages
});

// در دسترس قرار دادن برای script.js
window.DB = DB;

// راه‌اندازی اولیه
initDatabase().catch(error => {
    console.error('خطا در راه‌اندازی NEX Database:', error);
});
