// ===== Конфигурация =====
const API_URL = window.location.origin;

// ===== DOM элементы =====
const keywordInput = document.getElementById('keywordInput');
const searchBtn = document.getElementById('searchBtn');
const loadingIndicator = document.getElementById('loadingIndicator');
const errorMessage = document.getElementById('errorMessage');
const urlsSection = document.getElementById('urlsSection');
const urlsList = document.getElementById('urlsList');
const progressFill = document.querySelector('.progress-fill');
const progressText = document.getElementById('progressText');
const savedContentList = document.getElementById('savedContentList');
const selectedContent = document.getElementById('selectedContent');

// ===== Хранилище =====
let currentUrls = [];
let currentSelectedUrl = null;
let savedContents = [];

// ===== Загрузка сохранённого контента из LocalStorage =====
function loadSavedContents() {
    const stored = localStorage.getItem('deployment_contents');
    if (stored) {
        try {
            savedContents = JSON.parse(stored);
            renderSavedContentList();
        } catch (e) {
            console.error('Ошибка загрузки из LocalStorage:', e);
        }
    }
}

// ===== Сохранение контента в LocalStorage =====
function saveContentToLocalStorage(url, content, size, sizeHuman) {
    const newContent = {
        id: Date.now(),
        url,
        content,
        size,
        sizeHuman,
        timestamp: new Date().toLocaleString()
    };
    
    savedContents.unshift(newContent); // Добавляем в начало
    // Ограничиваем количество сохранённых элементов до 20
    if (savedContents.length > 20) {
        savedContents = savedContents.slice(0, 20);
    }
    
    localStorage.setItem('deployment_contents', JSON.stringify(savedContents));
    renderSavedContentList();
}

// ===== Отображение списка сохранённого контента =====
function renderSavedContentList() {
    if (savedContents.length === 0) {
        savedContentList.innerHTML = '<p style="color: #999;">Нет загруженного контента</p>';
        return;
    }
    
    savedContentList.innerHTML = savedContents.map(item => `
        <div class="saved-item" data-id="${item.id}">
            ${item.url.substring(0, 40)}...<br>
            <small>${item.sizeHuman} | ${item.timestamp}</small>
        </div>
    `).join('');
    
    // Добавляем обработчики
    document.querySelectorAll('.saved-item').forEach(el => {
        el.addEventListener('click', () => {
            const id = parseInt(el.dataset.id);
            const content = savedContents.find(c => c.id === id);
            if (content) {
                displaySelectedContent(content);
                // Визуальное выделение
                document.querySelectorAll('.saved-item').forEach(e => e.classList.remove('selected'));
                el.classList.add('selected');
            }
        });
    });
}

// ===== Отображение выбранного контента =====
function displaySelectedContent(content) {
    selectedContent.innerHTML = `
        <h3>📄 ${content.url}</h3>
        <p><strong>Размер:</strong> ${content.sizeHuman}</p>
        <p><strong>Дата загрузки:</strong> ${content.timestamp}</p>
        <pre><code>${escapeHtml(content.content.substring(0, 2000))}${content.content.length > 2000 ? '\n\n... (обрезано для отображения)' : ''}</code></pre>
    `;
}

// ===== Вспомогательная функция: экранирование HTML =====
function escapeHtml(str) {
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// ===== Показать ошибку =====
function showError(msg) {
    errorMessage.textContent = msg;
    errorMessage.classList.remove('hidden');
    setTimeout(() => {
        errorMessage.classList.add('hidden');
    }, 5000);
}

// ===== Обновление прогресса =====
function updateProgress(percent, loaded, total) {
    progressFill.style.width = `${percent}%`;
    progressFill.textContent = `${Math.round(percent)}%`;
    
    const loadedKB = (loaded / 1024).toFixed(1);
    const totalKB = (total / 1024).toFixed(1);
    progressText.textContent = `Загружено: ${loadedKB} KB / ${totalKB} KB (${Math.round(percent)}%)`;
}

// ===== Скачивание контента по URL (симуляция прогресса) =====
async function downloadContent(url) {
    try {
        // Сброс прогресса
        updateProgress(0, 0, 0);
        
        // Симуляция прогресса (так как fetch не поддерживает прогресс нативно)
        // Имитируем загрузку с прогрессом
        let progress = 0;
        const interval = setInterval(() => {
            if (progress < 90) {
                progress += 10;
                const loadedSim = (progress / 100) * 100000;
                updateProgress(progress, loadedSim, 100000);
            }
        }, 100);
        
        const response = await fetch(`${API_URL}/api/download`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        });
        
        clearInterval(interval);
        
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Ошибка загрузки');
        }
        
        const data = await response.json();
        
        // Завершаем прогресс
        updateProgress(100, data.size, data.size);
        
        // Сохраняем в LocalStorage
        saveContentToLocalStorage(data.url, data.content, data.size, data.sizeHuman);
        
        // Сброс прогресса через 2 секунды
        setTimeout(() => {
            updateProgress(0, 0, 0);
            progressText.textContent = 'Готово!';
            setTimeout(() => {
                progressText.textContent = '';
                progressFill.style.width = '0%';
                progressFill.textContent = '';
            }, 2000);
        }, 1000);
        
        return data;
        
    } catch (error) {
        showError(`Ошибка скачивания: ${error.message}`);
        updateProgress(0, 0, 0);
        throw error;
    }
}

// ===== Отображение списка URL =====
function renderUrlsList(urls) {
    if (!urls || urls.length === 0) {
        urlsList.innerHTML = '<p>Нет доступных URL для этого ключевого слова</p>';
        return;
    }
    
    urlsList.innerHTML = urls.map((url, index) => `
        <div class="url-item" data-url="${url}">
            ${url}
        </div>
    `).join('');
    
    // Добавляем обработчики
    document.querySelectorAll('.url-item').forEach(el => {
        el.addEventListener('click', async () => {
            const url = el.dataset.url;
            currentSelectedUrl = url;
            
            // Визуальное выделение
            document.querySelectorAll('.url-item').forEach(e => e.classList.remove('selected'));
            el.classList.add('selected');
            
            // Начинаем скачивание
            try {
                await downloadContent(url);
            } catch (e) {
                console.error(e);
            }
        });
    });
}

// ===== Поиск URL по ключевому слову =====
async function searchUrls(keyword) {
    loadingIndicator.classList.remove('hidden');
    errorMessage.classList.add('hidden');
    
    try {
        const response = await fetch(`${API_URL}/api/get-urls`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ keyword })
        });
        
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Ошибка поиска');
        }
        
        const data = await response.json();
        currentUrls = data.urls;
        
        // Показываем секцию с URL
        urlsSection.classList.remove('hidden');
        renderUrlsList(currentUrls);
        
    } catch (error) {
        showError(error.message);
        urlsSection.classList.add('hidden');
    } finally {
        loadingIndicator.classList.add('hidden');
    }
}

// ===== Загрузка списка ключевых слов для автодополнения =====
async function loadKeywordsList() {
    try {
        const response = await fetch(`${API_URL}/api/keywords`);
        const data = await response.json();
        
        const datalist = document.getElementById('keywordList');
        datalist.innerHTML = data.keywords.map(k => `<option value="${k}">`).join('');
    } catch (error) {
        console.error('Не удалось загрузить список ключевых слов');
    }
}

// ===== Обработчик поиска =====
searchBtn.addEventListener('click', () => {
    const keyword = keywordInput.value.trim();
    if (!keyword) {
        showError('Введите ключевое слово');
        return;
    }
    searchUrls(keyword);
});

// ===== Нажатие Enter =====
keywordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchBtn.click();
    }
});

// ===== Инициализация =====
loadSavedContents();
loadKeywordsList();