function openCurrentChatProfile() {
    const title = document.getElementById('chatRoomTitle');
    if (!title) return;
    if (title.textContent.trim().toUpperCase() === 'BOTFATHER') {
        openBotFatherProfile();
    } else if (title.textContent.trim() === 'تیم NEX') {
        openNexTeamProfile();
    }
}

function openNexTeamProfile() {
    const title = document.getElementById('chatRoomTitle');
    const page = document.getElementById('nexTeamProfilePage');
    if (!title || !page || title.textContent.trim() !== 'تیم NEX') return;
    page.classList.add('open');
    page.setAttribute('aria-hidden', 'false');
}

function closeNexTeamProfile() {
    const page = document.getElementById('nexTeamProfilePage');
    if (!page) return;
    page.classList.remove('open');
    page.setAttribute('aria-hidden', 'true');
}

const nexTeamHeader = document.querySelector('.chat-header-info[role="button"]');
if (nexTeamHeader) {
    nexTeamHeader.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openNexTeamProfile();
        }
    });
}

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeNexTeamProfile();
});
