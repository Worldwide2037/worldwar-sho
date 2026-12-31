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

    window.NEXChannelManager = { recordViews, renderPostMeta, restoreChats };
})();
