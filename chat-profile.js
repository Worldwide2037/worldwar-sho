/* NEX — complete local group/channel information pages. */
(() => {
 let activeName='',activeType='',editType='public',groupPhoto='';
 const $=id=>document.getElementById(id);
 const parseStore=key=>{try{return JSON.parse(localStorage.getItem(key)||'{}')||{}}catch(_){return{}}};
 const storeKey=()=>activeType==='channel'?'nexChannels':'nexGroups';
 const readCurrent=()=>parseStore(storeKey())[activeName]||{};
 const writeCurrent=data=>{const all=parseStore(storeKey());all[activeName]=data;localStorage.setItem(storeKey(),JSON.stringify(all));};
 const memberNames=data=>Array.isArray(data.members)?data.members:[];
 async function appendGroupServiceMessage(chatName,text){
  if(!text||!window.DB?.saveMessage)return;
  try{
   const timestamp=Date.now();
   await window.DB.saveMessage(chatName,String(text),'system','sent');
   if(typeof currentChatType!=='undefined'&&currentChatType==='group'&&$('chatRoomTitle')?.textContent.trim()===chatName){
    window.renderNexSystemMessage?.(text,$('chatBox'),timestamp);
    const box=$('chatBox');if(box)box.scrollTop=box.scrollHeight;
   }
  }catch(error){console.error('ذخیره پیام سیستمی گروه ناموفق بود:',error);}
 }
 function showPage(){
  const d=readCurrent(),name=d.name||activeName,username=activeType==='channel'?d.username:d.link,publicChat=d.type==='public',members=memberNames(d);
  $('nexChatProfileHeaderTitle').textContent=activeType==='channel'?'اطلاعات کانال':'اطلاعات گروه';
  $('nexChatProfileName').textContent=name;
  $('nexChatProfileUsername').textContent=publicChat&&username?'@'+username:(publicChat?'عمومی':'خصوصی');
  $('nexChatProfileAbout').textContent=d.description||'توضیحی ثبت نشده است.';
  $('nexChatProfileType').textContent=(activeType==='channel'?'کانال ':'گروه ')+(publicChat?'عمومی':'خصوصی');
  $('nexChatProfileLink').textContent=publicChat&&username?'@'+username:'خصوصی — لینک دعوت در این نسخه فعال نیست';
  $('nexChatProfileDescription').textContent=d.description||'توضیحی ثبت نشده است.';
  $('nexChatProfileStats').innerHTML='<span><strong>'+(members.length+1)+'</strong> عضو</span><span>'+(activeType==='channel'?'کانال':'گروه')+'</span>';
  const avatar=$('nexChatProfileAvatar');avatar.innerHTML=d.photo?'':'<i class="fas '+(activeType==='channel'?'fa-bullhorn':'fa-users')+'"></i>';
  if(d.photo){const img=document.createElement('img');img.src=d.photo;img.alt='تصویر '+name;avatar.appendChild(img);}
  $('nexChatMembersTitle').textContent='اعضا ('+(members.length+1)+')';
  const management=$('nexGroupManagementSection');
  if(management)management.hidden=activeType!=='group';
  const ownerLabel=$('nexGroupOwnerLabel');if(ownerLabel)ownerLabel.textContent='مالک: '+(d.owner||'شما');
  const owner=isGroupOwner(d);
  ['nexGroupPermissionsButton','nexGroupDeletedMembersButton','nexGroupRecentActionsButton','nexGroupDeleteButton','nexGroupTransferButton'].forEach(id=>{const b=$(id);if(b)b.hidden=!owner;});
  const leave=$('nexGroupLeaveButton');if(leave)leave.hidden=owner;
  renderGroupMembers();

  const settings=parseStore('nexChatNotificationSettings'),muted=!!settings[activeType+':'+activeName],actions=$('nexChatProfileActions');actions.innerHTML='';
  const action=(icon,label,fn)=>{const b=document.createElement('button');b.type='button';b.className='nex-chat-profile-action';b.innerHTML='<i class="fas '+icon+'"></i><span>'+label+'</span>';b.addEventListener('click',fn);actions.appendChild(b);};
  action(muted?'fa-bell':'fa-bell-slash',muted?'فعال‌کردن اعلان':'بی‌صدا کردن',toggleNotifications);
  action('fa-link','کپی شناسه',copyIdentifier);action('fa-user-plus','افزودن عضو',openMemberPicker);
  $('nexChatProfileEdit').onclick=activeType==='channel'?()=>window.openNexChannelEdit?.(activeName):openGroupEditor;
  $('nexChatProfile').classList.add('open');$('nexChatProfile').setAttribute('aria-hidden','false');renderTab('media');
 }
 function renderGroupMembers(){
  const list=$('nexChatProfileMembers');if(!list)return;list.innerHTML='';
  const data=readCurrent(),members=memberNames(data),admins=Array.isArray(data.admins)?data.admins:[];
  const query=String($('nexChatMemberSearch')?.value||'').trim().toLocaleLowerCase();
  const rows=[{name:'شما',role:'مالک گروه',owner:true},...members.map(name=>({name:String(name),role:admins.includes(name)?'مدیر':'عضو'}))].filter(m=>m.name.toLocaleLowerCase().includes(query));
  if(!rows.length){const empty=document.createElement('div');empty.className='nex-chat-profile-empty';empty.textContent='عضوی با این نام پیدا نشد.';list.appendChild(empty);return;}
  rows.forEach(m=>{
   const row=document.createElement('div');row.className='nex-chat-profile-member';
   const av=document.createElement('span');av.className='nex-chat-profile-member-avatar';av.textContent=m.name.slice(0,1)||'?';
   const copy=document.createElement('div');copy.className='nex-chat-profile-member-copy';
   const strong=document.createElement('strong');strong.textContent=m.name;
   const small=document.createElement('small');small.textContent=m.role;copy.append(strong,small);row.append(av,copy);
   if(activeType==='group'&&!m.owner&&isGroupOwner(data)){
    const controls=document.createElement('div');controls.className='nex-chat-member-admin-actions';
    const admin=document.createElement('button');admin.type='button';admin.textContent=admins.includes(m.name)?'دسترسی مدیر':'ارتقای مدیر';
    admin.addEventListener('click',()=>openAdminRightsEditor(m.name));
    const remove=document.createElement('button');remove.type='button';remove.className='is-danger';remove.textContent='حذف';
    remove.addEventListener('click',async()=>{if(!confirm('این عضو از گروه حذف شود؟'))return;const d=readCurrent();d.members=memberNames(d).filter(x=>x!==m.name);d.admins=(Array.isArray(d.admins)?d.admins:[]).filter(x=>x!==m.name);d.adminRights=d.adminRights||{};delete d.adminRights[m.name];d.bannedMembers=[...new Set([...(d.bannedMembers||[]),m.name])];writeCurrent(d);showPage();await logGroupAction('«'+m.name+'» از گروه حذف شد.');});
    controls.append(admin,remove);row.appendChild(controls);
   }
   list.appendChild(row);
  });
 }

 function isGroupOwner(d=readCurrent()){return !d.owner||d.owner==='شما';}
 async function logGroupAction(text){const d=readCurrent();d.recentActions=Array.isArray(d.recentActions)?d.recentActions:[];d.recentActions.unshift({text:String(text),timestamp:Date.now()});d.recentActions=d.recentActions.slice(0,100);writeCurrent(d);await appendGroupServiceMessage(activeName,text);}
 function ensureManagementModal(){
  let modal=$('nexGroupManagementModal');if(modal)return modal;
  modal=document.createElement('section');modal.id='nexGroupManagementModal';modal.className='nex-group-management-modal';modal.setAttribute('aria-hidden','true');
  modal.innerHTML='<div class="nex-group-management-card" role="dialog" aria-modal="true"><header><h3 id="nexGroupManagementTitle"></h3><button type="button" id="nexGroupManagementClose" aria-label="بستن">×</button></header><main id="nexGroupManagementBody"></main><footer id="nexGroupManagementFooter"></footer></div>';
  document.body.appendChild(modal);modal.querySelector('#nexGroupManagementClose').addEventListener('click',closeManagementModal);return modal;
 }
 function closeManagementModal(){const m=$('nexGroupManagementModal');if(m){m.classList.remove('open');m.setAttribute('aria-hidden','true');}}
 function openManagementModal(title,body,footer){const m=ensureManagementModal();m.querySelector('#nexGroupManagementTitle').textContent=title;const b=m.querySelector('#nexGroupManagementBody');b.replaceChildren();if(typeof body==='string'){const p=document.createElement('p');p.textContent=body;b.appendChild(p);}else b.appendChild(body);const f=m.querySelector('#nexGroupManagementFooter');f.replaceChildren();if(footer)f.appendChild(footer);m.classList.add('open');m.setAttribute('aria-hidden','false');}
 function makeManagementButton(label,kind,handler){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=kind||'';b.addEventListener('click',handler);return b;}
 function makeToggleList(items,values){
  const box=document.createElement('div');box.className='nex-management-toggle-list';
  items.forEach(([key,label,description])=>{const row=document.createElement('label');row.className='nex-management-toggle';const copy=document.createElement('span');copy.className='nex-management-toggle-copy';const strong=document.createElement('strong');strong.textContent=label;copy.appendChild(strong);if(description){const small=document.createElement('small');small.textContent=description;copy.appendChild(small);}const input=document.createElement('input');input.type='checkbox';input.checked=values[key]!==false;input.dataset.key=key;const track=document.createElement('i');row.append(copy,input,track);box.appendChild(row);});
  return box;
 }
 const adminRightItems=[['changeInfo','تغییر اطلاعات گروه'],['deleteMessages','حذف پیام‌ها'],['banUsers','مسدودکردن و حذف اعضا'],['inviteUsers','دعوت کاربران'],['pinMessages','سنجاق پیام‌ها'],['manageTopics','مدیریت موضوع‌ها'],['addAdmins','افزودن مدیران']];
 function openAdminRightsEditor(member){
  const d=readCurrent();if(!isGroupOwner(d)){alert('فقط مالک گروه می‌تواند مدیران را مدیریت کند.');return;}
  const current=(d.admins||[]).includes(member),saved=(d.adminRights||{})[member]||{};
  const values={};adminRightItems.forEach(([key])=>values[key]=!!saved[key]);
  const toggles=makeToggleList(adminRightItems,values),footer=document.createElement('div');footer.className='nex-management-footer-actions';
  footer.appendChild(makeManagementButton(current?'ذخیره دسترسی‌ها':'افزودن به‌عنوان مدیر','primary',async()=>{
   const rights={};toggles.querySelectorAll('input').forEach(i=>rights[i.dataset.key]=i.checked);
   const fresh=readCurrent();fresh.admins=Array.isArray(fresh.admins)?fresh.admins:[];fresh.adminRights=fresh.adminRights||{};
   if(!fresh.admins.includes(member))fresh.admins.push(member);fresh.adminRights[member]=rights;writeCurrent(fresh);closeManagementModal();renderGroupMembers();await logGroupAction('«'+member+'» به‌عنوان مدیر گروه تعیین شد.');
  }));
  if(current)footer.appendChild(makeManagementButton('لغو مدیریت','danger',async()=>{const fresh=readCurrent();fresh.admins=(fresh.admins||[]).filter(x=>x!==member);if(fresh.adminRights)delete fresh.adminRights[member];writeCurrent(fresh);closeManagementModal();renderGroupMembers();await logGroupAction('مدیریت «'+member+'» لغو شد.');}));
  openManagementModal(current?'دسترسی‌های مدیر: '+member:'افزودن مدیر: '+member,toggles,footer);
 }
 const permissionItems=[['sendMessages','ارسال پیام'],['sendMedia','ارسال عکس و ویدیو'],['sendFiles','ارسال فایل'],['sendVoice','ارسال پیام صوتی'],['sendStickers','ارسال استیکر و GIF'],['sendPolls','ساخت نظرسنجی'],['embedLinks','ارسال پیوند'],['addUsers','افزودن اعضا'],['pinMessages','سنجاق پیام'],['changeInfo','تغییر اطلاعات گروه']];
 function openGroupPermissions(){
  const d=readCurrent();if(!isGroupOwner(d))return;
  const values={};permissionItems.forEach(([key])=>values[key]=!d.permissions||d.permissions[key]!==false);
  const toggles=makeToggleList(permissionItems,values),footer=document.createElement('div');footer.className='nex-management-footer-actions';
  footer.appendChild(makeManagementButton('ذخیره مجوزها','primary',async()=>{const permissions={};toggles.querySelectorAll('input').forEach(i=>permissions[i.dataset.key]=i.checked);const fresh=readCurrent();fresh.permissions=permissions;writeCurrent(fresh);closeManagementModal();await logGroupAction('مجوزهای اعضای گروه به‌روزرسانی شد.');}));
  openManagementModal('مجوزهای اعضای گروه',toggles,footer);
 }
 function showDeletedMembers(){
  const d=readCurrent(),names=Array.isArray(d.bannedMembers)?d.bannedMembers:[];
  const box=document.createElement('div');box.className='nex-management-list';
  if(!names.length){const p=document.createElement('p');p.className='nex-management-empty';p.textContent='عضو حذف‌شده‌ای وجود ندارد.';box.appendChild(p);}
  names.forEach(name=>{const row=document.createElement('div');row.className='nex-management-list-row';const label=document.createElement('span');label.textContent=name;row.appendChild(label);row.appendChild(makeManagementButton('بازگردانی','',async()=>{const fresh=readCurrent();fresh.bannedMembers=(fresh.bannedMembers||[]).filter(x=>x!==name);fresh.members=[...new Set([...memberNames(fresh),name])];writeCurrent(fresh);closeManagementModal();showPage();await logGroupAction('«'+name+'» دوباره به گروه اضافه شد.');}));box.appendChild(row);});
  openManagementModal('اعضای حذف‌شده',box,null);
 }
 function showRecentGroupActions(){
  const d=readCurrent(),events=Array.isArray(d.recentActions)?d.recentActions:[];
  const box=document.createElement('div');box.className='nex-management-list';
  if(!events.length){const p=document.createElement('p');p.className='nex-management-empty';p.textContent='هنوز اقدامی ثبت نشده است.';box.appendChild(p);}
  events.forEach(event=>{const row=document.createElement('div');row.className='nex-management-event';const label=document.createElement('p');label.textContent=event.text||'';const time=document.createElement('small');time.textContent=event.timestamp?new Date(event.timestamp).toLocaleString('fa-IR'):'زمان نامشخص';row.append(label,time);box.appendChild(row);});
  openManagementModal('اقدامات اخیر گروه',box,null);
 }
 function removeGroupFromDevice(){
  const name=activeName;if(!confirm('گروه و تمام پیام‌های ذخیره‌شدهٔ آن از این دستگاه حذف شود؟ این کار برگشت‌پذیر نیست.'))return;
  const groups=parseStore('nexGroups');delete groups[name];localStorage.setItem('nexGroups',JSON.stringify(groups));
  window.DB?.clearMessages?.(name).catch(error=>console.error('حذف تاریخچه گروه ناموفق بود:',error));
  document.querySelectorAll('#mainChatList .chat-item').forEach(item=>{if(item.querySelector('.chat-info h4')?.textContent.trim()===name)item.remove();});
  closeManagementModal();closePage();if(typeof window.switchTab==='function')window.switchTab('chats');else document.querySelector('[data-tab="chats"]')?.click();
 }
 function transferGroupOwnership(){
  const d=readCurrent();if(!isGroupOwner(d))return;const members=memberNames(d);
  if(!members.length){alert('برای انتقال مالکیت، ابتدا باید عضو دیگری در گروه وجود داشته باشد.');return;}
  const box=document.createElement('div');box.className='nex-management-list';
  members.forEach(name=>{const row=document.createElement('div');row.className='nex-management-list-row';const label=document.createElement('span');label.textContent=name;row.appendChild(label);row.appendChild(makeManagementButton('انتخاب مالک','',async()=>{
   if(!confirm('مالکیت گروه به «'+name+'» منتقل شود و شما از گروه خارج شوید؟'))return;
   const fresh=readCurrent();fresh.owner=name;fresh.members=memberNames(fresh).filter(x=>x!==name);writeCurrent(fresh);await logGroupAction('مالکیت گروه به «'+name+'» منتقل شد.');document.querySelectorAll('#mainChatList .chat-item').forEach(item=>{if(item.querySelector('.chat-info h4')?.textContent.trim()===activeName)item.remove();});closeManagementModal();closePage();if(typeof window.switchTab==='function')window.switchTab('chats');
  }));box.appendChild(row);});
  openManagementModal('انتخاب مالک جدید',box,null);
 }
 function leaveGroup(){
  const d=readCurrent();if(isGroupOwner(d)){alert('برای ترک گروه، ابتدا باید مالکیت را به یکی از اعضا منتقل کنید.');return;}
  if(!confirm('از این گروه خارج شوید؟'))return;const name=activeName;d.members=memberNames(d).filter(x=>x!==(parseStore('nexProfile').name||'شما'));writeCurrent(d);
  document.querySelectorAll('#mainChatList .chat-item').forEach(item=>{if(item.querySelector('.chat-info h4')?.textContent.trim()===name)item.remove();});closePage();if(typeof window.switchTab==='function')window.switchTab('chats');
 }

 function closePage(){$('nexChatProfile').classList.remove('open');$('nexChatProfile').setAttribute('aria-hidden','true');}
 function toggleNotifications(){const key=activeType+':'+activeName,all=parseStore('nexChatNotificationSettings');all[key]=!all[key];localStorage.setItem('nexChatNotificationSettings',JSON.stringify(all));showPage();}
 async function copyIdentifier(){const d=readCurrent(),value=d.type==='public'?'@'+(activeType==='channel'?d.username:d.link||''):'گفتگوی خصوصی: '+activeName;try{await navigator.clipboard.writeText(value);alert('شناسه کپی شد.');}catch(_){alert(value);}}
 window.openNexGroupEdit=function(name){activeName=String(name||'');activeType='group';if(!readCurrent()||!Object.keys(readCurrent()).length){alert('اطلاعات گروه پیدا نشد.');return;}openGroupEditor();};
 function openGroupEditor(){const d=readCurrent();groupPhoto=d.photo||'';const preview=$('nexGroupEditPhotoPreview');preview.innerHTML='';if(groupPhoto){const img=document.createElement('img');img.src=groupPhoto;img.alt='عکس گروه';preview.appendChild(img);}else{preview.innerHTML='<i class="fas fa-camera"></i><span>تغییر عکس گروه</span>';}$('nexGroupEditName').value=d.name||activeName;$('nexGroupEditDescription').value=d.description||'';$('nexGroupEditLink').value=d.link||'';chooseGroupEditType(d.type||'public');$('nexGroupEdit').classList.add('open');$('nexGroupEdit').setAttribute('aria-hidden','false');}
 function closeGroupEditor(){$('nexGroupEdit').classList.remove('open');$('nexGroupEdit').setAttribute('aria-hidden','true');}
 function chooseGroupEditType(v){editType=v==='private'?'private':'public';$('nexGroupEditPublic').classList.toggle('active',editType==='public');$('nexGroupEditPrivate').classList.toggle('active',editType==='private');$('nexGroupEditLinkWrap').hidden=editType!=='public';}
 async function saveGroupEdit(){
  const d=readCurrent(),name=$('nexGroupEditName').value.trim(),link=$('nexGroupEditLink').value.trim().replace(/^@/,'').toLowerCase();
  if(!name){alert('نام گروه را وارد کنید.');return;}if(editType==='public'&&!/^[a-z0-9_]{3,32}$/.test(link)){alert('شناسه عمومی باید ۳ تا ۳۲ نویسه و شامل حروف انگلیسی، عدد یا زیرخط باشد.');return;}
  const old=activeName,description=$('nexGroupEditDescription').value.trim(),updated={...d,name,description,type:editType,link:editType==='public'?link:'',photo:groupPhoto};
  const serviceEvents=[];
  if(old!==name)serviceEvents.push('نام گروه از «'+old+'» به «'+name+'» تغییر کرد.');
  if((d.description||'')!==description)serviceEvents.push(description?'توضیحات گروه تغییر کرد.':'توضیحات گروه حذف شد.');
  if((d.type||'public')!==editType)serviceEvents.push(editType==='public'?'گروه عمومی شد.':'گروه خصوصی شد.');
  if((d.photo||'')!==(groupPhoto||''))serviceEvents.push(groupPhoto?'تصویر گروه تغییر کرد.':'تصویر گروه حذف شد.');
  if(old!==name&&window.DB?.renameChatMessages){try{await window.DB.renameChatMessages(old,name);}catch(_){alert('انتقال تاریخچه انجام نشد؛ نام گروه تغییر نکرد.');return;}}
  const groups=parseStore('nexGroups');delete groups[old];groups[name]=updated;try{localStorage.setItem('nexGroups',JSON.stringify(groups));}catch(_){alert('ذخیره تغییرات انجام نشد.');return;}
  activeName=name;$('chatRoomTitle').textContent=name;
  const headerAvatar=$('chatHeaderAvatar');if(headerAvatar){headerAvatar.style.backgroundImage=groupPhoto?'url("'+groupPhoto+'")':'';headerAvatar.style.backgroundSize='cover';headerAvatar.style.backgroundPosition='center';if(!groupPhoto)headerAvatar.innerHTML='<i class="fas fa-users"></i>';}
  document.querySelectorAll('#mainChatList .chat-item').forEach(item=>{const h=item.querySelector('.chat-info h4');if(h?.textContent.trim()===old){h.textContent=name;item.onclick=()=>window.openChat(name,'group');const av=item.querySelector('.chat-avatar');if(av){av.style.backgroundImage=groupPhoto?'url("'+groupPhoto+'")':'';av.style.backgroundSize='cover';av.style.backgroundPosition='center';if(!groupPhoto)av.innerHTML='<i class="fas fa-users"></i>';}}});
  closeGroupEditor();showPage();
  for(const eventText of serviceEvents)await appendGroupServiceMessage(name,eventText);
 }
 function openMemberPicker(){
  const existing=memberNames(readCurrent()),contacts=[...document.querySelectorAll('#contactsList .contact-item,#contactsList [data-contact-name]')],list=$('nexChatMembersPickerList');list.innerHTML='';
  const names=[...new Set(contacts.map(c=>c.dataset.contactName||c.querySelector('strong,h4,.contact-name')?.textContent.trim()).filter(Boolean))].filter(n=>!existing.includes(n));
  if(!names.length){const p=document.createElement('p');p.className='nex-chat-profile-empty';p.textContent='مخاطب جدیدی برای افزودن وجود ندارد.';list.appendChild(p);}
  names.forEach(name=>{const label=document.createElement('label');label.className='nex-chat-member-choice';const input=document.createElement('input');input.type='checkbox';input.value=name;const span=document.createElement('span');span.textContent=name;label.append(input,span);list.appendChild(label);});
  $('nexChatMembersPicker').classList.add('open');$('nexChatMembersPicker').setAttribute('aria-hidden','false');
 }
 function closeMemberPicker(){$('nexChatMembersPicker').classList.remove('open');$('nexChatMembersPicker').setAttribute('aria-hidden','true');}
 async function saveMembers(){const selected=[...$('nexChatMembersPickerList').querySelectorAll('input:checked')].map(x=>x.value);if(selected.length){const d=readCurrent();d.members=[...new Set([...memberNames(d),...selected])];writeCurrent(d);await appendGroupServiceMessage(activeName,selected.length===1?'«'+selected[0]+'» به گروه اضافه شد.':selected.length+' عضو به گروه اضافه شدند.');}closeMemberPicker();showPage();}
 function renderTab(tab){$('nexChatProfileTabs').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$('nexChatProfileTabContent').textContent=({media:'رسانه‌ای در این گفتگو ثبت نشده است.',files:'فایلی در این گفتگو ثبت نشده است.',links:'پیوندی در این گفتگو ثبت نشده است.'})[tab]||'محتوایی ثبت نشده است.';}
 window.refreshNexChatProfileAfterEdit=function(name){const page=$('nexChatProfile');if(page?.classList.contains('open')){activeName=String(name||activeName);showPage();}};
 const originalOpen=window.openCurrentChatProfile;
 window.openCurrentChatProfile=function(){const title=$('chatRoomTitle'),type=(typeof currentChatType!=='undefined'?currentChatType:'');if(type==='group'||type==='channel'){activeName=title?.textContent.trim()||'';activeType=type;if(Object.keys(readCurrent()).length)showPage();else if(originalOpen)originalOpen();return;}if(originalOpen)return originalOpen.apply(this,arguments);};
 const originalChatOpen=window.openChat;
 if(typeof originalChatOpen==='function'){
  window.openChat=async function(name,type){
   const result=await originalChatOpen.apply(this,arguments);
   if(type==='group'){
    const data=parseStore('nexGroups')[name]||{},avatar=$('chatHeaderAvatar');
    if(avatar){avatar.style.backgroundImage=data.photo?'url("'+data.photo+'")':'';avatar.style.backgroundSize='cover';avatar.style.backgroundPosition='center';if(!data.photo)avatar.innerHTML='<i class="fas fa-users"></i>';}
   }
   return result;
  };
 }
 document.addEventListener('DOMContentLoaded',()=>{
  $('nexChatProfileBack')?.addEventListener('click',closePage);
  $('nexChatProfileMore')?.addEventListener('click',()=>{$('nexChatProfileMenu').hidden=!$('nexChatProfileMenu').hidden;});
  $('nexChatProfileMenu')?.addEventListener('click',e=>{const action=e.target.closest('button')?.dataset.action;if(!action)return;$('nexChatProfileMenu').hidden=true;if(action==='copy')copyIdentifier();if(action==='edit')$('nexChatProfileEdit').click();});
  document.addEventListener('click',e=>{if(!e.target.closest('#nexChatProfileMore')&&!e.target.closest('#nexChatProfileMenu')&&$('nexChatProfileMenu'))$('nexChatProfileMenu').hidden=true;});
  $('nexChatAddMember')?.addEventListener('click',openMemberPicker);
  $('nexGroupPermissionsButton')?.addEventListener('click',openGroupPermissions);
  $('nexGroupDeletedMembersButton')?.addEventListener('click',showDeletedMembers);
  $('nexGroupRecentActionsButton')?.addEventListener('click',showRecentGroupActions);
  $('nexGroupDeleteButton')?.addEventListener('click',removeGroupFromDevice);
  $('nexGroupLeaveButton')?.addEventListener('click',leaveGroup);
  $('nexGroupTransferButton')?.addEventListener('click',transferGroupOwnership);
  $('nexChatMemberSearch')?.addEventListener('input',renderGroupMembers);
  $('nexChatMembersPickerClose')?.addEventListener('click',closeMemberPicker);
  $('nexChatMembersPickerSave')?.addEventListener('click',saveMembers);
  $('nexGroupEditClose')?.addEventListener('click',closeGroupEditor);
  $('nexGroupEditSave')?.addEventListener('click',saveGroupEdit);
  $('nexGroupEditPhotoInput')?.addEventListener('change',e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith('image/')||file.size>1200*1024){alert('یک عکس معتبر با حجم حداکثر ۱.۲ مگابایت انتخاب کنید.');return;}const reader=new FileReader();reader.onload=()=>{groupPhoto=String(reader.result||'');const p=$('nexGroupEditPhotoPreview');p.innerHTML='';const img=document.createElement('img');img.src=groupPhoto;img.alt='پیش‌نمایش عکس گروه';p.appendChild(img);};reader.onerror=()=>alert('خواندن عکس انجام نشد.');reader.readAsDataURL(file);});
  $('nexGroupEditPublic')?.addEventListener('click',()=>chooseGroupEditType('public'));
  $('nexGroupEditPrivate')?.addEventListener('click',()=>chooseGroupEditType('private'));
  $('nexChatProfileTabs')?.addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(b)renderTab(b.dataset.tab);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closePage();closeGroupEditor();closeMemberPicker();closeManagementModal();}});
 });
})();