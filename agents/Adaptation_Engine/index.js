//
//  Adaptation_Engine
//

const igs = require('ingescape');
const commandLineArgs = require('command-line-args');
const fs = require('fs');
const { Adaptation_Engine } = require("./src/adaptation_engine");

const ioValueTypes = igs.ioValueTypes();

let verbose = false;
let networkDevice = "";
let port = 5670;
let agentName = "Adaptation_Engine";
let igsCertPath = "";
let publicCertsDir = "";

const AdaptationEngine = new Adaptation_Engine();

function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
function safeJson(v, fallback) {
  if (!v || typeof v !== 'string') return fallback;
  try { return JSON.parse(v); } catch { return fallback; }
}

// ---- Debounce + dedup publish ----
let recomputeTimer = null;
let lastOutSig = "";

function scheduleRecompute() {
  if (recomputeTimer) return;
  recomputeTimer = setTimeout(() => {
    recomputeTimer = null;
    recomputeAndPublish();
  }, 0);
}

function recomputeAndPublish() {
  const sessionStats = safeJson(AdaptationEngine.getSession_StatsI(), {});
  const weakTopics = safeJson(AdaptationEngine.getWeak_TopicsI(), []);
  const masteryByTopic = safeJson(AdaptationEngine.getMastery_By_TopicI(), {});
  const load = Number(AdaptationEngine.getCognitive_LoadI() ?? 0);
  const fatigue = Number(AdaptationEngine.getFatigue_LevelI() ?? 0); // [0..1]
  const stress = Number(AdaptationEngine.getStress_LevelI() ?? 0);   // [0..1]

  const masteryVals = Object.values(masteryByTopic).filter(v => typeof v === 'number');
  const avgMastery = masteryVals.length ? masteryVals.reduce((a, b) => a + b, 0) / masteryVals.length : 0.5;

  const baseDifficulty = clamp(Math.round(avgMastery * 5) + 1, 1, 5);

  const rulesFired = [];
  let recommendation = 'CONTINUE';
  let targetMode = 'QUIZ';
  let targetDifficulty = baseDifficulty;
  let targetPaceS = 25;

  if (stress >= 0.8 || fatigue >= 0.8) {
    rulesFired.push('HIGH_STRESS_OR_FATIGUE=>PAUSE');
    recommendation = 'PAUSE';
    targetMode = 'REVIEW';
    targetDifficulty = clamp(baseDifficulty - 1, 1, 5);
    targetPaceS = 60;
  } else if (load >= 7) {
    rulesFired.push('HIGH_COG_LOAD=>REVIEW');
    recommendation = 'REVIEW';
    targetMode = 'REVIEW';
    targetDifficulty = clamp(baseDifficulty - 1, 1, 5);
    targetPaceS = 35;
  } else if (Array.isArray(weakTopics) && weakTopics.length > 0) {
    rulesFired.push('WEAK_TOPICS_PRESENT=>REVIEW');
    recommendation = 'REVIEW';
    targetMode = 'REVIEW';
    targetDifficulty = clamp(baseDifficulty - 1, 1, 5);
    targetPaceS = 30;
  } else if (avgMastery >= 0.75) {
    rulesFired.push('HIGH_MASTERY=>EXAM');
    recommendation = 'CONTINUE';
    targetMode = 'EXAM';
    targetDifficulty = clamp(baseDifficulty + 1, 1, 5);
    targetPaceS = 20;
  } else {
    rulesFired.push('DEFAULT=>QUIZ');
  }

  const adaptationReason =
    `Mode=${targetMode}, difficulty=${targetDifficulty} (base=${baseDifficulty}), pace=${targetPaceS}s. ` +
    `Why: stress=${stress.toFixed(2)}, fatigue=${fatigue.toFixed(2)}, load=${load.toFixed(1)}, ` +
    `avgMastery=${avgMastery.toFixed(2)}, weakTopics=${Array.isArray(weakTopics) ? weakTopics.length : 0}.`;

  const trace = {
    rules_fired: rulesFired,
    inputs: {
      stress_level: stress,
      fatigue_level: fatigue,
      cognitive_load: load,
      avg_mastery: avgMastery,
      weak_topics: weakTopics,
      session_stats: sessionStats
    },
    outputs: {
      recommendation,
      target_mode: targetMode,
      target_difficulty: targetDifficulty,
      target_pace_s: targetPaceS
    }
  };

  // Dedup: publish only if outputs effectively changed
  const sig = JSON.stringify([recommendation, targetMode, targetDifficulty, targetPaceS, adaptationReason, trace.rules_fired]);
  if (sig === lastOutSig) return;
  lastOutSig = sig;

  AdaptationEngine.setRecommendationO(recommendation);
  AdaptationEngine.setTarget_ModeO(targetMode);
  AdaptationEngine.setTarget_DifficultyO(targetDifficulty);
  AdaptationEngine.setTarget_Pace_SO(targetPaceS);
  AdaptationEngine.setAdaptation_ReasonO(adaptationReason);
  AdaptationEngine.setPolicy_TraceO(JSON.stringify(trace));

  igs.info(`Adaptation published: ${recommendation}, ${targetMode}, diff=${targetDifficulty}, pace=${targetPaceS}s`);
}

// ---- Input callbacks (schedule recompute) ----
function Session_StatsInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  AdaptationEngine.setSession_StatsI(value);
  scheduleRecompute();
}
function Weak_TopicsInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  AdaptationEngine.setWeak_TopicsI(value);
  scheduleRecompute();
}
function Mastery_By_TopicInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  AdaptationEngine.setMastery_By_TopicI(value);
  scheduleRecompute();
}
function Cognitive_LoadInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  AdaptationEngine.setCognitive_LoadI(value);
  scheduleRecompute();
}
function Fatigue_LevelInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  AdaptationEngine.setFatigue_LevelI(value);
  scheduleRecompute();
}
function Stress_LevelInputCallback(_, name, __, value) {
  igs.info(name + " changed to " + value);
  AdaptationEngine.setStress_LevelI(value);
  scheduleRecompute();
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
igs.definitionSetClass("Adaptation_Engine");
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
igs.inputCreate("session_stats", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("weak_topics", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("mastery_by_topic", ioValueTypes.IGS_STRING_T, "");
igs.inputCreate("cognitive_load", ioValueTypes.IGS_DOUBLE_T, 0);
igs.inputCreate("fatigue_level", ioValueTypes.IGS_DOUBLE_T, 0);
igs.inputCreate("stress_level", ioValueTypes.IGS_DOUBLE_T, 0);

igs.outputCreate("policy_trace", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("adaptation_reason", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("recommendation", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("target_mode", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("target_pace_s", ioValueTypes.IGS_INTEGER_T, 0);
igs.outputCreate("target_difficulty", ioValueTypes.IGS_INTEGER_T, 0);

igs.observeInput("session_stats", Session_StatsInputCallback, null);
igs.observeInput("weak_topics", Weak_TopicsInputCallback, null);
igs.observeInput("mastery_by_topic", Mastery_By_TopicInputCallback, null);
igs.observeInput("cognitive_load", Cognitive_LoadInputCallback, null);
igs.observeInput("fatigue_level", Fatigue_LevelInputCallback, null);
igs.observeInput("stress_level", Stress_LevelInputCallback, null);

igs.startWithDevice(networkDevice, port);
igs.observeForcedStop(() => process.exit(0), null);
process.on('SIGINT', () => process.exit(0));
process.on('exit', () => { try { igs.stop(); } catch {} });
