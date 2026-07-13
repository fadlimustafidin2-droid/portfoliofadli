
/* ===================== STATE ===================== */
const STORAGE_KEY = 'portfolio-site-data-v2';
const EDIT_PIN = '070826'; // ganti PIN kapan aja lo mau, tinggal ubah baris ini

const defaultState = {
  profile:{
    name:'Fadli',
    role:'Video Editor & Content Creator',
    headline:'Bikin cerita yang enak ditonton,\nhasil kerja yang enak dilihat.',
    tagline:'Ngedit video produk dan konten pendek dengan bantuan AI — dari script, voiceover, sampai visual — plus foto drone. Fokus di eksekusi cepat dan hasil yang siap tayang.',
    about:'Belajar editing dan produksi konten secara otodidak, dimulai dari konten affiliate dan berkembang ke pemanfaatan tools AI buat mempercepat produksi tanpa ngorbanin kualitas. Suka eksplor drone photography dan selalu penasaran sama workflow baru.',
    photo:'',
    cvUrl:'',
    wa:'', email:'', social:''
  },
  tools:['CapCut','ElevenLabs','Kling AI','Runway ML','Adobe Premiere','Lightroom','DJI Drone'],
  projects:[]
};

let state = JSON.parse(JSON.stringify(defaultState));
let editing = false;
let editingProjectId = null;
let activeFilter = 'Semua';
const CATEGORIES = ['Semua','Video Editing','Photo Editing','AI Prompting','Drone'];

const supportsHoverPreview = window.matchMedia('(hover:hover) and (pointer:fine)').matches
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ===================== STORAGE ===================== */
async function loadState(){
  try{
    const res = await window.storage.get(STORAGE_KEY, false);
    if(res && res.value){
      const loaded = JSON.parse(res.value);
      state = {
        profile: Object.assign({}, defaultState.profile, loaded.profile||{}),
        tools: Array.isArray(loaded.tools) ? loaded.tools : defaultState.tools.slice(),
        projects: Array.isArray(loaded.projects) ? loaded.projects : []
      };
    }
  }catch(e){
    console.log('Belum ada data tersimpan, pakai default.');
  }
}
async function persist(){
  try{
    const res = await window.storage.set(STORAGE_KEY, JSON.stringify(state), false);
    if(!res) showToast('Gagal menyimpan, coba lagi');
  }catch(e){
    console.error(e);
    showToast('Gagal menyimpan, coba lagi');
  }
}
async function resetData(){
  if(!confirm('Hapus semua data (profil, tools, karya) dan kembali ke default? Ini gak bisa dibatalin.')) return;
  state = JSON.parse(JSON.stringify(defaultState));
  await persist();
  renderAll();
  showToast('Data direset ke default');
}

/* ===================== INIT ===================== */
async function init(){
  document.getElementById('yearNow').textContent = new Date().getFullYear();
  renderProfile();
  renderTools();
  renderFilters();
  renderSkeleton();
  await loadState();
  renderAll();
  initStaticReveals();
  setupNavScroll();
  setupScrollProgress();
  setupActiveNav();
  setupBackToTop();
}

/* ===================== RENDER: PROFILE ===================== */
function renderProfile(){
  const p = state.profile;
  document.getElementById('heroNameSpan').textContent = p.name;
  document.getElementById('heroRoleSpan').textContent = p.role;
  document.getElementById('heroNameInput').value = p.name;
  document.getElementById('heroRoleInput').value = p.role;

  document.getElementById('heroHeadline').innerHTML = nl2br(p.headline);
  document.getElementById('heroHeadlineInput').value = p.headline;
  document.getElementById('heroTagline').textContent = p.tagline;
  document.getElementById('heroTaglineInput').value = p.tagline;

  document.getElementById('aboutText').textContent = p.about;
  document.getElementById('aboutTextInput').value = p.about;
  document.getElementById('photoInput').value = p.photo;

  document.getElementById('waInput').value = p.wa;
  document.getElementById('emailInput').value = p.email;
  document.getElementById('socialInput').value = p.social;
  document.getElementById('cvInput').value = p.cvUrl;

  renderAvatar();
  renderKontakActions();
}

function renderAvatar(){
  const box = document.getElementById('avatarBox');
  const p = state.profile;
  if(p.photo){
    box.innerHTML = `<img src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async">`;
  } else {
    box.innerHTML = `<span class="initials">${escapeHtml(initials(p.name))}</span>`;
  }
}

function renderKontakActions(){
  const p = state.profile;
  const wrap = document.getElementById('kontakActions');
  let html = '';
  if(p.wa){
    const digits = p.wa.replace(/[^0-9]/g,'').replace(/^0/,'62');
    html += `<div class="kontak-item"><a class="btn btn-primary" href="https://wa.me/${digits}" target="_blank" rel="noopener">WhatsApp</a><button class="copy-btn" onclick="copyToClipboard('${escapeJs(p.wa)}','Nomor WA')" aria-label="Salin nomor WhatsApp" title="Salin nomor">⧉</button></div>`;
  }
  if(p.email){
    html += `<div class="kontak-item"><a class="btn btn-ghost" href="mailto:${escapeHtml(p.email)}">Email</a><button class="copy-btn" onclick="copyToClipboard('${escapeJs(p.email)}','Email')" aria-label="Salin email" title="Salin email">⧉</button></div>`;
  }
  if(p.social){
    html += `<div class="kontak-item"><span class="btn btn-ghost" style="cursor:default">${escapeHtml(p.social)}</span><button class="copy-btn" onclick="copyToClipboard('${escapeJs(p.social)}','Username')" aria-label="Salin username" title="Salin username">⧉</button></div>`;
  }
  if(p.cvUrl){
    html += `<a class="btn btn-ghost" href="${escapeHtml(p.cvUrl)}" target="_blank" rel="noopener">Download CV</a>`;
  }
  if(!html){
    html = `<span style="color:var(--paper-soft); font-size:13.5px;">${editing ? 'Isi WA / email di bawah biar tombol kontak muncul.' : 'Kontak belum diisi.'}</span>`;
  }
  wrap.innerHTML = html;
}

/* ===================== RENDER: TOOLS ===================== */
function renderTools(){
  const grid = document.getElementById('toolsGrid');
  grid.innerHTML = state.tools.map((t,i)=>`
    <span class="tool-chip">${escapeHtml(t)}${editing ? `<button class="chip-remove" onclick="removeTool(${i})">×</button>` : ''}</span>
  `).join('');
}
function addTool(){
  const inp = document.getElementById('newToolInput');
  const v = inp.value.trim();
  if(!v) return;
  state.tools.push(v);
  inp.value = '';
  persist();
  renderTools();
}
function removeTool(i){
  state.tools.splice(i,1);
  persist();
  renderTools();
}

/* ===================== RENDER: FILTERS ===================== */
function categoryCount(cat){
  return cat==='Semua' ? state.projects.length : state.projects.filter(p=>p.category===cat).length;
}
function renderFilters(){
  const wrap = document.getElementById('filters');
  wrap.innerHTML = '<div class="filter-indicator" id="filterIndicator"></div>' +
    CATEGORIES.map(c=>{
      const n = categoryCount(c);
      const label = n>0 ? `${escapeHtml(c)} <span class="mono" style="opacity:.55">(${n})</span>` : escapeHtml(c);
      return `<button class="filter-pill${c===activeFilter?' active':''}" data-cat="${escapeHtml(c)}" onclick="setFilter('${escapeHtml(c)}')">${label}</button>`;
    }).join('');
  requestAnimationFrame(positionFilterIndicator);
}
function positionFilterIndicator(){
  const active = document.querySelector('.filter-pill.active');
  const ind = document.getElementById('filterIndicator');
  const wrap = document.getElementById('filters');
  if(!active || !ind) return;
  const wrapRect = wrap.getBoundingClientRect();
  const r = active.getBoundingClientRect();
  ind.style.left = (r.left - wrapRect.left) + 'px';
  ind.style.width = r.width + 'px';
}
function setFilter(cat){
  activeFilter = cat;
  renderFilters();
  renderProjects();
}
window.addEventListener('resize', positionFilterIndicator);

/* ===================== RENDER: PROJECTS ===================== */
const revealObserver = new IntersectionObserver((entries)=>{
  entries.forEach(en=>{
    if(en.isIntersecting){ en.target.classList.add('in-view'); revealObserver.unobserve(en.target); }
  });
},{threshold:.15, rootMargin:'0px 0px -40px 0px'});

function renderSkeleton(){
  const grid = document.getElementById('binGrid');
  grid.innerHTML = [0,1,2].map(()=>'<div class="clip skeleton skeleton-card"></div>').join('');
}

function renderProjects(){
  const grid = document.getElementById('binGrid');
  const list = activeFilter==='Semua' ? state.projects : state.projects.filter(p=>p.category===activeFilter);
  document.getElementById('karyaCount').textContent = state.projects.length + (state.projects.length===1 ? ' project' : ' project');

  grid.style.opacity = '0';
  setTimeout(()=>{
    grid.innerHTML = '';
    if(list.length === 0){
      grid.innerHTML = `<div class="empty-state">
        <div class="mono" style="font-size:12px; letter-spacing:.05em; margin-bottom:8px; opacity:.7;">BIN KOSONG</div>
        <div>${state.projects.length===0 ? 'Belum ada karya yang ditambahkan.' : 'Belum ada karya di kategori ini.'}</div>
        ${editing ? '<button class="btn btn-primary btn-sm" onclick="openProjectForm()">+ Tambah Karya</button>' : ''}
      </div>`;
      grid.style.opacity='1';
      return;
    }
    list.forEach((p,i)=>{
      const el = buildClipCard(p);
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min(i,6)*45+'ms';
      grid.appendChild(el);
      revealObserver.observe(el);
      attachHoverPreview(el, p);
    });
    grid.style.opacity='1';
  }, 120);
}

function buildClipCard(p){
  const thumb = resolveThumb(p);
  const platform = platformLabel(p.video);
  const el = document.createElement('div');
  el.className = 'clip';
  el.innerHTML = `
    <div class="clip-thumb" data-id="${p.id}">
      ${thumb ? `<img src="${escapeHtml(thumb)}" alt="" loading="lazy" decoding="async">` : `<div class="clip-fallback"><span class="cat">${escapeHtml(p.category)}</span>${p.mediaType==='video' && p.video ? `<span class="plat">${escapeHtml(platform)}</span>` : ''}</div>`}
      <div class="clip-cat-tag">${escapeHtml(p.category)}</div>
      ${p.mediaType==='video' ? '<div class="clip-play">▶</div>' : ''}
      ${editing ? `<div class="clip-admin-bar">
        <div class="icon-btn" onclick="event.stopPropagation(); openProjectForm('${p.id}')">✎</div>
        <div class="icon-btn" onclick="event.stopPropagation(); deleteProject('${p.id}')">🗑</div>
      </div>` : ''}
    </div>
    <div class="clip-body">
      <h3>${escapeHtml(p.title)}</h3>
      <div class="meta">${escapeHtml((p.tools||[]).slice(0,3).join(' · ')) || '&nbsp;'}</div>
    </div>`;
  el.querySelector('.clip-thumb').addEventListener('click', ()=>openDetail(p.id));
  return el;
}

function resolveThumb(p){
  if(p.thumb) return p.thumb;
  if(p.mediaType==='image' && p.image) return p.image;
  if(p.mediaType==='beforeafter' && p.after) return p.after;
  if(p.mediaType==='video' && p.video) return youtubeThumb(p.video);
  return '';
}

/* ===================== HOVER PREVIEW (signature interaction) ===================== */
function attachHoverPreview(cardEl, project){
  if(!supportsHoverPreview) return;
  if(project.mediaType !== 'video' || !project.video) return;
  const vid = youtubeId(project.video);
  if(!vid) return;
  const thumbEl = cardEl.querySelector('.clip-thumb');
  let timer=null, frame=null;
  thumbEl.addEventListener('mouseenter', ()=>{
    timer = setTimeout(()=>{
      frame = document.createElement('iframe');
      frame.className='clip-preview-frame';
      frame.src = `https://www.youtube.com/embed/${vid}?autoplay=1&mute=1&controls=0&loop=1&playlist=${vid}&modestbranding=1&rel=0&playsinline=1`;
      frame.setAttribute('allow','autoplay; encrypted-media');
      frame.setAttribute('frameborder','0');
      thumbEl.appendChild(frame);
      requestAnimationFrame(()=>frame.classList.add('active'));
    },180);
  });
  thumbEl.addEventListener('mouseleave', ()=>{
    clearTimeout(timer);
    if(frame){ frame.remove(); frame=null; }
  });
}

/* ===================== MODE TOGGLE ===================== */
function handleModeToggle(){
  if(editing){
    saveInlineFields();
    editing = false;
    document.body.classList.remove('edit-mode');
    document.getElementById('modeLabel').textContent = 'Display';
    document.getElementById('addProjectBtn').style.display = 'none';
    renderAll();
    showToast('Kembali ke mode display');
  } else {
    document.getElementById('pinInput').value = '';
    document.getElementById('pinError').style.display = 'none';
    openModal('pinModal');
    setTimeout(()=>document.getElementById('pinInput').focus(),100);
  }
}
function submitPin(){
  const val = document.getElementById('pinInput').value;
  if(val === EDIT_PIN){
    editing = true;
    document.body.classList.add('edit-mode');
    document.getElementById('modeLabel').textContent = 'Edit';
    document.getElementById('addProjectBtn').style.display = 'inline-flex';
    closeModal('pinModal');
    renderAll();
    showToast('Mode edit aktif — klik teks buat ubah, klik ikon di karya buat edit/hapus');
  } else {
    document.getElementById('pinError').style.display = 'block';
  }
}
document.getElementById('pinInput').addEventListener('keydown', e=>{ if(e.key==='Enter') submitPin(); });

function saveInlineFields(){
  state.profile.name = document.getElementById('heroNameInput').value.trim() || defaultState.profile.name;
  state.profile.role = document.getElementById('heroRoleInput').value.trim() || defaultState.profile.role;
  state.profile.headline = document.getElementById('heroHeadlineInput').value.trim() || defaultState.profile.headline;
  state.profile.tagline = document.getElementById('heroTaglineInput').value.trim() || defaultState.profile.tagline;
  state.profile.about = document.getElementById('aboutTextInput').value.trim() || defaultState.profile.about;
  state.profile.photo = document.getElementById('photoInput').value.trim();
  state.profile.wa = document.getElementById('waInput').value.trim();
  state.profile.email = document.getElementById('emailInput').value.trim();
  state.profile.social = document.getElementById('socialInput').value.trim();
  state.profile.cvUrl = document.getElementById('cvInput').value.trim();
  persist();
}

/* ===================== PROJECT FORM ===================== */
function toggleMediaFields(){
  const t = document.getElementById('f_mediatype').value;
  document.getElementById('field_video').style.display = t==='video' ? 'block':'none';
  document.getElementById('field_image').style.display = t==='image' ? 'block':'none';
  document.getElementById('field_ba').style.display = t==='beforeafter' ? 'grid':'none';
}
function openProjectForm(id){
  editingProjectId = id || null;
  document.getElementById('formTitle').textContent = id ? 'EDIT KARYA' : 'TAMBAH KARYA';
  if(id){
    const p = state.projects.find(x=>x.id===id);
    document.getElementById('f_title').value = p.title;
    document.getElementById('f_category').value = p.category;
    document.getElementById('f_mediatype').value = p.mediaType;
    document.getElementById('f_video').value = p.video || '';
    document.getElementById('f_image').value = p.image || '';
    document.getElementById('f_before').value = p.before || '';
    document.getElementById('f_after').value = p.after || '';
    document.getElementById('f_thumb').value = p.thumb || '';
    document.getElementById('f_desc').value = p.desc || '';
    document.getElementById('f_tools').value = (p.tools||[]).join(', ');
  } else {
    ['f_title','f_video','f_image','f_before','f_after','f_thumb','f_desc','f_tools'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('f_category').value = 'Video Editing';
    document.getElementById('f_mediatype').value = 'video';
  }
  toggleMediaFields();
  openModal('projectModal');
}
function saveProject(){
  const title = document.getElementById('f_title').value.trim();
  if(!title){ showToast('Judul wajib diisi'); return; }
  const proj = {
    id: editingProjectId || 'p_'+Date.now(),
    title,
    category: document.getElementById('f_category').value,
    mediaType: document.getElementById('f_mediatype').value,
    video: document.getElementById('f_video').value.trim(),
    image: document.getElementById('f_image').value.trim(),
    before: document.getElementById('f_before').value.trim(),
    after: document.getElementById('f_after').value.trim(),
    thumb: document.getElementById('f_thumb').value.trim(),
    desc: document.getElementById('f_desc').value.trim(),
    tools: document.getElementById('f_tools').value.split(',').map(s=>s.trim()).filter(Boolean)
  };
  if(editingProjectId){
    const idx = state.projects.findIndex(x=>x.id===editingProjectId);
    state.projects[idx] = proj;
  } else {
    state.projects.unshift(proj);
  }
  persist();
  renderFilters();
  renderProjects();
  closeModal('projectModal');
  showToast('Karya tersimpan');
}
function deleteProject(id){
  if(!confirm('Hapus karya ini?')) return;
  state.projects = state.projects.filter(p=>p.id!==id);
  persist();
  renderFilters();
  renderProjects();
  showToast('Karya dihapus');
}

/* ===================== DETAIL VIEW ===================== */
let detailList = [];
let detailIndex = -1;

function getVisibleProjects(){
  return activeFilter==='Semua' ? state.projects : state.projects.filter(p=>p.category===activeFilter);
}

function openDetail(id){
  detailList = getVisibleProjects();
  detailIndex = detailList.findIndex(x=>x.id===id);
  if(detailIndex === -1) return;
  renderDetail();
  openModal('detailModal');
}

function navigateDetail(delta){
  const newIndex = detailIndex + delta;
  if(newIndex < 0 || newIndex >= detailList.length) return;
  detailIndex = newIndex;
  renderDetail();
}

function updateDetailNav(){
  document.getElementById('d_pos').textContent = (detailIndex+1) + ' / ' + detailList.length;
  document.getElementById('d_prev').disabled = detailIndex <= 0;
  document.getElementById('d_next').disabled = detailIndex >= detailList.length - 1;
}

function renderDetail(){
  const p = detailList[detailIndex];
  if(!p) return;
  document.getElementById('d_category').textContent = p.category.toUpperCase();
  document.getElementById('d_title').textContent = p.title;
  document.getElementById('d_desc').textContent = p.desc || '';
  document.getElementById('d_tags').innerHTML = (p.tools||[]).map(t=>`<span class="tool-chip">${escapeHtml(t)}</span>`).join('');
  updateDetailNav();

  const wrap = document.getElementById('d_mediaWrap');
  if(p.mediaType === 'video' && p.video){
    const vid = youtubeId(p.video);
    if(vid){
      wrap.innerHTML = `<div class="detail-media"><iframe src="https://www.youtube.com/embed/${vid}" allowfullscreen allow="autoplay; encrypted-media"></iframe></div>`;
    } else {
      const plat = platformLabel(p.video);
      const thumb = p.thumb || '';
      wrap.innerHTML = `<div class="detail-media"><div class="detail-external" ${thumb ? `style="background-image:url('${escapeHtml(thumb)}'); background-size:cover; background-position:center;"` : ''}>
        <a class="btn btn-primary" href="${escapeHtml(p.video)}" target="_blank" rel="noopener">Tonton di ${escapeHtml(plat)}</a>
      </div></div>`;
    }
  } else if(p.mediaType === 'beforeafter' && p.before && p.after){
    wrap.innerHTML = `
      <div class="ba-wrap" id="baWrap">
        <img src="${escapeHtml(p.before)}" loading="lazy" decoding="async">
        <img src="${escapeHtml(p.after)}" class="ba-after" id="baAfter" loading="lazy" decoding="async">
        <div class="ba-handle" id="baHandle"></div>
        <span class="ba-label before">BEFORE</span>
        <span class="ba-label after">AFTER</span>
        <input type="range" class="ba-slider" id="baSlider" min="0" max="100" value="50">
      </div>`;
    setTimeout(setupBeforeAfter,50);
  } else if(p.image){
    wrap.innerHTML = `<div class="detail-media"><img src="${escapeHtml(p.image)}" loading="lazy" decoding="async"></div>`;
  } else {
    wrap.innerHTML = '';
  }
}
function setupBeforeAfter(){
  const slider = document.getElementById('baSlider');
  const after = document.getElementById('baAfter');
  const handle = document.getElementById('baHandle');
  if(!slider) return;
  slider.addEventListener('input', ()=>{
    after.style.clipPath = `inset(0 0 0 ${slider.value}%)`;
    handle.style.left = slider.value+'%';
  });
}

/* ===================== UTIL ===================== */
function youtubeId(url){
  if(!url) return null;
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? m[1] : null;
}
function youtubeThumb(url){
  const id = youtubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '';
}
function platformLabel(url){
  if(!url) return 'link asli';
  try{
    const h = new URL(url).hostname.replace('www.','');
    if(h.includes('youtube')||h.includes('youtu.be')) return 'YouTube';
    if(h.includes('tiktok')) return 'TikTok';
    if(h.includes('shopee')) return 'Shopee Video';
    if(h.includes('drive.google')) return 'Google Drive';
    if(h.includes('instagram')) return 'Instagram';
    return h;
  }catch(e){ return 'link asli'; }
}
function initials(name){
  if(!name) return 'F';
  return name.trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
}
function nl2br(str){ return escapeHtml(str||'').replace(/\n/g,'<br>'); }
function escapeHtml(str){
  if(!str) return '';
  return String(str).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function escapeJs(str){
  return String(str||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'");
}
async function copyToClipboard(text, label){
  if(!text) return;
  try{
    if(navigator.clipboard && window.isSecureContext){
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position='fixed'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showToast((label||'Teks') + ' disalin');
  }catch(e){
    showToast('Gagal menyalin');
  }
}
function openModal(id){ document.getElementById(id).classList.add('show'); }
function closeModal(id){ document.getElementById(id).classList.remove('show'); }
function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(()=>t.classList.remove('show'),2400);
}
document.querySelectorAll('.modal-overlay').forEach(m=>{
  m.addEventListener('click', e=>{ if(e.target===m) m.classList.remove('show'); });
});
document.addEventListener('keydown', e=>{
  if(e.key==='Escape'){ document.querySelectorAll('.modal-overlay.show').forEach(m=>m.classList.remove('show')); }
  if(document.getElementById('detailModal').classList.contains('show')){
    if(e.key==='ArrowRight') navigateDetail(1);
    if(e.key==='ArrowLeft') navigateDetail(-1);
  }
});

/* ===================== NAV SCROLL STATE ===================== */
function setupNavScroll(){
  const nav = document.getElementById('siteNav');
  function onScroll(){ nav.classList.toggle('scrolled', window.scrollY > 10); }
  window.addEventListener('scroll', onScroll);
  onScroll();
}

function scrollToTop(){
  window.scrollTo({top:0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}
function setupBackToTop(){
  const btn = document.getElementById('backToTop');
  if(!btn) return;
  function onScroll(){ btn.classList.toggle('show', window.scrollY > window.innerHeight*0.6); }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();
}

function initStaticReveals(){
  document.querySelectorAll('.reveal').forEach(el=>revealObserver.observe(el));
}

/* ===================== SCROLL PROGRESS ===================== */
function setupScrollProgress(){
  const bar = document.getElementById('scrollProgress');
  if(!bar) return;
  function update(){
    const h = document.documentElement;
    const scrollable = h.scrollHeight - h.clientHeight;
    const pct = scrollable > 0 ? (h.scrollTop / scrollable) * 100 : 0;
    bar.style.width = pct + '%';
  }
  window.addEventListener('scroll', update, {passive:true});
  window.addEventListener('resize', update);
  update();
}

/* ===================== ACTIVE NAV LINK ===================== */
function setupActiveNav(){
  const links = Array.from(document.querySelectorAll('.nav-links a'));
  if(!links.length) return;
  const map = {};
  links.forEach(a=>{ map[a.getAttribute('href').slice(1)] = a; });
  const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
  const obs = new IntersectionObserver((entries)=>{
    entries.forEach(en=>{
      if(!en.isIntersecting) return;
      const link = map[en.target.id];
      if(!link) return;
      links.forEach(l=>l.classList.remove('active'));
      link.classList.add('active');
    });
  }, {rootMargin:`-${navH+20}px 0px -55% 0px`, threshold:0});
  Object.keys(map).forEach(id=>{
    const sec = document.getElementById(id);
    if(sec) obs.observe(sec);
  });
}

/* ===================== RENDER ALL ===================== */
function renderAll(){
  renderProfile();
  renderTools();
  renderFilters();
  renderProjects();
}

init();
