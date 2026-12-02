# OutDoor(Toa)蓁楠不流翰 - 親子戶外 Vlog 網站

一個專為親子戶外頻道打造的靜態網站，具備 Outdoor 風格設計、響應式佈局、互動式地圖、裝備資料庫等功能。

## 🌲 專案特色

- **Outdoor 設計語言**：大地色系、紙質感、手寫字體、膠片顆粒質感
- **響應式設計**：Mobile-first，支援手機、平板、桌機
- **零後端**：純靜態檔案，可部署到 GitHub Pages / Netlify / Vercel / Cloudflare Pages
- **資料驅動**：所有內容透過 JSON 檔案管理，不需修改程式碼即可更新
- **互動式地圖**：Leaflet 地圖標記所有景點，點擊查看影片連結
- **裝備資料庫**：完整的裝備分類、篩選、排序、優缺點比較
- **無障礙設計**：符合 WCAG 2.1 AA 標準
- **PWA 就緒**：離線快取、安裝到主畫面、推播通知架構

## 📁 專案結構

```
outdoor-vlog/
├── index.html              # 首頁
├── video.html              # 影片詳情頁
├── series.html             # 系列影片頁
├── gear.html               # 裝備清單頁
├── manifest.json           # PWA 設定
├── assets/
│   ├── css/
│   │   ├── main.css        # 主樣式 (設計系統、佈局、元件)
│   │   └── components.css  # 頁面專用元件樣式
│   ├── js/
│   │   ├── app.js          # 主應用 (資料載入、頁面渲染、路由)
│   │   ├── map.js          # 地圖模組 (Leaflet)
│   │   └── components.js   # 共用 UI 元件 (導航、懶加載、動畫等)
│   ├── images/
│   │   ├── favicon.svg
│   │   ├── icon-192.png    # 需自行生成
│   │   └── icon-512.png    # 需自行生成
│   └── fonts/              # 手寫字體 (可選，預設用 Google Fonts)
├── data/
│   ├── videos.json         # 影片資料
│   ├── series.json         # 系列資料
│   └── gear.json           # 裝備資料
└── README.md
```

## 🚀 快速開始

### 1. 複製專案
```bash
cd /home/humor/outdoor-vlog
```

### 2. 本地預覽
```bash
# Python 3
python -m http.server 8000

# Node.js
npx serve .

# PHP
php -S localhost:8000
```
開啟 `http://localhost:8000`

### 3. 部署

#### GitHub Pages
1. 推送到 GitHub repository
2. Settings → Pages → Source: Deploy from branch → main / root
3. 幾分鐘後在 `https://username.github.io/repo-name/` 可見

#### Netlify
```bash
# 拖拉資料夾到 netlify.com/drop
# 或連結 GitHub 自動部署
```

#### Vercel
```bash
npx vercel deploy
```

#### Cloudflare Pages
連結 GitHub repository，建置指令留空，輸出目錄 `/`

## 📝 內容管理

所有內容透過 `data/` 目錄下的 JSON 檔案管理：

### 更新影片 (`data/videos.json`)
```json
{
  "videos": [
    {
      "id": "unique-id",
      "title": "影片標題",
      "description": "影片描述...",
      "thumbnail": "https://img.youtube.com/vi/VIDEO_ID/maxresdefault.jpg",
      "youtubeId": "VIDEO_ID",
      "duration": "11:11",
      "publishedAt": "2025-01-15",
      "views": 15,
      "series": "camping-diary",
      "location": {
        "name": "地點名稱",
        "address": "完整地址",
        "lat": 24.1234,
        "lng": 120.5678,
        "tags": ["標籤1", "標籤2"]
      },
      "chapters": [
        {"time": "0:00", "title": "章節標題"}
      ],
      "gear": ["gear-id-1", "gear-id-2"],
      "highlights": ["亮點1", "亮點2"]
    }
  ]
}
```

### 更新系列 (`data/series.json`)
```json
{
  "series": [
    {
      "id": "series-id",
      "title": "系列標題",
      "description": "系列描述",
      "coverImage": "https://.../cover.jpg",
      "color": "#8FBC8F",
      "icon": "🏕️",
      "publishDay": "週三",
      "videoCount": 8,
      "totalViews": 1200,
      "playlistUrl": "https://youtube.com/playlist?list=..."
    }
  ]
}
```

### 更新裝備 (`data/gear.json`)
```json
{
  "gear": [
    {
      "id": "gear-id",
      "name": "裝備名稱",
      "category": "分類",
      "price": 8500,
      "currency": "TWD",
      "rating": 4.5,
      "pros": ["優點1", "優點2"],
      "cons": ["缺點1", "缺點2"],
      "bestFor": "適合場景",
      "image": "https://.../gear.jpg",
      "buyLinks": {
        "shopee": "https://...",
        "official": "https://..."
      },
      "relatedVideos": ["video-id-1"]
    }
  ]
}
```

## 🎨 自訂設計

### 修改色系
編輯 `assets/css/main.css` 的 `:root` 區塊：
```css
:root {
  --color-forest: #2D4A3A;      // 主色 - 深森林綠
  --color-forest-light: #3D5A40; // 主色亮
  --color-moss: #8FBC8F;         // 強調色 - 苔蘚綠
  --color-sand: #E8DCC8;         // 背景色 - 沙色
  --color-clay: #C47A5C;         // 警示/次要 - 陶土色
}
```

### 修改字體
```css
--font-sans: 'Noto Sans TC', sans-serif;  // 主字體
--font-hand: 'Patrick Hand', cursive;      // 手寫標題字體
```

### 深色模式
預設支援 `prefers-color-scheme: dark`，可在 `:root` 內的 `@media` 區塊調整。

## 🗺️ 地圖功能

首頁地圖自動從 `videos.json` 的 `location.lat/lng` 讀取標記點。

### 自訂地圖樣式
編輯 `assets/js/map.js` 的 tile layer：
```javascript
// 更換為其他地圖圖磚
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {...})
```

### 聚焦特定地點
```javascript
MapModule.focusOn(24.1855, 120.6153, 15);
```

## 🔧 進階功能

### Newsletter 表單
目前使用 Formspree demo 模式。實際部署請：
1. 註冊 [Formspree](https://formspree.io/)
2. 建立表單取得 `form-id`
3. 修改 `index.html` 的 form action：
```html
<form action="https://formspree.io/f/YOUR_FORM_ID" method="POST">
```

### Analytics
在 `index.html` `<head>` 加入：
```html
<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-XXXXXXXXXX');</script>
```

### 搜尋功能 (可選)
整合 [Pagefind](https://pagefind.app/) 靜態搜尋：
```bash
npx pagefind --site .
```

## 📱 PWA 設定

1. 生成圖示：
```bash
cd assets/images
convert favicon.svg -resize 192x192 icon-192.png
convert favicon.svg -resize 512x512 icon-512.png
```

2. 註冊 Service Worker (已在 `app.js` 預留架構)

## ♿ 無障礙檢查清單

- [x] 語意化 HTML5
- [x] ARIA 標籤完整
- [x] 鍵盤導航支援
- [x] 焦點指示器可見
- [x] 色彩對比度符合 AA
- [x] 圖片有 alt 文字
- [x] 影片有標題屬性
- [x] Skip link 導航
- [x] 減少動畫偏好支援

## 🧪 開發指令

```bash
# 檢查 HTML
npx htmlhint *.html

# 檢查 CSS
npx stylelint assets/css/*.css

# 檢查 JS
npx eslint assets/js/*.js

# 格式化
npx prettier --write "**/*.{html,css,js,json,md}"
```

## 📄 授權

MIT License - 可自由使用、修改、散布。

## 🤝 貢獻

歡迎 Issue 與 PR！

---

**OutDoor(Toa)蓁楠不流翰** — 寶寶帶路，玩透台灣 🏕️