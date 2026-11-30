const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const textInput = $('#storyText');
const fileInput = $('#fileInput');
const dropZone = $('#dropZone');
const toast = $('#toast');
let toastTimer;
let selectedFormat = 'مانغا';
let selectedStyle = 'حبر وظلال';
let activeScenes = [];

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function scrollToCreate() {
  $('#create').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function updateCount() {
  $('#charCount').textContent = `${textInput.value.length.toLocaleString('ar')} / 20,000 حرف`;
}

$('#heroCreate').addEventListener('click', scrollToCreate);
$('#topCreate').addEventListener('click', scrollToCreate);
$('#emptyCreate').addEventListener('click', scrollToCreate);
textInput.addEventListener('input', updateCount);
$('#clearText').addEventListener('click', () => {
  textInput.value = '';
  updateCount();
  textInput.focus();
});
$('#browseBtn').addEventListener('click', (event) => { event.stopPropagation(); fileInput.click(); });
dropZone.addEventListener('click', (event) => { if (!event.target.closest('button')) fileInput.click(); });
dropZone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInput.click(); }
});
fileInput.addEventListener('change', () => loadFile(fileInput.files?.[0]));
['dragenter', 'dragover'].forEach((name) => dropZone.addEventListener(name, (event) => {
  event.preventDefault(); dropZone.classList.add('dragging');
}));
['dragleave', 'drop'].forEach((name) => dropZone.addEventListener(name, (event) => {
  event.preventDefault(); dropZone.classList.remove('dragging');
}));
dropZone.addEventListener('drop', (event) => loadFile(event.dataTransfer?.files?.[0]));

function loadFile(file) {
  if (!file) return;
  if (!/\.(txt|md|text)$/i.test(file.name)) {
    showToast('حالياً نقبل ملفات TXT وMD فقط.');
    fileInput.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast('حجم الملف يتجاوز الحد الأقصى (5 MB).');
    fileInput.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    textInput.value = String(reader.result || '').slice(0, 20000);
    updateCount();
    showToast(`تم تحميل ${file.name}`);
  };
  reader.onerror = () => showToast('تعذّر قراءة الملف. جرّب ملفاً نصياً آخر.');
  reader.readAsText(file);
}

$$('.format-option').forEach((button) => button.addEventListener('click', () => {
  $$('.format-option').forEach((option) => option.classList.remove('selected'));
  button.classList.add('selected'); selectedFormat = button.dataset.format;
}));
$$('.style-option').forEach((button) => button.addEventListener('click', () => {
  $$('.style-option').forEach((option) => option.classList.remove('selected'));
  button.classList.add('selected'); selectedStyle = button.dataset.style;
}));

function splitIntoScenes(text) {
  const normalized = text.trim().replace(/\r/g, '');
  let chunks = normalized.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  if (chunks.length < 2) {
    const sentences = normalized.match(/[^.!؟?]+[.!؟?…]?/g) || [normalized];
    chunks = [];
    let buffer = '';
    sentences.forEach((sentence) => {
      if ((buffer + sentence).length > 260 && buffer) {
        chunks.push(buffer.trim()); buffer = '';
      }
      buffer += sentence;
    });
    if (buffer.trim()) chunks.push(buffer.trim());
  }
  return chunks.slice(0, 12);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function inferMood(scene, index) {
  const text = scene;
  if (/حرب|قتال|سيف|دم|انفجار|وحش/.test(text)) return 'مواجهة وحركية';
  if (/دمع|حزن|وداع|فقد|لحد/.test(text)) return 'درامية حنينية';
  if (/ضحك|مرح|مفاجأة|تعجب/.test(text)) return 'خفيفة ومريحة';
  if (/ليل|ظلام|سر|غابة|عزلة/.test(text)) return 'غامضة ومظلمة';
  return index % 2 ? 'سينمائية هادئة' : 'سردية افتتاحية';
}

function inferShot(scene, index) {
  if (/نظر|تعابير|عيون|ابتسم|بكى/.test(scene)) return 'لقطة قريبة';
  if (/مدينة|قصر|غابة|موقع|سماء|عالم/.test(scene)) return 'لقطة واسعة';
  if (/هرع|ركض|قاتل|قفز|اندفع/.test(scene)) return 'لقطة حركة';
  return index % 3 === 0 ? 'لقطة افتتاحية' : 'لقطة متوسطة';
}

function getProjects() {
  try { return JSON.parse(localStorage.getItem('hibr-projects') || '[]'); }
  catch { return []; }
}
function saveProjects(projects) {
  localStorage.setItem('hibr-projects', JSON.stringify(projects));
}

function renderSceneEditor() {
  $('#sceneList').innerHTML = activeScenes.map((scene, index) => `
    <article class="scene-item" data-index="${index}">
      <div class="scene-item-head"><span>المشهد ${String(index + 1).padStart(2, '0')}</span><div class="scene-actions">
        <button type="button" class="scene-action edit-scene" title="تحرير المشهد" aria-label="تحرير المشهد">✎</button>
        <button type="button" class="scene-action delete-scene" title="حذف المشهد" aria-label="حذف المشهد">×</button>
      </div></div>
      <div class="scene-metadata"><b>${inferShot(scene, index)}</b><i></i><b>${inferMood(scene, index)}</b></div>
      <p class="scene-preview">${escapeHtml(scene)}</p>
      <textarea class="scene-editor" hidden maxlength="1200">${escapeHtml(scene)}</textarea>
    </article>`).join('') + `<button type="button" class="add-scene-button" id="addSceneBtn">＋ إضافة مشهد</button>`;

  $$('.edit-scene').forEach((button) => button.addEventListener('click', () => {
    const item = button.closest('.scene-item');
    const preview = $('.scene-preview', item);
    const editor = $('.scene-editor', item);
    if (editor.hidden) {
      editor.hidden = false; preview.hidden = true; button.textContent = '✓'; button.title = 'حفظ التعديل';
      editor.focus();
    } else {
      const index = Number(item.dataset.index);
      activeScenes[index] = editor.value.trim() || activeScenes[index];
      renderSceneEditor();
      showToast('تم حفظ تعديل المشهد.');
    }
  }));
  $$('.delete-scene').forEach((button) => button.addEventListener('click', () => {
    const item = button.closest('.scene-item');
    activeScenes.splice(Number(item.dataset.index), 1);
    renderSceneEditor();
    showToast('تم حذف المشهد.');
  }));
  $('#addSceneBtn')?.addEventListener('click', () => {
    activeScenes.push('مشهد جديد: اكتب وصف الحدث والحوار هنا.');
    renderSceneEditor();
  });
  const summary = $('#resultSummary');
  summary.textContent = `صيغة ${selectedFormat} · طابع ${selectedStyle} · ${activeScenes.length} ${activeScenes.length === 1 ? 'مشهد قابل للتحرير' : 'مشاهد قابلة للتحرير'}`;
}

function extractCharacters(text) {
  const matches = text.match(/\b[أ-ي]{3,}\b/g) || [];
  const stop = new Set(['كان', 'كانت', 'ذلك', 'هذه', 'منذ', 'عندما', 'لكن', 'هناك', 'وهي', 'وهو', 'ثم', 'أو']);
  const counts = {};
  matches.forEach((word) => { if (!stop.has(word) && word.length > 3) counts[word] = (counts[word] || 0) + 1; });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name]) => name);
}

$('#generateBtn').addEventListener('click', () => {
  const text = textInput.value.trim();
  if (text.length < 30) {
    showToast('أضف 30 حرفاً على الأقل لنقترح مخططاً مناسباً.');
    textInput.focus(); return;
  }
  activeScenes = splitIntoScenes(text);
  if (!activeScenes.length) activeScenes = [text.slice(0, 1200)];
  renderSceneEditor();

  const characters = extractCharacters(text);
  $('#charactersBox')?.remove();
  const characterHtml = characters.length ? `<div class="characters-box" id="charactersBox"><span>عناصر متوقعة في النص</span><div>${characters.map((name) => `<b>${escapeHtml(name)}</b>`).join('')}</div></div>` : '';
  if (characterHtml) $('#resultCard').insertAdjacentHTML('beforeend', characterHtml);

  $('#resultCard').hidden = false;
  $('#resultCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  const projects = getProjects();
  const project = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: text.split(/\n|[.!؟]/).find((line) => line.trim())?.trim().slice(0, 44) || 'مشروع بلا عنوان',
    format: selectedFormat,
    style: selectedStyle,
    scenes: activeScenes,
    source: text,
    createdAt: new Date().toISOString()
  };
  projects.unshift(project);
  saveProjects(projects.slice(0, 30));
  renderProjects();
  showToast('تم حفظ مشروعك في هذه الجلسة.');
});

$('#closeResult').addEventListener('click', () => { $('#resultCard').hidden = true; });

function renderProjects() {
  const projects = getProjects();
  $('#projectCount').textContent = `${projects.length} ${projects.length === 1 ? 'مشروع' : 'مشاريع'}`;
  const navCount = $('.nav-count');
  if (navCount) navCount.textContent = projects.length;
  if (!projects.length) return;
  const container = $('.empty-projects');
  container.className = 'project-grid';
  container.innerHTML = projects.map((project) => `
    <article class="project-card">
      <div class="project-cover"><span>${project.format.slice(0, 1)}</span><i>✦</i></div>
      <div class="project-card-body"><div class="project-card-meta"><span>${escapeHtml(project.format)}</span><time>${new Date(project.createdAt).toLocaleDateString('ar')}</time></div>
      <h3>${escapeHtml(project.title)}</h3><p>${escapeHtml(project.style)} · ${project.scenes.length} مشاهد</p>
      <div class="project-card-actions"><button type="button" class="open-project" data-id="${project.id}">فتح المشروع</button><button type="button" class="delete-project" data-id="${project.id}" aria-label="حذف المشروع">×</button></div></div>
    </article>`).join('');

  $$('.open-project').forEach((button) => button.addEventListener('click', () => {
    const project = projects.find((item) => item.id === button.dataset.id);
    if (!project) return;
    selectedFormat = project.format; selectedStyle = project.style; activeScenes = [...project.scenes];
    textInput.value = project.source; updateCount();
    $$('.format-option').forEach((option) => option.classList.toggle('selected', option.dataset.format === selectedFormat));
    $$('.style-option').forEach((option) => option.classList.toggle('selected', option.dataset.style === selectedStyle));
    renderSceneEditor();
    $('#resultCard').hidden = false;
    scrollToCreate();
  }));
  $$('.delete-project').forEach((button) => button.addEventListener('click', () => {
    saveProjects(projects.filter((project) => project.id !== button.dataset.id));
    renderProjects(); showToast('تم حذف المشروع.');
  }));
}

function addExportActions() {
  const card = $('#resultCard');
  if (!card || $('#exportActions')) return;
  card.insertAdjacentHTML('beforeend', `<div class="export-actions" id="exportActions"><button type="button" id="exportJson">تصدير المخطط JSON</button><button type="button" id="printStoryboard">طباعة / حفظ PDF</button></div>`);
  $('#exportJson').addEventListener('click', () => {
    const payload = { format: selectedFormat, style: selectedStyle, scenes: activeScenes, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob); link.download = 'hibr-storyboard.json'; link.click();
    URL.revokeObjectURL(link.href); showToast('تم تصدير المخطط.');
  });
  $('#printStoryboard').addEventListener('click', () => window.print());
}

const helpDialog = $('#helpDialog');
$('#helpBtn').addEventListener('click', () => helpDialog.showModal());
$('#closeHelp').addEventListener('click', () => helpDialog.close());
$('#dialogStart').addEventListener('click', () => { helpDialog.close(); scrollToCreate(); });
helpDialog.addEventListener('click', (event) => { if (event.target === helpDialog) helpDialog.close(); });

const originalGenerate = $('#generateBtn').onclick;
$('#generateBtn').addEventListener('click', addExportActions);
renderProjects();
