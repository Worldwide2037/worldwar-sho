
/* ==========================================
   NEX - Main Application
   Updated: Chat Preview + Database Compatibility
========================================== */


// --- 1. مدیریت تب‌ها ---

function switchTab(tabName) {
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });

    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
    });

    const targetTab = document.getElementById('tab-' + tabName);
    const targetNav = document.getElementById('nav-' + tabName);

    if (targetTab && targetNav) {
        targetTab.classList.add('active');
        targetNav.classList.add('active');
    }

    const headerTitle = document.getElementById('mainHeaderTitle');

    if (headerTitle) {
        headerTitle.style.visibility =
            tabName === 'chats' ? 'visible' : 'hidden';
    }
}


// --- جستجوی مستقل گفتگوها ---

function openChatSearch() {
    const screen = document.getElementById('chatSearchScreen');
    const input = document.getElementById('chatSearchInput');

    if (!screen || !input) return;

    screen.classList.add('open');
    screen.setAttribute('aria-hidden', 'false');
    input.value = '';
    renderChatSearchResults('');

    setTimeout(() => input.focus(), 50);
}

function closeChatSearch() {
    const screen = document.getElementById('chatSearchScreen');
    const input = document.getElementById('chatSearchInput');

    if (!screen) return;

    screen.classList.remove('open');
    screen.setAttribute('aria-hidden', 'true');

    if (input) input.value = '';
}

function renderChatSearchResults(query) {
    const source = document.getElementById('mainChatList');
    const results = document.getElementById('chatSearchResults');

    if (!source || !results) return;

    const normalizedQuery = String(query || '').trim().toLocaleLowerCase();
    results.innerHTML = '';

    const chats = [...source.querySelectorAll('.chat-item')].filter(item => {
        const title = item.querySelector('.chat-info h4')?.textContent || '';
        const preview = item.querySelector('.chat-info p')?.textContent || '';
        return !normalizedQuery ||
            title.toLocaleLowerCase().includes(normalizedQuery) ||
            preview.toLocaleLowerCase().includes(normalizedQuery);
    });

    const botFatherQuery = normalizedQuery
        .replace(/@/g, '')
        .replace(/\\s+/g, '');
    const showBotFather = botFatherQuery.includes('botfather');

    if (!chats.length && !showBotFather) {
        results.innerHTML = '<div class="chat-search-hint">گفتگویی با این نام پیدا نشد.</div>';
        return;
    }

    chats.forEach(item => {
        const title = item.querySelector('.chat-info h4')?.textContent.trim() || '';
        const preview = item.querySelector('.chat-info p')?.textContent.trim() || '';
        const avatar = item.querySelector('.chat-avatar');
        const icon = avatar?.querySelector('i')?.className || 'fas fa-user';
        const groups = JSON.parse(localStorage.getItem('nexGroups')) || {};
        const type = item.dataset.chatType === 'bot'
            ? (title === 'تیم NEX' ? 'nex' : 'botfather')
            : (title === 'پیام‌های ذخیره شده'
                ? 'saved'
                : (groups[title] ? 'group' : 'normal'));

        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'chat-search-result';

        const avatarCopy = document.createElement('span');
        avatarCopy.className = 'chat-search-avatar ' +
            (avatar?.classList.contains('bg-green') ? 'bg-green' :
             avatar?.classList.contains('bg-blue') ? 'bg-blue' :
             avatar?.classList.contains('bg-purple') ? 'bg-purple' : 'bg-gray');

        const iconElement = document.createElement('i');
        iconElement.className = icon;
        avatarCopy.appendChild(iconElement);

        const info = document.createElement('span');
        info.className = 'chat-search-info';

        const name = document.createElement('strong');
        name.textContent = title;

        const detail = document.createElement('small');
        detail.textContent = preview;

        info.appendChild(name);
        info.appendChild(detail);
        row.appendChild(avatarCopy);
        row.appendChild(info);

        row.addEventListener('click', () => {
            closeChatSearch();
            openChat(title, type);
        });

        results.appendChild(row);
    });

    // نمایش بات فادر فقط هنگام جستجوی نام یا آیدی آن
    if (showBotFather) {
        const botFatherRow = document.createElement('button');
        botFatherRow.type = 'button';
        botFatherRow.className = 'chat-search-result';

        const botFatherAvatar = document.createElement('span');
        botFatherAvatar.className = 'chat-search-avatar bg-blue';
        const botFatherIcon = document.createElement('i');
        botFatherIcon.className = 'fas fa-robot';
        botFatherAvatar.appendChild(botFatherIcon);

        const botFatherInfo = document.createElement('span');
        botFatherInfo.className = 'chat-search-info';
        const botFatherName = document.createElement('strong');
        botFatherName.textContent = 'BotFather';
        const botFatherUsername = document.createElement('small');
        botFatherUsername.textContent = '@BOTFATHER';
        botFatherInfo.appendChild(botFatherName);
        botFatherInfo.appendChild(botFatherUsername);

        botFatherRow.appendChild(botFatherAvatar);
        botFatherRow.appendChild(botFatherInfo);
        botFatherRow.addEventListener('click', () => {
            closeChatSearch();
            openChat('BOTFATHER', 'botfather');
        });
        results.appendChild(botFatherRow);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('chatSearchInput');

    if (input) {
        input.addEventListener('input', () => {
            renderChatSearchResults(input.value);
        });
    }

    const folderTabs = document.getElementById('chatFolderTabs');
    if (folderTabs) {
        folderTabs.addEventListener('click', event => {
            const button = event.target.closest('[data-folder]');
            if (button) setChatFolder(button.dataset.folder);
        });
    }

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') closeChatSearch();
    });
});



// --- 2. تغییر تم ---

function toggleTheme() {
    const body = document.body;

    body.classList.toggle('light-theme');

    localStorage.setItem(
        'nexTheme',
        body.classList.contains('light-theme') ? 'light' : 'dark'
    );
}


// --- 4. ابزارهای دیتابیس ---
// سازگار با نسخه قدیمی و نسخه جدید database.js

async function getChatMessages(chatId) {
    // نسخه جدید دیتابیس
    if (
        window.DB &&
        typeof window.DB.getMessages === 'function'
    ) {
        return await window.DB.getMessages(chatId);
    }

    // نسخه قدیمی دیتابیس
    if (typeof window.initDatabase === 'function') {
        await window.initDatabase();
    }

    if (typeof window.getMessages === 'function') {
        return await window.getMessages(chatId);
    }

    throw new Error('تابع دریافت پیام در دیتابیس پیدا نشد.');
}


async function clearChatHistory(chatId) {
    if (window.DB && typeof window.DB.clearMessages === 'function') {
        return await window.DB.clearMessages(chatId);
    }
    if (typeof window.initDatabase === 'function') await window.initDatabase();
    if (typeof window.clearMessages === 'function') return await window.clearMessages(chatId);
    throw new Error('تابع پاک‌کردن تاریخچه در دیتابیس پیدا نشد.');
}


async function saveChatMessage(chatId, text, sender, status = 'sent', replyTo = null) {
    if (window.DB && typeof window.DB.saveMessage === 'function') return await window.DB.saveMessage(chatId, text, sender, status, replyTo);
    if (typeof window.initDatabase === 'function') await window.initDatabase();
    if (typeof window.saveMessage === 'function') return await window.saveMessage(chatId, text, sender, status, replyTo);
    throw new Error('تابع ذخیره پیام در دیتابیس پیدا نشد.');
}

async function updateBotFatherMessageStatus(messageId, status, element) {
    const receipt = element?.querySelector('.message-status');
    if (receipt) {
        receipt.textContent = status === 'read' ? '✓✓' : '✓';
        receipt.classList.toggle('is-read', status === 'read');
        receipt.setAttribute('aria-label', status === 'read' ? 'دیده‌شده' : 'ارسال‌شده');
        receipt.title = status === 'read' ? 'دیده‌شده' : 'ارسال‌شده';
    }
    if (messageId && window.DB?.updateMessageStatus) {
        try { await window.DB.updateMessageStatus(messageId, status); }
        catch (error) { console.error('خطا در ذخیره وضعیت پیام BOTFATHER:', error); }
    }
}

function scheduleBotFatherRead(messageId, element) {
    if (!messageId || !element) return;
    setTimeout(() => {
        if (currentChatType !== 'botfather' || !chatRoom.classList.contains('active-chat')) return;
        updateBotFatherMessageStatus(messageId, 'read', element);
    }, 1400);
}


// --- 5. مدیریت فهرست گفتگوها ---

let activeChatFolder = 'all';

function getChatFolderType(item) {
    if (!item) return 'personal';
    const declared = item.dataset.chatType || '';
    if (declared === 'group' || declared === 'channel') return declared;
    if (declared === 'bot') return 'bot';
    const title = item.querySelector('.chat-info h4')?.textContent.trim() || '';
    const groups = JSON.parse(localStorage.getItem('nexGroups') || '{}');
    const channels = JSON.parse(localStorage.getItem('nexChannels') || '{}');
    if (channels[title]) { item.dataset.chatType = 'channel'; return 'channel'; }
    if (groups[title]) { item.dataset.chatType = 'group'; return 'group'; }
    if (item.querySelector('.chat-bot-type-badge')) { item.dataset.chatType = 'bot'; return 'bot'; }
    return declared || 'personal';
}

function setChatFolder(folder) {
    const allowedFolders = ['all', 'group', 'channel', 'bot', 'personal'];
    activeChatFolder = allowedFolders.includes(folder) ? folder : 'all';

    const chatList = document.getElementById('mainChatList');
    if (chatList) {
        chatList.querySelectorAll('.chat-item').forEach(item => {
            const type = getChatFolderType(item);
            item.hidden = activeChatFolder !== 'all' && type !== activeChatFolder;
        });
    }

    document.querySelectorAll('#chatFolderTabs [data-folder]').forEach(button => {
        const selected = button.dataset.folder === activeChatFolder;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-selected', selected ? 'true' : 'false');
        if (selected) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
    });
}

function findChatListItem(name, type = '') {
    const chatList = document.getElementById('mainChatList');
    if (!chatList) return null;
    return [...chatList.querySelectorAll('.chat-item')].find(item => {
        const title = item.querySelector('.chat-info h4');
        if (!title || title.textContent.trim() !== String(name)) return false;
        return !type || getChatFolderType(item) === type;
    });
}


function formatChatTime(timestamp) {
    if (!timestamp) return '';

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) return '';

    return date.toLocaleTimeString('fa-IR', {
        hour: '2-digit',
        minute: '2-digit'
    });
}


// نمایش آخرین پیام همراه نام فرستنده
function updateChatPreview(
    name,
    sender,
    text,
    timestamp = Date.now(),
    type = 'normal'
) {
    let chatItem = findChatListItem(name, type);

    if (!chatItem) {
        chatItem = addChatToList(name, type);
    }

    if (!chatItem) return;

    const preview = chatItem.querySelector('.chat-info p');

    if (preview) {
        const senderName =
            sender === 'me' || sender === 'شما'
                ? 'شما'
                : String(sender || name);

        const previewText = typeof text === 'string' && text.startsWith('data:audio/')
            ? 'پیام صوتی'
            : (typeof text === 'string' && text.startsWith('data:image/') ? 'عکس' :
              (typeof text === 'string' && text.startsWith('data:video/') ? 'ویدیو' :
              (typeof text === 'string' && text.startsWith('nexfile:') ? 'فایل' : String(text || ''))));
        preview.textContent = `${senderName}: ${previewText}`;
    }

    const timeElement = chatItem.querySelector('.chat-time');

    if (timeElement) {
        timeElement.textContent =
            formatChatTime(timestamp) || 'اکنون';
    }

    // انتقال گفتگوی دارای پیام جدید به ابتدای فهرست
    const chatList = document.getElementById('mainChatList');

    if (chatList && chatItem.parentElement === chatList) {
        chatList.prepend(chatItem);
    }
}


// ساخت یک گفتگو در فهرست
function addChatToList(name, type, memberCount = '') {
    const chatList = document.getElementById('mainChatList');

    if (!chatList) return null;

    // جلوگیری از ساخت گفتگوی تکراری
    const normalizedType = type === 'group' || type === 'channel'
        ? type
        : (type === 'botfather' || type === 'nex' || type === 'bot' ? 'bot' : 'personal');
    const existing = findChatListItem(name, normalizedType);

    if (existing) return existing;

    const newChat = document.createElement('div');

    newChat.className = 'chat-item';
    newChat.dataset.chatType = type === 'group' || type === 'channel'
        ? type
        : (type === 'botfather' || type === 'nex' || type === 'bot' ? 'bot' : 'personal');
    newChat.hidden = activeChatFolder !== 'all' && newChat.dataset.chatType !== activeChatFolder;

    newChat.onclick = () => {
        openChat(name, type);

        if (type === 'group') {
            loadGroupInfo(name);
        }
    };

    let touchTimer;

    newChat.addEventListener('touchstart', e => {
        touchTimer = setTimeout(() => {
            if (!e.touches.length) return;

            const touch = e.touches[0];

            showDeleteChatMenu(
                touch.clientX,
                touch.clientY,
                newChat,
                name
            );
        }, 600);
    });

    newChat.addEventListener('touchend', () => {
        clearTimeout(touchTimer);
    });

    newChat.addEventListener('touchmove', () => {
        clearTimeout(touchTimer);
    });

    newChat.addEventListener('touchcancel', () => {
        clearTimeout(touchTimer);
    });

    const icon = type === 'group'
        ? 'fa-users'
        : (type === 'channel'
            ? 'fa-bullhorn'
            : (type === 'saved'
                ? 'fa-bookmark'
                : (type === 'botfather' || type === 'bot' ? 'fa-robot' : 'fa-user')));

    const bg = type === 'group' || type === 'botfather' || type === 'bot'
        ? 'bg-blue'
        : (type === 'channel'
            ? 'bg-orange'
            : (type === 'saved' ? 'bg-green' : 'bg-purple'));

    const avatar = document.createElement('div');
    avatar.className = `chat-avatar ${bg}`;

    const avatarIcon = document.createElement('i');
    avatarIcon.className = `fas ${icon}`;

    avatar.appendChild(avatarIcon);

    const info = document.createElement('div');
    info.className = 'chat-info';

    const top = document.createElement('div');
    top.className = 'chat-top';

    const title = document.createElement('h4');
    title.textContent = name;

    const nameGroup = document.createElement('div');
    nameGroup.className = 'chat-name-group';
    if (type === 'botfather' || type === 'nex') {
        const botBadge = document.createElement('span');
        botBadge.className = 'chat-bot-type-badge';
        botBadge.title = 'حساب ربات';
        botBadge.setAttribute('aria-label', 'حساب ربات');
        const botIcon = document.createElement('i');
        botIcon.className = 'fas fa-robot';
        botBadge.appendChild(botIcon);
        nameGroup.appendChild(botBadge);
    }

    nameGroup.appendChild(title);

    if (type === 'botfather' || type === 'nex') {
        const verifiedBadge = document.createElement('span');
        verifiedBadge.className = 'chat-verified-badge chat-list-verified';
        verifiedBadge.title = 'تأییدشده';
        verifiedBadge.setAttribute('aria-label', 'نشان تأییدشده');
        const verifiedIcon = document.createElement('i');
        verifiedIcon.className = 'fas fa-check';
        verifiedBadge.appendChild(verifiedIcon);
        nameGroup.appendChild(verifiedBadge);
    }

    const time = document.createElement('span');
    time.className = 'chat-time';
    time.textContent = 'اکنون';

    const preview = document.createElement('p');

    preview.textContent = type === 'group'
        ? `گروه (${memberCount} عضو)`
        : 'چت شخصی';

    top.appendChild(nameGroup);
    top.appendChild(time);

    info.appendChild(top);
    info.appendChild(preview);

    newChat.appendChild(avatar);
    newChat.appendChild(info);

    chatList.prepend(newChat);

    return newChat;
}


// --- 6. مدیریت محیط چت ---

const chatRoom = document.getElementById('chatRoom');
const chatBox = document.getElementById('chatBox');
const chatTitle = document.getElementById('chatRoomTitle');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const micBtn = document.getElementById('micBtn');
const chatInputArea = document.getElementById('chatInputArea');

let currentChatType = 'normal';
window.getNexCurrentChatType = () => currentChatType;
let openChatRequestId = 0;
let nexEditingMessage = null;
let nexReplyTarget = null;

function ensureNexReplyPanel() {
    let panel = document.getElementById('nexReplyPanel');
    if (panel) return panel;
    const inputContainer = document.getElementById('chatInputContainer');
    if (!inputContainer || !chatInputArea) return null;
    panel = document.createElement('div');
    panel.id = 'nexReplyPanel';
    panel.className = 'nex-reply-panel';
    panel.hidden = true;
    const accent = document.createElement('span');
    accent.className = 'nex-reply-accent';
    const content = document.createElement('div');
    content.className = 'nex-reply-content';
    const heading = document.createElement('strong');
    heading.className = 'nex-reply-heading';
    heading.id = 'nexReplyHeading';
    heading.textContent = 'در حال پاسخ به پیام';
    const preview = document.createElement('span');
    preview.className = 'nex-reply-preview';
    preview.id = 'nexReplyPreview';
    content.append(heading, preview);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'nex-reply-close';
    close.setAttribute('aria-label', 'لغو پاسخ');
    close.innerHTML = '<i class="fas fa-times"></i>';
    close.addEventListener('click', cancelNexReply);
    panel.append(accent, content, close);
    chatInputArea.insertBefore(panel, inputContainer);
    return panel;
}

function startNexReply(messageElement) {
    if (!messageElement || currentChatType === 'nex') return;
    if (nexEditingMessage) cancelNexMessageEdit();
    const original = messageElement._nexForwardText;
    if (typeof original !== 'string') return;
    const isAudio = original.startsWith('data:audio/');
    const sender = messageElement._nexForwardSender || 'کاربر';
    nexReplyTarget = { id: Number(messageElement.dataset.messageId) || null, sender, text: isAudio ? 'پیام صوتی' : original.slice(0, 500), isAudio };
    const panel = ensureNexReplyPanel();
    if (!panel) return;
    const heading = document.getElementById('nexReplyHeading');
    const preview = document.getElementById('nexReplyPreview');
    if (heading) heading.textContent = 'پاسخ به ' + (sender === 'me' ? 'پیام خودت' : sender);
    if (preview) preview.textContent = nexReplyTarget.text;
    panel.hidden = false;
    messageInput.focus();
}

function cancelNexReply() {
    nexReplyTarget = null;
    const panel = document.getElementById('nexReplyPanel');
    if (panel) panel.hidden = true;
}

function jumpToNexRepliedMessage(messageId) {
    if (!messageId) return;
    const target = [...(chatBox?.querySelectorAll('.message') || [])].find(item => String(item.dataset.messageId || '') === String(messageId));
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.add('nex-reply-highlight');
    setTimeout(() => target.classList.remove('nex-reply-highlight'), 1100);
}

function ensureNexEditPanel() {
    let panel = document.getElementById('nexEditPanel');
    if (panel) return panel;

    const inputContainer = document.getElementById('chatInputContainer');
    if (!inputContainer || !chatInputArea) return null;

    panel = document.createElement('div');
    panel.id = 'nexEditPanel';
    panel.className = 'nex-edit-panel';
    panel.hidden = true;

    const accent = document.createElement('span');
    accent.className = 'nex-edit-accent';

    const content = document.createElement('div');
    content.className = 'nex-edit-content';

    const heading = document.createElement('strong');
    heading.className = 'nex-edit-heading';
    heading.textContent = 'در حال ویرایش پیام';

    const preview = document.createElement('span');
    preview.className = 'nex-edit-preview';
    preview.id = 'nexEditPreview';

    content.appendChild(heading);
    content.appendChild(preview);

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'nex-edit-close';
    close.setAttribute('aria-label', 'لغو ویرایش');
    close.innerHTML = '<i class="fas fa-times"></i>';
    close.addEventListener('click', cancelNexMessageEdit);

    panel.appendChild(accent);
    panel.appendChild(content);
    panel.appendChild(close);
    chatInputArea.insertBefore(panel, inputContainer);
    return panel;
}

function startNexMessageEdit(messageElement) {
    cancelNexReply();
    if (!messageElement || !messageElement.classList.contains('msg-sent')) {
        alert('فقط پیام‌های خودت قابل ویرایش هستند.');
        return;
    }
    const messageId = Number(messageElement.dataset.messageId);
    const originalText = messageElement._nexForwardText;
    if (!messageId || typeof originalText !== 'string' || originalText.startsWith('data:audio/')) {
        alert('این پیام قابل ویرایش نیست.');
        return;
    }
    if (currentChatType === 'nex') return;

    const panel = ensureNexEditPanel();
    if (!panel) return;

    nexEditingMessage = { element: messageElement, id: messageId };
    const preview = document.getElementById('nexEditPreview');
    if (preview) preview.textContent = originalText;
    panel.hidden = false;

    messageInput.value = originalText;
    messageInput.dispatchEvent(new Event('input', { bubbles: true }));
    sendBtn.style.display = 'flex';
    micBtn.style.display = 'none';
    const icon = sendBtn.querySelector('i');
    if (icon) icon.className = 'fas fa-check';
    messageInput.focus();
}

function cancelNexMessageEdit() {
    nexEditingMessage = null;
    const panel = document.getElementById('nexEditPanel');
    if (panel) panel.hidden = true;
    messageInput.value = '';
    messageInput.dispatchEvent(new Event('input', { bubbles: true }));
    const icon = sendBtn?.querySelector('i');
    if (icon) icon.className = 'fas fa-paper-plane';
}

async function saveNexMessageEdit(updatedText) {
    if (!nexEditingMessage) return false;
    const edit = nexEditingMessage;
    try {
        if (!window.DB?.updateMessageText) throw new Error('امکان ویرایش در دیتابیس در دسترس نیست.');
        await window.DB.updateMessageText(edit.id, updatedText);
        const element = edit.element;
        const textNode = element.querySelector('.message-text');
        if (textNode) textNode.textContent = updatedText;
        element._nexForwardText = updatedText;

        const meta = element.querySelector('.message-meta');
        if (meta && !meta.querySelector('.message-edited-label')) {
            const edited = document.createElement('span');
            edited.className = 'message-edited-label';
            edited.textContent = 'ویرایش شده';
            meta.insertBefore(edited, meta.firstChild);
        }

        const chatName = chatTitle.textContent;
        updateChatPreview(chatName, 'me', updatedText, Date.now(), currentChatType);
        cancelNexMessageEdit();
        return true;
    } catch (error) {
        console.error('خطا در ویرایش پیام:', error);
        alert('ویرایش پیام انجام نشد. لطفاً دوباره تلاش کن.');
        return false;
    }
}


async function openChat(name, type) {
    cancelNexMessageEdit();
    cancelNexReply();
    currentChatType = type;

    const inputContainer = document.getElementById('chatInputContainer');
    const firstStartButton = document.getElementById('botFatherFirstStart');
    const botKeyboard = document.getElementById('botFatherKeyboard');
    const botKeyboardToggle = document.getElementById('botFatherKeyboardToggle');
    if (inputContainer) inputContainer.style.display = 'flex';
    if (firstStartButton) firstStartButton.style.display = 'none';
    if (botKeyboard) botKeyboard.style.display = 'none';
    if (botKeyboardToggle) botKeyboardToggle.style.display = type === 'botfather' ? 'flex' : 'none';

    const requestId = ++openChatRequestId;

    chatTitle.textContent = name;
    const verifiedBadge = document.getElementById('chatVerifiedBadge');
    if (verifiedBadge) verifiedBadge.style.display = (type === 'botfather' || type === 'nex') ? 'inline-flex' : 'none';
    const botTypeBadge = document.getElementById('chatBotTypeBadge');
    if (botTypeBadge) botTypeBadge.style.display = 'none';

    chatRoom.classList.add('active-chat');
    chatRoom.style.display = 'flex';

    setTimeout(() => {
        if (requestId !== openChatRequestId) return;

        chatRoom.style.transform = 'translateY(0)';
        chatRoom.style.opacity = '1';
    }, 10);

    chatBox.innerHTML = '';

    const avatarDiv =
        document.getElementById('chatHeaderAvatar');

    const subtitle =
        document.getElementById('chatRoomSubtitle');

    if (avatarDiv && subtitle) {
        if (type === 'group' || type === 'channel') {
            const groups = JSON.parse(localStorage.getItem('nexGroups') || '{}');
            const channels = JSON.parse(localStorage.getItem('nexChannels') || '{}');
            const info = type === 'channel' ? channels[name] : groups[name];
            avatarDiv.innerHTML = type === 'channel'
                ? '<i class="fas fa-bullhorn"></i>'
                : '<i class="fas fa-users"></i>';
            if (info?.photo) {
                avatarDiv.style.backgroundImage = 'url("' + info.photo + '")';
                avatarDiv.style.backgroundSize = 'cover';
                avatarDiv.style.backgroundPosition = 'center';
            } else {
                avatarDiv.style.backgroundImage = '';
            }
            subtitle.textContent = type === 'channel'
                ? 'کانال'
                : 'مشترک ' + ((info?.members || []).length + 1);

        } else if (type === 'botfather') {
            avatarDiv.innerHTML = '<i class="fas fa-robot"></i>';
            subtitle.textContent = 'ربات';
        } else if (type === 'saved') {
            avatarDiv.innerHTML =
                '<i class="fas fa-bookmark"></i>';

            subtitle.textContent = 'ذخیره شده';

        } else {
            avatarDiv.innerHTML =
                '<i class="fas fa-user"></i>';

            subtitle.textContent = type === 'nex' ? 'ربات' : 'آنلاین';
        }
    }

    if (type === 'nex') {
        if (chatInputArea) {
            chatInputArea.style.display = 'none';
        }

        chatBox.innerHTML = '';
        renderMessage('سلام! به پیام‌رسان NEX خوش آمدید. 🎉', 'NEX', chatBox);

    } else if (type === 'botfather') {
        if (chatInputArea) chatInputArea.style.display = 'block';
        const inputContainer = document.getElementById('chatInputContainer');

        try {
            const msgs = await getChatMessages('botfather');
            if (requestId !== openChatRequestId) return;

            if (msgs && msgs.length) {
                if (inputContainer) inputContainer.style.display = 'flex';
                showBotFatherKeyboard();
                msgs.forEach(message => {
                    if (message.sender === 'me' && message.status !== 'read') {
                        message.status = 'read';
                        if (message.id && window.DB?.updateMessageStatus) {
                            window.DB.updateMessageStatus(message.id, 'read').catch(error => console.error('خطا در ثبت خوانده‌شدن پیام BOTFATHER:', error));
                        }
                    }
                    renderBotFatherCommand(message);
                });
                const lastMessage = msgs[msgs.length - 1];
                addChatToList('BOTFATHER', 'botfather');
                updateChatPreview('BOTFATHER', lastMessage.sender, lastMessage.text, lastMessage.timestamp, 'botfather');
            } else {
                showBotFatherFirstStartButton();
            }
        } catch (error) {
            console.error('خطا در بازیابی تاریخچه BOTFATHER:', error);
            showBotFatherFirstStartButton();
        }
    } else {
        if (chatInputArea) {
            chatInputArea.style.display = 'block';
        }

        const chatId =
            name === 'پیام‌های ذخیره شده' ? 'saved' : name;

        let loadStage = 'خواندن پیام‌ها از دیتابیس';
        try {
            const msgs = await getChatMessages(chatId);
            loadStage = 'نمایش پیام‌ها و به‌روزرسانی گفتگو';

            // جلوگیری از نمایش پیام‌های گفتگوی قبلی
            if (requestId !== openChatRequestId) return;

            if (type === 'channel') window.NEXChannelManager?.recordViews(name, msgs);

            if (!msgs || msgs.length === 0) {
                chatBox.innerHTML =
                    '<div class="message msg-received" style="text-align:center;background:transparent;color:#7f91a4;">هنوز پیامی ارسال نشده.</div>';

            } else {
                msgs.forEach(message => {
                    if (message.sender === 'system' && (type === 'group' || type === 'channel')) {
                        renderNexSystemMessage(message.text, chatBox, message.timestamp);
                        return;
                    }
                    const renderedMessage = renderMessage(
                        message.text, message.sender, chatBox, message.timestamp,
                        message.status || 'sent', message.id, message.editedAt, message.replyTo
                    );
                    if (message.sender === 'me' && type === 'botfather' && message.status !== 'read') {
                        scheduleBotFatherRead(message.id, renderedMessage);
                    }
                });

                if (type === 'channel') window.NEXChannelManager?.renderPinnedBanner(name, msgs);
                if (type === 'group') window.renderNexGroupPinnedBanner?.(name);

                // به‌روزرسانی آخرین پیام در فهرست
                const lastMessage = msgs[msgs.length - 1];

                updateChatPreview(
                    name,
                    lastMessage.sender,
                    lastMessage.text,
                    lastMessage.timestamp,
                    type
                );
            }

        } catch (error) {
            console.error('خطا در بارگذاری گفتگو:', {
                chatId,
                type,
                stage: loadStage,
                name: error?.name,
                message: error?.message,
                stack: error?.stack
            });

            if (requestId === openChatRequestId) {
                const errorBox = document.createElement('div');
                errorBox.className = 'message msg-received';
                const title = document.createElement('strong');
                title.textContent = 'خطا در دریافت پیام‌ها.';
                const detail = document.createElement('small');
                detail.style.display = 'block';
                detail.style.marginTop = '8px';
                detail.style.direction = 'ltr';
                detail.style.textAlign = 'left';
                detail.textContent = loadStage + ' — ' +
                    String(error?.name || 'Error') + ': ' +
                    String(error?.message || 'جزئیات خطا موجود نیست');
                errorBox.append(title, detail);
                chatBox.replaceChildren(errorBox);
            }
        }
    }

    if (requestId === openChatRequestId) {
        chatBox.scrollTop = chatBox.scrollHeight;
    }
}


function closeChat() {
    cancelNexMessageEdit();
    ++openChatRequestId;

    chatRoom.classList.remove('active-chat');

    chatRoom.style.transform = 'translateY(100%)';
    chatRoom.style.opacity = '0';

    setTimeout(() => {
        chatRoom.style.display = 'none';
    }, 300);

    if (chatInputArea) {
        chatInputArea.style.display = 'block';
    }
}



// --- پیوست عکس، ویدیو و فایل با پنل شبیه تلگرام ---
function closeNexAttachmentMenu() {
    document.getElementById('nexAttachmentMenu')?.remove();
}

function openNexAttachmentMenu() {
    closeNexAttachmentMenu();
    const menu = document.createElement('section');
    menu.id = 'nexAttachmentMenu';
    menu.className = 'nex-attachment-menu';
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', 'ارسال پیوست');
    const heading = document.createElement('div');
    heading.className = 'nex-attachment-heading';
    heading.textContent = 'ارسال فایل و رسانه';
    const actions = document.createElement('div');
    actions.className = 'nex-attachment-actions';
    const choices = [
        { label: 'دوربین', icon: 'fa-camera', accept: 'image/*', capture: 'environment', multiple: false },
        { label: 'گالری', icon: 'fa-images', accept: 'image/*,video/*', multiple: true },
        { label: 'فایل', icon: 'fa-file', accept: '*/*', multiple: true }
    ];
    choices.forEach(choice => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'nex-attachment-choice';
        const icon = document.createElement('span');
        icon.className = 'nex-attachment-choice-icon';
        icon.innerHTML = '<i class="fas ' + choice.icon + '"></i>';
        const label = document.createElement('span');
        label.textContent = choice.label;
        button.append(icon, label);
        button.addEventListener('click', () => {
            closeNexAttachmentMenu();
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = choice.accept;
            input.multiple = choice.multiple;
            if (choice.capture) input.setAttribute('capture', choice.capture);
            input.addEventListener('change', () => sendNexAttachmentFiles([...input.files || []]));
            input.click();
        });
        actions.appendChild(button);
    });
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'nex-attachment-close';
    close.setAttribute('aria-label', 'بستن');
    close.innerHTML = '<i class="fas fa-times"></i>';
    close.addEventListener('click', closeNexAttachmentMenu);
    menu.append(heading, close, actions);
    document.body.appendChild(menu);
    requestAnimationFrame(() => menu.classList.add('is-open'));
}

async function sendNexAttachmentFiles(files) {
    const currentChat = chatTitle?.textContent?.trim() || '';
    if (!files.length || !currentChat || currentChat === 'تیم NEX') return;
    const maxFileSize = 20 * 1024 * 1024;
    const chatId = currentChat === 'پیام‌های ذخیره شده' ? 'saved' : currentChat;
    for (const file of files) {
        if (file.size > maxFileSize) {
            alert('حجم هر فایل در این نسخه حداکثر ۲۰ مگابایت است: ' + file.name);
            continue;
        }
        try {
            const data = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result));
                reader.onerror = () => reject(reader.error || new Error('خواندن فایل ناموفق بود.'));
                reader.readAsDataURL(file);
            });
            const isInlineMedia = /^(image|video|audio)\//i.test(file.type);
            const messageContent = isInlineMedia
                ? data
                : 'nexfile:' + JSON.stringify({ name: file.name, type: file.type || 'application/octet-stream', size: file.size, data });
            const timestamp = Date.now();
            const replyTarget = nexReplyTarget ? { ...nexReplyTarget } : null;
            const messageId = await saveChatMessage(chatId, messageContent, 'me', 'sent', replyTarget);
            renderMessage(messageContent, 'me', chatBox, timestamp, 'sent', messageId, null, replyTarget);
            cancelNexReply();
            const preview = file.type.startsWith('image/') ? 'عکس' : file.type.startsWith('video/') ? 'ویدیو' : file.type.startsWith('audio/') ? 'فایل صوتی' : 'فایل';
            updateChatPreview(currentChat, 'me', preview, timestamp, currentChatType);
        } catch (error) {
            console.error('خطا در ارسال فایل:', error);
            alert('ارسال فایل «' + file.name + '» انجام نشد.');
        }
    }
    if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
}

const nexAttachButton = document.getElementById('nexAttachButton');
if (nexAttachButton) {
    nexAttachButton.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        openNexAttachmentMenu();
    });
}
document.addEventListener('click', event => {
    const menu = document.getElementById('nexAttachmentMenu');
    if (menu && !menu.contains(event.target) && !event.target.closest('#nexAttachButton')) closeNexAttachmentMenu();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeNexAttachmentMenu();
});

// --- 7. ارسال پیام ---

if (messageInput && sendBtn && micBtn) {
    messageInput.addEventListener('input', function() {
        const hasText = this.value.trim().length > 0;

        sendBtn.style.display = hasText ? 'flex' : 'none';
        micBtn.style.display = hasText ? 'none' : 'flex';
    });
}


async function sendMessage() {
    const text = messageInput.value.trim();
    const currentChat = chatTitle.textContent;

    if (!text || currentChat === 'تیم NEX') return;

    if (nexEditingMessage) {
        await saveNexMessageEdit(text);
        return;
    }

    const replyTarget = nexReplyTarget ? { ...nexReplyTarget } : null;

    if (currentChatType === 'botfather') {
        messageInput.value = '';
        sendBtn.style.display = 'none';
        micBtn.style.display = 'flex';
        if (text === '/start') { sendBotFatherStart(); return; }
        const timestamp = Date.now();
        try {
            const messageId = await saveChatMessage('botfather', text, 'me', 'read', replyTarget);
            const element = renderMessage(text, 'me', chatBox, timestamp, 'read', messageId, null, replyTarget);
            cancelNexReply();
            updateChatPreview('BOTFATHER', 'me', text, timestamp, 'botfather');
            chatBox.scrollTop = chatBox.scrollHeight;
        } catch (error) {
            console.error('خطا در ذخیره پیام BOTFATHER:', error);
            alert('پیام ذخیره نشد. لطفاً دوباره تلاش کنید.');
        }
        return;
    }

    const chatId =
        currentChat === 'پیام‌های ذخیره شده'
            ? 'saved'
            : currentChat;

    const timestamp = Date.now();

    let savedMessageId;
    try {
        savedMessageId = await saveChatMessage(chatId, text, 'me', 'sent', replyTarget);

    } catch (error) {
        console.error('خطا در ذخیره پیام:', error);

        alert('پیام ذخیره نشد. لطفاً دوباره تلاش کنید.');

        return;
    }

    if (currentChatType === 'channel') {
        window.NEXChannelManager?.recordViews(currentChat, [{id:savedMessageId, timestamp}]);
    }
    renderMessage(text, 'me', chatBox, timestamp, 'sent', savedMessageId, null, replyTarget);
    cancelNexReply();

    // به‌روزرسانی پیش‌نمایش آخرین پیام
    updateChatPreview(
        currentChat,
        'me',
        text,
        timestamp,
        currentChatType
    );

    chatBox.scrollTop = chatBox.scrollHeight;

    messageInput.value = '';

    sendBtn.style.display = 'none';
    micBtn.style.display = 'flex';
}


// --- لینک‌کردن سراسری نام‌های کاربری ---
function openUsernameChat(username) {
    const normalized = String(username || '').replace(/^@/, '').toLowerCase();
    if (!normalized) return;

    if (normalized === 'botfather') {
        openChat('BOTFATHER', 'botfather');
        return;
    }
    if (normalized === 'nex') {
        openChat('تیم NEX', 'nex');
        return;
    }

    // نام‌های کاربری دیگر فعلاً به‌صورت گفتگوی محلی باز می‌شوند.
    addChatToList(username, 'normal');
    openChat(username, 'normal');
}

function linkifyUsernameText(root) {
    if (!root) return;
    const candidates = [];
    if (root.nodeType === Node.TEXT_NODE) {
        candidates.push(root);
    } else if (root.nodeType === Node.ELEMENT_NODE) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) candidates.push(walker.currentNode);
    }

    candidates.forEach(node => {
        const parent = node.parentElement;
        if (!parent || parent.closest('a, button, input, textarea, select, script, style, .message-time, .message-status, [contenteditable="true"]')) return;
        const value = node.nodeValue || '';
        const pattern = /(^|[^A-Za-z0-9_])(@[A-Za-z][A-Za-z0-9_]{1,31})/g;
        let match;
        let lastIndex = 0;
        const fragment = document.createDocumentFragment();
        let found = false;

        while ((match = pattern.exec(value)) !== null) {
            found = true;
            const usernameStart = match.index + match[1].length;
            fragment.appendChild(document.createTextNode(value.slice(lastIndex, usernameStart)));
            const link = document.createElement('a');
            link.className = 'nex-username-link';
            link.href = '#';
            link.dataset.username = match[2];
            link.textContent = match[2];
            link.setAttribute('aria-label', 'باز کردن گفتگوی ' + match[2]);
            fragment.appendChild(link);
            lastIndex = usernameStart + match[2].length;
        }

        if (found) {
            fragment.appendChild(document.createTextNode(value.slice(lastIndex)));
            node.parentNode.replaceChild(fragment, node);
        }
    });
}

// متن‌های فعلی و متن‌هایی که بعداً به صفحه اضافه می‌شوند بررسی می‌شوند.
function initializeUsernameLinks() {
    linkifyUsernameText(document.body);
    if (window.nexUsernameObserver) window.nexUsernameObserver.disconnect();
    window.nexUsernameObserver = new MutationObserver(records => {
        records.forEach(record => {
            record.addedNodes.forEach(node => linkifyUsernameText(node));
        });
    });
    window.nexUsernameObserver.observe(document.body, { childList: true, subtree: true });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeUsernameLinks, { once: true });
} else {
    initializeUsernameLinks();
}

document.addEventListener('click', event => {
    const link = event.target.closest('.nex-username-link');
    if (!link) return;
    event.preventDefault();
    event.stopPropagation();
    openUsernameChat(link.dataset.username);
});


function appendNexDateSeparator(container, timestamp) {
    if (!container) return;
    const date = new Date(Number(timestamp) || Date.now());
    if (Number.isNaN(date.getTime())) return;
    const dayKey = date.getFullYear() + '-' + date.getMonth() + '-' + date.getDate();
    const previous = container.lastElementChild;
    const previousTimestamp = Number(previous?.dataset.messageTimestamp || previous?.dataset.systemTimestamp || previous?.dataset.commandTimestamp || 0);
    if (previousTimestamp) {
        const previousDate = new Date(previousTimestamp);
        const previousKey = previousDate.getFullYear() + '-' + previousDate.getMonth() + '-' + previousDate.getDate();
        if (previousKey === dayKey) return;
    }
    const separator = document.createElement('div');
    separator.className = 'nex-date-separator';
    separator.dataset.dateKey = dayKey;
    separator.textContent = new Intl.DateTimeFormat('fa-IR-u-ca-gregory', {
        day: 'numeric',
        month: 'long'
    }).format(date);
    container.appendChild(separator);
}

function renderNexSystemMessage(text, container = chatBox, timestamp = Date.now()) {
    if (!container) return null;
    appendNexDateSeparator(container, timestamp);
    const item = document.createElement('div');
    item.className = 'nex-system-message';
    item.textContent = String(text || '');
    item.dataset.systemTimestamp = String(timestamp);
    container.appendChild(item);
    return item;
}
window.renderNexSystemMessage = renderNexSystemMessage;

function appendNexLinkifiedText(container, value) {
    const text = String(value ?? '');
    // Recognize explicit URLs, www links and common bare domains without interpreting HTML.
    const pattern = /(?:https?:\/\/|www\.)[^\s<>"']+|\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:com|net|org|io|ai|app|dev|ir|co|me|info|xyz|edu|gov|tv|gg|ly)(?:\/[^\s<>"']*)?/gi;
    let cursor = 0;
    for (const match of text.matchAll(pattern)) {
        const raw = match[0];
        const start = match.index;
        if (start > cursor) container.appendChild(document.createTextNode(text.slice(cursor, start)));
        let visible = raw;
        let trailing = '';
        while (/[.,!?;:،؛؟)\]}»]$/.test(visible)) {
            trailing = visible.slice(-1) + trailing;
            visible = visible.slice(0, -1);
        }
        if (!visible) {
            container.appendChild(document.createTextNode(raw));
            cursor = start + raw.length;
            continue;
        }
        const href = /^https?:\/\//i.test(visible) ? visible : 'https://' + visible;
        try {
            const parsed = new URL(href);
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('Unsupported URL protocol');
            const link = document.createElement('a');
            link.className = 'message-link';
            link.href = parsed.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = visible;
            link.setAttribute('aria-label', 'باز کردن لینک ' + visible);
            link.addEventListener('click', event => event.stopPropagation());
            container.appendChild(link);
            if (trailing) container.appendChild(document.createTextNode(trailing));
        } catch (_) {
            container.appendChild(document.createTextNode(raw));
        }
        cursor = start + raw.length;
    }
    if (cursor < text.length) container.appendChild(document.createTextNode(text.slice(cursor)));
}

function renderMessage(text, sender, container, timestamp = Date.now(), status = 'sent', messageId = null, editedAt = null, replyTo = null) {
    appendNexDateSeparator(container, timestamp);
    const msg = document.createElement('div');
    msg.classList.add('message', sender === 'me' ? 'msg-sent' : 'msg-received');
    let messageText;
    let filePayload = null;
    if (typeof text === 'string' && text.startsWith('nexfile:')) {
        try { filePayload = JSON.parse(text.slice(8)); } catch (_) { filePayload = null; }
    }
    if (filePayload?.data && filePayload?.name) {
        const fileType = String(filePayload.type || '');
        if (fileType.startsWith('image/')) {
            messageText = document.createElement('img');
            messageText.className = 'message-image';
            messageText.src = filePayload.data;
            messageText.alt = filePayload.name;
            messageText.loading = 'lazy';
        } else if (fileType.startsWith('video/')) {
            messageText = document.createElement('video');
            messageText.className = 'message-video';
            messageText.src = filePayload.data;
            messageText.controls = true;
            messageText.preload = 'metadata';
        } else if (fileType.startsWith('audio/')) {
            messageText = document.createElement('audio');
            messageText.className = 'message-audio';
            messageText.src = filePayload.data;
            messageText.controls = true;
            messageText.preload = 'metadata';
        } else {
            messageText = document.createElement('a');
            messageText.className = 'message-file-card';
            messageText.href = filePayload.data;
            messageText.download = filePayload.name;
            messageText.innerHTML = '<i class="fas fa-file-arrow-down"></i><span class="message-file-details"><strong></strong><small></small></span><i class="fas fa-download message-file-download"></i>';
            messageText.querySelector('strong').textContent = filePayload.name;
            const sizeLabel = filePayload.size ? (Math.max(1, filePayload.size / 1024) >= 1024 ? (filePayload.size / 1048576).toFixed(1) + ' MB' : Math.ceil(filePayload.size / 1024) + ' KB') : 'فایل';
            messageText.querySelector('small').textContent = sizeLabel;
            messageText.setAttribute('aria-label', 'دریافت فایل ' + filePayload.name);
        }
    } else if (typeof text === 'string' && text.startsWith('data:image/')) {
        messageText = document.createElement('img');
        messageText.className = 'message-image';
        messageText.src = text;
        messageText.alt = 'تصویر ارسال‌شده';
        messageText.loading = 'lazy';
    } else if (typeof text === 'string' && text.startsWith('data:video/')) {
        messageText = document.createElement('video');
        messageText.className = 'message-video';
        messageText.src = text;
        messageText.controls = true;
        messageText.preload = 'metadata';
    } else if (typeof text === 'string' && text.startsWith('data:audio/')) {
        messageText = document.createElement('audio');
        messageText.className = 'message-audio';
        messageText.controls = true;
        messageText.preload = 'metadata';
        messageText.src = text;
        messageText.setAttribute('aria-label', 'پیام صوتی');
    } else {
        messageText = document.createElement('span');
        messageText.className = 'message-text';
        appendNexLinkifiedText(messageText, text);
    }
    const meta = document.createElement('span');
    meta.className = 'message-meta';
    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = formatChatTime(timestamp) || formatChatTime(Date.now());
    meta.appendChild(time);
    if (currentChatType === 'channel') {
        window.NEXChannelManager?.renderPostMeta(msg, document.getElementById('chatRoomTitle')?.textContent || '', String(messageId || timestamp));
    }
    if (editedAt) {
        const edited = document.createElement('span');
        edited.className = 'message-edited-label';
        edited.textContent = 'ویرایش شده';
        meta.insertBefore(edited, time);
    }
    if (sender === 'me' && (currentChatType === 'botfather' || currentChatType === 'nex')) {
        const receipt = document.createElement('span');
        receipt.className = 'message-status';
        receipt.textContent = status === 'read' ? '✓✓' : '✓';
        receipt.classList.toggle('is-read', status === 'read');
        receipt.setAttribute('aria-label', status === 'read' ? 'دیده‌شده' : 'ارسال‌شده');
        receipt.title = status === 'read' ? 'دیده‌شده' : 'ارسال‌شده';
        meta.appendChild(receipt);
        msg.dataset.messageId = messageId || '';
    }
    if (replyTo && typeof replyTo === 'object') {
        const quote = document.createElement('button');
        quote.type = 'button';
        quote.className = 'message-reply-quote';
        quote.setAttribute('aria-label', 'رفتن به پیام پاسخ‌داده‌شده');
        const quoteSender = document.createElement('strong');
        quoteSender.textContent = replyTo.sender === 'me' ? 'شما' : String(replyTo.sender || 'پیام');
        const quoteText = document.createElement('span');
        quoteText.textContent = replyTo.isAudio ? 'پیام صوتی' : String(replyTo.text || 'پیام');
        quote.append(quoteSender, quoteText);
        quote.addEventListener('click', event => {
            event.stopPropagation();
            jumpToNexRepliedMessage(replyTo.id);
        });
        msg.appendChild(quote);
    }
    msg.appendChild(messageText);
    msg.appendChild(meta);
    msg.dataset.messageId = messageId || '';
    msg.dataset.messageTimestamp = String(timestamp);
    msg.dataset.reactionTimestamp = String(timestamp);
    msg._nexReplyTo = replyTo;
    msg._nexForwardText = text;
    msg._nexForwardSender = sender;
    if (typeof window.attachMessageEvents === 'function') {
        window.attachMessageEvents(msg);
    } else {
        console.error('NEX: message-actions.js بارگذاری نشده یا attachMessageEvents در دسترس نیست.');
    }
    container.appendChild(msg);
    if (currentChatType === 'channel') window.NEXChannelManager?.renderPostExtras(msg, document.getElementById('chatRoomTitle')?.textContent || '', messageId);
    return msg;
}

function showBotFatherFirstStartButton() {
    const area = document.getElementById('chatInputArea');
    const inputContainer = document.getElementById('chatInputContainer');
    const keyboard = document.getElementById('botFatherKeyboard');
    const keyboardToggle = document.getElementById('botFatherKeyboardToggle');
    if (keyboard) keyboard.style.display = 'none';
    if (keyboardToggle) keyboardToggle.style.display = 'none';
    if (!area || !inputContainer) return;

    let button = document.getElementById('botFatherFirstStart');
    if (!button) {
        button = document.createElement('button');
        button.id = 'botFatherFirstStart';
        button.type = 'button';
        button.className = 'botfather-first-start';
        button.textContent = 'START';
        button.addEventListener('click', sendBotFatherStart);
        area.appendChild(button);
    }

    button.style.display = 'flex';
    inputContainer.style.display = 'none';
}

function showBotFatherKeyboard() {
    const keyboard = document.getElementById('botFatherKeyboard');
    const toggle = document.getElementById('botFatherKeyboardToggle');
    if (currentChatType !== 'botfather') return;
    if (keyboard) keyboard.style.display = 'none';
    if (toggle) toggle.style.display = 'flex';
}

function toggleBotFatherKeyboard() {
    if (currentChatType !== 'botfather') return;
    const keyboard = document.getElementById('botFatherKeyboard');
    const toggle = document.getElementById('botFatherKeyboardToggle');
    const input = document.getElementById('messageInput');
    const emojiPanel = document.getElementById('emojiPanel');
    if (!keyboard || !toggle) return;

    const isOpen = keyboard.style.display === 'grid';
    if (isOpen) {
        keyboard.style.display = 'none';
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'نمایش کیبورد ربات');
        if (input) input.focus();
    } else {
        if (emojiPanel) emojiPanel.classList.remove('show');
        if (input) input.blur();
        keyboard.style.display = 'grid';
        toggle.setAttribute('aria-expanded', 'true');
        toggle.setAttribute('aria-label', 'بستن کیبورد ربات');
    }
}

async function selectBotFatherMenuOption(label) {
    if (currentChatType !== 'botfather') return;

    const keyboard = document.getElementById('botFatherKeyboard');
    const toggle = document.getElementById('botFatherKeyboardToggle');
    if (keyboard) keyboard.style.display = 'none';
    if (toggle) {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'نمایش کیبورد ربات');
    }

    if (label === 'ساخت ربات') {
        window.openNexBotCreate?.();
        return;
    }
    if (label === 'ربات‌های من' || label === 'تنظیمات') {
        window.openNexBotStudio?.('home');
        return;
    }
    if (label === 'راهنما') {
        const help = 'در فضای مدیریت ربات‌ها می‌توانید پیش‌نویس بسازید، نام و توضیحات را ویرایش کنید، دستورات تعریف کنید و تنظیمات پایه را تغییر دهید. برای انتشار و اجرای واقعی، اتصال امن به سرور NEX لازم است.';
        const timestamp = Date.now();
        try {
            const messageId = await saveChatMessage('botfather', label, 'me', 'read');
            renderMessage(label, 'me', chatBox, timestamp, 'read', messageId);
            await saveChatMessage('botfather', help, 'BOTFATHER');
            renderMessage(help, 'BOTFATHER', chatBox, Date.now());
            updateChatPreview('BOTFATHER', 'BOTFATHER', help, timestamp, 'botfather');
            chatBox.scrollTop = chatBox.scrollHeight;
        } catch (error) {
            console.error('خطا در ذخیره پاسخ BOTFATHER:', error);
            alert('پیام ثبت نشد. لطفاً دوباره تلاش کنید.');
        }
    }
    return;

    const timestamp = Date.now();

    try {
        const messageId = await saveChatMessage('botfather', label, 'me', 'read');
        renderMessage(label, 'me', chatBox, timestamp, 'read', messageId);
        await saveChatMessage('botfather', reply, 'BOTFATHER');
        renderMessage(reply, 'BOTFATHER', chatBox, Date.now());
        updateChatPreview('BOTFATHER', 'BOTFATHER', reply, timestamp, 'botfather');
        chatBox.scrollTop = chatBox.scrollHeight;
    } catch (error) {
        console.error('خطا در ذخیره پاسخ BOTFATHER:', error);
        alert('پیام ثبت نشد. لطفاً دوباره تلاش کنید.');
    }
}

function renderBotFatherCommand(message) {
    const command = document.createElement('div');
    command.className = 'message msg-sent botfather-command';
    command._nexForwardText = message.text;
    command._nexForwardSender = 'me';
    const commandText = document.createElement('span');
    commandText.className = 'message-text';
    commandText.textContent = message.text;
    const meta = document.createElement('span');
    meta.className = 'message-meta';
    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = formatChatTime(message.timestamp) || formatChatTime(Date.now());
    const receipt = document.createElement('span');
    receipt.className = 'message-status';
    receipt.textContent = message.status === 'read' ? '✓✓' : '✓';
    receipt.classList.toggle('is-read', message.status === 'read');
    receipt.setAttribute('aria-label', message.status === 'read' ? 'دیده‌شده' : 'ارسال‌شده');
    receipt.title = message.status === 'read' ? 'دیده‌شده' : 'ارسال‌شده';
    meta.appendChild(time);
    meta.appendChild(receipt);
    if (message.replyTo && typeof message.replyTo === 'object') {
        const quote = document.createElement('button');
        quote.type = 'button';
        quote.className = 'message-reply-quote';
        const quoteSender = document.createElement('strong');
        quoteSender.textContent = message.replyTo.sender === 'me' ? 'شما' : String(message.replyTo.sender || 'پیام');
        const quoteText = document.createElement('span');
        quoteText.textContent = message.replyTo.isAudio ? 'پیام صوتی' : String(message.replyTo.text || 'پیام');
        quote.append(quoteSender, quoteText);
        quote.addEventListener('click', event => {
            event.stopPropagation();
            jumpToNexRepliedMessage(message.replyTo.id);
        });
        command.appendChild(quote);
    }
    command.appendChild(commandText);
    command.appendChild(meta);
    command.dataset.messageId = message.id || '';
    command._nexReplyTo = message.replyTo || null;
    if (message.editedAt) {
        const edited = document.createElement('span');
        edited.className = 'message-edited-label';
        edited.textContent = 'ویرایش شده';
        meta.insertBefore(edited, time);
    }
    command.addEventListener('click', event => {
        if (!event.target.closest('.message-forward-button')) sendBotFatherStart();
    });
    if (typeof window.attachMessageEvents === 'function') {
        window.attachMessageEvents(command);
    } else {
        console.error('NEX: message-actions.js بارگذاری نشده یا attachMessageEvents در دسترس نیست.');
    }
    chatBox.appendChild(command);
    return command;
}

async function sendBotFatherStart() {
    if (currentChatType !== 'botfather') return;

    const area = document.getElementById('chatInputArea');
    const inputContainer = document.getElementById('chatInputContainer');
    const firstStart = document.getElementById('botFatherFirstStart');

    if (firstStart) firstStart.style.display = 'none';
    if (inputContainer) inputContainer.style.display = 'flex';
    if (area) area.style.display = 'block';

    const timestamp = Date.now();
    try {
        // هر بار START یک رکورد مستقل در تاریخچه ذخیره می‌کند.
        var startMessageId = await saveChatMessage('botfather', '/start', 'me', 'read');
    } catch (error) {
        console.error('خطا در ذخیره فرمان BOTFATHER:', error);
        alert('فرمان ذخیره نشد. لطفاً دوباره تلاش کنید.');
        if (!chatBox.querySelector('.botfather-command')) showBotFatherFirstStartButton();
        return;
    }

    const command = renderBotFatherCommand({ text: '/start', timestamp, id: startMessageId, status: 'read' });
    showBotFatherKeyboard();
    chatBox.scrollTop = chatBox.scrollHeight;

    addChatToList('BOTFATHER', 'botfather');
    updateChatPreview('BOTFATHER', 'me', '/start', timestamp, 'botfather');
}


// --- ضبط و ارسال پیام صوتی با نگه‌داشتن دکمه ویس ---
let nexVoiceRecorder = null;
let nexVoiceStream = null;
let nexVoiceChunks = [];
let nexVoicePointerId = null;
let nexVoiceCancelled = false;
let nexVoiceReleaseRequested = false;

function stopNexVoiceStream() {
    if (nexVoiceStream) {
        nexVoiceStream.getTracks().forEach(track => track.stop());
        nexVoiceStream = null;
    }
}

async function startNexVoiceRecording(event) {
    if (!micBtn || micBtn.style.display === 'none' || nexVoiceRecorder) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
        alert('ضبط صدا در این مرورگر پشتیبانی نمی‌شود.');
        return;
    }

    nexVoicePointerId = event.pointerId;
    nexVoiceCancelled = false;
    nexVoiceReleaseRequested = false;
    try {
        nexVoiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (nexVoiceCancelled || nexVoicePointerId !== event.pointerId || !micBtn.isConnected) {
            stopNexVoiceStream();
            return;
        }
        const options = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? { mimeType: 'audio/webm;codecs=opus' }
            : {};
        nexVoiceRecorder = new MediaRecorder(nexVoiceStream, options);
        nexVoiceChunks = [];
        nexVoiceRecorder.addEventListener('dataavailable', e => {
            if (e.data && e.data.size) nexVoiceChunks.push(e.data);
        });
        nexVoiceRecorder.start();
        micBtn.classList.add('voice-recording');
        micBtn.setAttribute('aria-label', 'در حال ضبط؛ برای ارسال رها کنید');
        if (nexVoiceReleaseRequested) {
            nexVoicePointerId = null;
            finishNexVoiceRecording(true);
        }
    } catch (error) {
        stopNexVoiceStream();
        nexVoiceRecorder = null;
        alert('دسترسی به میکروفون ممکن نشد. اجازه استفاده از میکروفون را بررسی کنید.');
    }
}

async function finishNexVoiceRecording(sendVoice) {
    const recorder = nexVoiceRecorder;
    if (!recorder) return;
    nexVoiceRecorder = null;
    micBtn.classList.remove('voice-recording');
    micBtn.setAttribute('aria-label', 'ضبط پیام صوتی');
    if (recorder.state !== 'inactive') {
        await new Promise(resolve => {
            recorder.addEventListener('stop', resolve, { once: true });
            recorder.stop();
        });
    }
    stopNexVoiceStream();
    if (!sendVoice || !nexVoiceChunks.length) return;

    const blob = new Blob(nexVoiceChunks, { type: recorder.mimeType || 'audio/webm' });
    if (!blob.size) return;
    const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });

    const currentChat = chatTitle ? chatTitle.textContent : '';
    if (!currentChat || currentChat === 'تیم NEX') return;
    const chatId = currentChat === 'پیام‌های ذخیره شده' ? 'saved' : currentChat;
    const timestamp = Date.now();
    const replyTarget = nexReplyTarget ? { ...nexReplyTarget } : null;
    try {
        const messageId = await saveChatMessage(chatId, dataUrl, 'me', 'sent', replyTarget);
        renderMessage(dataUrl, 'me', chatBox, timestamp, 'sent', messageId, null, replyTarget);
        cancelNexReply();
        updateChatPreview(currentChat, 'me', 'پیام صوتی', timestamp, currentChatType);
        if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
    } catch (error) {
        console.error('خطا در ذخیره پیام صوتی:', error);
        alert('پیام صوتی ذخیره نشد. لطفاً دوباره تلاش کنید.');
    }
}

if (micBtn) {
    micBtn.setAttribute('aria-label', 'ضبط پیام صوتی');
    micBtn.addEventListener('pointerdown', event => {
        if (event.button !== undefined && event.button !== 0) return;
        event.preventDefault();
        micBtn.setPointerCapture?.(event.pointerId);
        startNexVoiceRecording(event);
    });
    micBtn.addEventListener('pointerup', event => {
        if (nexVoicePointerId !== event.pointerId) return;
        event.preventDefault();
        nexVoiceReleaseRequested = true;
        if (nexVoiceRecorder) {
            nexVoicePointerId = null;
            finishNexVoiceRecording(true);
        }
    });
    micBtn.addEventListener('pointercancel', () => {
        nexVoiceCancelled = true;
        nexVoiceReleaseRequested = false;
        nexVoicePointerId = null;
        finishNexVoiceRecording(false);
    });
    micBtn.addEventListener('lostpointercapture', () => {
        if (nexVoicePointerId !== null) {
            nexVoiceCancelled = true;
            nexVoicePointerId = null;
            finishNexVoiceRecording(false);
        }
    });
}

if (sendBtn) {
    sendBtn.addEventListener('click', sendMessage);
}

if (messageInput) {
    messageInput.addEventListener('keypress', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            sendMessage();
        }
    });
}


// --- 8. منوی سه نقطه هدر چت ---

function toggleChatMenu(event) {
    if (event) {
        event.stopPropagation();
    }

    const menu = document.getElementById('headerDropdown');

    if (menu) {
        menu.classList.toggle('show');
    }
}

async function clearCurrentChatHistory() {
    const menu = document.getElementById('headerDropdown');
    if (menu) menu.classList.remove('show');

    const chatName = chatTitle?.textContent?.trim() || '';
    if (!chatName || currentChatType === 'nex') {
        alert('تاریخچه این گفتگو قابل پاک‌کردن نیست.');
        return;
    }

    if (!confirm('تمام پیام‌های این گفتگو پاک شوند؟ این کار قابل بازگشت نیست.')) return;

    if (currentChatType === 'botfather') {
        try {
            await clearChatHistory('botfather');
            const remainingMessages = await getChatMessages('botfather');
            if (remainingMessages.length) throw new Error('تاریخچه BOTFATHER هنوز خالی نشده است.');

            chatBox.innerHTML = '';
            const input = document.getElementById('messageInput');
            if (input) input.value = '';
            const keyboard = document.getElementById('botFatherKeyboard');
            const keyboardToggle = document.getElementById('botFatherKeyboardToggle');
            if (keyboard) keyboard.style.display = 'none';
            if (keyboardToggle) keyboardToggle.style.display = 'none';
            const item = findChatListItem('BOTFATHER');
            if (item) item.remove();
            showBotFatherFirstStartButton();
        } catch (error) {
            console.error('خطا در پاک‌کردن تاریخچه BOTFATHER:', error);
            alert('پاک‌کردن تاریخچه انجام نشد. دوباره تلاش کنید.');
        }
        return;
    }

    const chatId = currentChatType === 'saved' || chatName === 'پیام‌های ذخیره شده'
        ? 'saved'
        : chatName;

    try {
        await clearChatHistory(chatId);

        // پس از پایان تراکنش، نتیجه واقعی دیتابیس دوباره بررسی می‌شود.
        const remainingMessages = await getChatMessages(chatId);
        if (remainingMessages.length !== 0) {
            throw new Error('پیام‌هایی پس از پاک‌سازی همچنان در دیتابیس وجود دارند.');
        }

        chatBox.innerHTML = '<div class="message msg-received" style="text-align:center;background:transparent;color:#7f91a4;">تاریخچه پاک شد.</div>';
        const item = findChatListItem(chatName);
        const preview = item?.querySelector('.chat-info p');
        if (preview) preview.textContent = currentChatType === 'group' ? 'گروه' : 'چت شخصی';
        const time = item?.querySelector('.chat-time');
        if (time) time.textContent = '';
    } catch (error) {
        console.error('خطا در پاک‌کردن تاریخچه:', error);
        alert('پاک‌کردن تاریخچه انجام نشد. دوباره تلاش کنید.');
    }
}


document.addEventListener('click', e => {
    const menu = document.getElementById('headerDropdown');

    if (
        menu &&
        !menu.contains(e.target) &&
        !e.target.closest('.chat-room-header .glass-btn')
    ) {
        menu.classList.remove('show');
    }
});


// --- 10. منوی حذف گفتگو ---

function createContextMenu(items) {
    let menu = document.getElementById('contextMenu');

    if (menu) {
        menu.remove();
    }

    menu = document.createElement('div');

    menu.id = 'contextMenu';
    menu.className = 'context-menu';

    items.forEach(item => {
        const div = document.createElement('div');

        div.className = 'context-item';

        const icon = document.createElement('i');

        icon.className = `fas ${item.icon}`;

        div.appendChild(icon);
        div.appendChild(
            document.createTextNode(' ' + item.label)
        );

        div.onclick = item.action;

        menu.appendChild(div);
    });

    document.body.appendChild(menu);

    return menu;
}


function showDeleteChatMenu(x, y, chatElement, chatName) {
    const protectedType = getChatFolderType(chatElement);
    if (protectedType === 'group' || protectedType === 'channel') {
        alert('گروه‌ها و کانال‌ها از فهرست گفتگوها قابل حذف نیستند.');
        return;
    }
    const menu = createContextMenu([
        {
            label: 'حذف گفتگو',
            icon: 'fa-trash',
            action: () => {
                if (confirm('آیا از حذف این گفتگو مطمئن هستید؟')) {
                    chatElement.remove();
                }
                menu.remove();
            }
        }
    ]);

    menu.style.left =
        Math.max(5, Math.min(x, window.innerWidth - 200)) + 'px';

    menu.style.top =
        Math.max(5, Math.min(y, window.innerHeight - 150)) + 'px';

    menu.classList.add('show');

    document.addEventListener('click', () => {
        if (menu.parentElement) {
            menu.remove();
        }
    }, { once: true });
}


function logout() {
    location.reload();
}


// --- 12. بازیابی پیش‌نمایش گفتگوها ---

async function refreshChatPreviews() {
    const chatList =
        document.getElementById('mainChatList');

    if (!chatList) return;

    // بازیابی واقعی تاریخچه BOTFATHER از دیتابیس
    try {
        const botFatherMessages = await getChatMessages('botfather');
        if (botFatherMessages && botFatherMessages.length) {
            addChatToList('BOTFATHER', 'botfather');
            const lastBotFatherMessage = botFatherMessages[botFatherMessages.length - 1];
            updateChatPreview('BOTFATHER', lastBotFatherMessage.sender, lastBotFatherMessage.text, lastBotFatherMessage.timestamp, 'botfather');
        }
    } catch (error) {
        console.error('خطا در بازیابی فهرست BOTFATHER:', error);
    }

    // بازیابی گروه‌ها و کانال‌ها از ذخیره‌سازی پایدار
    const groups = JSON.parse(localStorage.getItem('nexGroups') || '{}');
    const channels = JSON.parse(localStorage.getItem('nexChannels') || '{}');

    Object.values(groups).forEach(group => {
        if (!group?.name) return;
        const item = addChatToList(group.name, 'group', (group.members || []).length + 1);
        if (item) {
            item.dataset.chatType = 'group';
            const preview = item.querySelector('.chat-info p');
            if (preview && !preview.textContent.trim()) preview.textContent = 'گروه';
        }
    });

    window.NEXChannelManager?.restoreChats(channels, addChatToList);

    // اعمال پوشه انتخاب‌شده پس از بازیابی گفتگوها
    setChatFolder(activeChatFolder);

    // بازیابی آخرین پیام گفتگوها
    const chatItems = [
        ...chatList.querySelectorAll('.chat-item')
    ];

    for (const item of chatItems) {
        const title =
            item.querySelector('.chat-info h4');

        if (!title) continue;

        const name = title.textContent.trim();

        if (name === 'تیم NEX') continue;

        const type =
            name === 'پیام‌های ذخیره شده'
                ? 'saved'
                : (channels[name] ? 'channel' : (groups[name] ? 'group' : (item.dataset.chatType === 'bot' ? 'botfather' : 'normal')));

        const chatId =
            type === 'saved' ? 'saved' : name;

        try {
            const msgs = await getChatMessages(chatId);

            if (msgs && msgs.length > 0) {
                const lastMessage = msgs[msgs.length - 1];

                updateChatPreview(
                    name,
                    lastMessage.sender,
                    lastMessage.text,
                    lastMessage.timestamp,
                    type
                );
            }

        } catch (error) {
            console.error(
                `خطا در بازیابی پیام‌های ${name}:`,
                error
            );
        }
    }
}


// --- 13. راه‌اندازی اولیه ---

document.addEventListener('DOMContentLoaded', async () => {
    const savedTheme = localStorage.getItem('nexTheme');

    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
    }

    renderNexProfile();
    await refreshChatPreviews();
});
