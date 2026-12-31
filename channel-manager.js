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
        messages.forEach(message => {
            const key = String(message.id || message.timestamp);
            channel.localViews[key] = Number(channel.localViews[key] || 0) + 1;
        });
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

        const settings = channel.reactions || {};
        if (settings.enabled === false) return;
        const allowed = settings.mode === 'some' && Array.isArray(settings.allowed)
            ? settings.allowed.filter(emoji => BASE_REACTIONS.includes(emoji))
            : BASE_REACTIONS;
        const reactions = document.createElement('div');
        reactions.className = 'nex-channel-post-reactions';
        allowed.slice(0, Math.max(1, Math.min(11, Number(settings.limit) || 3))).forEach(emoji => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'nex-channel-post-reaction';
            button.textContent = emoji;
            button.title = 'واکنش محلی';
            const selected = channel.localReactions?.[messageKey] || '';
            button.classList.toggle('is-selected', selected === emoji);
            button.addEventListener('click', event => {
                event.stopPropagation();
                const latest = readChannels();
                const latestChannel = latest[channelName] || {};
                latestChannel.localReactions = latestChannel.localReactions || {};
                const next = latestChannel.localReactions[messageKey] === emoji ? '' : emoji;
                if (next) latestChannel.localReactions[messageKey] = next;
                else delete latestChannel.localReactions[messageKey];
                latest[channelName] = latestChannel;
                try {
                    localStorage.setItem('nexChannels', JSON.stringify(latest));
                    reactions.querySelectorAll('.nex-channel-post-reaction').forEach(item => item.classList.remove('is-selected'));
                    button.classList.toggle('is-selected', Boolean(next));
                } catch (error) {
                    alert('ذخیره واکنش روی این دستگاه انجام نشد.');
                }
            });
            reactions.appendChild(button);
        });
        if (reactions.childElementCount) messageElement.appendChild(reactions);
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
