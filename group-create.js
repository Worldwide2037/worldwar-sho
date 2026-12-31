/* NEX group creation flow — adapted to the existing local chat database. */
(() => {
    let groupType = 'public';
    let selectedMembers = new Set();

    const get = id => document.getElementById(id);

    function ensureModal() {
        if (get('nexGroupCreate')) return get('nexGroupCreate');

        const overlay = document.createElement('section');
        overlay.id = 'nexGroupCreate';
        overlay.className = 'nex-group-create-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.innerHTML = `
            <div class="nex-group-create-card" role="dialog" aria-modal="true" aria-labelledby="nexGroupCreateTitle">
                <header class="nex-group-create-header">
                    <button type="button" id="nexGroupCreateClose" aria-label="بستن"><i class="fas fa-times"></i></button>
                    <div><h2 id="nexGroupCreateTitle">گروه جدید</h2><span>ساخت گفتگوی گروهی در NEX</span></div>
                </header>
                <main class="nex-group-create-body">
                    <label class="nex-group-create-field"><span>نام گروه</span><input id="nexGroupCreateName" type="text" maxlength="64" placeholder="نام گروه را وارد کنید" autocomplete="off"></label>
                    <label class="nex-group-create-field"><span>توضیحات (اختیاری)</span><textarea id="nexGroupCreateDescription" rows="3" maxlength="255" placeholder="درباره این گروه بنویسید..."></textarea></label>
                    <div class="nex-group-create-label">نوع گروه</div>
                    <button type="button" class="nex-group-create-type selected" id="nexGroupCreatePublic" aria-pressed="true"><i class="fas fa-globe"></i><span><strong>گروه عمومی</strong><small>با شناسه قابل شناسایی است.</small></span><i class="fas fa-check-circle"></i></button>
                    <button type="button" class="nex-group-create-type" id="nexGroupCreatePrivate" aria-pressed="false"><i class="fas fa-lock"></i><span><strong>گروه خصوصی</strong><small>فقط با دعوت اعضا قابل دسترسی است.</small></span><i class="fas fa-circle"></i></button>
                    <label class="nex-group-create-field" id="nexGroupCreateLinkWrap"><span>شناسه عمومی (اختیاری)</span><div class="nex-group-create-username"><b>@</b><input id="nexGroupCreateLink" type="text" maxlength="32" dir="ltr" placeholder="groupname" autocomplete="off"></div></label>
                    <div class="nex-group-create-members-heading"><strong>افزودن اعضا</strong><span>اختیاری</span></div>
                    <div class="nex-group-create-members" id="nexGroupCreateMembers"></div>
                </main>
                <p class="nex-group-create-note">گروه و اعضا در این نسخه آزمایشی فقط روی همین دستگاه ذخیره می‌شوند.</p>
                <footer class="nex-group-create-footer"><button type="button" id="nexGroupCreateSubmit"><i class="fas fa-check"></i> ساخت گروه</button></footer>
            </div>`;
        document.body.appendChild(overlay);

        get('nexGroupCreateClose').addEventListener('click', close);
        get('nexGroupCreateSubmit').addEventListener('click', submit);
        get('nexGroupCreatePublic').addEventListener('click', () => setType('public'));
        get('nexGroupCreatePrivate').addEventListener('click', () => setType('private'));
        overlay.addEventListener('click', event => {
            if (event.target === overlay) close();
        });
        return overlay;
    }

    function renderContacts() {
        const list = get('nexGroupCreateMembers');
        if (!list) return;
        list.innerHTML = '';
        const contacts = [...document.querySelectorAll('#contactsList .contact-item, #contactsList [data-contact-name]')];
        const unique = new Map();
        contacts.forEach(item => {
            const name = item.dataset.contactName || item.querySelector('strong, h4, .contact-name')?.textContent.trim();
            if (name && name !== 'هنوز مخاطبی اضافه نشده است.') unique.set(name, name);
        });

        if (!unique.size) {
            const empty = document.createElement('div');
            empty.className = 'nex-group-create-empty';
            empty.textContent = 'فعلاً مخاطبی برای افزودن وجود ندارد؛ می‌توانید گروه را بدون عضو بسازید.';
            list.appendChild(empty);
            return;
        }

        unique.forEach(name => {
            const label = document.createElement('label');
            label.className = 'nex-group-create-member';
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.value = name;
            input.checked = selectedMembers.has(name);
            input.addEventListener('change', () => {
                if (input.checked) selectedMembers.add(name);
                else selectedMembers.delete(name);
            });
            const avatar = document.createElement('span');
            avatar.className = 'nex-group-create-member-avatar';
            avatar.textContent = name.charAt(0);
            const title = document.createElement('span');
            title.textContent = name;
            label.append(input, avatar, title);
            list.appendChild(label);
        });
    }

    function setType(type) {
        groupType = type === 'private' ? 'private' : 'public';
        get('nexGroupCreatePublic')?.classList.toggle('selected', groupType === 'public');
        get('nexGroupCreatePrivate')?.classList.toggle('selected', groupType === 'private');
        get('nexGroupCreatePublic')?.setAttribute('aria-pressed', String(groupType === 'public'));
        get('nexGroupCreatePrivate')?.setAttribute('aria-pressed', String(groupType === 'private'));
        const wrap = get('nexGroupCreateLinkWrap');
        if (wrap) wrap.hidden = groupType !== 'public';
    }

    function open() {
        ensureModal();
        groupType = 'public';
        selectedMembers = new Set();
        get('nexGroupCreateName').value = '';
        get('nexGroupCreateDescription').value = '';
        get('nexGroupCreateLink').value = '';
        setType('public');
        renderContacts();
        const overlay = get('nexGroupCreate');
        overlay.classList.add('is-open');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.classList.add('nex-group-creation-open');
        setTimeout(() => get('nexGroupCreateName')?.focus(), 100);
    }

    function close() {
        const overlay = get('nexGroupCreate');
        if (!overlay) return;
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('nex-group-creation-open');
    }

    function submit() {
        const name = get('nexGroupCreateName')?.value.trim() || '';
        const description = get('nexGroupCreateDescription')?.value.trim() || '';
        const rawLink = get('nexGroupCreateLink')?.value.trim().replace(/^@/, '').toLowerCase() || '';
        if (!name) {
            alert('لطفاً نام گروه را وارد کنید.');
            get('nexGroupCreateName')?.focus();
            return;
        }
        if (groupType === 'public' && rawLink && !/^[a-z][a-z0-9_]{4,31}$/.test(rawLink)) {
            alert('شناسه باید با حرف انگلیسی شروع شود و ۵ تا ۳۲ نویسه داشته باشد.');
            get('nexGroupCreateLink')?.focus();
            return;
        }

        let groups;
        try {
            groups = JSON.parse(localStorage.getItem('nexGroups') || '{}');
        } catch (error) {
            alert('اطلاعات گروه‌ها قابل خواندن نیست.');
            return;
        }
        if (groups[name]) {
            alert('گروهی با این نام قبلاً روی این دستگاه ساخته شده است.');
            return;
        }
        if (groupType === 'public' && rawLink) {
            const duplicate = Object.values(groups).some(group => String(group.link || '').toLowerCase() === rawLink);
            if (duplicate) {
                alert('این شناسه قبلاً برای گروه دیگری استفاده شده است.');
                return;
            }
        }

        const group = {
            name,
            type: groupType,
            link: groupType === 'public' ? (rawLink || name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')) : '',
            members: [...selectedMembers],
            description: description || 'گروه جدیدی ایجاد شد.',
            photo: '',
            createdAt: Date.now()
        };
        groups[name] = group;
        try {
            localStorage.setItem('nexGroups', JSON.stringify(groups));
        } catch (error) {
            alert('ذخیره گروه انجام نشد؛ فضای ذخیره‌سازی دستگاه کافی نیست.');
            return;
        }

        let item = null;
        if (typeof window.addChatToList === 'function') {
            item = window.addChatToList(name, 'group', group.members.length + 1);
        }
        if (item) {
            item.dataset.chatType = 'group';
            const preview = item.querySelector('.chat-info p');
            if (preview) preview.textContent = description || 'گروه جدید';
        }

        close();
        if (typeof window.switchTab === 'function') window.switchTab('chats');
        if (typeof window.openChat === 'function') window.openChat(name, 'group');
    }

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && get('nexGroupCreate')?.classList.contains('is-open')) close();
    });

    const originalCreateNewChat = window.createNewChat;
    window.createNewChat = function(type) {
        if (type === 'group') return open();
        return typeof originalCreateNewChat === 'function'
            ? originalCreateNewChat.apply(this, arguments)
            : undefined;
    };

    window.openNexGroupCreator = open;
    window.closeCreateGroupModal = close;
    window.submitCreateGroup = submit;
    window.selectGroupType = setType;
})();