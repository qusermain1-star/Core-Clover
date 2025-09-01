/* ============================== 0) Session Guard ============================== */
const userName = localStorage.getItem('user_logged_in');
if (!userName) location.href = 'index.html';

/* ============================== 1) Shorthands & Utils ============================== */
const $ = (s)=>document.querySelector(s);
const clamp = (n,min,max)=>Math.max(min,Math.min(max,n));
const pad   = (n,d)=>String(n).padStart(d,'0');

function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
function sanitizeName(s){ return String(s).replace(/[^\p{L}\p{N}_-]+/gu, '_'); }
function todaySeed(){ return new Date().toISOString().slice(0,10); }
/* ===== RNG ===== */
function hashStr(str){
  let h = 1779033703 ^ str.length;
  for(let i=0;i<str.length;i++){ h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h<<13 | h>>>19; }
  return (h>>>0);
}
function mulberry32(a){ return function(){ a|=0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a>>>15, 1|a); t ^= t + Math.imul(t ^ t>>>7, 61|t);
  return ((t ^ t>>>14)>>>0)/4294967296; } }
function rng(seedStr){ return seedStr ? mulberry32(hashStr(seedStr)) : Math.random; }
/* ============================== 2) User & Clock ============================== */
// ดึง users ทั้งหมดจาก localStorage
const allUsers = JSON.parse(localStorage.getItem('users') || '{}');

// หาชื่อที่แสดง ถ้าไม่มีใช้ username แทน
const displayName = allUsers[userName]?.displayName || userName;

// อัปเดต UI
$('#userTitle').textContent   = displayName;
$('#userNameTop').textContent = displayName;


// นาฬิกา
function fmtDateTH(d=new Date()){ return d.toLocaleDateString('th-TH',{day:'2-digit',month:'2-digit',year:'numeric'}); }
function fmtTime(d=new Date()){  return d.toLocaleTimeString('th-TH',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'}); }
function tick(){
  const d = new Date();
  $('#today').textContent    = fmtDateTH(d);
  $('#dateText').textContent = fmtDateTH(d);
  $('#timeText').textContent = fmtTime(d);
  $('#nowTime').textContent  = fmtTime(d);
}
setInterval(tick, 1000); tick();

/* ============================== 3) Config / Guides ============================== */
function defaultLayout(){
  return {
    layoutMode: 'grid',
    box : { xPct:5, yPct:62, wPct:90, hPct:28, radius:18, opacity:75, bg:'#000', pad:18 },
    grid: { col:5, fontPx:40, color:'#fff', hgap:12, vgap:48, fontFamily: `'Oswald','Kanit',ui-sans-serif` },
    header:{ enable:true, hPct:11, textPx:36, color:'#fff' },
    slots: [],
    marketLabel:{ enable:true, text:'{MARKET}', xPct:50, yPct:8,  fontPx:32, color:'#fff', align:'center', rotateDeg:0, stroke:'#000', strokeW:6, fontFamily:`'Kanit',ui-sans-serif` },
    dateLabel  :{ enable:true, format:'{DD}/{MM}/{YYYY}', xPct:50, yPct:94, fontPx:24, color:'#fff', align:'center', rotateDeg:0, stroke:'#000', strokeW:6, fontFamily:`'Prompt',ui-sans-serif` }
  };
}
function upgradeToGuides(raw){
  if (!raw) return null;
  if (Array.isArray(raw.guides)) return raw;
  return {
    popupEnabled: !!raw.popupEnabled,
    guides: [{
      id:'g1', name:'ใบแนวทาง', enabled:true,
      image: raw.popupImage || '',
      layout: raw.layout || defaultLayout(),
      gen: raw.gen || {digits:2, count:10, unique:true, seed:''}
    }]
  };
}

// โหลด config ของ user ปัจจุบันจาก localStorage
function getGuideConfig(){
  const all = JSON.parse(localStorage.getItem('user_configs')||'{}');
  const raw = all[userName] || null;
  return upgradeToGuides(raw);
}
function getImagesFromCfg(cfg){
  if(!cfg) return [];
  if (Array.isArray(cfg.popupImages) && cfg.popupImages.length){
    return cfg.popupImages.filter(Boolean).slice(0,4);
  }
  return cfg.popupImage ? [cfg.popupImage] : [];
}
function getEnabledGuides(cfg){
  if(!cfg || !Array.isArray(cfg.guides)) return [];
  return cfg.guides.filter(g => g.enabled && g.image);
}
const cfg            = getGuideConfig();
const enabledGuides  = getEnabledGuides(cfg);
const images         = enabledGuides.map(g => g.image);
let   currentIndex   = 0;

// ส่งให้ส่วนอื่นใช้
window.__images       = images;
window.__currentIndex = currentIndex;
window.__guides       = enabledGuides;
window.getActiveGuide = () => enabledGuides[currentIndex] || null;

// layout ของใบที่เลือก (fallback default)
function getActiveLayout(){
  const g = window.getActiveGuide();
  return g && g.layout ? { ...defaultLayout(), ...g.layout } : defaultLayout();
}

/* ============================== 4) Tabs (Images) ============================== */
const tabsEl = $('#tabs');
const imgEl  = $('#guideImg');

function renderTabs(){
  if (!images.length){
    tabsEl.innerHTML = '<div class="tab active">IMAGE 1</div>';
    imgEl.src = ''; imgEl.alt = 'ยังไม่มีรูปจากผู้ดูแล';
    return;
  }
  tabsEl.innerHTML = images.map((_,i)=>`<div class="tab ${i===currentIndex?'active':''}" data-idx="${i}">IMAGE ${i+1}</div>`).join('');
  imgEl.src = images[currentIndex];
  imgEl.alt = enabledGuides[currentIndex]?.name || `IMAGE ${currentIndex+1}`;
  tabsEl.querySelectorAll('.tab').forEach(el=>{
    el.onclick = ()=>{ currentIndex = +el.dataset.idx || 0; window.__currentIndex = currentIndex; renderTabs(); };
  });
}
renderTabs();


/* ============================== 5) Markets (per SET) ============================== */
/** ชุดห้องของแต่ละ SET */
const marketsBySet = {
  1: [
    { name:'ลาว EXTRA',       time:'08:25' },
    { name:'นิเคอิเช้า VIP',  time:'09:00' },
    { name:'ฮานอยอาเชียน',   time:'09:10' },
    { name:'นิเคอิเช้า',     time:'09:20' },
    { name:'จีนเช้า VIP',     time:'10:00' },
    { name:'จีนเช้า',        time:'10:20' },
    { name:'ลาว TV',          time:'10:25' },
    { name:'ฮั่งเส็งเช้า VIP', time:'10:30' },
    { name:'ฮั่งเส็งเช้า',   time:'10:50' },
    { name:'ฮานอย HD',        time:'11:10' },
    { name:'ไต้หวัน VIP',      time:'11:30' },
    { name:'ไต้หวัน',        time:'12:10' },
    { name:'ฮานอยสตาร์',     time:'12:10' },
    { name:'เกาหลี VIP',       time:'12:30' },
    { name:'เกาหลี',         time:'12:45' },
    { name:'นิเคอิบ่าย',       time:'12:50' },
    { name:'นิเคอิบ่าย VIP',  time:'13:20' },
    { name:'ลาว HD',      time:'13:40' },
    { name:'จีนบ่าย',     time:'13:45' },
    { name:'ฮานอย TV',     time:'14:10' },
    { name:'จีนบ่าย VIP',        time:'14:20' },
    { name:'ฮั่งเส็งบ่าย',          time:'14:50' },
    { name:'ฮั่งเส็งบ่าย VIP', time:'15:20' },
    { name:'ลาวสตาร์',   time:'15:40' },
    { name:'สิงคโปร์',        time:'15:55' },
    { name:'ไทยปิดเย็น',      time:'16:00' },
    { name:'ฮานอยกาชาด',        time:'16:10' },
    { name:'สิงคโปร์ VIP',     time:'17:00' },
    { name:'ฮานอยพิเศษ',         time:'17:10' },
    { name:'ฮานอยสามัคคี',       time:'17:10' },
    { name:'ฮานอยปกติ',         time:'18:10' },
    { name:'ฮานอย VIP',       time:'19:10' },
    { name:'ฮานอยพัฒนา',         time:'19:10' },
    { name:'ลาวพัฒนา',       time:'20:15' },
    { name:'ลาวสามัคคี	',   time:'20:20' },
    { name:'ลาวอาเซียน',        time:'20:55' },
    { name:'ลาว VIP',      time:'21:20' },
    { name:'ลาวสามัคคี VIP',        time:'21:25' },
    { name:'อังกฤษ VIP',     time:'21:45' },
    { name:'ลาวSTAR VIP',         time:'21:45' },
    { name:'ฮานอย Extra',       time:'22:10' },
    { name:'อังกฤษ',         time:'22:15' },
    { name:'เยอรมัน',       time:'22:15' },
    { name:'รัสเซีย',         time:'22:30' },
    { name:'เยอรมัน VIP',     time:'22:45' },
    { name:'ลาวกาชาด',         time:'23:25' },
    { name:'รัสเซีย VIP',       time:'23:45' },
    { name:'ดาวโจนส์ VIP',         time:'00:10' },
    { name:'ดาวโจนส์ STAR',       time:'01:00' },
    { name:'ดาวน์โจนปกติ',         time:'01:00' },
  ],
  2: [
    { name:'ลาว EXTRA',       time:'08:25' },
    { name:'นิเคอิเช้า VIP',  time:'09:00' },
    { name:'ฮานอยอาเชียน',   time:'09:10' },
    { name:'จีนเช้า VIP',     time:'10:00' },
    { name:'ลาว TV',          time:'10:25' },
    { name:'ฮั่งเส็งเช้า VIP', time:'10:30' },
    { name:'ฮานอย HD',        time:'11:10' },
    { name:'ไต้หวัน VIP',      time:'11:30' },
    { name:'ฮานอยสตาร์',     time:'12:10' },
    { name:'เกาหลี VIP',       time:'12:30' },
    { name:'นิเคอิบ่าย VIP',  time:'13:20' },
    { name:'ลาว HD',      time:'13:40' },
    { name:'ฮานอย TV',     time:'14:10' },
    { name:'จีนบ่าย VIP',        time:'14:20' },
    { name:'ฮั่งเส็งบ่าย VIP', time:'15:20' },
    { name:'ลาวสตาร์',   time:'15:40' },
    { name:'ฮานอยกาชาด',        time:'16:10' },
    { name:'สิงคโปร์ VIP',     time:'17:00' },
    { name:'ฮานอยพิเศษ',         time:'17:10' },
    { name:'ฮานอยสามัคคี',       time:'17:10' },
    { name:'ฮานอยปกติ',         time:'18:10' },
    { name:'ฮานอย VIP',       time:'19:10' },
    { name:'ฮานอยพัฒนา',         time:'19:10' },
    { name:'ลาวสามัคคี	',   time:'20:20' },
    { name:'ลาวอาเซียน',        time:'20:55' },
    { name:'ลาว VIP',      time:'21:20' },
    { name:'ลาวสามัคคี VIP',        time:'21:25' },
    { name:'อังกฤษ VIP',     time:'21:45' },
    { name:'ลาวSTAR VIP',         time:'21:45' },
    { name:'ฮานอย Extra',       time:'22:10' },
    { name:'เยอรมัน VIP',     time:'22:45' },
    { name:'ลาวกาชาด',         time:'23:25' },
    { name:'รัสเซีย VIP',       time:'23:45' },
    { name:'ดาวโจนส์ VIP',         time:'00:10' },
    { name:'ดาวโจนส์ STAR',       time:'01:00' },
  ],
  3: [
    { name:'ธกส',        time:'10:00' },
    { name:'ออมสิน',     time:'13:00' },
    { name:'ไทย',        time:'15:00' },
    { name:'รัฐบาลไทย',  time:'15:00' },
  ],
  4: [
    { name:'นิเคอิเช้า Plus',  time:'09:00' },
    { name:'จีนเช้า Plus',     time:'10:00' },
    { name:'ฮั่งเส็งเช้า Plus', time:'10:30' },
    { name:'ไต้หวัน Plus',      time:'11:30' },
    { name:'เกาหลี Plus',       time:'12:30' },
    { name:'นิเคอิบ่าย Plus',  time:'13:20' },
    { name:'จีนบ่าย Plus',        time:'14:20' },
    { name:'ฮั่งเส็งบ่าย Plus', time:'15:20' },
    { name:'สิงคโปร์ Plus',     time:'17:00' },
    { name:'อังกฤษ Plus',     time:'21:45' },
    { name:'เยอรมัน Plus',     time:'22:45' },
    { name:'รัสเซีย Plus',       time:'23:45' },
    { name:'ดาวโจนส์ Plus',         time:'00:10' },
  ]
};

let activeSet = 1;
const selectedBySet = { 1:new Set(), 2:new Set(), 3:new Set(), 4:new Set() };

function renderMarketList(){
  const listEl = $('#marketList');
  const data   = marketsBySet[activeSet] || [];
  listEl.innerHTML = data.map((m,i)=>`
    <label class="row-item">
      <input type="checkbox" class="mk" data-i="${i}" ${selectedBySet[activeSet].has(i)?'checked':''}>
      <span class="label">${m.name}</span>
      <span class="time">${m.time}</span>
    </label>
  `).join('');

  listEl.querySelectorAll('.mk').forEach(cb=>{
    cb.onchange = () => {
      const idx = +cb.dataset.i;
      const set = selectedBySet[activeSet];
      cb.checked ? set.add(idx) : set.delete(idx);
      syncAllToggle();
    };
  });
  syncAllToggle();
}

function syncAllToggle(){
  const data = marketsBySet[activeSet] || [];
  const chosen = selectedBySet[activeSet].size;
  $('#allToggle').checked = data.length>0 && chosen===data.length;
}
$('#allToggle').addEventListener('change', ()=>{
  const data = marketsBySet[activeSet] || [];
  const set  = selectedBySet[activeSet];
  if ($('#allToggle').checked) data.forEach((_,i)=>set.add(i));
  else set.clear();
  renderMarketList();
});

/* สลับ SET */
const set1=$('#set1'), set2=$('#set2'), set3=$('#set3'), set4=$('#set4');
function markSet(){
  set1.style.textDecoration=activeSet===1?'underline':'none';
  set2.style.textDecoration=activeSet===2?'underline':'none';
  set3.style.textDecoration=activeSet===3?'underline':'none';
  set4.style.textDecoration=activeSet===4?'underline':'none';
  $('#dayNote').textContent = activeSet===2 ? 'เสาร์ อาทิตย์' : '';
}
set1.onclick=()=>{ activeSet=1; markSet(); renderMarketList(); };
set2.onclick=()=>{ activeSet=2; markSet(); renderMarketList(); };
set3.onclick=()=>{ activeSet=3; markSet(); renderMarketList(); };
set4.onclick=()=>{ activeSet=4; markSet(); renderMarketList(); };

markSet(); renderMarketList();

/* ============================== 6) Generator ============================== */
function pickGenConfig(){
  const g = window.getActiveGuide && window.getActiveGuide();
  const base = (g && g.gen) || (cfg?.gen) || { digits:2, count:10, unique:true, seed:'' };
  if (activeSet === 1) return base;
  return { digits:3, count:15, unique:true, seed: base.seed }; // ตัวอย่างคัสตอมตาม SET
}
function generateByConfig(gen){
  const digits = clamp(parseInt(gen.digits,10)||2, 1, 7);
  const max    = Math.pow(10, digits);
  const want   = Math.max(1, parseInt(gen.count,10) || 1);
  const need   = Math.min(want, gen.unique ? max : want);
  const seedStr = gen.seed?.toString().trim() || todaySeed();
  const rand  = rng(seedStr);
  const used  = new Set();
  const out   = [];
  let guard   = 0;
  while(out.length < need && guard<100000){
    const v = Math.floor(rand()*max), s = pad(v, digits);
    if (gen.unique && used.has(s)){ guard++; continue; }
    if (gen.unique) used.add(s);
    out.push(s);
  }
  return out;
}
function generateForMarket(genBase, marketName, idx){
  const seedBase = genBase.seed || todaySeed();
  const seed = `${seedBase}|${marketName}|${idx}|${Date.now()}`;
  const gen  = { ...genBase, seed };
  return generateByConfig(gen);
}
/* ============================== 7) Nice Alert (modal) ============================== */
async function niceAlert(message, { title='แจ้งเตือน', okText='ตกลง', autoCloseMs=0 } = {}){
  const modal = document.getElementById('niceModal');
  if (!modal) { alert(message); return; } // fallback

  const ttl   = document.getElementById('niceTitle');
  const msg   = document.getElementById('niceMsg');
  const okBtn = document.getElementById('niceOk');
  const cancelBtn = document.getElementById('niceCancel');

  let resolveFn, timer=null;
  ttl.textContent = title;
  msg.textContent = message;
  okBtn.textContent = okText;
  if (cancelBtn) cancelBtn.style.display = 'none';

  modal.classList.add('show');

  const close = () => {
    modal.classList.remove('show');
    okBtn.removeEventListener('click', onOk);
    document.removeEventListener('keydown', onKey);
    modal.removeEventListener('click', onBackdrop);
    if (timer) clearTimeout(timer);
    resolveFn?.();
  };
  const onOk       = () => close();
  const onKey      = (e)=>{ if (e.key==='Enter' || e.key==='Escape') close(); };
  const onBackdrop = (e)=>{ if (e.target.id==='niceModal') close(); };

  okBtn.addEventListener('click', onOk);
  document.addEventListener('keydown', onKey);
  modal.addEventListener('click', onBackdrop);

  if (autoCloseMs>0) timer = setTimeout(close, autoCloseMs);
  return new Promise(res => { resolveFn = res; });
}
/* ============================== 8) Canvas & Draw ============================== */
const DEFAULT_FAMILY = `'Kanit','Prompt','Oswald',system-ui,-apple-system,'Segoe UI',ui-sans-serif`;
const fontSpec = (weight=800, px=40, family=DEFAULT_FAMILY) => `${weight} ${px}px ${family || DEFAULT_FAMILY}`;

async function waitFontsReady(){ try{ if (document.fonts?.ready) await document.fonts.ready; }catch(_){} }
function formatDateTokens(d=new Date(),fmt='{DD}/{MM}/{YYYY}'){
  const DD=String(d.getDate()).padStart(2,'0');
  const MM=String(d.getMonth()+1).padStart(2,'0');
  const YYYY=String(d.getFullYear());
  return String(fmt).replace('{DD}',DD).replace('{MM}',MM).replace('{YYYY}',YYYY);
}
function loadImg(src){
  return new Promise((resolve, reject)=>{
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = ()=>resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
function roundRect(ctx,x,y,w,h,r){
  const rr = Math.min(r, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x+rr,y);
  ctx.arcTo(x+w,y,x+w,y+h,rr);
  ctx.arcTo(x+w,y+h,x,y+h,rr);
  ctx.arcTo(x,y+h,x,y,rr);
  ctx.arcTo(x,y,x+w,y,rr);
  ctx.closePath();
}
function drawTextLabel(ctx, label, W, H, text){
  if(!label?.enable || !text) return;

  const x = Math.round(W * (label.xPct/100));
  const y = Math.round(H * (label.yPct/100));
  const fontPx = clamp(parseInt(label.fontPx||28,10), 10, 240);
  const family = label.fontFamily || DEFAULT_FAMILY;
  const weight = label.fontWeight || 800;
  const sw = (typeof label.strokeW==='number') ? label.strokeW : 6;

  ctx.save();
  ctx.translate(x,y);
  if(label.rotateDeg) ctx.rotate((label.rotateDeg*Math.PI)/180);
  ctx.font = fontSpec(weight, fontPx, family);
  ctx.textAlign = (['left','center','right'].includes(label.align)?label.align:'center');
  ctx.textBaseline = 'middle';

  if(sw>0){
    ctx.lineWidth = sw;
    ctx.strokeStyle = label.stroke || 'rgba(0,0,0,.85)';
    ctx.strokeText(String(text), 0, 0);
  }
  ctx.fillStyle = label.color || '#fff';
  ctx.fillText(String(text), 0, 0);
  ctx.restore();
}
function drawNumsGrid(ctx, nums, opts){
  const { x,y,w, col=5, gap=12, fontPx=40, weight=800, family=DEFAULT_FAMILY, color='#fff', vgap=48 } = opts;
  ctx.font = fontSpec(weight, fontPx, family);
  ctx.fillStyle = color; ctx.textBaseline='middle';
  const cellW = (w - gap*(col-1)) / col;
  let cx=x, cy=y;
  nums.forEach((n,i)=>{
    const t=String(n), tw=ctx.measureText(t).width;
    ctx.fillText(t, cx + (cellW - tw)/2, cy);
    if((i%col)===(col-1)){ cx=x; cy+=vgap; } else { cx+=cellW+gap; }
  });
}
function drawNumbersBySlots(ctx, numbers, slots, W, H, digitsDefault, gridFamily){
  if(!Array.isArray(slots) || !slots.length) return;
  slots.forEach((s,i)=>{
    const raw = numbers[i] ?? '0';
    const d   = clamp(parseInt(s.digits ?? digitsDefault,10) || digitsDefault, 1, 7);
    const txt = pad(parseInt(raw,10)||0, d);
    const x = Math.round(W * (s.xPct/100));
    const y = Math.round(H * (s.yPct/100));
    const fontPx = clamp(parseInt(s.fontPx||40,10), 12, 240);
    const weight = s.fontWeight || 800;
    const family = s.fontFamily || gridFamily || DEFAULT_FAMILY;
    const fill   = s.color || '#fff';
    const stroke = s.strokeColor || 'rgba(0,0,0,.85)';
    const sw     = (typeof s.strokeWidth==='number') ? s.strokeWidth : 8;

    ctx.save();
    ctx.translate(x,y);
    if (typeof s.rotateDeg === 'number') ctx.rotate((s.rotateDeg*Math.PI)/180);
    ctx.font = fontSpec(weight, fontPx, family);
    ctx.textAlign='center'; ctx.textBaseline='middle';
    if (sw>0){ ctx.lineWidth=sw; ctx.strokeStyle=stroke; ctx.strokeText(txt,0,0); }
    ctx.fillStyle=fill; ctx.fillText(txt,0,0);
    ctx.restore();
  });
}
async function composeImage(baseSrc, _metaText, numbers, {marketName=''} = {}){
  if(!baseSrc) throw new Error('ไม่มีรูปแนวทาง');
  await waitFontsReady();

  const layout = getActiveLayout();
  const base   = await loadImg(baseSrc);
  const maxSide= 1200;
  const scale  = Math.min(1, maxSide / Math.max(base.naturalWidth, base.naturalHeight));
  const W      = Math.round(base.naturalWidth * scale);
  const H      = Math.round(base.naturalHeight * scale);

  const canvas = $('#composeCanvas');
  const ctx    = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;

  ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,W,H);
  ctx.drawImage(base, 0, 0, W, H);

  if (layout.marketLabel?.enable){
    const txt = String(layout.marketLabel.text || '{MARKET}').replace('{MARKET}', marketName || '');
    drawTextLabel(ctx, layout.marketLabel, W, H, txt);
  }
  if (layout.dateLabel?.enable){
    const dateText = formatDateTokens(new Date(), layout.dateLabel.format || '{DD}/{MM}/{YYYY}');
    drawTextLabel(ctx, layout.dateLabel, W, H, dateText);
  }

  if (layout.layoutMode==='slots' && Array.isArray(layout.slots) && layout.slots.length){
    const digitsDefault = clamp(parseInt(cfg?.gen?.digits,10)||2, 1, 7);
    drawNumbersBySlots(ctx, numbers, layout.slots, W, H, digitsDefault, layout.grid?.fontFamily);
  } else {
    const box = layout.box || {};
    const bx = Math.round(W * ((box.xPct??5)/100));
    const by = Math.round(H * ((box.yPct??62)/100));
    const bw = Math.round(W * ((box.wPct??90)/100));
    const bh = Math.round(H * ((box.hPct??28)/100));

    ctx.globalAlpha = clamp(((box.opacity??75)/100), 0, 1);
    ctx.fillStyle   = box.bg || '#000';
    roundRect(ctx, bx, by, bw, bh, box.radius ?? 18); ctx.fill();
    ctx.globalAlpha = 1;

    const grid = layout.grid || {};
    drawNumsGrid(ctx, numbers, {
      x: bx + (box.pad ?? 18),
      y: by + (box.pad ?? 18) + ((grid.fontPx ?? 40)/2),
      w: bw - 2*(box.pad ?? 18),
      col: grid.col ?? 5,
      gap: grid.hgap ?? 12,
      vgap: grid.vgap ?? 48,
      fontPx: grid.fontPx ?? 40,
      weight: grid.fontWeight ?? 800,
      family: grid.fontFamily || DEFAULT_FAMILY,
      color: grid.color ?? '#ffffff'
    });
  }

  $('#composedPreview').src = canvas.toDataURL('image/png');
  return canvas;
}
/* ============================== 9) Modal/Carousel ============================== */
function openModal(){ $('#guideModal').classList.add('show'); }
function closeModal(){ $('#guideModal').classList.remove('show'); }
$('#guideModal').addEventListener('click', e=>{ if(e.target.id==='guideModal') closeModal(); });
window.closeModal = closeModal;

let __pack = [];        // [{ market, nums, meta }]
let __packIndex = 0;

function updateSlideStatus(){
  const el = document.getElementById('slideStatus');
  if (!el) return;
  if (!__pack.length){ el.textContent = '—'; return; }
  const cur = __pack[__packIndex];
  el.textContent = `${__packIndex+1} / ${__pack.length} — ${cur.market}`;
}
async function showPackAt(i){
  if (!__pack.length) return;
  __packIndex = ((i % __pack.length) + __pack.length) % __pack.length;
  const item = __pack[__packIndex];

  const idx = (typeof window.__currentIndex === 'number') ? window.__currentIndex : 0;
  const baseSrc = (window.__images || [])[idx];
  if (!baseSrc) { await niceAlert('ไม่มีรูปแนวทาง'); return; }

  const canvas = await composeImage(baseSrc, item.meta, item.nums, { marketName:item.market });
  $('#composedPreview')?.setAttribute('src', canvas.toDataURL('image/png'));
  $('#guideResult').innerHTML = item.nums.map(n=>`<div class="pill">${n}</div>`).join('');
  $('#metaText').textContent  = item.meta;
  window.__lastNumbers = item.nums.slice();
  updateSlideStatus();
}
document.getElementById('btnPrev')?.addEventListener('click', ()=>showPackAt(__packIndex-1));
document.getElementById('btnNext')?.addEventListener('click', ()=>showPackAt(__packIndex+1));
document.getElementById('btnRollMore')?.addEventListener('click', ()=>{
  if (!__pack.length) return;
  const genBase = pickGenConfig();
  const layout  = getActiveLayout();
  __pack = __pack.map((item,i)=>{
    const market = item.market;
    const nums = (layout.layoutMode==='slots' && layout.slots?.length)
      ? generateNumbersForSlots(genBase, layout, `|${market}|${i}|reroll:${Date.now()}`)
      : generateForMarket(genBase, market, i);
    const meta = `SET ${activeSet} • ${market} • โหมด: ${genBase.digits} หลัก • จำนวน: ${nums.length} • ${genBase.unique?'ไม่ซ้ำ':'อนุญาตซ้ำ'}${genBase.seed? ' • Seed: '+genBase.seed:''}`;
    return { market, nums, meta };
  });
  showPackAt(__packIndex);
});

/* ============================== 10) Download (single / ZIP) ============================== */
function downloadCanvas(canvas, filename){
  if (canvas.toBlob) {
    canvas.toBlob(blob=>{
      if (!blob){ const a=document.createElement('a'); a.href=canvas.toDataURL('image/png'); a.download=filename; document.body.appendChild(a); a.click(); a.remove(); return; }
      const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=filename;
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    }, 'image/png');
  } else {
    const a=document.createElement('a'); a.href=canvas.toDataURL('image/png'); a.download=filename; document.body.appendChild(a); a.click(); a.remove();
  }
}
async function downloadImageResult(){
  if (__pack.length){
    const item = __pack[__packIndex];
    const idx = (typeof window.__currentIndex === 'number') ? window.__currentIndex : 0;
    const baseSrc = (window.__images || [])[idx];
    if (!baseSrc) { await niceAlert('ไม่มีรูปแนวทาง'); return; }
    const canvas = await composeImage(baseSrc, item.meta, item.nums, { marketName:item.market });
    return downloadCanvas(canvas, `lotto-${sanitizeName(item.market)}-${todaySeed()}.png`);
  }
  const nums = window.__lastNumbers || [];
  if (!nums.length) { await niceAlert('ยังไม่มีผลลัพธ์'); return; }

  const idx = (typeof window.__currentIndex === 'number') ? window.__currentIndex : 0;
  const baseSrc = (window.__images || [])[idx];
  if (!baseSrc) { await niceAlert('ไม่มีรูปแนวทาง'); return; }

  const firstChecked = document.querySelector('.mk:checked');
  const data = marketsBySet[activeSet] || [];
  const firstMarket = firstChecked ? (data[+firstChecked.dataset.i]?.name || '') : '';
  const meta = ($('#metaText')?.textContent || '').trim();

  const canvas = await composeImage(baseSrc, meta, nums, { marketName:firstMarket });
  downloadCanvas(canvas, `lotto-guide-${todaySeed()}.png`);
}
window.downloadImageResult = downloadImageResult;

function canvasToPngBlob(canvas){
  return new Promise(resolve=>{
    if (canvas.toBlob){ canvas.toBlob(b=>resolve(b),'image/png'); }
    else {
      const dataUrl = canvas.toDataURL('image/png');
      const byteString = atob(dataUrl.split(',')[1]);
      const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
      const ab=new ArrayBuffer(byteString.length), ia=new Uint8Array(ab);
      for (let i=0;i<byteString.length;i++) ia[i]=byteString.charCodeAt(i);
      resolve(new Blob([ab],{type:mimeString}));
    }
  });
}

/* ZIP: ดาวน์โหลดหลายห้อง */
/* ============================== Download selected (ZIP) – images only ============================== */
async function downloadSelectedAll(){
  const chosenIdxs = Array.from(selectedBySet[activeSet]);
  const list = marketsBySet[activeSet] || [];

  if (chosenIdxs.length === 0) {
    await niceAlert('โปรดเลือกอย่างน้อย 1 ห้อง', { title:'ยังไม่ได้เลือก' });
    return;
  }

  const idx = (typeof window.__currentIndex === 'number') ? window.__currentIndex : 0;
  const baseSrc = (window.__images || [])[idx];
  if (!baseSrc){
    await niceAlert('ไม่มีรูปแนวทาง', { title:'ไม่พบรูป' });
    return;
  }
  if (typeof JSZip === 'undefined'){
    await niceAlert('ไม่พบ JSZip. โปรดอิมพอร์ต jszip.min.js', { title:'พบปัญหา' });
    return;
  }

  const genBase = pickGenConfig();
  const layout  = getActiveLayout();
  const zip     = new JSZip();
  const folder  = zip.folder(`lotto-${todaySeed()}`);

  for (let i=0; i<chosenIdxs.length; i++){
    const mIdx   = chosenIdxs[i];
    const market = list[mIdx]?.name || `set-${i+1}`;

    const nums = (layout.layoutMode === 'slots' && layout.slots?.length)
      ? generateNumbersForSlots(genBase, layout, `|${market}|${i}`)
      : generateForMarket(genBase, market, i);

    const meta   = `SET ${activeSet} • ${market} • โหมด: ${genBase.digits} หลัก • จำนวน: ${nums.length} • ${genBase.unique?'ไม่ซ้ำ':'ซ้ำได้'}${genBase.seed? ' • Seed: '+genBase.seed:''}`;
    const canvas = await composeImage(baseSrc, meta, nums, { marketName: market });
    const blob   = await canvasToPngBlob(canvas);

    // ชื่อไฟล์เรียงตามลำดับที่เลือก
    const indexStr = String(i+1).padStart(3,'0');
    const fname    = `${indexStr}-${sanitizeName(market)}.png`;

    folder.file(fname, blob);           // ✅ เฉพาะรูป
    // ❌ ไม่สร้างไฟล์ .txt แล้ว
  }

  const zipBlob = await zip.generateAsync({
    type:'blob',
    compression:'DEFLATE',
    compressionOptions:{ level:6 }
  });

  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url; a.download = `lotto-pack-${todaySeed()}.zip`;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);

  await niceAlert(`บีบอัดและดาวน์โหลดแล้ว ${chosenIdxs.length} รูปเป็น ZIP เรียบร้อย`, {
    title:'ดาวน์โหลดสำเร็จ', okText:'ตกลง'
  });
}

document.getElementById('btnDownloadAll')?.addEventListener('click', downloadSelectedAll);
window.downloadImageResult = downloadImageResult;
window.downloadSelectedAll = downloadSelectedAll;

/* Create pack จากห้องที่เลือกทั้งหมด */
$('#btnCreate').addEventListener('click', async ()=>{
  const chosenIdxs = Array.from(selectedBySet[activeSet]);
  if (!chosenIdxs.length){ await niceAlert('โปรดเลือกอย่างน้อย 1 ห้อง',{title:'ยังไม่ได้เลือก'}); return; }

  const genBase = pickGenConfig();
  const layout  = getActiveLayout();

  const imgIdx  = (typeof window.__currentIndex === 'number') ? window.__currentIndex : 0;
  const baseSrc = (window.__images || [])[imgIdx];
  if (!baseSrc){ await niceAlert('ไม่มีรูปแนวทาง',{title:'ไม่พบรูป'}); return; }

  const list = marketsBySet[activeSet] || [];
  __pack = []; __packIndex = 0;

  chosenIdxs.forEach((mIdx, i)=>{
    const market = list[mIdx]?.name || `set-${i+1}`;
    const nums = (layout.layoutMode==='slots' && layout.slots?.length)
      ? generateNumbersForSlots(genBase, layout, `|${market}|${i}`)
      : generateForMarket(genBase, market, i);
    const meta = `SET ${activeSet} • ${market} • โหมด: ${genBase.digits} หลัก • จำนวน: ${nums.length} • ${genBase.unique?'ไม่ซ้ำ':'อนุญาตซ้ำ'}${genBase.seed? ' • Seed: '+genBase.seed:''}`;
    __pack.push({ market, nums, meta });
  });

  openModal();
  try { await showPackAt(0); } catch(e){ console.warn(e); }
});

/* ============================== 11) Misc / Helpers kept ============================== */
function getCheckedMarketNames(){
  const data  = marketsBySet[activeSet] || [];
  const idxs  = Array.from(selectedBySet[activeSet]);
  return idxs.map(i => data[i]?.name).filter(Boolean);
}
function drawMarketLabels(ctx, labels, W, H, marketName){
  if(!Array.isArray(labels) || !labels.length) return;
  labels.forEach(l=>{
    if(!l?.enable) return;
    const text = String(l.text||'').replace(/\{MARKET\}/g, marketName||''); if(!text) return;
    const x = Math.round(W*(l.xPct/100)), y = Math.round(H*(l.yPct/100));
    const fontPx = clamp(parseInt(l.fontPx||28,10), 8, 240);
    ctx.save(); ctx.translate(x,y); if (typeof l.rotateDeg==='number') ctx.rotate((l.rotateDeg*Math.PI)/180);
    ctx.font = `${l.fontWeight||800} ${fontPx}px ui-sans-serif, Segoe UI, Tahoma`;
    ctx.textAlign = (l.align==='center'?'center':l.align==='right'?'right':'left');
    ctx.textBaseline = 'middle';
    const sw = (typeof l.strokeW==='number')?l.strokeW:6;
    if (sw>0){ ctx.lineWidth=sw; ctx.strokeStyle=l.stroke||'rgba(0,0,0,.75)'; ctx.strokeText(text,0,0); }
    ctx.fillStyle=l.color||'#fff'; ctx.fillText(text,0,0); ctx.restore();
  });
}
downloadSelectedAll
/* ============================== 12) Logout ============================== */
function logout(){ localStorage.removeItem('user_logged_in'); location.href = 'index.html'; }
window.logout = logout;

/* ============================== Grid drawer (legacy) ============================== */
function drawNumsGridLegacy(ctx, nums, opts){
  const { x, y, w, col=5, gap=12,
          font='800 40px ui-sans-serif, Segoe UI, Tahoma',
          color='#ffffff' } = opts;
  ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'middle';
  const cellW = (w - gap*(col-1)) / col;
  let cx = x, cy = y;
  nums.forEach((n,i)=>{
    const text = String(n);
    const tw = ctx.measureText(text).width;
    ctx.fillText(text, cx + (cellW - tw)/2, cy);
    if((i % col) === (col-1)){ cx = x; cy += 48; }
    else { cx += cellW + gap; }
  });
}

/* ============================== (kept) MarketLabel drawers ============================== */
function drawMarketLabel(ctx, label, W, H, text){ // kept = basic
  if(!label?.enable || !text) return;
  const x = Math.round(W * (label.xPct/100));
  const y = Math.round(H * (label.yPct/100));
  const fontPx = clamp(parseInt(label.fontPx||28,10), 10, 200);
  ctx.save();
  ctx.font = `800 ${fontPx}px ui-sans-serif, Segoe UI, Tahoma`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = label.color || '#ffffff';
  ctx.textAlign  = (label.align==='center' ? 'center' : label.align==='right' ? 'right' : 'left');
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur  = 6;
  if (typeof label.rotateDeg === 'number' && label.rotateDeg){
    ctx.translate(x,y);
    ctx.rotate((label.rotateDeg * Math.PI)/180);
    ctx.fillText(String(text), 0, 0);
  }else{
    ctx.fillText(String(text), x, y);
  }
  ctx.restore();
}
function drawMarketLabelAdvanced(ctx, label, W, H, marketName){
  if(!label?.enable) return;
  const txt = String(label.text || '').replace(/\{MARKET\}/g, marketName || '');
  if(!txt) return;
  const x = Math.round(W * (label.xPct/100));
  const y = Math.round(H * (label.yPct/100));
  const fontPx = clamp(parseInt(label.fontPx||28,10), 8, 240);
  ctx.save();
  ctx.translate(x,y);
  if (typeof label.rotateDeg === 'number') ctx.rotate((label.rotateDeg*Math.PI)/180);
  ctx.font = `${label.fontWeight||800} ${fontPx}px ui-sans-serif, Segoe UI, Tahoma`;
  ctx.textAlign = (label.align==='center' ? 'center' : label.align==='right' ? 'right' : 'left');
  ctx.textBaseline = 'middle';
  const sw = (typeof label.strokeW==='number') ? label.strokeW : 6;
  if (sw>0){ ctx.lineWidth = sw; ctx.strokeStyle = label.stroke || 'rgba(0,0,0,.75)'; ctx.strokeText(txt, 0, 0); }
  ctx.fillStyle = label.color || '#fff';
  ctx.fillText(txt, 0, 0);
  ctx.restore();
}

/* ============================== Slots helpers ============================== */
function generateNumbersForSlots(genBase, layout, seedSuffix = ''){
  const slots = Array.isArray(layout?.slots) ? layout.slots : [];
  if (!slots.length) return generateByConfig(genBase);

  const seedBase = (genBase.seed && String(genBase.seed).trim())
    ? String(genBase.seed).trim()
    : new Date().toISOString().slice(0,10);

  const out = [];
  const now = Date.now();
  for(let i=0;i<slots.length;i++){
    const d = Math.max(1, Math.min(7, parseInt(slots[i].digits ?? genBase.digits,10) || 2));
    const g = { digits:d, count:1, unique:true, seed:`${seedBase}|slot:${i}${seedSuffix}|${now}` };
    out.push(generateByConfig(g)[0]);
  }
  return out;
}

/* ============================== Drawing (text/grid) ============================== */
// (ซ้ำเดิมที่ท้ายไฟล์ – เก็บไว้แต่รีเนมไม่ให้ชน)
async function loadImg2(src){ return new Promise((res,rej)=>{ const i=new Image(); i.crossOrigin='anonymous'; i.onload=()=>res(i); i.onerror=rej; i.src=src; }); }
function roundRect2(ctx,x,y,w,h,r){ const rr=Math.min(r,w/2,h/2); ctx.beginPath();
  ctx.moveTo(x+rr,y); ctx.arcTo(x+w,y,x+w,y+h,rr); ctx.arcTo(x+w,y+h,x,y+h,rr);
  ctx.arcTo(x,y+h,x,y,rr); ctx.arcTo(x,y,x+w,y,rr); ctx.closePath(); }

/* ============================== (kept) composeImage รุ่นเก่า ============================== */
async function composeImageLegacy(baseSrc, metaText, numbers, opts = {}){
  const layout = getActiveLayout();
  const base = await loadImg(baseSrc);
  const maxSide = 1200;
  const scale   = Math.min(1, maxSide / Math.max(base.naturalWidth, base.naturalHeight));
  const W = Math.round(base.naturalWidth * scale);
  const H = Math.round(base.naturalHeight * scale);

  const canvas = $('#composeCanvas');
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0,0,W,H);
  ctx.drawImage(base, 0, 0, W, H);

  // ใช้ตัว basic (เก็บไว้)
  drawMarketLabel(ctx, layout.marketLabel, W, H, opts.marketName);

  if(layout.layoutMode === 'slots' && Array.isArray(layout.slots) && layout.slots.length){
    const digitsDefault = Math.max(1, Math.min(7, parseInt(cfg?.gen?.digits,10) || 2));
    drawNumbersBySlots(ctx, numbers, layout.slots, W, H, digitsDefault);
  }else{
    const box = layout?.box || defaultLayout().box;
    const bx = Math.round(W * (box.xPct/100));
    const by = Math.round(H * (box.yPct/100));
    const bw = Math.round(W * (box.wPct/100));
    const bh = Math.round(H * (box.hPct/100));

    ctx.globalAlpha = clamp((box.opacity??75)/100, 0, 1);
    ctx.fillStyle   = box.bg || '#000000';
    roundRect(ctx, bx, by, bw, bh, box.radius ?? 18);
    ctx.fill();
    ctx.globalAlpha = 1;

    const grid = layout?.grid || defaultLayout().grid;
    drawNumsGridLegacy(ctx, numbers, {
      x: bx + (box.pad ?? 18),
      y: by + (box.pad ?? 18) + (grid.fontPx/2),
      w: bw - 2*(box.pad ?? 18),
      col: grid.col ?? 5,
      gap: grid.hgap ?? 12,
      font: `800 ${grid.fontPx ?? 40}px ui-sans-serif, Segoe UI, Tahoma`,
      color: grid.color ?? '#ffffff'
    });
  }
}

downloadSelectedAll