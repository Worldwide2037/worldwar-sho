// --- 9. منوی لمس طولانی پیام ---

let currentSelectedMessage = null;
let longPressTimer;


function showContextMenu(x, y, element) {
    const menu =
        document.getElementById('messageContextMenu');

    if (!menu) return;

    currentSelectedMessage = element;
    const copyIdItem = document.getElementById('nexCopyMessageIdItem');
    if (copyIdItem) copyIdItem.hidden = window.getNexCurrentChatType?.() !== 'channel';
    const pollItem = document.getElementById('nexChannelPollAction');
    if (pollItem) pollItem.hidden = window.getNexCurrentChatType?.() !== 'channel';

    menu.style.left =
        Math.max(5, Math.min(x, window.innerWidth - 210)) + 'px';

    menu.style.top =
        Math.max(5, Math.min(y, window.innerHeight - 300)) + 'px';

    menu.classList.add('show');
    showNexReactionBar(element);

    document.addEventListener('click', function closeMenu(e) {
        if (!menu.contains(e.target)) {
            menu.classList.remove('show');

            document.removeEventListener('click', closeMenu);
        }
    });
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
    const rect = messageElement.getBoundingClientRect();
    const width = Math.min(330, window.innerWidth - 16);
    bar.style.width = width + 'px';
    bar.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) + 'px';
    const barHeight = 50;
    const belowTop = rect.bottom + 8;
    const aboveTop = rect.top - barHeight - 8;
    bar.style.top = (belowTop + barHeight <= window.innerHeight - 8 ? belowTop : Math.max(8, aboveTop)) + 'px';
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

    } else if (action === 'poll' && currentSelectedMessage) {
        const channelName=document.getElementById('chatRoomTitle')?.textContent.trim();
        if(window.getNexCurrentChatType?.()!=='channel') alert('نظرسنجی فقط در کانال‌ها فعال است.');
        else { const messageId=currentSelectedMessage.dataset.messageId; const question=(currentSelectedMessage._nexForwardText||'').trim()||prompt('سؤال نظرسنجی:'); const raw=prompt('گزینه‌ها را با | از هم جدا کن (حداقل دو گزینه):'); const options=String(raw||'').split('|').map(value=>value.trim()).filter(Boolean).slice(0,8); if(question&&options.length>=2&&messageId){if(!window.NEXChannelManager?.createPoll(channelName,messageId,question,options)) alert('ساخت نظرسنجی انجام نشد.');} else if(raw!==null) alert('حداقل دو گزینه لازم است.'); }

    } else if (action === 'pin' && currentSelectedMessage) {
        const channelName = document.getElementById('chatRoomTitle')?.textContent.trim();
        if (window.getNexCurrentChatType?.() !== 'channel') {
            alert('سنجاق‌کردن در این نسخه فقط برای کانال‌ها فعال است.');
        } else {
            const messageId = currentSelectedMessage.dataset.messageId;
            const text = currentSelectedMessage._nexForwardText || currentSelectedMessage.textContent || '';
            const sender = currentSelectedMessage._nexForwardSender || 'کاربر';
            if (window.NEXChannelManager?.pinMessage(channelName, {id:messageId,text,sender,timestamp:Date.now()})) {
                window.NEXChannelManager.renderPinnedBanner(channelName, [{id:messageId,text,sender}]);
            } else alert('سنجاق‌کردن پیام انجام نشد.');
        }

    } else if (action !== 'edit' && action !== 'reply') {
        alert(`اکشن ${action} انتخاب شد.`);
    }

    if (menu) {
        menu.classList.remove('show');
    }
}
