
/* FoodCost R5 additive client. Load AFTER all existing scripts, including repairs-r4.js. */
(function(){
 'use strict';
 if(window.FOODCOST_R5)return;
 const app=window.FOODCOST_R5={build:'r5',revision:null,ready:false};
 const key=()=> 'foodcost-r5-pending-banner:'+currentUserEmail;
 function token(){return localStorage.getItem('foodUserToken')||'';}
 async function rpc(fn,params={},signal=null){
  const response=await fetch(COST_API_URL,{method:'POST',cache:'no-store',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({...params,fn,restaurantEmail:currentUserEmail,token:token()}),...(signal?{signal}:{})});
  if(!response.ok)throw new Error('HTTP '+response.status);
  let out;try{out=await response.json();}catch(e){throw new Error('العنوان المستخدم لم يُرجع JSON صالحاً. افحص نشر الدالة api على Supabase: '+COST_API_URL);}
  if(!out?.success){
   if(out?.authError)throw new Error('انتهت الجلسة أو لا تخص المطعم. سجّل الدخول مجدداً.');
   const error=new Error(out?.error||'استجابة غير صحيحة');error.code=out?.code;
   if(/دالة غير معروفة|unknown function/i.test(error.message))error.message='هذا النشر لا يدعم R5. الواجهة تستخدم: '+COST_API_URL+' — تأكد من نشر آخر نسخة من الدالة api على Supabase.';
   throw error;
  }
  return out;
 }
 app.rpc=rpc;
 function bannerId(value){try{const u=new URL(String(value));if(!['drive.google.com','lh3.googleusercontent.com'].includes(u.hostname))return u.href;return u.searchParams.get('id')||(u.pathname.match(/\/d\/([\w-]+)/)||[])[1]||u.href;}catch(e){return String(value);}}
 function same(a,b){return a.length===b.length&&a.every((url,i)=>bannerId(url)===bannerId(b[i]));}
 function pending(){try{return JSON.parse(sessionStorage.getItem(key())||'null');}catch(e){return null;}}
 function setPending(value){try{if(value)sessionStorage.setItem(key(),JSON.stringify(value));else sessionStorage.removeItem(key());}catch(e){}updateTools();}
 async function read(){
  const out=await rpc('r5BannerRead');if(out.protocol!==5||!Array.isArray(out.banners))throw new Error('استجابة R5 غير متوافقة');
  app.revision=out.revision;app.ready=true;digitalMenuSettings.banners=out.banners;
  renderBannerAdmin();updateTools();return out;
 }
 app.readBanners=read;
 async function save(next,expected){
  if(expected===undefined){if(app.revision===null)await read();expected=app.revision;}
  const saved=await rpc('r5BannerWrite',{banners:next,expectedRevision:expected});
  const check=await rpc('r5BannerRead');
  if(check.revision!==saved.revision||!same(check.banners,next))throw new Error('وصل الحفظ، لكن بيانات الشريط تغيّرت أو تعذر تأكيدها. أعد القراءة قبل إعادة المحاولة.');
  app.revision=check.revision;digitalMenuSettings.banners=check.banners;renderBannerAdmin();updateTools();
  if(typeof markDataChanged==='function')markDataChanged();
  return check;
 }
 async function savePending(){
  if(dmBannerBusy)throw new Error('انتظر انتهاء العملية الحالية');
  const p=pending();if(!p?.url)return showToast('لا توجد صورة معلقة للحفظ',true);
  const current=await read();
  if(current.banners.some(u=>bannerId(u)===bannerId(p.url))){setPending(null);return showToast('الصورة محفوظة بالفعل');}
  if(current.banners.length>=3)throw new Error('الشريط ممتلئ؛ احذف صورة قبل إضافة الصورة المعلقة');
  await save([...current.banners,p.url],current.revision);setPending(null);showToast('تم حفظ البنر والتحقق منه');
 }
 function button(label,action){const b=document.createElement('button');b.type='button';b.className='btn btn-outline btn-sm';b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await action();}catch(e){showToast(e.message,true);}finally{b.disabled=false;}};return b;}
 function updateTools(){
  const list=document.getElementById('dmBannerList');if(!list)return;
  let box=document.getElementById('r5BannerTools');if(!box){box=document.createElement('div');box.id='r5BannerTools';list.after(box);}box.replaceChildren();
  box.append(button('إضافة رابط صورة مرفوعة سابقاً',async()=>{if(dmBannerBusy)throw new Error('انتظر انتهاء العملية الحالية');const url=prompt('ألصق رابط صورة مرفوعة سابقاً (Supabase Storage أو Drive). لا حاجة لإعادة رفع الصورة.');if(!url)return;const u=new URL(url.trim());if(u.protocol!=='https:')throw new Error('رابط HTTPS مطلوب');setPending({url:u.href});await savePending();}));
  if(pending())box.append(button('إعادة حفظ الصورة المرفوعة دون رفعها مجدداً',savePending));
 }
 function unsaved(){
  if(typeof r4States!=='undefined'&&typeof r4IsDirty==='function'&&[...r4States.keys()].some(r4IsDirty))return true;
  if(typeof editorStates!=='undefined'&&typeof isEditorDirty==='function'&&[...editorStates.keys()].some(isEditorDirty))return true;
  return false;
 }
 async function hashBytes(bytes){const digest=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');}
 async function hash(value){const bytes=value instanceof Uint8Array?value:Uint8Array.from(atob(String(value||'')),c=>c.charCodeAt(0));return hashBytes(bytes);}
 function b64ToBytes(value){return Uint8Array.from(atob(String(value||'')),c=>c.charCodeAt(0));}
 function assetBytes(a){if(a?.bytes instanceof Uint8Array)return a.bytes;if(typeof a?.base64==='string')return b64ToBytes(a.base64);return null;}
 async function assetHash(a){const bytes=assetBytes(a);if(!bytes)throw new Error('ملف الصورة غير موجود داخل الحزمة');return hashBytes(bytes);}
 function cancelError(){const e=new Error('تم إلغاء العملية');e.name='AbortError';e.code='FC_CANCELLED';return e;}
 function isCancel(e,signal){return !!signal?.aborted||e?.name==='AbortError'||e?.code==='FC_CANCELLED';}
 function bytesToB64(bytes){let out='';const step=0x8000;for(let i=0;i<bytes.length;i+=step)out+=String.fromCharCode.apply(null,bytes.subarray(i,i+step));return btoa(out);}
 // v5.5.0: حزمة ZIP قياسية — JSON منفصل وملفات الصور ثنائية كما هي دون Base64 أو إعادة ضغط.
 const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);t[n]=c>>>0;}return t;})();
 function crc32(bytes){let c=0xffffffff;for(let i=0;i<bytes.length;i++)c=CRC_TABLE[(c^bytes[i])&0xff]^(c>>>8);return (c^0xffffffff)>>>0;}
 function zipTime(d){return {time:(d.getHours()<<11)|(d.getMinutes()<<5)|Math.floor(d.getSeconds()/2),date:((Math.max(1980,d.getFullYear())-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate()};}
 function buildZip(entries){
  const enc=new TextEncoder(),parts=[],central=[];let offset=0;const dt=zipTime(new Date());
  for(const entry of entries){
   const name=enc.encode(entry.name),data=entry.bytes instanceof Uint8Array?entry.bytes:new Uint8Array(entry.bytes);
   const crc=crc32(data),size=data.length,header=new Uint8Array(30+name.length),v=new DataView(header.buffer);
   v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint16(8,0,true);
   v.setUint16(10,dt.time,true);v.setUint16(12,dt.date,true);v.setUint32(14,crc,true);v.setUint32(18,size,true);v.setUint32(22,size,true);
   v.setUint16(26,name.length,true);v.setUint16(28,0,true);header.set(name,30);
   parts.push(header,data);central.push({name,crc,size,offset});offset+=header.length+size;
  }
  const cdStart=offset;let cdSize=0;
  for(const item of central){
   const header=new Uint8Array(46+item.name.length),v=new DataView(header.buffer);
   v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x0800,true);v.setUint16(10,0,true);
   v.setUint16(12,dt.time,true);v.setUint16(14,dt.date,true);v.setUint32(16,item.crc,true);v.setUint32(20,item.size,true);v.setUint32(24,item.size,true);
   v.setUint16(28,item.name.length,true);v.setUint16(30,0,true);v.setUint16(32,0,true);v.setUint16(34,0,true);v.setUint16(36,0,true);
   v.setUint32(38,0,true);v.setUint32(42,item.offset,true);header.set(item.name,46);parts.push(header);cdSize+=header.length;
  }
  const end=new Uint8Array(22),ev=new DataView(end.buffer);
  ev.setUint32(0,0x06054b50,true);ev.setUint16(4,0,true);ev.setUint16(6,0,true);ev.setUint16(8,central.length,true);ev.setUint16(10,central.length,true);
  ev.setUint32(12,cdSize,true);ev.setUint32(16,cdStart,true);ev.setUint16(20,0,true);parts.push(end);
  return new Blob(parts,{type:'application/zip'});
 }
 function isZip(bytes){return bytes.length>3&&bytes[0]===0x50&&bytes[1]===0x4b&&(bytes[2]===0x03||bytes[2]===0x05)&&(bytes[3]===0x04||bytes[3]===0x06);}
 async function inflateRaw(bytes){if(typeof DecompressionStream==='undefined')throw new Error('المتصفح لا يدعم فك ضغط ZIP');const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new Uint8Array(await new Response(stream).arrayBuffer());}
 async function readZip(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let eocd=-1;
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(view.getUint32(i,true)===0x06054b50){eocd=i;break;}
  if(eocd<0)throw new Error('ملف ZIP غير صالح');const count=view.getUint16(eocd+10,true),cd=view.getUint32(eocd+16,true);
  if(!count||count>20000)throw new Error('عدد ملفات الحزمة غير صالح');let p=cd,totalSize=0;const out=new Map();
  for(let n=0;n<count;n++){
   if(view.getUint32(p,true)!==0x02014b50)throw new Error('فهرس الحزمة غير صالح');
   const flags=view.getUint16(p+8,true),method=view.getUint16(p+10,true),crc=view.getUint32(p+16,true),csize=view.getUint32(p+20,true);
   const nameLen=view.getUint16(p+28,true),extraLen=view.getUint16(p+30,true),commentLen=view.getUint16(p+32,true),local=view.getUint32(p+42,true);
   const name=new TextDecoder().decode(bytes.subarray(p+46,p+46+nameLen));
   if(flags&1)throw new Error('الحزمة مشفرة وغير مدعومة');
   if(view.getUint32(local,true)!==0x04034b50)throw new Error('رأس ملف غير صالح داخل الحزمة');
   const start=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true);
   let data=bytes.subarray(start,start+csize);
   if(method===8){if(csize>120*1024*1024)throw new Error('ملف مضغوط أكبر من الحد');data=await inflateRaw(data);}else if(method!==0)throw new Error('طريقة ضغط غير مدعومة في الحزمة');
   if(data.length>200*1024*1024)throw new Error('ملف داخل الحزمة أكبر من الحد');
   totalSize+=data.length;if(totalSize>300*1024*1024)throw new Error('محتوى الحزمة أكبر من الحد');
   if(crc32(data)!==crc)throw new Error('تلف في ملف داخل الحزمة: '+name);
   out.set(name,data);p+=46+nameLen+extraLen+commentLen;
  }
  return out;
 }
 function imageExt(mime,name){const m=String(mime||'').toLowerCase();if(m==='image/jpeg'||m==='image/jpg')return '.jpg';if(m==='image/png')return '.png';if(m==='image/webp')return '.webp';if(m==='image/gif')return '.gif';const e=(String(name||'').match(/\.[a-z0-9]+$/i)||[''])[0].toLowerCase();return ['.jpg','.jpeg','.png','.webp','.gif'].includes(e)?e:'.jpg';}
 function imagePath(a,index){const base=String(a.name||'image').replace(/\.[a-z0-9]+$/i,'').replace(/[^A-Za-z0-9._-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,60)||'image';return 'images/'+String(index+1).padStart(3,'0')+'_'+base+imageExt(a.mime,a.name);}
 async function fetchRawImage(id,signal,refsToken){
  const response=await fetch(COST_API_URL,{method:'POST',cache:'no-store',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({fn:'r5BackupImageRaw',fileId:id,restaurantEmail:currentUserEmail,backupRefsToken:refsToken||'',token:token()}),...(signal?{signal}:{})});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const type=(response.headers.get('content-type')||'').toLowerCase();
  if(type.indexOf('application/json')===0){let out=null;try{out=await response.json();}catch(e){}const err=new Error(out?.error||'تعذر تنزيل الصورة');if(/دالة غير معروفة|unknown function/i.test(err.message))err.code='NO_RAW_IMAGE';throw err;}
  const bytes=new Uint8Array(await response.arrayBuffer());
  const mime=response.headers.get('x-file-mime')||type.split(';')[0]||'image/jpeg';
  if(!/^image\/(jpeg|png|gif|webp)$/.test(mime))throw new Error('صيغة صورة غير مدعومة');
  const sha=String(response.headers.get('x-file-sha256')||'').toLowerCase();
  if(sha&&await hashBytes(bytes)!==sha)throw new Error('فشل تحقق SHA-256');
  let name=response.headers.get('x-file-name')||('image'+imageExt(mime,''));try{name=decodeURIComponent(name);}catch(e){}
  const real=response.headers.get('x-file-id');let fileId=id;if(real)try{fileId=decodeURIComponent(real);}catch(e){}
  return {id:fileId,name,mime,size:bytes.length,sha256:sha||await hashBytes(bytes),bytes};
 }
 async function fetchJsonImage(id,signal){
  const r=await rpc('r5BackupImage',{fileId:id},signal),asset=r?.asset;if(!asset)throw new Error(r?.error||'لم تُرجع الصورة');
  if(await hash(asset.base64)!==asset.sha256)throw new Error('فشل تحقق SHA-256');
  return {...asset,bytes:b64ToBytes(asset.base64)};
 }
 async function urlAlive(url){if(!url)return false;try{const ac=typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(5000):null;const r=await fetch(url,{method:'HEAD',cache:'no-store',...(ac?{signal:ac}:{})});if(!r.ok)return false;const ct=String(r.headers.get('content-type')||'').toLowerCase();return !ct||ct.indexOf('image/')===0;}catch(e){return false;}}
 function checkBackup(data){
  if(!data||data.app!=='FoodCost'||data.format!=='full-r5'||String(data.restaurantEmail||'').toLowerCase()!==currentUserEmail.toLowerCase()||!Array.isArray(data.sheets)||!data.sheets.length)throw new Error('نسخة غير صالحة أو لحساب آخر');
  const names=new Set();let cells=0;
  for(const s of data.sheets){if(typeof s.name!=='string'||!s.name||names.has(s.name)||!Array.isArray(s.values)||!s.values.length||!Array.isArray(s.values[0])||!s.values[0].length)throw new Error('ورقة غير صالحة');names.add(s.name);const cols=s.values[0].length;if(s.values.some(row=>!Array.isArray(row)||row.length!==cols))throw new Error('صفوف غير متناسقة');cells+=cols*s.values.length;}
  if(cells>1000000)throw new Error('النسخة أكبر من حد الاستعادة');
  if(!data.bannerState||!Array.isArray(data.bannerState.banners)||data.bannerState.banners.length>3)throw new Error('بيانات بنرات غير صالحة');
  const ids=new Set();if(!Array.isArray(data.assets||[]))throw new Error('بيانات صور غير صالحة');
  for(const a of data.assets||[]){const b64=typeof a.base64==='string'?a.base64:null,raw=a.bytes instanceof Uint8Array?a.bytes:null;if(!a.id||ids.has(a.id)||!/^image\/(jpeg|png|gif|webp)$/.test(a.mime)||(!b64&&!raw)||(b64&&(a.base64.length>17*1024*1024||!/^[A-Za-z0-9+/]*={0,2}$/.test(b64)))||(raw&&raw.length>13*1024*1024)||!(/^[a-f0-9]{64}$/i).test(a.sha256||'')||!(data.imageRefs?.drive||[]).some(r=>r.id===a.id))throw new Error('ملف صورة غير صالح');ids.add(a.id);}
  return true;
 }
 app.validateBackup=checkBackup;
 function install(){
  if(typeof loadDigitalMenu!=='function'||typeof collectBackupData!=='function'){console.error('R5 must be loaded after the administration scripts.');return;}
  const previousLoad=loadDigitalMenu,previousRestore=performRestore;
  loadDigitalMenu=async function(...args){await previousLoad(...args);try{await read();}catch(e){app.ready=false;updateTools();showToast('تعذر قراءة سجل البنرات R5: '+e.message,true);}};
  dmSaveBanners=async function(next){return save(next);};
  dmUploadBanner=async function(file){
   if(dmBannerBusy)return;dmBannerBusy=true;
   try{
    const current=await read();if(current.banners.length>=3)throw new Error('الحد ثلاث صور للشريط');
    const data=await dmCrop(file,16/9);if(!data)return;
    showLoading();const uploaded=await uploadMenuImagePost(data,'banner-r5.jpg');
    if(!uploaded?.success||!uploaded.url)throw new Error(uploaded?.error||'فشل رفع الصورة');
    setPending({url:uploaded.url,fileId:uploaded.fileId||''});
    await save([...current.banners,uploaded.url],current.revision);setPending(null);showToast('تم حفظ صورة الشريط والتحقق منها');
   }catch(e){showToast(e.message+(pending()?' · الصورة المرفوعة محفوظة كمحاولة معلقة؛ استخدم زر إعادة الحفظ دون إعادة الرفع.':''),true);}
   finally{hideLoading();dmBannerBusy=false;}
  };
  removeBanner=async function(index){
   if(dmBannerBusy||!confirm('حذف الصورة من الشريط فقط؟ لن يُحذف ملفها من التخزين.'))return;
   const selected=(digitalMenuSettings.banners||[])[index];if(!selected)return;dmBannerBusy=true;showLoading();
   try{const current=await read();const next=current.banners.filter(u=>bannerId(u)!==bannerId(selected));if(next.length===current.banners.length)return;await save(next,current.revision);showToast('تم حذف الصورة من الشريط');}
   catch(e){showToast(e.message,true);}finally{hideLoading();dmBannerBusy=false;}
  };
  collectBackupData=async function(opts={}){
   if(unsaved())throw new Error('احفظ تعديلات النماذج قبل إنشاء النسخة');
   const signal=opts.signal||null,cancelled=()=>!!signal?.aborted;
   const pg=window.fcProgress&&!window.__fcBkSilent?window.fcProgress:null;
   if(pg)pg.start('نسخة احتياطية شاملة','تجميع كل بيانات المطعم والتشغيل من السيرفر…','backup',{onCancel:opts.onCancel});
   const exp=rpc('r5Export',{},signal);
   const result=pg?await pg.track(exp,45,'export',8000,'تجميع كل بيانات المطعم والتشغيل من السيرفر (الأطباق، المواد، الكاشير، الفواتير، المخزون، العملاء، السائقون…)'):await exp,data=result.backup;
   if(data?.format!=='full-r5')throw new Error('استجابة النسخ غير متوافقة');
   if(cancelled())throw cancelError();
   data.assets=[];data.warnings=[];data.complete=true;
   const refs=data.imageRefs.drive,total=refs.length,got=new Array(total),refsToken=String(result.backupRefsToken||'');
   if(pg)pg.set(45,total?'تضمين الصور كملفات ثنائية (0 من '+total+')…':'التحقق من البيانات…');
   // v5.5.1: تنزيل ثنائي برمز موقّع — لا استعلام قاعدة بيانات لكل صورة.
   let rawSupported=!!refsToken;
   const fetchOne=async id=>{
    if(rawSupported){
     try{return await fetchRawImage(id,signal,refsToken);}
     catch(e){
      if(isCancel(e,signal))throw e;
      rawSupported=false;
     }
    }
    return await fetchJsonImage(id,signal);
   };
   let idx=0,doneN=0;
   const worker=async()=>{while(idx<total){
    if(cancelled())throw cancelError();
    const i=idx++,id=refs[i].id;
    try{const asset=await fetchOne(id);if(cancelled())throw cancelError();got[i]=asset;}
    catch(e){if(isCancel(e,signal))throw e;data.complete=false;data.warnings.push('ملف صورة غير مضمن '+id+': '+(e.message||String(e)));}
    doneN++;if(pg)pg.set(45+42*doneN/total,'تضمين الصور كملفات ثنائية ('+doneN+' من '+total+')…');
   }};
   await Promise.all(Array.from({length:Math.min(6,total)},worker));
   if(cancelled())throw cancelError();
   const assets=got.filter(Boolean),files=[];
   assets.forEach((a,i)=>{a.path=imagePath(a,i);files.push({name:a.path,bytes:a.bytes});});
   data.assets=assets.map(a=>({id:a.id,name:a.name,mime:a.mime,size:a.size,sha256:a.sha256,path:a.path}));
   Object.defineProperty(data,'__imageFiles',{value:files,enumerable:false});
   if(pg){pg.set(90,'تجهيز حزمة ZIP…');if(pg.allowCancel)pg.allowCancel(false);}
   if(data.imageRefs.external.length){data.complete=false;data.warnings.push('صور خارجية: الروابط فقط، وعددها '+data.imageRefs.external.length);}
   data.coverage.driveImageFiles=data.assets.length===data.imageRefs.drive.length?'included':'partial';
   data.manifest={sheetCount:data.sheets.length,imageRefs:data.imageRefs.drive.length,includedFiles:data.assets.length,externalUrls:data.imageRefs.external.length,integrity:'SHA-256 per attached image',backupVersion:3,attachments:'binary files inside ZIP',imageCompression:'none',json:'minified'};
   return data;
  };
  performRestore=async function(data){
   if(data.format!=='full-r5'){if(data.format==='full-r4'&&typeof r4ValidateBackup!=='function'&&!previousRestore.toString().includes('full-r4'))throw new Error('هذه الواجهة القديمة لا تدعم استعادة R4 بأمان؛ لم تُعدّل البيانات');return previousRestore(data);}
   checkBackup(data);const pg=window.fcProgress;if(pg)pg.start('استعادة نسخة R5','التحقق من سلامة الصور قبل تعديل البيانات…','restore');else showExportLoading('استعادة نسخة R5','التحقق من سلامة الصور قبل تعديل البيانات…');
   try{
    const assets=data.assets||[];
    for(const asset of assets)if(await assetHash(asset)!==asset.sha256)throw new Error('فشل تحقق ملف الصورة '+asset.id+'؛ لم يتم تحويل ربط المطعم');
    // v5.4.7: لا نعيد رفع صورة ما زالت روابطها تعمل، ونرفع الصور المفقودة بالتوازي بدل واحد بعد الآخر.
    const changes=[];let doneN=0,skipped=0,idx=0;
    const worker=async()=>{while(idx<assets.length){
     const asset=assets[idx++],ref=(data.imageRefs.drive||[]).find(r=>r.id===asset.id),urls=Array.isArray(ref?.urls)?ref.urls:[];
     let alive=urls.length>0;
     for(const u of urls)if(!(await urlAlive(u))){alive=false;break;}
     if(alive){skipped++;}
     else{
      const bytes=assetBytes(asset);if(!bytes)throw new Error('ملف الصورة غير موجود: '+asset.id);
      const b64=typeof asset.base64==='string'?asset.base64:bytesToB64(bytes);
      const uploaded=await rpc('uploadMenuImage',{base64:'data:'+asset.mime+';base64,'+b64,fileName:asset.name||'restored-r5.jpg'});
      if(!uploaded?.url)throw new Error(uploaded?.error||'السيرفر لم يرجع رابط الصورة');
      urls.forEach(url=>changes.push([url,uploaded.url]));
     }
     doneN++;if(pg)pg.set(5+40*doneN/assets.length,'تجهيز الصور ('+doneN+' من '+assets.length+(skipped?' · '+skipped+' موجودة':'')+')…');
    }};
    await Promise.all(Array.from({length:Math.min(5,assets.length)},worker));
    const payload={...data};delete payload.assets;let encoded=JSON.stringify(payload);
    changes.forEach(([old,url])=>{encoded=encoded.split(JSON.stringify(old).slice(1,-1)).join(JSON.stringify(url).slice(1,-1));});
    document.getElementById('exportLoadingMsg').textContent='إنشاء ملف استعادة مستقل والتحقق قبل تبديل الربط…';
    const rq=rpc('r5Restore',{backup:JSON.parse(encoded)});
    const result=pg?await pg.track(rq,85,'restore',12000,'استعادة كل البيانات على السيرفر بأمان (مع حفظ لقطة من بياناتك الحالية)…'):await rq;
    if(pg)pg.set(90,'تحميل البيانات المستعادة…');
    try{localStorage.setItem('foodRestoreRecovery_'+currentUserEmail,JSON.stringify(result));}catch(e){}
    if(typeof r4States!=='undefined')r4States.clear();if(typeof editorStates!=='undefined')editorStates.clear();
    dataLoaded=false;app.revision=null;await loadAllData(true);await loadDigitalMenu();
    if(pg)pg.done('اكتملت الاستعادة');
    alert('تمت استعادة البيانات. حُفظت لقطة من بياناتك السابقة قبل الاستعادة.\nمعرّف اللقطة للاسترجاع عند الحاجة:\n'+result.previousSpreadsheetId);
   }finally{hideExportLoading();}
  };
  async function readBackupFile(file){
   const head=new Uint8Array(await file.slice(0,4).arrayBuffer());
   if(isZip(head)){
    if(file.size>250*1024*1024)throw new Error('الحزمة أكبر من حد 250 ميغابايت');
    const entries=await readZip(new Uint8Array(await file.arrayBuffer()));
    const key=[...entries.keys()].find(k=>k.toLowerCase()==='backup.json');
    if(!key)throw new Error('الحزمة لا تحتوي backup.json');
    const data=JSON.parse(new TextDecoder().decode(entries.get(key)));
    if(data.format!=='full-r5')throw new Error('الحزمة لا تخص نسخة R5');
    for(const a of data.assets||[]){
     const path=String(a.path||'');const bytes=entries.get(path);
     if(!bytes)throw new Error('ملف الصورة مفقود من الحزمة: '+(path||a.id));
     if(a.size&&Number(a.size)!==bytes.length)throw new Error('حجم صورة غير مطابق: '+a.id);
     if(await hashBytes(bytes)!==a.sha256)throw new Error('فشل تحقق SHA-256 للصورة: '+a.id);
     a.bytes=bytes;
    }
    return data;
   }
   if(file.size>100*1024*1024)throw new Error('الملف أكبر من حد 100 ميغابايت');
   return JSON.parse(await file.text());
  }
  restoreData=function(){
   const input=document.createElement('input');input.type='file';input.accept='.zip,.json,application/zip,application/json';
   input.onchange=async()=>{const file=input.files?.[0];if(!file)return;
    try{
     const data=await readBackupFile(file),modern=data.format==='full-r5';
     if(modern)checkBackup(data);else if(data.app&&data.app!=='FoodCost'||!['full-r4'].includes(data.format)&&(!Array.isArray(data.materials)||!Array.isArray(data.recipes)))throw new Error('نسخة غير مدعومة');
     if(data.complete===false&&!confirm('نسخة غير مكتملة:\n'+(data.warnings||[]).join('\n')+'\nالاستمرار رغم النقص؟'))return;
     if(!confirm((modern?'استعادة '+data.sheets.length+' ورقة و'+(data.assets||[]).length+' ملف صورة. سيُحتفظ بملف المطعم السابق.':'نسخة قديمة: ستُستخدم آلية الاستعادة السابقة ونطاقها المحدود.')+'\nاستخدم نسخة موثوقة فقط، فقد تحتوي صيغ جداول بيانات.\nتأكيد الاستعادة؟'))return;
     await performRestore(data);
    }catch(e){hideExportLoading();showToast('فشل الاستعادة: '+e.message,true);}
   };input.click();
  };
  // Never record an incomplete or silently-downloaded backup as a complete backup.
  backupData=async function(silent=false){
   if(!currentUserEmail){if(!silent)showToast('يجب تسجيل الدخول',true);return false;}
   window.__fcBkSilent=!!silent;
   const ctrl=new AbortController();let cancelRequested=false;
   const onCancel=()=>{cancelRequested=true;try{ctrl.abort(cancelError());}catch(e){ctrl.abort();}};
   try{
    const started=Date.now(),data=await collectBackupData({signal:ctrl.signal,onCancel});
    if(cancelRequested||ctrl.signal.aborted)throw cancelError();
    if(!data.complete&&!confirm('النسخة غير مكتملة:\n'+data.warnings.join('\n')+'\nحفظ نسخة مع هذه التحذيرات؟'))return false;
    if(cancelRequested||ctrl.signal.aborted)throw cancelError();
    // v5.5.0: حزمة ZIP واحدة — JSON بلا صور Base64 + ملفات الصور الثنائية مرفقة بداخلها.
    const files=Array.isArray(data.__imageFiles)?data.__imageFiles:[];
    const jsonBytes=new TextEncoder().encode(JSON.stringify(data));
    const blob=buildZip([{name:'backup.json',bytes:jsonBytes},...files]);
    if(blob.size>250*1024*1024)throw new Error('الحزمة أكبر من حد 250 ميغابايت؛ لم تُعرض كنسخة مكتملة قابلة للاستعادة');
    const filename='FoodCost_R5_'+new Date().toISOString().replace(/[:.]/g,'-')+'.zip';
    let saved=false;
    if(window.showSaveFilePicker)try{const handle=await window.showSaveFilePicker({suggestedName:filename,types:[{description:'FoodCost full R5 backup package',accept:{'application/zip':['.zip']}}]});const writer=await handle.createWritable();await writer.write(blob);await writer.close();saved=true;}catch(e){if(e.name==='AbortError')return false;}
    if(!saved){if(typeof saveAs==='function')saveAs(blob,filename);else{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}}
    if(data.complete&&saved)localStorage.setItem('foodLastBackupTime',String(started));
    if(!silent&&window.fcProgress)window.fcProgress.done('اكتملت النسخة الاحتياطية');
    if(!silent)showToast(data.complete?(saved?'تم حفظ حزمة النسخة الاحتياطية والتحقق من ملفات الصور':'تم طلب تنزيل الحزمة؛ تحقق من اكتمال تنزيلها على جهازك'):'تم حفظ حزمة مع تحذيرات؛ ليست مكتملة',!data.complete);
    return true;
   }catch(e){
    if(isCancel(e,ctrl.signal)){
     if(!silent){if(window.fcProgress)window.fcProgress.stop();showToast('تم إلغاء النسخة الاحتياطية');}
     return false;
    }
    if(!silent)showToast('فشل النسخ: '+e.message,true);return false;
   }
   finally{window.__fcBkSilent=false;if(!silent&&window.fcProgress&&(window.fcProgress.active()||document.getElementById('exportLoadingOverlay')?.classList.contains('active')))hideExportLoading();}
  };
  const style=document.createElement('style');style.textContent='#r5BannerTools{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#r5BannerTools .r5-banner-status{flex:0 0 100%;font-size:12px;color:#cfa776}#r5BannerTools button{width:auto;flex:0 1 auto;min-height:42px}';document.head.append(style);
  updateTools();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
