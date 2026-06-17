const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ===== Хранилище данных (сервер) =====
// Список ключевых слов и соответствующих URL
const keywordUrls = {
    'javascript': [
        'https://jsonplaceholder.typicode.com/posts/1',
        'https://jsonplaceholder.typicode.com/posts/2',
        'https://jsonplaceholder.typicode.com/posts/3'
    ],
    'nodejs': [
        'https://jsonplaceholder.typicode.com/comments/1',
        'https://jsonplaceholder.typicode.com/comments/2',
        'https://jsonplaceholder.typicode.com/comments/3'
    ],
    'react': [
        'https://jsonplaceholder.typicode.com/todos/1',
        'https://jsonplaceholder.typicode.com/todos/2',
        'https://jsonplaceholder.typicode.com/todos/3'
    ],
    'vue': [
        'https://jsonplaceholder.typicode.com/users/1',
        'https://jsonplaceholder.typicode.com/users/2',
        'https://jsonplaceholder.typicode.com/users/3'
    ],
    'angular': [
        'https://jsonplaceholder.typicode.com/albums/1',
        'https://jsonplaceholder.typicode.com/albums/2',
        'https://jsonplaceholder.typicode.com/albums/3'
    ]
};

// ===== API Эндпоинты =====

// 1. Получить список URL по ключевому слову
app.post('/api/get-urls', (req, res) => {
    const { keyword } = req.body;
    
    if (!keyword) {
        return res.status(400).json({ error: 'Ключевое слово не указано' });
    }
    
    const urls = keywordUrls[keyword.toLowerCase()];
    
    if (!urls || urls.length === 0) {
        return res.status(404).json({ error: 'По вашему запросу ничего не найдено' });
    }
    
    res.json({ keyword, urls });
});

// 2. Скачать контент по URL (с прогрессом и размером)
app.post('/api/download', async (req, res) => {
    const { url } = req.body;
    
    if (!url) {
        return res.status(400).json({ error: 'URL не указан' });
    }
    
    try {
        const fetch = await import('node-fetch').then(mod => mod.default);
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Ошибка HTTP: ${response.status}`);
        }
        
        const content = await response.text();
        const size = content.length;
        
        // Имитация прогресса загрузки (для демонстрации)
        // В реальном API прогресс можно отслеживать через stream
        
        res.json({
            url,
            content,
            size,
            sizeHuman: formatBytes(size),
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        res.status(500).json({ error: `Ошибка загрузки: ${error.message}` });
    }
});

// 3. Получить список всех доступных ключевых слов
app.get('/api/keywords', (req, res) => {
    res.json({ keywords: Object.keys(keywordUrls) });
});

// Форматирование байт в читаемый вид
function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Запуск сервера
app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});