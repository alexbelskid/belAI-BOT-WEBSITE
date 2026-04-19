# belagent.com landing — Chedron live snapshot

Снимок того, что реально отдаётся с Чедрона (VPS `158.220.127.14`) по адресу https://belagent.com.

Путь на VPS: `/var/www/belagent-landing/`
Nginx: server_name `belagent.com www.belagent.com`, `root /var/www/belagent-landing`.

## Содержимое
- `index.html` — основная страница
- `assets/index-BNew14-.js` — активный bundle (остальные .bak* не включены)
- `onboard/index.html` — страница онбординга
- `fonts/Subkultur.otf` — кастомный шрифт
- `images/` — логотипы
- `qr-code.png`, `qr-code-original.jpg` — QR
- `contact-api.js` — Node HTTP сервер на :3099, POST `/api/contact`, пишет в `contacts.json`
- `contacts.json` — хранилище лидов (на VPS, в репо — пустой массив)

Ветка `main` содержит отдельный React/Vite-проект; эта ветка (`chedron-live`) — чистый снимок прод-развёртывания.
