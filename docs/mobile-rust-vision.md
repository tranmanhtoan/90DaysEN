# Speak90 · Tầm nhìn Mở rộng 100x & Kiến trúc Mobile Offline-AI (Flutter + Rust)

> Tài liệu lưu trữ các quyết định kiến trúc đã chốt qua phiên khảo sát harness và `/grill-me` (2026-12-24) để tái sử dụng khi Speak90 mở rộng từ bản Web/PWA nhẹ sang App Mobile chuyên sâu Tầng 2–3.

---

## 1. Tầm nhìn 100x

Chuyển dịch Speak90 từ "checklist luyện nói 90 ngày" thành **Hệ điều hành chuẩn bị sự nghiệp toàn cầu cho người Việt**:
- **Đầu vào thật:** CV, JD mục tiêu, lịch họp/email thật (chỉ đọc).
- **Đầu ra kiểm chứng được:** Hồ sơ Năng lực Giao tiếp (*Verified Global Readiness Scorecard* trích dẫn nguyên văn transcript + *Voice Progression Reel Ngày 1 vs. 30 vs. 60 vs. 90*).
- **Giữ nguyên linh hồn sư phạm (`AGENTS.md`):** Mỗi lượt 1 câu ngắn, ưu tiên truyền đạt đúng ý, sửa tối đa 1 lỗi quan trọng bằng tiếng Việt, không bịa nghề/thu nhập, tuyệt đối không chấm phát âm/tốc độ từ văn bản.

---

## 2. Kiến trúc Mobile Offline-First đã chốt (0đ inference v1 → Nâng cấp Cloud Pro)

| Tầng | Lựa chọn đã chốt | Ghi chú kỹ thuật |
| :--- | :--- | :--- |
| **Monorepo** | Giữ nguyên `speak90/` (web/PWA), tách `content/` + `skills/*.md` làm Single Source of Truth | Thêm `apps/mobile/` (Flutter + Rust), `apps/api/` (Companion Cloudflare Worker + MCP), `evals/` (CI Harness). |
| **Mobile UI** | **Flutter (Dart)** | UI 120fps đồng nhất iOS/Android, giao tiếp lõi Rust qua `flutter_rust_bridge`. |
| **On-Device AI Core** | **Rust** (`ort` ONNX + `llama.cpp` + SQLite) | Chạy cục bộ 100% trên máy (0đ API mãi mãi ở gói miễn phí): Silero / Pipecat Smart Turn VAD + STT tiny (Moonshine/Whisper-tiny) + Piper TTS + SLM song ngữ ~0.6B–1B Q4 + **Rust state-machine, template ngữ cảnh chặt và Pedagogy Guardrails**. |
| **Đóng gói Model** | **Nhúng sẵn trong bộ cài (~750MB–950MB)** | Dùng Android *Play Asset Delivery (install-time)* và iOS bundle gốc để cài xong dùng ngay không cần tải thêm. |
| **Auth & Sync** | **Local-First Guest + Firebase Auth tùy chọn** | Mở app học ngay trên SQLite; đăng nhập Google/Apple qua Firebase Auth (sẵn FCM Push Notification) để mở đồng bộ D1/R2 và MCP. Worker verify Firebase RS256 JWT bằng Web Crypto. |
| **Companion Backend** | **TypeScript trên Cloudflare Workers** | D1 (progress + memory blocks + SRS), R2 (lưu mốc audio), **Speak90 MCP Server + MCP App** (`McpAgent` ở Companion Worker độc lập). |
| **Cổng nâng cấp Pro** | Trừu tượng hóa `VoiceTransport`, `TutorEngine`, `SpeechScorer` | Cắm thêm **LiveKit Agents** (LiveKit Flutter SDK + Turn Detector + Realtime/Gemini Live 1 FPS vision) và **Speechace / Azure Pronunciation + Deepgram Nova-3** cho gói trả phí mà không viết lại app. |

---

## 3. Top 10 tính năng Harness tham vọng nhất (từ khảo sát 2025–2026)

1. **Bounded Self-Editing Learner Memory Blocks + Compaction** *(Letta/MemGPT, Claude Code `PreCompact`, LangGraph Store, Duolingo Max)* — 4 khối `mem_profile`, `mem_errors`, `mem_stars`, `mem_milestones` để Pip nhớ xuyên suốt 90 ngày.
2. **Speak90 MCP Server + Interactive MCP App** *(MCP, `io.modelcontextprotocol/ui`, Cloudflare `McpAgent`)* — bỏ hẳn copy-paste, đồng bộ thật D1 và render thẻ luyện ngay trong ChatGPT/Claude/Gemini.
3. **Dual-Brain Full-Duplex Voice + Adaptive Turn-Taking** *(LiveKit Turn Detector, Pipecat Smart Turn ONNX, ElevenLabs Turn Eagerness, Deepgram Flux, Gemini Live 1 FPS)* — kiên nhẫn cao Ngày 1–30, bật barge-in thực tế Ngày 31–90.
4. **Pedagogy-as-Code Lifecycle Hooks + Binary PASS/FAIL CI Eval Harness** *(Claude Code hooks, OpenAI Agents SDK guardrails, Hamel Husain binary evals, Promptfoo, Inspect AI, DeepEval)* — kiểm chứng tự động mọi luật `AGENTS.md` trên 90 bài.
5. **Audio-Only VN-L1 Intelligibility Diagnostics + Bilingual Fade-Out** *(Azure Pronunciation, Speechace CEFR, Deepgram Nova-3 fillers, ELSA 44-phoneme & Bilingual AI, BoldVoice)* — chỉ chấm khi có audio thật.
6. **Mistake-Driven Active Oral SRS + Evolving Coaching Playbook** *(LanguaTalk spoken recall, Preply/Cambly Insights, ACE, CrewAI `@human_feedback`)* — tối đa 1–3 lỗi/buổi tự lồng lại vào lượt khởi động nói sau.
7. **Multi-Persona Adversarial Committee + Whisper Coach** *(Second Nature, Final Round AI JD-grounded mocks, Hyperbound 3-pass >=80 gate, Pipecat Flows, Agents SDK handoffs)* — hội đồng Hiring Manager + Tech Lead + Stakeholder + nút đóng băng nhờ Pip thì thầm bằng tiếng Việt.
8. **Read-Only Workplace MCP Connectors + 5-Min Pre-Meeting Warmup + Sleep-Time Compute** *(Hyperbound Perform, Yoodli Calendar, Letta Sleep-Time Compute, Cloudflare Alarms, Composio read-only OAuth)* — khóa cứng quyền gửi ra ngoài bằng `PreToolUse`.
9. **Checkpointed "Rewind & Retry" Branching + Multi-Accent/VoIP Stress Sim + Trace-to-Test** *(LangGraph time-travel, Cekura/Coval/Hamming, Langfuse/Braintrust)* — tua về `turn=k` thử nhánh trả lời khác.
10. **Progressive-Disclosure `skills/*.md` + Verified Day 1→90 Readiness Scorecard & Micro-Cohorts** *(agentskills.io, Mercor/micro1/HeyMilo/Ribbon, Exponent/Aced, Immerse)* — hồ sơ minh chứng + nhóm nhỏ 2 người học + AI.

---

## 4. Anti-Pattern tuyệt đối KHÔNG copy

- **Teleprompter nhắc bài lén trong phỏng vấn thật** (phá mục tiêu luyện phản xạ, bị gắn cờ gian lận ở Mercor/Ribbon/HeyMilo).
- **HUD nổi nhắc lỗi trực tiếp giữa cuộc gọi** (Poised đã bị Deepgram mua và đóng cửa 10/2026 vì gây quá tải nhận thức).
- **Điểm "giống người bản xứ" hộp đen hoặc chấm phát âm từ chữ** (vi phạm `AGENTS.md`).
- **Ghi log mọi lỗi thành flashcard thụ động** (gây mệt mỏi, không chuyển hóa thành nói).
- **Cohort nặng gia sư người thật** (Chatterbug đã đóng cửa mô hình này) hoặc sandbox chạy code nặng kiểu OpenHands/Codex.

---

## 5. Rủi ro cần benchmark đầu tiên khi quay lại phương án này

1. **Hiệu năng & chất lượng SLM 0.6B–1B Q4** cho tiếng Việt + tiếng Anh trên máy Android tầm trung (TTFT, tokens/s, khả năng giữ vai trong Hội đồng đa nhân vật dù đã có Rust state-machine).
2. **Ngưỡng dung lượng & thời gian tải gói Play Asset Delivery (~750MB–950MB)** ảnh hưởng tỉ lệ hoàn tất cài đặt.
3. **Môi trường build:** Máy Windows đã có sẵn `rustc`/`cargo` và `node 24`; khi triển khai cần cài thêm Flutter SDK, Android SDK/NDK (`cargo-ndk`), và dùng macOS/GitHub Actions `macos-latest` để build iOS.
