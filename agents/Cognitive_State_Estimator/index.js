//
//  Cognitive_State_Estimator
//
//  Created by Ingenuity i/o on 2025/12/29
//
//  Copyright © 2025 Ingenuity i/o. All rights reserved.
//

const igs = require('ingescape');
const commandLineArgs = require('command-line-args')
const fs = require('fs');
const Cognitive_State_Estimator = require("./src/cognitive_state_estimator").Cognitive_State_Estimator;

const ioTypes = igs.ioTypes();
const ioValueTypes = igs.ioValueTypes();

let verbose = false;
let networkDevice = "";
let port = 5670;
let agentName = "Cognitive_State_Estimator";
let igsCertPath = "";
let publicCertsDir = "";

let CognitiveStateEstimator = new Cognitive_State_Estimator();

// --- Heuristics state (simple & explicable) ---
let prevFatigue = 0;
let prevStress = 0;

function clamp(x, a, b) {
  return Math.max(a, Math.min(b, x));
}

function recomputeAndPublish() {
  const difficulty = Number(CognitiveStateEstimator.getDifficultyI() ?? 0);
  const hintUsed = !!CognitiveStateEstimator.getHint_UsedI();
  const skipUsed = !!CognitiveStateEstimator.getSkip_UsedI();
  const selfFatigue = Number(CognitiveStateEstimator.getSelf_FatigueI() ?? 0);
  const selfStress = Number(CognitiveStateEstimator.getSelf_StressI() ?? 0);
  const isCorrect = !!CognitiveStateEstimator.getIs_CorrectI();
  const rt = Number(CognitiveStateEstimator.getResponse_Time_MsI() ?? 0);

  // Normalize self reports to [0..1] + smoothing
  const f = clamp(selfFatigue / 10, 0, 1);
  const s = clamp(selfStress / 10, 0, 1);
  prevFatigue = clamp(0.7 * prevFatigue + 0.3 * f, 0, 1);
  prevStress = clamp(0.7 * prevStress + 0.3 * s, 0, 1);

  // Cognitive load in [0..10]
  let load = 0;
  load += clamp(difficulty, 0, 10) * 1.2;
  if (hintUsed) load += 1.5;
  if (skipUsed) load += 2.5;
  if (!isCorrect) load += 1.5;
  if (rt > 0) load += clamp((rt / 15000) * 2, 0, 2);
  load = clamp(load, 0, 10);

  const reasons = [];
  reasons.push(`difficulty=${difficulty}`);
  if (rt > 0) reasons.push(`time=${rt}ms`);
  if (hintUsed) reasons.push('hint');
  if (skipUsed) reasons.push('skip');
  reasons.push(isCorrect ? 'correct' : 'incorrect');
  reasons.push(`selfStress=${selfStress}/10`);
  reasons.push(`selfFatigue=${selfFatigue}/10`);

  CognitiveStateEstimator.setFatigue_LevelO(prevFatigue);
  CognitiveStateEstimator.setStress_LevelO(prevStress);
  CognitiveStateEstimator.setCognitive_LoadO(load);
  CognitiveStateEstimator.setEstimator_ExplainO(`Load computed from: ${reasons.join(', ')}`);
}

// =========================
// Inputs callbacks (NO recompute here)
// =========================
function DifficultyInputCallback(ioType, name, valueType, value, myData) {
  igs.info(name + " changed to " + value);
  CognitiveStateEstimator.setDifficultyI(value);
}

function Hint_UsedInputCallback(ioType, name, valueType, value, myData) {
  igs.info(name + " changed to " + value);
  CognitiveStateEstimator.setHint_UsedI(value);
}

function Self_FatigueInputCallback(ioType, name, valueType, value, myData) {
  igs.info(name + " changed to " + value);
  CognitiveStateEstimator.setSelf_FatigueI(value);
}

function Self_StressInputCallback(ioType, name, valueType, value, myData) {
  igs.info(name + " changed to " + value);
  CognitiveStateEstimator.setSelf_StressI(value);
}

function Skip_UsedInputCallback(ioType, name, valueType, value, myData) {
  igs.info(name + " changed to " + value);
  CognitiveStateEstimator.setSkip_UsedI(value);
}

function Is_CorrectInputCallback(ioType, name, valueType, value, myData) {
  igs.info(name + " changed to " + value);
  CognitiveStateEstimator.setIs_CorrectI(value);
}

function Response_Time_MsInputCallback(ioType, name, valueType, value, myData) {
  igs.info(name + " changed to " + value);
  CognitiveStateEstimator.setResponse_Time_MsI(value);
}

function Ui_EventInputCallback(ioType, name, valueType, value) {
  igs.info(name + " changed to " + value);
  CognitiveStateEstimator.setUi_EventI(value);

  // recalcul uniquement quand ça a du sens
  if (value === "SUBMIT" || value === "SKIP") {
    recomputeAndPublish();
  }
}



// Command line interpreter
function printUsage() {
  console.info("Usage examples:");
  console.info("    node index.js --verbose --device en0 --port 5670");
  console.info("\nIngescape parameters:");
  console.info("--verbose : enable verbose mode in the application (default is disabled)");
  console.info("--device device_name : name of the network device to be used (useful if several devices are available)");
  console.info("--port port_number : port used for autodiscovery between agents (default: " + port + ")");
  console.info("--name agent_name : published name of this agent (default: " + agentName + ")");
  console.info("Security:");
  console.info("--igsCert filePath : path to a private certificate used to connect to a secure platform");
  console.info("--publicCerts directoryPath : path to a directory providing public certificates usable by ingescape");
}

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
if (options.help) {
  printUsage();
  process.exit(0);
}
if (options.verbose) verbose = true;
if (options.device) networkDevice = options.device;
if (options.port) port = options.port;
if (options.name) agentName = options.name;
if (options.igsCert) igsCertPath = options.igsCert
if (options.publicCerts) publicCertsDir = options.publicCerts

igs.agentSetName(agentName);
igs.logSetConsole(verbose);
igs.logSetFile(true, null);
igs.logSetStream(verbose);
igs.definitionSetClass("Cognitive_State_Estimator")
igs.setCommandLine(process.argv.join(" "));

//security
if (igsCertPath.length > 0) {
  if (fs.existsSync(igsCertPath)) {
    igs.enableSecurity(igsCertPath, publicCertsDir);
  }
  else {
    igs.error("Could not find Ingescape certificate file '" + igsCertPath + "': exiting");
    process.exit();
  }
}

//network device if not set
if (networkDevice.length === 0) {
  let devices = igs.netDevicesList();
  let addresses = igs.netAddressesList();
  if (devices.length === 1) {
    networkDevice = devices[0];
    igs.info("using " + networkDevice + " as default network device (this is the only one available)");
  }
  else if ((devices.length === 2) && ((addresses[0] === "127.0.0.1") || (addresses[1] === "127.0.0.1"))) {
    if (addresses[0] === "127.0.0.1")
      networkDevice = devices[1];
    else
      networkDevice = devices[0];
    igs.info("using " + networkDevice + " as default network device (this is the only one available that is not the loopback)");
  }
  else {
    if (devices.length === 0)
      igs.error("No network device found: aborting.");
    else {
      igs.error("No network device passed as command line parameter and several are available.");
      console.info("Please use one of these network devices:");
      for (let i = 0; i < devices.length; i++)
        console.info(devices[i]);
      console.info();
      printUsage();
    }
    process.exit();
  }
}

// =========================
// IO definitions
// =========================
igs.inputCreate("difficulty", ioValueTypes.IGS_INTEGER_T, 0);
igs.inputCreate("hint_used", ioValueTypes.IGS_BOOL_T, false);
igs.inputCreate("self_fatigue", ioValueTypes.IGS_INTEGER_T, 0);
igs.inputAddConstraint("self_fatigue", "range [0,10]");
igs.inputCreate("self_stress", ioValueTypes.IGS_INTEGER_T, 0);
igs.inputAddConstraint("self_stress", "range [0,10]");
igs.inputCreate("skip_used", ioValueTypes.IGS_BOOL_T, false);
igs.inputCreate("is_correct", ioValueTypes.IGS_BOOL_T, false);
igs.inputCreate("response_time_ms", ioValueTypes.IGS_INTEGER_T, 0);

igs.inputCreate("ui_event", ioValueTypes.IGS_STRING_T, "");

igs.outputCreate("estimator_explain", ioValueTypes.IGS_STRING_T, "");
igs.outputCreate("fatigue_level", ioValueTypes.IGS_DOUBLE_T, 0);
igs.outputAddConstraint("fatigue_level", "range [0,1]");
igs.outputCreate("cognitive_load", ioValueTypes.IGS_DOUBLE_T, 0);
igs.outputCreate("stress_level", ioValueTypes.IGS_DOUBLE_T, 0);
igs.outputAddConstraint("stress_level", "range [0,1]");

// Observe inputs
igs.observeInput("difficulty", DifficultyInputCallback, null);
igs.observeInput("hint_used", Hint_UsedInputCallback, null);
igs.observeInput("self_fatigue", Self_FatigueInputCallback, null);
igs.observeInput("self_stress", Self_StressInputCallback, null);
igs.observeInput("skip_used", Skip_UsedInputCallback, null);
igs.observeInput("is_correct", Is_CorrectInputCallback, null);
igs.observeInput("response_time_ms", Response_Time_MsInputCallback, null);

igs.observeInput("ui_event", Ui_EventInputCallback, null);

//actually start ingescape
igs.startWithDevice(networkDevice, port);

// Properly stop our agent/process
function forcedStopCallback(myData) {
  process.exit();
}
igs.observeForcedStop(forcedStopCallback, null);

process.on('SIGINT', function () {
  process.exit();
});

process.on('exit', (code) => {
  igs.stop();
});
