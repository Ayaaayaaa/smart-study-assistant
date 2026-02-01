/*
 * Study_UI Web Frontend (vanilla JS) — FIX:
 * - Start déclenche Next automatiquement
 * - Hint affiche hint_text (SSE) + fallback sur question_payload.hint
 * - Skip utilise /api/skip (pas /api/next)
 * - Timer démarre sur nouvelle question et s'arrête sur submit
 * - Submit envoie question_id robuste (fallback si q.id absent)
 * - ✅ FIX SYNC: auto-next uniquement après réception du feedback correspondant (review_card.qid)
 */

const $ = (sel) => document.querySelector(sel);

// ---- UI state ----
let started = false;
let lastQid = null;
let questionShownAt = 0;

let timerInterval = null;
let questionStartTime = 0;

let latestState = {
  ui_state: "BOOT",
  question_payload: "",
  feedback_message: "",
  recommendation: "",
  explainability: "",
  review_card: "",
  estimator_explain: "",
  hint_text: "",
  lastUpdate: Date.now(),
};

// ---- Sync after submit (avoid race with feedback) ----
let pendingAutoNext = false;
let lastSubmittedQid = null;

// ---- Helpers ----
function safeJsonParse(str) {
  if (!str || typeof str !== "string") return null;
  try { return JSON.parse(str); } catch { return null; }
}

function nowMs() { return Date.now(); }

function setText(sel, txt) {
  const el = $(sel);
  if (!el) return;
  el.textContent = txt ?? "";
}

function showByStyle(sel, visible) {
  const el = $(sel);
  if (!el) return;
  el.style.display = visible ? "" : "none";
}

function setError(msg) {
  const box = $("#errorBox");
  if (!box) return;
  if (msg) {
    box.style.display = "";
    box.textContent = msg;
  } else {
    box.style.display = "none";
    box.textContent = "";
  }
}

function logEvent(line) {
  const el = $("#activityLog");
  if (!el) return;
  const prev = el.textContent === "(vide)" ? "" : el.textContent;
  const ts = new Date().toLocaleTimeString("fr-FR");
  el.textContent = `${ts}  ${line}\n` + prev;
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function prettyQuestion(qObj, raw) {
  if (!qObj) {
    return { id: "", topic: "", difficulty: 0, text: (raw || "").trim(), options: null, hint: "" };
  }

  const id = String(qObj.id ?? qObj.question_id ?? qObj.qid ?? "");
  const topic = String(qObj.topic ?? qObj.category ?? "");
  const difficulty = Number(qObj.difficulty ?? qObj.level ?? 0) || 0;
  const text = String(qObj.question ?? qObj.prompt ?? qObj.text ?? qObj.statement ?? raw ?? "").trim();

  const options = qObj.choices ?? qObj.options ?? qObj.answers ?? null;
  const normalizedOptions = Array.isArray(options)
    ? options.map((o) => (typeof o === "string" ? o : (o?.label ?? o?.text ?? String(o))))
    : null;

  const hint = String(qObj.hint ?? "");

  return { id, topic, difficulty, text, options: normalizedOptions, hint };
}

function getSelectedAnswer() {
  const checked = document.querySelector('input[name="answerChoice"]:checked');
  return checked ? checked.value : "";
}

function getConfidence() {
  const el = $("#confidenceSlider");
  const val = Number(el?.value ?? 5);
  return Math.max(0, Math.min(10, val));
}

async function postJson(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}${txt ? ` - ${txt}` : ""}`);
  }
  return res.json().catch(() => ({}));
}

// ---- Timer ----
function startTimer() {
  questionStartTime = Date.now();
  stopTimer();
  timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - questionStartTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    const timerValueEl = $("#timerValue");
    if (timerValueEl) {
      timerValueEl.textContent = `${minutes}:${String(seconds).padStart(2, "0")}`;
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
}

// ---- Rendering ----
function setConnection(ok) {
  const dot = $("#connectionDot");
  const text = $("#connectionText");
  if (dot) {
    dot.classList.toggle("ok", !!ok);
    dot.classList.toggle("bad", !ok);
  }
  if (text) text.textContent = ok ? "Connecté" : "Déconnecté";
}

function renderHintBox(hintText) {
  const hintContainer = $("#hintContainer");
  if (!hintContainer) return;

  hintContainer.innerHTML = hintText
    ? `<div style="margin-top:12px; padding:10px 12px; border-radius:12px; border:1px solid rgba(255,184,77,0.35); background:rgba(255,184,77,0.10);">
         <div style="font-weight:600; margin-bottom:6px;">💡 Indice</div>
         <div style="white-space:pre-wrap;">${escapeHtml(hintText)}</div>
       </div>`
    : "";
}

function setActionStatus(msg) {
  setText("#actionStatus", msg || "");
  if (msg) setTimeout(() => setText("#actionStatus", ""), 2000);
}

function renderQuestion(q) {
  // meta
  const metaParts = [];
  if (q.id) metaParts.push(`QID: ${q.id}`);
  if (q.topic) metaParts.push(`Topic: ${q.topic}`);
  if (q.difficulty) metaParts.push(`Difficulty: ${q.difficulty}`);
  setText("#questionMeta", metaParts.length ? metaParts.join(" • ") : "question: —");

  // texte
  setText("#questionText", q.text || "En attente d’une question…");
  setText("#questionSub", "");

  // options
  const container = $("#optionsContainer");
  if (!container) return;

  container.innerHTML = "";
  if (q.options && q.options.length > 0) {
    container.style.display = "";
    q.options.forEach((label, idx) => {
      const id = `opt_${idx}`;
      const row = document.createElement("label");
      row.className = "option";
      row.innerHTML = `
        <input type="radio" name="answerChoice" id="${id}" value="${escapeHtml(label)}" />
        <div>${escapeHtml(label)}</div>
      `;
      container.appendChild(row);
    });
  } else {
    container.style.display = "none";
    if (q.text && q.text.trim()) {
      setText("#questionSub", "⚠️ Cette question n'a pas de choix. (Ton dataset doit fournir choices[])");
    }
  }
}

function flashAction(msg) {
  const el = document.getElementById("actionStatus");
  if (!el) return;
  el.textContent = msg;
  setTimeout(() => (el.textContent = ""), 2000);
}

function computeEffectiveQid(q) {
  if (q?.id && String(q.id).trim()) return String(q.id).trim();
  const txt = (q?.text || "").trim();
  const opts = Array.isArray(q?.options) ? q.options.join("|") : "";
  if (!txt && !opts) return "";
  return `__text__${txt}__${opts}`;
}

function render() {
  setText("#uiStateBadge", `ui_state: ${latestState.ui_state || "—"}`);

  setText("#feedbackText", latestState.feedback_message || "—");

  const progLines = [
    latestState.recommendation ? `recommendation: ${latestState.recommendation}` : "",
    latestState.explainability ? `explainability: ${latestState.explainability}` : "",
    latestState.review_card ? `review_card: ${latestState.review_card}` : "",
    latestState.estimator_explain ? `estimator: ${latestState.estimator_explain}` : "",
  ].filter(Boolean).join("\n");
  setText("#progressText", progLines || "—");

  const cs = $("#confidenceSlider");
  const cv = $("#confidenceValue");
  if (cs && cv) cv.textContent = String(cs.value ?? "5");

  showByStyle("#startPanel", !started);
  showByStyle("#appPanel", started);

  if (!started) return;

  const qObj = safeJsonParse(latestState.question_payload);
  const q = prettyQuestion(qObj, latestState.question_payload);

  const effectiveQid = computeEffectiveQid(q);

  if (effectiveQid && effectiveQid !== lastQid) {
    lastQid = effectiveQid;
    questionShownAt = nowMs();
    logEvent(`Nouvelle question reçue (${q.id || "sans id"})`);

    renderHintBox("");
    startTimer();
  }

  renderQuestion(q);

  if (latestState.hint_text && latestState.hint_text.trim()) {
    renderHintBox(latestState.hint_text);
  }
}

// ---- Actions ----
async function onStart() {
  try {
    setError("");
    pendingAutoNext = false;
    lastSubmittedQid = null;

    await postJson("/api/start", {});
    started = true;
    logEvent("START demandé");

    showByStyle("#startPanel", false);
    showByStyle("#appPanel", true);

    await postJson("/api/next", {});
    logEvent("NEXT demandé (auto après START)");
  } catch (e) {
    setError(`Erreur start: ${e.message}`);
  }
}

async function onNext() {
  try {
    setError("");
    // ✅ si l'utilisateur force NEXT, on annule l'auto-next en attente
    pendingAutoNext = false;
    lastSubmittedQid = null;

    await postJson("/api/next", {});
    setActionStatus("➡️ Demande de la question suivante…");
    logEvent("NEXT demandé");
    flashAction("➡️ Question suivante…");
    setText("#feedbackText", "➡️ Chargement de la prochaine question…");
  } catch (e) {
    setError(`Erreur next: ${e.message}`);
  }
}

async function onSkip() {
  try {
    setError("");
    // ✅ annule auto-next en attente
    pendingAutoNext = false;
    lastSubmittedQid = null;

    await postJson("/api/skip", {});
    logEvent("SKIP demandé");
    setActionStatus("⏭️ Question passée…");
    flashAction("⏭️ Question passée");
  } catch (e) {
    setError(`Erreur skip: ${e.message}`);
  }
}

async function onHint() {
  try {
    setError("");

    await postJson("/api/hint", {});
    logEvent("HINT demandé");

    const qObj = safeJsonParse(latestState.question_payload);
    const q = prettyQuestion(qObj, latestState.question_payload);
    if ((!latestState.hint_text || !latestState.hint_text.trim()) && q.hint) {
      renderHintBox(q.hint);
    }
  } catch (e) {
    setError(`Erreur hint: ${e.message}`);
  }
}

async function onSubmit() {
  try {
    setError("");

    const qObj = safeJsonParse(latestState.question_payload);
    const q = prettyQuestion(qObj, latestState.question_payload);

    const answer = getSelectedAnswer();
    setActionStatus("✅ Réponse envoyée…");

    if (!answer) {
      setError("Choisis une option avant de soumettre.");
      return;
    }

    const responseTimeMs = questionShownAt ? Math.max(0, nowMs() - questionShownAt) : 0;
    const effectiveQid = computeEffectiveQid(q);

    // ✅ arm auto-next but wait for matching feedback (review_card.qid)
    pendingAutoNext = true;
    lastSubmittedQid = effectiveQid;

    await postJson("/api/submit", {
      answer,
      confidence_after: getConfidence(),
      question_id: effectiveQid,
      topic: q.topic,
      difficulty: q.difficulty,
      response_time_ms: responseTimeMs,
    });

    setText("#feedbackText", "✅ Réponse envoyée… (en attente du feedback)");
    stopTimer();
    logEvent(`SUBMIT envoyé (qid=${effectiveQid || "?"})`);
    flashAction("✅ Réponse envoyée");

    // ❌ IMPORTANT: plus de /api/next ici
  } catch (e) {
    setError(`Erreur submit: ${e.message}`);
    pendingAutoNext = false;
    lastSubmittedQid = null;
  }
}

// ---- SSE ----
function connectSSE() {
  const es = new EventSource("/events");

  es.onopen = () => {
    setConnection(true);
    logEvent("SSE connecté");
  };

  es.onmessage = (evt) => {
    try { latestState = JSON.parse(evt.data); } catch {}
    render();

    // ✅ Trigger NEXT only when feedback for the submitted qid arrives
    if (pendingAutoNext && lastSubmittedQid) {
      try {
        const rc = JSON.parse(latestState.review_card || "{}");
        const rcQid = String(rc?.qid ?? "").trim();

        if (rcQid && rcQid === String(lastSubmittedQid).trim()) {
          const qidToLog = lastSubmittedQid;

          pendingAutoNext = false;
          lastSubmittedQid = null;

          postJson("/api/next", {})
            .then(() => logEvent(`NEXT demandé (auto après feedback qid=${qidToLog})`))
            .catch((e) => setError(`Erreur next(auto): ${e.message}`));
        }
      } catch {
        // ignore parse errors
      }
    }
  };

  es.onerror = () => {
    setConnection(false);
    logEvent("SSE erreur / reconnexion…");
  };
}

// ---- Wire UI ----
window.addEventListener("DOMContentLoaded", () => {
  $("#startBtn")?.addEventListener("click", onStart);
  $("#btnHint")?.addEventListener("click", onHint);
  $("#btnNext")?.addEventListener("click", onNext);
  $("#btnSkip")?.addEventListener("click", onSkip);
  $("#btnSubmit")?.addEventListener("click", onSubmit);

  $("#confidenceSlider")?.addEventListener("input", () => {
    setText("#confidenceValue", String($("#confidenceSlider")?.value ?? "5"));
  });

  started = false;
  setConnection(false);
  render();
  connectSSE();
});
