// ============================================================
// 宫颈筛查记录 · app.js
// 纯本地存储，不联网，不上传，不解读报告
// ============================================================

const STORAGE_KEY = 'cervical_records_v1';

// ─── 状态 ────────────────────────────────────────────────────
let records = [];
let currentType = 'TCT';
let deleteTargetId = null;

// ─── 可视化 ───────────────────────────────────────────────────
function renderViz() {
  const section = document.getElementById('viz-section');
  if (!records.length) {
    section.classList.add('hidden');
    return;
  }
  section.classList.remove('hidden');
  renderStats();
}

function renderStats() {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  document.getElementById('stat-total').textContent = records.length;

  // 随访时长
  if (sorted.length >= 2) {
    const first = new Date(sorted[0].date);
    const last = new Date(sorted[sorted.length - 1].date);
    const months = Math.round((last - first) / (1000 * 60 * 60 * 24 * 30));
    document.getElementById('stat-years').textContent =
      months < 12 ? `${months}个月` : `${(months / 12).toFixed(1)}年`;
  } else {
    document.getElementById('stat-years').textContent = '—';
  }

  // 最近类型
  const latest = [...records].sort((a, b) => b.date.localeCompare(a.date))[0];
  document.getElementById('stat-latest').textContent = latest.type;
}

// ─── 工具 ────────────────────────────────────────────────────
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${y}年${m}月${d}日`;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

// ─── 存储 ────────────────────────────────────────────────────
function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    records = raw ? JSON.parse(raw) : [];
  } catch {
    records = [];
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// ─── 读取表单 ────────────────────────────────────────────────
function getRadio(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : '未检测';
}

function buildRecord() {
  const type = currentType;
  const date = document.getElementById('check-date').value;
  const hospital = document.getElementById('hospital').value.trim();
  const note = document.getElementById('record-note').value.trim();
  const editId = document.getElementById('edit-id').value;

  let result = {};

  if (type === 'TCT') {
    result.tct = document.getElementById('tct-result').value;
  } else if (type === 'HPV') {
    result.hpv16 = getRadio('hpv16');
    result.hpv18 = getRadio('hpv18');
    result.hpvHR = getRadio('hpv-hr');
    result.hpvLR = getRadio('hpv-lr');
    result.hpvSpecific = document.getElementById('hpv-specific').value.trim();
  } else if (type === '阴道镜') {
    result.colpo = document.getElementById('colpo-result').value;
    result.colpoNote = document.getElementById('colpo-note').value.trim();
  } else if (type === '综合') {
    result.tct = document.getElementById('tct-result-combo').value;
    result.hpv16 = getRadio('hpv16c');
    result.hpv18 = getRadio('hpv18c');
    result.hpvHR = getRadio('hpv-hrc');
    result.hpvSpecific = document.getElementById('hpv-specific-combo').value.trim();
  } else if (type === '手术') {
    result.surgeryType = document.getElementById('surgery-type').value;
    result.surgeryMargin = document.getElementById('surgery-margin').value;
    result.surgeryPathology = document.getElementById('surgery-pathology').value;
  } else if (type === '疫苗') {
    result.vaccineType = document.getElementById('vaccine-type').value;
    result.vaccineDose = document.getElementById('vaccine-dose').value;
  } else if (type === '随访') {
    result.followupDate = document.getElementById('followup-date').value;
    result.followupPlan = document.getElementById('followup-plan').value;
    result.followupDoctor = document.getElementById('followup-doctor').value.trim();
  }

  return {
    id: editId || genId(),
    type,
    date,
    hospital,
    result,
    note,
    createdAt: editId ? undefined : Date.now(),
  };
}

// ─── 渲染结果文字 ────────────────────────────────────────────
function renderResult(rec) {
  const r = rec.result;
  const lines = [];

  if (rec.type === 'TCT' || (rec.type === '综合' && r.tct)) {
    if (r.tct) lines.push(`TCT：${r.tct}`);
  }
  if (rec.type === 'HPV' || rec.type === '综合') {
    const hpvParts = [];
    if (r.hpv16 && r.hpv16 !== '未检测') hpvParts.push(`16型 ${r.hpv16}`);
    if (r.hpv18 && r.hpv18 !== '未检测') hpvParts.push(`18型 ${r.hpv18}`);
    if (r.hpvHR && r.hpvHR !== '未检测') hpvParts.push(`其他高危型 ${r.hpvHR}`);
    if (r.hpvLR && r.hpvLR !== '未检测') hpvParts.push(`低危型 ${r.hpvLR}`);
    if (r.hpvSpecific) hpvParts.push(`（${r.hpvSpecific}）`);
    if (hpvParts.length) lines.push(`HPV：${hpvParts.join('，')}`);
  }
  if (rec.type === '阴道镜') {
    if (r.colpo) lines.push(`病理：${r.colpo}`);
    if (r.colpoNote) lines.push(`所见：${r.colpoNote}`);
  }
  if (rec.type === '手术') {
    if (r.surgeryType) lines.push(`手术：${r.surgeryType}`);
    if (r.surgeryMargin) lines.push(`切缘：${r.surgeryMargin}`);
    if (r.surgeryPathology) lines.push(`术后病理：${r.surgeryPathology}`);
  }
  if (rec.type === '疫苗') {
    if (r.vaccineType) lines.push(`疫苗：${r.vaccineType}`);
    if (r.vaccineDose) lines.push(`接种：${r.vaccineDose}`);
  }
  if (rec.type === '随访') {
    if (r.followupPlan) lines.push(`建议：${r.followupPlan}`);
    if (r.followupDate) lines.push(`下次复查：${formatDate(r.followupDate)}`);
    if (r.followupDoctor) lines.push(`医生说：${r.followupDoctor}`);
  }

  return lines.join('\n') || '（未填写结果）';
}

// ─── 复诊摘要文本（导出全部记录） ─────────────────────────────
function buildSummaryText() {
  if (!records.length) return null;

  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));

  let text = '【宫颈筛查记录摘要】\n';
  text += `生成时间：${formatDate(today())}\n`;
  text += `共 ${records.length} 条记录\n`;
  text += '─────────────────\n';

  sorted.forEach(rec => {
    text += `\n${formatDate(rec.date)}｜${rec.type}`;
    if (rec.hospital) text += `｜${rec.hospital}`;
    text += '\n';
    text += renderResult(rec).split('\n').map(l => `  ${l}`).join('\n');
    text += '\n';
    if (rec.note) text += `  备注：${rec.note}\n`;
  });

  text += '\n─────────────────\n';
  text += '以上为个人检查记录整理，不包含任何医疗建议。';
  return text;
}

// ─── HTML 转义 ───────────────────────────────────────────────
function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// ─── 统一时间轴渲染 ──────────────────────────────────────────
function renderTimeline() {
  const list = document.getElementById('timeline-list');
  const countEl = document.getElementById('record-count');
  countEl.textContent = `${records.length} 条记录`;

  if (!records.length) {
    list.innerHTML = `
      <div class="empty-icon">📋</div>
      <p>还没有记录</p>
      <p class="empty-hint">点击右上角"添加记录"开始</p>
    `;
    list.className = 'timeline-list empty-state';
    return;
  }

  list.className = 'timeline-list';

  // 最新在上，按年分组
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));
  const byYear = {};
  const yearOrder = [];
  sorted.forEach(rec => {
    const year = rec.date.slice(0, 4);
    if (!byYear[year]) { byYear[year] = []; yearOrder.push(year); }
    byYear[year].push(rec);
  });

  list.innerHTML = yearOrder.map(year => `
    <div class="tl-year">
      <div class="tl-year-label">${year}年<span class="tl-year-count">${byYear[year].length} 次</span></div>
      <div class="tl-year-body">
        ${byYear[year].map(rec => buildTimelineItem(rec)).join('')}
      </div>
    </div>
  `).join('');

  // 绑定编辑/删除
  list.querySelectorAll('.action-edit').forEach(btn => {
    btn.addEventListener('click', () => openEditModal(btn.dataset.id));
  });
  list.querySelectorAll('.action-delete').forEach(btn => {
    btn.addEventListener('click', () => openDeleteConfirm(btn.dataset.id));
  });
}

function buildTimelineItem(rec) {
  const md = `${rec.date.slice(5, 7)}月${rec.date.slice(8, 10)}日`;
  const resultLines = renderResult(rec).split('\n').filter(l => l && l !== '（未填写结果）');
  const resultHtml = resultLines.length
    ? `<div class="tl-result">${resultLines.map(l => `<span class="tl-result-line">${escapeHtml(l)}</span>`).join('')}</div>`
    : '';

  return `
    <article class="tl-item" data-id="${rec.id}">
      <div class="tl-rail">
        <span class="tl-dot type-${rec.type}"></span>
      </div>
      <div class="tl-card">
        <div class="tl-card-head">
          <span class="tl-date">${md}</span>
          <span class="tl-type-badge type-${rec.type}">${rec.type}</span>
          ${rec.hospital ? `<span class="tl-hospital">${escapeHtml(rec.hospital)}</span>` : ''}
        </div>
        ${resultHtml}
        ${rec.note ? `<div class="tl-note">${escapeHtml(rec.note)}</div>` : ''}
        <div class="tl-actions">
          <button type="button" class="action-edit" data-id="${rec.id}">编辑</button>
          <button type="button" class="action-delete" data-id="${rec.id}">删除</button>
        </div>
      </div>
    </article>
  `;
}

// ─── 弹窗控制 ────────────────────────────────────────────────
function openModal(editRec = null) {
  const overlay = document.getElementById('modal-overlay');
  const title = document.getElementById('modal-title');
  const form = document.getElementById('record-form');

  form.reset();
  document.getElementById('edit-id').value = editRec ? editRec.id : '';
  title.textContent = editRec ? '编辑记录' : '添加检查记录';

  // 默认日期
  document.getElementById('check-date').value = editRec ? editRec.date : today();

  if (editRec) {
    document.getElementById('hospital').value = editRec.hospital || '';
    document.getElementById('record-note').value = editRec.note || '';
    switchType(editRec.type, true);
    fillFormFromRecord(editRec);
  } else {
    switchType('TCT', true);
  }

  overlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
  document.body.style.overflow = '';
}

function openEditModal(id) {
  const rec = records.find(r => r.id === id);
  if (rec) openModal(rec);
}

function openDeleteConfirm(id) {
  deleteTargetId = id;
  document.getElementById('delete-overlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeDeleteConfirm() {
  deleteTargetId = null;
  document.getElementById('delete-overlay').classList.add('hidden');
  document.body.style.overflow = '';
}

// ─── 类型切换 ────────────────────────────────────────────────
function switchType(type, silent = false) {
  currentType = type;
  document.getElementById('check-type').value = type;

  // 更新按钮高亮
  document.querySelectorAll('.segmented .segment').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.type === type);
  });

  // 显示对应面板
  ['TCT', 'HPV', '阴道镜', '综合', '手术', '疫苗', '随访'].forEach(t => {
    const panel = document.getElementById(`panel-${t}`);
    if (panel) panel.classList.toggle('hidden', t !== type);
  });
}

// ─── 回填编辑数据 ────────────────────────────────────────────
function setRadio(name, value) {
  const el = document.querySelector(`input[name="${name}"][value="${value}"]`);
  if (el) el.checked = true;
}

function fillFormFromRecord(rec) {
  const r = rec.result;
  if (rec.type === 'TCT') {
    if (r.tct) document.getElementById('tct-result').value = r.tct;
  } else if (rec.type === 'HPV') {
    setRadio('hpv16', r.hpv16 || '阴性');
    setRadio('hpv18', r.hpv18 || '阴性');
    setRadio('hpv-hr', r.hpvHR || '阴性');
    setRadio('hpv-lr', r.hpvLR || '阴性');
    document.getElementById('hpv-specific').value = r.hpvSpecific || '';
  } else if (rec.type === '阴道镜') {
    if (r.colpo) document.getElementById('colpo-result').value = r.colpo;
    document.getElementById('colpo-note').value = r.colpoNote || '';
  } else if (rec.type === '综合') {
    if (r.tct) document.getElementById('tct-result-combo').value = r.tct;
    setRadio('hpv16c', r.hpv16 || '阴性');
    setRadio('hpv18c', r.hpv18 || '阴性');
    setRadio('hpv-hrc', r.hpvHR || '阴性');
    document.getElementById('hpv-specific-combo').value = r.hpvSpecific || '';
  } else if (rec.type === '手术') {
    if (r.surgeryType) document.getElementById('surgery-type').value = r.surgeryType;
    if (r.surgeryMargin) document.getElementById('surgery-margin').value = r.surgeryMargin;
    if (r.surgeryPathology) document.getElementById('surgery-pathology').value = r.surgeryPathology;
  } else if (rec.type === '疫苗') {
    if (r.vaccineType) document.getElementById('vaccine-type').value = r.vaccineType;
    if (r.vaccineDose) document.getElementById('vaccine-dose').value = r.vaccineDose;
  } else if (rec.type === '随访') {
    if (r.followupDate) document.getElementById('followup-date').value = r.followupDate;
    if (r.followupPlan) document.getElementById('followup-plan').value = r.followupPlan;
    if (r.followupDoctor) document.getElementById('followup-doctor').value = r.followupDoctor;
  }
}

// ─── 保存 ────────────────────────────────────────────────────
function handleSubmit(e) {
  e.preventDefault();
  const date = document.getElementById('check-date').value;
  if (!date) {
    alert('请填写检查日期');
    return;
  }

  const rec = buildRecord();
  const editId = document.getElementById('edit-id').value;

  if (editId) {
    const idx = records.findIndex(r => r.id === editId);
    if (idx !== -1) {
      rec.createdAt = records[idx].createdAt;
      records[idx] = rec;
    }
  } else {
    records.push(rec);
  }

  saveRecords();
  renderTimeline();
  renderViz();
  closeModal();
}

// ─── 删除 ────────────────────────────────────────────────────
function handleDelete() {
  if (!deleteTargetId) return;
  records = records.filter(r => r.id !== deleteTargetId);
  saveRecords();
  renderTimeline();
  renderViz();
  closeDeleteConfirm();
}

// ─── 复制摘要 ────────────────────────────────────────────────
function handleCopySummary() {
  const text = buildSummaryText();
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('copy-summary');
    const orig = btn.textContent;
    btn.textContent = '✓ 已复制';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  }).catch(() => {
    // 降级：选中文本
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  });
}

// ─── 初始化 ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadRecords();
  renderTimeline();
  renderViz();

  // 添加按钮
  document.getElementById('open-add-modal').addEventListener('click', () => openModal());
  document.getElementById('close-modal').addEventListener('click', closeModal);
  document.getElementById('cancel-form').addEventListener('click', closeModal);

  // 点击遮罩关闭
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
  });

  // 类型切换
  document.querySelectorAll('.segmented .segment').forEach(btn => {
    btn.addEventListener('click', () => switchType(btn.dataset.type));
  });

  // 表单提交
  document.getElementById('record-form').addEventListener('submit', handleSubmit);

  // 删除确认
  document.getElementById('confirm-delete').addEventListener('click', handleDelete);
  document.getElementById('cancel-delete').addEventListener('click', closeDeleteConfirm);
  document.getElementById('delete-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('delete-overlay')) closeDeleteConfirm();
  });

  // 复制摘要
  document.getElementById('copy-summary').addEventListener('click', handleCopySummary);
});
