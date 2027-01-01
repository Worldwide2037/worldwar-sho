/* NEX Bot Studio — رابط مدیریت و ساخت ربات‌ها */
(() => {
    const STORE = 'nexBots';
    let activeBotId = null;

    const readBots = () => {
        try {
            const value = JSON.parse(localStorage.getItem(STORE) || '[]');
            return Array.isArray(value) ? value : [];
        } catch (_) { return []; }
    };
    const writeBots = bots => localStorage.setItem(STORE, JSON.stringify(bots));
    const makeId = () => 'bot_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const escapeText = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const getRoot = () => document.getElementById('nexBotStudio');
    const setView = name => {
        const root = getRoot();
        if (!root) return;
        root.querySelectorAll('[data-bot-view]').forEach(view => view.hidden = view.dataset.botView !== name);
    };

    function renderList() {
        const list = document.getElementById('nexBotList');
        const count = document.getElementById('nexBotCount');
        if (!list) return;
        const bots = readBots();
        if (count) count.textContent = String(bots.length);
        list.innerHTML = '';
        if (!bots.length) {
            list.innerHTML = '<div class="nex-bot-empty"><span class="nex-bot-empty-icon"><i class="fas fa-robot"></i></span><strong>هنوز رباتی نساخته‌اید</strong><p>اولین ربات NEX خود را بسازید و مشخصات و دستوراتش را مدیریت کنید.</p><button type="button" onclick="openNexBotCreate()"><i class="fas fa-plus"></i> ساخت ربات</button></div>';
            return;
        }
        bots.forEach(bot => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'nex-bot-list-item';
            item.innerHTML = '<span class="nex-bot-list-avatar"><i class="fas fa-robot"></i></span><span class="nex-bot-list-info"><strong></strong><small></small></span><span class="nex-bot-list-state"></span><i class="fas fa-chevron-left nex-bot-chevron"></i>';
            item.querySelector('strong').textContent = bot.name;
            item.querySelector('small').textContent = '@' + bot.username;
            item.querySelector('.nex-bot-list-state').textContent = bot.enabled ? 'فعال' : 'غیرفعال';
            item.querySelector('.nex-bot-list-state').classList.toggle('is-off', !bot.enabled);
            item.addEventListener('click', () => openNexBotDetails(bot.id));
            list.appendChild(item);
        });
    }

    function showStudio(view = 'home') {
        const root = getRoot();
        if (!root) return;
        root.classList.add('open');
        root.setAttribute('aria-hidden', 'false');
        setView(view);
        if (view === 'home') renderList();
    }
    window.openNexBotStudio = showStudio;
    window.closeNexBotStudio = () => {
        const root = getRoot();
        if (!root) return;
        root.classList.remove('open');
        root.setAttribute('aria-hidden', 'true');
    };

    window.openNexBotCreate = () => {
        const form = document.getElementById('nexBotCreateForm');
        form?.reset();
        showStudio('create');
    };

    window.createNexBot = event => {
        event.preventDefault();
        const name = document.getElementById('nexBotName').value.trim();
        const username = document.getElementById('nexBotUsername').value.trim().replace(/^@/, '').toLowerCase();
        const about = document.getElementById('nexBotAbout').value.trim();
        if (name.length < 2) return alert('نام ربات باید حداقل ۲ حرف باشد.');
        if (!/^[a-z][a-z0-9_]{4,31}$/.test(username) || !username.endsWith('bot')) {
            return alert('شناسه باید انگلیسی، با bot تمام شود و حداقل ۵ کاراکتر داشته باشد.');
        }
        const bots = readBots();
        if (bots.some(bot => bot.username.toLowerCase() === username)) return alert('این شناسه قبلاً در ربات‌های این دستگاه ثبت شده است.');
        const description = document.getElementById('nexBotDescription').value.trim();
        const bot = { id: makeId(), name, username, about, description, enabled: true, allowGroups: true, privacyMode: true, inlineMode: false, menuLabel: 'منو', commands: [{command:'start',description:'شروع کار با ربات'},{command:'help',description:'راهنما و فهرست امکانات'},{command:'settings',description:'تنظیمات ربات'}], createdAt: Date.now(), welcome: 'سلام! به ربات من خوش آمدید.' };
        bots.unshift(bot);
        writeBots(bots);
        activeBotId = bot.id;
        openNexBotDetails(bot.id);
    };

    window.openNexBotDetails = id => {
        const bot = readBots().find(item => item.id === id);
        if (!bot) return;
        activeBotId = id;
        const root = getRoot();
        root.querySelector('[data-bot-detail-name]').textContent = bot.name;
        root.querySelector('[data-bot-detail-username]').textContent = '@' + bot.username;
        root.querySelector('[data-bot-detail-about]').textContent = bot.about || 'درباره‌ای ثبت نشده است.';
        root.querySelector('[data-bot-detail-description]').textContent = bot.description || 'توضیحات کامل ثبت نشده است.';
        root.querySelector('[data-bot-detail-status]').textContent = bot.enabled ? 'فعال' : 'غیرفعال';
        root.querySelector('[data-bot-detail-status]').classList.toggle('is-off', !bot.enabled);
        root.querySelector('#nexBotEnabledToggle').checked = !!bot.enabled;
        root.querySelector('#nexBotGroupsToggle').checked = bot.allowGroups !== false;
        root.querySelector('#nexBotPrivacyToggle').checked = bot.privacyMode !== false;
        root.querySelector('#nexBotInlineToggle').checked = !!bot.inlineMode;
        root.querySelector('#nexBotMenuLabel').value = bot.menuLabel || 'منو';
        root.querySelector('#nexBotWelcome').value = bot.welcome || '';
        renderCommands(bot);
        showStudio('detail');
    };

    function renderCommands(bot) {
        const list = document.getElementById('nexBotCommands');
        if (!list) return;
        list.innerHTML = '';
        if (!bot.commands?.length) {
            list.innerHTML = '<p class="nex-bot-no-commands">هنوز دستوری اضافه نشده است.</p>';
            return;
        }
        bot.commands.forEach((command, index) => {
            const row = document.createElement('div');
            row.className = 'nex-bot-command-row';
            const label = document.createElement('span');
            const code = document.createElement('strong');
            code.textContent = '/' + command.command;
            const desc = document.createElement('small');
            desc.textContent = command.description || 'بدون توضیح';
            label.append(code, desc);
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.setAttribute('aria-label', 'حذف دستور');
            remove.innerHTML = '<i class="fas fa-trash"></i>';
            remove.addEventListener('click', () => {
                const bots = readBots();
                const target = bots.find(item => item.id === activeBotId);
                if (!target) return;
                target.commands.splice(index, 1);
                writeBots(bots);
                renderCommands(target);
            });
            row.append(label, remove);
            list.appendChild(row);
        });
    }

    window.addNexBotCommand = () => {
        const commandInput = document.getElementById('nexBotCommandName');
        const descriptionInput = document.getElementById('nexBotCommandDescription');
        const command = commandInput.value.trim().replace(/^\//, '').toLowerCase();
        const description = descriptionInput.value.trim();
        if (!/^[a-z0-9_]{1,32}$/.test(command)) return alert('نام دستور فقط می‌تواند شامل حروف انگلیسی، عدد و زیرخط باشد.');
        const bots = readBots();
        const bot = bots.find(item => item.id === activeBotId);
        if (!bot) return;
        bot.commands = Array.isArray(bot.commands) ? bot.commands : [];
        if (bot.commands.some(item => item.command === command)) return alert('این دستور از قبل وجود دارد.');
        bot.commands.push({ command, description });
        writeBots(bots);
        commandInput.value = '';
        descriptionInput.value = '';
        renderCommands(bot);
    };

    window.saveNexBotSettings = () => {
        const bots = readBots();
        const bot = bots.find(item => item.id === activeBotId);
        if (!bot) return;
        bot.enabled = document.getElementById('nexBotEnabledToggle').checked;
        bot.allowGroups = document.getElementById('nexBotGroupsToggle').checked;
        bot.privacyMode = document.getElementById('nexBotPrivacyToggle').checked;
        bot.inlineMode = document.getElementById('nexBotInlineToggle').checked;
        bot.menuLabel = document.getElementById('nexBotMenuLabel').value.trim().slice(0,20) || 'منو';
        bot.welcome = document.getElementById('nexBotWelcome').value.trim();
        writeBots(bots);
        openNexBotDetails(bot.id);
        alert('تنظیمات این پیش‌نویس روی همین دستگاه ذخیره شد.');
    };

    window.editNexBotDetails = () => {
        window.nexBotEditingId = activeBotId;
        const bot = readBots().find(item => item.id === activeBotId);
        if (!bot) return;
        document.getElementById('nexBotEditName').value = bot.name;
        document.getElementById('nexBotEditAbout').value = bot.about || '';
        document.getElementById('nexBotEditDescription').value = bot.description || '';
        showStudio('edit');
    };
    window.saveNexBotDetails = event => {
        event.preventDefault();
        const bots = readBots();
        const bot = bots.find(item => item.id === activeBotId);
        if (!bot) return;
        bot.name = document.getElementById('nexBotEditName').value.trim();
        bot.about = document.getElementById('nexBotEditAbout').value.trim().slice(0,120);
        bot.description = document.getElementById('nexBotEditDescription').value.trim().slice(0,512);
        if (bot.name.length < 2) return alert('نام ربات کوتاه است.');
        writeBots(bots);
        openNexBotDetails(bot.id);
    };
    window.shareNexBotProfile = () => {
        const bot = readBots().find(item => item.id === activeBotId);
        if (!bot) return;
        const text = [bot.name + ' (@' + bot.username + ')', bot.about || ''].filter(Boolean).join('\n');
        if (navigator.share) navigator.share({ title: bot.name, text }).catch(() => {});
        else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => alert('متن معرفی ربات کپی شد.')).catch(() => alert(text));
        else alert(text);
    };
    window.deleteNexBot = () => {
        if (!activeBotId || !confirm('این پیش‌نویس ربات از این دستگاه حذف شود؟')) return;
        writeBots(readBots().filter(bot => bot.id !== activeBotId));
        activeBotId = null;
        showStudio('home');
    };
    window.copyNexBotUsername = () => {
        const bot = readBots().find(item => item.id === activeBotId);
        if (bot && navigator.clipboard?.writeText) navigator.clipboard.writeText('@' + bot.username).then(() => alert('شناسه کپی شد.')).catch(() => alert('@' + bot.username));
    };
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') window.closeNexBotStudio();
    });
})();
