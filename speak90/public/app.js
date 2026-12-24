const $ = selector => document.querySelector(selector);
const pad = n => String(n).padStart(2, '0');
const escapeText = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const main = $('#main'), popup = $('#popup');
const fileMode = location.protocol === 'file:';
const days = lessons.map((_, i) => i + 1);
const phases = ['Nền tảng giao tiếp','Tự tin phỏng vấn','Làm việc bằng tiếng Anh'];
const groups = [
  [1,'Nói rõ, nghe rõ'],[8,'Giao tiếp hằng ngày'],[15,'Nghe để hành động'],[22,'Giới thiệu bản thân'],
  [31,'Kể về kinh nghiệm'],[38,'Câu hỏi phỏng vấn'],[45,'Kể chuyện với STAR'],[52,'Phỏng vấn thử và tìm việc'],
  [61,'Trao đổi qua email'],[68,'Thảo luận trong cuộc họp'],[75,'Xử lý tình huống khó'],[82,'Dự án Welcome Day']
];
const baseWorkTasks = [
  'Ghi âm 1–2 phút về việc bạn làm mỗi ngày. Nghe lại, ghi một từ khó và thử lại câu chứa từ đó.',
  'Chọn 1–2 vị trí. Trong tuần, đọc 10 tin tuyển dụng bằng tiếng Anh và thu thập 100 cụm chuyên ngành. Mỗi ngày chọn ba cụm để kể về trải nghiệm thật của bạn.',
  'Nghe một video chuyên ngành 5–10 phút. Chép một đoạn ngắn rồi nói đuổi theo giọng đọc. Chốt ý chính, ba từ khóa và một việc cần làm.',
  'Dùng các cụm bạn đã thu thập để tóm tắt một tin tuyển dụng. Thu bài giới thiệu 1–2 phút, nêu rõ bạn phù hợp với yêu cầu nào.',
  'Hoàn thiện từng phần của CV, LinkedIn và hồ sơ sản phẩm bằng tiếng Anh. Đọc lại và kiểm tra mỗi thông tin bằng trải nghiệm thực tế.',
  'Giữ lại câu hỏi khó và hai ý chính cho từng câu vào sổ tay. Đến ngày 60, chuẩn bị 15–20 câu và trả lời theo nhiều cách.',
  'Chuẩn bị năm chuyện có thật về một sai sót, một vấn đề, một mâu thuẫn, một lần chịu áp lực và một thành tích. Mỗi chuyện cần bối cảnh, nhiệm vụ, hành động và kết quả.',
  'Tự quay và xem lại ba buổi phỏng vấn vào ngày 52, 55 và 58. Nếu muốn ứng tuyển, chọn một tin phù hợp trên LinkedIn, Upwork hoặc Jobgether và tự kiểm tra hồ sơ trước khi gửi.',
  'Lưu năm email vào sổ tay. Thử đọc lại mỗi thư như một tin nhắn thoại để kiểm tra giọng điệu.',
  'Tự điều phối một cuộc họp. Kết thúc bằng việc nêu quyết định, người chịu trách nhiệm và thời hạn.',
  'Chốt một thỏa thuận bằng lời rồi ghi lại phí, phạm vi và hạn giao. Thử trả lời nếu khách đổi một điều kiện.',
  'Dùng ghi chú trong sổ tay các ngày trước để hoàn thiện bộ tài liệu Welcome Day, gồm bản yêu cầu, chương trình, thư mời và email bàn giao.'
];
const names = ['Nghe và nhắc lại','Mẫu câu giao tiếp','Hội thoại cùng Pip','Tự đánh giá'];
const symbols = ['listen','book','mic','edit'];
const links = [['home','Hôm nay'],['map','Lộ trình'],['career','Mục tiêu'],['book','Sổ tay']];
const button = (action, label, cls='plain', title='') => `<button type="button" class="${cls}" data-do="${action}" ${title ? `title="${title}" aria-label="${title}"`:''}>${label}</button>`;
const circ = (action, symbol, title, on=false) => button(action,icon(symbol,20,on),'circle'+(on?' on':''),title);
const clock = n => `<span class="duration">${icon('time',16)} ${n} phút</span>`;
const dateKey = (date = new Date()) => [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-');
const phase = d => Math.floor((d-1)/30);

// Cài đặt thiết bị cục bộ (KHÔNG đồng bộ API key lên máy chủ)
const DEVICE_KEY = 'speak90-device-v2';
function loadDevice() {
  try { return JSON.parse(localStorage.getItem(DEVICE_KEY)) || {}; }
  catch { return {}; }
}
function saveDevice(patch) {
  Object.assign(device, patch);
  try { localStorage.setItem(DEVICE_KEY, JSON.stringify(device)); } catch {}
}
function genSyncToken() {
  const bytes = new Uint8Array(24);
  if (crypto?.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
const device = loadDevice();
if (!device.syncToken) saveDevice({ syncToken: genSyncToken() });
if (!device.aiProvider) saveDevice({ aiProvider: 'free' });

function applyTheme() {
  const pref = device.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = pref;
  const btn = $('#themeBtn');
  if (btn) {
    btn.innerHTML = icon(pref === 'dark' ? 'sun' : 'moon', 19);
    btn.title = pref === 'dark' ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối';
    btn.setAttribute('aria-label', btn.title);
  }
}

// Tách kho lưu trữ theo tài khoản (mã đồng bộ) để tránh rò rỉ/ghi chéo dữ liệu
function storageKey() {
  return 'speak90-v2:' + (fileMode ? 'offline' : device.syncToken.slice(0, 12));
}
let localOK = true;
function restoreAccount() {
  try {
    const raw = localStorage.getItem(storageKey());
    if (raw) return JSON.parse(raw) || {};
    // Di chuyển nhẹ dữ liệu cũ (speak90-1) lần đầu nếu có
    const legacy = localStorage.getItem('speak90-1');
    if (legacy && !device.migrated) {
      saveDevice({ migrated: true });
      return JSON.parse(legacy) || {};
    }
    return {};
  } catch { localOK = false; return {}; }
}
let stored = restoreAccount();
let data = stored.data || {}, pending = stored.pending || {};
let view = 'home', returnView = 'home', step = 0, turn = 0, quick = false, chosen = false, slow = false;
let toastTimer, syncTimer, running = false, syncAgain = false, syncText = '', speechId = 0;
let activeAudio = null, activePlayBtn = null, generating = false, staticMode = false;
let serverCaps = { ai: false, tts: false, personalize: false };
const ttsCache = new Map();

// Ghép lớp giáo trình: Gốc -> Chủ đề ngành -> Cá nhân hóa CV/JD
function activeTrackId() { return tracks[data.track] ? data.track : 'general'; }
function customPlan() {
  if (!data.plan) return null;
  try { return JSON.parse(data.plan); } catch { return null; }
}
function getLesson(d) {
  const base = lessons[d - 1];
  const trk = tracks[activeTrackId()]?.dayOverrides?.[d];
  const ov = customPlan()?.dayOverrides?.[String(d)];
  const title = ov?.title || trk?.title || base[0];
  const goal = ov?.goal || trk?.goal || base[1];
  const tip = ov?.tip || trk?.tip || base[2];
  const turns = (ov?.turns?.length === 3 ? ov.turns : null) || (trk?.turns?.length === 3 ? trk.turns : null) || base.slice(3);
  return { title, goal, tip, turns, custom: Boolean(ov || trk) };
}
function getWorkTask(d) {
  const idx = groups.findLastIndex(([from]) => from <= d);
  const plan = customPlan();
  return plan?.workTasks?.[idx] || tracks[activeTrackId()]?.workOverrides?.[idx] || baseWorkTasks[idx];
}

const minutes = () => data.minutes === '30' ? 30 : 60;
const times = () => minutes() === 60 ? [15,15,20,10] : [7,8,10,5];
const finished = d => [0,1,2,3].every(s => data[`d${d}s${s}`]);
const nextDay = () => days.find(n => !finished(n)) || 90;
const nextStep = () => [0,1,2,3].find(s => !data[`d${day}s${s}`]) ?? 0;
const saved = (d, t) => data[`d${d}b${t}`] === '1';
const line = (d, t) => getLesson(d).turns[t];
const play = (d, t, part = 1) => circ(`say:${d}:${t}:${part}`, 'volume', 'Nghe câu tiếng Anh');
const bookmark = (d, t) => circ(`bookmark:${d}:${t}`, 'save', saved(d, t) ? 'Bỏ lưu câu này' : 'Lưu vào sổ tay', saved(d, t));
let day = nextDay(), mapPhase = phase(day);

function toast(msg) {
  $('#toast').textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').textContent = '', 4200);
}

// Tính chuỗi học không bị mất khi luyện nhanh lặp lại hoặc ôn bài cũ
function allStudyDates() {
  const set = new Set(Object.entries(data).filter(([k]) => /^d\d+(s\d|q)$/.test(k)).map(([, v]) => v));
  if (data.dates) {
    try { JSON.parse(data.dates).forEach(d => set.add(d)); } catch {}
  }
  return set;
}
function recordStudyToday() {
  const set = allStudyDates();
  const today = dateKey();
  if (!set.has(today) || !data.dates) {
    set.add(today);
    const list = [...set].filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v)).sort().slice(-366);
    save('dates', JSON.stringify(list));
  }
}
function streak() {
  const studied = allStudyDates();
  const d = new Date();
  if (!studied.has(dateKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (studied.has(dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function cache() {
  try { localStorage.setItem(storageKey(), JSON.stringify({ data, pending })); localOK = true; }
  catch { localOK = false; toast('Bộ nhớ trình duyệt không khả dụng. Hãy giữ trang mở để lưu bài.'); }
}
function status(msg, error = false) {
  syncText = msg;
  const el = $('#status');
  if (!el) return;
  el.title = msg;
  el.setAttribute('aria-label', msg);
  el.classList.toggle('warning', error);
  el.innerHTML = icon(error ? 'offline' : running ? 'retry' : 'cloud', 20);
}
function authHeaders(extra = {}) {
  const h = { ...extra };
  if (device.syncToken) h['Authorization'] = 'Bearer ' + device.syncToken;
  return h;
}
function aiHeaders() {
  const h = authHeaders({ 'Content-Type': 'application/json' });
  if (device.aiProvider && device.aiProvider !== 'free' && device.apiKey) {
    h['X-AI-Provider'] = device.aiProvider;
    h['X-API-Key'] = device.apiKey;
  }
  return h;
}
function save(key, value, delay = 0) {
  data[key] = value;
  if (!fileMode && !staticMode) pending[key] = value;
  cache();
  if (!fileMode && !staticMode) {
    status('Đang lưu thay đổi…');
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => sync(false), delay);
  } else if (!localOK) status('Không lưu được trên thiết bị', true);
}
async function sync(refresh = false) {
  if (fileMode || staticMode) return status(localOK ? (fileMode ? 'Đang lưu ngoại tuyến trên máy' : 'Chế độ Web · Lưu trên thiết bị này') : 'Không lưu được trên thiết bị', !localOK);
  if (running) { syncAgain = true; return; }
  running = true;
  status('Đang đồng bộ…');
  try {
    let attempts = 0;
    while (Object.keys(pending).length && attempts++ < 30) {
      const batch = Object.fromEntries(Object.entries(pending).slice(0, 4));
      const r = await fetch('/progress', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(batch),
        keepalive: JSON.stringify(batch).length < 20000,
        signal: AbortSignal.timeout(12000)
      });
      if (r.status === 400) {
        // Cách ly mục không hợp lệ để không làm kẹt hàng đợi đồng bộ
        const body = await r.json().catch(() => ({}));
        const bad = Array.isArray(body.invalidKeys) && body.invalidKeys.length ? body.invalidKeys : Object.keys(batch);
        bad.forEach(k => delete pending[k]);
        cache();
        continue;
      }
      if (!r.ok || !(await r.json()).saved) throw Error();
      for (const [k, v] of Object.entries(batch)) if (pending[k] === v) delete pending[k];
      cache();
    }
    if (refresh) {
      const r = await fetch('/progress', { headers: authHeaders(), cache: 'no-store', signal: AbortSignal.timeout(12000) });
      if (!r.ok) throw Error();
      const remote = await r.json();
      const changed = Object.entries(remote).some(([k, v]) => data[k] !== v) || Object.keys(data).some(k => !(k in remote) && !(k in pending));
      data = { ...remote, ...pending };
      cache();
      if (!chosen && view === 'home') day = nextDay();
      if (changed && view !== 'lesson') render();
    }
    running = false;
    status('Đã đồng bộ lên đám mây');
  } catch {
    running = false;
    status(localOK ? 'Đang lưu cục bộ. Chưa đồng bộ được.' : 'Chưa lưu được. Hãy giữ trang mở.', true);
  }
  if (syncAgain) { syncAgain = false; sync(true); }
}

function dialog(title, body) {
  popup.innerHTML = `<div class="spread"><h2 id="popTitle">${title}</h2>${circ('close','close','Đóng')}</div>${body}`;
  if (!popup.open) popup.showModal();
}

function progressPanel() {
  const count = days.filter(finished).length;
  const start = Math.floor((day - 1) / 7) * 7 + 1;
  return `<div class="box progress">
    <div class="spread"><h3>Tiến độ của bạn</h3><strong class="purple">${Math.floor(count / 90 * 100)}%</strong></div>
    <progress aria-label="Số ngày đã hoàn thành" value="${count}" max="90"></progress>
    <p class="muted"><b>${count}/90</b> ngày hoàn thành</p>
    <div class="daystrip">${days.slice(start - 1, start + 6).map(d => button('day:' + d, finished(d) ? icon('mark', 18) : pad(d), 'daydot' + (finished(d) ? ' success' : d === day ? ' current' : ''), 'Ngày ' + d + (finished(d) ? ', đã hoàn thành' : ''))).join('')}</div>
  </div>`;
}

function home() {
  const cur = getLesson(day);
  const [q, a, vi] = cur.turns[0];
  const trk = tracks[activeTrackId()];
  const plan = customPlan();
  const details = [q, '3 cách đáp trong tình huống thực tế', 'Luyện nói qua 3 lượt hỏi đáp', 'Ghi lại điều bạn muốn nói tốt hơn'];
  const steps = times().map((time, i) => {
    const done = data[`d${day}s${i}`];
    return button('start:' + i, `<span class="tile c${i}">${icon(symbols[i], 24)}</span>
      <span class="info"><strong>${names[i]}</strong><span class="sub">${escapeText(details[i])}</span></span>
      ${clock(time)}${done ? `<span class="done">${icon('check', 21)}</span>` : icon('next', 18)}`, 'row');
  }).join('');
  return `<section class="hero">
    <div class="copy">
      <div class="eyebrow">
        <b>Ngày ${pad(day)} / 90</b>
        <span>${phases[phase(day)]}</span>
        ${button('career', icon(plan ? 'spark' : 'career', 14) + escapeText(plan?.role || trk.short), 'pill' + (plan ? ' custom' : ''), 'Đổi chủ đề hoặc cập nhật CV/JD')}
      </div>
      <h1>${escapeText(cur.title)}</h1><p>${escapeText(cur.goal)}</p>
      <div class="actions">
        ${button('begin', icon('play', 16, true) + (finished(day) ? 'Ôn lại bài học' : nextStep() ? 'Tiếp tục học' : 'Bắt đầu học'), 'primary')}
        ${button('quick', icon('bolt', 18) + 'Luyện nhanh 5 phút', 'light')}
        ${button('chat', icon('chat', 18) + 'Gia sư AI', 'soft')}
      </div>
    </div><div class="art">${$('#art').innerHTML}</div>
  </section>
  <div class="cols"><section>
    <div class="spread heading"><h2>Buổi học hôm nay</h2>
      <div class="switch">${[30, 60].map(n => button('length:' + n, n + ' phút', n === minutes() ? 'sel' : '')).join('')}</div>
    </div>
    <div class="box rows">${steps}</div>
    ${data['d' + day + 'q'] ? `<p class="muted done">${icon('check', 18)} Bạn đã luyện nhanh bài này.</p>` : ''}
  </section>
  <aside>${progressPanel()}
    <div class="box phrase">
      <div class="spread"><h3>Câu nói hôm nay</h3>${bookmark(day, 0)}</div>
      <div class="phrasebody">${play(day, 0)}<div><strong lang="en">${escapeText(a)}</strong><span class="sub">${escapeText(vi)}</span></div></div>
    </div>
  </aside></div>`;
}

function roadmap() {
  const trk = tracks[activeTrackId()];
  const plan = customPlan();
  return `<div class="spread"><div><h1>Lộ trình 90 ngày</h1>
    <p class="muted">Đang áp dụng: <b>${escapeText(plan?.role ? `${plan.role} (${trk.short})` : trk.name)}</b></p></div>
    ${button('career', icon('spark', 17) + 'Tùy chỉnh theo CV / JD', 'soft')}</div>
    <div class="tabs">${phases.map((p, i) => button('phase:' + i, `<small>Ngày ${pad(i * 30 + 1)}–${(i + 1) * 30}</small>${p}`, mapPhase === i ? 'active' : '')).join('')}</div>
    ${groups.map(([from, title], i) => {
      if (phase(from) !== mapPhase) return '';
      const end = (groups[i + 1]?.[0] || 91) - 1;
      return `<section class="box block"><div class="spread"><h2>${title}</h2><span class="muted">${days.slice(from - 1, end).filter(finished).length}/${end - from + 1}</span></div><div class="daylist">${days.slice(from - 1, end).map(d => {
        const l = getLesson(d);
        return button('day:' + d, `<span class="daydot ${finished(d) ? 'success' : d === day ? 'current' : ''}">${finished(d) ? icon('mark', 17) : pad(d)}</span><span>Ngày ${pad(d)} · ${escapeText(l.title)}</span>${l.custom ? '<span class="tag">Riêng</span>' : ''}`, 'listitem');
      }).join('')}</div></section>`;
    }).join('')}`;
}

function career() {
  const tid = activeTrackId();
  const plan = customPlan();
  const customDays = plan?.dayOverrides ? Object.keys(plan.dayOverrides).map(Number).sort((a, b) => a - b) : [];
  const draft = device.careerDraft || {};
  const modeLabel = device.aiProvider === 'free'
    ? (serverCaps.personalize ? 'Cloudflare Workers AI (Miễn phí)' : 'Phân tích thông minh cục bộ (Miễn phí)')
    : `${device.aiProvider.toUpperCase()} (Key của bạn)`;
  return `<div class="spread"><div><h1>Mục tiêu & Lộ trình riêng</h1>
    <p class="muted">Chọn chủ đề công việc có sẵn hoặc dán CV/JD để cá nhân hóa các bài phỏng vấn và công việc (Ngày 31–90).</p></div>
    ${button('settings', icon('sliders', 17) + 'Nguồn AI: ' + escapeText(modeLabel), 'soft')}</div>
    <section class="box block">
      <h2>1. Chọn nhanh chủ đề công việc</h2>
      <p class="muted">Đổi ngay lập tức, chạy được cả khi ngoại tuyến.</p>
      <div class="trackgrid">${Object.values(tracks).map(t =>
        button('track:' + t.id, `<strong>${escapeText(t.name)}</strong><span class="sub">${escapeText(t.desc)}</span>`, 'trackcard' + (t.id === tid ? ' active' : ''))
      ).join('')}</div>
    </section>
    <section class="box block">
      <div class="spread"><h2>2. Cập nhật CV & JD để tạo lộ trình cá nhân hóa</h2>
      ${plan ? button('resetPlan', 'Xóa lộ trình CV/JD', 'link') : ''}</div>
      <div class="field">
        <label for="roleInput">Vị trí / Mục tiêu công việc</label>
        <input id="roleInput" maxlength="120" placeholder="Ví dụ: Frontend Engineer, Product Manager, B2B Sales, Remote VA…" value="${escapeText(draft.role || plan?.role || '')}">
      </div>
      <div class="grid2">
        <div class="field">
          <div class="uploadrow"><label for="cvInput">CV / Kinh nghiệm hiện tại</label>
            <label class="filebtn">${icon('upload', 15)}Tải tệp CV<input type="file" id="cvFile" accept=".txt,.md,.pdf"></label></div>
          <textarea id="cvInput" rows="6" maxlength="10000" placeholder="Dán tóm tắt CV, dự án thật hoặc kỹ năng của bạn (TXT/PDF dạng chữ)…">${escapeText(draft.cvText || '')}</textarea>
        </div>
        <div class="field">
          <div class="uploadrow"><label for="jdInput">JD / Mô tả công việc mong muốn</label>
            <label class="filebtn">${icon('upload', 15)}Tải tệp JD<input type="file" id="jdFile" accept=".txt,.md,.pdf"></label></div>
          <textarea id="jdInput" rows="6" maxlength="10000" placeholder="Dán tin tuyển dụng hoặc yêu cầu buổi họp/phỏng vấn sắp tới…">${escapeText(draft.jdText || '')}</textarea>
        </div>
      </div>
      <div class="actions">
        ${button('generatePlan', icon('spark', 18) + (generating ? 'Đang tạo lộ trình…' : 'Tạo lộ trình 90 ngày riêng'), 'primary')}
        <span class="muted" id="planStatus">Chỉ xử lý 1 lần khi bạn cập nhật, sau đó lưu sẵn để học tức thì.</span>
      </div>
    </section>
    ${plan ? `<section class="box block">
      <div class="spread"><h2>Lộ trình đang áp dụng · ${escapeText(plan.role || tracks[tid].name)}</h2><span class="pill custom">Đã cá nhân hóa</span></div>
      ${plan.summary ? `<p>${escapeText(plan.summary)}</p>` : ''}
      ${plan.keywords?.length ? `<div class="chips">${plan.keywords.map(k => `<span class="pill">${escapeText(k)}</span>`).join('')}</div>` : ''}
      ${plan.starPrompts?.length ? `<div class="panel"><h3>5 gợi ý chuyện STAR từ hồ sơ của bạn</h3><ol class="starlist">${plan.starPrompts.map(s => `<li>${escapeText(s)}</li>`).join('')}</ol></div>` : ''}
      ${customDays.length ? `<div><h3>Các ngày đã tùy biến riêng</h3><div class="chips" style="margin-top:10px">${customDays.map(d => button('day:' + d, `Ngày ${pad(d)} · ${escapeText(getLesson(d).title)}`, 'soft')).join('')}</div></div>` : ''}
    </section>` : ''}`;
}

function expression(d, t, recall = false) {
  const [q, a, vi] = line(d, t);
  return `<article class="expression">
    <div class="spread"><p>${escapeText(vi)}</p>${bookmark(d, t)}</div>
    <details ${recall ? '' : 'open'}><summary>${recall ? 'Xem cách nói' : 'Câu tiếng Anh'}</summary>
    <div class="flex">${play(d, t)}<strong lang="en">${escapeText(a)}</strong></div>
    <p class="muted">Pip · <span lang="en">${escapeText(q)}</span></p></details>
  </article>`;
}

function journal() {
  const items = days.map(d => {
    const notes = data['d' + d + 'n'];
    const phrases = [0, 1, 2].filter(t => saved(d, t)).map(t => expression(d, t)).join('');
    if (!notes && !phrases) return '';
    return `<section class="box block"><div class="spread"><h3>Ngày ${pad(d)} · ${escapeText(getLesson(d).title)}</h3>${button('day:' + d, 'Ôn lại', 'link')}</div>
      ${phrases}${notes ? `<p class="note">${escapeText(notes)}</p>${button('edit:' + d, 'Sửa ghi chú', 'link')}` : ''}</section>`;
  }).join('');
  return `<h1>Sổ tay của bạn</h1><p class="muted">Nghe lại những câu bạn đã lưu và xem ghi chú sau từng buổi học.</p>
  ${items || `<div class="box empty"><span class="tile c1">${icon('save', 25)}</span><h2>Lưu câu đầu tiên</h2><p>Chạm biểu tượng đánh dấu cạnh câu bạn muốn ôn.</p>${expression(day, 0)}</div>`}`;
}

function listen() {
  const cur = getLesson(day);
  const workTask = getWorkTask(day);
  return `<p>Nghe trọn đoạn hội thoại, sau đó nhắc lại từng câu. Lượt cuối, hãy thay thông tin mẫu bằng câu chuyện của bạn.</p>
  <div class="actions">${button('listen', icon('volume') + 'Nghe hội thoại', 'secondary')}
  ${button('speed', slow ? 'Tốc độ 0,75×' : 'Tốc độ 1×', 'soft')}
  ${circ('silence', 'stop', 'Dừng phát')}</div>
  <details class="transcript"><summary>Xem lời thoại</summary>
  ${cur.turns.map(([q, a], t) => `<div class="utterance">${play(day, t, 0)}<div><small>Pip</small><p lang="en">${escapeText(q)}</p></div></div>
  <div class="utterance answer">${play(day, t)}<div><small>Bạn</small><p lang="en">${escapeText(a)}</p></div></div>`).join('')}</details>
  <div class="panel"><label for="dictation">Thử nghe và chép lại một câu</label>
  <div class="flex">${play(day, 0)}<input id="dictation" spellcheck="false" lang="en" placeholder="Gõ lại câu bạn nghe được…" autocomplete="off"></div>
  ${button('dictate', 'Kiểm tra', 'soft')}<div id="result" role="status"></div></div>
  <details><summary>Thực hành thêm cho công việc</summary><p>${escapeText(workTask)}</p></details>`;
}

function chat() {
  const [q, a, vi] = line(day, turn);
  return `<div class="speech"><div class="spread"><b>Pip · Lượt ${turn + 1}/3</b>${play(day, turn, 0)}</div><h2 lang="en">${escapeText(q)}</h2></div>
    <p>Trả lời thành tiếng bằng thông tin của bạn. Bạn có thể ghi âm để nghe lại hoặc gõ câu trả lời để nhận gợi ý.</p>
    <div class="actions">${button('mic', icon('mic') + 'Ghi âm', 'secondary')}<span id="micInfo" class="muted">Chỉ trên thiết bị này</span></div>
    <div id="audio"></div>
    <label for="response" class="sr">Câu trả lời bằng tiếng Anh</label>
    <textarea id="response" rows="2" lang="en" maxlength="1200" placeholder="Câu trả lời của bạn bằng tiếng Anh…"></textarea>
    <div class="actions">${button('feedback', 'Góp ý câu viết', 'soft')}${button('chat', icon('chat') + 'Hỏi gia sư AI', 'link')}</div>
    <div id="result" role="status"></div>
    <details class="transcript"><summary>Gợi ý cách trả lời</summary>
    <div class="flex">${play(day, turn)}<strong lang="en">${escapeText(a)}</strong>${bookmark(day, turn)}</div><p>${escapeText(vi)}</p></details>`;
}

function reflection(tip) {
  return `<p>${escapeText(tip)}</p><div class="panel"><h3>Tự kiểm tra</h3>
    ${['Mình đã nói thành tiếng mà không đọc toàn bộ câu mẫu.','Mình đã nghe lại và sửa một điểm chưa rõ.','Mình có thể dùng một câu mới trong tình huống khác.'].map(t => `<label class="tick"><input type="checkbox">${t}</label>`).join('')}</div>
    <label for="notes">Sổ tay ngày ${pad(day)}</label>
    <textarea id="notes" rows="5" maxlength="3000" placeholder="Câu mình đã nói, cách sửa và điều muốn thử trong buổi tới…">${escapeText(data['d' + day + 'n'] || '')}</textarea>
    <p class="muted">Ghi chú được lưu tự động. Bạn cũng có thể ghi lại email, câu chuyện hoặc kế hoạch dự án tại đây.</p>`;
}

function lesson() {
  const cur = getLesson(day);
  const output = step === 2;
  const finishLabel = output && turn < 2 ? 'Câu tiếp theo' : quick ? 'Xong lượt luyện nhanh' : step === 3 ? (returnView === 'book' ? 'Lưu & về Sổ tay' : 'Lưu và hoàn thành') : 'Hoàn thành phần này';
  return `<section class="lesson">
    <div class="spread">${button('back', icon('prev', 16) + 'Ngày ' + pad(day) + ' · ' + escapeText(cur.title), 'link')}${clock(quick ? 5 : times()[step])}</div>
    ${quick ? '' : `<div class="track">${symbols.map((s, i) => button('start:' + i, icon(s) + '<span>' + names[i] + '</span>', i === step ? 'active' : data['d' + day + 's' + i] ? 'done' : '', names[i])).join('')}</div>`}
    <div class="box exercise"><div class="eyebrow">${quick ? 'Luyện nhanh' : `Phần ${step + 1} / 4`}${cur.custom ? '<span class="pill custom">Theo mục tiêu của bạn</span>' : ''}</div>
      <h1>${names[step]}</h1>
      ${[listen, () => `<p>Đọc câu tiếng Việt, thử nói bằng tiếng Anh rồi mở câu mẫu và nghe lại. Tập thay ít nhất một chi tiết.</p>${[0, 1, 2].map(i => expression(day, i, true)).join('')}`, chat, () => reflection(cur.tip)][step]()}
      ${step === 3 ? '' : `<div class="tip"><b>${output ? 'Thử thách' : 'Mẹo của Pip'}</b> ${escapeText(output ? cur.goal : cur.tip)}</div>`}
      <div class="spread footer">${button('back', returnView === 'book' ? 'Về Sổ tay' : 'Về bài học', 'link')}
      ${button('advance', finishLabel, 'primary')}</div>
    </div></section>`;
}

function render(top = false) {
  $('nav').innerHTML = links.map(([id, t]) => button(id, icon(id, 19) + t, view === id || (id === 'home' && view === 'lesson') ? 'active' : '')).join('');
  $('#streak').innerHTML = flame + streak() + ' ngày';
  $('#settingsBtn').innerHTML = icon('sliders', 19);
  applyTheme();
  main.innerHTML = ({ home, lesson, book: journal, map: roadmap, career })[view]();
  if (top) { main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
}

function tutor() {
  const cur = getLesson(day);
  const start = view === 'lesson' && step === 2 ? turn : 0;
  const answer = $('#response')?.value.trim();
  const plan = customPlan();
  const trk = tracks[activeTrackId()];
  const contextLine = plan?.role
    ? `Ngữ cảnh người học: mục tiêu vị trí "${plan.role}", từ khóa trọng tâm: ${(plan.keywords || []).slice(0, 6).join(', ')}.`
    : trk.id !== 'general' ? `Chủ đề công việc đang luyện: ${trk.name}.` : '';
  const prompt = `Bạn là Pip, gia sư giao tiếp tiếng Anh cho người Việt. Hãy dạy tương tác từng lượt ở mức A2–B1 và điều chỉnh theo câu trả lời của tôi. Hôm nay là ngày ${day}/90, chủ đề “${cur.title}”. ${cur.goal} ${cur.tip}
${contextLine}
Đóng vai người đối thoại trong tình huống này. Hỏi đúng một câu ngắn bằng tiếng Anh mỗi lượt rồi đợi tôi. Mở đầu bằng “${cur.turns[start][0]}”. Dựa vào điều tôi vừa nói để hỏi tiếp. Hai ý khác để khai thác khi phù hợp là “${cur.turns[(start + 1) % 3][0]}” và “${cur.turns[(start + 2) % 3][0]}”. Đừng đưa đáp án khi tôi chưa thử.
Sau mỗi lượt, phản hồi tự nhiên bằng tiếng Anh rồi sửa tối đa một lỗi quan trọng bằng tiếng Việt. Cho một cách nói tự nhiên, giữ nguyên ý và dữ kiện thật của tôi. Mời tôi nói lại trước khi tiếp tục. Chỉ đánh giá phát âm nếu bạn thực sự nghe được âm thanh. Khi tôi nói “gợi ý”, cho vài từ mở đầu. Khi tôi nói “chậm”, dùng câu ngắn hơn.
${quick ? 'Luyện nhanh 3 lượt.' : 'Sau 3 lượt, hỏi thêm một câu bất ngờ và cho tôi thử lại không nhìn mẫu.'} Cuối buổi, tóm tắt một điểm tốt, một điều cần sửa, ba cụm từ và một bài ôn cho ngày mai.${answer ? `\nTôi đã thử trả lời câu mở đầu như sau, hãy bắt đầu bằng phản hồi cho lời đáp này.\n“${answer}”` : ''}`;
  dialog('Luyện với gia sư AI', `<p>Sao chép bài luyện ngày ${pad(day)} rồi dán vào ChatGPT hoặc Gemini. Gia sư sẽ hỏi từng câu và sửa sát theo mục tiêu công việc của bạn.</p>
    <textarea rows="6" aria-label="Nội dung gửi gia sư" id="tutorText">${escapeText(prompt)}</textarea>
    <div class="actions">${button('copy', icon('copy') + 'Sao chép bài luyện', 'primary')}
    <a class="soft" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Mở ChatGPT</a></div>
    <p class="muted">Bạn quyết định nội dung gửi đi. Sau khi luyện, quay lại Speak90 để lưu kết quả.</p>`);
}

function openSettings() {
  const voice = data.voice || 'auto';
  const provider = device.aiProvider || 'free';
  dialog('Cài đặt Giọng đọc, AI & Đồng bộ', `
    <div class="field">
      <label for="voiceSelect">Giọng đọc tiếng Anh</label>
      <select id="voiceSelect">
        <option value="auto" ${voice === 'auto' ? 'selected' : ''}>Tự động · Giọng AI tự nhiên (tự lùi về thiết bị khi offline)</option>
        <option value="asteria" ${voice === 'asteria' ? 'selected' : ''}>Giọng nữ tự nhiên (Aura Asteria / Nova)</option>
        <option value="orion" ${voice === 'orion' ? 'selected' : ''}>Giọng nam tự nhiên (Aura Orion / Onyx)</option>
        <option value="browser" ${voice === 'browser' ? 'selected' : ''}>Chỉ dùng giọng có sẵn trên thiết bị (0đ, offline)</option>
      </select>
    </div>
    <div class="field">
      <label for="providerSelect">Nguồn AI cho giọng đọc & cá nhân hóa CV/JD</label>
      <select id="providerSelect">
        <option value="free" ${provider === 'free' ? 'selected' : ''}>Mặc định miễn phí (Cloudflare Workers AI / Cục bộ)</option>
        <option value="gemini" ${provider === 'gemini' ? 'selected' : ''}>Google Gemini API (tự nhập key · dùng cho CV/JD)</option>
        <option value="openai" ${provider === 'openai' ? 'selected' : ''}>OpenAI API (tự nhập key · cả giọng đọc lẫn CV/JD)</option>
      </select>
    </div>
    <div class="field">
      <label for="apiKeyInput">API Key tùy chọn (chỉ lưu trên trình duyệt này, không gửi lên D1)</label>
      <input id="apiKeyInput" type="password" autocomplete="off" placeholder="Để trống nếu dùng chế độ miễn phí…" value="${escapeText(device.apiKey || '')}">
    </div>
    <div class="actions">
      ${button('saveSettings', 'Lưu cài đặt', 'primary')}
      ${device.apiKey ? button('clearKey', 'Xóa API key', 'soft') : ''}
    </div>
    ${fileMode ? '' : `<div class="panel">
      <h3>Đồng bộ giữa điện thoại & máy tính</h3>
      <p class="muted">Dán cùng mã đồng bộ này sang thiết bị khác để dùng chung tiến độ và lộ trình CV/JD.</p>
      <div class="codebox" id="syncTokenBox">${escapeText(device.syncToken)}</div>
      <div class="actions">${button('copyToken', icon('copy', 16) + 'Sao chép mã', 'soft')}</div>
      <label for="newTokenInput">Hoặc nhập mã từ thiết bị khác</label>
      <div class="flex"><input id="newTokenInput" placeholder="Dán mã đồng bộ (16–128 ký tự)…" autocomplete="off">${button('switchToken', 'Kết nối', 'secondary')}</div>
    </div>`}`);
}

function feedback() {
  const text = $('#response').value.trim();
  const suggestions = [
    [/\bi (?:am |['’]m )?(?:come|am) from in\b/i, 'Sau “from”, hãy đặt ngay tên địa điểm, ví dụ “I’m from Vietnam.”'],
    [/\b(?:i am|i['’]m) (?:work|live|like|want|need|have|come|agree|go|enjoy)\b/i, 'Thử bỏ “am” trước động từ thường. Ví dụ “I work with a small team.” Khi kể việc đang diễn ra, dùng “I’m working…”'],
    [/\b(?:i am|i['’]m) (?:a )?\d+ years?\b(?! old)/i, 'Thêm “old” sau số tuổi, hoặc chỉ nói “I’m 25.”'],
    [/\bi (?:very |really )?likes\b/i, 'Với “I”, dùng “like”. Thử nói “I really like…” rồi thêm sở thích của bạn.'],
    [/\bi (?:from|happy|interested|responsible|ready|good at)\b/i, 'Thêm “am” sau “I”. Ví dụ “I’m from Vietnam.”'],
    [/\bmy name (?!is\b)[a-z]+/i, 'Thử mở đầu bằng “My name is…” rồi thêm tên của bạn.'],
    [/\b(?:can|could|would|should|will) (?:you |we |i )?to\b/i, 'Sau động từ khuyết thiếu, bỏ “to”. Ví dụ “Could you repeat that?”'],
    [/\b(?:want|would like|['’]d like) (?:go|learn|be|meet|talk|try|speak|practice)\b/i, 'Thêm “to” trước động từ, ví dụ “I want to speak English.”'],
    [/\b(?:discuss about|explain me)\b/i, 'Dùng “discuss the plan” hoặc “explain the plan to me”.'],
    [/\b(?:enjoy|good at) (?:work|cook|go|take|play|read|learn|meet|listen|speak)\b/i, 'Dùng dạng -ing sau “enjoy” và “good at”. Ví dụ “I enjoy cooking.”'],
    [/\bi\b/, 'Trong câu viết, đại từ “I” luôn viết hoa.']
  ];
  const hint = suggestions.find(([rule]) => rule.test(text));
  $('#result').textContent = !text ? 'Gõ một câu ngắn để Pip kiểm tra một số lỗi thường gặp.' : hint?.[1] ||
    (text.split(/\s+/).length < 4 ? 'Thử thêm một chi tiết về thời gian, địa điểm hoặc lý do.' :
    'Pip chỉ dò một số mẫu lỗi cơ bản. Thử nói lại không nhìn màn hình, rồi hỏi thêm một câu. Dùng Gia sư AI để được nhận xét theo ngữ cảnh.');
}

function dictate() {
  const clean = s => s.toLowerCase().replace(/[‘’']/g, '').match(/[a-z0-9]+/g) || [];
  const original = line(day, 0)[1], target = clean(original), typed = clean($('#dictation').value);
  const mismatch = target.findIndex((word, i) => typed[i] !== word);
  $('#result').textContent = !typed.length ? 'Nghe câu mẫu, sau đó gõ lại để kiểm tra.' :
    mismatch < 0 && typed.length === target.length ? 'Đúng toàn bộ từ! Giờ hãy nhắc lại mà không nhìn chữ.' :
    mismatch < 0 ? 'Bạn đã nghe đủ các từ nhưng có thêm từ ở cuối. Thử nghe lại nhé.' :
    `Nghe lại từ thứ ${mismatch + 1}. Gợi ý là “${target[mismatch]}”. Bạn có thể xem toàn bộ trong mục lời thoại.`;
}

// Giọng đọc tự nhiên (/tts có cache) + fallback thông minh sang giọng Neural trên thiết bị
let cachedVoices = [];
function refreshVoices() {
  if (!window.speechSynthesis) return;
  cachedVoices = window.speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
}
if (window.speechSynthesis) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
}
function pickBestBrowserVoice() {
  if (!cachedVoices.length) refreshVoices();
  const score = v => {
    let s = 0;
    if (/natural|neural|online|enhanced|premium/i.test(v.name)) s += 50;
    if (/aria|jenny|samantha|ava|daniel|google us english|guy|sonia/i.test(v.name)) s += 30;
    if (/^en[-_]US$/i.test(v.lang)) s += 15;
    if (v.localService) s += 5;
    return s;
  };
  return [...cachedVoices].sort((a, b) => score(b) - score(a))[0] || null;
}

function setPlayBtn(btn) {
  if (activePlayBtn) activePlayBtn.classList.remove('playing');
  activePlayBtn = btn || null;
  if (activePlayBtn) activePlayBtn.classList.add('playing');
}
function silence() {
  speechId++;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.onended = activeAudio.onerror = null;
    activeAudio = null;
  }
  setPlayBtn(null);
  window.speechSynthesis?.cancel();
}

async function fetchNaturalAudio(text) {
  const voice = data.voice || 'auto';
  if (fileMode || voice === 'browser' || !navigator.onLine) return null;
  if (staticMode && !(device.aiProvider === 'openai' && device.apiKey)) return null;
  const cacheKey = `${device.aiProvider}:${voice}:${text}`;
  if (ttsCache.has(cacheKey)) return ttsCache.get(cacheKey);
  try {
    const res = staticMode
      ? await fetch('https://api.openai.com/v1/audio/speech', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + device.apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: voice === 'orion' ? 'onyx' : 'nova', input: text, response_format: 'mp3' }),
          signal: AbortSignal.timeout(10000)
        })
      : await fetch('/tts', {
          method: 'POST',
          headers: aiHeaders(),
          body: JSON.stringify({ text, voice }),
          signal: AbortSignal.timeout(10000)
        });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.size) return null;
    const url = URL.createObjectURL(blob);
    if (ttsCache.size > 60) {
      const oldest = ttsCache.keys().next().value;
      URL.revokeObjectURL(ttsCache.get(oldest));
      ttsCache.delete(oldest);
    }
    ttsCache.set(cacheKey, url);
    return url;
  } catch {
    return null;
  }
}

function speakBrowser(text, id) {
  return new Promise(resolve => {
    const synth = window.speechSynthesis;
    if (!synth || id !== speechId) return resolve(false);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    const v = pickBestBrowserVoice();
    if (v) u.voice = v;
    u.rate = slow ? 0.75 : 1;
    u.onend = () => resolve(true);
    u.onerror = () => resolve(false);
    synth.speak(u);
  });
}

function playBlobUrl(url, id) {
  return new Promise(resolve => {
    if (id !== speechId) return resolve(false);
    const audio = new Audio(url);
    audio.playbackRate = slow ? 0.75 : 1;
    activeAudio = audio;
    audio.onended = () => { if (activeAudio === audio) activeAudio = null; resolve(true); };
    audio.onerror = () => { if (activeAudio === audio) activeAudio = null; resolve(false); };
    audio.play().catch(() => { if (activeAudio === audio) activeAudio = null; resolve(false); });
  });
}

async function speak(list, triggerBtn = null) {
  if (recorder?.state === 'recording') return toast('Dừng ghi âm trước khi nghe mẫu.');
  silence();
  const id = speechId;
  setPlayBtn(triggerBtn);
  for (const sentence of list) {
    if (!sentence || id !== speechId) break;
    const naturalUrl = await fetchNaturalAudio(sentence);
    if (id !== speechId) break;
    const played = naturalUrl ? await playBlobUrl(naturalUrl, id) : false;
    if (!played && id === speechId) {
      const ok = await speakBrowser(sentence, id);
      if (!ok && id === speechId && !window.speechSynthesis) {
        toast('Thiết bị chưa hỗ trợ đọc mẫu. Hãy xem lời thoại để luyện.');
        break;
      }
    }
  }
  if (id === speechId) setPlayBtn(null);
}

// Đọc tệp CV/JD nhẹ phía client (TXT, MD và trích xuất văn bản cơ bản từ PDF dạng chữ)
async function readUploadedText(file) {
  if (!file) return '';
  if (file.size > 4 * 1024 * 1024) { toast('Tệp vượt quá 4MB. Hãy dán trực tiếp nội dung text.'); return ''; }
  if (!/\.pdf$/i.test(file.name)) return (await file.text()).slice(0, 10000);
  // shortcut: lightweight client-side PDF literal text extractor; scanned/compressed PDFs prompt user to paste
  const bytes = new Uint8Array(await file.arrayBuffer());
  const raw = new TextDecoder('latin1').decode(bytes);
  const chunks = [];
  for (const m of raw.matchAll(/\(([^()\\]{3,200})\)\s*Tj/g)) {
    const t = m[1].replace(/[^\x20-\x7E]/g, ' ').trim();
    if (t) chunks.push(t);
  }
  const text = chunks.join(' ').replace(/\s+/g, ' ').trim();
  if (text.length < 40) {
    toast('PDF này có thể là ảnh scan hoặc nén luồng. Hãy copy-paste chữ từ CV/JD vào ô nhé.');
    return '';
  }
  return text.slice(0, 10000);
}

function buildOfflinePlan({ track, role, cvText, jdText }) {
  const combined = `${role} ${cvText} ${jdText}`;
  const words = (combined.match(/[A-Za-z][A-Za-z0-9+#.-]{2,24}/g) || []).filter(w => !/^(the|and|for|with|from|that|this|have|your|will|work|team|role|skills|experience|years|using|english)$/i.test(w));
  const freq = new Map();
  words.forEach(w => { const k = w.toLowerCase(); const cur = freq.get(k) || { w, c: 0 }; cur.c++; freq.set(k, cur); });
  const keywords = [...freq.values()].sort((a, b) => b.c - a.c).map(x => x.w).slice(0, 8);
  const top = keywords[0] || 'your core work', sec = keywords[1] || 'team delivery';
  const safeRole = role || tracks[track]?.name || 'International Professional';
  return {
    track, role: safeRole,
    summary: `Lộ trình ngoại tuyến cho vị trí ${safeRole}, ưu tiên thực hành với: ${keywords.slice(0, 3).join(', ') || 'giao tiếp công việc rõ ràng'}.`,
    keywords,
    starPrompts: [
      `Kể một dự án thật bạn dùng ${top} để tạo kết quả rõ ràng.`,
      `Kể một sai sót liên quan đến ${sec} và cách bạn khắc phục.`,
      `Kể một lần bất đồng quan điểm và cách bạn thuyết phục nhóm.`,
      `Kể một lần chịu áp lực deadline gấp cho vị trí ${safeRole}.`,
      `Kể một thành tích khiến đồng đội hoặc khách hàng nhớ nhất.`
    ],
    dayOverrides: {
      '31': {
        title: `Giới thiệu cho vị trí ${safeRole}`,
        goal: `Tóm tắt kinh nghiệm thật với ${top} và ${sec} trong 60 giây.`,
        tip: `Chèn tự nhiên từ khóa ${top} vào câu chuyện thật của bạn.`,
        turns: [
          [`Walk me through your background for this ${safeRole} role.`, `I've focused on ${top} and ${sec} in real projects.`, `Mình tập trung vào ${top} và ${sec} trong các dự án thực tế.`],
          [`Which project best shows your strengths?`, `My recent project using ${top} directly solved a team bottleneck.`, `Dự án gần đây dùng ${top} của mình đã tháo gỡ trực tiếp điểm nghẽn của nhóm.`],
          [`Why are you interested in this role?`, `I want to bring my ${top} experience to a global team.`, `Mình muốn mang kinh nghiệm ${top} vào một đội ngũ quốc tế.`]
        ]
      }
    }
  };
}

async function generatePlan() {
  if (generating) return;
  const role = ($('#roleInput')?.value || '').trim();
  const cvText = ($('#cvInput')?.value || '').trim();
  const jdText = ($('#jdInput')?.value || '').trim();
  saveDevice({ careerDraft: { role, cvText, jdText } });
  if (!role && !cvText && !jdText) return toast('Hãy nhập vị trí hoặc dán CV/JD trước khi tạo lộ trình.');
  generating = true;
  render();
  try {
    let result = null;
    if (!fileMode && !staticMode && navigator.onLine) {
      const r = await fetch('/personalize', {
        method: 'POST',
        headers: aiHeaders(),
        body: JSON.stringify({ track: activeTrackId(), role, cvText, jdText }),
        signal: AbortSignal.timeout(25000)
      });
      if (r.ok) result = await r.json();
    }
    const plan = result?.plan || buildOfflinePlan({ track: activeTrackId(), role, cvText, jdText });
    if (plan.track && tracks[plan.track]) save('track', plan.track);
    save('plan', JSON.stringify(plan));
    toast(result?.mode && result.mode !== 'smart-local' ? 'Đã tạo lộ trình 90 ngày bằng AI!' : 'Đã tạo lộ trình cá nhân hóa từ hồ sơ của bạn!');
  } catch {
    const plan = buildOfflinePlan({ track: activeTrackId(), role, cvText, jdText });
    save('plan', JSON.stringify(plan));
    toast('Đã tạo lộ trình cá nhân hóa ở chế độ cục bộ.');
  } finally {
    generating = false;
    render();
  }
}

let recorder, recordTimer, recordingURL, requesting = false;
function stopMic() {
  if (recorder?.state === 'recording') recorder.stop();
  recorder?.stream.getTracks().forEach(track => track.stop());
  clearInterval(recordTimer);
}
function cleanup() {
  silence(); stopMic(); recorder = null;
  if (recordingURL) URL.revokeObjectURL(recordingURL);
  recordingURL = null;
}
async function record() {
  if (recorder?.state === 'recording') return stopMic();
  if (requesting) return;
  const mic = $('[data-do="mic"]'), info = $('#micInfo');
  const error = 'Mic chưa khả dụng. Bạn có thể gõ câu trả lời hoặc dùng ứng dụng ghi âm trên máy.';
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { info.textContent = error; return; }
  silence();
  requesting = true;
  info.textContent = 'Đang chờ quyền dùng mic…';
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (!mic.isConnected || document.hidden) return stream.getTracks().forEach(track => track.stop());
    const current = recorder = new MediaRecorder(stream), chunks = [];
    current.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    current.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
      if (current !== recorder || !mic.isConnected) return;
      clearInterval(recordTimer);
      mic.innerHTML = icon('mic') + 'Ghi lại';
      info.textContent = 'Tải về trước khi chuyển câu để giữ bản ghi.';
      if (!chunks.length) { info.textContent = error; return; }
      const mime = current.mimeType || chunks[0].type;
      const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
      if (recordingURL) URL.revokeObjectURL(recordingURL);
      recordingURL = URL.createObjectURL(new Blob(chunks, { type: mime }));
      $('#audio').innerHTML = `<audio controls src="${recordingURL}"></audio><a href="${recordingURL}" download="Speak90-${day}-${turn + 1}.${ext}">${icon('download')} Tải bản ghi</a>`;
    };
    current.start();
    mic.innerHTML = icon('stop', 18, true) + 'Dừng ghi';
    let sec = 0;
    info.textContent = 'Đang ghi âm…';
    recordTimer = setInterval(() => {
      info.textContent = `Đang ghi · ${++sec} giây / 180`;
      if (sec >= 180) stopMic();
    }, 1000);
  } catch {
    stream?.getTracks().forEach(track => track.stop());
    info.textContent = error;
  } finally { requesting = false; }
}

function start(s, fast = false, backTo = 'home') {
  step = s; turn = 0; quick = fast; chosen = true; returnView = backTo;
  navigate('lesson');
}
function navigate(target) {
  $('#toast').textContent = '';
  popup.close(); cleanup();
  view = target;
  render(true);
}
function advance() {
  if (step === 2 && turn < 2) { turn++; navigate('lesson'); return; }
  if (quick) {
    save('d' + day + 'q', dateKey());
    recordStudyToday();
    navigate('home');
    toast('Đã ghi nhận lượt luyện nhanh. Bài học chính vẫn ở đây khi bạn có thời gian.');
    return;
  }
  const wasFinished = finished(day);
  const key = 'd' + day + 's' + step;
  if (!data[key]) save(key, dateKey());
  recordStudyToday();
  if (returnView === 'book' && step === 3) {
    navigate('book');
    toast('Đã lưu ghi chú vào Sổ tay.');
    return;
  }
  if (wasFinished && step < 3) return start(step + 1, false, returnView);
  if (wasFinished && step === 3) {
    navigate('home');
    toast(`Đã ôn xong ngày ${pad(day)}. Chuỗi học hôm nay đã được ghi nhận!`);
    return;
  }
  if (!finished(day)) return start(nextStep(), false, returnView);
  const completed = days.filter(finished).length;
  navigate('home');
  dialog(completed === 90 ? 'Bạn đã hoàn thành 90 ngày!' : 'Hoàn thành ngày ' + pad(day),
    `<p>Bạn đã hoàn thành ${completed}/90 ngày học.</p>
    ${completed < 90 ? button('home', 'Chuyển sang ngày ' + pad(nextDay()), 'primary') : button('book', 'Xem lại sổ tay', 'primary')}`);
}

window.addEventListener('online', () => sync(true));
window.addEventListener('focus', () => sync(true));
window.addEventListener('pagehide', cleanup);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopMic(); if (Object.keys(pending).length) sync(false); }
  else sync(true);
});
document.addEventListener('input', e => {
  if (e.target.id === 'notes') save('d' + day + 'n', e.target.value, 450);
  if (['roleInput', 'cvInput', 'jdInput'].includes(e.target.id)) {
    saveDevice({
      careerDraft: {
        role: $('#roleInput')?.value || '',
        cvText: $('#cvInput')?.value || '',
        jdText: $('#jdInput')?.value || ''
      }
    });
  }
});
document.addEventListener('change', async e => {
  if (e.target.id === 'cvFile' || e.target.id === 'jdFile') {
    const text = await readUploadedText(e.target.files?.[0]);
    if (text) {
      const targetId = e.target.id === 'cvFile' ? '#cvInput' : '#jdInput';
      $(targetId).value = text;
      $(targetId).dispatchEvent(new Event('input', { bubbles: true }));
      toast('Đã nạp nội dung tệp. Nhấn “Tạo lộ trình 90 ngày riêng” để áp dụng.');
    }
    e.target.value = '';
  }
});
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-do]');
  if (!el) return;
  const [action, ...args] = el.dataset.do.split(':');
  const [n, t, part] = args.map(Number);
  if (recorder?.state === 'recording' && ['home','map','book','career','advance','back','start','day'].includes(action)) {
    stopMic(); toast('Đã dừng ghi. Bạn có thể nghe hoặc tải về trước khi chuyển bài.'); return;
  }
  switch (action) {
    case 'home': chosen = false; day = nextDay(); navigate('home'); break;
    case 'back': navigate(returnView === 'book' ? 'book' : 'home'); break;
    case 'map': mapPhase = phase(day); navigate('map'); break;
    case 'career': navigate('career'); break;
    case 'phase': mapPhase = n; render(); break;
    case 'day': chosen = true; day = n; navigate('home'); break;
    case 'book': navigate('book'); break;
    case 'chat': tutor(); break;
    case 'settings': openSettings(); break;
    case 'theme':
      saveDevice({ theme: document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark' });
      applyTheme(); break;
    case 'track':
      if (tracks[args[0]]) {
        save('track', args[0]);
        render();
        toast('Đã chuyển sang chủ đề: ' + tracks[args[0]].name);
      }
      break;
    case 'generatePlan': generatePlan(); break;
    case 'resetPlan':
      save('plan', '');
      saveDevice({ careerDraft: {} });
      render();
      toast('Đã quay về lộ trình chuẩn của chủ đề đang chọn.'); break;
    case 'saveSettings': {
      const v = $('#voiceSelect')?.value || 'auto';
      const p = $('#providerSelect')?.value || 'free';
      const k = ($('#apiKeyInput')?.value || '').trim();
      save('voice', v);
      saveDevice({ aiProvider: p, apiKey: k });
      ttsCache.forEach(u => URL.revokeObjectURL(u));
      ttsCache.clear();
      popup.close();
      if (view === 'career') render();
      toast('Đã lưu cài đặt giọng đọc & AI.');
      break;
    }
    case 'clearKey':
      saveDevice({ aiProvider: 'free', apiKey: '' });
      openSettings();
      toast('Đã xóa API key khỏi thiết bị.'); break;
    case 'copyToken':
      try { await navigator.clipboard.writeText(device.syncToken); toast('Đã sao chép mã đồng bộ.'); }
      catch { toast('Không tự sao chép được. Hãy chọn và copy mã ở khung trên.'); }
      break;
    case 'switchToken': {
      const next = ($('#newTokenInput')?.value || '').trim();
      if (!/^[A-Za-z0-9_-]{16,128}$/.test(next)) return toast('Mã đồng bộ cần dài 16–128 ký tự (chữ, số, - hoặc _).');
      saveDevice({ syncToken: next, migrated: true });
      stored = restoreAccount();
      data = stored.data || {};
      pending = stored.pending || {};
      chosen = false;
      day = nextDay();
      mapPhase = phase(day);
      popup.close();
      render();
      await sync(true);
      toast('Đã chuyển sang tài khoản đồng bộ mới.');
      break;
    }
    case 'copy':
      try { await navigator.clipboard.writeText($('#tutorText').value); el.textContent = 'Đã sao chép'; }
      catch { $('#tutorText').select(); el.textContent = 'Chọn Sao chép trên thiết bị'; }
      break;
    case 'close': popup.close(); break;
    case 'length': save('minutes', String(n)); render(); break;
    case 'status':
      dialog('Tiến độ & đồng bộ', `<p>${escapeText(syncText)}</p><p>${fileMode ? 'Đây là bản ngoại tuyến. Tiến độ lưu riêng trong trình duyệt này.' : 'Dùng cùng mã đồng bộ trong mục Cài đặt trên điện thoại và máy tính để đồng bộ tiến độ, ghi chú và lộ trình CV/JD.'}</p><p>Bản ghi âm chỉ tồn tại đến khi bạn chuyển câu hoặc rời bài. Tải về để giữ lại.</p><div class="actions">${fileMode ? '' : button('sync', 'Đồng bộ ngay', 'primary')}${button('settings', 'Cài đặt đồng bộ & AI', 'soft')}</div>`); break;
    case 'sync': popup.close(); await sync(true); toast(syncText); break;
    case 'stats': dialog('Chuỗi học tập', `<p>Bạn đã luyện tập ${streak()} ngày liên tiếp. Hoàn thành bất kỳ phần học, lượt luyện nhanh hoặc ôn bài nào mỗi ngày để giữ chuỗi.</p>${progressPanel()}`); break;
    case 'bookmark':
      save('d' + n + 'b' + t, saved(n, t) ? '' : '1');
      if (view === 'book') render(); else el.outerHTML = bookmark(n, t);
      toast(saved(n, t) ? 'Đã lưu vào sổ tay' : 'Đã bỏ lưu câu này'); break;
    case 'edit': day = n; start(3, false, 'book'); break;
    case 'quick': start(2, true, 'home'); break;
    case 'begin': start(nextStep(), false, 'home'); break;
    case 'start': start(n, false, returnView); break;
    case 'advance': advance(); break;
    case 'say': speak([line(n, t)[part]], el); break;
    case 'listen': speak(getLesson(day).turns.flatMap(l => l.slice(0, 2)), el); break;
    case 'silence': silence(); break;
    case 'speed': slow = !slow; el.textContent = slow ? 'Tốc độ 0,75×' : 'Tốc độ 1×'; break;
    case 'mic': record(); break;
    case 'feedback': feedback(); break;
    case 'dictate': dictate(); break;
  }
});

if (!fileMode && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
render();
if (fileMode) {
  sync(true);
} else {
  fetch('/capabilities', { cache: 'no-store' })
    .then(async r => {
      if (!r.ok || !(r.headers.get('content-type') || '').includes('application/json')) throw Error('static');
      serverCaps = await r.json();
      sync(true);
    })
    .catch(() => {
      staticMode = true;
      sync(false);
    });
}
