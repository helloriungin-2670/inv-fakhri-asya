import {wedding,mainEvent,receptionSessions,photos,sampleWishes} from './data.js?v=20261226fix';
import './scroll-motion.js?v=20261226fix';
const $=selector=>document.querySelector(selector);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cover=$('#cover'),main=$('#invitation'),scene=$('#keepsake-scene'),musicToggle=$('#music-toggle'),accessFallback=$('#access-fallback');

const API_BASE=(wedding.apiBase||'https://api.riungin.id').replace(/\/+$/,'');
const EVENT_SLUG=wedding.eventSlug||'fakhri-raisya';

function getOrCreateDeviceId(){
 try{
  let deviceId=localStorage.getItem('bw_device_id');
  if(!deviceId){
   deviceId='dev_'+Math.random().toString(36).substring(2,12)+Date.now().toString(36);
   localStorage.setItem('bw_device_id',deviceId);
  }
  return deviceId;
 }catch{
  return 'dev_'+Math.random().toString(36).substring(2,12)+Date.now().toString(36);
 }
}

function getGuestUid(){
 const query=new URLSearchParams(location.search).get('uid');
 if(query&&query.trim())return query.trim();
 const parts=(location.pathname||'').split('/').filter(Boolean);
 if(parts.length===1&&!/\./.test(parts[0])&&parts[0]!=='index'&&parts[0]!=='preview'){
  try{return decodeURIComponent(parts[0]).trim()}catch{return ''}
 }
 return '';
}

const params=new URLSearchParams(location.search);
const demoMode=(params.get('demo')||'').trim().toLowerCase();
const isPreviewMode=params.get('preview')==='1';
const rawSessionParam=(params.get('sesi')||params.get('session')||params.get('s')||params.get('event')||'').trim().toLowerCase();
const guestUid=getGuestUid();
const deviceId=getOrCreateDeviceId();

let activeReceptionCards=[receptionSessions['1'],receptionSessions['2'],receptionSessions['3']];
let primaryReception=null;
let isOpen=false,toastTimer,lightboxIndex=0,lastPhotoTrigger,visibleWishes=5;
let verifiedGuest=null,remoteWishes=null,accessDenied=false,countdownTimer=null;

const WEEKDAYS_ID=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const MONTHS_ID=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

function escapeHtml(value){
 return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function safeHttpUrl(value){
 const s=String(value||'').trim();
 return /^https?:\/\//i.test(s)?s:'';
}

function formatDateParts(rawDate){
 const s=String(rawDate||'').trim();
 if(!s)return null;
 const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s);
 if(m){
  const yyyy=Number(m[1]),mm=Number(m[2]),dd=Number(m[3]);
  const dt=new Date(Date.UTC(yyyy,mm-1,dd));
  if(!Number.isNaN(dt.getTime())&&mm>=1&&mm<=12){
   const wd=WEEKDAYS_ID[dt.getUTCDay()];
   const monthName=MONTHS_ID[mm-1];
   return {
    iso:`${m[1]}-${m[2]}-${m[3]}`,
    dayLabel:`${wd},`,
    dayNum:String(dd).padStart(2,'0'),
    monthYear:`${monthName} ${yyyy}`,
    fullDate:`${wd}, ${dd} ${monthName} ${yyyy}`
   };
  }
 }
 return {iso:'',dayLabel:'',dayNum:'',monthYear:'',raw:s,fullDate:s};
}

function normalizeDynamicEvent(ev,idx){
 const dateStr=String(ev?.date||'').trim();
 const dateParts=formatDateParts(dateStr);
 const timeStr=String(ev?.time||'').trim();
 const placeStr=String(ev?.place||ev?.venue||'').trim();
 const noteStr=String(ev?.note||'').trim();
 const mapStr=safeHttpUrl(ev?.map_link||ev?.mapLink||'');
 return {
  id:String(ev?.id||`resepsi-${idx+1}`),
  isMain:false,
  eyebrow:'Rangkaian Acara',
  title:'Resepsi',
  isoDate:dateParts?.iso||'',
  dayLabel:dateParts?.dayLabel||'',
  dayNum:dateParts?.dayNum||'',
  monthYear:dateParts?.monthYear||'',
  rawDate:dateParts?.raw||'',
  fullDate:dateParts?.fullDate||'',
  timeLabel:'Pukul',
  time:timeStr,
  venue:placeStr,
  addressHtml:noteStr?escapeHtml(noteStr).replace(/\r?\n/g,'<br>'):'',
  address:noteStr,
  mapUrl:mapStr,
  rsvpLocation:placeStr||'Bogor'
 };
}

function parseReceptionKeysFromText(text){
 const s=String(text||'').toLowerCase().trim();
 if(!s)return [];
 if(/^(?:all|semua)$/.test(s))return ['1','2','3'];
 if(/^[123](?:\s*,\s*[123])*$/.test(s))return [...new Set(s.split(/\s*,\s*/))].sort();
 const found=new Set();
 if(/sesi\s*[-_]?\s*3|resepsi\s*[-_]?\s*3|amanaia|satrio|jakarta|februari|18[.:]30/.test(s))found.add('3');
 if(/sesi\s*[-_]?\s*2|resepsi\s*[-_]?\s*2|13[.:]00\s*[-–]\s*15[.:]00/.test(s))found.add('2');
 if(/sesi\s*[-_]?\s*1|resepsi\s*[-_]?\s*1|11[.:]00\s*[-–]\s*13[.:]00/.test(s))found.add('1');
 return [...found].sort();
}

function resolveReceptionCards(guest){
 // 1. Dynamic invitation_events from GET /api/events/fakhri-raisya/rsvp/{uid}
 //    Only applies to Resepsi (Akad stays hardcoded); all reception cards are titled "Resepsi".
 if(guest&&Array.isArray(guest.invitation_events)&&guest.invitation_events.length>0){
  return guest.invitation_events
   .filter(ev=>ev&&typeof ev==='object'&&!/\bakad\b/i.test(String(ev.title||ev.name||'')))
   .map((ev,idx)=>normalizeDynamicEvent(ev,idx));
 }

 // 2. Fallback to hardcoded schedule (all 3 Resepsi cards, or filtered by ?sesi= in preview)
 if(rawSessionParam){
  if(rawSessionParam==='akad'||rawSessionParam==='main'||rawSessionParam==='0')return [];
  if(rawSessionParam==='all'||rawSessionParam==='semua')return Object.values(receptionSessions);
  const fromUrl=parseReceptionKeysFromText(rawSessionParam);
  if(fromUrl.length)return fromUrl.map(k=>receptionSessions[k]).filter(Boolean);
 }

 return Object.values(receptionSessions);
}

function buildEventCardHtml(ev){
 const mainClass=ev.isMain?' event-card--main':' event-card--reception';
 const dateHtml=ev.dayNum
  ?`<p class="event-date">${escapeHtml(ev.dayLabel)} <b>${escapeHtml(ev.dayNum)}</b> ${escapeHtml(ev.monthYear)}</p>`
  :(ev.rawDate?`<p class="event-date">${escapeHtml(ev.rawDate)}</p>`:'');
 const timeHtml=ev.time
  ?`<div class="event-times event-times--single"><div><p class="event-time-label">${escapeHtml(ev.timeLabel||'Pukul')}</p><p class="event-time-value">${escapeHtml(ev.time)}</p></div></div>`
  :'';
 const hasBottom=Boolean(ev.venue||ev.addressHtml||ev.mapUrl);
 const ruleHtml=(dateHtml||timeHtml)&&hasBottom?'<span class="fine-rule" aria-hidden="true"></span>':'';
 const venueHtml=ev.venue?`<h4 class="venue-name">${escapeHtml(ev.venue)}</h4>`:'';
 const noteHtml=ev.addressHtml?`<p class="venue-address">${ev.addressHtml}</p>`:'';
 const mapHtml=ev.mapUrl?`<a class="outline-button" href="${escapeHtml(ev.mapUrl)}" target="_blank" rel="noopener noreferrer"><span>Lihat Lokasi di Maps</span></a>`:'';
 return `<article class="event-card${mainClass} reveal" data-event-card="${escapeHtml(ev.id)}"><div class="event-card-inner"><p class="eyebrow">${escapeHtml(ev.eyebrow)}</p><h3>${escapeHtml(ev.title)}</h3>${dateHtml}${timeHtml}${ruleHtml}${venueHtml}${noteHtml}${mapHtml}</div></article>`;
}

function applyEventsToUi(receptions){
 activeReceptionCards=Array.isArray(receptions)?receptions:[];
 const count=activeReceptionCards.length;
 primaryReception=count===1?activeReceptionCards[0]:null;

 const hasJakarta=activeReceptionCards.some(r=>/amanaia|satrio|jakarta|01|februari|2027-02-01/i.test(`${r.venue} ${r.fullDate} ${r.isoDate} ${r.address}`));
 const hasSecondDay=activeReceptionCards.some(r=>r.isoDate==='2027-02-01'||/februari/i.test(r.fullDate));

 // Cover, Keepsake, and Footer metadata reflect assigned events (no date on cover)
 if(primaryReception&&hasJakarta){
  if($('#letter-date-city'))$('#letter-date-city').textContent='Bogor & Jakarta';
  if($('#keepsake-date'))$('#keepsake-date').textContent='31.01.2027';
  if($('#keepsake-city'))$('#keepsake-city').textContent='Bogor & Jakarta.';
  if($('#keepsake-full-date'))$('#keepsake-full-date').textContent='31 Januari & 1 Februari 2027';
  if($('#keepsake-venue'))$('#keepsake-venue').textContent=`${mainEvent.venue} & ${primaryReception.venue||'Amanaia Satrio'}`;
  if($('#footer-date'))$('#footer-date').textContent='31 Januari & 1 Februari 2027 · Bogor & Jakarta';
 }else if(hasJakarta||hasSecondDay){
  if($('#letter-date-city'))$('#letter-date-city').textContent='Bogor & Jakarta';
  if($('#keepsake-date'))$('#keepsake-date').textContent='31.01.2027';
  if($('#keepsake-city'))$('#keepsake-city').textContent='Bogor & Jakarta.';
  if($('#keepsake-full-date'))$('#keepsake-full-date').textContent='31 Januari & 1 Februari 2027';
  if($('#keepsake-venue'))$('#keepsake-venue').textContent='Bogor & Jakarta Selatan';
  if($('#footer-date'))$('#footer-date').textContent='31 Januari – 1 Februari 2027 · Bogor & Jakarta';
 }else{
  if($('#letter-date-city'))$('#letter-date-city').textContent='Bogor';
  if($('#keepsake-date'))$('#keepsake-date').textContent=mainEvent.shortDate;
  if($('#keepsake-city'))$('#keepsake-city').textContent='Bogor.';
  if($('#keepsake-full-date'))$('#keepsake-full-date').textContent=mainEvent.fullDate;
  if($('#keepsake-venue'))$('#keepsake-venue').textContent=`di ${mainEvent.venue}`;
  if($('#footer-date'))$('#footer-date').textContent='31 Januari 2027 · Bogor';
 }

 // Render 1 hardcoded Main Card (Akad) + dynamic or fallback Resepsi cards
 const container=$('#event-cards-container');
 if(container){
  const cards=[mainEvent,...activeReceptionCards];
  container.innerHTML=cards.map(buildEventCardHtml).join('');
  container.classList.toggle('is-all-four',count>=3);
  container.classList.toggle('is-two-receptions',count===2);
  if(hasRevealed){
   container.querySelectorAll('.reveal').forEach(el=>revealObserver.observe(el));
  }
 }

 // RSVP session indicator
 const badge=$('#rsvp-session-badge');
 if(badge){
  if(count===0){
   badge.textContent=`${mainEvent.title}: ${mainEvent.fullDate} (${mainEvent.time}) · ${mainEvent.venue}`;
   badge.hidden=false;
  }else if(count===1&&primaryReception){
   const parts=[primaryReception.fullDate,primaryReception.time?`(${primaryReception.time})`:'',primaryReception.venue].filter(Boolean).join(' ');
   badge.textContent=`Akad (${mainEvent.time}) & ${primaryReception.title}: ${parts}`;
   badge.hidden=false;
  }else{
   badge.hidden=true;
  }
 }

 updateCountdown();
}

const preloadedPhotos=new Map();
function preloadPhoto(src){
 if(!src)return Promise.resolve();
 if(preloadedPhotos.has(src))return preloadedPhotos.get(src);
 const img=new Image();
 img.src=src;
 const promise=(typeof img.decode==='function'?img.decode():Promise.resolve()).catch(()=>{});
 preloadedPhotos.set(src,promise);
 return promise;
}

const MUSIC_START_TIME=124;
const bgAudio=new Audio('/assets/vow-coldiac.m4a?v=20261221');
bgAudio.loop=false;bgAudio.volume=0.5;bgAudio.preload='none';
function ensureMusicStartTime(){if(bgAudio.readyState>=1&&bgAudio.currentTime<MUSIC_START_TIME){try{bgAudio.currentTime=MUSIC_START_TIME}catch{}}}
bgAudio.addEventListener('loadedmetadata',ensureMusicStartTime);
bgAudio.addEventListener('canplay',ensureMusicStartTime);
bgAudio.addEventListener('ended',()=>{if(accessDenied||musicUserPaused)return;try{bgAudio.currentTime=MUSIC_START_TIME}catch{}const p=bgAudio.play();if(p&&p.catch)p.catch(()=>{})});
let musicStarted=false,musicUserPaused=false,musicAutoPaused=false;
function syncMusicButton(){if(!musicToggle||accessDenied)return;const playing=!bgAudio.paused&&!bgAudio.muted;musicToggle.hidden=!musicStarted;musicToggle.setAttribute('aria-pressed',String(playing));musicToggle.setAttribute('aria-label',playing?'Matikan musik':'Aktifkan musik');musicToggle.textContent=playing?'♪':'✕'}
function isWindowUnfocused(){return document.hidden||(typeof document.hasFocus==='function'&&!document.hasFocus())}
function pauseMusicForUnfocus(){if(!bgAudio.paused){musicAutoPaused=!musicUserPaused&&!bgAudio.muted;bgAudio.pause()}}
function resumeMusicOnFocus(){if(accessDenied||!musicStarted||musicUserPaused||!musicAutoPaused||isWindowUnfocused())return;musicAutoPaused=false;if(bgAudio.paused&&!bgAudio.muted){ensureMusicStartTime();const p=bgAudio.play();if(p&&p.catch)p.catch(()=>{})}}
function startMusic(){if(accessDenied||musicStarted)return;musicStarted=true;musicUserPaused=false;musicAutoPaused=false;bgAudio.muted=false;ensureMusicStartTime();syncMusicButton();if(isWindowUnfocused()){musicAutoPaused=true;return}const p=bgAudio.play();if(p&&p.then){p.then(()=>{ensureMusicStartTime();if(isWindowUnfocused()){musicAutoPaused=!musicUserPaused&&!bgAudio.muted;bgAudio.pause()}}).catch(()=>{})}}
bgAudio.addEventListener('play',syncMusicButton);
bgAudio.addEventListener('pause',syncMusicButton);
window.addEventListener('blur',()=>{if(document.activeElement&&document.activeElement.tagName==='IFRAME')return;pauseMusicForUnfocus()});
window.addEventListener('pagehide',pauseMusicForUnfocus);
window.addEventListener('focus',resumeMusicOnFocus);
window.addEventListener('pageshow',resumeMusicOnFocus);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseMusicForUnfocus();else resumeMusicOnFocus()});
if(musicToggle){musicToggle.addEventListener('click',()=>{if(accessDenied)return;if(bgAudio.paused||bgAudio.muted){musicStarted=true;musicUserPaused=false;musicAutoPaused=false;bgAudio.muted=false;ensureMusicStartTime();const p=bgAudio.play();if(p&&p.then){p.then(()=>ensureMusicStartTime()).catch(()=>{})}}else{musicUserPaused=true;musicAutoPaused=false;bgAudio.pause()}syncMusicButton()})}

const revealObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target)}}},{threshold:.08,rootMargin:'0px 0px -30px 0px'});
function showToast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').classList.add('is-visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('is-visible'),3500)}

function showAccessFallback(reason,apiErrorMessage=''){
 accessDenied=true;
 if(!bgAudio.paused)bgAudio.pause();
 cover.hidden=true;
 cover.setAttribute('aria-hidden','true');
 main.hidden=true;
 main.inert=true;
 main.setAttribute('aria-hidden','true');
 if(musicToggle)musicToggle.hidden=true;
 document.body.classList.remove('is-closed');

 const isLocked=reason==='locked';
 const ensureSentence=txt=>{const s=String(txt||'').trim();return s?(/[!.?]$/.test(s)?s:s+'.'):''};
 const baseMsg=ensureSentence(apiErrorMessage||(isLocked?'Undangan ini bersifat privat dan sudah dibuka di perangkat lain.':'Data tamu tidak ditemukan.'));
 $('#fallback-eyebrow').textContent=isLocked?'Akses Privat · Perangkat Terkunci':'Undangan Privat';
 $('#fallback-title').textContent=isLocked?'Undangan Terbuka di Perangkat Lain':'Akses Khusus Tamu Undangan';
 $('#fallback-message').textContent=isLocked
  ?`${baseMsg} Silakan buka kembali melalui perangkat pertama Anda atau hubungi kedua mempelai.`
  :`${baseMsg} Pastikan Anda membuka tautan undangan personal yang telah dikirimkan kepada Anda.`;
 accessFallback.hidden=false;
 document.documentElement.dataset.invitationReady='denied';
}

let openingRun=0,hasRevealed=false;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function revealInvitation(immediate=false){
 if(accessDenied||hasRevealed)return;
 hasRevealed=true;
 main.inert=false;main.removeAttribute('aria-hidden');main.tabIndex=-1;main.focus({preventScroll:true});
 document.body.classList.remove('is-closed');cover.classList.add('is-open');cover.dataset.phase='hero';
 $('#skip-opening').hidden=true;
 document.querySelectorAll('.reveal').forEach(el=>revealObserver.observe(el));
 setTimeout(()=>{cover.hidden=true},immediate||reduced?20:800);
 requestAnimationFrame(()=>{scene.classList.add('is-revealed')});
 setTimeout(()=>{photos.forEach(p=>preloadPhoto(p.src))},400);
}
let openStartTime=0;
async function openInvitation(){
 if(accessDenied||isOpen)return;
 isOpen=true;openStartTime=Date.now();const run=++openingRun;
 startMusic();
 $('#open-invitation').disabled=true;cover.classList.add('is-opening');cover.dataset.phase='opening';
 if(reduced){revealInvitation(true);return}
 $('#skip-opening').hidden=false;
 await pause(850);if(run!==openingRun||accessDenied)return;
 cover.classList.add('is-letter-visible');$('#cover-letter').removeAttribute('aria-hidden');
 await pause(750);if(run!==openingRun||accessDenied)return;cover.dataset.phase='letter';
 await pause(600);if(run!==openingRun||accessDenied)return;
 cover.classList.add('is-fading-black');cover.dataset.phase='black';
 await pause(500);if(run!==openingRun||accessDenied)return;
 revealInvitation();
}
function handleCoverTap(e){
 if(accessDenied||e.target.closest('#skip-opening'))return;
 if($('#open-invitation').disabled&&!isOpen)return;
 if(!isOpen){
  openInvitation();
 }else if(!hasRevealed&&Date.now()-openStartTime>400){
  openingRun++;cover.classList.add('is-fading-black');revealInvitation(true);
 }
}
cover.addEventListener('click',handleCoverTap);
$('#skip-opening').addEventListener('click',e=>{e.stopPropagation();if(accessDenied)return;startMusic();openingRun++;cover.classList.add('is-fading-black');revealInvitation(true)});
$('#replay-keepsake').addEventListener('click',()=>{if(reduced)return;scene.classList.add('is-resetting');scene.classList.remove('is-revealed');requestAnimationFrame(()=>requestAnimationFrame(()=>{scene.classList.remove('is-resetting');scene.classList.add('is-revealed')}))});

function updateCountdown(){
 const target=new Date(mainEvent.start||wedding.start).getTime();
 const diff=Math.max(0,target-Date.now()),seconds=Math.floor(diff/1000);
 const values={days:Math.floor(seconds/86400),hours:Math.floor(seconds/3600)%24,minutes:Math.floor(seconds/60)%60,seconds:seconds%60};
 Object.entries(values).forEach(([key,value])=>{const el=$('#count-'+key);if(el)el.textContent=String(value).padStart(2,'0')});
}
countdownTimer=setInterval(updateCountdown,1000);window.addEventListener('pagehide',()=>clearInterval(countdownTimer),{once:true});

document.querySelectorAll('.calendar-action').forEach(button=>button.addEventListener('click',()=>{
 const url=new URL('https://calendar.google.com/calendar/render');
 const calTarget=primaryReception&&primaryReception.calendarDates?primaryReception:mainEvent;
 const detailsParts=[mainEvent.calendarDetails];
 for(const ev of activeReceptionCards){
  if(ev.calendarDetails)detailsParts.push(ev.calendarDetails);
  else detailsParts.push(`${ev.title}: ${[ev.fullDate,ev.time,ev.venue].filter(Boolean).join(' · ')}`);
 }
 const baseDetails=detailsParts.join(' | ');
 const fullDetails=wedding.url?`${baseDetails} | ${wedding.url}`:baseDetails;
 Object.entries({
  action:'TEMPLATE',
  text:`Pernikahan ${wedding.groom.nickname} & ${wedding.bride.nickname}`,
  dates:mainEvent.calendarDates.split('/')[0]+'/'+(calTarget.calendarDates.split('/')[1]),
  ctz:'Asia/Jakarta',
  location:`${mainEvent.venue}, ${mainEvent.address}`,
  details:fullDetails
 }).forEach(([key,value])=>url.searchParams.set(key,value));
 window.open(url.href,'_blank','noopener,noreferrer');
}));

const copyFallback=text=>{
 const ta=document.createElement('textarea');
 ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.top='-9999px';ta.style.opacity='0';
 document.body.appendChild(ta);ta.focus();ta.select();ta.setSelectionRange(0,text.length);
 let ok=false;try{ok=document.execCommand('copy')}catch{}
 document.body.removeChild(ta);
 return ok;
};
document.querySelectorAll('.copy-account,#copy-account').forEach(btn=>{
 let copyTimer;
 btn.addEventListener('click',async()=>{
  const acc=btn.dataset.account||wedding.account||'';
  if(!acc)return;
  let copied=false;
  if(navigator.clipboard&&navigator.clipboard.writeText){
   try{
    copied=await Promise.race([
     navigator.clipboard.writeText(acc).then(()=>true).catch(()=>false),
     new Promise(r=>setTimeout(()=>r(false),300))
    ]);
   }catch{copied=false}
  }
  if(!copied)copied=copyFallback(acc);
  const label=btn.querySelector('span');
  if(label){
   if(!label.dataset.defaultText)label.dataset.defaultText=label.textContent;
   clearTimeout(copyTimer);
   label.textContent='Tersalin';
   copyTimer=setTimeout(()=>{label.textContent=label.dataset.defaultText||'Salin Nomor'},2400);
  }
  showToast(copied?'Nomor rekening berhasil disalin.':'Nomor rekening: '+acc);
 });
});

let photoSwapToken=0;
async function showPhoto(index){
 lightboxIndex=(index+photos.length)%photos.length;
 const item=photos[lightboxIndex];
 const lb=$('#lightbox-photo');
 const token=++photoSwapToken;
 $('#photo-count').textContent=`${lightboxIndex+1} / ${photos.length}`;
 if(!reduced&&lb.getAttribute('src'))lb.classList.add('is-swapping');
 await preloadPhoto(item.src);
 if(token!==photoSwapToken)return;
 lb.src=item.src;
 lb.alt=item.alt;
 requestAnimationFrame(()=>{if(token===photoSwapToken)lb.classList.remove('is-swapping')});
}
document.querySelectorAll('[data-photo]').forEach(button=>button.addEventListener('click',()=>{lastPhotoTrigger=button;showPhoto(Number(button.dataset.photo));$('#photo-dialog').showModal()}));
function closePhoto(){$('#photo-dialog').close();lastPhotoTrigger?.focus({preventScroll:true})}
$('#close-photo').addEventListener('click',closePhoto);$('#prev-photo').addEventListener('click',()=>showPhoto(lightboxIndex-1));$('#next-photo').addEventListener('click',()=>showPhoto(lightboxIndex+1));
$('#photo-dialog').addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();showPhoto(lightboxIndex-1)}if(event.key==='ArrowRight'){event.preventDefault();showPhoto(lightboxIndex+1)}});
$('#photo-dialog').addEventListener('close',()=>lastPhotoTrigger?.focus({preventScroll:true}));

function syncAttendance(){const attending=$('input[name="attendance"]:checked').value==='yes';$('#guest-count-field').hidden=!attending;$('#guest-count').disabled=!attending}
document.querySelectorAll('input[name="attendance"]').forEach(input=>input.addEventListener('change',syncAttendance));

function applyGuestToUi(guest){
 verifiedGuest=guest;
 const name=(guest?.name||'').trim();
 if(name){
  $('#cover-guest').textContent=name;
  $('#guest-name').value=name;
 }
 const receptions=resolveReceptionCards(guest);
 applyEventsToUi(receptions);

 if(guest?.rsvpStatus&&guest.rsvpStatus!=='pending'){
  const isNo=guest.rsvpStatus==='not_attending';
  $('input[name="attendance"][value="'+(isNo?'no':'yes')+'"]').checked=true;
  const paxVal=Math.min(4,Math.max(1,Number(guest.pax||1)));
  $('#guest-count').value=String(paxVal);
  $('#guest-message').value=String(guest.rsvpMessage??guest.rsvp_message??'').trim();
  syncAttendance();
 }
}

function renderWishes(){
 const source=Array.isArray(remoteWishes)?remoteWishes:sampleWishes;
 const rows=source.filter(row=>row&&typeof (row.rsvp_message??row.rsvpMessage??row.message)==='string'&&String(row.rsvp_message??row.rsvpMessage??row.message).trim().length>0);
 const list=$('#wishes-list');
 list.replaceChildren();
 if(!rows.length){
  const empty=document.createElement('p');
  empty.className='wishes-empty';
  empty.textContent='Belum ada ucapan. Jadilah yang pertama mengirimkan doa hangat untuk Fakhri & Raisya.';
  list.append(empty);
  $('#more-wishes').hidden=true;
  return;
 }
 for(const row of rows.slice(0,visibleWishes)){
  const article=document.createElement('article');
  article.className='wish';
  const head=document.createElement('div');
  head.className='wish-heading';
  const name=document.createElement('h4');
  name.textContent=(row.name||'Tamu').trim();
  head.append(name);
  const rawDate=row.createdAt||row.created_at||row.date;
  if(rawDate){
   const d=new Date(rawDate);
   if(!Number.isNaN(d.getTime())){
    const time=document.createElement('time');
    time.dateTime=rawDate;
    time.textContent=d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
    head.append(time);
   }
  }
  const text=document.createElement('p');
  text.textContent=String(row.rsvp_message??row.rsvpMessage??row.message??'').trim();
  article.append(head,text);
  list.append(article);
 }
 $('#more-wishes').hidden=rows.length<=visibleWishes;
}

async function fetchRemoteWishes(){
 try{
  const res=await fetch(`${API_BASE}/api/events/${EVENT_SLUG}/wishes`,{
   method:'GET',
   cache:'no-store',
   headers:{Accept:'application/json'}
  });
  if(!res.ok)return;
  const raw=await res.json().catch(()=>null);
  const list=Array.isArray(raw)?raw:(Array.isArray(raw?.data)?raw.data:(Array.isArray(raw?.wishes)?raw.wishes:null));
  if(!Array.isArray(list))return;
  remoteWishes=list;
  renderWishes();
 }catch(err){
  console.warn('Could not fetch wishes:',err);
  renderWishes();
 }
}

async function loadGuestAndValidate(){
 $('#open-invitation').disabled=true;

 if(demoMode==='locked'){
  showAccessFallback('locked','Undangan ini bersifat privat dan sudah dibuka di perangkat lain');
  return;
 }
 if(demoMode==='notfound'){
  showAccessFallback('not_found','Data tamu tidak ditemukan');
  return;
 }
 if(isPreviewMode){
  const previewName=(params.get('to')||'').trim()||'Tamu Undangan';
  const previewPax=Math.max(1,Math.min(4,Number(params.get('pax')||1)));
  applyGuestToUi({name:previewName,pax:previewPax,rsvpStatus:'pending'});
  $('#open-invitation').disabled=false;
  document.documentElement.dataset.invitationReady='true';
  window.dispatchEvent(new Event('wedding-ready'));
  fetchRemoteWishes();
  return;
 }
 if(!guestUid){
  showAccessFallback('not_found','Undangan ini bersifat privat dan hanya dapat diakses melalui tautan personal yang dikirimkan kepada Anda.');
  return;
 }

 try{
  const url=`${API_BASE}/api/events/${EVENT_SLUG}/rsvp/${encodeURIComponent(guestUid)}?deviceId=${encodeURIComponent(deviceId)}`;
  const res=await fetch(url,{
   method:'GET',
   cache:'no-store',
   headers:{Accept:'application/json','x-device-id':deviceId}
  });
  const data=await res.json().catch(()=>null);

  if(res.status===403||data?.code==='DEVICE_LOCKED'||data?.locked===true){
   showAccessFallback('locked',data?.error);
   return;
  }
  if(!res.ok||res.status===404||!data||data.error){
   showAccessFallback('not_found',data?.error);
   return;
  }

  applyGuestToUi(data);
  $('#open-invitation').disabled=false;
  document.documentElement.dataset.invitationReady='true';
  window.dispatchEvent(new Event('wedding-ready'));
  fetchRemoteWishes();
 }catch(err){
  console.error('Guest validation failed:',err);
  showAccessFallback('not_found','Gagal memverifikasi akses undangan. Mohon periksa koneksi Anda dan coba lagi.');
 }
}

applyEventsToUi(resolveReceptionCards(null));
renderWishes();
loadGuestAndValidate();

$('#more-wishes').addEventListener('click',()=>{visibleWishes+=5;renderWishes()});

$('#rsvp-form').addEventListener('submit',async event=>{
 event.preventDefault();
 const form=event.currentTarget;
 if(!form.reportValidity())return;
 const submit=form.querySelector('button[type="submit"]');
 if(submit.disabled)return;

 const values=new FormData(form);
 const currentName=String(values.get('name')||'').trim();
 const attendance=values.get('attendance')==='no'?'no':'yes';
 const attending=attendance==='yes';
 const pax=attending?Math.max(1,Number(values.get('pax')||1)):1;
 const message=String(values.get('message')||'').trim();

 if(!currentName){$('#guest-name').focus();return}

 if(isPreviewMode&&!guestUid){
  if(message){
   remoteWishes=[{name:currentName,rsvp_message:message,createdAt:new Date().toISOString()},...(Array.isArray(remoteWishes)?remoteWishes:[])];
   renderWishes();
  }
  const destLabel=primaryReception?primaryReception.rsvpLocation:mainEvent.city;
  $('#success-name').textContent=currentName;
  $('#success-message').textContent=attending
   ?`Mode pratinjau (${pax} Tamu): Kami sangat berbahagia dapat merayakan hari istimewa ini bersama Anda di ${destLabel}.`
   :'Mode pratinjau: Terima kasih telah mengabarkan. Doa dan restu Anda sangat berarti bagi kami.';
  form.hidden=true;$('#rsvp-success').hidden=false;$('#rsvp-success').focus({preventScroll:true});
  showToast('Mode pratinjau: gunakan tautan ?uid=... untuk menyimpan RSVP ke server.');
  return;
 }

 submit.disabled=true;
 submit.textContent='Mengirim…';

 const payload={
  uid:guestUid,
  name:currentName||verifiedGuest?.name||'',
  deviceId,
  rsvpStatus:attending?'attending':'not_attending',
  pax,
  rsvp_message:message
 };

 try{
  const res=await fetch(`${API_BASE}/api/events/${EVENT_SLUG}/rsvp`,{
   method:'POST',
   headers:{
    'Content-Type':'application/json',
    'x-device-id':deviceId
   },
   body:JSON.stringify(payload)
  });
  const result=await res.json().catch(()=>null);

  if(res.status===403||result?.code==='DEVICE_LOCKED'||result?.locked===true){
   showAccessFallback('locked',result?.error);
   return;
  }
  if(!res.ok){
   throw new Error(result?.error||`HTTP ${res.status}`);
  }

  if(window.ttq)window.ttq.track('CompleteRegistration',{content_name:'RSVP'});
  await fetchRemoteWishes();

  const destLabel=primaryReception?primaryReception.rsvpLocation:`${mainEvent.venue}, ${mainEvent.city}`;
  $('#success-name').textContent=currentName;
  $('#success-message').textContent=attending
   ?`Kami sangat berbahagia dapat merayakan hari istimewa ini bersama Anda. Sampai jumpa di ${destLabel}!`
   :'Terima kasih telah mengabarkan. Doa dan restu Anda sangat berarti bagi kami.';
  form.hidden=true;
  $('#rsvp-success').hidden=false;
  $('#rsvp-success').focus({preventScroll:true});
  showToast('Terima kasih! Konfirmasi kehadiran & ucapan Anda telah tersimpan.');
 }catch(err){
  console.error('RSVP POST failed:',err);
  showToast(err?.message&&!String(err.message).startsWith('HTTP')?err.message:'Gagal mengirim konfirmasi. Mohon periksa koneksi dan coba lagi.');
 }finally{
  submit.disabled=false;
  submit.textContent='Kirim Konfirmasi';
 }
});

$('#edit-rsvp').addEventListener('click',()=>{$('#rsvp-success').hidden=true;$('#rsvp-form').hidden=false;$('#guest-name').focus({preventScroll:true})});
