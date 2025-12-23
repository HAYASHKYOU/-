// Service Worker for 暗火纵生 PWA
const CACHE_NAME = 'ankahengsheng-v1';
const urlsToCache = [
  './',
  './index.html',
  './style.css',
  './main.js',
  './ink.js',
  './krss.js',
  './manifest.json',
  './audio/星が落ちる.mp3'
];

// 安装 Service Worker
self.addEventListener('install', function(event) {
  console.log('[SW] Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        console.log('[SW] Caching app shell');
        return cache.addAll(urlsToCache);
      })
      .then(function() {
        console.log('[SW] Install complete');
        return self.skipWaiting();
      })
  );
});

// 激活 Service Worker
self.addEventListener('activate', function(event) {
  console.log('[SW] Activating...');
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.map(function(cacheName) {
          if (cacheName !== CACHE_NAME) {
            console.log('[SW] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(function() {
      console.log('[SW] Activate complete');
      return self.clients.claim();
    })
  );
});

// 拦截网络请求
self.addEventListener('fetch', function(event) {
  event.respondWith(
    caches.match(event.request)
      .then(function(response) {
        // 缓存命中，返回缓存
        if (response) {
          return response;
        }

        // 没有缓存，发起网络请求
        return fetch(event.request).then(function(response) {
          // 检查是否是有效响应
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // 克隆响应（因为响应流只能读取一次）
          var responseToCache = response.clone();

          // 将新资源加入缓存
          caches.open(CACHE_NAME)
            .then(function(cache) {
              cache.put(event.request, responseToCache);
            });

          return response;
        });
      })
      .catch(function() {
        // 离线时返回缓存的首页
        return caches.match('./index.html');
      })
  );
});

// 监听消息（用于更新缓存）
self.addEventListener('message', function(event) {
  if (event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});

