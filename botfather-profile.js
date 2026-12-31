function openBotFatherProfile() {
    const title = document.getElementById('chatRoomTitle');
    const page = document.getElementById('botFatherProfilePage');
    if (!title || !page || title.textContent.trim().toUpperCase() !== 'BOTFATHER') return;
    page.classList.add('open');
    page.setAttribute('aria-hidden', 'false');
}

function closeBotFatherProfile() {
    const page = document.getElementById('botFatherProfilePage');
    if (!page) return;
    page.classList.remove('open');
    page.setAttribute('aria-hidden', 'true');
}

const botFatherHeader = document.querySelector('.chat-header-info[role="button"]');
if (botFatherHeader) {
    botFatherHeader.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openBotFatherProfile();
        }
    });
}

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeBotFatherProfile();
});

function openBotFatherAddGroup() {
    const title = document.getElementById("chatRoomTitle");
    const modal = document.getElementById("botFatherAddGroupModal");
    if (!title || title.textContent.trim().toUpperCase() !== "BOTFATHER" || !modal) return;
    renderBotFatherGroupList();
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
}

function closeBotFatherAddGroup() {
    const modal = document.getElementById("botFatherAddGroupModal");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
}

function renderBotFatherGroupList() {
    const list = document.getElementById("botFatherGroupList");
    if (!list) return;
    let groups = {};
    try { groups = JSON.parse(localStorage.getItem("nexGroups") || "{}") || {}; } catch (error) { groups = {}; }
    list.innerHTML = "";
    const names = Object.keys(groups);
    if (!names.length) {
        const empty = document.createElement("p");
        empty.className = "bot-profile-group-empty";
        empty.textContent = "هنوز گروهی ساخته نشده است.";
        list.appendChild(empty);
        return;
    }
    names.forEach(name => {
        const group = groups[name];
        const members = Array.isArray(group.members) ? group.members : [];
        const added = members.includes("BOTFATHER");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "bot-profile-group-option";
        button.disabled = added;
        const icon = document.createElement("span");
        icon.className = "bot-profile-group-option-icon";
        icon.innerHTML = '<i class="fas fa-users" aria-hidden="true"></i>';
        const details = document.createElement("span");
        details.className = "bot-profile-group-option-details";
        const groupName = document.createElement("strong");
        groupName.textContent = name;
        const count = document.createElement("small");
        count.textContent = `${members.length + 1} عضو`;
        details.append(groupName, count);
        const action = document.createElement("span");
        action.className = "bot-profile-group-option-action";
        action.textContent = added ? "افزوده شده" : "افزودن";
        button.append(icon, details, action);
        if (!added) button.addEventListener("click", () => addBotFatherToGroup(name));
        list.appendChild(button);
    });
}

function addBotFatherToGroup(groupName) {
    let groups = {};
    try { groups = JSON.parse(localStorage.getItem("nexGroups") || "{}") || {}; } catch (error) { groups = {}; }
    const group = groups[groupName];
    if (!group) return;
    if (!Array.isArray(group.members)) group.members = [];
    if (group.members.includes("BOTFATHER")) return renderBotFatherGroupList();
    group.members.push("BOTFATHER");
    localStorage.setItem("nexGroups", JSON.stringify(groups));
    renderBotFatherGroupList();
    const list = document.getElementById("botFatherGroupList");
    if (list) {
        const note = document.createElement("p");
        note.className = "bot-profile-group-success";
        note.textContent = `BOTFATHER به گروه «${groupName}» اضافه شد.`;
        list.prepend(note);
    }
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeBotFatherAddGroup();
});
