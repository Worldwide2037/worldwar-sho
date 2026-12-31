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

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeBotFatherProfile();
});
