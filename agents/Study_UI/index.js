//
//  Study_UI
//
//  Web-enabled UI agent for the Smart Study Assistant (Ingescape).
//  - Publishes user actions (START/NEXT/HINT/SKIP/SUBMIT)
//  - Receives system outputs as inputs (question_payload, feedback, recommendation...)
//  - Optional local web interface (--web) on http://localhost:3000
//

const igs = require("ingescape");
const commandLineArgs = require("command-line-args");
const fs = require("fs");
const Study_Ui = require("./src/study_ui").Study_Ui;

const ioValueTypes = igs.ioValueTypes();

let verbose = false;
let networkDevice = "";
let port = 5670;
let agentName = "Study_UI";
let igsCertPath = "";
let publicCertsDir = "";
let webServerEnabled = false;

const StudyUI = new Study_Ui();

// ---- Runtime state used by the web UI ----
const currentState = {
  question_payload: "",
  recommendation: "",
  feedback_message: "",
  explainability: "",
  review_card: "",
  ui_state: "",
  estimator_explain: "",
  hint_text: "",
  lastUpdate: Date.now(),
};

let lastQuestion = null;     // parsed JSON question
let questionStartTs = 0;     // used to compute response_time_ms
let hintUsedThisQuestion = false;
let skipUsedThisQuestion = false;

function safeJsonParse(str) {
  try { return JSON.parse(str); } catch { return null; }
}

function updateState(field, value, webServer) {
  currentState[field] = value;
  currentState.lastUpdate = Date.now();
  if (webServer && typeof webServer.notifyClients === "function") {
    webServer.notifyClients(currentState);
  }
}

// ---- Outputs helpers ----
function pulseNext() {
  StudyUI.setUi_EventO("NEXT");
  StudyUI.setNext_RequestO(true);
  igs.info("📤 Published: ui_event='NEXT', next_request=true");

  setTimeout(() => {
    StudyUI.setNext_RequestO(false);
    igs.info("📤 Published: next_request=false");
  }, 400);
}

function publishStart(webServer) {
  hintUsedThisQuestion = false;
  skipUsedThisQuestion = false;

  StudyUI.setUi_EventO("START");
  igs.info("📤 Published: ui_event='START'");

  pulseNext();

  updateState("feedback_message", "", webServer);
  updateState("recommendation", "", webServer);
  updateState("explainability", "", webServer);
  updateState("hint_text", "", webServer);
}

function publishHint(webServer) {
  hintUsedThisQuestion = true;

  StudyUI.setUi_EventO("HINT");
  StudyUI.setHint_UsedO(true);
  igs.info("📤 Published: ui_event='HINT', hint_used=true");

  setTimeout(() => StudyUI.setHint_UsedO(false), 300);
}

function publishSkip(webServer) {
  skipUsedThisQuestion = true;

  StudyUI.setUi_EventO("SKIP");
  StudyUI.setSkip_UsedO(true);
  igs.info("📤 Published: ui_event='SKIP', skip_used=true");

  setTimeout(() => StudyUI.setSkip_UsedO(false), 300);
  setTimeout(pulseNext, 250);
}

function clampInt(x, a, b) {
  return Math.max(a, Math.min(b, x));
}

function publishSubmit(body, webServer) {
  const answer = body?.answer;
  const confidenceAfter = body?.confidence_after ?? body?.confidence;

  const elapsed = Number.isFinite(Number(body?.response_time_ms))
    ? Math.max(0, Number(body.response_time_ms))
    : (questionStartTs ? Math.max(200, Date.now() - questionStartTs) : 0);

  const fallbackQid =
    (lastQuestion && (lastQuestion.id ?? lastQuestion.question_id)) ? String(lastQuestion.id ?? lastQuestion.question_id) : "";

  const qid = String(body?.question_id ?? fallbackQid ?? "");
  const topic = String(body?.topic ?? lastQuestion?.topic ?? "");
  const difficulty = Number(body?.difficulty ?? lastQuestion?.difficulty ?? 0);

  StudyUI.setUi_EventO("SUBMIT");
  StudyUI.setAnswerO(String(answer ?? ""));
  StudyUI.setConfidence_AfterO(clampInt(Number(confidenceAfter ?? 5), 0, 10));
  StudyUI.setQuestion_IdO(qid);
  StudyUI.setTopicO(topic);
  StudyUI.setDifficultyO(Number.isFinite(difficulty) ? difficulty : 0);
  StudyUI.setResponse_Time_MsO(elapsed);
  StudyUI.setHint_UsedO(Boolean(body?.hint_used ?? hintUsedThisQuestion));
  StudyUI.setSkip_UsedO(Boolean(body?.skip_used ?? skipUsedThisQuestion));

  igs.info(
    `📤 Published: ui_event='SUBMIT', qid='${qid}', answer='${answer}', confidence=${confidenceAfter}, time_ms=${elapsed}`
  );

  hintUsedThisQuestion = false;
  skipUsedThisQuestion = false;
}

// ---- Input callbacks (values coming from other agents) ----
let webServer = null;

function Estimator_ExplainInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  StudyUI.setEstimator_ExplainI(value);
  updateState("estimator_explain", value, webServer);
}

function Ui_StateInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  StudyUI.setUi_StateI(value);
  updateState("ui_state", value, webServer);
}

function ExplainabilityInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  StudyUI.setExplainabilityI(value);
  updateState("explainability", value, webServer);
}

function RecommendationInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  StudyUI.setRecommendationI(value);
  updateState("recommendation", value, webServer);
}

function Feedback_MessageInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  StudyUI.setFeedback_MessageI(value);
  updateState("feedback_message", value, webServer);
}

function Review_CardInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  StudyUI.setReview_CardI(value);
  updateState("review_card", value, webServer);
}

function Question_PayloadInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  StudyUI.setQuestion_PayloadI(value);
  updateState("question_payload", value, webServer);

  const parsed = (typeof value === "string") ? safeJsonParse(value) : null;
  if (parsed) {
    lastQuestion = parsed;
    questionStartTs = Date.now();
    hintUsedThisQuestion = false;
    skipUsedThisQuestion = false;
    updateState("hint_text", "", webServer); // reset hint affiché
  }
}

function Hint_TextInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  StudyUI.setHint_TextI(value);
  updateState("hint_text", value, webServer);
}

// ---- CLI ----
function printUsage() {
  console.info("Usage examples:");
  console.info("    node index.js --verbose --device en0 --port 5670 --web");
  console.info("\nIngescape parameters:");
  console.info("--verbose : enable verbose mode (default: disabled)");
  console.info("--device device_name : network device to use (if several are available)");
  console.info("--port port_number : autodiscovery port (default: " + port + ")");
  console.info("--name agent_name : published agent name (default: " + agentName + ")");
  console.info("--web : enable local web UI on port 3000 (default: disabled)");
  console.info("Security:");
  console.info("--igsCert filePath : private certificate for secure platform");
  console.info("--publicCerts directoryPath : directory containing public certs");
}

const optionDefinitions = [
  { name: "verbose", alias: "v", type: Boolean },
  { name: "device", alias: "d", type: String },
  { name: "port", alias: "p", type: Number },
  { name: "name", alias: "n", type: String },
  { name: "igsCert", type: String },
  { name: "publicCerts", type: String },
  { name: "web", alias: "w", type: Boolean },
  { name: "help", alias: "h", type: Boolean },
];

const options = commandLineArgs(optionDefinitions);
if (options.help) {
  printUsage();
  process.exit(0);
}
if (options.verbose) verbose = true;
if (options.device) networkDevice = options.device;
if (options.port) port = options.port;
if (options.name) agentName = options.name;
if (options.igsCert) igsCertPath = options.igsCert;
if (options.publicCerts) publicCertsDir = options.publicCerts;
if (options.web) webServerEnabled = true;

igs.agentSetName(agentName);
igs.logSetConsole(verbose);
igs.logSetFile(true, null);
igs.logSetStream(verbose);
igs.definitionSetClass("Study_UI");
igs.setCommandLine(process.argv.join(" "));

// Security
if (igsCertPath.length > 0) {
  if (fs.existsSync(igsCertPath)) {
    igs.enableSecurity(igsCertPath, publicCertsDir);
  } else {
    igs.error("Could not find Ingescape certificate file '" + igsCertPath + "': exiting");
    process.exit(1);
  }
}

// Network device if not set
if (networkDevice.length === 0) {
  const devices = igs.netDevicesList();
  const addresses = igs.netAddressesList();
  if (devices.length === 1) {
    networkDevice = devices[0];
  } else if (
    devices.length === 2 &&
    ((addresses[0] === "127.0.0.1") || (addresses[1] === "127.0.0.1"))
  ) {
    networkDevice = (addresses[0] === "127.0.0.1") ? devices[1] : devices[0];
  } else {
    igs.error("No network device passed and several are available.");
    process.exit(1);
  }
}

// ---- IO definitions ----
// Inputs (from other agents)
igs.inputCreate("estimator_explain", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("ui_state", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("explainability", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("recommendation", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("feedback_message", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("review_card", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("question_payload", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("hint_text", ioValueTypes.IGS_STRING_T, "");

// Outputs (to other agents)
igs.outputCreate("next_request", ioValueTypes.IGS_BOOL_T, false);

igs.outputCreate("confidence_after", ioValueTypes.IGS_INTEGER_T, 0);
igs.outputAddConstraint("confidence_after", "range [0,10]");

igs.outputCreate("skip_used", ioValueTypes.IGS_BOOL_T, false);
igs.outputCreate("hint_used", ioValueTypes.IGS_BOOL_T, false);
igs.outputCreate("response_time_ms", ioValueTypes.IGS_INTEGER_T, 0);

igs.outputCreate("difficulty", ioValueTypes.IGS_INTEGER_T, 0);
igs.outputCreate("answer", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("topic", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("question_id", ioValueTypes.IGS_STRING_T, "");

igs.outputCreate("ui_event", ioValueTypes.IGS_STRING_T, "");

// ---- Observe inputs ----
igs.observeInput("estimator_explain", Estimator_ExplainInputCallback, null);
igs.observeInput("ui_state", Ui_StateInputCallback, null);
igs.observeInput("explainability", ExplainabilityInputCallback, null);
igs.observeInput("recommendation", RecommendationInputCallback, null);
igs.observeInput("feedback_message", Feedback_MessageInputCallback, null);
igs.observeInput("review_card", Review_CardInputCallback, null);
igs.observeInput("question_payload", Question_PayloadInputCallback, null);
igs.observeInput("hint_text", Hint_TextInputCallback, null);

// ---- Start Ingescape ----
igs.startWithDevice(networkDevice, port);

// ---- Start web server (optional) ----
if (webServerEnabled) {
  try {
    webServer = require("./web/server");
    webServer.start({
      getState: () => currentState,
      onStart: () => publishStart(webServer),
      onNext: () => pulseNext(),
      onHint: () => publishHint(webServer),
      onSkip: () => publishSkip(webServer),
      onSubmit: (body) => publishSubmit(body, webServer),
    });
    console.log("\n🌐 Web interface available at http://localhost:3000");
  } catch (err) {
    igs.error("Failed to start web server: " + err.message);
  }
}

// ---- Shutdown handling ----
igs.observeForcedStop(() => process.exit(0), null);

process.on("SIGINT", () => process.exit(0));

process.on("exit", () => {
  try { igs.stop(); } catch {}
  try { if (webServer && typeof webServer.stop === "function") webServer.stop(); } catch {}
});
