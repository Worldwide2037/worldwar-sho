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
