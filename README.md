cd ~/lihua-ai && cat << 'EOF' > README.md
# Lihua Sentinel

Aplikasi AI chat full-stack dengan backend **Rust** dan frontend **Vite**. Dilengkapi autentikasi JWT, pembatasan CORS, penyimpanan akun menggunakan SQLite, dan konfigurasi Docker Compose.

## Fitur Utama
- **Autentikasi JWT:** Endpoint `/chat` dilindungi token JWT yang diterbitkan saat login.
- **Pembatasan CORS:** Backend hanya mengizinkan akses dari origin yang ditentukan di `FRONTEND_URL`.
- **Database Persisten:** Menggunakan SQLite (`lihua.db`) dengan named volume Docker (`lihua-data`) agar data tidak hilang saat container di-rebuild atau restart.
- **Health Check:** Endpoint `/health` untuk memantau status backend.

## Struktur Proyek
```text
lihua-ai/
├── backend-rust/      # Server API Rust + SQLite (port 8000)
├── frontend/          # Antarmuka web Vite (port 5173)
├── docker-compose.yml # Orkestrasi container dan volume database
└── README.md
