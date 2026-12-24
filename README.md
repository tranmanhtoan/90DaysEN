# Speak90 · 90 Days English Speaking PWA

**Bản chạy public (Cloudflare Workers + Workers AI + D1):** https://speak90.bd-trantoan-111.workers.dev

Ứng dụng Web & Mobile PWA siêu nhẹ cho lộ trình 90 ngày luyện giao tiếp tiếng Anh theo mục tiêu công việc thực tế (đời sống → phỏng vấn & STAR → họp, email, thương lượng & dự án Welcome Day).

## Cấu trúc dự án

- `speak90/` — Ứng dụng PWA + Cloudflare Worker độc lập (D1 đồng bộ, Workers AI `/tts` có cache Edge/R2, `/personalize` theo CV/JD & 6 chủ đề công việc, bản offline 1 tệp `Speak90.html`).
- `AGENTS.md` — Quy tắc sư phạm của gia sư Pip.
- `docs/mobile-rust-vision.md` — Tài liệu lưu trữ tầm nhìn mở rộng sang App Mobile Offline-AI (Flutter + Rust) cho giai đoạn sau.
- `.github/workflows/ci-deploy.yml` — Tự động kiểm thử (`npm test` trên Node 24), publish bản public lên **GitHub Pages**, và tự động deploy **Cloudflare Workers** khi có secrets.

## Chạy cục bộ (Node.js 24)

```powershell
cd speak90
npm test
node scripts/local.mjs
```

Mở `http://127.0.0.1:4390`.

## Triển khai Public

1. **GitHub Pages (tự động ngay khi push lên `main`):** Vào *Settings → Pages → Build and deployment → Source: GitHub Actions* để kích hoạt link public ngay lập tức.
2. **Cloudflare Workers (đầy đủ giọng AI tự nhiên `/tts`, `/personalize` và đồng bộ D1):** Thêm `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID` vào *Repository Secrets* (và cập nhật `database_id` D1 trong `speak90/wrangler.toml`) để workflow tự động deploy mỗi khi push lên `main`.
