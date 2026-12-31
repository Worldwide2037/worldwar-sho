/* NEX — channel-specific message and list behavior. */
(() => {
    const BASE_REACTIONS = ['👍','👎','❤️','🔥','🥰','👏','😁','🤔','🤯','😱','🎉','🤩','💯','🙏','👌','🕊️','💔','😢','⚡','🍓','🏆','💩','🤮','😡'];

    function readChannels() {
        try { return JSON.parse(localStorage.getItem('nexChannels') || '{}'); }
        catch (_) { return {}; }
    }

    function recordViews(name, messages) {
        if (!Array.isArray(messages) || !messages.length) return;
        const channels = readChannels();
        const channel = channels[name] || {};
        channel.localViews = channel.localViews || {};
        let changed = false;
        messages.forEach(message => {
            if (!message || message.sender === 'system') return;
            const key = String(message.id || message.timestamp || '');
            if (!key) return;
            if (!Number.isFinite(Number(channel.localViews[key])) || Number(channel.localViews[key]) < 1) {
                channel.localViews[key] = 1;
                changed = true;
            }
        });
        if (!changed) return;
        channels[name] = channel;
        try { localStorage.setItem('nexChannels', JSON.stringify(channels)); }
        catch (error) { console.warn('ذخیره شمارنده محلی بازدید انجام نشد:', error); }
    }

    function renderPostMeta(messageElement, channelName, messageKey) {
        const channels = readChannels();
        const channel = channels[channelName] || {};
        const views = Number(channel.localViews?.[messageKey] || 0);
        const view = document.createElement('span');
        view.className = 'nex-channel-post-views';
        view.title = 'بازدیدهای ثبت‌شده فقط روی همین دستگاه';
        const eye = document.createElement('i');
        eye.className = 'far fa-eye';
        const count = document.createElement('span');
        count.textContent = views.toLocaleString('fa-IR');
        view.append(eye, count);
        messageElement.querySelector('.message-meta')?.appendChild(view);


    }

    function readPins() {
        try { return JSON.parse(localStorage.getItem('nexChannelPins') || '{}'); }
        catch (_) { return {}; }
    }

    function pinMessage(channelName, message) {
        if (!channelName || !message?.id) return false;
        const pins = readPins();
        pins[channelName] = {
            id: String(message.id),
            text: String(message.text || '').slice(0, 500),
            sender: String(message.sender || 'کاربر'),
            timestamp: Number(message.timestamp) || Date.now()
        };
        try { localStorage.setItem('nexChannelPins', JSON.stringify(pins)); return true; }
        catch (error) { console.warn('ذخیره پیام سنجاق‌شده انجام نشد:', error); return false; }
    }

    function unpinMessage(channelName) {
        const pins = readPins();
        if (!pins[channelName]) return false;
        delete pins[channelName];
        try { localStorage.setItem('nexChannelPins', JSON.stringify(pins)); return true; }
        catch (error) { console.warn('لغو سنجاق پیام انجام نشد:', error); return false; }
    }

    function renderPinnedBanner(channelName, messages) {
        const old = document.getElementById('nexChannelPinnedBanner');
        old?.remove();
        const pinned = readPins()[channelName];
        if (!pinned) return;
        const message = (Array.isArray(messages) ? messages : []).find(item => String(item?.id) === pinned.id);
        if (!message) return;
        const banner = document.createElement('button');
        banner.type = 'button';
        banner.id = 'nexChannelPinnedBanner';
        banner.className = 'nex-channel-pinned-banner';
        const icon = document.createElement('i');
        icon.className = 'fas fa-thumbtack';
        const copy = document.createElement('span');
        copy.className = 'nex-channel-pinned-copy';
        const heading = document.createElement('strong');
        heading.textContent = 'پست سنجاق‌شده';
        const preview = document.createElement('small');
        preview.textContent = String(message.text || pinned.text || 'پیام سنجاق‌شده').slice(0, 110);
        copy.append(heading, preview);
        const close = document.createElement('span');
        close.className = 'nex-channel-pinned-unpin';
        close.textContent = '×';
        close.setAttribute('aria-label', 'لغو سنجاق');
        close.addEventListener('click', event => {
            event.stopPropagation();
            if (unpinMessage(channelName)) banner.remove();
        });
        banner.append(icon, copy, close);
        banner.addEventListener('click', () => {
            const target = [...document.querySelectorAll('#chatBox .message')].find(item => String(item.dataset.messageId || '') === pinned.id);
            target?.scrollIntoView({behavior:'smooth',block:'center'});
            target?.classList.add('nex-reply-highlight');
            if (target) window.setTimeout(() => target.classList.remove('nex-reply-highlight'), 1100);
        });
        document.getElementById('chatBox')?.prepend(banner);
    }

    function restoreChats(channels, addChatToList) {
        Object.values(channels || {}).forEach(channel => {
            if (!channel?.name) return;
            const item = addChatToList(channel.name, 'channel');
            if (!item) return;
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
        });
    }

    window.NEXChannelManager = { recordViews, renderPostMeta, restoreChats, pinMessage, unpinMessage, renderPinnedBanner };
})();
