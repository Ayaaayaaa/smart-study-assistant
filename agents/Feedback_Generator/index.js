//
//  Feedback_Generator
//
//  Computes correctness + feedback from (question_id, answer) using data/questions.json
//

const igs = require("ingescape");
const commandLineArgs = require("command-line-args");
const fs = require("fs");
const path = require("path");
const { Feedback_Generator } = require("./src/feedback_generator");

const ioValueTypes = igs.ioValueTypes();
let feedbackSeq = 0;

let verbose = false;
let networkDevice = "";
let port = 5670;
let agentName = "Feedback_Generator";
let igsCertPath = "";
let publicCertsDir = "";

const FG = new Feedback_Generator();

// ----------------- helpers -----------------
let QUESTIONS = null;

function loadQuestionsOnce() {
  if (QUESTIONS) return QUESTIONS;

  // ✅ Path stable: agents/Feedback_Generator/index.js -> agents/data/questions.json (2 levels up + data)
  const filePath = path.resolve(__dirname, "..", "..", "data", "questions.json");

  if (!fs.existsSync(filePath)) {
    igs.error(`[FG] questions.json introuvable: ${filePath}`);
    QUESTIONS = [];
    return QUESTIONS;
  }

  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("questions.json doit être un tableau");
  QUESTIONS = parsed;

  igs.info(`[FG] Loaded ${QUESTIONS.length} questions from ${filePath}`);
  return QUESTIONS;
}

function findQuestionById(qid) {
  const qs = loadQuestionsOnce();
  return qs.find(q => String(q.id ?? q.question_id).trim() === String(qid).trim()) || null;
}

function norm(s) {
  return String(s ?? "").trim();
}

function computeIsCorrect(q, answerRaw) {
  const ans = norm(answerRaw);
  if (!q || !ans) return false;

  const idx = Number(q.answerIndex ?? q.correctIndex);
  const hasChoices = Array.isArray(q.choices ?? q.options);
  const choices = q.choices ?? q.options ?? [];

  const correct =
    (hasChoices && Number.isInteger(idx) && idx >= 0 && idx < choices.length)
      ? String(choices[idx]).trim()
      : null;

  if (!correct) return false;

  // 1) texte exact
  if (ans === correct) return true;

  // 2) "1/2/3/4" (1-based)
  const asNum = Number(ans);
  if (Number.isInteger(asNum) && asNum >= 1 && asNum <= choices.length) {
    return String(choices[asNum - 1]).trim() === correct;
  }

  // 3) tolérance casse/espaces
  if (ans.toLowerCase() === correct.toLowerCase()) return true;

  return false;
}

let lastSig = null;

function maybeGenerateFeedback() {
  const qid = norm(FG.getQuestion_IdI());
  const answer = norm(FG.getAnswerI());

  // ✅ ignore "events" if Study_UI ever sends those values as question_id by mistake
  if (["START", "NEXT", "HINT", "SKIP", "SUBMIT", "PASS"].includes(qid)) return;

  if (!qid || !answer) return;

  const sig = `${qid}::${answer}`;
  if (sig === lastSig) return;

  const q = findQuestionById(qid);
  igs.info(
    `[FG] qid=${qid} found=${!!q} idx=${q?.answerIndex ?? q?.correctIndex} ` +
      `correct=${q?.choices?.[q?.answerIndex] ?? q?.options?.[q?.correctIndex] ?? ""}`
  );

  const ok = computeIsCorrect(q, answer);

  FG.setIs_CorrectO(ok);

  if (ok) {
    feedbackSeq += 1;
    FG.setFeedback_MessageO(`✅ Correct ! (n°${feedbackSeq})`);
  } else {
    const idx = Number(q?.answerIndex ?? q?.correctIndex);
    const choices = q?.choices ?? q?.options ?? [];
    const correct =
      (Array.isArray(choices) && Number.isFinite(idx) && idx >= 0 && idx < choices.length)
        ? choices[idx]
        : (q?.correctAnswer ?? null);

    FG.setFeedback_MessageO(
      `❌ Incorrect (n°${feedbackSeq}).${correct ? ` Réponse attendue : ${correct}` : ""}`
    );
  }

  const explanation = q?.explanation || q?.review || q?.rappel || "";
  FG.setExplainabilityO(explanation ? `Pourquoi : ${explanation}` : "");

  const rt = Number(FG.getResponse_Time_MsI() ?? 0);
  const card = {
    qid,
    topic: q?.topic ?? "",
    action: ok ? "keep-going" : "review",
    tips: [
      ok ? "Continue sur ce rythme." : "Refais la question demain (mode REVIEW).",
      FG.getHint_UsedI() ? "Essaie sans indice la prochaine fois." : null,
      rt > 20000 ? "Travaille la rapidité (flashcards)." : null,
    ].filter(Boolean),
  };
  FG.setReview_CardO(JSON.stringify(card));

  igs.info(`[FG] Generated feedback for qid=${qid} ok=${ok}`);
  lastSig = sig;
}

// ----------------- input callbacks -----------------
function Mastery_By_TopicInputCallback(_, name, __, value) { FG.setMastery_By_TopicI(value); }
function Adaptation_ReasonInputCallback(_, name, __, value) { FG.setAdaptation_ReasonI(value); }
function RecommendationInputCallback(_, name, __, value) { FG.setRecommendationI(value); }
function Fatigue_LevelInputCallback(_, name, __, value) { FG.setFatigue_LevelI(value); }
function Stress_LevelInputCallback(_, name, __, value) { FG.setStress_LevelI(value); }
function Question_PayloadInputCallback(_, name, __, value) { FG.setQuestion_PayloadI(value); }

function Question_IdInputCallback(_, name, __, value) { FG.setQuestion_IdI(value); maybeGenerateFeedback(); }
function AnswerInputCallback(_, name, __, value) { FG.setAnswerI(value); maybeGenerateFeedback(); }
function Response_Time_MsInputCallback(_, name, __, value) {
  FG.setResponse_Time_MsI(value);
  maybeGenerateFeedback();
}
function Hint_UsedInputCallback(_, name, __, value) { FG.setHint_UsedI(value); }
function Skip_UsedInputCallback(_, name, __, value) { FG.setSkip_UsedI(value); }

function Ui_EventInputCallback(_, name, __, value) {
  const ev = String(value ?? "").trim();
  igs.info(`[FG] ui_event=${ev}`);

  // If you want feedback only on SUBMIT, keep this
  if (ev === "SUBMIT") {
    maybeGenerateFeedback();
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
igs.definitionSetClass("Feedback_Generator");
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

// ----------------- IO definitions -----------------

// Inputs
igs.inputCreate("mastery_by_topic", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("adaptation_reason", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("recommendation", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("fatigue_level", ioValueTypes.IGS_DOUBLE_T, 0);
igs.inputCreate("stress_level", ioValueTypes.IGS_DOUBLE_T, 0);
igs.inputCreate("question_payload", ioValueTypes.IGS_STRING_T, "");

igs.inputCreate("ui_event", ioValueTypes.IGS_STRING_T, "");

igs.inputCreate("question_id", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("answer", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("response_time_ms", ioValueTypes.IGS_INTEGER_T, 0);
igs.inputCreate("hint_used", ioValueTypes.IGS_BOOL_T, false);
igs.inputCreate("skip_used", ioValueTypes.IGS_BOOL_T, false);

// Outputs
igs.outputCreate("is_correct", ioValueTypes.IGS_BOOL_T, false);
igs.outputCreate("explainability", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("feedback_message", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("review_card", ioValueTypes.IGS_STRING_T, "");

// Observe
igs.observeInput("mastery_by_topic", Mastery_By_TopicInputCallback, null);
igs.observeInput("adaptation_reason", Adaptation_ReasonInputCallback, null);
igs.observeInput("recommendation", RecommendationInputCallback, null);
igs.observeInput("fatigue_level", Fatigue_LevelInputCallback, null);
igs.observeInput("stress_level", Stress_LevelInputCallback, null);
igs.observeInput("question_payload", Question_PayloadInputCallback, null);

igs.observeInput("ui_event", Ui_EventInputCallback, null);

igs.observeInput("question_id", Question_IdInputCallback, null);
igs.observeInput("answer", AnswerInputCallback, null);
igs.observeInput("response_time_ms", Response_Time_MsInputCallback, null);
igs.observeInput("hint_used", Hint_UsedInputCallback, null);
igs.observeInput("skip_used", Skip_UsedInputCallback, null);

// Start
igs.startWithDevice(networkDevice, port);

// Shutdown
igs.observeForcedStop(() => process.exit(0), null);
process.on("SIGINT", () => process.exit(0));
process.on("exit", () => { try { igs.stop(); } catch {} });
