/* Local-only PWA integration for GitHub Pages / Safari iOS. */
'use strict';
(function(){
 const T=(fa,en)=>window.SamtI18n?.lang?.()==='en'?en:fa;
 const standalone=()=>window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true;
 let registration=null,waiting=null,installEvent=null,updateRequested=false,offlineReady=false,swError='',exportOverlay=null,activeURL=null;
 const $=id=>document.getElementById(id);
 const updateLabel=()=>waiting?T('نسخه جدید آماده نصب است.','An update is ready.'):offlineReady?T('هسته برنامه برای استفاده آفلاین آماده است.','The app shell is ready offline.'):swError||T('در حال آماده‌سازی حالت آفلاین…','Preparing offline access…');
 function status(){
  const node=$('pwa-status'); if(node)node.textContent=updateLabel();
  const update=$('pwa-apply-update'); if(update)update.hidden=!waiting;
  const install=$('pwa-install'); if(install)install.hidden=!installEvent||standalone();
 }
 const baseSettings=settingsPage;
 settingsPage=function(){
  return baseSettings()+'<section class="form-card settings-card" data-no-i18n><h2>'+esc(T('نسخه وب و نصب روی آیفون','Web app and iPhone installation'))+'</h2><p class="pwa-settings-note">'+esc(standalone()?T('برنامه در حالت نصب‌شده اجرا می‌شود.','App is running in standalone mode.'):T('در Safari آیفون، منوی اشتراک‌گذاری و سپس Add to Home Screen را انتخاب کنید.','On iPhone Safari, tap Share, then Add to Home Screen.'))+'</p><p id="pwa-status" class="pwa-settings-status" role="status">'+esc(updateLabel())+'</p><div class="actions"><button type="button" data-pwa-check class="secondary">'+esc(T('بررسی به‌روزرسانی','Check update'))+'</button><button type="button" id="pwa-apply-update" class="primary" data-pwa-update '+(waiting?'':'hidden')+'>'+esc(T('نصب نسخه جدید','Install update'))+'</button><button type="button" id="pwa-install" class="primary" data-pwa-install '+(installEvent&&!standalone()?'':'hidden')+'>'+esc(T('نصب برنامه','Install app'))+'</button></div><button type="button" data-pwa-storage class="secondary full far">'+esc(T('درخواست حفظ داده‌های محلی','Request persistent storage'))+'</button><p class="pwa-settings-note">'+esc(T('داده پروژه روی همین مرورگر/وب‌اپ می‌ماند. از بخش پشتیبان پروژه خروجی بگیرید؛ حذف داده‌های مرورگر یا تغییر آدرس سایت ممکن است باعث از دست رفتن دسترسی شود. نقشه پایه آنلاین به اینترنت نیاز دارد.','Project data stays in this browser/web app. Export project backups; clearing browser data or changing the site URL may remove access. Online basemaps need internet.'))+'</p></section>';
 };
 const checkWaiting=()=>{waiting=registration?.waiting||null;status();};
 function watchWorker(w){if(!w)return;w.addEventListener('statechange',()=>{if(w.state==='installed'||w.state==='activated')checkWaiting();if(w.state==='redundant'){swError=T('آماده‌سازی آفلاین یا به‌روزرسانی ناموفق بود. دوباره بررسی کنید.','Offline preparation or update failed. Check again.');status();}});}
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;status();});
 window.addEventListener('appinstalled',()=>{installEvent=null;status();});
 if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(updateRequested)location.reload();});
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
   registration=reg;checkWaiting();watchWorker(reg.installing);reg.addEventListener('updatefound',()=>watchWorker(reg.installing));navigator.serviceWorker.ready.then(()=>{offlineReady=true;checkWaiting();});
  }).catch(e=>{swError=T('حالت آفلاین فعال نشد؛ برنامه هنوز آنلاین قابل استفاده است.','Offline mode could not be enabled; online use remains available.');status();});
 }else{swError=T('برای نصب و آفلاین، برنامه را از نشانی HTTPS باز کنید.','Open the app via HTTPS to install and use offline.');}
 document.addEventListener('click',async e=>{let d=e.target.closest?.('button')?.dataset;if(!d)return;try{
  if('pwaCheck'in d){if(!registration){notify(updateLabel());return;}await registration.update();checkWaiting();notify(waiting?updateLabel():T('بررسی انجام شد؛ در صورت وجود نسخه جدید، گزینه نصب ظاهر می‌شود.','Checked; the install button appears when an update is available.'));}
  if('pwaUpdate'in d&&waiting){if(!confirm(T('قبل از به‌روزرسانی، ورودی‌های فعلی را ذخیره کنید و سایر پنجره‌های برنامه را ببندید. ادامه می‌دهید؟','Save current work and close other app windows before updating. Continue?')))return;updateRequested=true;waiting.postMessage({type:'SAMT_ACTIVATE_UPDATE'});}
  if('pwaInstall'in d&&installEvent){let ev=installEvent;installEvent=null;await ev.prompt();status();}
  if('pwaStorage'in d){let ok=await navigator.storage?.persist?.();notify(ok?T('مرورگر درخواست حفظ داده را پذیرفت؛ پشتیبان همچنان لازم است.','Persistent storage granted; keep backups.'):T('مرورگر حفظ دائمی را تضمین نکرد؛ پشتیبان پروژه تهیه کنید.','Persistent storage not guaranteed; export backups.'));}
 }catch(err){notify(T('عملیات مرورگر ناموفق بود.','Browser operation failed.'));}},true);

 // Real tap on a download link (or Web Share) for Safari, including async archive generation.
 function closeExport(delay=0){exportOverlay?.remove();exportOverlay=null;if(activeURL){const url=activeURL;activeURL=null;if(delay)setTimeout(()=>URL.revokeObjectURL(url),delay);else URL.revokeObjectURL(url);}}
 function offerExport(name,data,mime){
  closeExport(120000);const blob=new Blob([data],{type:mime});activeURL=URL.createObjectURL(blob);
  const overlay=document.createElement('div');overlay.className='pwa-export-overlay';overlay.dataset.noI18n='';
  const panel=document.createElement('section');panel.className='pwa-export-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','pwa-export-title');
  const title=document.createElement('h2');title.id='pwa-export-title';title.textContent=T('فایل آماده است','File ready');
  const desc=document.createElement('p');desc.className='pwa-file-name';desc.textContent=name+' · '+(blob.size/1024).toFixed(1)+' KB';
  const link=document.createElement('a');link.className='primary pwa-export-link';link.href=activeURL;link.download=name;link.textContent=T('دریافت و ذخیره فایل','Download file');link.addEventListener('click',()=>{statusNode.textContent=T('در Safari، فایل را در Downloads یا Files بررسی کنید.','Check Downloads or Files in Safari.');});
  const statusNode=document.createElement('p');statusNode.className='pwa-export-status';statusNode.setAttribute('role','status');
  panel.append(title,desc,link);
  try{
   const f=new File([blob],name,{type:mime.split(';')[0]});
   if(navigator.canShare?.({files:[f]})&&navigator.share){const share=document.createElement('button');share.className='secondary';share.type='button';share.textContent=T('اشتراک‌گذاری / ذخیره در Files','Share / Save to Files');share.addEventListener('click',()=>{navigator.share({files:[f],title:name}).then(()=>{statusNode.textContent=T('فایل به مقصد انتخاب‌شده تحویل داده شد.','File handed to the selected destination.');}).catch(err=>{if(err.name!=='AbortError')statusNode.textContent=T('اشتراک‌گذاری ناموفق بود. دریافت فایل را امتحان کنید.','Sharing failed. Try downloading.');});});panel.append(share);}
  }catch{}
  const close=document.createElement('button');close.type='button';close.className='secondary';close.textContent=T('بستن','Close');close.addEventListener('click',()=>closeExport(120000));
  panel.append(statusNode,close);overlay.append(panel);document.body.append(overlay);exportOverlay=overlay;link.focus();return true;
 }
 proDownload=function(name,data){return offerExport(name,data,'application/json');};
 cadDownload=function(name,data,mime='text/plain'){return offerExport(name,data,mime);};
 exportCSV=function(name,rows){return offerExport(name,csvRows(rows),'text/csv;charset=utf-8');};
 window.SamtPwaReportFallback=function(html,title){offerExport(String(title||'Samt').replace(/[^a-zA-Z0-9._-]/g,'_')+'.html',html,'text/html;charset=utf-8');};
 window.SamtPwaPrintButton=function(w){try{let b=w.document.createElement('button');b.type='button';b.textContent=T('چاپ / ذخیره PDF','Print / Save as PDF');b.className='samt-manual-print';b.style.cssText='padding:12px 18px;margin:12px;font:inherit;cursor:pointer';b.onclick=()=>w.print();let st=w.document.createElement('style');st.textContent='@media print{.samt-manual-print{display:none!important}}';w.document.head.append(st);w.document.body.insertBefore(b,w.document.body.firstChild);}catch{}};
 const originalBack=window.androidBack;window.androidBack=function(){if(exportOverlay){closeExport(120000);return true;}return originalBack?.()??false;};
})();
