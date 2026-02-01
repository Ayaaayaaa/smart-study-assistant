// 
//  Content_Manager
//
//  Selects and publishes the next question as JSON (question_payload)
//  Uses data/questions.json
//

const igs = require("ingescape");
const commandLineArgs = require("command-line-args");
const fs = require("fs");
const path = require("path");
const { Content_Manager } = require("./src/content_manager");

const ioValueTypes = igs.ioValueTypes();

let verbose = false;
let networkDevice = "";
let port = 5670;
let agentName = "Content_Manager";
let igsCertPath = "";
let publicCertsDir = "";

const CM = new Content_Manager();

// ----------------- helpers -----------------
let lastPayload = null;
let lastQuestionId = null;       
let publishSeq = 0;

let QUESTIONS = null;
let QUESTIONS_PATH_USED = null;

function loadQuestionsOnce() {
  if (QUESTIONS) return QUESTIONS;

  const candidates = [
    process.env.QUESTIONS_PATH,
    path.resolve(__dirname, "..", "..", "data", "questions.json"),     
    path.resolve(process.cwd(), "data", "questions.json"),
    path.resolve(process.cwd(), "questions.json"),
  ].filter(Boolean);

  let filePath = null;
  for (const p of candidates) {
    if (fs.existsSync(p)) { filePath = p; break; }
  }
  if (!filePath) {
    throw new Error(
      "questions.json introuvable. Essaye de définir QUESTIONS_PATH ou vérifie data/questions.json.\n" +
      "Candidats testés:\n- " + candidates.join("\n- ")
    );
  }

  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("questions.json doit être un tableau");

  QUESTIONS = parsed;
  QUESTIONS_PATH_USED = filePath;
  igs.info(`[CM] Loaded ${QUESTIONS.length} questions from ${filePath}`);
  return QUESTIONS;
}

function safeJsonList(str) {
  if (!str || typeof str !== "string") return [];
  try {
    const v = JSON.parse(str);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function pickQuestion({ questions, targetMode, targetDifficulty, weakTopics, reviewQueue }) {
  if (!questions || questions.length === 0) return null;

  // 1) REVIEW: serve head of reviewQueue first
  if (targetMode === "REVIEW") {
    const ids = Array.isArray(reviewQueue) ? reviewQueue : [];
    if (ids.length > 0) {
      const q = questions.find(x => String(x.id ?? x.question_id) === String(ids[0]));
      if (q) return q;
    }
  }

  // 2) Filter by weak topics if present
  let pool = questions;
  if (Array.isArray(weakTopics) && weakTopics.length > 0) {
    const ws = new Set(weakTopics);
    const filtered = questions.filter(q => ws.has(q.topic));
    if (filtered.length > 0) pool = filtered;
  }

  // 3) Filter by difficulty with tolerance ±1
  const td = Number(targetDifficulty);
  if (Number.isFinite(td) && td > 0) {
    const filtered = pool.filter(q => Math.abs(Number(q.difficulty ?? td) - td) <= 1);
    if (filtered.length > 0) pool = filtered;
  }

  // 4) Avoid repeating last question if possible
  let candidates = pool;
  if (lastQuestionId) {
    const filtered = pool.filter(q => String(q.id ?? q.question_id) !== String(lastQuestionId));
    if (filtered.length > 0) candidates = filtered;
  }

  // 5) Random
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function buildPayload(q) {
  publishSeq += 1;
  return {
    seq: publishSeq,                 
    id: q.id ?? q.question_id,
    topic: q.topic ?? "",
    difficulty: q.difficulty ?? 1,
    question: q.prompt ?? q.question ?? q.statement ?? "",
    choices: q.choices ?? q.options ?? [],
    hint: q.hint ?? "",
    explanation: q.explanation ?? "",
    review: q.review ?? q.rappel ?? ""
  };
}

// ----------------- input callbacks -----------------
function Review_QueueInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  CM.setReview_QueueI(value);
}

function Weak_TopicsInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  CM.setWeak_TopicsI(value);
}

function Target_ModeInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  CM.setTarget_ModeI(value);
}

function Target_DifficultyInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  CM.setTarget_DifficultyI(value);
}

function Next_RequestInputCallback(_, name, __, value) {
  try {
    igs.info(name + " changed to " + value);
    CM.setNext_RequestI(value);

    const isTrue =
      value === true || value === 1 ||
      value === "1" || value === "true";

    if (!isTrue) return;

    const questions = loadQuestionsOnce();
    if (!questions || questions.length === 0) {
      igs.error("[CM] Aucune question chargée (questions.json vide ou introuvable).");
      return;
    }

    const targetMode = CM.getTarget_ModeI() || "QUIZ";
    const targetDifficulty = CM.getTarget_DifficultyI() || 2;
    const weakTopics = safeJsonList(CM.getWeak_TopicsI());
    const reviewQueue = safeJsonList(CM.getReview_QueueI());

    const q = pickQuestion({ questions, targetMode, targetDifficulty, weakTopics, reviewQueue });
    if (!q) {
      igs.error("[CM] No question found. Check data/questions.json");
      return;
    }

    const payload = buildPayload(q);

    if (!payload || !payload.id) {
      igs.error("[CM] ❌ Invalid question payload, abort publish");
      return;
    }

    lastPayload = payload;
    lastQuestionId = payload.id;

    CM.setHint_TextO(""); // reset quand on change de question

    CM.setQuestion_PayloadO(JSON.stringify(payload));
    igs.info(`[CM] Published question_payload: ${payload.id}`);
  } catch (e) {
    igs.error(`[CM] Exception in Next_RequestInputCallback: ${e.message}`);
    igs.error(e.stack || String(e));
  }
}

function Ui_EventInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  CM.setUi_EventI(value);

  if (String(value).trim() === "HINT" && lastPayload) {
    const hint = lastPayload.hint ?? "";
    CM.setHint_TextO(String(hint));
    igs.info("[CM] Published hint_text");
  }
}

// ----------------- CLI / boilerplate -----------------
const optionDefinitions = [
  { name: "verbose", alias: "v", type: Boolean },
  { name: "device", alias: "d", type: String },
  { name: "port", alias: "p", type: Number },
  { name: "name", alias: "n", type: String },
  { name: "igsCert", type: String },
  { name: "publicCerts", type: String },
  { name: "help", alias: "h", type: Boolean },
];

const options = commandLineArgs(optionDefinitions);
if (options.help) process.exit(0);
if (options.verbose) verbose = true;
if (options.device) networkDevice = options.device;
if (options.port) port = options.port;
if (options.name) agentName = options.name;
if (options.igsCert) igsCertPath = options.igsCert;
if (options.publicCerts) publicCertsDir = options.publicCerts;

igs.agentSetName(agentName);
igs.logSetConsole(verbose);
igs.logSetFile(true, null);
igs.logSetStream(verbose);
igs.definitionSetClass("Content_Manager");
igs.setCommandLine(process.argv.join(" "));

// Security
if (igsCertPath.length > 0) {
  if (fs.existsSync(igsCertPath)) igs.enableSecurity(igsCertPath, publicCertsDir);
  else process.exit(1);
}

// Network device fallback
if (!networkDevice) {
  const devices = igs.netDevicesList();
  const addresses = igs.netAddressesList();
  if (devices.length === 1) networkDevice = devices[0];
  else if (devices.length === 2 && (addresses[0] === "127.0.0.1" || addresses[1] === "127.0.0.1")) {
    networkDevice = (addresses[0] === "127.0.0.1") ? devices[1] : devices[0];
  } else process.exit(1);
}

// IO definitions
igs.inputCreate("review_queue", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("weak_topics", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("target_mode", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("target_difficulty", ioValueTypes.IGS_INTEGER_T, 0);
igs.inputCreate("next_request", ioValueTypes.IGS_BOOL_T, false);
igs.inputCreate("ui_event", ioValueTypes.IGS_STRING_T, "");

igs.outputCreate("question_payload", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("hint_text", ioValueTypes.IGS_STRING_T, "");

// Observe
igs.observeInput("review_queue", Review_QueueInputCallback, null);
igs.observeInput("weak_topics", Weak_TopicsInputCallback, null);
igs.observeInput("target_mode", Target_ModeInputCallback, null);
igs.observeInput("target_difficulty", Target_DifficultyInputCallback, null);
igs.observeInput("next_request", Next_RequestInputCallback, null);
igs.observeInput("ui_event", Ui_EventInputCallback, null);

// Start
igs.startWithDevice(networkDevice, port);

// Shutdown
igs.observeForcedStop(() => process.exit(0), null);
process.on("SIGINT", () => process.exit(0));
process.on("exit", () => { try { igs.stop(); } catch {} });
