/* NEX — Telegram-like edit shortcuts for owned groups and channels. */
(() => {
 const list=()=>document.getElementById('mainChatList');
 function getName(item){return item.querySelector('.chat-info h4')?.textContent.trim()||'';}
 function addButton(item){
  if(!item||!['group','channel'].includes(item.dataset.chatType))return;
  const name=getName(item);if(!name)return;
  let button=item.querySelector(':scope > .nex-list-edit-button');
  if(!button){button=document.createElement('button');button.type='button';button.className='nex-list-edit-button';button.setAttribute('aria-label','ویرایش');button.title='ویرایش';button.innerHTML='<i class="fas fa-pen" aria-hidden="true"></i>';item.appendChild(button);}
  button.dataset.chatName=name;button.dataset.chatType=item.dataset.chatType;
  button.onclick=event=>{
   event.preventDefault();event.stopPropagation();
   const currentName=button.dataset.chatName,currentType=button.dataset.chatType;
   if(currentType==='group')window.openNexGroupEdit?.(currentName);
   else window.openNexChannelEdit?.(currentName);
  };
 }
 function scan(){list()?.querySelectorAll('.chat-item').forEach(addButton);}
 function start(){
  const target=list();if(!target)return;
  scan();
  const observer=new MutationObserver(()=>scan());observer.observe(target,{childList:true,subtree:true});
  target.addEventListener('click',event=>{const button=event.target.closest('.nex-list-edit-button');if(button)event.stopPropagation();});
  window.addEventListener('storage',scan);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
