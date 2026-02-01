//
//  Cognitive_State_Estimator
//
//  Created by Ingenuity i/o on 2025/12/29
//
//  Copyright © 2025 Ingenuity i/o. All rights reserved.
//

const igs = require('ingescape');

class Cognitive_State_Estimator {

  constructor() {
    //inputs
    this.DifficultyI = 0;
    this.Hint_UsedI = false;
    this.Self_FatigueI = 0;
    this.Self_StressI = 0;
    this.Skip_UsedI = false;
    this.Is_CorrectI = false;
    this.Response_Time_MsI = 0;
    this.Ui_EventI = "";

    //outputs
    this.Estimator_ExplainO = "";
    this.Fatigue_LevelO = 0;
    this.Cognitive_LoadO = 0;
    this.Stress_LevelO = 0;

    //add code here if needed

  }

  /////////////////////////////////////////////////////////////////////
  //inputs
// ui_event
setUi_EventI(Ui_EventI) {
  this.Ui_EventI = Ui_EventI;
}
getUi_EventI() {
  return this.Ui_EventI;
}

  // difficulty
  setDifficultyI(DifficultyI) {
    this.DifficultyI = DifficultyI;

    //add code here if needed

  }
  getDifficultyI() {
    return this.DifficultyI;
  }

  // hint_used
  setHint_UsedI(Hint_UsedI) {
    this.Hint_UsedI = Hint_UsedI;

    //add code here if needed

  }
  getHint_UsedI() {
    return this.Hint_UsedI;
  }

  // self_fatigue
  setSelf_FatigueI(Self_FatigueI) {
    this.Self_FatigueI = Self_FatigueI;

    //add code here if needed

  }
  getSelf_FatigueI() {
    return this.Self_FatigueI;
  }

  // self_stress
  setSelf_StressI(Self_StressI) {
    this.Self_StressI = Self_StressI;

    //add code here if needed

  }
  getSelf_StressI() {
    return this.Self_StressI;
  }

  // skip_used
  setSkip_UsedI(Skip_UsedI) {
    this.Skip_UsedI = Skip_UsedI;

    //add code here if needed

  }
  getSkip_UsedI() {
    return this.Skip_UsedI;
  }

  // is_correct
  setIs_CorrectI(Is_CorrectI) {
    this.Is_CorrectI = Is_CorrectI;

    //add code here if needed

  }
  getIs_CorrectI() {
    return this.Is_CorrectI;
  }

  // response_time_ms
  setResponse_Time_MsI(Response_Time_MsI) {
    this.Response_Time_MsI = Response_Time_MsI;

    //add code here if needed

  }
  getResponse_Time_MsI() {
    return this.Response_Time_MsI;
  }

  /////////////////////////////////////////////////////////////////////
  //outputs

  // estimator_explain
  setEstimator_ExplainO(Estimator_ExplainO) {
    this.Estimator_ExplainO = Estimator_ExplainO;

    //add code here if needed

    igs.outputSetString("estimator_explain", this.Estimator_ExplainO);
  }
  getEstimator_ExplainO() {
    return this.Estimator_ExplainO;
  }

  // fatigue_level
  setFatigue_LevelO(Fatigue_LevelO) {
    this.Fatigue_LevelO = Fatigue_LevelO;

    //add code here if needed

    igs.outputSetDouble("fatigue_level", this.Fatigue_LevelO);
  }
  getFatigue_LevelO() {
    return this.Fatigue_LevelO;
  }

  // cognitive_load
  setCognitive_LoadO(Cognitive_LoadO) {
    this.Cognitive_LoadO = Cognitive_LoadO;

    //add code here if needed

    igs.outputSetDouble("cognitive_load", this.Cognitive_LoadO);
  }
  getCognitive_LoadO() {
    return this.Cognitive_LoadO;
  }

  // stress_level
  setStress_LevelO(Stress_LevelO) {
    this.Stress_LevelO = Stress_LevelO;

    //add code here if needed

    igs.outputSetDouble("stress_level", this.Stress_LevelO);
  }
  getStress_LevelO() {
    return this.Stress_LevelO;
  }
};

module.exports = {Cognitive_State_Estimator:Cognitive_State_Estimator};

