# Speak90 · Luyện nói 90 ngày (Web / Mobile PWA)

Ứng dụng Web & Mobile PWA siêu nhẹ cho 90 ngày luyện giao tiếp tiếng Anh theo mục tiêu công việc thực tế.

## Tính năng chính

- **Lộ trình 90 ngày đầy đủ**: Ngày 1–30 nền tảng giao tiếp, 31–60 phỏng vấn & STAR, 61–90 email, họp, thương lượng và dự án Welcome Day. Hỗ trợ buổi 30/60 phút và **Luyện nhanh 5 phút**.
- **Giọng đọc tự nhiên + Cache âm thanh**: Dùng Cloudflare Workers AI (`@cf/deepgram/aura-1`) miễn phí ở tầng máy chủ (hoặc API key OpenAI tùy chọn của người dùng), tự động cache âm thanh trên Edge/R2 để phát lại tức thì và tự lùi về giọng Neural trên thiết bị khi ngoại tuyến.
- **Cá nhân hóa theo Chủ đề / CV / JD**:
  - 6 chủ đề công việc dựng sẵn (*Tổng quát*, *IT/Dev*, *Product/UX*, *Sales/MKT*, *Ops/CS*, *Freelance*) đổi ngay lập tức cả khi offline.
  - Dán hoặc tải tệp CV/JD (TXT/MD/PDF dạng chữ) để sinh lớp phủ lộ trình 90 ngày + 5 gợi ý chuyện STAR riêng bằng Workers AI (miễn phí), BYOK Gemini/OpenAI key hoặc chế độ phân tích cục bộ.
- **Cài đặt như App Mobile (PWA)**: Hỗ trợ *Add to Home Screen* trên iOS/Android, giao diện Sáng/Tối, đồng bộ đa thiết bị bằng Mã đồng bộ an toàn (hash SHA-256 trên D1) và xuất bản ngoại tuyến 1 tệp `Speak90.html`.

## Chạy thử cục bộ (Node.js 24)

```powershell
cd speak90
npm test
node scripts/local.mjs
```

Mở `http://127.0.0.1:4390`. Dữ liệu thử lưu trong SQLite bộ nhớ (RAM) và bị xóa khi tắt máy chủ.

## Triển khai độc lập lên Cloudflare Workers

1. Tạo D1 database và chạy migration:
   ```powershell
   wrangler d1 create speak90-db
   # Dán database_id vào wrangler.toml
   wrangler d1 execute speak90-db --remote --file=drizzle/0000_progress.sql
   ```
2. (Tùy chọn) Tạo R2 bucket `speak90-audio` và bỏ comment khối `[[r2_buckets]]` trong `wrangler.toml` để cache âm thanh TTS vĩnh viễn.
3. Đóng gói và triển khai:
   ```powershell
   npm run build
   wrangler deploy
   ```

> Tài liệu tầm nhìn mở rộng sang App Mobile Offline-AI (Flutter + Rust) được lưu riêng tại `../docs/mobile-rust-vision.md`.
