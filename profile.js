// --- مدیریت پروفایل محلی NEX ---
function getNexProfile() {
    try {
        return JSON.parse(localStorage.getItem('nexProfile') || '{}');
    } catch (error) {
        return {};
    }
}

function renderNexProfile() {
    const profile = getNexProfile();
    const name = profile.name || 'کاربر نکس';
    const username = profile.username || 'username';
    const nameNode = document.getElementById('profileDisplayName');
    const usernameNode = document.getElementById('profileDisplayUsername');
    const bioNode = document.getElementById('profileDisplayBio');
    const avatar = document.querySelector('#tab-profile .profile-avatar');

    if (nameNode) nameNode.textContent = name;
    if (usernameNode) usernameNode.textContent = '@' + username;
    if (bioNode) bioNode.textContent = profile.bio || 'هنوز توضیحی ثبت نشده است.';
    if (avatar) {
        avatar.querySelector('img')?.remove();
        const icon = avatar.querySelector(':scope > i.fas.fa-user');
        if (profile.photo) {
            if (icon) icon.style.display = 'none';
            const image = document.createElement('img');
            image.src = profile.photo;
            image.alt = 'عکس پروفایل';
            avatar.insertBefore(image, avatar.firstChild);
        } else if (icon) {
            icon.style.display = '';
        }
    }
}

function openProfileEditor() {
    const profile = getNexProfile();
    const modal = document.getElementById('profileEditor');
    if (!modal) return;
    document.getElementById('profileNameInput').value = profile.name || '';
    document.getElementById('profileUsernameInput').value = profile.username || '';
    document.getElementById('profileBioInput').value = profile.bio || '';
    document.getElementById('profilePhotoInput').value = '';
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
}

function closeProfileEditor() {
    const modal = document.getElementById('profileEditor');
    if (!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
}

async function saveProfile() {
    const name = document.getElementById('profileNameInput').value.trim();
    const username = document.getElementById('profileUsernameInput').value.trim().replace(/^@/, '').toLowerCase();
    const bio = document.getElementById('profileBioInput').value.trim();
    const photoInput = document.getElementById('profilePhotoInput');
    const current = getNexProfile();

    if (!name) return alert('لطفاً نام نمایشی را وارد کنید.');
    if (!/^[a-zA-Z0-9_]{5,24}$/.test(username)) {
        return alert('نام کاربری باید ۵ تا ۲۴ نویسه و فقط شامل حروف انگلیسی، عدد یا زیرخط باشد.');
    }

    const profile = { name, username, bio, photo: current.photo || '' };
    const file = photoInput.files && photoInput.files[0];

    const commit = () => {
        try {
            localStorage.setItem('nexProfile', JSON.stringify(profile));
            renderNexProfile();
            closeProfileEditor();
        } catch (error) {
            alert('ذخیره پروفایل انجام نشد. حجم عکس را کمتر کنید.');
        }
    };

    if (file) {
        if (!file.type.startsWith('image/')) return alert('لطفاً یک فایل تصویری انتخاب کنید.');
        if (file.size > 1200000) return alert('حجم عکس باید کمتر از ۱.۲ مگابایت باشد.');
        const reader = new FileReader();
        reader.onload = () => {
            profile.photo = String(reader.result || '');
            commit();
        };
        reader.onerror = () => alert('خواندن عکس انجام نشد. دوباره تلاش کنید.');
        reader.readAsDataURL(file);
    } else {
        commit();
    }
}

// --- صفحه مستقل درباره NEX ---
function openAboutNex() {
    const page = document.getElementById('aboutNexModal');
    if (!page) return;
    page.classList.add('show');
    page.setAttribute('aria-hidden', 'false');
}

function closeAboutNex() {
    const page = document.getElementById('aboutNexModal');
    if (!page) return;
    page.classList.remove('show');
    page.setAttribute('aria-hidden', 'true');
}
