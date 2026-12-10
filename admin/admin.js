/* Trang quản trị Portfolio — thuần JS, không cần build.
   Dữ liệu website nằm ở content/site.json, ảnh ở img/.
   Chỉnh sửa được lưu tự động thành BẢN NHÁP trong trình duyệt; bấm "Xuất bản" để tải
   gói website (.zip) rồi kéo thả lên Netlify. */
(function(){
'use strict';

/* ================= Tài khoản (mã hóa PBKDF2, không lưu mật khẩu thô) ================= */
const ACCOUNT={"salt":"a4b5658ab34b52b082be51f36b88b000","iter":150000,"hash":"c7563994a8a82f4c455c2e06432789f9ea062190648f73896707fbc63b57fe5a"};

/* ================= Tiện ích ================= */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const pad=n=>('0'+n).slice(-2);
const getp=(o,p)=>p.split('.').reduce((a,k)=>a==null?a:a[k],o);
const setp=(o,p,v)=>{const ks=p.split('.'),l=ks.pop();ks.reduce((a,k)=>a[k],o)[l]=v;};
const slugify=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const store=(k)=>({get(n){try{return k.getItem(n)}catch(e){return null}},set(n,v){try{k.setItem(n,v)}catch(e){}},del(n){try{k.removeItem(n)}catch(e){}}});
const LS=store(window.localStorage||{getItem(){},setItem(){},removeItem(){}}),SS=store(window.sessionStorage||{getItem(){},setItem(){},removeItem(){}});
const hex2b=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16)));
const b2hex=b=>[...new Uint8Array(b)].map(x=>('0'+x.toString(16)).slice(-2)).join('');

const SVG=(d,o={})=>`<svg viewBox="0 0 24 24" width="${o.s||16}" height="${o.s||16}" fill="${o.f||'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const STAR='<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9-4.3-4.1 5.9-.8z"/>';
const ICON={
 grip:()=>`<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>`,
 star:()=>SVG(STAR),starF:()=>SVG(STAR,{f:'currentColor'}),
 trash:()=>SVG('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/>'),
 plus:(s)=>SVG('<path d="M12 5v14M5 12h14"/>',{s}),
 copy:()=>SVG('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>'),
 eye:()=>SVG('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
 eyeoff:()=>SVG('<path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4M6.5 6.6A16.5 16.5 0 002 12s3.6 7 10 7a10 10 0 004.4-1M9.9 9.9a3 3 0 004.2 4.2"/>'),
 up:(s)=>SVG('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',{s}),
 back:()=>SVG('<path d="M19 12H5M11 6l-6 6 6 6"/>',{s:14}),
 arrow:()=>SVG('<path d="M5 12h14M13 6l6 6-6 6"/>',{s:18}),
 out:()=>SVG('<path d="M10 4H5a1 1 0 00-1 1v14a1 1 0 001 1h5M15 8l4 4-4 4M19 12H9"/>',{s:14}),
 ext:()=>SVG('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',{s:14}),
 x:()=>SVG('<path d="M6 6l12 12M18 6L6 18"/>',{s:18}),
 dl:()=>SVG('<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',{s:16}),
 prev:()=>SVG('<path d="M15 5l-7 7 7 7"/>',{s:20}),next:()=>SVG('<path d="M9 5l7 7-7 7"/>',{s:20})
};
const ic=(n,a)=>ICON[n](a);

/* ================= Thông báo / hộp thoại ================= */
function toast(msg,o={}){
 const box=$('#toasts'),el=document.createElement('div');el.className='toast';el.setAttribute('role','status');
 el.innerHTML=`<span>${esc(msg)}</span>`;
 const close=()=>{el.remove()};
 if(o.action){const b=document.createElement('button');b.textContent=o.label||'Hoàn tác';b.onclick=()=>{o.action();close();};el.appendChild(b);}
 box.appendChild(el);
 if(!o.sticky)setTimeout(close,o.ms||(o.action?7000:3200));
 return{set(t){el.firstChild.textContent=t},close};
}
function confirmBox(o){
 return new Promise(res=>{
  const m=document.createElement('div');m.className='modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
  m.innerHTML=`<div class="box"><h3>${esc(o.title)}</h3><p>${esc(o.text||'')}</p><div class="row"><button class="btn" data-r="0">Hủy</button><button class="btn on ${o.danger?'dng':''}" data-r="1">${esc(o.ok||'Đồng ý')}</button></div></div>`;
  const done=v=>{m.remove();document.removeEventListener('keydown',kd);res(v)};
  const kd=e=>{if(e.key==='Escape')done(false)};
  m.onclick=e=>{const b=e.target.closest('[data-r]');if(b)done(b.dataset.r==='1');else if(e.target===m)done(false)};
  document.addEventListener('keydown',kd);document.body.appendChild(m);$('[data-r="1"]',m).focus();
 });
}

/* ================= Ảnh nháp (IndexedDB + bộ nhớ) ================= */
const BL=new Map(); // path -> {blob,url}
let _db;
const idb=()=>_db||(_db=new Promise((res,rej)=>{try{const r=indexedDB.open('portfolio-admin',1);r.onupgradeneeded=()=>r.result.createObjectStore('blobs');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e)}}));
const idbTx=(mode,fn)=>idb().then(db=>new Promise((res,rej)=>{const t=db.transaction('blobs',mode),rq=fn(t.objectStore('blobs'));t.oncomplete=()=>res(rq&&rq.result);t.onerror=()=>rej(t.error);}));
const idbAll=()=>idb().then(db=>new Promise((res,rej)=>{const o={},r=db.transaction('blobs').objectStore('blobs').openCursor();r.onsuccess=()=>{const c=r.result;if(c){o[c.key]=c.value;c.continue();}else res(o)};r.onerror=()=>rej(r.error);}));
let warnedIDB=false;
function putBlob(path,blob){
 BL.set(path,{blob,url:URL.createObjectURL(blob)});
 return idbTx('readwrite',s=>s.put(blob,path)).catch(()=>{if(!warnedIDB){warnedIDB=true;toast('Trình duyệt không lưu được ảnh nháp — hãy xuất bản trước khi đóng tab.',{ms:6000});}});
}
function dropBlob(p){const v=BL.get(p);if(v){URL.revokeObjectURL(v.url);BL.delete(p);}return idbTx('readwrite',s=>s.delete(p)).catch(()=>{});}
function imgSrc(p){
 const b=BL.get(p);if(b)return b.url;
 if(/^(https?:|data:|blob:)/.test(p))return p;
 return '../'+encodeURI(String(p).replace(/^\//,''));
}
async function shrink(f){
 const MAX=2400,url=URL.createObjectURL(f);
 try{
  const img=new Image();img.src=url;await img.decode();
  const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)throw new Error('size');
  const sc=Math.min(1,MAX/Math.max(w,h));
  if(sc===1&&f.type==='image/jpeg'&&f.size<1.5e6)return f;
  const c=document.createElement('canvas');c.width=Math.round(w*sc);c.height=Math.round(h*sc);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('encode')),'image/jpeg',.86));
 }finally{URL.revokeObjectURL(url);}
}

/* ================= Dữ liệu ================= */
const DKEY='portfolio.admin.draft.v1';
const S={data:null,baseStr:'',route:[],filter:'all',q:'',conflict:false,exported:null,pick:null};
const AUTO=new WeakSet();
const PKEYS=['slug','title','type','location','area','year','style','client','company','scope','materials','designer','photographer','phase','status','desc','images','cover'];
const ALWAYS=['slug','title','type','location','area','year','desc'];
const SOCIAL_FIXED=['instagram','behance','facebook'];

function normalize(d){
 d=clone(d||{});
 ['name','role','intro','status','slogan','portrait'].forEach(k=>{if(d[k]==null)d[k]='';});
 d.services=(Array.isArray(d.services)?d.services:[]).map(s=>({title:'',desc:'',...s}));
 d.about=Object.assign({greeting:'',paragraphs:[],tags:[],quote:''},d.about||{});
 if(!Array.isArray(d.about.paragraphs))d.about.paragraphs=[];
 if(!Array.isArray(d.about.tags))d.about.tags=[];
 d.contact=Object.assign({text:'',email:'',phone:'',location:'',instagram:'',behance:'',facebook:''},d.contact||{});
 if(!Array.isArray(d.contact.socials))d.contact.socials=SOCIAL_FIXED.filter(k=>d.contact[k]).map(k=>({name:k[0].toUpperCase()+k.slice(1),url:d.contact[k]}));
 d.projects=(Array.isArray(d.projects)?d.projects:[]).map(p=>{p=Object.assign({slug:'',title:'',type:'',location:'',area:'',year:'',desc:''},p);p.images=Array.isArray(p.images)?p.images:[];return p;});
 d.slides=Array.isArray(d.slides)?d.slides:[];
 return d;
}
/* Bản "sạch" để ghi ra site.json và để so sánh thay đổi */
function canon(src){
 const d=normalize(src),o={};
 ['name','role','intro','status','slogan','portrait'].forEach(k=>o[k]=String(d[k]).trim());
 o.services=d.services.filter(s=>s.title.trim()||s.desc.trim()).map(s=>({...s,title:s.title.trim(),desc:s.desc.trim()}));
 const a=d.about;
 o.about={...a,greeting:String(a.greeting).trim(),paragraphs:a.paragraphs.map(x=>String(x).trim()).filter(Boolean),tags:a.tags.map(x=>String(x).trim()).filter(Boolean),quote:String(a.quote).trim()};
 const c=d.contact,soc=c.socials.map(x=>({name:String(x.name||'').trim(),url:String(x.url||'').trim()})).filter(x=>x.name&&x.url);
 o.contact={...c};['text','email','phone','location'].forEach(k=>o.contact[k]=String(c[k]).trim());
 SOCIAL_FIXED.forEach(k=>{const f=soc.find(x=>x.name.toLowerCase()===k);o.contact[k]=f?f.url:'';});
 o.contact.socials=soc;
 o.projects=d.projects.map(p=>{
  const q={};
  PKEYS.forEach(k=>{
   if(k==='images'){q.images=p.images.filter(Boolean);return;}
   if(k==='cover'){if(p.cover&&q.images.includes(p.cover))q.cover=p.cover;return;}
   if(k==='status'){q.status=p.status==='draft'?'draft':'published';return;}
   const v=p[k]==null?'':String(p[k]).trim();
   if(v||ALWAYS.includes(k))q[k]=v;
  });
  Object.keys(p).forEach(k=>{if(!(k in q)&&!PKEYS.includes(k))q[k]=p[k];});
  return q;
 });
 const all=new Set(o.projects.flatMap(p=>p.images)),sl=d.slides.filter(x=>all.has(x));if(sl.length)o.slides=sl;
 Object.keys(d).forEach(k=>{if(!(k in o)&&k!=='slides')o[k]=d[k];});
 return o;
}
const canonStr=d=>JSON.stringify(canon(d));
const isDirty=()=>canonStr(S.data)!==S.baseStr||[...BL.keys()].some(p=>usedPaths().has(p)&&!(S.sent=S.sent||new Set()).has(p));
function usedPaths(){const s=new Set();if(S.data.portrait)s.add(S.data.portrait);S.data.projects.forEach(p=>p.images.forEach(i=>s.add(i)));return s;}

let saveT;
function saveDraft(){clearTimeout(saveT);saveT=setTimeout(()=>{LS.set(DKEY,JSON.stringify({base:S.baseStr,data:S.data,t:Date.now()}));},250);}
function changed(){saveDraft();updChip();}
function updChip(){const c=$('#chip');if(!c)return;const d=isDirty();c.className='chip'+(d?' dirty':'');c.textContent=d?'Bản nháp · chưa xuất bản':'Đã khớp với website';}

/* ================= Supabase ================= */
const SB_URL='https://doigpceondyagttfckzw.supabase.co',SB_KEY='sb_publishable_XmdMAIadOM8N9vKihX4y2g_orAm_KYu',TKEY='portfolio.sb';
try{localStorage.removeItem('portfolio-github');}catch(e){}
const sess=()=>{try{return JSON.parse(sessionStorage.getItem(TKEY)||localStorage.getItem(TKEY));}catch(e){return null;}};
function keep(j,remember){(remember?localStorage:sessionStorage).setItem(TKEY,JSON.stringify({a:j.access_token,r:j.refresh_token,exp:Date.now()+(j.expires_in-60)*1000,u:j.user.email,m:remember}));}
async function sbAuth(type,body){
 const r=await fetch(SB_URL+'/auth/v1/token?grant_type='+type,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!r.ok)throw new Error(r.status===400?'Sai email hoặc mật khẩu, hoặc phiên đã hết.':'Supabase báo lỗi '+r.status);
 return r.json();
}
async function token(){
 let s0=sess();if(!s0)throw new Error('Hãy đăng nhập lại.');
 if(Date.now()>s0.exp){keep(await sbAuth('refresh_token',{refresh_token:s0.r}),s0.m);s0=sess();}
 return s0.a;
}
async function sbRow(){
 const r=await fetch(SB_URL+'/rest/v1/site?id=eq.1&select=data',{cache:'no-store',headers:{apikey:SB_KEY}});
 if(!r.ok)throw new Error('Không đọc được Supabase ('+r.status+'). Đã chạy setup.sql chưa?');
 const a=await r.json();return a[0]?a[0].data:null;
}
let saving=false;
async function sbSave(){
 if(saving)return;saving=true;toast('Đang lưu…');
 try{
  const cur=await sbRow();
  if(cur&&canonStr(cur)!==S.baseStr&&!await confirmBox({title:'Ghi đè nội dung mới hơn?',text:'Nội dung trên web đã khác so với lúc bạn bắt đầu sửa.',ok:'Ghi đè',danger:true}))return;
  const auth={apikey:SB_KEY,Authorization:'Bearer '+await token()};
  const used=usedPaths();
  for(const [path,v] of [...BL]){
   if(!used.has(path))continue;
   const name=path.replace(/^img\//,'');
   const r=await fetch(SB_URL+'/storage/v1/object/images/'+encodeURIComponent(name),{method:'POST',headers:{...auth,'Content-Type':v.blob.type||'image/jpeg'},body:v.blob});
   if(!r.ok&&!/exists|Duplicate/i.test(await r.text()))throw new Error('Không tải được ảnh lên ('+r.status+')');
   const url=SB_URL+'/storage/v1/object/public/images/'+encodeURIComponent(name);
   if(S.data.portrait===path)S.data.portrait=url;
   S.data.projects.forEach(p=>{p.images=p.images.map(i=>i===path?url:i);if(p.cover===path)p.cover=url;});
   S.data.slides=(S.data.slides||[]).map(i=>i===path?url:i);
   dropBlob(path);saveDraft();
  }
  const D=canon(S.data);
  const r=await fetch(SB_URL+'/rest/v1/site',{method:'POST',headers:{...auth,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({id:1,data:D})});
  if(!r.ok)throw new Error(r.status===401||r.status===403?'Tài khoản này chưa được cấp quyền sửa.':'Supabase báo lỗi '+r.status);
  S.baseStr=canonStr(D);S.conflict=false;clearTimeout(saveT);
  if(canonStr(S.data)===S.baseStr)LS.del(DKEY);else saveDraft();
  render(true);toast('Đã lưu. Tải lại trang web là thấy ngay.',{ms:5000});
 }catch(e){toast('Chưa lưu được: '+e.message,{ms:8000});}
 finally{saving=false;}
}

/* ===== Thư viện ảnh ===== */
function libItems(){
 const a=[];if(S.data.portrait&&!S.lib)a.push({src:S.data.portrait,name:'Chân dung'});
 S.data.projects.forEach((p,i)=>{if(!S.lib||S.lib===String(i))p.images.forEach(src=>a.push({src,name:p.title||'Dự án'}));});
 return a;
}
async function usage(){
 try{
  const r=await fetch(SB_URL+'/storage/v1/object/list/images',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:JSON.stringify({prefix:'',limit:1000})});
  if(!r.ok)throw 0;
  const mb=(await r.json()).reduce((n,f)=>n+((f.metadata||{}).size||0),0)/1048576,el=$('#use');
  if(el)el.textContent=`Supabase đã dùng ${mb.toFixed(1)} MB / 1024 MB`;
 }catch(e){const el=$('#use');if(el)el.textContent='Chưa đọc được dung lượng (hãy chạy library.sql).';}
}
function libView(){
 const items=libItems();setTimeout(usage);
 const chip=(v,t)=>`<button class="btn sm ${(S.lib||'')===v?'on':''}" data-act="lib-f" data-v="${v}">${esc(t)}</button>`;
 return `<div class="stack"><div class="box"><b>${items.length} ảnh</b><p class="hint" id="use">Đang tính dung lượng…</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${chip('','Tất cả')}${S.data.projects.map((p,i)=>chip(String(i),p.title||'Dự án')).join('')}</div></div>
 <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px">${items.map((x,n)=>`<button type="button" data-act="lib-view" data-n="${n}" style="all:unset;cursor:pointer"><img src="${esc(imgSrc(x.src))}" alt="" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px;display:block"><span class="hint">${esc(x.name)}</span></button>`).join('')}</div></div>`;
}
/* ===== Google Drive (một chiều) ===== */
const DRKEY='portfolio.drive',driveLog={ok:0,fail:0,wait:0};
async function sendDrive(blob,folder,name){
 const data=await new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result.split(',')[1]);f.onerror=rej;f.readAsDataURL(blob);});
 const r=await fetch(localStorage.getItem(DRKEY),{method:'POST',body:JSON.stringify({token:await token(),folder,name,type:blob.type,data})});
 const j=await r.json();if(!j.ok)throw new Error(j.error||'Drive báo lỗi');
}
async function toDrive(blob,folder,name){
 if(!localStorage.getItem(DRKEY))return;
 driveLog.wait++;
 try{await sendDrive(blob,folder,name);driveLog.ok++;}
 catch(e){driveLog.fail++;toast('Chưa chép được “'+name+'” sang Drive. Hãy giữ ảnh gốc.',{ms:8000});}
 driveLog.wait--;if(S.route[0]==='drive')render(true);
}
const siteBlob=()=>new Blob([JSON.stringify(canon(S.data),null,2)],{type:'application/json'});
async function backupDrive(){
 try{toast('Đang sao lưu…');await sendDrive(siteBlob(),'Sao luu',`site-${new Date().toISOString().slice(0,19).replace(/:/g,'-')}.json`);toast('Đã sao lưu nội dung sang Drive.');}
 catch(e){toast('Chưa sao lưu được: '+e.message,{ms:8000});}
}
async function driveConnect(){
 const u=$('#dr-url').value.trim();
 if(u&&!/^https:\/\/script\.google\.com\/.+\/exec$/.test(u)){toast('Link phải bắt đầu bằng script.google.com và kết thúc bằng /exec');return;}
 if(u)localStorage.setItem(DRKEY,u);else localStorage.removeItem(DRKEY);
 render(true);if(u)backupDrive();
}
function driveView(){
 const u=localStorage.getItem(DRKEY)||'';
 return `<div class="stack"><div class="box stack"><b>${u?'Đã nhập link kết nối':'Chưa kết nối'}</b><label class="f"><span class="lb">Link Apps Script</span><input id="dr-url" value="${esc(u)}" placeholder="https://script.google.com/macros/s/…/exec"></label><button class="btn on" data-act="dr-save">Lưu kết nối</button><p class="hint">Ảnh gốc được chép sang Drive ngay khi bạn chọn ảnh tải lên. Để trống rồi lưu để ngắt.</p></div>
 <div class="box stack"><p>Từ khi mở trang: đang chép <b>${driveLog.wait}</b> · xong <b>${driveLog.ok}</b> · lỗi <b>${driveLog.fail}</b></p><button class="btn" data-act="dr-backup">Sao lưu nội dung ngay</button></div></div>`;
}

async function loadServer(){
 const d=await sbRow();if(d)return d;
 const r=await fetch('../content/site.json?t='+Date.now(),{cache:'no-store'});
 if(!r.ok)throw new Error('HTTP '+r.status);
 return r.json();
}
function gc(){const u=usedPaths();[...BL.keys()].forEach(p=>{if(!u.has(p))dropBlob(p);});}
async function syncBlobs(){ // ảnh nháp đã có trên website (sau khi deploy) thì không cần giữ nữa
 await Promise.all([...BL.keys()].map(async p=>{try{const r=await fetch('../'+encodeURI(p),{method:'HEAD',cache:'no-store'});if(r.ok)await dropBlob(p);}catch(e){}}));
}

/* ================= Đăng nhập ================= */
async function derive(email,pw){
 if(!(window.crypto&&crypto.subtle))throw new Error('insecure');
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(email.trim().toLowerCase()+'\n'+pw),'PBKDF2',false,['deriveBits']);
 return b2hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:hex2b(ACCOUNT.salt),iterations:ACCOUNT.iter},k,256));
}
const SKEY='portfolio.admin.session';
function authed(){return !!sess();}
function who(){return (sess()||{}).u||'';}
function logout(){sessionStorage.removeItem(TKEY);localStorage.removeItem(TKEY);location.hash='';render();}
function loginHTML(){
 return `<div class="login"><div class="ghostword" aria-hidden="true">ADMIN</div>
 <form class="lg box" id="lf" novalidate>
  <div><span class="eyebrow">Admin / Đăng nhập</span><h1>Welcome <em>back</em></h1></div>
  <p class="sub">Đăng nhập để quản lý nội dung, dự án và hình ảnh của website.</p>
  <label class="f"><span class="lb">Gmail</span><input id="em" name="email" type="email" autocomplete="username" inputmode="email" placeholder="ten@gmail.com" required></label>
  <label class="f"><span class="lb">Mật khẩu</span><span class="pwrap"><input id="pw" name="password" type="password" autocomplete="current-password" placeholder="••••••••" required><button type="button" class="ib" id="eye" aria-label="Hiện mật khẩu">${ic('eye')}</button></span></label>
  <label class="chk"><input type="checkbox" id="rm" checked> Ghi nhớ đăng nhập trên thiết bị này</label>
  <p class="err" id="er" role="alert"></p>
  <button class="btn on" type="submit" id="go">Đăng nhập</button>
  <a class="back" href="../">← Về website</a>
 </form></div>`;
}
function bindLogin(){
 const f=$('#lf'),er=$('#er'),pw=$('#pw'),go=$('#go');
 $('#em').focus();
 $('#eye').onclick=()=>{pw.type=pw.type==='password'?'text':'password';};
 f.onsubmit=async e=>{e.preventDefault();er.textContent='';go.disabled=true;
  try{keep(await sbAuth('password',{email:$('#em').value.trim(),password:pw.value}),$('#rm').checked);await boot();}
  catch(x){er.textContent=x.message;go.disabled=false;}
 };
}

const NAV=[['','00','Tổng quan'],['home','01','Trang chủ'],['projects','02','Dự án'],['about','03','Giới thiệu'],['contact','04','Liên hệ'],['library','05','Thư viện ảnh'],['drive','06','Đồng bộ Drive'],['publish','07','Sao lưu']];
const TITLES={library:['05 / Library','Thư viện ảnh','Image <em>library</em>'],drive:['06 / Drive','Đồng bộ Drive','Google <em>Drive</em>'],'':['Tổng quan','Dashboard','Welcome <em>back</em>'],home:['01 / Home','Trang chủ','Hero <em>section</em>'],projects:['02 / Projects','Dự án','Selected <em>Work</em>'],about:['03 / About','Giới thiệu','About <em>me</em>'],contact:['04 / Contact','Liên hệ','Let’s <em>talk</em>'],publish:['05 / Publish','Xuất bản','Go <em>live</em>']};
const app=$('#app');
let lastView='';

function shell(inner,r0){
 const t=TITLES[r0]||TITLES[''];
 return `<div class="shell"><aside class="side"><div class="brand"><div class="serif">${esc(S.data.name||'Portfolio')}<em>.</em></div><small>Admin · ${esc(S.data.role||'')}</small></div>
 <nav class="nav" aria-label="Các mục quản trị">${NAV.map(n=>`<a href="#/${n[0]}" class="${n[0]===r0?'act':''}"${n[0]===r0?' aria-current="page"':''}><i>${n[1]}</i>${n[2]}${n[0]==='projects'?`<span class="cnt">${S.data.projects.length}</span>`:''}</a>`).join('')}</nav>
 <div class="who"><span>Đang đăng nhập</span><b>${esc(who())}</b><div class="row"><a class="btn sm" href="../" target="_blank" rel="noopener">${ic('ext')} Xem web</a><button class="btn sm" data-act="logout">${ic('out')} Thoát</button></div></div></aside>
 <main class="main"><div class="top"><div><span class="eyebrow">${t[0]}</span><h1>${t[2]}</h1></div><div class="r"><span id="chip" class="chip"></span><button class="btn on" data-act="gh-save">${ic('up')} Lưu &amp; cập nhật web</button></div></div>
 ${S.conflict?`<div class="notice"><span>Website đã được cập nhật kể từ lần bạn bắt đầu chỉnh sửa. Bản nháp của bạn vẫn được giữ — xuất bản sẽ ghi đè nội dung đang chạy.</span><button class="btn sm" data-act="discard">Bỏ bản nháp, lấy từ website</button></div>`:''}
 <div class="page" id="view">${inner}</div></main></div>`;
}
function render(keep){
 if(!authed()){app.innerHTML=loginHTML();bindLogin();document.title='Đăng nhập · Quản trị Portfolio';return;}
 if(!S.data){app.innerHTML='<div class="login"><div class="lg box"><p>Đang tải dữ liệu…</p></div></div>';return;}
 const r=S.route,r0=r[0]||'';let inner;
 const y=window.scrollY,sameView=keep&&lastView===r.join('/');
 if(r0==='library')inner=libView();else if(r0==='drive')inner=driveView();else if(r0==='home')inner=homeView();else if(r0==='projects')inner=r[1]?projView(r[1]):projList();else if(r0==='about')inner=aboutView();else if(r0==='contact')inner=contactView();else if(r0==='publish')inner=publishView();else inner=dashView();
 const t=TITLES[r0]||TITLES[''];document.title=t[1]+' · Quản trị Portfolio';
 app.innerHTML=shell(inner,TITLES[r0]?r0:'');
 if(!sameView)$('#view').classList.add('page');else $('#view').classList.remove('page');
 afterRender();updChip();
 if(sameView)window.scrollTo(0,y);else if(lastView!==r.join('/'))window.scrollTo(0,0);
 lastView=r.join('/');
 if(S.focus){const f=S.focus;S.focus=null;const box=$(`[data-sortable="${f.path}"]`);if(box){const it=$$('.sx',box)[f.to];if(it){const g=$('.grip',it);if(g)g.focus();}}}
}
function route(){S.route=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean).map(decodeURIComponent);
 if(S.route[0]==='projects'&&S.route[1]&&S.route[1]!=='new'&&!S.data.projects.some(p=>p.slug===S.route[1]))S.route=['projects'];
 render();}

/* ================= Trường nhập ================= */
const F=(label,path,o={})=>{
 const v=getp(S.data,path);
 const inner=o.area?`<textarea data-k="${path}" rows="${o.rows||3}" placeholder="${esc(o.ph||'')}">${esc(v)}</textarea>`:`<input data-k="${path}" ${o.norm?`data-norm="${o.norm}"`:''} type="${o.type||'text'}" value="${esc(v)}" placeholder="${esc(o.ph||'')}" ${o.list?`list="${o.list}"`:''} ${o.inputmode?`inputmode="${o.inputmode}"`:''} autocomplete="off">`;
 return `<label class="f ${o.cls||''}"><span class="lb">${label}</span>${inner}${o.hint?`<small class="hint">${o.hint}</small>`:''}</label>`;
};
const RTF=(label,path,o={})=>`<div class="f"><span class="lb">${label}</span><div class="rt"><div class="rt-bar" role="toolbar" aria-label="Định dạng chữ">
 <button type="button" data-cmd="bold" title="In đậm"><b>B</b></button><button type="button" data-cmd="italic" title="In nghiêng"><i>I</i></button><button type="button" data-cmd="underline" title="Gạch chân"><u>U</u></button><span class="sp"></span>
 <button type="button" data-cmd="fontSize" data-v="2" title="Chữ nhỏ">A−</button><button type="button" data-cmd="fontSize" data-v="3" title="Chữ thường">A</button><button type="button" data-cmd="fontSize" data-v="5" title="Chữ lớn">A+</button><span class="sp"></span>
 <button type="button" class="sw" data-cmd="foreColor" data-v="#ff6a1a" style="background:#ff6a1a" title="Màu cam" aria-label="Màu cam"></button><button type="button" class="sw" data-cmd="foreColor" data-v="#f4c9a6" style="background:#f4c9a6" title="Màu đào" aria-label="Màu đào"></button><button type="button" class="sw" data-cmd="foreColor" data-v="#ffffff" style="background:#fff" title="Màu trắng" aria-label="Màu trắng"></button><span class="sp"></span>
 <button type="button" data-cmd="removeFormat" title="Xóa định dạng">Tx</button></div>
 <div class="rt-ed ${o.sm?'sm':''}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(label)}" data-rt="${path}" data-ph="${esc(o.ph||'')}"></div></div>${o.hint?`<small class="hint">${o.hint}</small>`:''}</div>`;

/* RT: làm sạch HTML giống hệt website (chỉ cho phép b,i,u, font màu/cỡ) */
function RTH(h){h=String(h==null?'':h);const e=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 if(!/<[a-z]/i.test(h))return e(h).replace(/\n/g,'<br>');
 const Z={1:'.75em',2:'.85em',3:'1em',4:'1.15em',5:'1.4em',6:'1.8em',7:'2.4em'},FN=['Cormorant Garamond','Montserrat','Georgia','Times New Roman','Arial','Courier New'];
 const w=n=>{let o='';[].forEach.call(n.childNodes,c=>{if(c.nodeType==3){o+=e(c.nodeValue);return;}if(c.nodeType!=1)return;const t=c.tagName.toLowerCase();if(t=='script'||t=='style')return;const q=w(c);
  if(t=='br'){o+='<br>';return;}
  if(t=='div'||t=='p'){o+=(o&&!/<br>$/.test(o)?'<br>':'')+q;return;}
  if(/^(b|strong|i|em|u|s|strike)$/.test(t)){o+='<'+t+'>'+q+'</'+t+'>';return;}
  if(t=='font'||t=='span'){let st='',f=c.getAttribute('face')||c.style.fontFamily,sz=c.getAttribute('size'),k=c.getAttribute('color')||c.style.color;
   if(f){f=f.replace(/["']/g,'').split(',')[0].trim();if(FN.indexOf(f)>=0)st+="font-family:'"+f+"';";}
   if(sz&&Z[sz])st+='font-size:'+Z[sz]+';';
   if(k&&/^(#[0-9a-f]{3,8}|rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\))$/i.test(k.trim()))st+='color:'+k.trim()+';';
   o+=st?'<span style="'+st+'">'+q+'</span>':q;return;}
  o+=q;});return o;};
 return w(new DOMParser().parseFromString('<body>'+h,'text/html').body);}
function rtOut(el){
 const h=el.innerHTML;
 if(!/<(b|strong|i|em|u|s|strike|font|span)[\s>]/i.test(h))return el.innerText.replace(/\r/g,'').replace(/\n+$/,'').trim();
 return RTH(h).replace(/^(<br>)+|(<br>)+$/g,'');
}

/* ================= Tổng quan ================= */
function dashView(){
 const D=S.data,pub=D.projects.filter(p=>p.status!=='draft').length,imgs=D.projects.reduce((n,p)=>n+p.images.length,0);
 return `<div class="stats"><div><b>${D.projects.length}</b><span>Dự án</span></div><div><b>${pub}</b><span>Đang hiển thị</span></div><div><b>${imgs}</b><span>Hình ảnh</span></div><div><b>${D.services.length}</b><span>Dịch vụ</span></div></div>
 <div class="bento">
  <a class="t" href="#/home"><small>01 / Home</small><h3>Trang chủ</h3><p>Họ tên, nghề nghiệp, câu giới thiệu, trạng thái và khẩu hiệu hiển thị ngay đầu website.</p><span class="go">${ic('arrow')}</span></a>
  <a class="t" href="#/projects"><small>02 / Projects</small><h3>Dự án thiết kế</h3><p>Tạo, sửa, sắp xếp dự án. Mỗi dự án có đầy đủ thông tin chi tiết, kéo thả ảnh và chọn ảnh bìa.</p><span class="go">${ic('arrow')}</span></a>
  <a class="t" href="#/about"><small>03 / About</small><h3>Giới thiệu</h3><p>Ảnh chân dung, lời giới thiệu, từ khóa, câu nổi bật và danh sách dịch vụ.</p><span class="go">${ic('arrow')}</span></a>
  <a class="t" href="#/contact"><small>04 / Contact</small><h3>Liên hệ</h3><p>Email nhận form liên hệ, số điện thoại, địa chỉ và các mạng xã hội.</p><span class="go">${ic('arrow')}</span></a>
 </div>
 <div class="box" style="margin-top:22px"><div class="bh"><div><span class="eyebrow">05 / Publish</span><h2>Đưa thay đổi lên website</h2></div><a class="btn on" href="#/publish">${ic('up')} Xuất bản</a></div>
  <ol class="steps"><li><span>Chỉnh sửa nội dung ở các mục bên trái — mọi thay đổi được <b>tự động lưu nháp</b> trong trình duyệt.</span></li><li><span>Vào mục <b>Xuất bản</b> và tải file <b>.zip</b> của toàn bộ website.</span></li><li><span>Vào Netlify → <b>Deploys</b>, kéo file .zip vào khung <i>“Drag and drop”</i>. Vài giây sau website cập nhật.</span></li></ol></div>`;
}

/* ================= Trang chủ ================= */
function homePv(){
 const D=S.data,first=D.projects.find(p=>p.status!=='draft'&&p.images[0]);
 const shown=new Set(D.projects.filter(p=>p.status!=='draft').flatMap(p=>p.images)),bg=(D.slides||[]).find(x=>shown.has(x))||(first&&covOf(first));
 return `<div class="hpv" style="${bg?`background-image:url('${esc(imgSrc(bg))}')`:''}"><div class="in"><div><small>I’M</small><div class="nm">${esc(D.name)}</div><div class="ro">${esc(D.role)}</div><p class="it">${esc(D.intro)}</p><span class="pill">${esc(D.status)}</span></div>
 <div><p class="sc">${esc(D.slogan)}</p><ul>${D.services.map(s=>`<li>${esc(s.title)}</li>`).join('')}</ul></div></div><div class="big">PORTFOLIO</div></div>`;
}
function homeView(){
 return `<div class="stack"><div><span class="eyebrow" style="margin-bottom:12px">Xem trước</span><div id="pv-home">${homePv()}</div></div>
 <div class="box stack"><div><span class="eyebrow">Hero</span><h2 class="serif" style="font-size:30px;color:var(--peach)">Thông tin đầu trang</h2></div>
 <div class="g2">${F('Họ tên','name',{ph:'Nguyễn Văn A'})}${F('Nghề nghiệp','role',{ph:'Interior Designer'})}</div>
 ${F('Câu giới thiệu','intro',{area:1,rows:3,hint:'Hiển thị dưới tên ở trang chủ.'})}
 <div class="g2">${F('Dòng trạng thái','status',{ph:'Available for projects',hint:'Nhãn nhỏ có chấm cam, ví dụ “Available for projects”.'})}${F('Khẩu hiệu','slogan',{ph:'Design that tells your story'})}</div>
 <p class="hint">Danh sách dịch vụ ở cột phải trang chủ lấy từ mục <a href="#/about" style="color:var(--acc)">Giới thiệu → Dịch vụ</a>. Chọn ảnh nền trang chủ ở khung bên dưới.</p></div>${slidePick()}</div>`;
}
function slidePick(){
 const sel=(S.data.slides=S.data.slides||[]),list=S.data.projects.filter(p=>p.status!=='draft'&&p.images.length);
 const live=sel.filter(x=>list.some(p=>p.images.includes(x)));
 return `<div class="box stack"><div><span class="eyebrow">Slideshow</span><h2 class="serif" style="font-size:30px;color:var(--peach)">Ảnh nền trang chủ</h2></div>
 <p class="hint">Bấm vào ảnh để chọn hoặc bỏ chọn. Ảnh chạy theo thứ tự số. Nếu không chọn ảnh nào, web dùng ảnh bìa của từng dự án.</p>
 <div class="row"><span>Đã chọn: <b>${live.length}</b></span>${sel.length?'<button class="btn sm" data-act="sl-clear">Bỏ chọn tất cả</button>':''}</div>
 ${list.map(p=>`<div><b>${esc(p.title||p.slug)}</b><div class="slp">${p.images.map(src=>{const n=live.indexOf(src)+1;return `<button type="button" class="${n?'on':''}" aria-pressed="${!!n}" data-act="sl-toggle" data-src="${esc(src)}"><img loading="lazy" alt="" src="${esc(imgSrc(src))}">${n?`<i>${n}</i>`:''}</button>`;}).join('')}</div></div>`).join('')}</div>`;
}

/* ================= Dự án — danh sách ================= */
function pcard(p,i,sortable){
 const cov=covOf(p),dr=p.status==='draft';
 return `<article class="pc sx c${i%3} ${dr?'is-draft':''}" data-i="${i}" style="${cov?`background-image:url('${esc(imgSrc(cov))}')`:''}">
 <a class="pc-open" href="#/projects/${esc(p.slug)}" aria-label="Sửa dự án ${esc(p.title)}"></a>
 <div class="pc-top">${sortable?`<button type="button" class="ib grip" aria-label="Kéo để đổi vị trí dự án ${esc(p.title)}" title="Kéo để đổi vị trí (hoặc dùng phím mũi tên)">${ic('grip')}</button>`:'<span></span>'}
 <span class="pc-acts"><button type="button" class="ib" data-act="proj-toggle" data-i="${i}" title="${dr?'Đăng dự án lên website':'Chuyển về bản nháp'}" aria-label="${dr?'Đăng dự án':'Chuyển về nháp'}">${ic(dr?'eyeoff':'eye')}</button><button type="button" class="ib" data-act="proj-dup" data-i="${i}" title="Nhân bản" aria-label="Nhân bản">${ic('copy')}</button><button type="button" class="ib dng" data-act="proj-del" data-i="${i}" title="Xóa dự án" aria-label="Xóa dự án">${ic('trash')}</button></span></div>
 <div class="pc-gl"><i>${pad(i+1)}</i><div class="serif">${esc(p.title)||'(Chưa đặt tên)'}</div><span>${esc(p.type)}</span><br><em class="bd">${dr?'Bản nháp':'Đang hiển thị'} · ${p.images.length} ảnh</em></div></article>`;
}
function plistHTML(){
 const q=S.q.trim().toLowerCase(),f=S.filter,all=S.data.projects;
 const filtering=!!q||f!=='all';
 const rows=all.map((p,i)=>[p,i]).filter(([p])=>(f==='all'||(f==='draft')===(p.status==='draft'))&&(!q||(p.title+' '+p.type+' '+p.location).toLowerCase().includes(q)));
 const add=`<button type="button" class="pnew" data-act="proj-new"><span class="pl">${ic('plus',22)}</span>Dự án mới</button>`;
 if(!all.length)return `<div class="pgrid" data-sortable="projects" data-dir="x">${add}</div>`;
 return `<div class="pgrid" data-sortable="projects" data-dir="x">${rows.map(([p,i])=>pcard(p,i,!filtering)).join('')}${filtering?'':add}</div>${rows.length?'':'<div class="empty" style="margin-top:18px">Không có dự án nào khớp.</div>'}`;
}
function projList(){
 return `<div class="bh"><div><p>Thứ tự ở đây chính là thứ tự trên website (và slideshow trang chủ). Kéo biểu tượng ${ic('grip')} trên mỗi thẻ để đổi vị trí. Dự án ở trạng thái <b>nháp</b> sẽ không hiển thị trên website.</p></div><button class="btn on" data-act="proj-new">${ic('plus')} Dự án mới</button></div>
 <div class="tools"><label class="f"><span class="sr">Tìm dự án</span><input id="q" type="search" placeholder="Tìm theo tên, loại, địa điểm…" value="${esc(S.q)}"></label>
 <div class="seg" role="group" aria-label="Lọc dự án">${[['all','Tất cả'],['pub','Đang hiển thị'],['draft','Bản nháp']].map(x=>`<button type="button" data-act="filter" data-v="${x[0]}" class="${S.filter===x[0]?'on':''}">${x[1]}</button>`).join('')}</div></div>
 <div id="plist">${plistHTML()}</div>`;
}

/* ================= Dự án — chỉnh sửa ================= */
const TYPES=['Apartment','Townhouse','Villa','Penthouse','Café','Restaurant','Studio','Office','Showroom','Retail','Hotel','Spa'];
function projView(slug){
 const i=S.data.projects.findIndex(p=>p.slug===slug),p=S.data.projects[i],P=`projects.${i}.`,dr=p.status==='draft';
 const det=[['Địa điểm · Location','location','Quận 2, TP. Hồ Chí Minh'],['Diện tích · Area','area','120 m²'],['Năm · Year','year','2025'],['Phong cách · Style','style','Minimalist ấm áp'],['Khách hàng · Client','client','Gia đình A'],['Công ty thực hiện · Company','company','AN KHOA Design'],['Hạng mục · Scope','scope','Thiết kế & thi công'],['Vật liệu · Materials','materials','Gỗ sồi, đá travertine'],['Thiết kế · Design','designer','Tên nhà thiết kế'],['Chụp ảnh · Photography','photographer','Tên nhiếp ảnh gia'],['Tình trạng · Status','phase','Đã hoàn thiện']];
 return `<datalist id="types">${TYPES.map(t=>`<option value="${t}">`).join('')}</datalist>
 <a class="crumb" href="#/projects">${ic('back')} Tất cả dự án</a>
 <div class="stack">
 <div class="box stack"><div class="bh" style="margin:0"><div><span class="eyebrow">Thông tin cơ bản</span><h2>${esc(p.title)||'Dự án mới'}</h2></div>
  <div class="seg" role="group" aria-label="Trạng thái"><button type="button" data-act="proj-status" data-v="published" class="${dr?'':'on'}">Đang hiển thị</button><button type="button" data-act="proj-status" data-v="draft" class="${dr?'on':''}">Bản nháp</button></div></div>
  <div class="g2">${F('Tên dự án',P+'title',{ph:'Ember'})}${F('Loại công trình',P+'type',{ph:'Apartment',list:'types'})}</div>
  ${F('Mã đường dẫn (slug)',P+'slug',{norm:'slug',hint:`Địa chỉ trang dự án: <b>…/#du-an-${esc(p.slug)}</b>. Chỉ gồm chữ thường không dấu, số và gạch ngang. ${isLive(p.slug)?'<b style="color:var(--peach)">Dự án đã đăng — đổi mã sẽ đổi đường dẫn cũ.</b>':'Tự động tạo từ tên dự án.'}`})}</div>
 <div class="box stack"><div><span class="eyebrow">Chi tiết dự án</span><p class="hint">Các mục để trống sẽ không hiển thị (trừ địa điểm, diện tích, năm luôn hiện dấu “—”).</p></div><div class="g3">${det.map(d=>F(d[0],P+d[1],{ph:d[2]})).join('')}</div></div>
 <div class="box stack"><div><span class="eyebrow">Mô tả</span></div>${RTF('Ý tưởng, vật liệu và giải pháp thiết kế',P+'desc',{ph:'Mô tả ngắn về dự án…',hint:'Hỗ trợ in đậm, in nghiêng, gạch chân, màu và cỡ chữ.'})}</div>
 <div class="box dz" data-drop="proj:${i}"><div class="bh"><div><span class="eyebrow">Hình ảnh · ${p.images.length}</span><h2>Thư viện ảnh</h2></div><button type="button" class="btn" data-act="img-add" data-i="${i}">${ic('up')} Tải ảnh lên</button></div>
  <div class="legend"><span><i class="ib">${ic('grip')}</i> Kéo để đổi vị trí</span><span><i class="ib">${ic('star')}</i> Chọn làm ảnh bìa</span><span><i class="ib">${ic('trash')}</i> Xóa ảnh</span><span>Ảnh bìa độc lập với thứ tự ảnh: chọn ảnh nào cũng được. Có thể kéo thả file từ máy vào khung này.</span></div>
  ${igridHTML(i)}</div></div>
 <div class="bar"><div class="l"><a class="btn" href="#/projects">${ic('back')} Danh sách</a></div><div class="r"><button class="btn" data-act="proj-dup" data-i="${i}">${ic('copy')} Nhân bản</button><button class="btn dng" data-act="proj-del" data-i="${i}">${ic('trash')} Xóa dự án</button></div></div>`;
}
function igridHTML(i){
 const p=S.data.projects[i];
 return `<div class="igrid" data-sortable="projects.${i}.images" data-dir="x">${p.images.map((src,k)=>{const ic0=src===covOf(p);return `<figure class="im sx ${ic0?'is-cover':''}"><img src="${esc(imgSrc(src))}" alt="Ảnh ${k+1} của ${esc(p.title)}" loading="lazy" draggable="false" data-act="img-view" data-i="${i}" data-n="${k}" onerror="this.classList.add('bad')">
 <button type="button" class="ib grip" aria-label="Kéo để đổi vị trí ảnh ${k+1}" title="Kéo để đổi vị trí (hoặc dùng phím mũi tên)">${ic('grip')}</button>
 <button type="button" class="ib dng del" data-act="img-del" data-i="${i}" data-n="${k}" aria-label="Xóa ảnh ${k+1}" title="Xóa ảnh">${ic('trash')}</button>
 <button type="button" class="ib star ${ic0?'on':''}" data-act="img-cover" data-i="${i}" data-n="${k}" aria-pressed="${ic0}" aria-label="${ic0?'Đây là ảnh bìa':'Đặt ảnh '+(k+1)+' làm ảnh bìa'}" title="${ic0?'Đây là ảnh bìa':'Đặt làm ảnh bìa'}">${ic(ic0?'starF':'star')}</button>
 ${ic0?'<span class="cvb">Ảnh bìa</span>':''}<span class="num">${pad(k+1)}</span></figure>`;}).join('')}
 <button type="button" class="iadd" data-act="img-add" data-i="${i}">${ic('plus',22)}Thêm ảnh</button></div>`;
}
const covOf=p=>p.images.includes(p.cover)?p.cover:p.images[0];
const isLive=slug=>{try{return JSON.parse(S.baseStr).projects.some(p=>p.slug===slug);}catch(e){return false;}};
function uniqueSlug(base,except){
 base=slugify(base)||'du-an';let s=base,n=2;
 while(S.data.projects.some(p=>p!==except&&p.slug===s))s=base+'-'+n++;
 return s;
}

/* ================= Giới thiệu ================= */
function aboutView(){
 const D=S.data,A=D.about;
 return `<div class="two" style="grid-template-columns:minmax(0,.55fr) minmax(0,1.45fr)">
 <div class="ph dz pic-dz" data-drop="portrait"><div class="pw"><div class="pic">${D.portrait?`<img src="${esc(imgSrc(D.portrait))}" alt="Ảnh chân dung" onerror="this.style.opacity=.2">`:''}<button type="button" class="ib" data-act="portrait-pick" title="Đổi ảnh chân dung" aria-label="Đổi ảnh chân dung">${ic('up')}</button></div></div>
  <div class="acts"><button class="btn sm" data-act="portrait-pick">${ic('up')} Đổi ảnh chân dung</button></div><p class="hint" style="margin-top:12px">Ảnh được cắt theo khung vòm. Nên dùng ảnh dọc, mặt ở phần trên. Có thể kéo thả file vào khung.</p></div>
 <div class="stack">
  <div class="box stack"><div><span class="eyebrow">Giới thiệu bản thân</span></div>${F('Câu chào','about.greeting',{ph:'Xin chào, tôi là …'})}
   <div class="f"><span class="lb">Các đoạn giới thiệu</span><div class="slist" data-sortable="about.paragraphs" data-dir="y">${A.paragraphs.map((p,k)=>`<div class="srow sx"><button type="button" class="ib grip" aria-label="Kéo để đổi vị trí đoạn ${k+1}" title="Kéo để đổi vị trí">${ic('grip')}</button>${RTF('Đoạn '+(k+1),`about.paragraphs.${k}`,{sm:1,ph:'Nội dung đoạn văn…'})}<button type="button" class="ib dng" data-act="para-del" data-n="${k}" aria-label="Xóa đoạn ${k+1}" title="Xóa đoạn">${ic('trash')}</button></div>`).join('')}</div><div><button type="button" class="btn sm" data-act="para-add">${ic('plus')} Thêm đoạn</button></div></div>
   <div class="f"><span class="lb">Từ khóa</span><div class="tags" data-sortable="about.tags" data-dir="x">${A.tags.map((t,k)=>`<span class="tg sx"><button type="button" class="ib grip" aria-label="Kéo để đổi vị trí từ khóa">${ic('grip')}</button><input data-k="about.tags.${k}" value="${esc(t)}" aria-label="Từ khóa ${k+1}"><button type="button" class="ib" data-act="tag-del" data-n="${k}" aria-label="Xóa từ khóa">${ic('x')}</button></span>`).join('')}<button type="button" class="btn sm" data-act="tag-add">${ic('plus')} Thêm</button></div></div>
   ${F('Câu nổi bật','about.quote',{ph:'Luôn bắt đầu bằng việc lắng nghe.',hint:'Hiển thị trong ô cam ở trang About.'})}</div>
  <div class="box stack"><div class="bh" style="margin:0"><div><span class="eyebrow">Dịch vụ</span><p>Hiển thị ở trang About và cột phải trang chủ. Kéo ${ic('grip')} để đổi thứ tự.</p></div><button type="button" class="btn sm" data-act="svc-add">${ic('plus')} Thêm dịch vụ</button></div>
   <div class="slist" data-sortable="services" data-dir="y">${D.services.map((s,k)=>`<div class="srow sx"><button type="button" class="ib grip" aria-label="Kéo để đổi vị trí dịch vụ ${k+1}" title="Kéo để đổi vị trí">${ic('grip')}</button><div class="stack" style="gap:12px"><div class="nn">${pad(k+1)}</div>${F('Tên dịch vụ',`services.${k}.title`,{ph:'Concept Design'})}${F('Mô tả ngắn',`services.${k}.desc`,{area:1,rows:2,ph:'Ý tưởng, tinh thần và định hướng vật liệu…'})}</div><button type="button" class="ib dng" data-act="svc-del" data-n="${k}" aria-label="Xóa dịch vụ ${k+1}" title="Xóa dịch vụ">${ic('trash')}</button></div>`).join('')}</div></div>
 </div></div>`;
}

/* ================= Liên hệ ================= */
const NETS=['Instagram','Behance','Facebook','Pinterest','LinkedIn','TikTok','YouTube','Zalo'];
function contactView(){
 const C=S.data.contact;
 return `<datalist id="nets">${NETS.map(n=>`<option value="${n}">`).join('')}</datalist><div class="stack">
 <div class="box stack"><div><span class="eyebrow">Thông tin liên hệ</span></div>${RTF('Lời nhắn đầu trang Contact','contact.text',{sm:1,ph:'Bạn đang có một không gian cần thiết kế?…'})}
  <div class="g3">${F('Email','contact.email',{type:'email',ph:'email@cuaban.com',inputmode:'email',hint:'Biểu mẫu liên hệ sẽ mở ứng dụng email gửi tới địa chỉ này.'})}${F('Số điện thoại','contact.phone',{type:'tel',ph:'+84 900 000 000',inputmode:'tel'})}${F('Địa chỉ / Studio','contact.location',{ph:'Hồ Chí Minh, Việt Nam',hint:'Cũng hiển thị ở trang About.'})}</div></div>
 <div class="box stack"><div class="bh" style="margin:0"><div><span class="eyebrow">Mạng xã hội</span><p>Hiển thị ở trang Contact và chân trang. Kéo ${ic('grip')} để đổi thứ tự.</p></div></div>
  <div class="slist" data-sortable="contact.socials" data-dir="y">${C.socials.map((s,k)=>`<div class="srow sx"><button type="button" class="ib grip" aria-label="Kéo để đổi vị trí mạng xã hội ${k+1}" title="Kéo để đổi vị trí">${ic('grip')}</button><div class="g2" style="gap:12px">${F('Tên',`contact.socials.${k}.name`,{ph:'Instagram',list:'nets'})}${F('Đường dẫn',`contact.socials.${k}.url`,{ph:'https://instagram.com/tenban',norm:'url',inputmode:'url'})}</div><button type="button" class="ib dng" data-act="soc-del" data-n="${k}" aria-label="Xóa mạng xã hội ${k+1}" title="Xóa">${ic('trash')}</button></div>`).join('')||'<div class="empty">Chưa có mạng xã hội nào.</div>'}</div>
  <div class="quick"><span class="hint" style="align-self:center">Thêm nhanh:</span>${NETS.map(n=>`<button type="button" class="btn sm" data-act="soc-add" data-v="${n}">${ic('plus',12)} ${n}</button>`).join('')}</div></div></div>`;
}

/* ================= Xuất bản ================= */
function publishView(){
 return `<div class="stack"><div class="box stack"><div><span class="eyebrow">Công cụ</span><h2 class="serif" style="font-size:30px;color:var(--peach)">Sao lưu &amp; khôi phục</h2></div>
 <div style="display:flex;gap:12px;flex-wrap:wrap"><button class="btn" data-act="backup">${ic('dl')} Tải site.json</button><button class="btn" data-act="restore">${ic('up')} Nạp từ site.json</button><button class="btn dng" data-act="discard">${ic('trash')} Bỏ bản nháp</button></div>
 <p class="hint">Nội dung lưu trên Supabase. Bấm “Lưu &amp; cập nhật web” để đưa thay đổi lên.</p><input type="file" id="rf" accept="application/json,.json" hidden></div></div>`;
}
/* --- đóng gói zip (không cần thư viện ngoài) --- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;}
function makeZip(entries){
 const enc=new TextEncoder(),parts=[],cen=[];let off=0;const d=new Date();
 const dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF,dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
 for(const e of entries){
  const nm=enc.encode(e.name),crc=crc32(e.bytes),sz=e.bytes.length;
  const lh=new DataView(new ArrayBuffer(30));
  lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,dt,true);lh.setUint16(12,dd,true);lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);lh.setUint16(26,nm.length,true);lh.setUint16(28,0,true);
  parts.push(lh.buffer,nm,e.bytes);
  const ch=new DataView(new ArrayBuffer(46));
  ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,dt,true);ch.setUint16(14,dd,true);ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,off,true);
  cen.push(ch.buffer,nm);off+=30+nm.length+sz;
 }
 const cs=cen.reduce((a,b)=>a+b.byteLength,0),end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);end.setUint32(12,cs,true);end.setUint32(16,off,true);
 return new Blob([...parts,...cen,end.buffer],{type:'application/zip'});
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
async function fetchBytes(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error(url+' → '+r.status);return new Uint8Array(await r.arrayBuffer());}
async function exportZip(){
 const btn=$('#xp'),prog=$('#prog'),msg=$('#xmsg');
 btn.disabled=true;prog.hidden=false;msg.textContent='Đang đóng gói…';
 const setP=(n,t)=>{$('i',prog).style.width=Math.round(n/t*100)+'%';msg.textContent=`Đang đóng gói… ${n}/${t}`;};
 try{
  const D=canon(S.data),enc=new TextEncoder(),entries=[],missing=[];
  entries.push({name:'content/site.json',bytes:enc.encode(JSON.stringify(D,null,2)+'\n')});
  const paths=new Set();if(D.portrait)paths.add(D.portrait);D.projects.forEach(p=>p.images.forEach(i=>paths.add(i)));
  const statics=[['index.html','../index.html',1],['admin/index.html','index.html',1],['admin/admin.css','admin.css',1],['admin/admin.js','admin.js',1]];
  ['favicon.ico','favicon.svg','favicon.png','robots.txt','sitemap.xml'].forEach(f=>statics.push([f,'../'+f,0]));
  const total=statics.length+paths.size;let n=0;
  for(const [name,url,must] of statics){
   try{const b=await fetchBytes(url);if(!/html/.test(name)||b.length)entries.push({name,bytes:b});}
   catch(e){if(must){throw new Error('Không đọc được '+name+'. Hãy mở trang admin qua địa chỉ website (không mở trực tiếp file).');}}
   setP(++n,total);
  }
  for(const p of paths){
   if(!/^img\//.test(p)){n++;continue;} // ảnh liên kết ngoài thì giữ nguyên
   try{const v=BL.get(p);const b=v?new Uint8Array(await v.blob.arrayBuffer()):await fetchBytes('../'+encodeURI(p));entries.push({name:p,bytes:b});}
   catch(e){missing.push(p);}
   setP(++n,total);
  }
  const blob=makeZip(entries),d=new Date(),name=`website-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.zip`;
  download(blob,name);
  S.exported=`${name} (${(blob.size/1048576).toFixed(1)} MB)`;
  msg.innerHTML=`<span class="ok">✓ Đã tạo ${esc(S.exported)}.</span> Làm tiếp bước 2.`+(missing.length?`<br><b style="color:var(--bad)">Thiếu ${missing.length} ảnh không đọc được và đã bị bỏ qua:</b> ${esc(missing.join(', '))}`:'');
  toast('Đã tạo gói website. Kéo file .zip vào Netlify để xuất bản.',{ms:5000});
 }catch(e){msg.innerHTML=`<b style="color:var(--bad)">${esc(e.message||'Không thể đóng gói')}</b>`;}
 btn.disabled=false;setTimeout(()=>{prog.hidden=true;},600);
}

/* ================= Sau khi vẽ: gắn sắp xếp, soạn thảo, hiệu ứng ================= */
function afterRender(){
 $$('[data-sortable]').forEach(b=>sortable(b));
 $$('.rt-ed').forEach(el=>{el.innerHTML=RTH(getp(S.data,el.dataset.rt));});
 $$('.t').forEach(t=>t.addEventListener('pointermove',e=>{const r=t.getBoundingClientRect();t.style.setProperty('--mx',(e.clientX-r.left)+'px');t.style.setProperty('--my',(e.clientY-r.top)+'px');}));
}
/* --- kéo thả sắp xếp (chuột + cảm ứng + bàn phím) --- */
function sortable(box){
 if(box._sorted)return;box._sorted=true;
 const dir=box.dataset.dir||'x',items=()=>[...box.children].filter(c=>c.classList.contains('sx'));
 box.addEventListener('pointerdown',e=>{
  const h=e.target.closest('.grip');if(!h||!box.contains(h))return;
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const item=h.closest('.sx');if(!item||item.parentElement!==box)return;
  const from=items().indexOf(item);if(from<0)return;
  e.preventDefault();
  const r=item.getBoundingClientRect(),ox=e.clientX-r.left,oy=e.clientY-r.top;
  const ghost=item.cloneNode(true);ghost.classList.add('ghost');ghost.classList.remove('dragging');ghost.style.cssText=`width:${r.width}px;height:${r.height}px;left:${r.left}px;top:${r.top}px`;
  const line=document.createElement('div');line.className='dropline';
  document.body.append(ghost,line);item.classList.add('dragging');document.body.classList.add('drag');
  let px=e.clientX,py=e.clientY,to=from,alive=true;
  const place=()=>{
   ghost.style.left=px-ox+'px';ghost.style.top=py-oy+'px';
   const its=items();let best=0,bd=1e9;
   its.forEach((it,k)=>{const b=it.getBoundingClientRect(),inside=px>=b.left&&px<=b.right&&py>=b.top&&py<=b.bottom,d=inside?0:Math.hypot(px-(b.left+b.width/2),py-(b.top+b.height/2));if(d<bd){bd=d;best=k;}});
   const b=its[best].getBoundingClientRect(),after=dir==='y'?py>b.top+b.height/2:px>b.left+b.width/2;
   to=best+(after?1:0);
   line.style.cssText=dir==='y'?`left:${b.left}px;width:${b.width}px;top:${(after?b.bottom+6:b.top-6)-1.5}px;height:3px`:`left:${(after?b.right+7:b.left-7)-1.5}px;top:${b.top}px;height:${b.height}px;width:3px`;
  };
  const loop=()=>{if(!alive)return;if(py<90)scrollBy(0,-Math.min(26,(90-py)/3));else if(py>innerHeight-90)scrollBy(0,Math.min(26,(py-(innerHeight-90))/3));place();requestAnimationFrame(loop);};
  const mv=ev=>{px=ev.clientX;py=ev.clientY;};
  const end=ev=>{
   alive=false;removeEventListener('pointermove',mv);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);
   ghost.remove();line.remove();item.classList.remove('dragging');document.body.classList.remove('drag');
   if(ev.type==='pointerup'&&to!==from&&to!==from+1)reorder(box.dataset.sortable,from,to>from?to-1:to);
  };
  addEventListener('pointermove',mv);addEventListener('pointerup',end);addEventListener('pointercancel',end);loop();
 });
}
function reorder(path,from,to){
 const arr=getp(S.data,path);if(!arr||from===to||to<0||to>=arr.length)return;
 arr.splice(to,0,arr.splice(from,1)[0]);
 S.focus={path,to};changed();render(true);
}

/* ================= Hành động ================= */
function snap(msg){
 const before=clone(S.data);
 return()=>toast(msg,{action:()=>{S.data=before;changed();render(true);},label:'Hoàn tác'});
}
const ACT={
 'sl-toggle'(el){const a=S.data.slides,x=el.dataset.src,i=a.indexOf(x);if(i<0)a.push(x);else a.splice(i,1);changed();render(true);},
 'sl-clear'(){const u=snap('Đã bỏ chọn tất cả.');S.data.slides=[];changed();render(true);u();},
 logout(){logout();},
 filter(el){S.filter=el.dataset.v;$$('[data-act="filter"]').forEach(b=>b.classList.toggle('on',b===el));$('#plist').innerHTML=plistHTML();afterRender();},
 'proj-new'(){
  const p={slug:'',title:'Dự án mới',type:'',location:'',area:'',year:'',desc:'',status:'draft',images:[]};
  p.slug=uniqueSlug('du-an-moi');S.data.projects.push(p);AUTO.add(p);changed();location.hash='#/projects/'+p.slug;
 },
 'proj-dup'(el){
  const i=+el.dataset.i,o=S.data.projects[i],p=clone(o);p.title=(o.title||'Dự án')+' (bản sao)';p.slug=uniqueSlug(o.slug+'-copy');p.status='draft';
  S.data.projects.splice(i+1,0,p);AUTO.add(p);changed();toast('Đã nhân bản thành bản nháp.');location.hash='#/projects/'+p.slug;
 },
 async 'proj-del'(el){
  const i=+el.dataset.i,p=S.data.projects[i];
  if(!await confirmBox({title:'Xóa dự án?',text:`“${p.title||p.slug}” và danh sách ${p.images.length} ảnh của dự án sẽ bị gỡ khỏi website sau khi xuất bản.`,ok:'Xóa dự án',danger:true}))return;
  const u=snap('Đã xóa dự án.');S.data.projects.splice(i,1);changed();u();
  if(S.route[1])location.hash='#/projects';else render(true);
 },
 'proj-toggle'(el){const p=S.data.projects[+el.dataset.i];p.status=p.status==='draft'?'published':'draft';changed();toast(p.status==='draft'?'Đã chuyển về bản nháp (ẩn khỏi website).':'Dự án sẽ hiển thị trên website.');render(true);},
 'proj-status'(el){const p=S.data.projects[projIdx()];p.status=el.dataset.v;changed();$$('[data-act="proj-status"]').forEach(b=>b.classList.toggle('on',b===el));},
 'img-add'(el){S.pick={t:'proj',i:+el.dataset.i};$('#fi').multiple=true;$('#fi').click();},
 'portrait-pick'(){S.pick={t:'portrait'};$('#fi').multiple=false;$('#fi').click();},
 'img-cover'(el){const p=S.data.projects[+el.dataset.i],src=p.images[+el.dataset.n];if(!src||src===covOf(p))return;p.cover=src;changed();toast('Đã đặt làm ảnh bìa (thứ tự ảnh giữ nguyên).');render(true);},
 'img-del'(el){const p=S.data.projects[+el.dataset.i],u=snap('Đã xóa ảnh.');p.images.splice(+el.dataset.n,1);changed();u();render(true);},
 'img-view'(el){lightbox(S.data.projects[+el.dataset.i].images,+el.dataset.n);},
 'svc-add'(){S.data.services.push({title:'',desc:''});changed();render(true);setTimeout(()=>{const l=$$('[data-k^="services."][data-k$=".title"]');if(l.length)l[l.length-1].focus();});},
 'svc-del'(el){const u=snap('Đã xóa dịch vụ.');S.data.services.splice(+el.dataset.n,1);changed();u();render(true);},
 'para-add'(){S.data.about.paragraphs.push('');changed();render(true);setTimeout(()=>{const l=$$('.rt-ed');if(l.length)l[l.length-1].focus();});},
 'para-del'(el){const u=snap('Đã xóa đoạn.');S.data.about.paragraphs.splice(+el.dataset.n,1);changed();u();render(true);},
 'tag-add'(){S.data.about.tags.push('');changed();render(true);setTimeout(()=>{const l=$$('[data-k^="about.tags."]');if(l.length)l[l.length-1].focus();});},
 'tag-del'(el){S.data.about.tags.splice(+el.dataset.n,1);changed();render(true);},
 'soc-add'(el){S.data.contact.socials.push({name:el.dataset.v,url:''});changed();render(true);setTimeout(()=>{const l=$$('[data-k$=".url"]');if(l.length)l[l.length-1].focus();});},
 'soc-del'(el){const u=snap('Đã xóa liên kết.');S.data.contact.socials.splice(+el.dataset.n,1);changed();u();render(true);},
 export(){exportZip();},
 'gh-save'(){sbSave();},
 'lib-f'(el){S.lib=el.dataset.v;render(true);},
 'lib-view'(el){lightbox(libItems().map(x=>x.src),+el.dataset.n);},
 'dr-save'(){driveConnect();},
 'dr-backup'(){backupDrive();},
 backup(){download(new Blob([JSON.stringify(canon(S.data),null,2)+'\n'],{type:'application/json'}),'site.json');},
 restore(){$('#rf').click();},
 async discard(){
  if(!await confirmBox({title:'Bỏ bản nháp?',text:'Mọi thay đổi chưa xuất bản và ảnh tải lên chưa xuất bản sẽ bị xóa. Nội dung được nạp lại từ website.',ok:'Bỏ bản nháp',danger:true}))return;
  LS.del(DKEY);[...BL.keys()].forEach(dropBlob);S.conflict=false;S.exported=null;await loadData(true);route();toast('Đã nạp lại nội dung từ website.');
 }
};
const projIdx=()=>S.data.projects.findIndex(p=>p.slug===S.route[1]);

/* --- tải ảnh --- */
async function addFiles(files,tgt){
 files=[...files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(f.name));
 if(!files.length){toast('Chỉ nhận file ảnh (JPG, PNG, WebP…).');return;}
 if(tgt.t==='portrait')files=files.slice(0,1);
 const prefix=tgt.t==='portrait'?'portrait':(S.data.projects[tgt.i]||{}).slug||'img',t=toast(`Đang xử lý ảnh 0/${files.length}…`,{sticky:true});
 let ok=0,bad=0,dup=0;
 for(let k=0;k<files.length;k++){
  try{
   /* Tên file = tên dự án + dấu vân tay nội dung ảnh gốc: cùng một ảnh luôn ra cùng một tên */
   const h=await fingerprint(files[k]),tail=`-${h}.jpg`;
   if(tgt.t!=='portrait'&&S.data.projects[tgt.i].images.some(i=>String(i).endsWith(tail))){dup++;t.set(`Đang xử lý ảnh ${k+1}/${files.length}…`);continue;}
   toDrive(files[k],prefix,files[k].name);
   const blob=await shrink(files[k]),path=`img/${prefix}${tail}`;
   await putBlob(path,blob);
   if(tgt.t==='portrait')S.data.portrait=path;else S.data.projects[tgt.i].images.push(path);
   ok++;
  }catch(e){bad++;}
  t.set(`Đang xử lý ảnh ${k+1}/${files.length}…`);
 }
 t.close();changed();render(true);
 const msg=[`Đã thêm ${ok} ảnh`];if(dup)msg.push(`bỏ qua ${dup} ảnh đã có trong dự án này`);if(bad)msg.push(`${bad} ảnh không đọc được`);
 toast(msg.join(', ')+'.',{ms:dup?6000:undefined});
}
/* Dấu vân tay ảnh: SHA-256 của file gốc (10 ký tự đầu); nếu trình duyệt không hỗ trợ thì dùng hash đơn giản */
async function fingerprint(f){
 const buf=await f.arrayBuffer();
 if(window.crypto&&crypto.subtle){const d=new Uint8Array(await crypto.subtle.digest('SHA-256',buf));return [...d.slice(0,5)].map(b=>b.toString(16).padStart(2,'0')).join('');}
 let a=0x811c9dc5,b=0x1000193^buf.byteLength;const u=new Uint8Array(buf);
 for(let i=0;i<u.length;i++){a=Math.imul(a^u[i],0x01000193)>>>0;b=Math.imul(b+u[i],0x85ebca6b)>>>0;}
 return a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0').slice(0,2);
}
function lightbox(list,at){
 const el=document.createElement('div');el.id='lb';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
 const show=()=>{el.innerHTML=`<img src="${esc(imgSrc(list[at]))}" alt=""><span class="cn">${at+1} / ${list.length}</span><button class="ib x" aria-label="Đóng">${ic('x')}</button><button class="ib pv" aria-label="Ảnh trước">${ic('prev')}</button><button class="ib nx" aria-label="Ảnh sau">${ic('next')}</button>`;};
 const close=()=>{el.remove();removeEventListener('keydown',kd);};
 const go=d=>{at=(at+d+list.length)%list.length;show();};
 const kd=e=>{if(e.key==='Escape')close();if(e.key==='ArrowLeft')go(-1);if(e.key==='ArrowRight')go(1);};
 el.onclick=e=>{if(e.target.closest('.x')||e.target===el)close();else if(e.target.closest('.pv'))go(-1);else if(e.target.closest('.nx'))go(1);};
 addEventListener('keydown',kd);show();document.body.appendChild(el);
}

/* ================= Sự kiện chung ================= */
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b||!app.contains(b)&&!b.closest('#lb'))return;
 const f=ACT[b.dataset.act];if(f){if(b.tagName==='A')e.preventDefault();f(b);}
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='q'){S.q=el.value;$('#plist').innerHTML=plistHTML();afterRender();return;}
 if(el.dataset&&el.dataset.rt){setp(S.data,el.dataset.rt,rtOut(el));changed();return;}
 const k=el.dataset&&el.dataset.k;if(!k)return;
 setp(S.data,k,el.value);
 if(/^projects\.\d+\.title$/.test(k)){
  const p=S.data.projects[+k.split('.')[1]];
  if(AUTO.has(p)){p.slug=uniqueSlug(p.title||'du-an-moi',p);const sl=$(`[data-k="projects.${k.split('.')[1]}.slug"]`);if(sl)sl.value=p.slug;S.route=['projects',p.slug];history.replaceState(null,'','#/projects/'+p.slug);lastView='projects/'+p.slug;}
  const h=$('.box h2');if(h)h.textContent=p.title||'Dự án mới';
 }
 if(['name','role','intro','status','slogan'].includes(k)){const pv=$('#pv-home');if(pv)pv.innerHTML=homePv();}
 changed();
});
document.addEventListener('change',e=>{
 const el=e.target,n=el.dataset&&el.dataset.norm;
 if(el.id==='fi'){const t=S.pick;S.pick=null;if(t&&el.files.length)addFiles(el.files,t);el.value='';return;}
 if(el.id==='rf'){const f=el.files[0];el.value='';if(!f)return;f.text().then(t=>{try{const d=normalize(JSON.parse(t));if(!d.projects||!d.contact)throw 0;S.data=d;changed();toast('Đã nạp dữ liệu từ file. Nhớ bấm Xuất bản để đưa lên website.',{ms:5000});render();}catch(x){toast('File không hợp lệ.');}});return;}
 if(n==='slug'){const i=projIdx(),p=S.data.projects[i];AUTO.delete(p);p.slug=uniqueSlug(el.value||p.title,p);el.value=p.slug;S.route=['projects',p.slug];history.replaceState(null,'','#/projects/'+p.slug);lastView='projects/'+p.slug;changed();render(true);}
 if(n==='url'){let v=el.value.trim();if(v&&!/^(https?:|mailto:|tel:|#|\/)/i.test(v)){v='https://'+v.replace(/^\/+/,'');el.value=v;setp(S.data,el.dataset.k,v);changed();}}
});
/* soạn thảo văn bản */
document.addEventListener('mousedown',e=>{const b=e.target.closest('[data-cmd]');if(b)e.preventDefault();});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-cmd]');if(!b)return;
 const ed=$('.rt-ed',b.closest('.rt'));if(!ed)return;
 if(!ed.contains(document.getSelection().anchorNode))ed.focus();
 try{document.execCommand('styleWithCSS',false,false);}catch(x){}
 document.execCommand(b.dataset.cmd,false,b.dataset.v||null);
 setp(S.data,ed.dataset.rt,rtOut(ed));changed();
});
document.addEventListener('paste',e=>{const ed=e.target.closest&&e.target.closest('.rt-ed');if(!ed)return;e.preventDefault();const t=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,t);});
/* bàn phím trên biểu tượng kéo */
document.addEventListener('keydown',e=>{
 const g=e.target.closest&&e.target.closest('.grip');if(!g||!/^Arrow/.test(e.key))return;
 const box=g.closest('[data-sortable]'),it=g.closest('.sx');if(!box||!it)return;
 const idx=[...box.children].filter(c=>c.classList.contains('sx')).indexOf(it),d=/Left|Up/.test(e.key)?-1:1;
 e.preventDefault();reorder(box.dataset.sortable,idx,idx+d);
});
/* kéo file từ máy vào khung ảnh */
['dragenter','dragover'].forEach(t=>document.addEventListener(t,e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;const z=e.target.closest&&e.target.closest('[data-drop]');if(z){e.preventDefault();z.classList.add('over');}else e.preventDefault();}));
['dragleave','drop'].forEach(t=>document.addEventListener(t,e=>{const z=e.target.closest&&e.target.closest('[data-drop]');if(t==='dragleave'){if(z&&!z.contains(e.relatedTarget))z.classList.remove('over');return;}
 if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();$$('.dz.over').forEach(x=>x.classList.remove('over'));
 if(!z)return;const d=z.dataset.drop;addFiles(e.dataTransfer.files,d==='portrait'?{t:'portrait'}:{t:'proj',i:+d.split(':')[1]});}));
addEventListener('hashchange',()=>{if(S.data)route();});

/* ================= Khởi động ================= */
async function loadData(fresh){
 let srv=null;
 try{srv=normalize(await loadServer());}catch(e){}
 const draft=(()=>{try{return JSON.parse(LS.get(DKEY)||'null');}catch(e){return null;}})();
 if(srv&&!draft||fresh&&srv){S.data=srv;S.baseStr=canonStr(srv);LS.del(DKEY);S.conflict=false;return true;}
 if(draft&&draft.data){
  if(srv){
   const cur=canonStr(srv);
   if(draft.base===cur){S.data=normalize(draft.data);S.baseStr=cur;}
   else if(canonStr(draft.data)===cur){S.data=srv;S.baseStr=cur;LS.del(DKEY);} // đã xuất bản xong
   else{S.data=normalize(draft.data);S.baseStr=cur;S.conflict=true;}
  }else{S.data=normalize(draft.data);S.baseStr=draft.base||canonStr(draft.data);}
  return true;
 }
 return false;
}
async function boot(){
 if(!authed()){render();return;}
 app.innerHTML='<div class="login"><div class="lg box"><p>Đang tải dữ liệu…</p></div></div>';
 try{const all=await idbAll();Object.keys(all).forEach(p=>BL.set(p,{blob:all[p],url:URL.createObjectURL(all[p])}));}catch(e){}
 const ok=await loadData();
 if(!ok){app.innerHTML=`<div class="login"><div class="lg box"><span class="eyebrow">Lỗi</span><h1>Không đọc được <em>dữ liệu</em></h1><p class="sub">Không tải được <b>content/site.json</b>. Hãy mở trang admin qua địa chỉ website (https://…/admin/), không mở trực tiếp file trên máy.</p><button class="btn on" onclick="location.reload()">Thử lại</button><button class="btn" id="lo">Đăng xuất</button></div></div>`;$('#lo').onclick=logout;return;}
 await syncBlobs();gc();
 route();
}
boot();
})();
