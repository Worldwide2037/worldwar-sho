// --- 9. منوی لمس طولانی پیام ---

let currentSelectedMessage = null;
let longPressTimer;
let nexSelectionMode = false;
const nexSelectedMessages = new Set();

function getNexCurrentChatId() {
    const name = document.getElementById('chatRoomTitle')?.textContent?.trim() || '';
    return name === 'پیام‌های ذخیره شده' ? 'saved' : name;
}

function updateNexSelectionUI() {
    const messages = [...document.querySelectorAll('#chatBox .message')];
    messages.forEach(message => {
        const selected = nexSelectedMessages.has(message);
        message.classList.toggle('nex-message-selected', selected);
        let mark = message.querySelector('.nex-selection-mark');
        if (nexSelectionMode && !mark) {
            mark = document.createElement('span');
            mark.className = 'nex-selection-mark';
            mark.innerHTML = '<i class="fas fa-check"></i>';
            message.appendChild(mark);
        } else if (!nexSelectionMode) {
            mark?.remove();
        }
    });
    let toolbar = document.getElementById('nexMultiSelectToolbar');
    if (!nexSelectionMode) {
        toolbar?.remove();
        return;
    }
    if (!toolbar) {
        toolbar = document.createElement('div');
        toolbar.id = 'nexMultiSelectToolbar';
        toolbar.className = 'nex-multi-select-toolbar';
        toolbar.innerHTML = '<button type="button" data-action="cancel" aria-label="لغو انتخاب"><i class="fas fa-times"></i></button><strong class="nex-selection-count"></strong><span class="nex-selection-spacer"></span><button type="button" data-action="forward" aria-label="بازارسال"><i class="fas fa-share"></i></button><button type="button" data-action="copy" aria-label="کپی"><i class="fas fa-copy"></i></button><button type="button" data-action="delete" aria-label="حذف"><i class="fas fa-trash"></i></button>';
        toolbar.addEventListener('click', event => {
            const button = event.target.closest('button[data-action]');
            if (!button) return;
            const action = button.dataset.action;
            const selected = [...nexSelectedMessages];
            if (action === 'cancel') exitNexSelectionMode();
            else if (action === 'forward') openMessageForwardPicker(selected);
            else if (action === 'copy') copyNexText(selected.map(getNexSelectedMessageText).filter(Boolean).join('\n\n'));
            else if (action === 'delete') deleteSelectedNexMessages();
        });
        document.body.appendChild(toolbar);
    }
    toolbar.querySelector('.nex-selection-count').textContent = nexSelectedMessages.size.toLocaleString('fa-IR') + ' پیام انتخاب شد';
    toolbar.querySelector('[data-action="delete"]').disabled = ![...nexSelectedMessages].some(item => item.classList.contains('msg-sent'));
}

function startNexSelectionMode(firstMessage) {
    nexSelectionMode = true;
    nexSelectedMessages.clear();
    if (firstMessage) nexSelectedMessages.add(firstMessage);
    document.getElementById('messageContextMenu')?.classList.remove('show');
    document.getElementById('nexReactionBar')?.remove();
    updateNexSelectionUI();
}

function exitNexSelectionMode() {
    nexSelectionMode = false;
    nexSelectedMessages.clear();
    updateNexSelectionUI();
}

function toggleNexMessageSelection(messageElement) {
    if (!messageElement) return;
    if (nexSelectedMessages.has(messageElement)) nexSelectedMessages.delete(messageElement);
    else nexSelectedMessages.add(messageElement);
    updateNexSelectionUI();
}

async function deleteSelectedNexMessages() {
    const selected = [...nexSelectedMessages].filter(item => item.classList.contains('msg-sent'));
    if (!selected.length) {
        showNexActionToast('پیامی برای حذف انتخاب نشده است.');
        return;
    }
    if (!confirm('پیام‌های انتخاب‌شده حذف شوند؟')) return;
    const chatId = getNexCurrentChatId();
    try {
        for (const element of selected) {
            const id = element.dataset.messageId;
            if (id && window.DB?.deleteMessage) await window.DB.deleteMessage(chatId, id);
            element.remove();
        }
        showNexActionToast(selected.length.toLocaleString('fa-IR') + ' پیام حذف شد.');
        exitNexSelectionMode();
    } catch (error) {
        console.error('خطا در حذف گروهی پیام‌ها:', error);
        showNexActionToast('حذف بعضی پیام‌ها انجام نشد.');
    }
}

function readNexGroupPins() {
    try { return JSON.parse(localStorage.getItem('nexGroupPins') || '{}'); }
    catch (_) { return {}; }
}

function pinNexGroupMessage(groupName, message) {
    if (!groupName || !message?.id) return false;
    const pins = readNexGroupPins();
    pins[groupName] = { id: String(message.id), text: String(message.text || '').slice(0, 500), timestamp: Number(message.timestamp) || Date.now() };
    try { localStorage.setItem('nexGroupPins', JSON.stringify(pins)); return true; }
    catch (_) { return false; }
}

function renderNexGroupPinnedBanner(groupName) {
    document.getElementById('nexGroupPinnedBanner')?.remove();
    const pinned = readNexGroupPins()[groupName];
    if (!pinned) return;
    const target = [...document.querySelectorAll('#chatBox .message')].find(item => String(item.dataset.messageId || '') === pinned.id);
    if (!target) return;
    const banner = document.createElement('button');
    banner.type = 'button';
    banner.id = 'nexGroupPinnedBanner';
    banner.className = 'nex-group-pinned-banner';
    banner.innerHTML = '<i class="fas fa-thumbtack"></i><span><strong>پیام سنجاق‌شده</strong><small></small></span><span class="nex-group-unpin" role="button" tabindex="0" aria-label="لغو سنجاق"><i class="fas fa-times"></i></span>';
    banner.querySelector('small').textContent = pinned.text || 'مشاهده پیام سنجاق‌شده';
    const unpin = () => {
        const pins = readNexGroupPins();
        delete pins[groupName];
        localStorage.setItem('nexGroupPins', JSON.stringify(pins));
        banner.remove();
    };
    banner.querySelector('.nex-group-unpin').addEventListener('click', event => { event.stopPropagation(); unpin(); });
    banner.querySelector('.nex-group-unpin').addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); unpin(); } });
    banner.addEventListener('click', () => target.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    document.getElementById('chatBox')?.prepend(banner);
}



function showContextMenu(x, y, element) {
    const menu = document.getElementById('messageContextMenu');
    if (!menu || !element) return;

    currentSelectedMessage = element;
    const chatType = window.getNexCurrentChatType?.() || 'normal';
    const isChannel = chatType === 'channel';
    const isOwnMessage = element.classList.contains('msg-sent');
    menu.dataset.chatType = chatType;
    menu.classList.toggle('is-channel-menu', isChannel);

    const setVisible = (id, visible) => {
        const item = document.getElementById(id);
        if (item) item.hidden = !visible;
    };
    const media = element.querySelector('video, img, audio, .message-file-card');
    const hasMedia = !!(media && (media.currentSrc || media.src || media.getAttribute('src') || media.poster));
    setVisible('nexCopyMessageIdItem', false);
    const isGroup = chatType === 'group';
    const isAccountChat = !isChannel && !isGroup;
    menu.classList.toggle('is-group-menu', isGroup);
    menu.classList.toggle('is-account-menu', isAccountChat);
    setVisible('nexGroupInfoAction', isGroup);
    setVisible('nexChannelPollAction', isChannel);
    const channelName = document.getElementById('chatRoomTitle')?.textContent.trim() || '';
    setVisible('nexChannelCommentsAction', isChannel && !!window.NEXChannelManager?.getDiscussionGroup(channelName));
    setVisible('nexMessageReplyAction', !isChannel);
    setVisible('nexMessagePinAction', isChannel || isGroup);
    setVisible('nexMessageSelectAction', true);
    const rawContent = String(element._nexForwardText || '');
    const hasText = !!element.querySelector('.message-text, .message-caption') || (!!rawContent && !/^data:(image|video|audio)\//i.test(rawContent) && !rawContent.startsWith('nexfile:'));
    setVisible('nexMessageCopyAction', hasText);
    setVisible('nexMessageForwardAction', true);
    setVisible('nexChannelSaveMediaAction', hasMedia);
    setVisible('nexChannelShareMediaAction', hasMedia);
    setVisible('nexMessageShareAction', hasText);
    setVisible('nexMessageEditAction', isOwnMessage && !!element.querySelector('.message-text'));
    setVisible('nexMessageDeleteAction', isOwnMessage);
    setVisible('nexMessageDeleteAction', isOwnMessage);

    menu.classList.add('show');
    menu.style.visibility = 'hidden';
    menu.style.left = '0px';
    menu.style.top = '0px';
    const rect = element.getBoundingClientRect();
    const menuWidth = Math.min(isChannel ? 230 : isGroup ? 220 : 210, window.innerWidth - 16);
    const menuHeight = menu.offsetHeight || 320;
    let left = (isChannel || isGroup)
        ? (rect.left + rect.width / 2 - menuWidth / 2)
        : x;
    left = Math.max(8, Math.min(left, window.innerWidth - menuWidth - 8));
    let top = (isChannel || isGroup) ? rect.top - menuHeight - 12 : y;
    if (top < 8) top = Math.min(rect.bottom + 12, window.innerHeight - menuHeight - 8);
    top = Math.max(8, Math.min(top, window.innerHeight - menuHeight - 8));
    menu.style.width = menuWidth + 'px';
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    menu.style.visibility = '';

    showNexReactionBar(element);

    if (window.nexContextMenuCloser) document.removeEventListener('pointerdown', window.nexContextMenuCloser, true);
    window.nexContextMenuCloser = event => {
        if (!menu.contains(event.target) && !event.target.closest?.('#nexReactionBar')) {
            menu.classList.remove('show');
            document.removeEventListener('pointerdown', window.nexContextMenuCloser, true);
            window.nexContextMenuCloser = null;
        }
    };
    setTimeout(() => {
        if (menu.classList.contains('show')) document.addEventListener('pointerdown', window.nexContextMenuCloser, true);
    }, 0);
}


const NEX_QUICK_REACTIONS = ['👍', '❤️', '😂', '🔥', '👏', '😢'];

function getNexReactionKey(messageElement) {
    const chatType = window.getNexCurrentChatType?.() || 'normal';
    const chatName = document.getElementById('chatRoomTitle')?.textContent?.trim() || chatType;
    const messageId = messageElement.dataset.messageId || messageElement.dataset.reactionTimestamp || '';
    return [chatType, chatName, messageId].join('::');
}

function readNexMessageReactions() {
    try { return JSON.parse(localStorage.getItem('nexMessageReactions') || '{}'); }
    catch (_) { return {}; }
}

function renderNexMessageReaction(messageElement) {
    messageElement.querySelector('.nex-message-reactions')?.remove();
    const key = getNexReactionKey(messageElement);
    const emoji = readNexMessageReactions()[key];
    if (!emoji) return;
    const row = document.createElement('div');
    row.className = 'nex-message-reactions';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nex-message-reaction is-selected';
    button.textContent = emoji;
    button.setAttribute('aria-label', 'واکنش ثبت‌شده: ' + emoji + '، تعداد ۱');
    const count = document.createElement('span');
    count.textContent = '۱';
    button.appendChild(count);
    button.addEventListener('click', event => {
        event.stopPropagation();
        setNexMessageReaction(messageElement, emoji);
    });
    row.appendChild(button);
    messageElement.appendChild(row);
}

function setNexMessageReaction(messageElement, emoji) {
    const key = getNexReactionKey(messageElement);
    const reactions = readNexMessageReactions();
    if (reactions[key] === emoji) delete reactions[key];
    else reactions[key] = emoji;
    try {
        localStorage.setItem('nexMessageReactions', JSON.stringify(reactions));
        renderNexMessageReaction(messageElement);
    } catch (error) {
        alert('ذخیره واکنش روی این دستگاه انجام نشد.');
    }
    document.getElementById('nexReactionBar')?.remove();
    document.getElementById('nexReactionPicker')?.remove();
}

function showNexReactionBar(messageElement) {
    document.getElementById('nexReactionBar')?.remove();
    const bar = document.createElement('div');
    bar.id = 'nexReactionBar';
    bar.className = 'nex-reaction-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'واکنش به پیام');
    NEX_QUICK_REACTIONS.forEach(emoji => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = emoji;
        button.setAttribute('aria-label', 'واکنش ' + emoji);
        button.addEventListener('click', event => {
            event.stopPropagation();
            setNexMessageReaction(messageElement, emoji);
        });
        bar.appendChild(button);
    });
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'nex-reaction-more';
    more.innerHTML = '<i class="fas fa-plus"></i>';
    more.setAttribute('aria-label', 'همه ایموجی‌ها');
    more.addEventListener('click', event => {
        event.stopPropagation();
        openNexReactionPicker(messageElement);
    });
    bar.appendChild(more);
    document.body.appendChild(bar);
    const menu = document.getElementById('messageContextMenu');
    const rect = menu?.classList.contains('show') ? menu.getBoundingClientRect() : messageElement.getBoundingClientRect();
    const width = Math.min(330, window.innerWidth - 16);
    bar.style.width = width + 'px';
    bar.style.left = Math.max(8, Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - 8)) + 'px';
    const barHeight = 50;
    const aboveTop = rect.top - barHeight - 8;
    const belowTop = rect.bottom + 8;
    bar.style.top = (aboveTop >= 8 ? aboveTop : Math.min(belowTop, window.innerHeight - barHeight - 8)) + 'px';
}

function openNexReactionPicker(messageElement) {
    document.getElementById('nexReactionPicker')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'nexReactionPicker';
    overlay.className = 'nex-reaction-picker-overlay';
    overlay.addEventListener('click', event => {
        if (event.target === overlay) overlay.remove();
    });
    const panel = document.createElement('section');
    panel.className = 'nex-reaction-picker';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    const header = document.createElement('header');
    const title = document.createElement('strong');
    title.textContent = 'انتخاب واکنش';
    const close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', 'بستن');
    close.innerHTML = '<i class="fas fa-times"></i>';
    close.addEventListener('click', () => overlay.remove());
    header.append(title, close);
    const grid = document.createElement('div');
    grid.className = 'nex-reaction-picker-grid';
    const categories = typeof emojiCategories === 'object' ? emojiCategories : {};
    Object.values(categories).flat().forEach(emoji => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = emoji;
        button.setAttribute('aria-label', emoji);
        button.addEventListener('click', () => {
            overlay.remove();
            setNexMessageReaction(messageElement, emoji);
        });
        grid.appendChild(button);
    });
    panel.append(header, grid);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
}


function attachMessageEvents(messageElement) {
    if (!messageElement.dataset.reactionTimestamp) messageElement.dataset.reactionTimestamp = String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8);
    renderNexMessageReaction(messageElement);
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
    let touchStartTime = 0;
    let swipeActive = false;
    let touchActive = false;
    let menuOpenedByGesture = false;

    // لمس کوتاه منوی پیام را باز می‌کند؛ نگه‌داشتن نیز پشتیبانی می‌شود.
    messageElement.addEventListener('pointerdown', event => {
        if ((event.pointerType === 'mouse' && event.button !== 0) || event.target.closest('button, a, input, textarea, select, video, audio')) return;
        touchStartX = event.clientX;
        touchStartY = event.clientY;
        touchStartTime = Date.now();
        swipeActive = false;
        touchActive = true;
        menuOpenedByGesture = false;
        clearTimeout(longPressTimer);
        longPressTimer = setTimeout(() => {
            if (nexSelectionMode || !touchActive || swipeActive) return;
            menuOpenedByGesture = true;
            showContextMenu(touchStartX, touchStartY, messageElement);
        }, 550);
    });

    messageElement.addEventListener('pointermove', event => {
        if (!touchActive) return;
        const dx = event.clientX - touchStartX;
        const dy = event.clientY - touchStartY;
        if (Math.abs(dx) > 14 || Math.abs(dy) > 14) clearTimeout(longPressTimer);
        if (dx < -12 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            swipeActive = true;
            const distance = Math.min(62, Math.abs(dx));
            messageElement.style.transition = 'none';
            messageElement.style.transform = 'translateX(-' + distance + 'px)';
            messageElement.classList.add('nex-swiping-to-reply');
        }
    });

    const finishMessagePointer = event => {
        clearTimeout(longPressTimer);
        const dx = event ? event.clientX - touchStartX : 0;
        const dy = event ? event.clientY - touchStartY : 0;
        const shouldReply = swipeActive && dx <= -55 && Math.abs(dx) > Math.abs(dy);
        const shouldOpenMenu = event?.type === 'pointerup' && !nexSelectionMode && touchActive && !swipeActive && !menuOpenedByGesture
            && Date.now() - touchStartTime <= 450
            && Math.abs(dx) <= 14 && Math.abs(dy) <= 14;
        messageElement.style.transition = '';
        messageElement.style.transform = '';
        messageElement.classList.remove('nex-swiping-to-reply');
        touchStartX = 0;
        touchStartY = 0;
        swipeActive = false;
        touchActive = false;
        if (shouldReply) startNexReply(messageElement);
        else if (event?.type === 'pointerup' && nexSelectionMode && !swipeActive) toggleNexMessageSelection(messageElement);
        else if (shouldOpenMenu) showContextMenu(event?.clientX ?? 0, event?.clientY ?? 0, messageElement);
    };
    messageElement.addEventListener('pointerup', finishMessagePointer);
    messageElement.addEventListener('pointercancel', finishMessagePointer);
    messageElement.addEventListener('contextmenu', e => {
        e.preventDefault();
        showContextMenu(e.clientX, e.clientY, messageElement);
    });
}


// اتصال صریح تابع به فضای عمومی برای استفاده در script.js
window.attachMessageEvents = attachMessageEvents;

function closeMessageForwardPicker() {
    document.getElementById('messageForwardOverlay')?.remove();
}

function openMessageForwardPicker(messageOrMessages) {
    const messages = (Array.isArray(messageOrMessages) ? messageOrMessages : [messageOrMessages]).filter(Boolean);
    const payloads = messages.map(element => element?._nexForwardText).filter(value => typeof value === 'string' && value.length);
    if (!payloads.length) {
        showNexActionToast('محتوای پیام برای بازارسال در دسترس نیست.');
        return;
    }
    closeMessageForwardPicker();
    const overlay = document.createElement('div');
    overlay.id = 'messageForwardOverlay';
    overlay.className = 'message-forward-overlay';
    overlay.addEventListener('click', event => { if (event.target === overlay) closeMessageForwardPicker(); });
    const panel = document.createElement('section');
    panel.className = 'message-forward-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'انتخاب گفتگو برای بازارسال');
    const heading = document.createElement('div');
    heading.className = 'message-forward-heading';
    const title = document.createElement('strong');
    title.textContent = payloads.length > 1 ? 'بازارسال ' + payloads.length.toLocaleString('fa-IR') + ' پیام به' : 'بازارسال به';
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
        if (!name || storedType === 'bot' || name === 'تیم NEX' || name.toUpperCase() === 'BOTFATHER') return null;
        const type = name === 'پیام‌های ذخیره شده' ? 'saved' : storedType === 'group' ? 'group' : storedType === 'channel' ? 'channel' : 'normal';
        const icon = type === 'group' ? 'fa-users' : type === 'channel' ? 'fa-bullhorn' : type === 'saved' ? 'fa-bookmark' : 'fa-user';
        return { name, type, icon };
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
                for (const payload of payloads) await saveChatMessage(targetId, payload, 'me');
                closeMessageForwardPicker();
                if (nexSelectionMode) exitNexSelectionMode();
                openChat(target.name, target.type);
                showNexActionToast(payloads.length.toLocaleString('fa-IR') + ' پیام بازارسال شد.');
            } catch (error) {
                console.error('خطا در بازارسال پیام:', error);
                row.disabled = false;
                action.textContent = 'تلاش دوباره';
                showNexActionToast('بازارسال پیام انجام نشد.');
            }
        });
        list.appendChild(row);
    });
    const note = document.createElement('p');
    note.className = 'message-forward-note';
    note.textContent = 'در حالت محلی، پیام‌ها فقط روی همین دستگاه ذخیره می‌شوند.';
    panel.append(heading, list, note);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
}

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMessageForwardPicker();
});

async function animateMessagePowderDelete(messageElement) {
    if (!messageElement || messageElement.classList.contains('powder-deleting')) return;
    const messageId = messageElement.dataset.messageId;
    const chatId = getNexCurrentChatId();
    if (messageId && window.DB?.deleteMessage) {
        try {
            const deleted = await window.DB.deleteMessage(chatId, messageId);
            if (!deleted) {
                showNexActionToast('پیام برای حذف پیدا نشد.');
                return;
            }
        } catch (error) {
            console.error('خطا در حذف پیام:', error);
            showNexActionToast('حذف پیام انجام نشد.');
            return;
        }
    }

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


function showNexActionToast(message) {
    let toast = document.getElementById('nexActionToast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'nexActionToast';
        toast.className = 'nex-action-toast';
        toast.setAttribute('role', 'status');
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(window.nexActionToastTimer);
    window.nexActionToastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function copyNexText(value, successMessage = 'متن کپی شد.') {
    const text = String(value || '');
    if (!text) {
        showNexActionToast('متنی برای کپی‌کردن وجود ندارد.');
        return Promise.resolve(false);
    }
    const fallback = () => {
        const field = document.createElement('textarea');
        field.value = text;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        let copied = false;
        try { copied = document.execCommand('copy'); } catch (_) { copied = false; }
        field.remove();
        showNexActionToast(copied ? successMessage : 'کپی انجام نشد.');
        return copied;
    };
    if (navigator.clipboard?.writeText) {
        return navigator.clipboard.writeText(text).then(() => {
            showNexActionToast(successMessage);
            return true;
        }).catch(fallback);
    }
    return Promise.resolve(fallback());
}

function getNexSelectedMessageText(messageElement) {
    if (!messageElement) return '';
    const content = messageElement.querySelector('.message-text, .message-caption, .message-content');
    if (content) return content.innerText || content.textContent || '';
    return messageElement._nexForwardText || messageElement.innerText || messageElement.textContent || '';
}

async function shareNexMessage(messageElement) {
    const text = getNexSelectedMessageText(messageElement).trim();
    const title = document.getElementById('chatRoomTitle')?.textContent.trim() || 'پیام در NEX';
    if (!text) {
        showNexActionToast('محتوایی برای اشتراک‌گذاری وجود ندارد.');
        return;
    }
    if (navigator.share) {
        try {
            await navigator.share({ title, text });
            return;
        } catch (error) {
            if (error?.name === 'AbortError') return;
        }
    }
    await copyNexText(text, 'متن پیام برای اشتراک‌گذاری کپی شد.');
}

async function shareNexMedia(messageElement) {
    const media = messageElement?.querySelector('video, img, audio');
    const mediaUrl = media?.currentSrc || media?.src || media?.getAttribute('src') || media?.href || media?.poster || '';
    if (!mediaUrl) {
        showNexActionToast('رسانه‌ای برای اشتراک‌گذاری پیدا نشد.');
        return;
    }
    if (navigator.share && navigator.canShare && window.File) {
        try {
            const response = await fetch(mediaUrl);
            if (!response.ok) throw new Error('media fetch failed');
            const blob = await response.blob();
            const mime = blob.type || (media.tagName === 'VIDEO' ? 'video/mp4' : media.tagName === 'AUDIO' ? 'audio/mpeg' : media.tagName === 'A' ? 'application/octet-stream' : 'image/jpeg');
            const extension = mime.includes('video') ? 'mp4' : mime.includes('audio') ? 'mp3' : mime.includes('pdf') ? 'pdf' : 'bin';
            const file = new File([blob], media?.download || ('nex-media.' + extension), { type: mime });
            if (navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], title: 'رسانه در NEX' });
                return;
            }
        } catch (error) {
            if (error?.name === 'AbortError') return;
        }
    }
    if (navigator.share) {
        try { await navigator.share({ title: 'رسانه در NEX', url: mediaUrl }); return; }
        catch (error) { if (error?.name === 'AbortError') return; }
    }
    await copyNexText(mediaUrl, 'پیوند رسانه کپی شد.');
}

function saveNexMedia(messageElement) {
    const media = messageElement?.querySelector('video, img, audio');
    const mediaUrl = media?.currentSrc || media?.src || media?.getAttribute('src') || media?.poster || '';
    if (!mediaUrl) {
        showNexActionToast('رسانه‌ای برای ذخیره‌کردن پیدا نشد.');
        return;
    }
    const link = document.createElement('a');
    link.href = mediaUrl;
    link.download = media?.download || (media?.tagName === 'VIDEO' ? 'nex-video' : media?.tagName === 'AUDIO' ? 'nex-audio' : media?.tagName === 'A' ? 'nex-file' : 'nex-image');
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
}

function handleMsgAction(action) {
    const menu = document.getElementById('messageContextMenu');
    const selected = currentSelectedMessage;
    if (!selected) {
        menu?.classList.remove('show');
        return;
    }

    if (action === 'delete') {
        animateMessagePowderDelete(selected);
    } else if (action === 'edit') {
        startNexMessageEdit(selected);
    } else if (action === 'reply') {
        startNexReply(selected);
    } else if (action === 'group-info') {
        if (window.getNexCurrentChatType?.() === 'group') window.showGroupInfoForCurrentChat?.();
    } else if (action === 'copy') {
        copyNexText(getNexSelectedMessageText(selected));
    } else if (action === 'share-message') {
        shareNexMessage(selected);
    } else if (action === 'forward') {
        openMessageForwardPicker(selected);
    } else if (action === 'select') {
        startNexSelectionMode(selected);
    } else if (action === 'save-media') {
        saveNexMedia(selected);
    } else if (action === 'share-media') {
        shareNexMedia(selected);
    } else if (action === 'copy-id') {
        const messageId = String(selected.dataset.messageId || '').trim();
        copyNexText(messageId, 'شناسه پیام کپی شد.');
    } else if (action === 'comments') {
        const channelName = document.getElementById('chatRoomTitle')?.textContent.trim();
        const messageId = selected.dataset.messageId;
        if (window.getNexCurrentChatType?.() === 'channel' && messageId) {
            window.openNexChannelDiscussion?.(channelName, messageId);
        }
    } else if (action === 'poll') {
        const chatType = window.getNexCurrentChatType?.();
        const chatName = document.getElementById('chatRoomTitle')?.textContent.trim();
        const messageId = selected.dataset.messageId;
        if (chatType !== 'channel' && chatType !== 'group') {
            showNexActionToast('نظرسنجی فقط در گروه و کانال قابل ساخت است.');
        } else if (messageId) {
            openNexPollComposer(chatName, messageId, selected._nexForwardText || '');
        }
    } else if (action === 'pin') {
        const chatType = window.getNexCurrentChatType?.();
        const chatName = document.getElementById('chatRoomTitle')?.textContent.trim() || '';
        const messageId = selected.dataset.messageId;
        const text = selected._nexForwardText || getNexSelectedMessageText(selected) || '';
        const sender = selected._nexForwardSender || 'کاربر';
        const message = { id: messageId, text, sender, timestamp: Number(selected.dataset.messageTimestamp) || Date.now() };
        if (chatType === 'channel') {
            if (window.NEXChannelManager?.pinMessage(chatName, message)) {
                window.NEXChannelManager.renderPinnedBanner(chatName, [{ id: messageId, text, sender }]);
                showNexActionToast('پیام سنجاق شد.');
            } else showNexActionToast('سنجاق‌کردن پیام انجام نشد.');
        } else if (chatType === 'group') {
            if (pinNexGroupMessage(chatName, message)) {
                renderNexGroupPinnedBanner(chatName);
                showNexActionToast('پیام در گروه سنجاق شد.');
            } else showNexActionToast('سنجاق‌کردن پیام انجام نشد.');
        } else showNexActionToast('سنجاق‌کردن فقط در گروه و کانال فعال است.');
    } else {
        showNexActionToast('این گزینه هنوز فعال نشده است.');
    }

    menu?.classList.remove('show');
}


function openNexPollComposer(channelName, messageId, initialQuestion = '') {
    document.getElementById('nexPollComposerOverlay')?.remove();
    const overlay=document.createElement('div'); overlay.id='nexPollComposerOverlay'; overlay.className='nex-poll-overlay';
    const panel=document.createElement('section'); panel.className='nex-poll-composer'; panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','true'); panel.setAttribute('aria-label','ساخت نظرسنجی');
    const header=document.createElement('header'); header.className='nex-poll-header';
    const title=document.createElement('strong'); title.textContent='نظرسنجی جدید';
    const close=document.createElement('button'); close.type='button'; close.className='nex-poll-close'; close.setAttribute('aria-label','بستن'); close.innerHTML='<i class="fas fa-times"></i>';
    const body=document.createElement('div'); body.className='nex-poll-body';
    const questionLabel=document.createElement('label'); questionLabel.className='nex-poll-label'; questionLabel.textContent='سؤال';
    const question=document.createElement('textarea'); question.className='nex-poll-question'; question.maxLength=300; question.placeholder='سؤال خود را بنویسید'; question.value=String(initialQuestion).slice(0,300); questionLabel.appendChild(question);
    const optionsHeading=document.createElement('div'); optionsHeading.className='nex-poll-section-heading'; optionsHeading.textContent='گزینه‌های پاسخ';
    const optionsList=document.createElement('div'); optionsList.className='nex-poll-options';
    const addOption=document.createElement('button'); addOption.type='button'; addOption.className='nex-poll-add-option'; addOption.innerHTML='<i class="fas fa-plus"></i><span>افزودن گزینه</span>';
    function addRow(value='') { if(optionsList.children.length>=10) return; const row=document.createElement('div'); row.className='nex-poll-option-row'; const input=document.createElement('input'); input.type='text'; input.maxLength=100; input.placeholder='گزینه '+(optionsList.children.length+1); input.value=value; const remove=document.createElement('button'); remove.type='button'; remove.className='nex-poll-remove-option'; remove.setAttribute('aria-label','حذف گزینه'); remove.innerHTML='<i class="fas fa-times"></i>'; remove.addEventListener('click',()=>{if(optionsList.children.length>2) row.remove();}); row.append(input,remove); optionsList.appendChild(row); }
    addRow(''); addRow('');
    addOption.addEventListener('click',()=>addRow(''));
    const settings=document.createElement('div'); settings.className='nex-poll-settings';
    function setting(id,label,description,checked=false){const row=document.createElement('label');row.className='nex-poll-setting';const copy=document.createElement('span');copy.className='nex-poll-setting-copy';const name=document.createElement('strong');name.textContent=label;const hint=document.createElement('small');hint.textContent=description;copy.append(name,hint);const input=document.createElement('input');input.type='checkbox';input.id=id;input.checked=checked;const visual=document.createElement('span');visual.className='nex-poll-switch';row.append(copy,input,visual);settings.appendChild(row);return input;}
    const anonymous=setting('nexPollAnonymous','رأی‌گیری ناشناس','نام رأی‌دهندگان نمایش داده نمی‌شود',true);
    const multiple=setting('nexPollMultiple','چند پاسخ صحیح','امکان انتخاب بیش از یک گزینه');
    const quiz=setting('nexPollQuiz','حالت آزمون','یک گزینه به‌عنوان پاسخ صحیح مشخص می‌شود');
    const correctWrap=document.createElement('div'); correctWrap.className='nex-poll-correct-wrap'; correctWrap.hidden=true; const correctLabel=document.createElement('label'); correctLabel.textContent='پاسخ صحیح'; const correctSelect=document.createElement('select'); correctSelect.className='nex-poll-correct-select'; correctWrap.append(correctLabel,correctSelect);
    function refreshCorrect(){const rows=[...optionsList.querySelectorAll('input')];const previous=correctSelect.value;correctSelect.replaceChildren();rows.forEach((input,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=input.value.trim()||('گزینه '+(index+1));correctSelect.appendChild(option);});if([...correctSelect.options].some(o=>o.value===previous))correctSelect.value=previous;correctWrap.hidden=!quiz.checked;}
    optionsList.addEventListener('input',refreshCorrect); optionsList.addEventListener('click',refreshCorrect); quiz.addEventListener('change',refreshCorrect); refreshCorrect();
    const footer=document.createElement('footer'); footer.className='nex-poll-footer'; const cancel=document.createElement('button'); cancel.type='button'; cancel.className='nex-poll-cancel'; cancel.textContent='لغو'; const create=document.createElement('button'); create.type='button'; create.className='nex-poll-create'; create.textContent='ایجاد نظرسنجی';
    function closeComposer(){overlay.remove();} close.addEventListener('click',closeComposer); cancel.addEventListener('click',closeComposer); overlay.addEventListener('click',event=>{if(event.target===overlay) closeComposer();});
    create.addEventListener('click',()=>{const q=question.value.trim();const values=[...optionsList.querySelectorAll('input')].map(input=>input.value.trim()).filter(Boolean);if(!q){question.focus();return;}if(values.length<2){alert('حداقل دو گزینه وارد کنید.');return;}const selected=correctSelect.value;const ok=window.NEXChannelManager?.createPoll(channelName,messageId,q,values,{anonymous:anonymous.checked,multipleAnswers:multiple.checked,quizMode:quiz.checked,correctIndex:selected});if(ok) closeComposer();});
    header.append(title,close); body.append(questionLabel,optionsHeading,optionsList,addOption,settings,correctWrap); footer.append(cancel,create); panel.append(header,body,footer); overlay.appendChild(panel); document.body.appendChild(overlay); question.focus();
}

document.addEventListener('keydown',event=>{if(event.key==='Escape') document.getElementById('nexPollComposerOverlay')?.remove();});

function openNexChannelDiscussion(channelName, messageId) {
    document.getElementById('nexChannelDiscussionOverlay')?.remove();
    const overlay=document.createElement('div'); overlay.id='nexChannelDiscussionOverlay'; overlay.className='nex-discussion-overlay';
    const panel=document.createElement('section'); panel.className='nex-discussion-panel'; panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','true'); panel.setAttribute('aria-label','دیدگاه‌های پست');
    const header=document.createElement('header'); header.className='nex-discussion-header'; const heading=document.createElement('div'); heading.className='nex-discussion-heading';
    const title=document.createElement('strong'); title.textContent='دیدگاه‌ها'; const subtitle=document.createElement('small'); subtitle.textContent=channelName; heading.append(title,subtitle);
    const close=document.createElement('button'); close.type='button'; close.className='nex-discussion-close'; close.setAttribute('aria-label','بستن'); close.innerHTML='<i class="fas fa-arrow-right"></i>'; header.append(close,heading);
    const post=document.createElement('div'); post.className='nex-discussion-post'; const postMessage=[...document.querySelectorAll('#chatBox .message')].find(el=>String(el.dataset.messageId)===String(messageId));
    const postText=document.createElement('p'); postText.textContent=postMessage?._nexForwardText||postMessage?.querySelector('.message-text')?.textContent||'پست کانال'; post.append(postText);
    const list=document.createElement('div'); list.className='nex-discussion-list';
    function renderComments(){list.replaceChildren();const comments=window.NEXChannelManager?.getPostComments(channelName,messageId)||[];if(!comments.length){const empty=document.createElement('div');empty.className='nex-discussion-empty';empty.textContent='هنوز دیدگاهی ثبت نشده است. اولین دیدگاه را بنویسید.';list.appendChild(empty);return;}comments.forEach(comment=>{const item=document.createElement('article');item.className='nex-discussion-comment';const avatar=document.createElement('span');avatar.className='nex-discussion-avatar';avatar.textContent='ش';const content=document.createElement('div');content.className='nex-discussion-comment-content';const meta=document.createElement('div');meta.className='nex-discussion-comment-meta';const sender=document.createElement('strong');sender.textContent=comment.sender||'کاربر';const time=document.createElement('small');time.textContent=new Date(comment.timestamp||Date.now()).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'});meta.append(sender,time);const text=document.createElement('p');text.textContent=comment.text;content.append(meta,text);item.append(avatar,content);list.appendChild(item);});list.scrollTop=list.scrollHeight;}
    const composer=document.createElement('form'); composer.className='nex-discussion-composer'; const input=document.createElement('textarea'); input.rows=1; input.maxLength=500; input.placeholder='دیدگاه بنویسید...';
    const send=document.createElement('button'); send.type='submit'; send.className='nex-discussion-send'; send.setAttribute('aria-label','ارسال دیدگاه'); send.innerHTML='<i class="fas fa-arrow-up"></i>'; composer.append(input,send);
    composer.addEventListener('submit',event=>{event.preventDefault();const value=input.value.trim();if(!value)return;if(window.NEXChannelManager?.addComment(channelName,messageId,value)){input.value='';renderComments();}});
    function closeDiscussion(){overlay.remove();} close.addEventListener('click',closeDiscussion); overlay.addEventListener('click',event=>{if(event.target===overlay)closeDiscussion();});
    renderComments(); panel.append(header,post,list,composer); overlay.appendChild(panel); document.body.appendChild(overlay); input.focus();
}
window.openNexChannelDiscussion = openNexChannelDiscussion;
