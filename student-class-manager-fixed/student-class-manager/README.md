# Student Class Manager

โครงสร้างโปรเจกต์แยกชัดเจน: `backend/` (Rails API) และ `frontend/` (React + Vite)

## GitHub
แตก ZIP แล้วอัปโหลดโฟลเดอร์ `backend` และ `frontend` ทั้งโฟลเดอร์ไปไว้ที่ root ของ repository โดยต้องเห็นสองโฟลเดอร์นี้ในหน้าแรก GitHub

## Railway
1. เพิ่ม PostgreSQL service
2. Backend service: ใช้ repository นี้, Root Directory `/backend`, Dockerfile จะถูกตรวจพบอัตโนมัติ
3. Backend Variables: `DATABASE_URL` เป็น Reference ไป PostgreSQL `DATABASE_URL`; `RAILS_ENV=production`; `SECRET_KEY_BASE` เป็น secret สุ่มยาว; `FRONTEND_ORIGIN` เป็น URL หน้าเว็บ (ใส่หลัง deploy frontend)
4. Backend Networking: Generate Domain ที่ port `3000`
5. Frontend service: ใช้ repository เดิม, Root Directory `/frontend`, Build command `npm install && npm run build`, Start command `npm run start -- --host 0.0.0.0 --port $PORT`
6. Frontend Variables: `VITE_API_URL=https://<backend-domain>/api` แล้ว Generate Domain ตาม port ที่ Railway แสดง
7. กลับไป Backend Variables ตั้ง `FRONTEND_ORIGIN` เป็น URL frontend จริง

**ความปลอดภัย:** เวอร์ชันนี้ยังไม่มีระบบ Login/Access control อย่าใส่ข้อมูลนักเรียนจริงหรือเปิด URL สาธารณะจนกว่าจะตั้ง Cloudflare Access หรือการป้องกันอื่น
