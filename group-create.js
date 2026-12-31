/* NEX — three-step group creation flow. */
(() => {
    let step = 1;
    let groupType = 'public';
    let groupPhoto = '';
    let selectedMembers = new Set();

    const $ = id => document.getElementById(id);

    function showStep(nextStep) {
        step = nextStep;
        document.querySelectorAll('.nex-group-step').forEach(panel => {
            panel.hidden = Number(panel.dataset.step) !== step;
        });
        $('nexGroupStepLabel').textContent = step + ' از ۳';
        $('nexGroupProgress').style.width = (step / 3 * 100) + '%';
        $('nexGroupBack').style.visibility = step === 1 ? 'hidden' : 'visible';
        $('nexGroupNext').innerHTML = step === 3
            ? '<i class="fas fa-check"></i><span>ساخت گروه</span>'
            : '<span>ادامه</span><i class="fas fa-arrow-left"></i>';
        $('nexGroupTitle').textContent = step === 1 ? 'اطلاعات گروه' : step === 2 ? 'نوع گروه' : 'افزودن اعضا';
    }

    function ensureModal() {
        if ($('nexGroupCreate')) return $('nexGroupCreate');
        const overlay = document.createElement('section');
        overlay.id = 'nexGroupCreate';
        overlay.className = 'nex-channel-overlay nex-group-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.innerHTML = `
            <div class="nex-channel-card" role="dialog" aria-modal="true" aria-labelledby="nexGroupTitle">
                <header class="nex-channel-header">
                    <button type="button" id="nexGroupBack" aria-label="بازگشت"><i class="fas fa-arrow-right"></i></button>
                    <div class="nex-channel-header-copy"><h2 id="nexGroupTitle">اطلاعات گروه</h2><span>ساخت گروه جدید در NEX</span></div>
                    <span class="nex-channel-step-count" id="nexGroupStepLabel">۱ از ۳</span>
                    <button type="button" id="nexGroupClose" aria-label="بستن"><i class="fas fa-times"></i></button>
                </header>
                <div class="nex-channel-progress"><span id="nexGroupProgress"></span></div>
                <main class="nex-channel-body">
                    <section class="nex-group-step" data-step="1">
                        <div class="nex-channel-photo-wrap">
                            <label class="nex-channel-photo-button" id="nexGroupPhotoPreview" for="nexGroupPhotoInput"><i class="fas fa-camera"></i><span>افزودن عکس</span></label>
                            <input id="nexGroupPhotoInput" type="file" accept="image/*" hidden>
                        </div>
                        <label class="nex-channel-field"><span>نام گروه</span><input id="nexGroupName" type="text" maxlength="128" placeholder="نام گروه را وارد کنید" autocomplete="off"><small class="nex-channel-hint">نامی انتخاب کنید که اعضا گروه را با آن بشناسند.</small></label>
                        <label class="nex-channel-field"><span>توضیحات</span><textarea id="nexGroupDescription" maxlength="255" placeholder="توضیح کوتاهی درباره گروه بنویسید..."></textarea><small class="nex-channel-hint">این بخش اختیاری است و می‌توانید بعداً آن را تغییر دهید.</small></label>
                    </section>
                    <section class="nex-group-step" data-step="2" hidden>
                        <h3 class="nex-channel-type-title">چه کسانی می‌توانند به گروه شما بپیوندند؟</h3>
                        <p class="nex-channel-type-description">نوع گروه را انتخاب کنید. این انتخاب مشخص می‌کند دیگران چگونه می‌توانند گروه را پیدا کنند یا به آن بپیوندند.</p>
                        <button type="button" class="nex-channel-type-option selected" id="nexGroupPublic" aria-pressed="true"><span class="nex-channel-type-icon"><i class="fas fa-globe"></i></span><span class="nex-channel-type-copy"><strong>گروه عمومی</strong><small>با شناسه عمومی قابل شناسایی است؛ در این نسخه شناسه فقط روی همین دستگاه ذخیره می‌شود.</small></span><span class="nex-channel-radio"></span></button>
                        <button type="button" class="nex-channel-type-option" id="nexGroupPrivate" aria-pressed="false"><span class="nex-channel-type-icon"><i class="fas fa-lock"></i></span><span class="nex-channel-type-copy"><strong>گروه خصوصی</strong><small>دسترسی به گروه از طریق دعوت انجام می‌شود.</small></span><span class="nex-channel-radio"></span></button>
                        <div class="nex-group-public-link" id="nexGroupPublicLink">
                            <label class="nex-channel-field"><span>شناسه گروه</span><div class="nex-channel-username-wrap"><span class="nex-channel-username-prefix">@</span><input id="nexGroupUsername" type="text" maxlength="32" placeholder="groupname" dir="ltr" autocomplete="off"></div><small class="nex-channel-hint">اختیاری؛ حداقل ۵ و حداکثر ۳۲ نویسه، فقط حروف انگلیسی، عدد و زیرخط.</small><small class="nex-channel-field-status" id="nexGroupUsernameStatus"></small></label>
                        </div>
                        <div class="nex-channel-private-info" id="nexGroupPrivateInfo" hidden><strong>گروه خصوصی</strong>در نسخه فعلی لینک دعوت واقعی هنوز فعال نیست؛ اطلاعات گروه به‌صورت محلی ذخیره می‌شود.</div>
                    </section>
                    <section class="nex-group-step" data-step="3" hidden>
                        <h3 class="nex-channel-type-title">افزودن اعضا</h3>
                        <p class="nex-channel-type-description">می‌توانید مخاطبان را به گروه اضافه کنید یا این مرحله را رد کنید.</p>
                        <div class="nex-channel-members" id="nexGroupMembers"></div>
                    </section>
                </main>
                <p class="nex-channel-local-note">ساخت گروه در این نسخه آزمایشی فقط روی همین دستگاه ذخیره می‌شود؛ دعوت و همگام‌سازی آنلاین هنوز فعال نیست.</p>
                <footer class="nex-channel-footer"><button type="button" id="nexGroupNext" class="nex-channel-primary"><span>ادامه</span><i class="fas fa-arrow-left"></i></button></footer>
            </div>`;
        document.body.appendChild(overlay);
        $('nexGroupClose').addEventListener('click', close);
        $('nexGroupBack').addEventListener('click', back);
        $('nexGroupNext').addEventListener('click', next);
        $('nexGroupPublic').addEventListener('click', () => setType('public'));
        $('nexGroupPrivate').addEventListener('click', () => setType('private'));
        $('nexGroupPhotoInput').addEventListener('change', event => choosePhoto(event.target.files?.[0]));
        $('nexGroupUsername').addEventListener('input', () => {
            $('nexGroupUsernameStatus').textContent = '';
            $('nexGroupUsernameStatus').className = 'nex-channel-field-status';
        });
        overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
        return overlay;
    }

    function setType(type) {
        groupType = type === 'private' ? 'private' : 'public';
        $('nexGroupPublic').classList.toggle('selected', groupType === 'public');
        $('nexGroupPrivate').classList.toggle('selected', groupType === 'private');
        $('nexGroupPublic').setAttribute('aria-pressed', String(groupType === 'public'));
        $('nexGroupPrivate').setAttribute('aria-pressed', String(groupType === 'private'));
        $('nexGroupPublicLink').hidden = groupType !== 'public';
        $('nexGroupPrivateInfo').hidden = groupType !== 'private';
    }

    function renderMembers() {
        const list = $('nexGroupMembers');
        list.innerHTML = '';
        const contacts = [...document.querySelectorAll('#contactsList .contact-item, #contactsList [data-contact-name]')];
        const unique = new Map();
        contacts.forEach(item => {
            const name = item.dataset.contactName || item.querySelector('strong, h4, .contact-name')?.textContent.trim();
            if (name && name !== 'هنوز مخاطبی اضافه نشده است.') unique.set(name, name);
        });
        if (!unique.size) {
            const empty = document.createElement('div');
            empty.className = 'nex-channel-empty-contacts';
            empty.innerHTML = '<i class="fas fa-user-plus"></i><strong>مخاطبی برای افزودن وجود ندارد</strong><span>می‌توانید فعلاً این مرحله را رد کنید و بعداً اعضا را اضافه کنید.</span>';
            list.appendChild(empty);
            return;
        }
        unique.forEach(name => {
            const row = document.createElement('label');
            row.className = 'nex-channel-member-row';
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.value = name;
            check.className = 'nex-group-member-check';
            check.checked = selectedMembers.has(name);
            check.addEventListener('change', () => {
                if (check.checked) selectedMembers.add(name);
                else selectedMembers.delete(name);
            });
            const title = document.createElement('span');
            title.textContent = name;
            row.append(check, title);
            list.appendChild(row);
        });
    }

    function validateUsername() {
        const input = $('nexGroupUsername');
        const status = $('nexGroupUsernameStatus');
        const username = input.value.trim().replace(/^@/, '').toLowerCase();
        if (username && !/^[a-z][a-z0-9_]{4,31}$/.test(username)) {
            status.textContent = 'شناسه باید ۵ تا ۳۲ نویسه و با حرف انگلیسی شروع شود.';
            status.className = 'nex-channel-field-status is-error';
            return false;
        }
        let groups = {};
        try { groups = JSON.parse(localStorage.getItem('nexGroups') || '{}'); }
        catch (error) {
            status.textContent = 'اطلاعات گروه‌ها قابل خواندن نیست.';
            status.className = 'nex-channel-field-status is-error';
            return false;
        }
        if (username && Object.values(groups).some(item => String(item.link || '').replace(/^@/, '').toLowerCase() === username)) {
            status.textContent = 'این شناسه قبلاً برای گروه دیگری استفاده شده است.';
            status.className = 'nex-channel-field-status is-error';
            return false;
        }
        status.textContent = username ? 'این شناسه در فهرست محلی NEX آزاد است.' : '';
        status.className = username ? 'nex-channel-field-status is-success' : 'nex-channel-field-status';
        return true;
    }

    async function choosePhoto(file) {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            alert('لطفاً یک فایل تصویری انتخاب کنید.');
            return;
        }
        if (file.size > 1200 * 1024) {
            alert('حجم عکس باید کمتر از ۱.۲ مگابایت باشد.');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            groupPhoto = String(reader.result || '');
            const preview = $('nexGroupPhotoPreview');
            preview.innerHTML = '';
            const image = document.createElement('img');
            image.src = groupPhoto;
            image.alt = 'پیش‌نمایش عکس گروه';
            preview.appendChild(image);
        };
        reader.onerror = () => alert('خواندن عکس انجام نشد.');
        reader.readAsDataURL(file);
    }

    function open() {
        ensureModal();
        step = 1;
        groupType = 'public';
        groupPhoto = '';
        selectedMembers = new Set();
        $('nexGroupName').value = '';
        $('nexGroupDescription').value = '';
        $('nexGroupUsername').value = '';
        $('nexGroupUsernameStatus').textContent = '';
        $('nexGroupUsernameStatus').className = 'nex-channel-field-status';
        $('nexGroupPhotoPreview').innerHTML = '<i class="fas fa-camera"></i><span>افزودن عکس</span>';
        $('nexGroupPhotoInput').value = '';
        setType('public');
        renderMembers();
        showStep(1);
        const overlay = $('nexGroupCreate');
        overlay.classList.add('is-open');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.classList.add('nex-group-creation-open');
        setTimeout(() => $('nexGroupName').focus(), 120);
    }

    function close() {
        const overlay = $('nexGroupCreate');
        if (!overlay) return;
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('nex-group-creation-open');
    }

    function back() {
        if (step > 1) showStep(step - 1);
        else close();
    }

    function next() {
        if (step === 1) {
            const name = $('nexGroupName').value.trim();
            if (!name) {
                $('nexGroupName').focus();
                $('nexGroupName').setCustomValidity('نام گروه را وارد کنید.');
                $('nexGroupName').reportValidity();
                $('nexGroupName').setCustomValidity('');
                return;
            }
            showStep(2);
            return;
        }
        if (step === 2) {
            if (groupType === 'public' && !validateUsername()) {
                $('nexGroupUsername').focus();
                return;
            }
            renderMembers();
            showStep(3);
            return;
        }
        create();
    }

    function create() {
        const name = $('nexGroupName').value.trim();
        const description = $('nexGroupDescription').value.trim();
        const username = groupType === 'public' ? $('nexGroupUsername').value.trim().replace(/^@/, '').toLowerCase() : '';
        let groups;
        try { groups = JSON.parse(localStorage.getItem('nexGroups') || '{}'); }
        catch (error) { alert('اطلاعات گروه‌ها قابل خواندن نیست.'); return; }
        if (groups[name]) {
            alert('گروهی با این نام قبلاً روی این دستگاه ساخته شده است.');
            showStep(1);
            return;
        }
        if (groupType === 'public' && username && !validateUsername()) {
            showStep(2);
            return;
        }
        const group = {
            name,
            type: groupType,
            link: username,
            username,
            members: [...selectedMembers],
            description: description || 'گروه جدیدی ایجاد شد.',
            photo: groupPhoto,
            createdAt: Date.now()
        };
        groups[name] = group;
        try { localStorage.setItem('nexGroups', JSON.stringify(groups)); }
        catch (error) {
            alert('ذخیره گروه انجام نشد؛ فضای ذخیره‌سازی دستگاه کافی نیست.');
            return;
        }
        let item = null;
        if (typeof window.addChatToList === 'function') item = window.addChatToList(name, 'group', group.members.length + 1);
        if (item) {
            item.dataset.chatType = 'group';
            const preview = item.querySelector('.chat-info p');
            if (preview) preview.textContent = description || 'گروه جدید';
            const avatar = item.querySelector('.chat-avatar');
            if (avatar && groupPhoto) {
                avatar.innerHTML = '';
                avatar.style.backgroundImage = 'url("' + groupPhoto + '")';
                avatar.style.backgroundSize = 'cover';
                avatar.style.backgroundPosition = 'center';
            }
        }
        close();
        if (typeof window.switchTab === 'function') window.switchTab('chats');
        if (typeof window.openChat === 'function') window.openChat(name, 'group');
    }

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && $('nexGroupCreate')?.classList.contains('is-open')) close();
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
    window.submitCreateGroup = create;
    window.selectGroupType = setType;
})();