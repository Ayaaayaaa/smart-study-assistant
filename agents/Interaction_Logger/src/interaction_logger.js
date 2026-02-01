//
//  Interaction_Logger
//
//  Created by Ingenuity i/o on 2025/12/29
//
//  Copyright © 2025 Ingenuity i/o. All rights reserved.
//

const igs = require('ingescape');

class Interaction_Logger {

  constructor() {
    //inputs
    this.Learning_ExplainI = "";
    this.Policy_TraceI = "";
    this.RecommendationI = "";
    this.Fatigue_LevelI = 0;
    this.Stress_LevelI = 0;
    this.Self_FatigueI = 0;
    this.Self_StressI = 0;
    this.Response_Time_MsI = 0;
    this.Is_CorrectI = false;
    this.Question_PayloadI = "";
    this.Ui_EventI = "";

    //outputs
    this.Ui_StateO = "";
    this.Session_StatsO = "";

    //add code here if needed

  }

  /////////////////////////////////////////////////////////////////////
  //inputs

  // learning_explain
  setLearning_ExplainI(Learning_ExplainI) {
    this.Learning_ExplainI = Learning_ExplainI;

    //add code here if needed

  }
  getLearning_ExplainI() {
    return this.Learning_ExplainI;
  }

  // policy_trace
  setPolicy_TraceI(Policy_TraceI) {
    this.Policy_TraceI = Policy_TraceI;

    //add code here if needed

  }
  getPolicy_TraceI() {
    return this.Policy_TraceI;
  }

  // recommendation
  setRecommendationI(RecommendationI) {
    this.RecommendationI = RecommendationI;

    //add code here if needed

  }
  getRecommendationI() {
    return this.RecommendationI;
  }

  // fatigue_level
  setFatigue_LevelI(Fatigue_LevelI) {
    this.Fatigue_LevelI = Fatigue_LevelI;

    //add code here if needed

  }
  getFatigue_LevelI() {
    return this.Fatigue_LevelI;
  }

  // stress_level
  setStress_LevelI(Stress_LevelI) {
    this.Stress_LevelI = Stress_LevelI;

    //add code here if needed

  }
  getStress_LevelI() {
    return this.Stress_LevelI;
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

  // response_time_ms
  setResponse_Time_MsI(Response_Time_MsI) {
    this.Response_Time_MsI = Response_Time_MsI;

    //add code here if needed

  }
  getResponse_Time_MsI() {
    return this.Response_Time_MsI;
  }

  // is_correct
  setIs_CorrectI(Is_CorrectI) {
    this.Is_CorrectI = Is_CorrectI;

    //add code here if needed

  }
  getIs_CorrectI() {
    return this.Is_CorrectI;
  }

  // question_payload
  setQuestion_PayloadI(Question_PayloadI) {
    this.Question_PayloadI = Question_PayloadI;

    //add code here if needed

  }
  getQuestion_PayloadI() {
    return this.Question_PayloadI;
  }

  // ui_event
  setUi_EventI(Ui_EventI) {
    this.Ui_EventI = Ui_EventI;

    //add code here if needed

  }
  getUi_EventI() {
    return this.Ui_EventI;
  }

  /////////////////////////////////////////////////////////////////////
  //outputs

  // ui_state
  setUi_StateO(Ui_StateO) {
    this.Ui_StateO = Ui_StateO;

    //add code here if needed

    igs.outputSetString("ui_state", this.Ui_StateO);
  }
  getUi_StateO() {
    return this.Ui_StateO;
  }

  // session_stats
  setSession_StatsO(Session_StatsO) {
    this.Session_StatsO = Session_StatsO;

    //add code here if needed

    igs.outputSetString("session_stats", this.Session_StatsO);
  }
  getSession_StatsO() {
    return this.Session_StatsO;
  }
};

module.exports = {Interaction_Logger:Interaction_Logger};

