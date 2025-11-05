# Panduan Teknis – Asisten Entrepreneur Cerdas

Gunakan panduan ini untuk menyiapkan, menjalankan, dan memakai aplikasi di lingkungan pengembangan maupun server produksi.

## 1. Persyaratan Sistem

- Node.js 18+ dan NPM (di server Ubuntu: instal via NodeSource).
- Koneksi internet untuk mengakses OpenAI API.
- API key OpenAI yang aktif (`OPENAI_API_KEY`).
- Optional: PM2 (daemon Node) + Nginx untuk deployment server.

## 2. Struktur Proyek

```
.
├── public/                 # Aset statis front-end (HTML, CSS, JS, logo)
├── src/
│   ├── server.js           # Server Express dan routing API
│   ├── services/openaiClient.js
│   ├── templates/prompts.js
│   └── utils/parsers.js
├── package.json
├── README.md
└── panduan.md              # Dokumen teknis (file ini)
```

## 3. Menjalankan Secara Lokal

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Duplikasi `.env.example` ke `.env` dan isi `OPENAI_API_KEY`.
3. Jalankan server:
   ```bash
   npm run dev
   ```
4. Akses aplikasi melalui `http://localhost:3000`.

## 4. Konfigurasi Environment

Variabel penting (letakkan di `.env`):

- `OPENAI_API_KEY` — wajib; token akses OpenAI.
- `OPENAI_MODEL` — opsional; default `gpt-4.1-mini`.
- `PORT` — opsional; default `3000`.
- `LOG_OPENAI` — opsional; set `true` untuk logging respons API (debug).

Di PM2 / server, ekspor variabel sebelum menjalankan:

```bash
export OPENAI_API_KEY="sk-xxx"
export OPENAI_MODEL="gpt-4.1-mini"
pm2 start src/server.js --name asisten-cerdas
```

## 5. Alur Fungsional

1. **Step 1 – Produk**  
   Pengguna mengisi nama produk, deskripsi, positioning harga, distribusi, dan target awal.
2. **Step 2 – Nilai Unik**  
   Server memanggil `/api/value-props` → OpenAI mereturn 3–5 opsi value proposition.
3. **Step 3 – Segmen**  
   Berdasarkan nilai unik terpilih, endpoint `/api/segments` menghasilkan rekomendasi segmen.
4. **Step 4 – Rencana Aksi**  
   Endpoint `/api/plan` menyusun positioning, key message, quick wins, ide kampanye, validasi.
5. **Chat Widget**  
   `/api/chat` mem-forward percakapan lanjutan ke LLM dan menampilkan respons teks terformat.

## 6. Endpoint Backend

Semua endpoint menerima JSON dan mengembalikan `{ data: ... }` atau `{ error: ... }`.

| Endpoint           | Metode | Deskripsi                                                        |
|--------------------|--------|------------------------------------------------------------------|
| `/api/value-props` | POST   | Input `product`; hasilkan array nilai unik.                      |
| `/api/segments`    | POST   | Input `product`, `valueProps`; hasilkan daftar segmen.           |
| `/api/plan`        | POST   | Input `product`, `valueProps`, `segments`; hasilkan rencana aksi.|
| `/api/chat`        | POST   | Input `product`, `messages`; kembalikan teks jawaban chat.       |

## 7. Deployment ke Ubuntu (IP Publik)

1. **Update server**  
   `sudo apt update && sudo apt upgrade -y`

2. **Instal Node.js & Git**  
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt install -y nodejs git
   ```

3. **Clone repo & konfigurasi**  
   ```bash
   git clone <repo-url> /var/www/asisten-cerdas
   cd /var/www/asisten-cerdas
   npm install
   cp .env.example .env
   nano .env   # isi OPENAI_API_KEY, dst.
   ```

4. **Jalankan dengan PM2**  
   ```bash
   sudo npm install -g pm2
   pm2 start src/server.js --name asisten-cerdas
   pm2 save
   pm2 startup systemd  # ikuti instruksi yang muncul
   ```

5. **Akses via IP langsung (port 3000)**  
   - Pastikan firewall membuka port: `sudo ufw allow 3000`
   - Aplikasi tersedia di `http://IP-server:3000`

6. **Opsional: Reverse Proxy Nginx**  
   - Instal Nginx: `sudo apt install -y nginx`
   - Buat file `/etc/nginx/sites-available/asisten-cerdas`:
     ```
     server {
         listen 80;
         server_name _;  # atau IP/server name

         location / {
             proxy_pass http://127.0.0.1:3000;
             proxy_set_header Host $host;
             proxy_set_header X-Real-IP $remote_addr;
             proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
         }
     }
     ```
   - Aktifkan: `sudo ln -s /etc/nginx/sites-available/asisten-cerdas /etc/nginx/sites-enabled/`
   - Tes & reload: `sudo nginx -t && sudo systemctl reload nginx`
   - (Opsional) Izinkan firewall port 80: `sudo ufw allow 80`

7. **Pengelolaan Lanjut**
   - Status proses: `pm2 status`
   - Log aplikasi: `pm2 logs asisten-cerdas`
   - Perbarui kode:
     ```bash
     git pull
     npm install  # jika ada perubahan dependensi
     pm2 restart asisten-cerdas
     ```

## 8. Tips Penggunaan

- **Restart server** setiap kali mengubah file di `src/` agar Express memuat ulang perubahan.
- **Periksa `.env`** jika fitur LLM tidak bekerja; OpenAI key wajib.
- **Gunakan LOG_OPENAI** saat debug: set `LOG_OPENAI=true` untuk melihat struktur respons.
- **Monitoring**: integrasikan Sentry atau gunakan log PM2 untuk menangkap error runtime.

## 9. Troubleshooting

| Masalah                                       | Penyebab Mungkin & Solusi                                           |
|-----------------------------------------------|---------------------------------------------------------------------|
| Nilai unik hanya tampil fallback              | Respons LLM tidak JSON → cek `OPENAI_API_KEY`, coba ulang permintaan.|
| Chat widget tidak menjawab                    | Pastikan server menangkap teks (`LOG_OPENAI=true`), cek pesan error.|
| Port 3000 tidak bisa diakses                  | Firewall belum dibuka (`ufw allow 3000`) atau PM2 belum berjalan.   |
| Logo tidak muncul                             | Pastikan `public/logo.jpg` tersedia dan nama file sesuai case.      |

## 10. Perluasan Fitur (Opsional)

- Simpan sesi pengguna ke database (Postgres/Firestore).
- Tambah otentikasi sederhana (JWT atau session).
- Integrasi notifikasi email/SMS.
- Tambahkan analitik (misal Mixpanel) untuk memantau alur wizard.

Panduan ini dapat diperbarui jika arsitektur atau kebutuhan deployment berubah. Pastikan setiap perubahan konfigurasi disinkronkan antara environment pengembangan dan server produksi.*** End Patch
