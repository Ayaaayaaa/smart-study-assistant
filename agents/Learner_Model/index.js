//
//  Learner_Model
//

const igs = require("ingescape");
const commandLineArgs = require("command-line-args");
const fs = require("fs");
const Learner_Model = require("./src/learner_model").Learner_Model;

const ioValueTypes = igs.ioValueTypes();

let verbose = false;
let networkDevice = "";
let port = 5670;
let agentName = "Learner_Model";
let igsCertPath = "";
let publicCertsDir = "";

let LearnerModel = new Learner_Model();

// --- Learner state (in-memory, explicable rules) ---
let mastery = {};      // topic -> [0..1]
let reviewQueue = [];  // question ids
let lastProcessedSig = null;

let pendingSubmit = false;

function clamp(x, a, b) {
  return Math.max(a, Math.min(b, x));
}

function safeParseJson(v, fallback) {
  if (!v || typeof v !== "string") return fallback;
  try { return JSON.parse(v); } catch { return fallback; }
}

function maybeProcessAttempt() {
  if (!pendingSubmit) return;

  const qid = (LearnerModel.getQuestion_IdI() || "").trim();
  const topic = (LearnerModel.getTopicI() || "").trim();
  const difficulty = Number(LearnerModel.getDifficultyI() ?? 0);
  const isCorrect = !!LearnerModel.getIs_CorrectI();
  const rt = Number(LearnerModel.getResponse_Time_MsI() ?? 0);

  // attendre d’avoir TOUT
  if (!qid || !topic || !Number.isFinite(difficulty) || difficulty <= 0) return;
  if (!Number.isFinite(rt) || rt < 0) return;

  const sig = `${qid}::${topic}::${difficulty}::${isCorrect}::${rt}`;
  if (sig === lastProcessedSig) {
    pendingSubmit = false;
    return;
  }

  const prev = typeof mastery[topic] === "number" ? mastery[topic] : 0.5;
  let delta = (isCorrect ? 0.08 : -0.06) * (1 + difficulty / 5);
  if (rt > 20000) delta *= 0.7;
  if (rt > 0 && rt < 6000 && isCorrect) delta *= 1.2;

  const next = clamp(prev + delta, 0, 1);
  mastery[topic] = next;

  const shouldReview = (!isCorrect) || (rt > 20000);
  if (shouldReview) {
    reviewQueue = reviewQueue.filter(x => x !== qid);
    reviewQueue.unshift(qid);
    if (reviewQueue.length > 10) reviewQueue = reviewQueue.slice(0, 10);
  } else {
  
    reviewQueue = reviewQueue.filter(x => x !== qid);
  }

  const weakTopics = Object.entries(mastery)
    .filter(([_, m]) => m < 0.45)
    .sort((a, b) => a[1] - b[1])
    .map(([t]) => t);

  LearnerModel.setMastery_By_TopicO(JSON.stringify(mastery));
  LearnerModel.setWeak_TopicsO(JSON.stringify(weakTopics));
  LearnerModel.setReview_QueueO(JSON.stringify(reviewQueue));
  LearnerModel.setLearning_ExplainO(
    `Updated mastery for ${topic}: ${prev.toFixed(2)} → ${next.toFixed(2)} ` +
    `(difficulty=${difficulty}, ${isCorrect ? "correct" : "incorrect"}, time=${rt}ms).` +
    (shouldReview ? ` Added ${qid} to review_queue.` : "")
  );

  lastProcessedSig = sig;
  pendingSubmit = false; 
}

// ----------------- inputs callbacks -----------------
function Ui_EventInputCallback(_, name, __, value) {
  const ev = String(value ?? "").trim();
  igs.info(name + " changed to " + ev);
  LearnerModel.setUi_EventI(ev);

  if (ev === "SUBMIT") {
    pendingSubmit = true;
    maybeProcessAttempt(); // try immediately
  }
}

function Fatigue_LevelInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  LearnerModel.setFatigue_LevelI(value);
}

function Stress_LevelInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  LearnerModel.setStress_LevelI(value);
}

function Is_CorrectInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  LearnerModel.setIs_CorrectI(value);
  maybeProcessAttempt();
}

function Response_Time_MsInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  LearnerModel.setResponse_Time_MsI(value);
  maybeProcessAttempt();
}

function DifficultyInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  LearnerModel.setDifficultyI(value);
  maybeProcessAttempt();
}

function TopicInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  LearnerModel.setTopicI(value);
  maybeProcessAttempt();
}

function Question_IdInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  LearnerModel.setQuestion_IdI(value);
  maybeProcessAttempt();
}

// ----------------- CLI -----------------
function printUsage() {
  console.info("Usage examples:");
  console.info("    node index.js --verbose --device en0 --port 5670");
}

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
if (options.help) { printUsage(); process.exit(0); }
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
igs.definitionSetClass("Learner_Model");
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
igs.inputCreate("ui_event", ioValueTypes.IGS_STRING_T, "");     
igs.inputCreate("question_id", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("topic", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("difficulty", ioValueTypes.IGS_INTEGER_T, 0);
igs.inputCreate("is_correct", ioValueTypes.IGS_BOOL_T, false);
igs.inputCreate("response_time_ms", ioValueTypes.IGS_INTEGER_T, 0);
igs.inputCreate("fatigue_level", ioValueTypes.IGS_DOUBLE_T, 0);
igs.inputCreate("stress_level", ioValueTypes.IGS_DOUBLE_T, 0);

igs.outputCreate("mastery_by_topic", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("weak_topics", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("review_queue", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("learning_explain", ioValueTypes.IGS_STRING_T, "");

// Observe
igs.observeInput("ui_event", Ui_EventInputCallback, null);       
igs.observeInput("question_id", Question_IdInputCallback, null);
igs.observeInput("topic", TopicInputCallback, null);
igs.observeInput("difficulty", DifficultyInputCallback, null);
igs.observeInput("is_correct", Is_CorrectInputCallback, null);
igs.observeInput("response_time_ms", Response_Time_MsInputCallback, null);
igs.observeInput("fatigue_level", Fatigue_LevelInputCallback, null);
igs.observeInput("stress_level", Stress_LevelInputCallback, null);

// Start
igs.startWithDevice(networkDevice, port);

// Shutdown
igs.observeForcedStop(() => process.exit(0), null);
process.on("SIGINT", () => process.exit(0));
process.on("exit", () => { try { igs.stop(); } catch {} });
