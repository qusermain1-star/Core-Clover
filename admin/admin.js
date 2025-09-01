/* ========================================================================
 * Admin Core – single-file JS (cleaned & organized)
 * ===================================================================== */

/* --------------------------- 0) Guard --------------------------- */
if (!localStorage.getItem('admin_logged_in')) location.href = 'index.html';

/* ------------------------ 1) Utilities ------------------------- */
const $ = (s) => document.querySelector(s);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const toast = (msg, opts) =>
  (typeof showNiceAlert === 'function')
    ? showNiceAlert(msg, opts)
    : alert(opts?.title ? `${opts.title}\n\n${msg}` : msg);

/* ------------------------- 2) Storage -------------------------- */
function getUsers() {
  // upgrade old structure -> { u: {password, displayName} }
  const raw = JSON.parse(localStorage.getItem('users') || '{}');
  const out = {};
  for (const k of Object.keys(raw)) {
    const v = raw[k];
    out[k] = (v && typeof v === 'object')
      ? { password: String(v.password || ''), displayName: String(v.displayName || k) }
      : { password: String(v || ''),         displayName: k };
  }
  return out;
}
function setUsers(u) { localStorage.setItem('users', JSON.stringify(u)); }

function getCfgs()  { return JSON.parse(localStorage.getItem('user_configs') || '{}'); }
function setCfgs(o)  { localStorage.setItem('user_configs', JSON.stringify(o)); }

/* ========================================================================
 * 3) Users (Add / Edit / Pass / Delete + Confirm)
 * ===================================================================== */
function addUser() {
  const uEl = $('#newUser');
  const pEl = $('#newPass');
  const dEl = $('#newDisplay');

  const u = (uEl.value || '').trim();
  const p = (pEl.value || '').trim();
  const d = (dEl.value || '').trim() || u;

  if (!u || !p) {
    toast('กรุณากรอก Username และ Password ให้ครบ', { title: 'ข้อมูลไม่ครบ' });
    (!u ? uEl : pEl).focus();
    return;
  }

  const users = getUsers();
  if (users[u]) {
    toast(`มีผู้ใช้ "@${u}" อยู่แล้ว`, { title: 'ชื่อผู้ใช้ซ้ำ' });
    uEl.focus(); uEl.select?.();
    return;
  }

  users[u] = { password: p, displayName: d };
  setUsers(users);

  // reset form & refresh
  uEl.value = ''; pEl.value = ''; dEl.value = '';
  uEl.focus();
  render();

  toast('เพิ่มผู้ใช้เรียบร้อย', { title: 'สำเร็จ' });
}

function removeUser(u) {
  const users = getUsers();
  delete users[u];
  setUsers(users);

  const cfgs = getCfgs();
  if (Object.prototype.hasOwnProperty.call(cfgs, u)) {
    delete cfgs[u];
    setCfgs(cfgs);
  }
  render();
}

/* ---- confirm delete modal ---- */
let pendingUserDelete = null;
function confirmDeleteUser(u) {
  const disp = getUsers()[u]?.displayName || u;
  pendingUserDelete = u;
  $('#confirmText').textContent =
    `คุณแน่ใจหรือไม่ว่าต้องการลบผู้ใช้\n\n“${disp}” (@${u})\n\nการลบนี้จะไม่สามารถกู้คืนได้`;
  $('#confirmModal').classList.add('show');
}
function closeConfirm() {
  $('#confirmModal').classList.remove('show');
  pendingUserDelete = null;
}
$('#btnConfirmDelete').onclick = () => {
  if (!pendingUserDelete) return;
  removeUser(pendingUserDelete);
  closeConfirm();
};

/* ---- edit user (username/display) ---- */
let __editingUser = null;
function openEditUser(u) {
  const cur = getUsers()[u];
  if (!cur) return toast('ไม่พบผู้ใช้', { title: 'ข้อผิดพลาด' });
  __editingUser = u;
  $('#editUsername').value = u;
  $('#editDisplay').value  = cur.displayName || u;
  $('#editUserModal').classList.add('show');
}
function closeEditUser() {
  __editingUser = null;
  $('#editUserModal').classList.remove('show');
}
function saveEditUser() {
  if (!__editingUser) return closeEditUser();

  const users = getUsers();
  const cfgs  = getCfgs();

  const oldU = __editingUser;
  const newU = $('#editUsername').value.trim();
  const disp = ($('#editDisplay').value || '').trim();

  if (!newU)          return toast('Username ห้ามว่าง', { title: 'ไม่ถูกต้อง' });
  if (/\s/.test(newU))return toast('ห้ามมีช่องว่างใน Username', { title: 'ไม่ถูกต้อง' });

  const cur = users[oldU];
  if (!cur) return toast('ไม่พบผู้ใช้', { title: 'ข้อผิดพลาด' });

  cur.displayName = disp || newU;

  if (newU !== oldU) {
    if (users[newU]) return toast('มี Username นี้อยู่แล้ว', { title: 'ชื่อซ้ำ' });
    users[newU] = cur; delete users[oldU]; setUsers(users);
    if (Object.prototype.hasOwnProperty.call(cfgs, oldU)) {
      cfgs[newU] = cfgs[oldU]; delete cfgs[oldU]; setCfgs(cfgs);
    }
  } else {
    users[oldU] = cur; setUsers(users);
  }
  closeEditUser();
  render();
  toast('บันทึกแล้ว', { title: 'สำเร็จ' });
}

/* ---- change password ---- */
let __passUser = null;
function openPass(u) {
  __passUser = u;
  $('#pass1').value = '';
  $('#pass2').value = '';
  $('#passModal').classList.add('show');
}
function closePass() {
  __passUser = null;
  $('#passModal').classList.remove('show');
}
function savePass() {
  if (!__passUser) return closePass();
  const p1 = $('#pass1').value, p2 = $('#pass2').value;
  if (!p1)       return toast('กรอกรหัสผ่านใหม่', { title: 'ไม่ถูกต้อง' });
  if (p1 !== p2) return toast('รหัสผ่านไม่ตรงกัน', { title: 'ไม่ถูกต้อง' });

  const users = getUsers();
  if (!users[__passUser]) return toast('ไม่พบผู้ใช้', { title: 'ข้อผิดพลาด' });
  users[__passUser].password = p1; setUsers(users);
  closePass();
  toast('เปลี่ยนรหัสผ่านแล้ว', { title: 'สำเร็จ' });
}

/* ---- render user list ---- */
function render() {
  const box   = $('#userList');
  const users = getUsers();
  const cfgs  = getCfgs();
  const keys  = Object.keys(users);

  if (!keys.length) {
    box.innerHTML = `<div class="row"><div>ยังไม่มีผู้ใช้</div></div>`;
    return;
  }
  box.innerHTML = keys.map(k => {
    const enabled = !!cfgs[k]?.popupEnabled;
    const disp    = users[k]?.displayName || k;
    return `
      <div class="row" style="justify-content:space-between">
        <div>
          <strong>${disp}</strong>
          <span style="color:#98a2b3">(@${k})</span>
          ${enabled ? '<span class="badge">popup on</span>' : '<span class="badge danger">popup off</span>'}
        </div>
        <div style="display:flex; gap:8px">
          <button class="btn btn-ghost" onclick="openEditUser('${k}')">แก้ชื่อ</button>
          <button class="btn btn-ghost" onclick="openPass('${k}')">เปลี่ยนรหัส</button>
          <button class="btn btn-ghost" onclick="openCfg('${k}')">ตั้งป๊อปอัพ</button>
          <button class="btn danger"    onclick="confirmDeleteUser('${k}')">ลบ</button>
        </div>
      </div>
    `;
  }).join('');
}

/* expose user fns */
window.addUser       = addUser;
window.removeUser    = removeUser;
window.openEditUser  = openEditUser;
window.closeEditUser = closeEditUser;
window.saveEditUser  = saveEditUser;
window.openPass      = openPass;
window.closePass     = closePass;
window.savePass      = savePass;

/* ========================================================================
 * 4) Image helper (PNG resize to dataURL)
 * ===================================================================== */
async function fileToPngDataURL(file, maxSize=1200){
  const dataUrl = await new Promise((resolve, reject)=>{
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
  const img = await new Promise((resolve,reject)=>{
    const i = new Image();
    i.onload = ()=>resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });
  const w = img.width, h = img.height;
  const scale = Math.min(1, maxSize / Math.max(w, h));
  if (scale >= 1) return dataUrl;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

/* ========================================================================
 * 5) Layout / Guides (multi guides + editor)
 * ===================================================================== */
function defaultLayout(){
  return {
    layoutMode: 'grid',
    box   : { xPct:5, yPct:62, wPct:90, hPct:28, radius:18, opacity:75, bg:'#000000', pad:18 },

    grid  : { col:5, fontPx:40, color:'#ffffff', hgap:12, vgap:48,
              fontFamily:`'Oswald','Kanit',ui-sans-serif,Segoe UI,Tahoma` },
    header: { enable:true, hPct:11, textPx:36, color:'#ffffff' },

    slots : [],

    marketLabel:{ enable:true, text:'{MARKET}', xPct:50, yPct:8,  fontPx:32,
                  color:'#fff', align:'center', rotateDeg:0, stroke:'#000', strokeW:6,
                  fontFamily:`'Kanit',ui-sans-serif,Segoe UI,Tahoma` },

    dateLabel  :{ enable:true, format:'{DD}/{MM}/{YYYY}', xPct:50, yPct:94, fontPx:24,
                  color:'#fff', align:'center', rotateDeg:0, stroke:'#000', strokeW:6,
                  fontFamily:`'Prompt',ui-sans-serif,Segoe UI,Tahoma` }
  };
}

/* ---- guides struct upgrader ---- */
function ensureGuidesStruct(cfg) {
  if (Array.isArray(cfg?.guides)) return cfg;
  const first = {
    id:'g1', name:'ใบหลัก', enabled: !!cfg?.popupEnabled,
    image: cfg?.popupImage || '', layout: cfg?.layout || defaultLayout(),
    gen: cfg?.gen || { digits:2, count:10, unique:true, seed:'' }
  };
  return { popupEnabled: !!cfg?.popupEnabled, guides: [first] };
}

/* ---- gen helpers ---- */
function metaText(g){
  return `โหมด: ${g.digits} หลัก • จำนวน: ${g.count} • ${g.unique ? 'ไม่ซ้ำ' : 'อนุญาตซ้ำ'}${g.seed ? ' • Seed: '+g.seed : ''}`;
}
function readGenFromForm(){
  return {
    digits: parseInt($('#cfgDigits').value, 10),
    count : Math.max(1, Math.min(50, parseInt($('#cfgCount').value, 10) || 1)),
    unique: $('#cfgUnique').checked,
    seed  : $('#cfgSeed').value.trim()
  };
}

/* ---- layout <-> UI ---- */
function readLayoutFromUI() {
  const ly = window.__layout || defaultLayout();
  ly.grid.col     = clamp(parseInt($('#lyCols').value,10)||5,1,10);
  ly.grid.fontPx  = clamp(parseInt($('#lyFont').value,10)||40,16,96);
  ly.grid.color   = $('#lyColor').value || '#ffffff';
  ly.box.opacity  = clamp(parseInt($('#lyOpacity').value,10)||75,0,100);
  ly.box.bg       = $('#lyBg').value || '#000000';
  ly.box.pad      = clamp(parseInt($('#lyPad').value,10)||18,0,48);
  return ly;
}
function writeLayoutToUI(ly) {
  $('#lyCols').value    = ly.grid.col;
  $('#lyFont').value    = ly.grid.fontPx;
  $('#lyColor').value   = ly.grid.color;
  $('#lyOpacity').value = ly.box.opacity;
  $('#lyBg').value      = ly.box.bg;
  $('#lyPad').value     = ly.box.pad;
}

/* ---- preview meta ---- */
function previewCfg(){
  $('#cfgMeta').textContent = metaText(readGenFromForm());
  if (!tempImageData) toast('ยังไม่ได้อัปโหลดรูป PNG', { title: 'เตือน' });
}

/* ---- open/save/close config ---- */
let currentUser     = null;
let currentGuideIdx = 0;
let tempImageData   = '';
window.__layout     = defaultLayout();

function fillFormFromGuide(g){
  $('#guideName').value       = g.name || '';
  $('#guideEnabled').checked  = !!g.enabled;

  tempImageData = g.image || '';
  const img = $('#cfgPreview'); img.src = tempImageData || '';

  window.__layout = g.layout ? { ...defaultLayout(), ...g.layout } : defaultLayout();
  writeLayoutToUI(window.__layout);
  img.onload = () => { applyOverlayFromLayout(img, $('#overlayBox'), window.__layout); initEasyFromLayout(); renderEasyStage(); };

  const gen = g.gen || {digits:2,count:10,unique:true,seed:''};
  $('#cfgMeta').textContent = metaText(gen);
  $('#cfgDigits').value   = String(gen.digits);
  $('#cfgCount').value    = gen.count;
  $('#cfgUnique').checked = !!gen.unique;
  $('#cfgSeed').value     = gen.seed || '';
}
function collectGuideFromForm(base){
  const g = { ...(base||{}) };
  g.name    = ($('#guideName').value || 'ใบแนวทาง').trim();
  g.enabled = $('#guideEnabled').checked;
  g.image   = tempImageData || g.image || '';
  g.layout  = {
    ...readLayoutFromUI(),
    slots       : (window.__layout.slots || []),
    marketLabel : (window.__layout.marketLabel || defaultLayout().marketLabel),
    dateLabel   : (window.__layout.dateLabel   || defaultLayout().dateLabel),
    layoutMode  : (EASY_ON && (window.__layout.slots || []).length ? 'slots'
                    : (window.__layout.layoutMode || 'grid'))
  };
  g.gen = readGenFromForm();
  if (g.layout.layoutMode === 'slots' && g.layout.slots?.length) g.gen.count = g.layout.slots.length;
  return g;
}

function openCfg(u){
  currentUser = u;

  const raw    = getCfgs()[u] || { popupEnabled:false, popupImage:'', gen:{digits:2,count:10,unique:true,seed:''} };
  const cfg    = ensureGuidesStruct(raw);
  const guides = cfg.guides;
  window.__cfgWorking = cfg;

  $('#cfgUser').textContent = (getUsers()[u]?.displayName || u);

  const sel = $('#guideSelect');
  sel.innerHTML = guides.map((g,i)=>`<option value="${i}">${g.name || ('ใบที่ '+(i+1))}${g.enabled ? '' : ' (ปิด)'}</option>`).join('');
  currentGuideIdx = 0; sel.value = '0';
  sel.onchange = () => {
    guides[currentGuideIdx] = collectGuideFromForm(guides[currentGuideIdx]);
    currentGuideIdx = parseInt(sel.value, 10) || 0;
    fillFormFromGuide(guides[currentGuideIdx]);
  };

  // actions
  $('#btnGuideAdd').onclick = () => {
    guides.push({ id:'g'+Math.random().toString(36).slice(2,8),
      name:'ใบใหม่', enabled:true, image:'', layout: defaultLayout(),
      gen:{digits:2,count:10,unique:true,seed:''}
    });
    sel.innerHTML = guides.map((g,i)=>`<option value="${i}">${g.name || ('ใบที่ '+(i+1))}${g.enabled?'':' (ปิด)'}</option>`).join('');
    sel.value = String(guides.length-1);
    sel.dispatchEvent(new Event('change'));
  };
  $('#btnGuideClone').onclick = () => {
    const c = collectGuideFromForm(guides[currentGuideIdx]);
    c.id   = 'g'+Math.random().toString(36).slice(2,8);
    c.name = (c.name || 'ใบ') + ' (คัดลอก)';
    guides.splice(currentGuideIdx+1, 0, c);
    sel.innerHTML = guides.map((g,i)=>`<option value="${i}">${g.name || ('ใบที่ '+(i+1))}${g.enabled?'':' (ปิด)'}</option>`).join('');
    sel.value = String(currentGuideIdx+1);
    sel.dispatchEvent(new Event('change'));
  };
  $('#btnGuideDel').onclick = () => {
    if (guides.length <= 1) return toast('ต้องมีอย่างน้อย 1 ใบ', { title:'ไม่สามารถลบ' });
    if (!confirm('ลบใบแนวทางนี้?')) return;
    guides.splice(currentGuideIdx, 1);
    currentGuideIdx = Math.max(0, currentGuideIdx - 1);
    sel.innerHTML = guides.map((g,i)=>`<option value="${i}">${g.name || ('ใบที่ '+(i+1))}${g.enabled?'':' (ปิด)'}</option>`).join('');
    sel.value = String(currentGuideIdx);
    sel.dispatchEvent(new Event('change'));
  };

  // first guide + master switch
  fillFormFromGuide(guides[currentGuideIdx]);
  $('#cfgEnabled').checked  = !!cfg.popupEnabled;
  $('#cfgMeta').textContent = metaText(guides[currentGuideIdx].gen || {digits:2,count:10,unique:true,seed:''});

  /* ---- bind market label form ---- */
  const ml = window.__layout.marketLabel || defaultLayout().marketLabel;
  $('#mlEnable').checked = !!ml.enable;
  $('#mlText').value     = ml.text ?? '{MARKET}';
  $('#mlFont').value     = ml.fontPx ?? 28;
  $('#mlX').value        = ml.xPct ?? 50;
  $('#mlY').value        = ml.yPct ?? 10;
  $('#mlRot').value      = ml.rotateDeg ?? 0;
  $('#mlColor').value    = ml.color || '#ffffff';
  $('#mlStroke').value   = ml.stroke || '#000000';
  $('#mlStrokeW').value  = ml.strokeW ?? 6;

  ['mlEnable','mlText','mlFont','mlX','mlY','mlRot','mlColor','mlStroke','mlStrokeW','mlAlign']
    .forEach(id=>{
      const el = document.getElementById(id);
      if (!el) return;
      el.oninput = ()=>{
        const m = (window.__layout.marketLabel ||= defaultLayout().marketLabel);
        m.enable    = $('#mlEnable').checked;
        m.text      = $('#mlText').value;
        m.fontPx    = +$('#mlFont').value || 28;
        m.xPct      = clamp(+$('#mlX').value || 50, 0, 100);
        m.yPct      = clamp(+$('#mlY').value || 10, 0, 100);
        m.rotateDeg = +$('#mlRot').value || 0;
        m.color     = $('#mlColor').value || '#ffffff';
        m.stroke    = $('#mlStroke').value || '#000000';
        m.strokeW   = Math.max(0, +$('#mlStrokeW').value || 0);
        m.align     = $('#mlAlign')?.value || 'center';
        renderEasyStage();
      };
    });

  /* ---- bind date label form ---- */
  const dl = window.__layout.dateLabel || defaultLayout().dateLabel;
  $('#dlEnable').checked = !!dl.enable;
  $('#dlFormat').value   = dl.format || '{DD}/{MM}/{YYYY}';
  $('#dlFont').value     = dl.fontPx || 28;
  $('#dlX').value        = dl.xPct   || 50;
  $('#dlY').value        = dl.yPct   || 94;
  $('#dlRot').value      = dl.rotateDeg || 0;
  $('#dlColor').value    = dl.color  || '#fff';
  $('#dlStroke').value   = dl.stroke || '#000';
  $('#dlStrokeW').value  = dl.strokeW || 6;
  $('#dlAlign').value    = dl.align || 'center';

  ['dlEnable','dlFormat','dlFont','dlX','dlY','dlRot','dlColor','dlStroke','dlStrokeW','dlAlign']
    .forEach(id=>{
      const el = document.getElementById(id);
      if (!el) return;
      el.oninput = ()=>{
        const d = (window.__layout.dateLabel ||= defaultLayout().dateLabel);
        d.enable    = $('#dlEnable').checked;
        d.format    = $('#dlFormat').value;
        d.fontPx    = +$('#dlFont').value || 28;
        d.xPct      = clamp(+$('#dlX').value || 50, 0, 100);
        d.yPct      = clamp(+$('#dlY').value || 94, 0, 100);
        d.rotateDeg = +$('#dlRot').value || 0;
        d.color     = $('#dlColor').value || '#fff';
        d.stroke    = $('#dlStroke').value || '#000';
        d.strokeW   = Math.max(0, +$('#dlStrokeW').value || 0);
        d.align     = $('#dlAlign')?.value || 'center';
        renderEasyStage();
      };
    });

  /* ---- fonts selector ---- */
  const numSel = document.getElementById('numFontFamily');
  const mlSel  = document.getElementById('mlFontFamily');
  const dlSel  = document.getElementById('dlFontFamily');

  if (numSel) numSel.value = window.__layout.grid?.fontFamily        || `'Oswald','Kanit',ui-sans-serif`;
  if (mlSel)  mlSel.value  = window.__layout.marketLabel?.fontFamily || `'Kanit',ui-sans-serif`;
  if (dlSel)  dlSel.value  = window.__layout.dateLabel?.fontFamily   || `'Prompt',ui-sans-serif`;

  if (numSel) numSel.oninput = (e)=>{ (window.__layout.grid ||= {}).fontFamily        = e.target.value; renderEasyStage(); };
  if (mlSel)  mlSel.oninput  = (e)=>{ (window.__layout.marketLabel ||= {}).fontFamily = e.target.value; renderEasyStage(); };
  if (dlSel)  dlSel.oninput  = (e)=>{ (window.__layout.dateLabel   ||= {}).fontFamily = e.target.value; renderEasyStage(); };

  /* ---- extra: labels list + upload ---- */
  renderMarketLabels();
  const input = $('#cfgImgFile'); input.value = '';
  input.onchange = async (e)=>{
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'image/png') return alert('กรุณาเลือกไฟล์ PNG');
    tempImageData = await fileToPngDataURL(file, 1200);
    $('#cfgPreview').src = tempImageData;
  };

  /* ---- accordion/compact state ---- */
  (function(){
    document.querySelectorAll('.section .section-head[data-toggle]').forEach(head=>{
      head.onclick = ()=>{
        const sec = head.closest('.section');
        sec.classList.toggle('open');
        persistAccordions();
      };
    });
    const exp = document.getElementById('btnExpandAll');
    const clp = document.getElementById('btnCollapseAll');
    exp && (exp.onclick = ()=>{ document.querySelectorAll('.section').forEach(s=>s.classList.add('open')); persistAccordions(); });
    clp && (clp.onclick = ()=>{ document.querySelectorAll('.section').forEach(s=>s.classList.remove('open')); persistAccordions(); });

    const chk   = document.getElementById('cfgCompact');
    const modal = document.querySelector('#cfgModal .modal-card');
    if (chk && modal){
      const saved = localStorage.getItem('admin_compact') === '1';
      chk.checked = saved;
      modal.classList.toggle('compact', saved);
      chk.onchange = ()=>{
        modal.classList.toggle('compact', chk.checked);
        localStorage.setItem('admin_compact', chk.checked ? '1' : '0');
      };
    }

    function persistAccordions(){
      const map = {};
      document.querySelectorAll('.section').forEach((s,i)=>{
        const key = s.getAttribute('data-sec') || `s${i}`;
        map[key] = s.classList.contains('open') ? 1 : 0;
      });
      localStorage.setItem('admin_sections_open', JSON.stringify(map));
    }
    (function restore(){
      try{
        const raw = localStorage.getItem('admin_sections_open');
        if(!raw) return;
        const map = JSON.parse(raw);
        document.querySelectorAll('.section').forEach((s,i)=>{
          const key = s.getAttribute('data-sec') || `s${i}`;
          if(map[key]===0) s.classList.remove('open');
          if(map[key]===1) s.classList.add('open');
        });
      }catch(_){}
    })();
  })();

  // show modal + enable editors
  $('#cfgModal').classList.add('show');
  enableOverlayEditor();
  enableEasyBindings();
}

function saveCfg() {
  if (!currentUser) return;
  const all  = getCfgs();
  const cfg  = window.__cfgWorking ? window.__cfgWorking
                                   : ensureGuidesStruct(all[currentUser] || {});
  cfg.guides[currentGuideIdx] = collectGuideFromForm(cfg.guides[currentGuideIdx]);
  cfg.popupEnabled = $('#cfgEnabled').checked;

  try {
    all[currentUser] = cfg;
    setCfgs(all);
    render();
    toast('บันทึกแนวทางเรียบร้อย', { title: 'สำเร็จ' });
    closeCfg();
  } catch (err) {
    toast('บันทึกไม่สำเร็จ: ขนาดข้อมูลอาจเกินโควต้า localStorage\nโปรดใช้รูปที่เล็กลง', { title: 'ผิดพลาด' });
  }
}
function closeCfg() {
  $('#cfgModal').classList.remove('show');
  currentUser = null;
  destroyEasyStage();
}

/* expose config fns */
window.openCfg    = openCfg;
window.closeCfg   = closeCfg;
window.previewCfg = previewCfg;
window.saveCfg    = saveCfg;

/* ========================================================================
 * 6) Overlay editor (square box) + Easy Slots mode
 * ===================================================================== */
function applyOverlayFromLayout(imgEl, boxEl, ly) {
  const r = imgEl.getBoundingClientRect();
  const W = r.width, H = r.height;
  const sizePct = Math.min(ly.box.wPct, ly.box.hPct);
  const px = (sizePct / 100) * Math.min(W, H);

  boxEl.style.left   = (ly.box.xPct/100) * W + 'px';
  boxEl.style.top    = (ly.box.yPct/100) * H + 'px';
  boxEl.style.width  = px + 'px';
  boxEl.style.height = ''; // aspect-ratio via CSS
  boxEl.style.display = imgEl.src ? 'block' : 'none';
}

function enableOverlayEditor() {
  const img = $('#cfgPreview');
  const box = $('#overlayBox');
  if (!img.src) { box.style.display='none'; return; }

  box.style.display='block';
  applyOverlayFromLayout(img, box, window.__layout);

  let dragging=false, resizing=false, startX=0, startY=0, startRect=null;

  box.onmousedown = (e) => {
    if (e.target.classList.contains('overlay-handle')) return;
    dragging=true; startX=e.clientX; startY=e.clientY; startRect=box.getBoundingClientRect();
    e.preventDefault();
  };
  box.querySelector('.overlay-handle').onmousedown = (e) => {
    resizing=true; startX=e.clientX; startY=e.clientY; startRect=box.getBoundingClientRect();
    e.stopPropagation(); e.preventDefault();
  };

  const onMove = (e) => {
    if(!(dragging||resizing)) return;
    const r = img.getBoundingClientRect();
    const dx = e.clientX - startX, dy = e.clientY - startY;

    if (dragging) {
      const L = clamp(startRect.left + dx - r.left, 0, r.width  - startRect.width );
      const T = clamp(startRect.top  + dy - r.top , 0, r.height - startRect.height);
      box.style.left = L+'px'; box.style.top = T+'px';
    }
    if (resizing) {
      const base    = Math.max(startRect.width + dx, startRect.height + dy);
      const maxSize = Math.min(r.width, r.height);
      const size    = clamp(base, 40, maxSize);
      box.style.width = size + 'px'; box.style.height = '';
    }
  };
  const onUp = () => {
    if(!(dragging||resizing)) return;
    dragging=false; resizing=false;

    const r=img.getBoundingClientRect(), b=box.getBoundingClientRect();
    window.__layout.box.xPct = clamp(((b.left - r.left)/r.width )*100, 0, 100);
    window.__layout.box.yPct = clamp(((b.top  - r.top )/r.height)*100, 0, 100);
    window.__layout.box.wPct = clamp(( b.width          /r.width )*100, 1, 100);
    window.__layout.box.hPct = clamp(( b.height         /r.height)*100, 1, 100);

    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  };

  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
}

/* ---- Easy Slots ---- */
let EASY_ON = false;
let easyStageEl = null;
let easySelectedId = null;

function initEasyFromLayout(){
  const s0 = (window.__layout.slots||[])[0];
  $('#easyFontVal') && ($('#easyFontVal').textContent = ((s0?.fontPx||40) + 'px'));
  $('#easyColor')   && ($('#easyColor').value = s0?.color || '#ffffff');
}
function enableEasyBindings(){
  const tgl = $('#easyToggle');
  const add = $('#easyAdd') || $('#easyAddBtn');
  const clr = $('#easyClear');
  const inc = $('#easyFontInc');
  const dec = $('#easyFontDec');
  const col = $('#easyColor');
  const addLabelBtn = $('#easyAddLabel');

  if (tgl){
    tgl.onclick = () => { EASY_ON = !EASY_ON; tgl.textContent = EASY_ON ? 'ปิด' : 'เปิด'; renderEasyStage(); };
  } else {
    EASY_ON = true; // no toggle → always on
  }
  add && (add.onclick = () => addSlotAtCenter());
  clr && (clr.onclick = () => {
    if (confirm('ลบจุดทั้งหมด?')) { (window.__layout.slots ||= []).length = 0; easySelectedId = null; renderEasyStage(); }
  });
  inc && (inc.onclick = () => changeFont(+2));
  dec && (dec.onclick = () => changeFont(-2));
  col && (col.oninput = () => { const s=getSelectedSlot(); if(!s) return; s.color = col.value; renderEasyStage(); });

  // เพิ่ม marker ชื่อหวยอย่างรวดเร็ว (อ็อปชัน)
  addLabelBtn && (addLabelBtn.onclick = ()=>{
    (window.__layout.marketLabels ||= []).push({
      enable:true, text:'ชื่อหวย', xPct:50, yPct:10, fontPx:28, color:'#ffffff', align:'center', rotateDeg:0
    });
    renderMarketLabels(); renderEasyStage();
  });

  // hotkeys
  window.addEventListener('keydown', (e)=>{
    if(!EASY_ON) return;
    if(e.key === 'Delete'){ const s=getSelectedSlot(); if(!s) return; removeSlot(s.id); }
    if(e.key === '+' || e.key === '='){ changeFont(+2); }
    if(e.key === '-' || e.key === '_'){ changeFont(-2); }
  });
}

function renderEasyStage(){
  destroyEasyStage();
  if(!EASY_ON) return;

  const img = $('#cfgPreview');
  if(!img || !img.src) return;

  const stage = img.closest('.layout-stage') || img.parentElement;
  if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';

  easyStageEl = document.createElement('div');
  Object.assign(easyStageEl.style, { position:'absolute', inset:'0', zIndex:'5', pointerEvents:'auto' });
  stage.appendChild(easyStageEl);

  // click empty area -> add slot
  easyStageEl.addEventListener('click',(e)=>{
    if(e.target !== easyStageEl) return;
    const rect = easyStageEl.getBoundingClientRect();
    const xPct = clamp(((e.clientX - rect.left)/rect.width )*100, 0, 100);
    const yPct = clamp(((e.clientY - rect.top )/rect.height)*100, 0, 100);
    addSlot({ xPct, yPct });
  });

  // slots
  (window.__layout.slots ||= []).forEach(s => renderOneSlot(s));

  // label markers
  const r = easyStageEl.getBoundingClientRect();
  const addMarker = (model, text, defSize) => {
    if (!model?.enable) return;
    const el = document.createElement('div');
    el.className = 'easy-label';
    el.textContent = text;
    el.style.left = ((model.xPct/100)*r.width)+'px';
    el.style.top  = ((model.yPct/100)*r.height)+'px';
    el.style.fontSize = (model.fontPx||defSize)+'px';
    el.style.transform = `translate(-50%,-50%) rotate(${model.rotateDeg||0}deg)`;
    el.style.color = model.color || '#fff';

    // drag
    el.onmousedown = (e) => {
      e.stopPropagation();
      const sx=e.clientX, sy=e.clientY;
      const start={x:model.xPct,y:model.yPct};
      const onMove = ev => {
        const dx=ev.clientX-sx, dy=ev.clientY-sy;
        model.xPct=clamp(start.x+dx/r.width*100,0,100);
        model.yPct=clamp(start.y+dy/r.height*100,0,100);
        el.style.left=(model.xPct/100*r.width)+'px';
        el.style.top =(model.yPct/100*r.height)+'px';
      };
      const onUp = () => { window.removeEventListener('mousemove',onMove); window.removeEventListener('mouseup',onUp); };
      window.addEventListener('mousemove',onMove); window.addEventListener('mouseup',onUp);
    };

    // wheel: size / Shift rotate
    el.onwheel = (e) => {
      e.preventDefault();
      if (e.shiftKey) model.rotateDeg = clamp((model.rotateDeg||0)+(e.deltaY>0?-3:3), -180, 180);
      else           model.fontPx    = clamp((model.fontPx||defSize)+(e.deltaY>0?-2:2), 10, 200);
      el.style.fontSize = (model.fontPx||defSize)+'px';
      el.style.transform = `translate(-50%,-50%) rotate(${model.rotateDeg||0}deg)`;
    };

    easyStageEl.appendChild(el);
  };
  addMarker(window.__layout.marketLabel, window.__layout.marketLabel?.text || '{MARKET}', 32);
  addMarker(window.__layout.dateLabel, '{DD}/{MM}/{YYYY}', 28);
}

function destroyEasyStage() {
  document.querySelectorAll('.easy-stage,.easy-slot,.easy-label').forEach(e => e.remove());
}

/* ---- render single slot ---- */
function renderOneSlot(s){
  if(!easyStageEl) return;

  const fallbackDigits = parseInt($('#cfgDigits')?.value || '2', 10);
  const d = clamp(parseInt(s.digits ?? fallbackDigits, 10) || fallbackDigits, 1, 7);
  const placeholder = '0'.repeat(d);

  const rect = easyStageEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'easy-slot' + (s.id===easySelectedId ? ' selected' : '');
  Object.assign(el.style, {
    position:'absolute',
    left: ((s.xPct/100)*rect.width)  + 'px',
    top : ((s.yPct/100)*rect.height) + 'px',
    fontSize: (s.fontPx||40) + 'px',
    color: s.color || '#fff',
    transform: `translate(-50%,-50%) rotate(${s.rotateDeg||0}deg)`,
    pointerEvents:'auto',
    userSelect:'none'
  });
  el.textContent = placeholder;

  // drag
  el.addEventListener('mousedown', (e) => {
    e.stopPropagation(); easySelectedId = s.id;
    const startX=e.clientX, startY=e.clientY;
    const start={ xPct:s.xPct, yPct:s.yPct };
    const r = easyStageEl.getBoundingClientRect();
    const onMove = (ev) => {
      const dx=ev.clientX-startX, dy=ev.clientY-startY;
      s.xPct = clamp(start.xPct + (dx/r.width)*100, 0, 100);
      s.yPct = clamp(start.yPct + (dy/r.height)*100, 0, 100);
      el.style.left = ((s.xPct/100)*r.width) + 'px';
      el.style.top  = ((s.yPct/100)*r.height) + 'px';
    };
    const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
  });

  // wheel: resize / Shift=rotate
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.shiftKey) s.rotateDeg = clamp((s.rotateDeg||0) + (e.deltaY>0?-3:3), -180, 180);
    else            s.fontPx    = clamp((s.fontPx||40) + (e.deltaY>0?-2:2), 10, 200);
    const fvEl = $('#easyFontVal'); if (fvEl) fvEl.textContent = `${s.fontPx}px`;
    el.style.fontSize = (s.fontPx||40) + 'px';
    el.style.transform = `translate(-50%,-50%) rotate(${s.rotateDeg||0}deg)`;
  }, {passive:false});

  // dblclick → delete
  el.addEventListener('dblclick', (e) => { e.stopPropagation(); removeSlot(s.id); });

  easyStageEl.appendChild(el);
}

/* ---- slot helpers ---- */
function addSlotAtCenter(){ addSlot({ xPct:50, yPct:50 }); }
function addSlot(partial){
  const id = 's' + Math.random().toString(36).slice(2,8);
  const color  = $('#easyColor')?.value || '#ffffff';
  const fontPx = parseInt(($('#easyFontVal')?.textContent||'40'),10) || 40;
  const fallbackDigits = parseInt($('#cfgDigits')?.value || '2', 10);
  const uiDigits = parseInt($('#easyDigits')?.value || fallbackDigits, 10);
  const digits = clamp(uiDigits || fallbackDigits, 1, 7);
  const fam = (window.__layout.grid && window.__layout.grid.fontFamily) || `'Oswald','Kanit',ui-sans-serif`;

  const s = { id, xPct:50, yPct:50, fontPx, color, rotateDeg:0, align:'center', digits, fontFamily:fam, ...partial };
  (window.__layout.slots ||= []).push(s);
  easySelectedId = id;
  EASY_ON = true;
  window.__layout.layoutMode = 'slots';
  renderEasyStage();
}
function removeSlot(id){
  window.__layout.slots = (window.__layout.slots||[]).filter(x => x.id !== id);
  if (easySelectedId === id) easySelectedId = null;
  renderEasyStage();
}
function getSelectedSlot(){
  return (window.__layout.slots||[]).find(x => x.id === easySelectedId) || null;
}
function changeFont(step){
  const s = getSelectedSlot(); if(!s) return;
  s.fontPx = clamp((s.fontPx||40) + step, 10, 200);
  $('#easyFontVal') && ($('#easyFontVal').textContent = `${s.fontPx}px`);
  renderEasyStage();
}

/* ---- keep overlay synced on resize ---- */
window.addEventListener('resize', ()=>{
  if($('#cfgModal')?.classList.contains('show')) renderEasyStage();
});

/* ========================================================================
 * 7) Market labels list (in-form)
 * ===================================================================== */
function renderMarketLabels(){
  const list = $('#marketLabelsList'); if (!list) return;
  const arr = (window.__layout.marketLabels ||= []);

  list.innerHTML = arr.map((lbl, i)=>`
    <div class="ml-row">
      <input class="ml-text" type="text" placeholder="ข้อความ" value="${lbl.text ?? ''}" data-i="${i}" data-k="text">
      <input class="ml-num"  type="number" min="0" max="100" value="${lbl.xPct ?? 50}"  data-i="${i}" data-k="xPct"   title="X%">
      <input class="ml-num"  type="number" min="0" max="100" value="${lbl.yPct ?? 10}"  data-i="${i}" data-k="yPct"   title="Y%">
      <input class="ml-num"  type="number" min="8" max="200"  value="${lbl.fontPx ?? 28}"data-i="${i}" data-k="fontPx" title="ขนาด">
      <select class="ml-align" data-i="${i}" data-k="align">
        <option value="left"   ${lbl.align==='left'?'selected':''}>ซ้าย</option>
        <option value="center" ${lbl.align==='center'?'selected':''}>กลาง</option>
        <option value="right"  ${lbl.align==='right'?'selected':''}>ขวา</option>
      </select>
      <input class="ml-color" type="color" value="${lbl.color || '#ffffff'}" data-i="${i}" data-k="color">
      <button class="ml-del" data-i="${i}">ลบ</button>
    </div>
  `).join('');

  list.querySelectorAll('input,select').forEach(el=>{
    el.oninput = (e)=>{
      const i = +e.target.dataset.i;
      const k = e.target.dataset.k;
      const numeric = (k==='xPct'||k==='yPct'||k==='fontPx'||k==='rotateDeg');
      const v = numeric ? parseInt(e.target.value,10) : e.target.value;
      window.__layout.marketLabels[i][k] = (numeric && isNaN(v)) ? 0 : v;
      renderEasyStage();
    };
  });
  list.querySelectorAll('.ml-del').forEach(btn=>{
    btn.onclick = ()=>{
      const i = +btn.dataset.i;
      (window.__layout.marketLabels ||= []).splice(i,1);
      renderMarketLabels(); renderEasyStage();
    };
  });
}
function addMarketLabel(){
  (window.__layout.marketLabels ||= []).push({
    enable:true, text:'ชื่อหวย', xPct:50, yPct:10, fontPx:28, color:'#ffffff', align:'center', rotateDeg:0
  });
  renderMarketLabels(); renderEasyStage();
}
window.addMarketLabel = addMarketLabel;

/* ========================================================================
 * 8) Nice Alert (pretty modal alert)
 * ===================================================================== */
function showNiceAlert(message, { title='แจ้งเตือน', okText='ตกลง', autoCloseMs=0 } = {}){
  const modal = document.getElementById('niceModal');
  const ttl   = document.getElementById('niceTitle');
  const msg   = document.getElementById('niceMsg');
  const okBtn = document.getElementById('niceOk');

  ttl.textContent = title;
  msg.textContent = message;
  okBtn.textContent = okText;

  modal.classList.add('show');

  let timer = null;
  const close = () => {
    modal.classList.remove('show');
    okBtn.removeEventListener('click', onOk);
    document.removeEventListener('keydown', onKey);
    modal.removeEventListener('click', onBackdrop);
    if (timer) clearTimeout(timer);
    resolveFn?.();
  };
  const onOk       = () => close();
  const onKey      = (e)=>{ if(e.key==='Escape' || e.key==='Enter') close(); };
  const onBackdrop = (e)=>{ if(e.target.id==='niceModal') close(); };

  okBtn.addEventListener('click', onOk);
  document.addEventListener('keydown', onKey);
  modal.addEventListener('click', onBackdrop);

  if (autoCloseMs > 0) timer = setTimeout(close, autoCloseMs);

  let resolveFn;
  return new Promise(res => { resolveFn = res; });
}
window.showNiceAlert = showNiceAlert;

/* ========================================================================
 * 9) Session
 * ===================================================================== */
function logout(){ localStorage.removeItem('admin_logged_in'); location.href = 'index.html'; }
window.logout = logout;

/* --------------------------- Boot --------------------------- */
render();


  