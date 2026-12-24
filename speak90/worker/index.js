const ALLOWED_TRACKS = new Set(["general", "tech", "product", "sales", "ops", "freelance"]);
const ALLOWED_VOICES = new Set(["auto", "asteria", "orion", "browser"]);
const MAX_BODY_BYTES = 65536;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const reply = (data, status = 200, extraHeaders = {}) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", ...extraHeaders }
  });

const isValidDate = v => DATE_RE.test(v) && Number.isFinite(Date.parse(v));

function valid(item, value) {
  if (typeof value !== "string") return false;
  if (item === "minutes") return value === "30" || value === "60";
  if (item === "track") return ALLOWED_TRACKS.has(value);
  if (item === "voice") return ALLOWED_VOICES.has(value);
  if (item === "dates") {
    if (value.length > 5000) return false;
    try {
      const arr = JSON.parse(value);
      return Array.isArray(arr) && arr.length <= 400 && arr.every(v => typeof v === "string" && isValidDate(v));
    } catch { return false; }
  }
  if (item === "plan") {
    if (value === "") return true;
    if (value.length > 24000) return false;
    try {
      const parsed = JSON.parse(value);
      return Boolean(parsed && typeof parsed === "object" && !Array.isArray(parsed));
    } catch { return false; }
  }
  const match = /^d([1-9]\d?)(s[0-3]|b[0-2]|q|n)$/.exec(item);
  if (!match || Number(match[1]) > 90) return false;
  const field = match[2][0];
  if (field === "n") return value.length <= 3000;
  if (field === "b") return value === "" || value === "1";
  return isValidDate(value);
}

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function resolveLearner(request, env) {
  const auth = request.headers.get("Authorization") || "";
  if (auth.startsWith("Bearer ")) {
    const token = auth.slice(7).trim();
    if (/^[A-Za-z0-9_-]{16,128}$/.test(token)) {
      return "tok:" + (await sha256Hex(token)).slice(0, 40);
    }
    return null;
  }
  if (env?.TRUST_OAI_HEADER === "true") {
    const oai = request.headers.get("oai-authenticated-user-id");
    if (oai && oai.length <= 128) return "oai:" + oai;
  }
  return null;
}

async function readJsonBody(request, maxBytes = MAX_BODY_BYTES) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > maxBytes) return { error: 413 };
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > maxBytes) return { error: 413 };
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return { error: 400 };
    return { data };
  } catch {
    return { error: 400 };
  }
}

function isJsonPostSafe(request) {
  const ct = (request.headers.get("Content-Type") || "").toLowerCase();
  return request.headers.get("Sec-Fetch-Site") !== "cross-site" && ct.startsWith("application/json");
}

function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function extractAudioBytes(aiOutput) {
  if (!aiOutput) return null;
  if (aiOutput instanceof Response) {
    if (!aiOutput.ok) return null;
    const contentType = aiOutput.headers.get("Content-Type") || "audio/mpeg";
    return { bytes: new Uint8Array(await aiOutput.arrayBuffer()), contentType };
  }
  if (aiOutput instanceof ArrayBuffer) return { bytes: new Uint8Array(aiOutput), contentType: "audio/mpeg" };
  if (aiOutput instanceof Uint8Array) return { bytes: aiOutput, contentType: "audio/mpeg" };
  if (typeof aiOutput.getReader === "function") {
    const res = new Response(aiOutput);
    return { bytes: new Uint8Array(await res.arrayBuffer()), contentType: "audio/mpeg" };
  }
  if (typeof aiOutput === "object" && typeof aiOutput.audio === "string") {
    const clean = aiOutput.audio.replace(/^data:audio\/[\w.+-]+;base64,/, "");
    return { bytes: base64ToUint8Array(clean), contentType: "audio/mpeg" };
  }
  return null;
}

async function handleTTS(request, env, ctx) {
  // shortcut: no per-IP rate limit in worker, add Cloudflare Rate Limiting rule before public launch
  if (!isJsonPostSafe(request)) return reply({ error: "forbidden" }, 403);
  const parsed = await readJsonBody(request, 8192);
  if (parsed.error) return reply({ error: "invalid_body" }, parsed.error);
  const text = typeof parsed.data.text === "string" ? parsed.data.text.trim() : "";
  if (!text || text.length > 420) return reply({ error: "invalid_text" }, 400);
  const requestedVoice = ALLOWED_VOICES.has(parsed.data.voice) ? parsed.data.voice : "auto";
  if (requestedVoice === "browser") return reply({ fallback: true, reason: "browser_selected" }, 501);

  const byokKey = (request.headers.get("X-API-Key") || "").trim();
  const byokProvider = (request.headers.get("X-AI-Provider") || "").trim().toLowerCase();
  const speaker = requestedVoice === "orion" ? "orion" : "asteria";
  const openaiVoice = speaker === "orion" ? "onyx" : "nova";

  const useByokOpenAI = Boolean(byokKey && byokProvider === "openai");
  const useWorkersAI = !useByokOpenAI && Boolean(env?.AI && typeof env.AI.run === "function");
  const useEnvOpenAI = !useByokOpenAI && !useWorkersAI && Boolean(env?.OPENAI_API_KEY);
  if (!useByokOpenAI && !useWorkersAI && !useEnvOpenAI) {
    return reply({ fallback: true, reason: "no_tts_provider" }, 501);
  }

  const providerTag = useByokOpenAI || useEnvOpenAI ? `openai-${openaiVoice}` : `cf-${speaker}`;
  const hash = await sha256Hex(`${providerTag}:${text}`);
  const r2Key = `tts/${providerTag}/${hash}.mp3`;
  const edgeCacheKey = new Request(`https://tts-cache.speak90.local/${r2Key}`);
  const cacheable = !useByokOpenAI;

  // 1. Check R2 cache first (persistent across pops)
  if (cacheable && env?.AUDIO_CACHE) {
    try {
      const obj = await env.AUDIO_CACHE.get(r2Key);
      if (obj) {
        return new Response(obj.body, {
          headers: {
            "Content-Type": obj.httpMetadata?.contentType || "audio/mpeg",
            "Cache-Control": "public, max-age=2592000, immutable",
            "X-TTS-Cache": "HIT-R2",
            "X-TTS-Provider": providerTag
          }
        });
      }
    } catch { /* fall through */ }
  }

  // 2. Check Cloudflare Edge Cache
  if (cacheable && typeof caches !== "undefined" && caches.default) {
    try {
      const hit = await caches.default.match(edgeCacheKey);
      if (hit) {
        const headers = new Headers(hit.headers);
        headers.set("X-TTS-Cache", "HIT-EDGE");
        return new Response(hit.body, { status: 200, headers });
      }
    } catch { /* fall through */ }
  }

  // 3. Synthesize natural audio
  let audio = null;
  try {
    if (useByokOpenAI || useEnvOpenAI) {
      const res = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${useByokOpenAI ? byokKey : env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ model: "gpt-4o-mini-tts", voice: openaiVoice, input: text, response_format: "mp3" })
      });
      if (res.ok) audio = { bytes: new Uint8Array(await res.arrayBuffer()), contentType: "audio/mpeg" };
    } else if (useWorkersAI) {
      const model = env.AI_TTS_MODEL || "@cf/deepgram/aura-1";
      const out = await env.AI.run(model, { text, speaker }, { returnRawResponse: true });
      audio = await extractAudioBytes(out);
    }
  } catch {
    audio = null;
  }

  if (!audio || !audio.bytes?.byteLength) {
    return reply({ fallback: true, reason: "tts_failed" }, 502);
  }

  const headers = {
    "Content-Type": audio.contentType,
    "Cache-Control": cacheable ? "public, max-age=2592000, immutable" : "private, max-age=3600",
    "X-TTS-Cache": "MISS",
    "X-TTS-Provider": providerTag,
    "X-Content-Type-Options": "nosniff"
  };

  if (cacheable) {
    const persist = async () => {
      if (env?.AUDIO_CACHE) {
        await env.AUDIO_CACHE.put(r2Key, audio.bytes, { httpMetadata: { contentType: audio.contentType } }).catch(() => {});
      }
      if (typeof caches !== "undefined" && caches.default) {
        await caches.default.put(edgeCacheKey, new Response(audio.bytes, { headers })).catch(() => {});
      }
    };
    if (ctx?.waitUntil) ctx.waitUntil(persist());
    else await persist();
  }

  return new Response(audio.bytes, { status: 200, headers });
}

function cleanStr(v, max = 220) {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function sanitizePlan(raw, fallbackTrack) {
  if (!raw || typeof raw !== "object") return null;
  const track = ALLOWED_TRACKS.has(raw.track) ? raw.track : (ALLOWED_TRACKS.has(fallbackTrack) ? fallbackTrack : "general");
  const role = cleanStr(raw.role, 90);
  const target = cleanStr(raw.target, 120);
  const summary = cleanStr(raw.summary, 320);
  const keywords = Array.isArray(raw.keywords)
    ? [...new Set(raw.keywords.map(k => cleanStr(k, 40)).filter(Boolean))].slice(0, 12)
    : [];
  const starPrompts = Array.isArray(raw.starPrompts)
    ? raw.starPrompts.map(s => cleanStr(s, 180)).filter(Boolean).slice(0, 5)
    : [];
  const workTasks = Array.isArray(raw.workTasks)
    ? raw.workTasks.map(w => cleanStr(w, 260)).filter(Boolean).slice(0, 12)
    : [];
  const dayOverrides = {};
  if (raw.dayOverrides && typeof raw.dayOverrides === "object") {
    for (const [k, v] of Object.entries(raw.dayOverrides)) {
      const dayNum = Number(k);
      if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 90 || !v || typeof v !== "object") continue;
      const turns = Array.isArray(v.turns)
        ? v.turns.slice(0, 3).map(t => Array.isArray(t) && t.length === 3 ? t.map(x => cleanStr(x, 220)) : null).filter(t => t && t.every(Boolean))
        : [];
      const title = cleanStr(v.title, 70);
      const goal = cleanStr(v.goal, 180);
      const tip = cleanStr(v.tip, 220);
      if (turns.length === 3 || title || goal) {
        dayOverrides[String(dayNum)] = {
          ...(title ? { title } : {}),
          ...(goal ? { goal } : {}),
          ...(tip ? { tip } : {}),
          ...(turns.length === 3 ? { turns } : {})
        };
      }
      if (Object.keys(dayOverrides).length >= 12) break;
    }
  }
  if (!role && !keywords.length && !Object.keys(dayOverrides).length) return null;
  return { track, role, target, summary, keywords, starPrompts, workTasks, dayOverrides, updatedAt: new Date().toISOString().slice(0, 10) };
}

function extractLocalPlan({ track, role, cvText, jdText }) {
  const combined = `${role} ${cvText} ${jdText}`;
  const lower = combined.toLowerCase();
  let inferredTrack = ALLOWED_TRACKS.has(track) && track !== "general" ? track : "general";
  if (inferredTrack === "general") {
    if (/\b(react|node|python|java|typescript|backend|frontend|devops|api|cloud|engineer|developer|software|sql)\b/.test(lower)) inferredTrack = "tech";
    else if (/\b(product manager|roadmap|ux|ui|figma|design|prd|sprint|user research)\b/.test(lower)) inferredTrack = "product";
    else if (/\b(sales|marketing|growth|seo|b2b|pipeline|quota|account executive|crm|campaign)\b/.test(lower)) inferredTrack = "sales";
    else if (/\b(operations|customer|support|finance|accounting|hr|supply chain|logistics|sla|admin)\b/.test(lower)) inferredTrack = "ops";
    else if (/\b(freelance|upwork|client|retainer|remote|contractor|agency)\b/.test(lower)) inferredTrack = "freelance";
  }

  const stop = new Set(["with","from","that","this","have","your","will","work","team","experience","years","skills","role","company","looking","strong","using","ability","about","their","they","into","over","more","such","also","been","were","good","english","vietnam"]);
  const words = (combined.match(/[A-Za-z][A-Za-z0-9+#.-]{2,24}/g) || [])
    .map(w => w.replace(/\.$/, ""))
    .filter(w => !stop.has(w.toLowerCase()));
  const freq = new Map();
  for (const w of words) {
    const key = w.toLowerCase();
    const cur = freq.get(key) || { label: w, count: 0 };
    cur.count++;
    freq.set(key, cur);
  }
  const keywords = [...freq.values()].sort((a, b) => b.count - a.count).map(x => x.label).slice(0, 8);
  const topSkill = keywords[0] || "your core skills";
  const secondSkill = keywords[1] || "team collaboration";
  const safeRole = cleanStr(role, 70) || (inferredTrack === "tech" ? "Software Engineer" : inferredTrack === "product" ? "Product / Design Specialist" : inferredTrack === "sales" ? "Sales & Growth Specialist" : inferredTrack === "ops" ? "Operations & CS Specialist" : inferredTrack === "freelance" ? "Remote Consultant" : "International Professional");
  const focusList = keywords.slice(0, 3).join(", ") || "clear daily communication";

  return sanitizePlan({
    track: inferredTrack,
    role: safeRole,
    target: jdText ? "Lộ trình bám sát JD bạn vừa cung cấp" : "Lộ trình tối ưu theo hồ sơ & ngành nghề",
    summary: `Tập trung vị trí ${safeRole}, ưu tiên thực hành phỏng vấn và họp công việc xoay quanh: ${focusList}.`,
    keywords,
    starPrompts: [
      `Kể một lần bạn dùng ${topSkill} để giải quyết vấn đề khó trong dự án thật.`,
      `Kể một sai sót hoặc sự cố liên quan tới ${secondSkill} và cách bạn xử lý gọn gàng.`,
      `Kể một lần bạn bất đồng quan điểm với đồng nghiệp hoặc khách hàng và cách chốt giải pháp.`,
      `Kể một lần bạn chịu áp lực deadline gấp cho vị trí ${safeRole}.`,
      `Kể một kết quả bạn tự hào nhất có thể chứng minh bằng thay đổi cụ thể.`
    ],
    dayOverrides: {
      "31": {
        title: `Kể hành trình ${safeRole}`,
        goal: `Tóm tắt kinh nghiệm thật với ${focusList} trong 60 giây rõ ràng, tự tin.`,
        tip: `Chèn tự nhiên từ khóa ${topSkill} vào câu trả lời thay vì học thuộc lòng.`,
        turns: [
          [`Walk me through your background for this ${safeRole} role.`, `I've focused on ${topSkill} and ${secondSkill} in real team projects.`, `Mình tập trung vào ${topSkill} và ${secondSkill} trong các dự án thực tế.`],
          [`Which part of your past work best matches our requirements?`, `My recent project using ${topSkill} directly solved a similar problem.`, `Dự án gần đây dùng ${topSkill} của mình giải quyết đúng bài toán tương tự.`],
          [`Why are you excited about this next step?`, `I want to bring my ${topSkill} experience to an international team.`, `Mình muốn đem kinh nghiệm ${topSkill} vào một đội ngũ quốc tế.`]
        ]
      },
      "38": {
        title: `Trả lời câu hỏi chuyên môn (${safeRole})`,
        goal: `Giải thích cách bạn làm việc với ${topSkill} sao cho cả người ngoài ngành cũng hiểu.`,
        tip: `Trả lời thẳng kết quả trước, rồi mới kể 2 bước bạn đã làm.`,
        turns: [
          [`How do you usually approach a tough task involving ${topSkill}?`, `First I clarify the goal, then I break ${topSkill} work into small milestones.`, `Trước tiên mình làm rõ mục tiêu, rồi chia việc ${topSkill} thành các mốc nhỏ.`],
          [`What happens when requirements change mid-way?`, `I flag the impact on timeline early and suggest two clear options.`, `Mình báo sớm ảnh hưởng tiến độ và đề xuất hai phương án rõ ràng.`],
          [`How do you measure if your work succeeded?`, `I check whether ${secondSkill} improved and the team hit the deadline.`, `Mình kiểm tra xem ${secondSkill} có cải thiện và nhóm có kịp hạn không.`]
        ]
      },
      "45": {
        title: `Chuyện STAR gắn với ${topSkill}`,
        goal: `Kể trọn vẹn 1 câu chuyện thật theo bối cảnh, hành động cá nhân và kết quả.`,
        tip: `Dùng chủ ngữ "I" cho phần việc bạn trực tiếp làm, tránh nói chung chung "we".`,
        turns: [
          [`Tell me about a challenging project where you used ${topSkill}.`, `Our team faced a tight deadline, and I took charge of ${topSkill}.`, `Nhóm mình gặp hạn gấp và mình trực tiếp phụ trách phần ${topSkill}.`],
          [`What specific action did you take yourself?`, `I mapped out the bottleneck and aligned everyone on ${secondSkill}.`, `Mình chỉ ra điểm nghẽn và thống nhất cả nhóm quanh phần ${secondSkill}.`],
          [`What was the final result?`, `We delivered on time and cut down repeated back-and-forth.`, `Cả nhóm bàn giao đúng hạn và giảm hẳn việc trao đổi vòng vo.`]
        ]
      },
      "68": {
        title: `Báo cáo & thảo luận công việc (${safeRole})`,
        goal: `Cập nhật tiến độ, nêu vướng mắc và chốt hành động rõ trong cuộc họp tiếng Anh.`,
        tip: `Kết thúc lượt nói bằng người phụ trách và mốc thời gian cụ thể.`,
        turns: [
          [`Can you give us a quick update on the ${topSkill} milestone?`, `The main part is done, and I'm finalizing ${secondSkill} today.`, `Phần chính đã xong, hôm nay mình đang hoàn thiện nốt ${secondSkill}.`],
          [`Is anything blocking you right now?`, `I need quick confirmation on scope before we move to the next step.`, `Mình cần xác nhận nhanh phạm vi trước khi sang bước tiếp theo.`],
          [`What's our next checkpoint?`, `I'll share the final update by four p.m. Vietnam time.`, `Mình sẽ gửi bản cập nhật cuối trước 4 giờ chiều giờ Việt Nam.`]
        ]
      }
    }
  }, inferredTrack);
}

function parseJsonFromLLM(text) {
  if (typeof text !== "string") return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(candidate.slice(start, end + 1)); }
  catch { return null; }
}

async function handlePersonalize(request, env) {
  if (!isJsonPostSafe(request)) return reply({ error: "forbidden" }, 403);
  const parsed = await readJsonBody(request, 32768);
  if (parsed.error) return reply({ error: "invalid_body" }, parsed.error);

  const track = ALLOWED_TRACKS.has(parsed.data.track) ? parsed.data.track : "general";
  const role = cleanStr(parsed.data.role, 120);
  const cvText = typeof parsed.data.cvText === "string" ? parsed.data.cvText.trim().slice(0, 10000) : "";
  const jdText = typeof parsed.data.jdText === "string" ? parsed.data.jdText.trim().slice(0, 10000) : "";
  if (!role && !cvText && !jdText) {
    return reply({ error: "empty_context" }, 400);
  }

  const byokKey = (request.headers.get("X-API-Key") || "").trim();
  const byokProvider = (request.headers.get("X-AI-Provider") || "").trim().toLowerCase();

  const systemPrompt = `You design personalized 90-day English speaking overlays for Vietnamese professionals (A2-B1 moving to international work).
Never invent fake years, companies, or achievements not in the user's CV/JD.
Return ONLY valid compact JSON matching this exact shape:
{
  "track": "general|tech|product|sales|ops|freelance",
  "role": "short target role",
  "target": "short Vietnamese summary of goal",
  "summary": "1-2 short Vietnamese sentences summarizing focus",
  "keywords": ["6-8 real English domain phrases from CV/JD"],
  "starPrompts": ["5 short Vietnamese STAR story prompts tailored to their CV/JD"],
  "dayOverrides": {
    "31": { "title": "Vietnamese title", "goal": "Vietnamese goal", "tip": "Vietnamese tip", "turns": [["Short English Q","Natural English A","Vietnamese translation"], ["Q2","A2","Vi2"], ["Q3","A3","Vi3"]] },
    "45": { "title": "...", "goal": "...", "tip": "...", "turns": [["Q1","A1","Vi1"], ["Q2","A2","Vi2"], ["Q3","A3","Vi3"]] },
    "68": { "title": "...", "goal": "...", "tip": "...", "turns": [["Q1","A1","Vi1"], ["Q2","A2","Vi2"], ["Q3","A3","Vi3"]] },
    "75": { "title": "...", "goal": "...", "tip": "...", "turns": [["Q1","A1","Vi1"], ["Q2","A2","Vi2"], ["Q3","A3","Vi3"]] }
  }
}`;
  const userPrompt = `Selected track: ${track}\nTarget role: ${role || "infer from CV/JD"}\n\nCV:\n${cvText || "(none)"}\n\nJD:\n${jdText || "(none)"}`;

  let llmRaw = null;
  let mode = "smart-local";

  try {
    if (byokKey && byokProvider === "gemini") {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(byokKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.4 }
        })
      });
      if (res.ok) {
        const json = await res.json();
        llmRaw = json?.candidates?.[0]?.content?.parts?.[0]?.text || null;
        mode = "gemini-byok";
      }
    } else if ((byokKey && byokProvider === "openai") || (!byokKey && !env?.AI && env?.OPENAI_API_KEY)) {
      const key = byokKey || env.OPENAI_API_KEY;
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          temperature: 0.4,
          messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }]
        })
      });
      if (res.ok) {
        const json = await res.json();
        llmRaw = json?.choices?.[0]?.message?.content || null;
        mode = byokKey ? "openai-byok" : "openai";
      }
    } else if (env?.AI && typeof env.AI.run === "function") {
      const model = env.AI_LLM_MODEL || "@cf/meta/llama-3.1-8b-instruct";
      const out = await env.AI.run(model, {
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
        response_format: { type: "json_object" },
        max_tokens: 1800,
        temperature: 0.3
      });
      const rawResp = typeof out === "string" ? out : (out?.response ?? out?.choices?.[0]?.message?.content ?? null);
      llmRaw = rawResp && typeof rawResp === "object" ? JSON.stringify(rawResp) : rawResp;
      mode = "workers-ai";
    } else if (env?.GEMINI_API_KEY) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.4 }
        })
      });
      if (res.ok) {
        const json = await res.json();
        llmRaw = json?.candidates?.[0]?.content?.parts?.[0]?.text || null;
        mode = "gemini";
      }
    }
  } catch {
    llmRaw = null;
  }

  const aiPlan = llmRaw ? sanitizePlan(parseJsonFromLLM(llmRaw), track) : null;
  const plan = aiPlan || extractLocalPlan({ track, role, cvText, jdText });
  return reply({ mode: aiPlan ? mode : "smart-local", plan });
}

const APP_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="116" fill="#6245d9"/><path fill="#ffffff" fill-opacity=".14" d="M256 76C140 76 72 144 72 246c0 58 20 96 58 134l-12 56 96-28c134 28 226-48 226-162 0-102-76-170-184-170Z"/><path stroke="#ffffff" stroke-width="34" stroke-linecap="round" d="M156 226v60m64-112v164m72-198v232m64-154v80"/></svg>`;

const MANIFEST_JSON = JSON.stringify({
  name: "Speak90 · Luyện nói 90 ngày",
  short_name: "Speak90",
  description: "Lộ trình 90 ngày luyện nói tiếng Anh theo CV, JD và công việc thực tế.",
  start_url: "/",
  display: "standalone",
  background_color: "#f8f8fc",
  theme_color: "#6245d9",
  lang: "vi",
  icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }]
});

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "GET" || request.method === "HEAD") {
      if (url.pathname === "/") {
        return new Response(page, {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "private, no-cache",
            "Referrer-Policy": "no-referrer",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; font-src 'self' data:; media-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'"
          }
        });
      }
      if (url.pathname === "/manifest.webmanifest") {
        return new Response(MANIFEST_JSON, {
          headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" }
        });
      }
      if (url.pathname === "/icon.svg") {
        return new Response(APP_ICON_SVG, {
          headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=604800", "X-Content-Type-Options": "nosniff" }
        });
      }
      if (url.pathname === "/sw.js") {
        return new Response(swCode, {
          headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" }
        });
      }
      if (url.pathname === "/capabilities") {
        return reply({
          ai: Boolean(env?.AI),
          tts: Boolean(env?.AI || env?.OPENAI_API_KEY),
          personalize: Boolean(env?.AI || env?.OPENAI_API_KEY || env?.GEMINI_API_KEY),
          r2Cache: Boolean(env?.AUDIO_CACHE)
        });
      }
    }

    if (url.pathname === "/tts") {
      if (request.method !== "POST") return reply(null, 405);
      return handleTTS(request, env, ctx);
    }
    if (url.pathname === "/personalize") {
      if (request.method !== "POST") return reply(null, 405);
      return handlePersonalize(request, env);
    }

    if (url.pathname !== "/progress") return reply(null, 404);
    const learner = await resolveLearner(request, env);
    if (!learner) return reply(null, 401);
    if (request.method === "GET" || request.method === "HEAD") {
      const { results } = await env.DB.prepare("SELECT item, value FROM progress WHERE learner=?").bind(learner).all();
      return reply(Object.fromEntries(results.map(row => [row.item, row.value])));
    }
    if (request.method !== "POST") return reply(null, 405);
    if (!isJsonPostSafe(request)) return reply(null, 403);
    const parsed = await readJsonBody(request, MAX_BODY_BYTES);
    if (parsed.error) return reply(null, parsed.error);
    const entries = Object.entries(parsed.data);
    if (!entries.length || entries.length > 10) return reply(null, 400);
    const invalidKeys = entries.filter(([k, v]) => !valid(k, v)).map(([k]) => k);
    if (invalidKeys.length) return reply({ error: "invalid_items", invalidKeys }, 400);
    const sql = "INSERT INTO progress(learner,item,value) VALUES(?,?,?) ON CONFLICT(learner,item) DO UPDATE SET value=excluded.value";
    await env.DB.batch(entries.map(([key, value]) => env.DB.prepare(sql).bind(learner, key, value)));
    return reply({ saved: true });
  }
};
