# 🚛 LogiFlow Pro — Milliy Smart Logistika va Transport Platformasi

> **Algoritm Hackathon / Code Masters Musobaqasi Loyihasi**  
> **Yo'nalish:** Logistics & Mobility (Transport va logistika)  
> **Muallif:** Ne'matulloh Mansurov  
> **Jonli Ilova (Vercel):** [https://hackaton-project1-woad.vercel.app/](https://hackaton-project1-woad.vercel.app/)  
> **Backend API (Render):** [https://hackaton-project1.onrender.com/](https://hackaton-project1.onrender.com/)  
> **GitHub Repozitoriy:** [https://github.com/mansurvv710/hackaton-project1](https://github.com/mansurvv710/hackaton-project1)  

---

## 🎯 1. Loyihaning Maqsadi va Dolzarbligi

### ❓ Qaysi muammo hal qilinadi?
O'zbekistonda ichki va xalqaro yuk tashish sohasida quyidagi asosiy muammolar mavjud:
1. **Transport vositalarining me'yoridan ortiq yuklanishi (Overload):** Haydovchilar yoki dispetcherlar ko'proq daromad olish maqsadida mashinalarga ruxsat etilgan sig'imdan ortiqcha yuk ortadi. Bu esa yo'llarning muddatidan oldin yaroqsiz holga kelishiga, texnik buzilishlarga va jiddiy yo'l-transport hodisalariga sabab bo'ladi.
2. **Yuklarning nazoratsizligi:** Jo'natuvchilar va qabul qiluvchilar yuk qayerdaligini, qaysi transportda ketayotganini va yetib borish vaqtini aniq bilishmaydi.
3. **Samarasiz marshrutlar va yoqilg'i isrofi:** Optimal marshrut hisoblanmagani sababli korxonalar ortiqcha yoqilg'i xarajatlariga uchraydi.

### 👥 Kim uchun?
- **Logistika va kuryerlik kompaniyalari:** O'z transport parkini va yuklarni yagona markazdan boshqarish uchun.
- **Dispetcherlar va logistika menejerlari:** Yuklarni transport vositalariga qonuniy va xavfsiz taqsimlash uchun.
- **Haydovchilar:** O'zlariga biriktirilgan yuklarni ko'rish va statuslarni real vaqtda belgilash uchun.

### 💡 Ilova uni qanday hal qiladi?
- **Sohaga xos qat'iy biznes qoida (Vehicle Overload Prevention):** Har bir transport vositasining qat'iy maksimal yuk ko'tarish me'yori (`maxCapacityKg`) mavjud. Tizim me'yordan ortiq yuk ortishga aslo ruxsat bermaydi va server darhol bloklaydi.
- **2 ta o'zaro bog'langan ma'lumotlar modeli:** `Shipment` (Yuk jo'natmasi) va `Vehicle` (Transport vositasi) relational bog'langan. Har bir yuk aniq bir mashinaga biriktiriladi.
- **Google OAuth Autentifikatsiyasi:** Tizimga xavfsiz va qulay Google hisobi orqali kirish imkoniyati.
- **Sun'iy Intellekt (AI) Marshrut Optimizatori:** Shaharlararo optimal masofani, yoqilg'i (dizel) sarfini va yetkazish vaqtini hisoblab beruvchi aqlli modul.

---

## 🏛️ 2. Arxitektura va Bog'langan Ma'lumotlar Modellari

Loyiha **MongoDB** bazasida 2 ta bog'langan obyektdan tashkil topgan:

```mermaid
erDiagram
    Vehicle ||--o{ Shipment : "yuklarni tashiydi (vehicleId)"
    Vehicle {
        ObjectId _id PK
        string driverName "Haydovchi ismi"
        string phone "Telefon raqami"
        string vehicleType "Fura (20t) / Isuzu (5t) / Gazel (1.5t)"
        string plateNumber "Davlat raqami"
        number maxCapacityKg "Maksimal yuk ko'tarish sig'imi (kg)"
        number currentWeightKg "Hozirgi yuklangan vazn (kg)"
        string status "Bo'sh / Yuklanmoqda / Yo'lda"
        string assignedRoute "Marshrut"
    }
    Shipment {
        ObjectId _id PK
        ObjectId vehicleId FK "Vehicle modeliga havola"
        string trackingNumber "TRK-XXXXX unikal raqam"
        string senderName "Jo'natuvchi"
        string receiverName "Qabul qiluvchi"
        string originCity "Jo'nash shahri"
        string destinationCity "Yetkazish shahri"
        number weightKg "Yuk og'irligi (kg)"
        string cargoType "Yuk turi (Standart / Sovutgichli / Xavfli)"
        string status "Qabul qilindi / Yuklanmoqda / Yo'lda / Yetkazildi"
        number price "Yetkazish narxi (>= 0)"
    }
```

---

## ⚡ 3. Sohaga Xos Qat'iy Biznes Qoidalar (Business Logic)

1. **Transportning me'yoridan ortiq yuklanishini taqiqlash (`Vehicle Overload Prevention`):**
   - Agar biriktirilayotgan yuk transportning mavjud bo'sh joyidan katta bo'lsa (`weightKg > maxCapacityKg - currentWeightKg`), server yukni qabul qilishni rad etadi.
   - Server darhol **HTTP 400 Bad Request** va quyidagicha tushunarli JSON xato xabarini qaytaradi:
     ```json
     { "error": "Xatolik: Transport sig'imidan ortiqcha yuklash taqiqlanadi! Maksimal sig'im: 20,000 kg, mavjud bo'sh joy: 3,500 kg, kiritilgan yuk: 5,000 kg." }
     ```
2. **Yuk va narxning musbatlik sharti:**
   - Yuk og'irligi kamida 1 kg bo'lishi shart (`weightKg >= 1`).
   - Xizmat narxi manfiy bo'lishi mumkin emas (`price >= 0`).

---

## 🔌 4. To'liq REST API Hujjati

Barcha kiruvchi ma'lumotlar serverda tekshiriladi, xatolar `{ "error": "..." }` formatida to'g'ri HTTP statuslar bilan qaytariladi.

| Metod | Endpoint | Tavsif | HTTP Status |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/shipments` | Barcha yuklar (Qidiruv: `?search=...`, Filtr: `?status=...&cargoType=...`) | `200 OK` |
| **GET** | `/api/shipments/:id` | Yagona yuk jo'natmasi tafsilotlari | `200 OK` / `404 Not Found` |
| **POST** | `/api/shipments` | **Biznes qoida tekshiruvi bilan** yangi yuk qabul qilish | `201 Created` / `400 Bad Request` |
| **PUT** | `/api/shipments/:id` | Yuk holatini yangilash (masalan: `Yo'lda` -> `Yetkazildi`) | `200 OK` / `400` / `404` |
| **DELETE** | `/api/shipments/:id` | Yuk jo'natmasini o'chirish | `200 OK` / `404` |
| **GET** | `/api/vehicles` | Barcha transport vositalari ro'yxati va sig'imlari | `200 OK` |
| **POST** | `/api/vehicles` | Flotga yangi transport vositasi qo'shish | `201 Created` / `400 Bad Request` |
| **GET** | `/api/vehicles/:id/shipments` | **2-bog'langan model:** Transportga ortilgan barcha yuklar | `200 OK` |
| **GET** | `/api/stats/summary` | Tonnaj, faol furalar va tushum bo'yicha jonli statistika | `200 OK` |
| **GET** | `/api/health` | Server va MongoDB holati | `200 OK` |

---

## 💻 5. Frontend Imkoniyatlari (Kamida 2 ta to'liq sahifa)

1. **1-Sahifa: Yuklar Dispetcherlik Paneli:**
   - Jonli qidiruv (`TRK-98214`, shahar, jo'natuvchi) va status filtrlari.
   - Har bir yuk uchun marshrut indikatori (`Toshkent ➔ Samarqand`), og'irlik, narx va status.
   - 1-klik bilan yuk holatini o'zgartirish (`Yetkazildi`).
   - Yangi yuk qabul qilish modali (ortiqcha yuklanganda qizil alert).
2. **2-Sahifa: Transport Floti va Sig'im Monitoringi (2-bog'langan model):**
   - Har bir transportning yuklanganlik darajasi (`Capacity Progress Bar`, masalan: `14,500 / 20,000 kg - 72%`).
   - 100% to'lgan mashinalarda qizil ogohlantirish belgisi.
   - Har bir transportga bosganda, undagi barcha yuklar ro'yxatini ko'rsatuvchi interaktiv oyna.
3. **Qo'shimcha Innovatsion Imkoniyat (20 ballik mezon):**
   - **Google OAuth Kirish Tizimi:** Dispetcher profili va autentifikatsiyasi.
   - **AI Marshrut va Yoqilg'i Optimizatori:** Shaharlararo masofa, optimal fura turi, yoqilg'i tejamkorligi va yetib borish vaqtini hisoblovchi aqlli kalkulyator.
4. **Holatlar (States):**
   - **Loading:** Spinner yuklanish indikatorlari.
   - **Error:** Serverdan qaytgan xatoliklar qizil bildirishnomada ko'rsatiladi.
   - **Empty State:** Qidiruv natijasiz bo'lsa illustratsiya.
   - **Mobile Responsive:** Smartfon va planshetlarda 100% qulay ishlaydi.

---

## 🛠️ 6. Ishlatilgan Texnologiyalar

- **Frontend:** React 18, Vite 6, Lucide React (ikonkalar), Axios, CSS3 (Glassmorphism & Flex/Grid responsive).
- **Backend:** Node.js, Express.js, Mongoose (MongoDB ODM), CORS, Morgan, Dotenv.
- **Database:** MongoDB Atlas Cloud Database (In-Memory Fallback bilan himoyalangan).
- **DevOps & Cloud:** Vercel (Frontend), Render (Backend Web Service), GitHub CI/CD.

---

## 🚀 7. Mahalliy Ishga Tushirish (Local Setup)

```bash
# 1. Repozitoriyani yuklab olish
git clone https://github.com/mansurvv710/hackaton-project1.git
cd hackaton-project1

# 2. Kutubxonalarni o'rnatish
npm run install:all

# 3. Serverni ishga tushirish (port 5000)
npm run server

# 4. Frontendni ishga tushirish (port 5173)
npm run client
```

*Maxfiy ma'lumotlar `.env` faylida saqlanadi, `.env.example` shablon sifatida kiritilgan.*

---

© 2026 LogiFlow Pro — Algoritm Hackathon uchun maxsus tayyorlandi.
