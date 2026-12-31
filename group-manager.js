/* NEX — group-specific behavior, separated from the main application script. */
(() => {
// --- 3. ساخت گروه ---

let currentGroupType = 'public';

function createNewChat(type) {
    if (type === 'channel') {
        return alert('ساخت کانال فعلاً در دسترس نیست.');
    }

    const modal = document.getElementById('createGroupModal');

    if (!modal) return;

    modal.classList.add('show');

    document.getElementById('groupNameInput').value = '';
    document.getElementById('groupLinkInput').value = '';

    document.querySelectorAll('.member-checkbox').forEach(cb => {
        cb.checked = false;
    });

    selectGroupType('public');
}


function closeCreateGroupModal() {
    const modal = document.getElementById('createGroupModal');

    if (modal) {
        modal.classList.remove('show');
    }
}


function selectGroupType(type) {
    currentGroupType = type;

    const publicButton = document.getElementById('typePublic');
    const privateButton = document.getElementById('typePrivate');
    const publicSection = document.getElementById('publicLinkSection');

    if (publicButton) {
        publicButton.classList.toggle('active', type === 'public');
    }

    if (privateButton) {
        privateButton.classList.toggle('active', type === 'private');
    }

    if (publicSection) {
        publicSection.style.display =
            type === 'public' ? 'block' : 'none';
    }
}


function submitCreateGroup() {
    const nameInput = document.getElementById('groupNameInput');
    const linkInput = document.getElementById('groupLinkInput');

    const name = nameInput.value.trim();
    const link = linkInput.value.trim();

    const selectedMembers = [];

    document.querySelectorAll('.member-checkbox:checked').forEach(cb => {
        selectedMembers.push(cb.value);
    });

    if (!name) {
        return alert('لطفاً اسم گروه را وارد کنید.');
    }

    const groupInfo = {
        name: name,
        type: currentGroupType,
        link: currentGroupType === 'public'
            ? (link || name.toLowerCase().replace(/\s+/g, '_'))
            : '',
        members: selectedMembers,
        description: 'گروه جدیدی ایجاد شد.'
    };

    const groups =
        JSON.parse(localStorage.getItem('nexGroups')) || {};

    groups[name] = groupInfo;

    localStorage.setItem(
        'nexGroups',
        JSON.stringify(groups)
    );

    addChatToList(
        name,
        'group',
        selectedMembers.length + 1
    );

    closeCreateGroupModal();
    switchTab('chats');
}

// --- 11. اطلاعات گروه و خروج ---

function loadGroupInfo(groupName) {
    const groups =
        JSON.parse(localStorage.getItem('nexGroups')) || {};

    const info = groups[groupName];

    if (!info) return;

    document.getElementById('groupTitleDisplay').textContent =
        info.name;

    document.getElementById('groupDescription').textContent =
        info.description;

    document.getElementById('groupLinkDisplay').textContent =
        info.type === 'public'
            ? '@' + info.link
            : 'گروه خصوصی';

    const membersList =
        document.getElementById('groupMemberList');

    membersList.innerHTML = '';

    const owner = document.createElement('div');

    owner.className = 'member-item';

    const ownerAvatar = document.createElement('div');

    ownerAvatar.className = 'member-avatar bg-blue';
    ownerAvatar.textContent = 'ش';

    const ownerName = document.createElement('div');

    ownerName.className = 'member-name';
    ownerName.textContent = 'شما (مدیر)';

    owner.appendChild(ownerAvatar);
    owner.appendChild(ownerName);

    membersList.appendChild(owner);

    info.members.forEach(memberName => {
        const member = document.createElement('div');

        member.className = 'member-item';

        const avatar = document.createElement('div');

        avatar.className = 'member-avatar bg-gray';
        avatar.textContent = String(memberName).charAt(0);

        const name = document.createElement('div');

        name.className = 'member-name';
        name.textContent = memberName;

        member.appendChild(avatar);
        member.appendChild(name);

        membersList.appendChild(member);
    });

    document.getElementById('groupInfoScreen').style.display =
        'flex';
}


function showGroupInfoForCurrentChat() {
    loadGroupInfo(chatTitle.textContent);
}


function closeGroupInfo() {
    document.getElementById('groupInfoScreen').style.display =
        'none';
}

    window.currentGroupType = currentGroupType;
    window.createNewChat = createNewChat;
    window.closeCreateGroupModal = closeCreateGroupModal;
    window.selectGroupType = selectGroupType;
    window.submitCreateGroup = submitCreateGroup;
    window.loadGroupInfo = loadGroupInfo;
    window.showGroupInfoForCurrentChat = showGroupInfoForCurrentChat;
    window.closeGroupInfo = closeGroupInfo;
})();
