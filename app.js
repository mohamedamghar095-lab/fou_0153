const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const textInput = $('#storyText');
const fileInput = $('#fileInput');
const dropZone = $('#dropZone');
const toast = $('#toast');
let toastTimer;
let selectedFormat = 'مانغا';
let selectedStyle = 'حبر وظلال';

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function scrollToCreate() {
  $('#create').scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => textInput.focus({ preventScroll: true }), 450);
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
$('#browseBtn').addEventListener('click', (event) => {
  event.stopPropagation();
  fileInput.click();
});
dropZone.addEventListener('click', (event) => {
  if (!event.target.closest('button')) fileInput.click();
});
dropZone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInput.click(); }
});
fileInput.addEventListener('change', () => loadFile(fileInput.files?.[0]));
['dragenter', 'dragover'].forEach((name) => dropZone.addEventListener(name, (event) => {
  event.preventDefault();
  dropZone.classList.add('dragging');
}));
['dragleave', 'drop'].forEach((name) => dropZone.addEventListener(name, (event) => {
  event.preventDefault();
  dropZone.classList.remove('dragging');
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
  button.classList.add('selected');
  selectedFormat = button.dataset.format;
}));
$$('.style-option').forEach((button) => button.addEventListener('click', () => {
  $$('.style-option').forEach((option) => option.classList.remove('selected'));
  button.classList.add('selected');
  selectedStyle = button.dataset.style;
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
        chunks.push(buffer.trim());
        buffer = '';
      }
      buffer += sentence;
    });
    if (buffer.trim()) chunks.push(buffer.trim());
  }
  return chunks.slice(0, 8);
}
$('#generateBtn').addEventListener('click', () => {
  const text = textInput.value.trim();
  if (text.length < 30) {
    showToast('أضف 30 حرفاً على الأقل لنقترح مخططاً مناسباً.');
    textInput.focus();
    return;
  }
  const scenes = splitIntoScenes(text);
  $('#resultSummary').textContent = `صيغة ${selectedFormat} · طابع ${selectedStyle} · ${scenes.length} ${scenes.length === 1 ? 'مشهد مقترح' : 'مشاهد مقترحة'}`;
  $('#sceneList').innerHTML = scenes.map((scene, index) => `
    <article class="scene-item"><span>المشهد ${String(index + 1).padStart(2, '0')}</span><p>${escapeHtml(scene)}</p></article>`).join('');
  $('#resultCard').hidden = false;
  $('#resultCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
$('#closeResult').addEventListener('click', () => { $('#resultCard').hidden = true; });

const helpDialog = $('#helpDialog');
$('#helpBtn').addEventListener('click', () => helpDialog.showModal());
$('#closeHelp').addEventListener('click', () => helpDialog.close());
$('#dialogStart').addEventListener('click', () => { helpDialog.close(); scrollToCreate(); });
helpDialog.addEventListener('click', (event) => {
  if (event.target === helpDialog) helpDialog.close();
});
