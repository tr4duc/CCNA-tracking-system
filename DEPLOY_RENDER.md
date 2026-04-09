# Deploy CCNA Learning Tracker (Render)

## 1) Push code len GitHub
- Tao repo tren GitHub.
- Push toan bo source code len branch main.

## 2) Tao Web Service tren Render
- Vao Render > New > Blueprint.
- Chon repo vua push.
- Render se doc file render.yaml va tao:
  - 1 Web Service
  - 1 PostgreSQL database managed (persistent)

## 3) Cau hinh bien moi truong
- Sau khi service tao xong, vao Settings > Environment.
- Dat `CORS_ORIGIN` bang URL deploy cua ban, vi du:
  - `https://ccna-learning-tracker.onrender.com`

## 4) Deploy
- Bam Manual Deploy hoac doi deploy tu dong hoan tat.
- Kiem tra:
  - `https://<your-domain>/api/health` phai tra ve `{ "ok": true, ... }`
  - Mo trang chu va test login/register.

## 5) Luu y production
- Neu `DATABASE_URL` co gia tri, backend tu dong dung PostgreSQL (ben vung qua restart/redeploy).
- Neu khong co `DATABASE_URL`, backend fallback local JSON cho dev local.
- Free PostgreSQL tren Render co gioi han dung luong va co the bi idle, nhung du lieu van persistent.
