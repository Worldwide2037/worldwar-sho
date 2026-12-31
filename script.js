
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


// --- 3. ساخت گروه ---

let currentGroupType = 'public';

function createNewChat(type) {
    if (type === 'channel') {
        return alert('ساخت کانال فعلاً در دسترس نیست.');
    }

    const modal = document.getElementById('createGroupModal');

    if (!modal) return;

    modal.classList.add('show');

    document.getElementById('groupNameInput').value = '';
    document.getElementById('groupLinkInput').value = '';

    document.querySelectorAll('.member-checkbox').forEach(cb => {
        cb.checked = false;
    });

    selectGroupType('public');
}


function closeCreateGroupModal() {
    const modal = document.getElementById('createGroupModal');

    if (modal) {
        modal.classList.remove('show');
    }
}


function selectGroupType(type) {
    currentGroupType = type;

    const publicButton = document.getElementById('typePublic');
    const privateButton = document.getElementById('typePrivate');
    const publicSection = document.getElementById('publicLinkSection');

    if (publicButton) {
        publicButton.classList.toggle('active', type === 'public');
    }

    if (privateButton) {
        privateButton.classList.toggle('active', type === 'private');
    }

    if (publicSection) {
        publicSection.style.display =
            type === 'public' ? 'block' : 'none';
    }
}


function submitCreateGroup() {
    const nameInput = document.getElementById('groupNameInput');
    const linkInput = document.getElementById('groupLinkInput');

    const name = nameInput.value.trim();
    const link = linkInput.value.trim();

    const selectedMembers = [];

    document.querySelectorAll('.member-checkbox:checked').forEach(cb => {
        selectedMembers.push(cb.value);
    });

    if (!name) {
        return alert('لطفاً اسم گروه را وارد کنید.');
    }

    const groupInfo = {
        name: name,
        type: currentGroupType,
        link: currentGroupType === 'public'
            ? (link || name.toLowerCase().replace(/\s+/g, '_'))
            : '',
        members: selectedMembers,
        description: 'گروه جدیدی ایجاد شد.'
    };

    const groups =
        JSON.parse(localStorage.getItem('nexGroups')) || {};

    groups[name] = groupInfo;

    localStorage.setItem(
        'nexGroups',
        JSON.stringify(groups)
    );

    addChatToList(
        name,
        'group',
        selectedMembers.length + 1
    );

    closeCreateGroupModal();
    switchTab('chats');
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
            : String(text || '');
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

        try {
            const msgs = await getChatMessages(chatId);

            // جلوگیری از نمایش پیام‌های گفتگوی قبلی
            if (requestId !== openChatRequestId) return;

            if (type === 'channel' && msgs?.length) {
                const channels = JSON.parse(localStorage.getItem('nexChannels') || '{}');
                const channel = channels[name] || {};
                channel.localViews = channel.localViews || {};
                msgs.forEach(message => {
                    const key = String(message.id || message.timestamp);
                    channel.localViews[key] = Number(channel.localViews[key] || 0) + 1;
                });
                channels[name] = channel;
                try { localStorage.setItem('nexChannels', JSON.stringify(channels)); }
                catch (error) { console.warn('ذخیره شمارنده محلی بازدید انجام نشد:', error); }
            }

            if (!msgs || msgs.length === 0) {
                chatBox.innerHTML =
                    '<div class="message msg-received" style="text-align:center;background:transparent;color:#7f91a4;">هنوز پیامی ارسال نشده.</div>';

            } else {
                msgs.forEach(message => {
                    const renderedMessage = renderMessage(
                        message.text, message.sender, chatBox, message.timestamp,
                        message.status || 'sent', message.id, message.editedAt, message.replyTo
                    );
                    if (message.sender === 'me' && type === 'botfather' && message.status !== 'read') {
                        scheduleBotFatherRead(message.id, renderedMessage);
                    }
                });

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
            console.error('خطا در خواندن دیتابیس:', error);

            if (requestId === openChatRequestId) {
                chatBox.innerHTML =
                    '<div class="message msg-received">خطا در دریافت پیام‌ها.</div>';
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


function renderMessage(text, sender, container, timestamp = Date.now(), status = 'sent', messageId = null, editedAt = null, replyTo = null) {
    const msg = document.createElement('div');
    msg.classList.add('message', sender === 'me' ? 'msg-sent' : 'msg-received');
    let messageText;
    if (typeof text === 'string' && text.startsWith('data:audio/')) {
        messageText = document.createElement('audio');
        messageText.className = 'message-audio';
        messageText.controls = true;
        messageText.preload = 'metadata';
        messageText.src = text;
        messageText.setAttribute('aria-label', 'پیام صوتی');
    } else {
        messageText = document.createElement('span');
        messageText.className = 'message-text';
        messageText.textContent = text;
    }
    const meta = document.createElement('span');
    meta.className = 'message-meta';
    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = formatChatTime(timestamp) || formatChatTime(Date.now());
    meta.appendChild(time);
    if (currentChatType === 'channel') {
        const channelName = document.getElementById('chatRoomTitle')?.textContent || '';
        const channelMap = JSON.parse(localStorage.getItem('nexChannels') || '{}');
        const channelInfo = channelMap[channelName] || {};
        const messageKey = String(messageId || timestamp);
        const views = Number(channelInfo.localViews?.[messageKey] || 0);
        const view = document.createElement('span');
        view.className = 'nex-channel-post-views';
        view.title = 'بازدیدهای ثبت‌شده فقط روی همین دستگاه';
        const eye = document.createElement('i');
        eye.className = 'far fa-eye';
        const count = document.createElement('span');
        count.textContent = views.toLocaleString('fa-IR');
        view.append(eye, count);
        meta.appendChild(view);
        const reactionSettings = channelInfo.reactions || {};
        if (reactionSettings.enabled !== false) {
            const baseReactions = ['👍','👎','❤️','🔥','🥰','👏','😁','🤔','🤯','😱','🎉','🤩','💯','🙏','👌','🕊️','💔','😢','⚡','🍓','🏆','💩','🤮','😡'];
            const allowed = reactionSettings.mode === 'some' && Array.isArray(reactionSettings.allowed)
                ? reactionSettings.allowed.filter(emoji => baseReactions.includes(emoji))
                : baseReactions;
            const reactions = document.createElement('div');
            reactions.className = 'nex-channel-post-reactions';
            allowed.slice(0, Math.max(1, Math.min(11, Number(reactionSettings.limit) || 3))).forEach(emoji => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'nex-channel-post-reaction';
                button.textContent = emoji;
                button.title = 'واکنش محلی';
                const channelReactions = channelInfo.localReactions || {};
                const selectedReaction = channelReactions[messageKey] || '';
                button.classList.toggle('is-selected', selectedReaction === emoji);
                button.addEventListener('click', event => {
                    event.stopPropagation();
                    const latestChannels = JSON.parse(localStorage.getItem('nexChannels') || '{}');
                    const latestChannel = latestChannels[channelName] || {};
                    latestChannel.localReactions = latestChannel.localReactions || {};
                    const nextReaction = latestChannel.localReactions[messageKey] === emoji ? '' : emoji;
                    if (nextReaction) latestChannel.localReactions[messageKey] = nextReaction;
                    else delete latestChannel.localReactions[messageKey];
                    latestChannels[channelName] = latestChannel;
                    try {
                        localStorage.setItem('nexChannels', JSON.stringify(latestChannels));
                        reactions.querySelectorAll('.nex-channel-post-reaction').forEach(item => item.classList.remove('is-selected'));
                        button.classList.toggle('is-selected', Boolean(nextReaction));
                    } catch (error) {
                        alert('ذخیره واکنش روی این دستگاه انجام نشد.');
                    }
                });
                reactions.appendChild(button);
            });
            if (reactions.childElementCount) msg.appendChild(reactions);
        }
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
    msg._nexReplyTo = replyTo;
    msg._nexForwardText = text;
    msg._nexForwardSender = sender;
    attachMessageEvents(msg);
    container.appendChild(msg);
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

    const replies = {
        'ساخت ربات': 'برای ساخت ربات جدید، گزینه «ساخت ربات» را انتخاب کرده‌اید. در نسخه فعلی NEX، ساخت و ثبت واقعی ربات هنوز فعال نیست.',
        'ربات‌های من': 'فهرست ربات‌های شما در این بخش نمایش داده می‌شود. هنوز رباتی در حساب شما ثبت نشده است.',
        'تنظیمات': 'تنظیمات BOTFATHER: مدیریت ربات‌ها و تنظیمات آن‌ها در نسخه فعلی به‌صورت نمایشی است و هنوز به سرویس واقعی متصل نشده است.',
        'راهنما': 'راهنمای BOTFATHER: از «ساخت ربات» برای شروع، از «ربات‌های من» برای دیدن ربات‌ها و از «تنظیمات» برای تنظیم گزینه‌ها استفاده کنید. قابلیت‌های مدیریتی واقعی هنوز در حال توسعه‌اند.'
    };
    const reply = replies[label];
    if (!reply) return;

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
    attachMessageEvents(command);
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


// --- 9. منوی لمس طولانی پیام ---

let currentSelectedMessage = null;
let longPressTimer;


function showContextMenu(x, y, element) {
    const menu =
        document.getElementById('messageContextMenu');

    if (!menu) return;

    currentSelectedMessage = element;
    const copyIdItem = document.getElementById('nexCopyMessageIdItem');
    if (copyIdItem) copyIdItem.hidden = currentChatType !== 'channel';

    menu.style.left =
        Math.max(5, Math.min(x, window.innerWidth - 210)) + 'px';

    menu.style.top =
        Math.max(5, Math.min(y, window.innerHeight - 300)) + 'px';

    menu.classList.add('show');

    document.addEventListener('click', function closeMenu(e) {
        if (!menu.contains(e.target)) {
            menu.classList.remove('show');

            document.removeEventListener('click', closeMenu);
        }
    });
}


function attachMessageEvents(messageElement) {
    if (!messageElement.querySelector('.message-forward-button')) {
        const forwardButton = document.createElement('button');
        forwardButton.type = 'button';
        forwardButton.className = 'message-forward-button';
        forwardButton.setAttribute('aria-label', 'بازارسال پیام');
        forwardButton.title = 'بازارسال';
        forwardButton.innerHTML = '<i class="fas fa-share"></i>';
        forwardButton.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            openMessageForwardPicker(messageElement);
        });
        messageElement.appendChild(forwardButton);
    }

    if (!messageElement.querySelector('.message-swipe-reply-indicator')) {
        const indicator = document.createElement('span');
        indicator.className = 'message-swipe-reply-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        indicator.innerHTML = '<i class="fas fa-reply"></i>';
        messageElement.appendChild(indicator);
    }

    let touchStartX = 0;
    let touchStartY = 0;
    let swipeActive = false;

    messageElement.addEventListener('touchstart', e => {
        if (!e.touches.length || e.target.closest('button, a')) return;
        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        swipeActive = false;

        longPressTimer = setTimeout(() => {
            if (!e.touches.length || swipeActive) return;
            showContextMenu(touch.clientX, touch.clientY, messageElement);
        }, 500);
    }, { passive: true });

    messageElement.addEventListener('touchmove', e => {
        if (!e.touches.length || !touchStartX) return;
        const touch = e.touches[0];
        const dx = touch.clientX - touchStartX;
        const dy = touch.clientY - touchStartY;

        if (Math.abs(dx) > 10 || Math.abs(dy) > 10) clearTimeout(longPressTimer);
        if (dx < -12 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            swipeActive = true;
            const distance = Math.min(62, Math.abs(dx));
            messageElement.style.transition = 'none';
            messageElement.style.transform = 'translateX(-' + distance + 'px)';
            messageElement.classList.add('nex-swiping-to-reply');
        }
    }, { passive: true });

    messageElement.addEventListener('touchend', e => {
        clearTimeout(longPressTimer);
        const touch = e.changedTouches[0];
        const dx = touch ? touch.clientX - touchStartX : 0;
        const dy = touch ? touch.clientY - touchStartY : 0;
        const shouldReply = swipeActive && dx <= -55 && Math.abs(dx) > Math.abs(dy);
        messageElement.style.transition = '';
        messageElement.style.transform = '';
        messageElement.classList.remove('nex-swiping-to-reply');
        touchStartX = 0;
        touchStartY = 0;
        swipeActive = false;
        if (shouldReply) startNexReply(messageElement);
    });

    messageElement.addEventListener('touchcancel', () => {
        clearTimeout(longPressTimer);
        messageElement.style.transition = '';
        messageElement.style.transform = '';
        messageElement.classList.remove('nex-swiping-to-reply');
        touchStartX = 0;
        touchStartY = 0;
        swipeActive = false;
    });

    messageElement.addEventListener('contextmenu', e => {
        e.preventDefault();
        showContextMenu(e.clientX, e.clientY, messageElement);
    });
}


function closeMessageForwardPicker() {
    document.getElementById('messageForwardOverlay')?.remove();
}

function openMessageForwardPicker(messageElement) {
    const text = messageElement?._nexForwardText;
    if (typeof text !== 'string' || !text) {
        alert('محتوای این پیام برای بازارسال در دسترس نیست.');
        return;
    }
    closeMessageForwardPicker();

    const overlay = document.createElement('div');
    overlay.id = 'messageForwardOverlay';
    overlay.className = 'message-forward-overlay';
    overlay.addEventListener('click', event => {
        if (event.target === overlay) closeMessageForwardPicker();
    });

    const panel = document.createElement('section');
    panel.className = 'message-forward-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'انتخاب گفتگو برای بازارسال');

    const heading = document.createElement('div');
    heading.className = 'message-forward-heading';
    const title = document.createElement('strong');
    title.textContent = 'بازارسال به';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'message-forward-close';
    close.setAttribute('aria-label', 'بستن');
    close.innerHTML = '<i class="fas fa-times"></i>';
    close.addEventListener('click', closeMessageForwardPicker);
    heading.append(title, close);

    const list = document.createElement('div');
    list.className = 'message-forward-list';
    const chats = [...(document.getElementById('mainChatList')?.querySelectorAll('.chat-item') || [])];
    const targets = chats.map(item => {
        const name = item.querySelector('.chat-info h4')?.textContent.trim() || '';
        const storedType = item.dataset.chatType || 'personal';
        const groups = JSON.parse(localStorage.getItem('nexGroups') || '{}');
        let type = storedType === 'group' ? 'group' : 'normal';
        if (name === 'پیام‌های ذخیره شده') type = 'saved';
        if (storedType === 'bot' || name === 'تیم NEX' || name.toUpperCase() === 'BOTFATHER') return null;
        return { name, type, icon: type === 'group' ? 'fa-users' : type === 'saved' ? 'fa-bookmark' : 'fa-user' };
    }).filter(Boolean);

    if (!targets.length) {
        const empty = document.createElement('p');
        empty.className = 'message-forward-empty';
        empty.textContent = 'گفتگوی دیگری برای بازارسال وجود ندارد.';
        list.appendChild(empty);
    }

    targets.forEach(target => {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'message-forward-target';
        const icon = document.createElement('span');
        icon.className = 'message-forward-target-icon';
        icon.innerHTML = '<i class="fas ' + target.icon + '"></i>';
        const name = document.createElement('strong');
        name.textContent = target.name;
        const action = document.createElement('span');
        action.className = 'message-forward-target-action';
        action.textContent = 'ارسال';
        row.append(icon, name, action);
        row.addEventListener('click', async () => {
            row.disabled = true;
            action.textContent = '...';
            const targetId = target.type === 'saved' ? 'saved' : target.name;
            try {
                await saveChatMessage(targetId, text, 'me');
                closeMessageForwardPicker();
                openChat(target.name, target.type);
            } catch (error) {
                console.error('خطا در بازارسال پیام:', error);
                row.disabled = false;
                action.textContent = 'تلاش دوباره';
                alert('بازارسال پیام انجام نشد.');
            }
        });
        list.appendChild(row);
    });

    const note = document.createElement('p');
    note.className = 'message-forward-note';
    note.textContent = 'بازارسال در این نسخه به‌صورت محلی روی همین دستگاه ذخیره می‌شود.';
    panel.append(heading, list, note);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
}

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMessageForwardPicker();
});

function animateMessagePowderDelete(messageElement) {
    if (!messageElement || messageElement.classList.contains('powder-deleting')) return;

    const rect = messageElement.getBoundingClientRect();
    const sent = messageElement.classList.contains('msg-sent');
    const particleColors = sent
        ? ['#8bcaff', '#4b9fff', '#d8efff', '#176bd1']
        : ['#aebdce', '#d8e0e9', '#71839a', '#eef3f8'];
    const particleCount = 34;

    messageElement.classList.add('powder-deleting');

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('span');
        const size = 3 + Math.random() * 4;
        const startX = rect.left + Math.random() * rect.width;
        const startY = rect.top + Math.random() * rect.height;
        const driftX = (Math.random() - 0.5) * 150;
        const driftY = (Math.random() - 0.65) * 135;

        particle.className = 'message-powder-particle';
        particle.style.width = size + 'px';
        particle.style.height = size + 'px';
        particle.style.left = startX + 'px';
        particle.style.top = startY + 'px';
        particle.style.background = particleColors[i % particleColors.length];
        document.body.appendChild(particle);

        const animation = particle.animate([
            { transform: 'translate3d(0,0,0) scale(1)', opacity: 0.95 },
            { transform: `translate3d(${driftX}px,${driftY}px,0) scale(0.15)`, opacity: 0 }
        ], {
            duration: 520 + Math.random() * 260,
            easing: 'cubic-bezier(.18,.65,.3,1)',
            fill: 'forwards'
        });
        animation.onfinish = () => particle.remove();
    }

    window.setTimeout(() => messageElement.remove(), 620);
}


function handleMsgAction(action) {
    const menu =
        document.getElementById('messageContextMenu');

    if (action === 'delete' && currentSelectedMessage) {
        animateMessagePowderDelete(currentSelectedMessage);

    } else if (action === 'edit' && currentSelectedMessage) {
        startNexMessageEdit(currentSelectedMessage);

    } else if (action === 'reply' && currentSelectedMessage) {
        startNexReply(currentSelectedMessage);

    } else if (action === 'copy' && currentSelectedMessage) {
        const messageText = currentSelectedMessage.querySelector('.message-text');
        const textToCopy = messageText
            ? messageText.textContent
            : currentSelectedMessage.textContent;

        if (navigator.clipboard && textToCopy) {
            navigator.clipboard.writeText(textToCopy);
        }

    } else if (action === 'copy-id' && currentSelectedMessage) {
        const messageId = String(currentSelectedMessage.dataset.messageId || '').trim();

        if (!messageId) {
            alert('شناسه این پیام در دسترس نیست.');
        } else {
            const fallbackCopy = () => {
                const field = document.createElement('textarea');
                field.value = messageId;
                field.setAttribute('readonly', '');
                field.style.position = 'fixed';
                field.style.opacity = '0';
                document.body.appendChild(field);
                field.select();
                let copied = false;
                try {
                    copied = document.execCommand('copy');
                } catch (error) {
                    copied = false;
                }
                field.remove();
                if (copied) alert('شناسه پیام کپی شد.');
                else alert('کپی شناسه پیام انجام نشد.');
            };

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(messageId)
                    .then(() => alert('شناسه پیام کپی شد.'))
                    .catch(fallbackCopy);
            } else {
                fallbackCopy();
            }
        }

    } else if (action !== 'edit' && action !== 'reply') {
        alert(`اکشن ${action} انتخاب شد.`);
    }

    if (menu) {
        menu.classList.remove('show');
    }
}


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


// --- 11. اطلاعات گروه و خروج ---

function loadGroupInfo(groupName) {
    const groups =
        JSON.parse(localStorage.getItem('nexGroups')) || {};

    const info = groups[groupName];

    if (!info) return;

    document.getElementById('groupTitleDisplay').textContent =
        info.name;

    document.getElementById('groupDescription').textContent =
        info.description;

    document.getElementById('groupLinkDisplay').textContent =
        info.type === 'public'
            ? '@' + info.link
            : 'گروه خصوصی';

    const membersList =
        document.getElementById('groupMemberList');

    membersList.innerHTML = '';

    const owner = document.createElement('div');

    owner.className = 'member-item';

    const ownerAvatar = document.createElement('div');

    ownerAvatar.className = 'member-avatar bg-blue';
    ownerAvatar.textContent = 'ش';

    const ownerName = document.createElement('div');

    ownerName.className = 'member-name';
    ownerName.textContent = 'شما (مدیر)';

    owner.appendChild(ownerAvatar);
    owner.appendChild(ownerName);

    membersList.appendChild(owner);

    info.members.forEach(memberName => {
        const member = document.createElement('div');

        member.className = 'member-item';

        const avatar = document.createElement('div');

        avatar.className = 'member-avatar bg-gray';
        avatar.textContent = String(memberName).charAt(0);

        const name = document.createElement('div');

        name.className = 'member-name';
        name.textContent = memberName;

        member.appendChild(avatar);
        member.appendChild(name);

        membersList.appendChild(member);
    });

    document.getElementById('groupInfoScreen').style.display =
        'flex';
}


function showGroupInfoForCurrentChat() {
    loadGroupInfo(chatTitle.textContent);
}


function closeGroupInfo() {
    document.getElementById('groupInfoScreen').style.display =
        'none';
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

    Object.values(channels).forEach(channel => {
        if (!channel?.name) return;
        const item = addChatToList(channel.name, 'channel');
        if (item) {
            item.dataset.chatType = 'channel';
            const preview = item.querySelector('.chat-info p');
            if (preview && (!preview.textContent.trim() || preview.textContent === 'چت شخصی')) {
                preview.textContent = channel.type === 'public' ? 'کانال عمومی' : 'کانال خصوصی';
            }
            const avatar = item.querySelector('.chat-avatar');
            if (avatar && channel.photo) {
                avatar.innerHTML = '';
                avatar.style.backgroundImage = 'url("' + channel.photo + '")';
                avatar.style.backgroundSize = 'cover';
                avatar.style.backgroundPosition = 'center';
            }
        }
    });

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
