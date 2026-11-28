# 🎓 EduFlow Pro — Zamonaviy EdTech Ta'lim Platformasi

> **Algoritm Hackathon / Code Masters Musobaqasi Loyihasi**  
> **Yo'nalish:** EdTech (Ta'lim texnologiyalari)  
> **Muallif:** Ne'matulloh Mansurov  
> **Jonli Ilova (Vercel):** [https://hackaton-project1-woad.vercel.app/](https://hackaton-project1-woad.vercel.app/)  
> **Backend API (Render):** [https://hackaton-project1.onrender.com/](https://hackaton-project1.onrender.com/)  
> **GitHub Repozitoriy:** [https://github.com/mansurvv710/hackaton-project1](https://github.com/mansurvv710/hackaton-project1)  

---

## 🎯 1. Loyihaning Maqsadi va Dolzarbligi

### ❓ Qaysi muammo hal qilinadi?
O'zbekistonda onlayn ta'lim olayotgan o'quvchilar va mentorlar quyidagi jiddiy muammolarga duch kelishadi:
1. **O'rinlar nazoratsizligi:** Mentorlar guruhdagi o'quvchilar sonini optimal nazorat qila olmaydi, haddan tashqari ko'p talaba qabul qilinishi ta'lim sifatini tushiradi.
2. **Darslar tartibsizligi:** Video darslar, konspektlar va topshiriqlar turli messenjerlarda (Telegram va h.k.) tarqoq holda yo'qolib ketadi.
3. **Progressning ko'rinmasligi:** Talaba o'zi qaysi darslarni tugatgani va keyingi qadamlarini interaktiv platformada kuzata olmaydi.

### 👥 Kim uchun?
- **O'quvchilar va talabalar:** Dasturlash, dizayn, data science va boshqa kasblarni tartibli video darslar hamda konspektlar orqali o'rganuvchilar.
- **Mustaqil mentorlar va ustozlar:** O'z kurslarini o'rinlar soni chegaralangan holda professional boshqaruvchi mutaxassislar.
- **O'quv markazlari:** Guruhlar qabuli va darslar monitoringini raqamlashtirishni istovchilar.

### 💡 Ilova uni qanday hal qiladi?
- **Sohaga xos qat'iy biznes qoida:** Har bir kursda o'rinlar soni (`maxStudents`) cheklangan. Barcha o'rinlar band bo'lganda server qabulni avtomatik to'xtatadi va qabul yopilgani haqida ogohlantiradi.
- **2 ta o'zaro bog'langan ma'lumotlar modeli:** `Course` (kurs) va `Lesson` (darslar) bir-biriga relational bog'langan. Har bir kurs o'z darslariga ega.
- **Interaktiv Sinf Xonasi (Classroom):** Video pleyer, dars matnlari, darslarni tugallangan deb belgilash (Checkmark) imkoniyati.
- **Sun'iy Intellekt (AI) Reja Generatori:** Istalgan yangi mavzuda 1 soniyada mukammal kurs va darslar rejasini avtomatik tuzib beradi.

---

## 🏛️ 2. Arxitektura va Bog'langan Ma'lumotlar Modellari

Loyiha **MongoDB** bazasida 2 ta bog'langan obyektdan tashkil topgan:

```mermaid
erDiagram
    Course ||--o{ Lesson : "o'z ichiga oladi (courseId)"
    Course {
        ObjectId _id PK
        string title "Kurs sarlavhasi"
        string description "Kurs tavsifi"
        string instructor "O'qituvchi ismi"
        string category "Kategoriya"
        string level "Boshlang'ich / O'rta / Yuqori"
        number price "Kurs narxi (>= 0)"
        number maxStudents "Maksimal o'rinlar soni"
        number enrolledCount "Yozilgan talabalar"
        number rating "Sifat reytingi"
    }
    Lesson {
        ObjectId _id PK
        ObjectId courseId FK "Course modeliga havola"
        string title "Dars mavzusi"
        number durationMinutes "Dars davomiyligi"
        string content "Dars konspekti"
        string videoUrl "Video havola"
        boolean isCompleted "Yakunlanganlik holati"
    }
```

---

## ⚡ 3. Sohaga Xos Biznes Qoidalar (Business Logic)

1. **O'rinlar chegarasi tekshiruvi (`Enrollment Cap`):**
   - Agar `enrolledCount >= maxStudents` bo'lsa, yangi talaba kursga yozila olmaydi.
   - Server darhol **HTTP 400 Bad Request** va `{ "error": "Kechirasiz, ushbu kurs uchun qabul to'xtatilgan! Barcha o'rinlar to'lgan." }` qaytaradi.
2. **Kaskadli o'chirish (`Cascade Delete`):**
   - Kurs o'chirilganda, bazadagi unga tegishli barcha darslar ham avtomatik to'liq tozalanadi.
3. **Moliyaviy va mazmuniy validation:**
   - Kurs narxi manfiy bo'lishi taqiqlangan (`price >= 0`).
   - Sarlavha kamida 3 ta belgi, dars davomiyligi kamida 1 daqiqa bo'lishi shart.

---

## 🔌 4. To'liq REST API Hujjati

Barcha kiruvchi ma'lumotlar serverda tekshiriladi, xatolar `{ "error": "..." }` formatida to'g'ri HTTP statuslar bilan qaytariladi.

| Metod | Endpoint | Tavsif | HTTP Status |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/courses` | Barcha kurslar (Qidiruv: `?search=...`, Filtr: `?category=...&level=...`) | `200 OK` |
| **GET** | `/api/courses/:id` | Yagona kurs tafsilotlari | `200 OK` / `404 Not Found` |
| **POST** | `/api/courses` | Yangi kurs yaratish (Validation mavjud) | `201 Created` / `400 Bad Request` |
| **PUT** | `/api/courses/:id` | Kursni tahrirlash | `200 OK` / `400 / 404` |
| **DELETE** | `/api/courses/:id` | Kurs va unga bog'langan darslarni o'chirish | `200 OK` / `404` |
| **POST** | `/api/courses/:id/enroll` | **Biznes qoida:** Kursga yozilish (O'rinlar nazorati) | `200 OK` / `400 Bad Request` |
| **GET** | `/api/courses/:courseId/lessons` | Kursga tegishli barcha darslarni olish | `200 OK` |
| **POST** | `/api/lessons` | Yangi dars qo'shish | `201 Created` / `400 Bad Request` |
| **PUT** | `/api/lessons/:id` | Darsni yangilash / Yakunlash (`isCompleted`) | `200 OK` |
| **DELETE** | `/api/lessons/:id` | Darsni o'chirish | `200 OK` |
| **GET** | `/api/courses/stats/summary` | Innovatsion dashboard statistikasi | `200 OK` |
| **GET** | `/api/health` | Server va MongoDB monitoring holati | `200 OK` |

---

## 💻 5. Frontend Imkoniyatlari (Kamida 2 ta to'liq sahifa)

1. **1-Sahifa: Kurslar Katalogi & Boshqaruv:**
   - Jonli qidiruv va kategoriya filtrlari.
   - O'rinlar foiz ko'rsatkichi (jonli progress bar: yashil/qizil ogohlantirish).
   - Yangi kurs qo'shish va tahrirlash modallari.
2. **2-Sahifa: Interaktiv Sinf Xonasi (Classroom):**
   - Video pleyer (YouTube iframe responsive player).
   - Kurs mundarijasi va darslar bo'yicha navigatsiya.
   - Darsni "Tugallangan" deb belgilash funksiyasi.
   - Yangi dars qo'shish va o'chirish.
3. **Qo'shimcha Innovatsion Imkoniyat (20 ballik mezon):**
   - **AI Kurs Rejasi Generator:** Istalgan yo'nalish bo'yicha sun'iy intellekt yordamida avtomatik kurs va darslar yaratish moduli.
4. **Holatlar (States):**
   - **Loading:** Chiroyli spinner va yuklanish indikatorlari.
   - **Error:** Serverdan qaytgan xatoliklar qizil xabar panelida ko'rsatiladi.
   - **Empty State:** Hech qanday ma'lumot topilmaganda maxsus illustratsion xabar.
   - **Responsive:** Mobil telefonlar, planshetlar va kompyuterlar uchun 100% moslashgan.

---

## 🛠️ 6. Ishlatilgan Texnologiyalar

- **Frontend:** React 18, Vite 6, Lucide React (ikonkalar), Axios, CSS3 (Glassmorphism & Flex/Grid responsive).
- **Backend:** Node.js, Express.js, Mongoose (MongoDB ODM), CORS, Morgan, Dotenv.
- **Database:** MongoDB Atlas Cloud Database (In-Memory Fallback bilan xavfsizlangan).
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

© 2026 EduFlow Pro — Algoritm Hackathon uchun maxsus tayyorlandi.
