/* NEX — Telegram-inspired channel creation flow.
   This module intentionally does not modify the chat composer or message input. */
(() => {
    let step = 1;
    let channelPhoto = '';
    let channelType = 'public';

    const $ = id => document.getElementById(id);

    function showStep(nextStep) {
        step = nextStep;
        document.querySelectorAll('.nex-channel-step').forEach(panel => {
            panel.hidden = Number(panel.dataset.step) !== step;
        });
        $('nexChannelStepLabel').textContent = step + ' از ۳';
        $('nexChannelProgress').style.width = (step / 3 * 100) + '%';
        $('nexChannelBack').style.visibility = step === 1 ? 'hidden' : 'visible';
        $('nexChannelNext').textContent = step === 3 ? 'ساخت کانال' : 'ادامه';
        $('nexChannelNext').innerHTML = step === 3
            ? '<i class="fas fa-check"></i><span>ساخت کانال</span>'
            : '<span>ادامه</span><i class="fas fa-arrow-left"></i>';
        $('nexChannelTitle').textContent = step === 1 ? 'اطلاعات کانال' : step === 2 ? 'نوع کانال' : 'افزودن اعضا';
    }

    function open() {
        const overlay = $('nexChannelCreate');
        if (!overlay) return;
        $('nexChannelName').value = '';
        $('nexChannelDescription').value = '';
        $('nexChannelUsername').value = '';
        $('nexChannelUsernameStatus').textContent = '';
        $('nexChannelUsernameStatus').className = 'nex-channel-field-status';
        channelPhoto = '';
        channelType = 'public';
        $('nexChannelPhotoPreview').innerHTML = '<i class="fas fa-camera"></i><span>افزودن عکس</span>';
        $('nexChannelPhotoInput').value = '';
        selectType('public');
        showStep(1);
        overlay.classList.add('is-open');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.classList.add('nex-channel-creation-open');
        setTimeout(() => $('nexChannelName').focus(), 120);
    }

    function close() {
        const overlay = $('nexChannelCreate');
        if (!overlay) return;
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('nex-channel-creation-open');
    }

    function selectType(type) {
        channelType = type === 'private' ? 'private' : 'public';
        $('nexChannelPublicOption').classList.toggle('selected', channelType === 'public');
        $('nexChannelPrivateOption').classList.toggle('selected', channelType === 'private');
        $('nexChannelPublicOption').setAttribute('aria-pressed', String(channelType === 'public'));
        $('nexChannelPrivateOption').setAttribute('aria-pressed', String(channelType === 'private'));
        $('nexChannelPublicLink').hidden = channelType !== 'public';
        $('nexChannelPrivateInfo').hidden = channelType !== 'private';
    }

    function validateUsername() {
        const input = $('nexChannelUsername');
        const status = $('nexChannelUsernameStatus');
        const username = input.value.trim().replace(/^@/, '').toLowerCase();
        if (!/^[a-z][a-z0-9_]{4,31}$/.test(username)) {
            status.textContent = 'شناسه باید ۵ تا ۳۲ نویسه، با حرف انگلیسی شروع شود و فقط شامل حروف، عدد و زیرخط باشد.';
            status.className = 'nex-channel-field-status is-error';
            return false;
        }
        const channels = JSON.parse(localStorage.getItem('nexChannels') || '{}');
        const used = Object.values(channels).some(item => String(item.username || '').toLowerCase() === username);
        if (used) {
            status.textContent = 'این شناسه قبلاً در همین دستگاه استفاده شده است.';
            status.className = 'nex-channel-field-status is-error';
            return false;
        }
        status.textContent = 'این شناسه در فهرست محلی NEX آزاد است.';
        status.className = 'nex-channel-field-status is-success';
        return true;
    }

    function next() {
        if (step === 1) {
            if (!$('nexChannelName').value.trim()) {
                $('nexChannelName').focus();
                $('nexChannelName').setCustomValidity('نام کانال را وارد کنید.');
                $('nexChannelName').reportValidity();
                $('nexChannelName').setCustomValidity('');
                return;
            }
            showStep(2);
            return;
        }
        if (step === 2) {
            if (channelType === 'public' && !validateUsername()) {
                $('nexChannelUsername').focus();
                return;
            }
            renderMemberStep();
            showStep(3);
            return;
        }
        create();
    }

    function renderMemberStep() {
        const list = $('nexChannelMembers');
        list.innerHTML = '';
        const contacts = [...document.querySelectorAll('#contactsList .contact-item, #contactsList [data-contact-name]')];
        if (!contacts.length) {
            const empty = document.createElement('div');
            empty.className = 'nex-channel-empty-contacts';
            empty.innerHTML = '<i class="fas fa-user-plus"></i><strong>مخاطبی برای افزودن وجود ندارد</strong><span>می‌توانید فعلاً این مرحله را رد کنید و بعداً اعضا را اضافه کنید.</span>';
            list.appendChild(empty);
            return;
        }
        contacts.forEach((contact, index) => {
            const name = contact.dataset.contactName || contact.querySelector('strong, h4, .contact-name')?.textContent.trim();
            if (!name) return;
            const row = document.createElement('label');
            row.className = 'nex-channel-member-row';
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = name;
            checkbox.className = 'nex-channel-member-check';
            const title = document.createElement('span');
            title.textContent = name;
            row.append(checkbox, title);
            list.appendChild(row);
        });
    }

    function create() {
        const name = $('nexChannelName').value.trim();
        const description = $('nexChannelDescription').value.trim();
        const username = channelType === 'public' ? $('nexChannelUsername').value.trim().replace(/^@/, '').toLowerCase() : '';
        const members = [...document.querySelectorAll('.nex-channel-member-check:checked')].map(input => input.value);
        const channels = JSON.parse(localStorage.getItem('nexChannels') || '{}');
        if (channels[name]) {
            alert('کانالی با این نام قبلاً روی این دستگاه ساخته شده است.');
            showStep(1);
            return;
        }
        channels[name] = {
            name,
            description,
            photo: channelPhoto,
            type: channelType,
            username,
            members,
            createdAt: Date.now()
        };
        try {
            localStorage.setItem('nexChannels', JSON.stringify(channels));
        } catch (error) {
            alert('فضای ذخیره‌سازی دستگاه کافی نیست. لطفاً عکس کوچک‌تری انتخاب کنید.');
            return;
        }

        if (typeof window.addChatToList === 'function') {
            const item = window.addChatToList(name, 'channel');
            if (item) {
                const preview = item.querySelector('.chat-info p');
                if (preview) preview.textContent = channelType === 'public' ? 'کانال عمومی' : 'کانال خصوصی';
                if (channelPhoto) {
                    const avatar = item.querySelector('.chat-avatar');
                    if (avatar) {
                        avatar.innerHTML = '';
                        avatar.style.backgroundImage = 'url("' + channelPhoto + '")';
                        avatar.style.backgroundSize = 'cover';
                        avatar.style.backgroundPosition = 'center';
                    }
                }
            }
        }
        close();
        if (typeof window.switchTab === 'function') window.switchTab('chats');
        if (typeof window.openChat === 'function') {
            window.openChat(name, 'channel');
        }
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
            channelPhoto = String(reader.result || '');
            const preview = $('nexChannelPhotoPreview');
            preview.innerHTML = '';
            const image = document.createElement('img');
            image.src = channelPhoto;
            image.alt = 'پیش‌نمایش عکس کانال';
            preview.appendChild(image);
        };
        reader.onerror = () => alert('خواندن عکس انجام نشد.');
        reader.readAsDataURL(file);
    }

    function back() {
        if (step > 1) showStep(step - 1);
        else close();
    }

    document.addEventListener('DOMContentLoaded', () => {
        const originalOpenChat = window.openChat;
        if (typeof originalOpenChat === 'function') {
            window.openChat = async function(name, type) {
                const result = await originalOpenChat.apply(this, arguments);
                if (type === 'channel') {
                    const channels = JSON.parse(localStorage.getItem('nexChannels') || '{}');
                    const channel = channels[name] || {};
                    const avatar = $('chatHeaderAvatar');
                    const subtitle = $('chatRoomSubtitle');
                    if (avatar) {
                        avatar.style.backgroundImage = channel.photo ? 'url("' + channel.photo + '")' : '';
                        avatar.style.backgroundSize = 'cover';
                        avatar.style.backgroundPosition = 'center';
                        if (!channel.photo) avatar.innerHTML = '<i class="fas fa-bullhorn"></i>';
                    }
                    if (subtitle) subtitle.textContent = 'کانال';
                }
                return result;
            };
        }

        const originalCreateNewChat = window.createNewChat;
        if (typeof originalCreateNewChat === 'function') {
            window.createNewChat = function(type) {
                if (type === 'channel') return open();
                return originalCreateNewChat.apply(this, arguments);
            };
        }
        $('nexChannelClose')?.addEventListener('click', close);
        $('nexChannelBack')?.addEventListener('click', back);
        $('nexChannelNext')?.addEventListener('click', next);
        $('nexChannelPublicOption')?.addEventListener('click', () => selectType('public'));
        $('nexChannelPrivateOption')?.addEventListener('click', () => selectType('private'));
        $('nexChannelUsername')?.addEventListener('input', () => {
            $('nexChannelUsernameStatus').textContent = '';
            $('nexChannelUsernameStatus').className = 'nex-channel-field-status';
        });
        $('nexChannelPhotoInput')?.addEventListener('change', event => choosePhoto(event.target.files?.[0]));
        $('nexChannelCreate')?.addEventListener('click', event => {
            if (event.target === $('nexChannelCreate')) close();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && $('nexChannelCreate')?.classList.contains('is-open')) close();
        });
    });

    window.openNexChannelCreator = open;
})();