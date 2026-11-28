# 🚀 Hackathon Full-Stack Starter (React + Node/Express + MongoDB)

Hakaton uchun maxsus tayyorlangan, darhol ishga tushirish va **Vercel** (Frontend) hamda **Render** (Backend) platformalariga bir necha daqiqada deploy qilishga moslashtirilgan shablon.

---

## ⚡ Tezkor Boshlash (30 soniyada)

### 1. Kutubxonalarni o'rnatish:
Loyiha ildiz (root) papkasida:
```bash
npm run install:all
```
*(yoki alohida `cd server && npm install` va `cd ../client && npm install`)*

### 2. Loyihani ishga tushirish:
Ikkala tomonni parallel yurgizish:
- **Backend (Server):**
  ```bash
  npm run server
  ```
  *(Server `http://localhost:5000` portida ishga tushadi)*
- **Frontend (Client):**
  ```bash
  npm run client
  ```
  *(Frontend `http://localhost:5173` portida ochiladi)*

---

## 🛡️ Hakaton Himoyasi: In-Memory Fallback
Hakatonlarda ko'p uchraydigan muammo — MongoDB Atlas ulanishi sekinligi yoki internet uzilishi.
Ushbu shablonda **MongoDB ulanmagan bo'lsa ham loyiha va demo to'xtab qolmaydi**! Controller avtomatik ravishda xotiradagi (In-Memory) ma'lumotlar bilan ishlayveradi va hakamlar oldida demo 100% ishlaydi.

---

## ☁️ 1. Render'ga Backend Deploy Qilish (5 daqiqa)

1. GitHub'ga loyihangizni push qiling.
2. [Render.com](https://render.com) ga kiring -> **New +** -> **Web Service**.
3. GitHub repozitoriyangizni tanlang.
4. Quyidagi parametrlarni kiriting:
   - **Name:** `hackathon-api` (yoki o'zingiz xohlagan nom)
   - **Root Directory:** `server`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node src/index.js`
   - **Instance Type:** `Free`
5. **Environment Variables** bo'limida qo'shing:
   - `NODE_ENV`: `production`
   - `PORT`: `10000`
   - `MONGODB_URI`: *MongoDB Atlas ulanish kodingiz* (masalan, `mongodb+srv://...`)
   - `CLIENT_URL`: `*` (yoki Vercel frontend domeningiz)
6. **Deploy Web Service** tugmasini bosing!
   - Sizga quyidagicha URL beriladi: `https://hackathon-api.onrender.com`
   - Health check: `https://hackathon-api.onrender.com/api/health`

---

## ⚡ 2. Vercel'ga Frontend Deploy Qilish (2 daqiqa)

1. [Vercel.com](https://vercel.com) ga kiring -> **Add New...** -> **Project**.
2. GitHub repozitoriyangizni import qiling.
3. Sozlamalarda:
   - **Root Directory:** `client` ni tanlang (Edit tugmasi orqali).
   - **Framework Preset:** `Vite` (avtomatik aniqlanadi).
4. **Environment Variables** bo'limida:
   - `VITE_API_URL` = `https://sizning-render-backend.onrender.com/api`
5. **Deploy** tugmasini bosing!
6. *Eslatma:* `client/vercel.json` faylida SPA routing (`/* -> index.html`) oldindan sozlangan, sahifani yangilaganda 404 xatosi chiqmaydi.

---

## 🍃 MongoDB Atlas Sozlash (Muhim!)
1. [MongoDB Atlas](https://www.mongodb.com/atlas) ga kiring va bepul M0 klaster yarating.
2. **Database Access** bo'limida yangi foydalanuvchi (username/password) yarating.
3. ⚠️ **ENG MUHIM QADAM:** **Network Access** bo'limiga kiring:
   - **Add IP Address** -> **Allow Access from Anywhere** (`0.0.0.0/0`) ni tanlang!
   - Aks holda Render backend MongoDB ga ulanolmay qoladi.
4. **Database** -> **Connect** -> **Drivers** bo'limidan Connection String nusxalang va `.env` dagi `MONGODB_URI` ga qo'ying.

---

## 📁 Papkalar Strukturasi

```text
hackathon-starter/
├── server/
│   ├── src/
│   │   ├── config/db.js           # Mongoose ulanishi
│   │   ├── models/Item.js          # Mongoose Model
│   │   ├── controllers/itemController.js # CRUD va In-Memory fallback
│   │   ├── routes/itemRoutes.js    # Express route'lari
│   │   └── index.js                # Server kirish nuqtasi, CORS, Healthcheck
│   ├── render.yaml                 # Render Blueprint konfiguratsiyasi
│   ├── .env.example
│   └── package.json
├── client/
│   ├── src/
│   │   ├── services/api.js         # Axios mijoz va endpointlar
│   │   ├── App.jsx                 # Asosiy demo UI komponenti
│   │   ├── index.css               # Glassmorphism dizayn & uslublar
│   │   └── main.jsx
│   ├── vercel.json                 # Vercel SPA router rewrite
│   ├── .env.example
│   └── package.json
└── package.json                    # Monorepo qulaylik buyruqlari
```

Omad tilaymiz! Hakaton g'olibi bo'ling! 🏆
