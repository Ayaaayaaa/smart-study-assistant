//
//  Interaction_Logger
//

const igs = require('ingescape');
const commandLineArgs = require('command-line-args');
const fs = require('fs');
const { Interaction_Logger } = require("./src/interaction_logger");

const ioValueTypes = igs.ioValueTypes();

let verbose = false;
let networkDevice = "";
let port = 5670;
let agentName = "Interaction_Logger";
let igsCertPath = "";
let publicCertsDir = "";

const InteractionLogger = new Interaction_Logger();

// --- Session aggregation ---
let total = 0;
let correct = 0;
let sumTime = 0;
let lastQuestionId = null;
let lastTopic = null;

// Pending submit handling (fix race)
let pendingSubmit = false;
let pendingRt = 0;
let pendingQp = null;

function safeJson(v, fallback) {
  if (!v || typeof v !== 'string') return fallback;
  try { return JSON.parse(v); } catch { return fallback; }
}

// Dedup outputs
let lastUiState = "";
let lastSessionStats = "";

function publish() {
  const qp = safeJson(InteractionLogger.getQuestion_PayloadI(), null);
  const uiEvent = (InteractionLogger.getUi_EventI() || '').trim();
  const stressLevel = Number(InteractionLogger.getStress_LevelI() ?? 0);
  const fatigueLevel = Number(InteractionLogger.getFatigue_LevelI() ?? 0);
  const recommendation = (InteractionLogger.getRecommendationI() || '').trim();
  const learningExplain = (InteractionLogger.getLearning_ExplainI() || '').trim();
  const policyTrace = safeJson(InteractionLogger.getPolicy_TraceI(), null);

  const sessionStats = {
    total_questions: total,
    correct_questions: correct,
    accuracy: total ? correct / total : 0,
    avg_time_ms: total ? Math.round(sumTime / total) : 0,
    last_question_id: lastQuestionId,
    last_topic: lastTopic,
    last_ui_event: uiEvent
  };

  const uiState = {
    fatigue_level: fatigueLevel,
    stress_level: stressLevel,
    recommendation,
    last_question: qp ? { id: qp.id, topic: qp.topic, difficulty: qp.difficulty } : null,
    last_learning_explain: learningExplain || null,
    last_policy_rules: policyTrace?.rules_fired || null
  };

  const ssStr = JSON.stringify(sessionStats);
  const uiStr = JSON.stringify(uiState);

  if (ssStr !== lastSessionStats) {
    InteractionLogger.setSession_StatsO(ssStr);
    lastSessionStats = ssStr;
  }
  if (uiStr !== lastUiState) {
    InteractionLogger.setUi_StateO(uiStr);
    lastUiState = uiStr;
  }
}

function onSubmitEvent() {
  // Take snapshot now, but don't count until is_correct arrives
  pendingSubmit = true;
  pendingRt = Number(InteractionLogger.getResponse_Time_MsI() ?? 0);
  pendingQp = safeJson(InteractionLogger.getQuestion_PayloadI(), null);
  publish();
}

function finalizeAttemptIfPossible() {
  if (!pendingSubmit) return;

  const isCorrect = !!InteractionLogger.getIs_CorrectI();

  total += 1;
  if (isCorrect) correct += 1;

  if (pendingRt > 0) sumTime += pendingRt;

  if (pendingQp?.id) lastQuestionId = pendingQp.id;
  if (pendingQp?.topic) lastTopic = pendingQp.topic;

  pendingSubmit = false;
  pendingRt = 0;
  pendingQp = null;

  publish();
}

// ---- Input callbacks ----
function Learning_ExplainInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setLearning_ExplainI(value);
  publish();
}
function Policy_TraceInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setPolicy_TraceI(value);
  publish();
}
function RecommendationInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setRecommendationI(value);
  publish();
}
function Fatigue_LevelInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setFatigue_LevelI(value);
  publish();
}
function Stress_LevelInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setStress_LevelI(value);
  publish();
}
function Self_FatigueInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setSelf_FatigueI(value);
  publish();
}
function Self_StressInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setSelf_StressI(value);
  publish();
}
function Response_Time_MsInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setResponse_Time_MsI(value);
  // don't finalize here; wait for is_correct
  publish();
}
function Is_CorrectInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setIs_CorrectI(value);
  finalizeAttemptIfPossible();
}
function Question_PayloadInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setQuestion_PayloadI(value);
  publish();
}
function Ui_EventInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  InteractionLogger.setUi_EventI(value);
  const uiEvent = (value || '').trim();
  if (uiEvent === 'SUBMIT') onSubmitEvent();
  else publish();
}

// ---- CLI ----
const optionDefinitions = [
  { name: 'verbose', alias: 'v', type: Boolean },
  { name: 'device', alias: 'd', type: String },
  { name: 'port', alias: 'p', type: Number },
  { name: 'name', alias: 'n', type: String },
  { name: 'igsCert', type: String },
  { name: 'publicCerts', type: String },
  { name: 'help', alias: 'h', type: Boolean }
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
igs.definitionSetClass("Interaction_Logger");
igs.setCommandLine(process.argv.join(" "));

if (igsCertPath.length > 0) {
  if (fs.existsSync(igsCertPath)) igs.enableSecurity(igsCertPath, publicCertsDir);
  else process.exit(1);
}

if (!networkDevice) {
  const devices = igs.netDevicesList();
  const addresses = igs.netAddressesList();
  if (devices.length === 1) networkDevice = devices[0];
  else if (devices.length === 2 && (addresses[0] === "127.0.0.1" || addresses[1] === "127.0.0.1")) {
    networkDevice = (addresses[0] === "127.0.0.1") ? devices[1] : devices[0];
  } else process.exit(1);
}

// IO
igs.inputCreate("learning_explain", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("policy_trace", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("recommendation", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("fatigue_level", ioValueTypes.IGS_DOUBLE_T, 0);
igs.inputCreate("stress_level", ioValueTypes.IGS_DOUBLE_T, 0);
igs.inputCreate("self_fatigue", ioValueTypes.IGS_INTEGER_T, 0);
igs.inputCreate("self_stress", ioValueTypes.IGS_INTEGER_T, 0);
igs.inputCreate("response_time_ms", ioValueTypes.IGS_INTEGER_T, 0);
igs.inputCreate("is_correct", ioValueTypes.IGS_BOOL_T, false);
igs.inputCreate("question_payload", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("ui_event", ioValueTypes.IGS_STRING_T, "");

igs.outputCreate("ui_state", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("session_stats", ioValueTypes.IGS_STRING_T, "");

igs.observeInput("learning_explain", Learning_ExplainInputCallback, null);
igs.observeInput("policy_trace", Policy_TraceInputCallback, null);
igs.observeInput("recommendation", RecommendationInputCallback, null);
igs.observeInput("fatigue_level", Fatigue_LevelInputCallback, null);
igs.observeInput("stress_level", Stress_LevelInputCallback, null);
igs.observeInput("self_fatigue", Self_FatigueInputCallback, null);
igs.observeInput("self_stress", Self_StressInputCallback, null);
igs.observeInput("response_time_ms", Response_Time_MsInputCallback, null);
igs.observeInput("is_correct", Is_CorrectInputCallback, null);
igs.observeInput("question_payload", Question_PayloadInputCallback, null);
igs.observeInput("ui_event", Ui_EventInputCallback, null);

igs.startWithDevice(networkDevice, port);
igs.observeForcedStop(() => process.exit(0), null);
process.on('SIGINT', () => process.exit(0));
process.on('exit', () => { try { igs.stop(); } catch {} });
