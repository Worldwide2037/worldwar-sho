/* NEX — channel editing screen, independent from the chat composer. */
(() => {
    let currentKey = '';
    let photo = '';
    let type = 'public';
    const REACTION_SET = ['👍','👎','❤️','🔥','🥰','👏','😁','🤔','🤯','😱','🎉','🤩','💯','🙏','👌','🕊️','💔','😢','⚡','🍓','🏆','💩','🤮','😡'];
    const $ = id => document.getElementById(id);
    function readReactionSettings(channel) {
        const value = channel.reactions || {};
        return {
            enabled: value.enabled !== false,
            mode: value.mode === 'some' ? 'some' : 'all',
            allowed: Array.isArray(value.allowed) ? value.allowed.filter(emoji => REACTION_SET.includes(emoji)) : REACTION_SET.slice(),
            limit: Math.max(1, Math.min(11, Number(value.limit) || 3)),
            paidEnabled: value.paidEnabled === true
        };
    }
    function renderDiscussionGroupSettings(channel) {
        const select = $('nexChannelDiscussionGroup');
        if (!select) return;
        let groups = {};
        try { groups = JSON.parse(localStorage.getItem('nexGroups') || '{}'); }
        catch (_) { groups = {}; }
        const selected = String(channel.discussionGroup || '');
        select.replaceChildren();
        const none = document.createElement('option');
        none.value = '';
        none.textContent = 'بدون گروه گفت‌وگو';
        select.appendChild(none);
        Object.values(groups).filter(group => group && group.name).sort((a,b) => String(a.name).localeCompare(String(b.name), 'fa')).forEach(group => {
            const option = document.createElement('option');
            option.value = String(group.name);
            option.textContent = String(group.name);
            select.appendChild(option);
        });
        select.value = Object.prototype.hasOwnProperty.call(groups, selected) ? selected : '';
        $('nexChannelDiscussionGroupHint').textContent = Object.keys(groups).length
            ? 'با انتخاب گروه، دکمه دیدگاه زیر پست‌های کانال نمایش داده می‌شود.'
            : 'هنوز گروهی نساخته‌اید. ابتدا یک گروه بسازید تا بتوانید آن را متصل کنید.';
    }
    function renderReactionSettings(channel) {
        const settings = readReactionSettings(channel);
        $('nexChannelReactionsEnabled').checked = settings.enabled;
        $('nexChannelPaidReactionsEnabled').checked = settings.paidEnabled;
        $('nexChannelReactionLimit').value = String(settings.limit);
        document.querySelectorAll('input[name="nexChannelReactionMode"]').forEach(input => input.checked = input.value === settings.mode);
        const grid = $('nexChannelReactionGrid');
        grid.innerHTML = '';
        REACTION_SET.forEach(emoji => {
            const label = document.createElement('label');
            label.className = 'nex-channel-reaction-choice';
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.value = emoji;
            input.checked = settings.allowed.includes(emoji);
            input.disabled = !settings.enabled || settings.mode !== 'some';
            const symbol = document.createElement('span');
            symbol.textContent = emoji;
            label.append(input, symbol);
            grid.appendChild(label);
        });
        $('nexChannelReactionOptions').classList.toggle('is-disabled', !settings.enabled);
        $('nexChannelReactionGrid').classList.toggle('is-disabled', !settings.enabled || settings.mode !== 'some');
    }
    function collectReactionSettings() {
        const enabled = $('nexChannelReactionsEnabled').checked;
        const mode = document.querySelector('input[name="nexChannelReactionMode"]:checked')?.value === 'some' ? 'some' : 'all';
        const allowed = [...document.querySelectorAll('#nexChannelReactionGrid input:checked')].map(input => input.value);
        return { enabled, mode, allowed: mode === 'all' ? REACTION_SET.slice() : allowed,
            limit: Math.max(1, Math.min(11, Number($('nexChannelReactionLimit').value) || 3)),
            paidEnabled: enabled && $('nexChannelPaidReactionsEnabled').checked };
    }
    const readChannels = () => {
        try { return JSON.parse(localStorage.getItem('nexChannels') || '{}'); }
        catch (_) { return {}; }
    };
    function chooseType(next) {
        type = next === 'private' ? 'private' : 'public';
        $('nexChannelEditPublic').classList.toggle('selected', type === 'public');
        $('nexChannelEditPrivate').classList.toggle('selected', type === 'private');
        $('nexChannelEditPublic').querySelector('i').className = type === 'public' ? 'fas fa-check-circle' : 'far fa-circle';
        $('nexChannelEditPrivate').querySelector('i').className = type === 'private' ? 'fas fa-check-circle' : 'far fa-circle';
        $('nexChannelEditUsernameWrap').hidden = type !== 'public';
    }
    function open() {
        const channels = readChannels();
        const channel = channels[currentKey];
        if (!channel) { alert('اطلاعات این کانال در حافظه همین دستگاه پیدا نشد.'); return; }
        $('nexChannelEditName').value = channel.name || currentKey;
        $('nexChannelEditDescription').value = channel.description || '';
        $('nexChannelEditUsername').value = channel.username || '';
        $('nexChannelEditStatus').textContent = '';
        photo = channel.photo || '';
        $('nexChannelEditPhotoPreview').innerHTML = photo ? '' : '<i class="fas fa-camera"></i><span>تغییر عکس</span>';
        if (photo) {
            const img = document.createElement('img');
            img.src = photo; img.alt = 'عکس کانال'; $('nexChannelEditPhotoPreview').appendChild(img);
        }
        chooseType(channel.type || 'public');
        renderReactionSettings(channel);
        renderDiscussionGroupSettings(channel);
        $('nexChannelEdit').classList.add('is-open');
        $('nexChannelEdit').setAttribute('aria-hidden', 'false');
    }
    window.openNexChannelEdit = function(name) { currentKey = String(name || ''); open(); };
    function close() {
        $('nexChannelEdit').classList.remove('is-open');
        $('nexChannelEdit').setAttribute('aria-hidden', 'true');
    }
    async function save() {
        const name = $('nexChannelEditName').value.trim();
        const username = $('nexChannelEditUsername').value.trim().replace(/^@/, '').toLowerCase();
        const channels = readChannels();
        const channel = channels[currentKey];
        if (!channel) return;
        if (!name) { $('nexChannelEditName').focus(); alert('نام کانال را وارد کنید.'); return; }
        if (type === 'public' && !/^[a-z][a-z0-9_]{4,31}$/.test(username)) {
            $('nexChannelEditStatus').textContent = 'شناسه باید ۵ تا ۳۲ نویسه و با حرف انگلیسی شروع شود.';
            $('nexChannelEditStatus').className = 'is-error'; return;
        }
        const duplicate = Object.entries(channels).some(([key, item]) => key !== currentKey && type === 'public' && String(item.username || '').toLowerCase() === username);
        if (duplicate) { $('nexChannelEditStatus').textContent = 'این شناسه قبلاً در همین دستگاه استفاده شده است.'; $('nexChannelEditStatus').className = 'is-error'; return; }
        const oldName = currentKey;
        const oldPhoto = channel.photo || '';
        const nameChanged = oldName !== name;
        const photoChanged = oldPhoto !== photo;
        const discussionGroup = $('nexChannelDiscussionGroup')?.value || '';
        const updated = {...channel, name, description: $('nexChannelEditDescription').value.trim(), photo, type, username: type === 'public' ? username : '', discussionGroup, reactions: collectReactionSettings()};
        if (oldName !== name && window.DB?.renameChatMessages) {
            try { await window.DB.renameChatMessages(oldName, name); }
            catch (_) { alert('تاریخچه پیام‌ها منتقل نشد؛ نام کانال تغییر نکرد.'); return; }
        }
        delete channels[oldName];
        channels[name] = updated;
        try { localStorage.setItem('nexChannels', JSON.stringify(channels)); }
        catch (_) { alert('ذخیره تغییرات انجام نشد؛ فضای ذخیره‌سازی کافی نیست.'); return; }
        currentKey = name;
        window.refreshNexChatProfileAfterEdit?.(name);
        const title = $('chatRoomTitle');
        if (title) title.textContent = name;
        const subtitle = $('chatRoomSubtitle');
        if (subtitle) subtitle.textContent = 'کانال';
        const avatar = $('chatHeaderAvatar');
        if (avatar) {
            avatar.style.backgroundImage = photo ? 'url("' + photo + '")' : '';
            avatar.style.backgroundSize = 'cover'; avatar.style.backgroundPosition = 'center';
            if (!photo) avatar.innerHTML = '<i class="fas fa-bullhorn"></i>';
        }
        document.querySelectorAll('#mainChatList .chat-item').forEach(item => {
            const heading = item.querySelector('.chat-info h4');
            if (heading && heading.textContent.trim() === oldName) {
                heading.textContent = name;
                item.onclick = () => window.openChat(name, 'channel');
                const preview = item.querySelector('.chat-info p');
                if (preview) preview.textContent = type === 'public' ? 'کانال عمومی' : 'کانال خصوصی';
                const listAvatar = item.querySelector('.chat-avatar');
                if (listAvatar) {
                    listAvatar.style.backgroundImage = photo ? 'url("' + photo + '")' : '';
                    listAvatar.style.backgroundSize = 'cover'; listAvatar.style.backgroundPosition = 'center';
                    if (!photo) listAvatar.innerHTML = '<i class="fas fa-bullhorn"></i>';
                }
            }
        });
        const announcements = [];
        if (nameChanged) announcements.push('نام کانال به «' + name + '» تغییر کرد.');
        if (photoChanged) announcements.push(photo ? 'تصویر کانال تغییر کرد.' : 'تصویر کانال حذف شد.');
        for (const announcement of announcements) {
            try {
                await saveChatMessage(name, announcement, 'system', 'sent');
                if (window.getNexCurrentChatType?.() === 'channel' &&
                    $('chatRoomTitle')?.textContent.trim() === name &&
                    typeof window.renderNexSystemMessage === 'function') {
                    window.renderNexSystemMessage(announcement, $('chatBox'), Date.now());
                    $('chatBox')?.scrollTo({top:$('chatBox').scrollHeight,behavior:'smooth'});
                }
                updateChannelPreview(name, announcement);
            } catch (error) {
                console.error('ثبت اعلان تغییرات کانال انجام نشد:', error);
            }
        }
        close();
    }
    function updateChannelPreview(name, announcement) {
        const item = [...document.querySelectorAll('#mainChatList .chat-item')].find(row =>
            row.querySelector('.chat-info h4')?.textContent.trim() === name);
        const preview = item?.querySelector('.chat-info p');
        if (preview) preview.textContent = announcement;
    }
    function choosePhoto(file) {
        if (!file) return;
        if (!file.type.startsWith('image/') || file.size > 1200 * 1024) { alert('یک عکس معتبر با حجم حداکثر ۱.۲ مگابایت انتخاب کنید.'); return; }
        const reader = new FileReader();
        reader.onload = () => {
            photo = String(reader.result || '');
            const preview = $('nexChannelEditPhotoPreview');
            preview.innerHTML = '';
            const img = document.createElement('img'); img.src = photo; img.alt = 'پیش‌نمایش عکس کانال'; preview.appendChild(img);
        };
        reader.onerror = () => alert('خواندن عکس انجام نشد.');
        reader.readAsDataURL(file);
    }
    document.addEventListener('DOMContentLoaded', () => {
        const menu = $('headerDropdown');
        if (menu && !$('nexEditChannelMenuItem')) {
            const item = document.createElement('div');
            item.className = 'dropdown-item'; item.id = 'nexEditChannelMenuItem';
            item.innerHTML = '<i class="fas fa-pen"></i> ویرایش کانال';
            item.hidden = true;
            item.addEventListener('click', () => { menu.classList.remove('show'); open(); });
            menu.prepend(item);
        }
        const originalOpenChat = window.openChat;
        if (typeof originalOpenChat === 'function') {
            window.openChat = async function(name, chatType) {
                const result = await originalOpenChat.apply(this, arguments);
                const channels = readChannels();
                const item = $('nexEditChannelMenuItem');
                if (item) {
                    currentKey = name;
                    item.hidden = chatType !== 'channel' || !channels[name];
                }
                return result;
            };
        }
        $('nexChannelReactionsEnabled')?.addEventListener('change', () => renderReactionSettings({reactions: collectReactionSettings()}));
        document.querySelectorAll('input[name="nexChannelReactionMode"]').forEach(input => input.addEventListener('change', () => renderReactionSettings({reactions: collectReactionSettings()})));
        $('nexChannelEditClose')?.addEventListener('click', close);
        $('nexChannelEditSave')?.addEventListener('click', save);
        $('nexChannelEditPublic')?.addEventListener('click', () => chooseType('public'));
        $('nexChannelEditPrivate')?.addEventListener('click', () => chooseType('private'));
        $('nexChannelEditPhotoInput')?.addEventListener('change', e => choosePhoto(e.target.files?.[0]));
        $('nexChannelEdit')?.addEventListener('click', e => { if (e.target === $('nexChannelEdit')) close(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('nexChannelEdit')?.classList.contains('is-open')) close(); });
    });
})();