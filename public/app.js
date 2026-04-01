const fileList = document.getElementById('file-list');
const breadcrumb = document.getElementById('breadcrumb');
const toast = document.getElementById('toast');
const fileInput = document.getElementById('file-input');
const searchInput = document.getElementById('search-input');
const contentArea = document.querySelector('.content-area');

// Sidebar/Storage/Paste
const storageLabel = document.getElementById('storage-label');
const storageProgress = document.getElementById('storage-progress');
const btnFiles = document.getElementById('btn-files');
const btnRecent = document.getElementById('btn-recent');
const btnStarred = document.getElementById('btn-starred');
const pasteBar = document.getElementById('paste-bar');
const pasteMsg = document.getElementById('paste-msg');
const btnPasteHere = document.getElementById('btn-paste-here');
const btnCancelPaste = document.getElementById('btn-cancel-paste');

// Context Menu
const contextMenu = document.getElementById('context-menu');
let activeContextItem = null;

// Preview Modal Elements
const previewModal = document.getElementById('preview-modal');
const previewImg = document.getElementById('preview-img');
const previewTextContainer = document.getElementById('preview-text-container');
const previewText = document.getElementById('preview-text');
const previewCaption = document.getElementById('preview-caption');
const closeModal = document.querySelector('.close-modal');

// Actions
const btnUpload = document.getElementById('btn-upload');
const btnNewFolder = document.getElementById('btn-new-folder');

// Sorting
const sortName = document.getElementById('sort-name');
const sortDate = document.getElementById('sort-date');
const sortSize = document.getElementById('sort-size');

let currentPath = '/';
let allFiles = []; // Cache
let currentFilter = '';
let currentSort = { key: 'name', asc: true };
let currentView = 'files';

let starredPaths = JSON.parse(localStorage.getItem('starred_files') || '[]');
let clipboard = { source: null, mode: null };

function normalizePath(href) {
    let path = href;
    if (path.startsWith('http')) { try { path = new URL(path).pathname; } catch(e) {} }
    if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
    return decodeURIComponent(path);
}

async function fetchFiles(path = '/') {
    currentPath = path;
    // Don't wipe the list entirely for smoother transitions
    // fileList.innerHTML = `<div class="loading-spinner"><i class="fas fa-circle-notch fa-spin"></i><span>正在获取文件列表...</span></div>`;
    
    try {
        const response = await fetch(path, { method: 'PROPFIND', headers: { 'Depth': '1', 'Content-Type': 'application/xml; charset="utf-8"' } });
        if (!response.ok) throw new Error('无法连接到服务器');
        const xmlText = await response.text();
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
        const responses = Array.from(xmlDoc.getElementsByTagNameNS('*', 'response'));
        
        // Always try to update quota when we enter a folder
        updateQuota();

        allFiles = responses.slice(1).map(parseWebDAVResponse);
        applyAndRender();
        updateBreadcrumb(path);
    } catch (error) {
        showToast('错误: ' + error.message);
        fileList.innerHTML = `<div class="error-msg" onclick="fetchFiles('${path}')" style="text-align:center; padding: 40px; color: var(--accent-color); cursor: pointer;">获取失败，点击重试</div>`;
    }
}

function parseWebDAVResponse(res) {
    const rawHref = res.getElementsByTagNameNS('*', 'href')[0].textContent;
    const href = normalizePath(rawHref);
    const propstat = res.getElementsByTagNameNS('*', 'propstat')[0];
    const prop = propstat.getElementsByTagNameNS('*', 'prop')[0];
    const displayName = prop.getElementsByTagNameNS('*', 'displayname')[0]?.textContent || href.split('/').filter(Boolean).pop();
    const isCollection = prop.getElementsByTagNameNS('*', 'resourcetype')[0].getElementsByTagNameNS('*', 'collection').length > 0;
    const lastModified = prop.getElementsByTagNameNS('*', 'getlastmodified')[0]?.textContent || '';
    const contentLength = prop.getElementsByTagNameNS('*', 'getcontentlength')[0]?.textContent || '0';
    return {
        href: isCollection ? href + '/' : href,
        name: displayName,
        isCollection,
        lastModified: lastModified ? new Date(lastModified) : new Date(0),
        size: parseInt(contentLength),
        icon: isCollection ? 'fa-folder' : getFileIcon(displayName),
        isStarred: starredPaths.includes(href)
    };
}

async function updateQuota() {
    try {
        const resp = await fetch('/api/storage');
        const data = await resp.json();
        if (data.used !== undefined) {
            const percent = Math.round((data.used / data.total) * 100);
            storageLabel.textContent = `已用 ${formatBytes(data.used)} / 共 ${formatBytes(data.total)}`;
            storageProgress.style.width = percent + '%';
        }
    } catch (e) {
        storageLabel.textContent = '无法获取存储状态';
    }
}

function applyAndRender() {
    let data = [...allFiles];
    if (currentView === 'starred') data = data.filter(f => f.isStarred);
    else if (currentView === 'recent') data.sort((a, b) => b.lastModified - a.lastModified);
    if (currentFilter) data = data.filter(f => f.name.toLowerCase().includes(currentFilter.toLowerCase()));
    if (currentView === 'files') {
        data.sort((a, b) => {
            let valA = a[currentSort.key], valB = b[currentSort.key];
            if (currentSort.key === 'name') { valA = valA.toLowerCase(); valB = valB.toLowerCase(); }
            if (valA < valB) return currentSort.asc ? -1 : 1;
            if (valA > valB) return currentSort.asc ? 1 : -1;
            return 0;
        });
    }
    renderFiles(data);
}

function renderFiles(files) {
    fileList.innerHTML = '';
    if (files.length === 0) { 
        fileList.innerHTML = `<div class="empty-state" style="text-align:center; padding: 40px; color: var(--text-secondary);">无文件项目</div>`; 
        return; 
    }

    files.forEach((file, index) => {
        const row = document.createElement('div');
        row.className = 'file-row';
        row.style.animationDelay = `${index * 0.05}s`;
        
        row.addEventListener('click', () => {
            if (file.isCollection) fetchFiles(file.href);
            else if (isImage(file.name)) openPreview(file, 'image');
            else if (isTextFile(file.name)) openPreview(file, 'text');
            else window.open(file.href, '_blank');
        });
        row.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); showContextMenu(e, file); });
        row.innerHTML = `<div class="file-name"><i class="fas ${file.icon}"></i><span>${file.name}</span></div><div class="file-date">${formatDate(file.lastModified)}</div><div class="file-size">${file.isCollection ? '--' : formatBytes(file.size)}</div><div class="file-actions"><button class="icon-btn star-btn ${file.isStarred ? 'active' : ''}" onclick="toggleStar(event, '${file.href}')" title="收藏"><i class="fa${file.isStarred ? 's' : 'r'} fa-star"></i></button></div>`;
        fileList.appendChild(row);
    });
}

// Logic - Preview
function isImage(f) { return /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(f); }
function isTextFile(f) { return true; } // Unified preview enabled as per previous request

async function openPreview(file, type) {
    previewImg.classList.add('hidden');
    previewTextContainer.classList.add('hidden');
    previewModal.classList.remove('hidden');
    previewCaption.textContent = file.name;

    if (type === 'image') {
        previewImg.src = file.href;
        previewImg.classList.remove('hidden');
    } else {
        const MAX_SIZE = 512 * 1024;
        if (file.size > MAX_SIZE) {
            previewText.textContent = `文件过大，请下载查看。`;
            previewTextContainer.classList.remove('hidden');
            return;
        }
        previewText.textContent = '正在读取...';
        previewTextContainer.classList.remove('hidden');
        try {
            const resp = await fetch(file.href);
            previewText.textContent = await resp.text();
        } catch (e) {
            previewText.textContent = '无法读取。';
        }
    }
}

closeModal.onclick = () => { previewModal.classList.add('hidden'); previewImg.src = ''; };
window.onclick = (e) => { if (e.target == previewModal) { previewModal.classList.add('hidden'); previewImg.src = ''; } };

async function renameItem(file) {
    const newName = prompt('新名称:', file.name);
    if (!newName || newName === file.name) return;
    const parentPath = currentPath.endsWith('/') ? currentPath : currentPath + '/';
    const destPath = parentPath + encodeURIComponent(newName) + (file.isCollection ? '/' : '');
    try {
        const resp = await fetch(file.href, { method: 'MOVE', headers: { 'Destination': destPath } });
        if (resp.ok) fetchFiles(currentPath);
    } catch (e) {}
}

function copyOrMove(file, mode) {
    clipboard = { source: file, mode };
    pasteMsg.textContent = `已定位: ${file.name}`;
    pasteBar.classList.remove('hidden');
}

async function pasteItem() {
    if (!clipboard.source) return;
    const destBase = currentPath.endsWith('/') ? currentPath : currentPath + '/';
    const destPath = destBase + encodeURIComponent(clipboard.source.name) + (clipboard.source.isCollection ? '/' : '');
    try {
        const method = clipboard.mode === 'move' ? 'MOVE' : 'COPY';
        const resp = await fetch(clipboard.source.href, { method: method, headers: { 'Destination': destPath } });
        if (resp.ok) {
            clipboard = { source: null, mode: null };
            pasteBar.classList.add('hidden');
            fetchFiles(currentPath);
        }
    } catch (e) {}
}

function downloadItem(file) {
    const a = document.createElement('a'); a.href = file.href; a.download = file.name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

function showContextMenu(e, file) {
    activeContextItem = file;
    contextMenu.style.left = e.pageX + 'px';
    contextMenu.style.top = e.pageY + 'px';
    contextMenu.classList.remove('hidden');
}
window.addEventListener('click', () => contextMenu.classList.add('hidden'));

document.getElementById('ctx-open').onclick = () => {
    if (activeContextItem.isCollection) fetchFiles(activeContextItem.href);
    else if (isImage(activeContextItem.name)) openPreview(activeContextItem, 'image');
    else openPreview(activeContextItem, 'text');
};
document.getElementById('ctx-download').onclick = () => downloadItem(activeContextItem);
document.getElementById('ctx-rename').onclick = () => renameItem(activeContextItem);
document.getElementById('ctx-copy').onclick = () => copyOrMove(activeContextItem, 'copy');
document.getElementById('ctx-move').onclick = () => copyOrMove(activeContextItem, 'move');
document.getElementById('ctx-star').onclick = (e) => toggleStar(e, activeContextItem.href);
document.getElementById('ctx-delete').onclick = (e) => deleteItem(e, activeContextItem.href);

btnPasteHere.onclick = pasteItem;
btnCancelPaste.onclick = () => { clipboard = { source: null, mode: null }; pasteBar.classList.add('hidden'); };

function toggleStar(e, path) {
    if (e) e.stopPropagation();
    const cleanPath = normalizePath(path);
    if (starredPaths.includes(cleanPath)) starredPaths = starredPaths.filter(p => p !== cleanPath);
    else starredPaths.push(cleanPath);
    localStorage.setItem('starred_files', JSON.stringify(starredPaths));
    fetchFiles(currentPath);
}

function switchView(view) {
    currentView = view;
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    if (view === 'files') btnFiles.classList.add('active');
    if (view === 'recent') btnRecent.classList.add('active');
    if (view === 'starred') btnStarred.classList.add('active');
    applyAndRender();
}

btnFiles.onclick = () => switchView('files');
btnRecent.onclick = () => switchView('recent');
btnStarred.onclick = () => switchView('starred');

async function uploadFiles(files) {
    if (!files || files.length === 0) return;
    const basePath = currentPath.endsWith('/') ? currentPath : currentPath + '/';
    for (let file of files) {
        const fullPath = basePath + encodeURIComponent(file.name);
        showToast(`正在上传 ${file.name}...`);
        try {
            await fetch(fullPath, { method: 'PUT', body: file });
        } catch (e) {}
    }
    showToast('上传完成');
    fetchFiles(currentPath);
}

async function createFolder() {
    const name = prompt('名称:');
    if (!name) return;
    const basePath = currentPath.endsWith('/') ? currentPath : currentPath + '/';
    try {
        const resp = await fetch(basePath + encodeURIComponent(name) + '/', { method: 'MKCOL' });
        if (resp.ok) fetchFiles(currentPath);
    } catch (e) {}
}

async function deleteItem(e, href) {
    if (e) e.stopPropagation();
    if (!confirm('确定删除？')) return;
    try {
        const resp = await fetch(href, { method: 'DELETE' });
        if (resp.ok) fetchFiles(currentPath);
    } catch (e) {}
}

function updateBreadcrumb(path) {
    const cleanPath = normalizePath(path);
    const parts = cleanPath.split('/').filter(Boolean);
    breadcrumb.innerHTML = `<span onclick="fetchFiles('/')" style="cursor:pointer">主页</span>`;
    let bp = '';
    parts.forEach((part, idx) => {
        bp += '/' + part;
        const s = document.createElement('span');
        const isLast = (idx === parts.length - 1) && !path.endsWith('/');
        s.innerHTML = ` <i class="fas fa-chevron-right"></i> ${decodeURIComponent(part)}`;
        if (!isLast) { s.onclick = () => fetchFiles(bp + '/'); s.style.cursor = 'pointer'; }
        breadcrumb.appendChild(s);
    });
}

function getFileIcon(f) {
    const ext = f.split('.').pop().toLowerCase();
    const map = { 'pdf': 'fa-file-pdf', 'doc': 'fa-file-word', 'docx': 'fa-file-word', 'xls': 'fa-file-excel', 'xlsx': 'fa-file-excel', 'jpg': 'fa-file-image', 'png': 'fa-file-image', 'zip': 'fa-file-archive', 'mp4': 'fa-file-video', 'mp3': 'fa-file-audio' };
    return map[ext] || 'fa-file';
}
function formatBytes(b) { if (b === 0) return '0 B'; const k = 1024, i = Math.floor(Math.log(b)/Math.log(k)); return (b/Math.pow(k,i)).toFixed(1)+' '+['B','KB','MB','GB','TB'][i]; }
function formatDate(d) { return (!d || d.getTime() === 0) ? '-' : d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); }

searchInput.oninput = (e) => { currentFilter = e.target.value; applyAndRender(); };
const hs = (k) => { if (currentSort.key === k) currentSort.asc = !currentSort.asc; else { currentSort.key = k; currentSort.asc = true; } applyAndRender(); };
sortName.onclick = () => hs('name');
sortDate.onclick = () => hs('lastModified');
sortSize.onclick = () => hs('size');
if (btnUpload) btnUpload.onclick = () => fileInput.click();
if (fileInput) fileInput.onchange = (e) => uploadFiles(e.target.files);
if (btnNewFolder) btnNewFolder.onclick = createFolder;
function showToast(m) { toast.textContent = m; toast.classList.add('show'); toast.classList.remove('hidden'); setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.classList.add('hidden'), 300); }, 3000); }

fetchFiles();
updateQuota();
