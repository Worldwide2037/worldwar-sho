/* NEX — channel-specific message and list behavior. */
(() => {
    const BASE_REACTIONS = ['👍','👎','❤️','🔥','🥰','👏','😁','🤔','🤯','😱','🎉','🤩','💯','🙏','👌','🕊️','💔','😢','⚡','🍓','🏆','💩','🤮','😡'];

    function readChannels() {
        try { return JSON.parse(localStorage.getItem('nexChannels') || '{}'); }
        catch (_) { return {}; }
    }

    function recordViews(name, messages) {
        if (!Array.isArray(messages) || !messages.length) return;
        const channels = readChannels();
        const channel = channels[name] || {};
        channel.localViews = channel.localViews || {};
        let changed = false;
        messages.forEach(message => {
            if (!message || message.sender === 'system') return;
            const key = String(message.id || message.timestamp || '');
            if (!key) return;
            if (!Number.isFinite(Number(channel.localViews[key])) || Number(channel.localViews[key]) < 1) {
                channel.localViews[key] = 1;
                changed = true;
            }
        });
        if (!changed) return;
        channels[name] = channel;
        try { localStorage.setItem('nexChannels', JSON.stringify(channels)); }
        catch (error) { console.warn('ذخیره شمارنده محلی بازدید انجام نشد:', error); }
    }

    function renderPostMeta(messageElement, channelName, messageKey) {
        const channels = readChannels();
        const channel = channels[channelName] || {};
        const views = Number(channel.localViews?.[messageKey] || 0);
        const view = document.createElement('span');
        view.className = 'nex-channel-post-views';
        view.title = 'بازدیدهای ثبت‌شده فقط روی همین دستگاه';
        const eye = document.createElement('i');
        eye.className = 'far fa-eye';
        const count = document.createElement('span');
        count.textContent = views.toLocaleString('fa-IR');
        view.append(eye, count);
        messageElement.querySelector('.message-meta')?.appendChild(view);


    }

    function readPins() {
        try { return JSON.parse(localStorage.getItem('nexChannelPins') || '{}'); }
        catch (_) { return {}; }
    }

    function pinMessage(channelName, message) {
        if (!channelName || !message?.id) return false;
        const pins = readPins();
        pins[channelName] = {
            id: String(message.id),
            text: String(message.text || '').slice(0, 500),
            sender: String(message.sender || 'کاربر'),
            timestamp: Number(message.timestamp) || Date.now()
        };
        try { localStorage.setItem('nexChannelPins', JSON.stringify(pins)); return true; }
        catch (error) { console.warn('ذخیره پیام سنجاق‌شده انجام نشد:', error); return false; }
    }

    function unpinMessage(channelName) {
        const pins = readPins();
        if (!pins[channelName]) return false;
        delete pins[channelName];
        try { localStorage.setItem('nexChannelPins', JSON.stringify(pins)); return true; }
        catch (error) { console.warn('لغو سنجاق پیام انجام نشد:', error); return false; }
    }

    function renderPinnedBanner(channelName, messages) {
        const old = document.getElementById('nexChannelPinnedBanner');
        old?.remove();
        const pinned = readPins()[channelName];
        if (!pinned) return;
        const message = (Array.isArray(messages) ? messages : []).find(item => String(item?.id) === pinned.id);
        if (!message) return;
        const banner = document.createElement('button');
        banner.type = 'button';
        banner.id = 'nexChannelPinnedBanner';
        banner.className = 'nex-channel-pinned-banner';
        const icon = document.createElement('i');
        icon.className = 'fas fa-thumbtack';
        const copy = document.createElement('span');
        copy.className = 'nex-channel-pinned-copy';
        const heading = document.createElement('strong');
        heading.textContent = 'پست سنجاق‌شده';
        const preview = document.createElement('small');
        preview.textContent = String(message.text || pinned.text || 'پیام سنجاق‌شده').slice(0, 110);
        copy.append(heading, preview);
        const close = document.createElement('span');
        close.className = 'nex-channel-pinned-unpin';
        close.textContent = '×';
        close.setAttribute('aria-label', 'لغو سنجاق');
        close.addEventListener('click', event => {
            event.stopPropagation();
            if (unpinMessage(channelName)) banner.remove();
        });
        banner.append(icon, copy, close);
        banner.addEventListener('click', () => {
            const target = [...document.querySelectorAll('#chatBox .message')].find(item => String(item.dataset.messageId || '') === pinned.id);
            target?.scrollIntoView({behavior:'smooth',block:'center'});
            target?.classList.add('nex-reply-highlight');
            if (target) window.setTimeout(() => target.classList.remove('nex-reply-highlight'), 1100);
        });
        document.getElementById('chatBox')?.prepend(banner);
    }

    function readPostData() { try { return JSON.parse(localStorage.getItem('nexChannelPostData') || '{}'); } catch (_) { return {}; } }
    function writePostData(data) { try { localStorage.setItem('nexChannelPostData', JSON.stringify(data)); return true; } catch (_) { alert('ذخیره اطلاعات پست انجام نشد.'); return false; } }
    function postKey(channelName, messageId) { return String(channelName) + '::' + String(messageId); }
    function createPoll(channelName, messageId, question, options, settings = {}) { const data=readPostData(), key=postKey(channelName,messageId); data[key]=data[key]||{comments:[]}; data[key].poll={question,options:options.map((text,index)=>({text,votes:0,isCorrect:index===Number(settings.correctIndex)})),anonymous:!!settings.anonymous,multipleAnswers:!!settings.multipleAnswers,quizMode:!!settings.quizMode,voted:false}; if(!writePostData(data)) return false; const target=[...document.querySelectorAll('#chatBox .message')].find(el=>String(el.dataset.messageId)===String(messageId)); if(target) renderPostExtras(target,channelName,messageId); return true; }
    function votePoll(channelName, messageId, optionIndex) { const data=readPostData(), item=data[postKey(channelName,messageId)], poll=item&&item.poll; if(!poll||poll.voted||!poll.options[optionIndex]) return false; poll.options[optionIndex].votes+=1; poll.voted=true; if(!writePostData(data)) return false; const target=[...document.querySelectorAll('#chatBox .message')].find(el=>String(el.dataset.messageId)===String(messageId)); if(target) renderPostExtras(target,channelName,messageId); return true; }
    async function addComment(channelName, messageId, text) {
        const value=String(text||'').trim();
        if(!value || !getDiscussionGroup(channelName)) return false;
        const data=readPostData(), key=postKey(channelName,messageId);
        data[key]=data[key]||{comments:[]};
        data[key].comments=Array.isArray(data[key].comments)?data[key].comments:[];
        const comment = {text:value.slice(0,500),timestamp:Date.now(),sender:'شما'};
        data[key].comments.push(comment);
        if(!writePostData(data)) return false;
        const groupName = getDiscussionGroup(channelName);
        try {
            if (window.DB?.saveMessage) {
                await window.DB.saveMessage(groupName, 'دیدگاه برای پست کانال «' + channelName + '»:\n' + comment.text, 'شما', 'sent');
            }
        } catch (error) {
            console.warn('ارسال دیدگاه به گروه گفت‌وگو انجام نشد:', error);
        }
        const target=[...document.querySelectorAll('#chatBox .message')].find(el=>String(el.dataset.messageId)===String(messageId));
        if(target) renderPostExtras(target,channelName,messageId);
        return true;
    }
    function getPostComments(channelName,messageId) { const item=readPostData()[postKey(channelName,messageId)]||{}; return Array.isArray(item.comments)?item.comments:[]; }
    function getDiscussionGroup(channelName) {
        const channel = readChannels()[channelName] || {};
        const groupName = String(channel.discussionGroup || '');
        if (!groupName) return '';
        try {
            const groups = JSON.parse(localStorage.getItem('nexGroups') || '{}');
            return groups[groupName] ? groupName : '';
        } catch (_) { return ''; }
    }
    function renderPostExtras(messageElement, channelName, messageId) {
        if(!messageElement||!messageId) return; const next=messageElement.nextElementSibling; if(next&&next.classList.contains('nex-channel-post-extras')) next.remove();
        const comments=getPostComments(channelName,messageId), wrap=document.createElement('div'); wrap.className='nex-channel-post-extras';
        const discussionGroup = getDiscussionGroup(channelName);
        if (discussionGroup) {
        const button=document.createElement('button'); button.type='button'; button.className='nex-channel-comments-button'; button.setAttribute('aria-label','باز کردن دیدگاه‌های این پست');
        const copy=document.createElement('span'); copy.className='nex-channel-comments-copy';
        const icon=document.createElement('i'); icon.className='far fa-comment-dots';
        const label=document.createElement('span'); label.textContent='دیدگاهی بگذارید';
        copy.append(icon,label);
        const arrow=document.createElement('i'); arrow.className='fas fa-chevron-left nex-channel-comments-arrow'; arrow.setAttribute('aria-hidden','true');
        button.append(copy,arrow);
        if(comments.length){const count=document.createElement('span');count.className='nex-channel-comments-count';count.textContent=comments.length.toLocaleString('fa-IR');copy.appendChild(count);}
        button.addEventListener('click',()=>window.openNexChannelDiscussion?.(channelName,messageId)); wrap.appendChild(button);
        if(comments.length){
            const preview=document.createElement('div');
            preview.className='nex-channel-comment-preview';
            comments.slice(-3).forEach(comment=>{
                const bubble=document.createElement('div');
                const own=comment.sender==='شما'||comment.sender==='me';
                bubble.className='nex-channel-comment-bubble '+(own?'is-own':'is-other');
                const name=document.createElement('strong');
                name.textContent=own?'شما':(comment.sender||'کاربر');
                const body=document.createElement('span');
                body.textContent=String(comment.text||'');
                bubble.append(name,body);
                preview.appendChild(bubble);
            });
            wrap.appendChild(preview);
        }
        }
        if(recordHasPoll(channelName,messageId)){const record=readPostData()[postKey(channelName,messageId)];const poll=document.createElement('div');poll.className='nex-channel-poll';const title=document.createElement('strong');title.textContent=record.poll.question;poll.appendChild(title);record.poll.options.forEach((option,index)=>{const choice=document.createElement('button');choice.type='button';choice.disabled=!!record.poll.voted;choice.textContent=option.text+' · '+option.votes;choice.addEventListener('click',()=>votePoll(channelName,messageId,index));poll.appendChild(choice);});const total=record.poll.options.reduce((sum,item)=>sum+Number(item.votes||0),0);const count=document.createElement('small');count.textContent='مجموع رأی‌ها: '+total;poll.appendChild(count);wrap.appendChild(poll);}
        messageElement.insertAdjacentElement('afterend',wrap);
    }

    let activeDiscussionOverlay = null;
    function closeNexChannelDiscussion() {
        if (!activeDiscussionOverlay) return;
        activeDiscussionOverlay.remove();
        activeDiscussionOverlay = null;
        document.removeEventListener('keydown', handleDiscussionEscape);
    }
    function handleDiscussionEscape(event) {
        if (event.key === 'Escape') closeNexChannelDiscussion();
    }
    function openNexChannelDiscussion(channelName, messageId) {
        if (!getDiscussionGroup(channelName)) return;
        closeNexChannelDiscussion();
        const source = [...document.querySelectorAll('#chatBox .message')].find(item => String(item.dataset.messageId || '') === String(messageId));
        const postText = source?.querySelector('.message-text')?.textContent || 'پست کانال';
        const overlay = document.createElement('section');
        overlay.className = 'nex-discussion-overlay nex-discussion-fullpage';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', 'دیدگاه‌های پست');
        const panel = document.createElement('div');
        panel.className = 'nex-discussion-panel';
        const header = document.createElement('header');
        header.className = 'nex-discussion-header';
        const back = document.createElement('button');
        back.type = 'button';
        back.className = 'nex-discussion-close';
        back.setAttribute('aria-label', 'بازگشت');
        back.innerHTML = '<i class="fas fa-arrow-right"></i>';
        back.addEventListener('click', closeNexChannelDiscussion);
        const heading = document.createElement('div');
        heading.className = 'nex-discussion-heading';
        const title = document.createElement('strong');
        title.textContent = 'دیدگاه';
        const subtitle = document.createElement('small');
        subtitle.textContent = String(channelName || 'کانال');
        heading.append(title, subtitle);
        header.append(back, heading);
        const post = document.createElement('div');
        post.className = 'nex-discussion-post';
        const postLabel = document.createElement('small');
        postLabel.textContent = 'پست کانال';
        const postPreview = document.createElement('p');
        postPreview.textContent = postText.slice(0, 1200);
        post.append(postLabel, postPreview);
        const list = document.createElement('div');
        list.className = 'nex-discussion-list';
        list.setAttribute('aria-live', 'polite');
        function renderComments() {
            list.replaceChildren();
            const comments = getPostComments(channelName, messageId);
            if (!comments.length) {
                const empty = document.createElement('div');
                empty.className = 'nex-discussion-empty';
                empty.textContent = 'هنوز دیدگاهی ثبت نشده است. اولین دیدگاه را بنویسید.';
                list.appendChild(empty);
                return;
            }
            comments.forEach(comment => {
                const item = document.createElement('article');
                const isOwnComment = comment.sender === 'شما' || comment.sender === 'me';
                item.className = 'nex-discussion-comment ' + (isOwnComment ? 'is-own' : 'is-other');
                const avatar = document.createElement('div');
                avatar.className = 'nex-discussion-avatar';
                avatar.textContent = String(comment.sender || 'ش').slice(0, 1);
                const content = document.createElement('div');
                content.className = 'nex-discussion-comment-content';
                const meta = document.createElement('div');
                meta.className = 'nex-discussion-comment-meta';
                const sender = document.createElement('strong');
                sender.textContent = comment.sender || 'کاربر';
                const time = document.createElement('small');
                time.textContent = new Intl.DateTimeFormat('fa-IR', {hour:'2-digit',minute:'2-digit'}).format(new Date(Number(comment.timestamp) || Date.now()));
                meta.append(sender, time);
                const body = document.createElement('p');
                body.textContent = comment.text || '';
                content.append(meta, body);
                item.append(avatar, content);
                list.appendChild(item);
            });
            list.scrollTop = list.scrollHeight;
        }
        const composer = document.createElement('form');
        composer.className = 'nex-discussion-composer';
        const input = document.createElement('textarea');
        input.rows = 1;
        input.maxLength = 500;
        input.placeholder = 'دیدگاه بنویسید...';
        input.setAttribute('aria-label', 'متن دیدگاه');
        const send = document.createElement('button');
        send.type = 'submit';
        send.className = 'nex-discussion-send';
        send.setAttribute('aria-label', 'ارسال دیدگاه');
        send.innerHTML = '<i class="fas fa-paper-plane"></i>';
        composer.append(input, send);
        composer.addEventListener('submit', async event => {
            event.preventDefault();
            const value = input.value.trim();
            if (!value) return;
            if (await addComment(channelName, messageId, value)) {
                input.value = '';
                renderComments();
                input.focus();
            } else {
                alert('برای ثبت دیدگاه، ابتدا یک گروه گفت‌وگو به کانال متصل کنید.');
            }
        });
        panel.append(header, post, list, composer);
        overlay.appendChild(panel);
        overlay.addEventListener('click', event => {
            if (event.target === overlay) closeNexChannelDiscussion();
        });
        document.body.appendChild(overlay);
        activeDiscussionOverlay = overlay;
        document.addEventListener('keydown', handleDiscussionEscape);
        renderComments();
        input.focus({preventScroll:true});
    }
    function recordHasPoll(channelName,messageId) { return !!readPostData()[postKey(channelName,messageId)]?.poll; }
    function restoreChats(channels, addChatToList) {
        Object.values(channels || {}).forEach(channel => {
            if (!channel?.name) return;
            const item = addChatToList(channel.name, 'channel');
            if (!item) return;
            item.dataset.chatType = 'channel';
            const preview = item.querySelector('.chat-info p');
            if (preview && (!preview.textContent.trim() || preview.textContent === 'چت شخصی')) {
                preview.textContent = channel.type === 'public' ? 'کانال عمومی' : 'کانال خصوصی';
            }
            const avatar = item.querySelector('.chat-avatar');
            if (avatar && channel.photo) {
                avatar.innerHTML = '';
                avatar.style.backgroundImage = 'url("' + channel.photo + '")';
                avatar.style.backgroundSize = 'cover';
                avatar.style.backgroundPosition = 'center';
            }
        });
    }

    window.openNexChannelDiscussion = openNexChannelDiscussion;
    window.NEXChannelManager = { recordViews, renderPostMeta, restoreChats, pinMessage, unpinMessage, renderPinnedBanner, createPoll, renderPostExtras, getPostComments, addComment, getDiscussionGroup, openNexChannelDiscussion, closeNexChannelDiscussion };
})();
