# Student Class Manager

ระบบจัดการนักเรียนและเช็กชื่อเรียน (นักเรียน 1 คน = 1 คอร์ส)

## Stack
- Frontend: React + Vite
- Backend: Ruby on Rails API
- Database: PostgreSQL

## Backend setup
```bash
cd backend
bundle install
cp .env.example .env
# แก้ DATABASE_URL ใน .env ให้ตรงกับ PostgreSQL ของคุณ
bin/rails db:create db:migrate
bin/rails server -p 3000
```

## Frontend setup
เปิดอีก terminal:
```bash
cd frontend
npm install
npm run dev
```
เปิด http://localhost:5173

Frontend เรียก API ที่ `http://localhost:3000/api`.
หากต้องการเปลี่ยน URL ให้ตั้ง `VITE_API_URL`.

## การทำงาน
- เพิ่ม / แก้ไข / ลบนักเรียน
- ค้นหานักเรียน
- เช็กชื่อ: หักคงเหลือ 1 ครั้งและสร้างประวัติ
- ยกเลิกการเช็กชื่อ: คืน 1 ครั้ง แต่เก็บประวัติการยกเลิกไว้
- ดูประวัติการเข้าเรียนรายคน
- ป้องกันจำนวนครั้งคงเหลือติดลบ

## หมายเหตุ
นี่เป็น starter project สำหรับรันในเครื่อง ยังไม่ได้ deploy ขึ้นอินเทอร์เน็ต
และยังไม่มีระบบ Login ตามขอบเขตเว็บใช้ส่วนตัวที่คุยกันไว้
ก่อนใช้งานกับข้อมูลจริง ควรเพิ่มระบบ Login/สำรองข้อมูลและ HTTPS หากเปิดใช้งานออนไลน์
