//
//  Adaptation_Engine
//
//  Created by Ingenuity i/o on 2025/12/29
//
//  Copyright © 2025 Ingenuity i/o. All rights reserved.
//

const igs = require('ingescape');

class Adaptation_Engine {

  constructor() {
    //inputs
    this.Session_StatsI = "";
    this.Weak_TopicsI = "";
    this.Mastery_By_TopicI = "";
    this.Cognitive_LoadI = 0;
    this.Fatigue_LevelI = 0;
    this.Stress_LevelI = 0;

    //outputs
    this.Policy_TraceO = "";
    this.Adaptation_ReasonO = "";
    this.RecommendationO = "";
    this.Target_ModeO = "";
    this.Target_Pace_SO = 0;
    this.Target_DifficultyO = 0;

    //add code here if needed

  }

  /////////////////////////////////////////////////////////////////////
  //inputs

  // session_stats
  setSession_StatsI(Session_StatsI) {
    this.Session_StatsI = Session_StatsI;

    //add code here if needed

  }
  getSession_StatsI() {
    return this.Session_StatsI;
  }

  // weak_topics
  setWeak_TopicsI(Weak_TopicsI) {
    this.Weak_TopicsI = Weak_TopicsI;

    //add code here if needed

  }
  getWeak_TopicsI() {
    return this.Weak_TopicsI;
  }

  // mastery_by_topic
  setMastery_By_TopicI(Mastery_By_TopicI) {
    this.Mastery_By_TopicI = Mastery_By_TopicI;

    //add code here if needed

  }
  getMastery_By_TopicI() {
    return this.Mastery_By_TopicI;
  }

  // cognitive_load
  setCognitive_LoadI(Cognitive_LoadI) {
    this.Cognitive_LoadI = Cognitive_LoadI;

    //add code here if needed

  }
  getCognitive_LoadI() {
    return this.Cognitive_LoadI;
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

  /////////////////////////////////////////////////////////////////////
  //outputs

  // policy_trace
  setPolicy_TraceO(Policy_TraceO) {
    this.Policy_TraceO = Policy_TraceO;

    //add code here if needed

    igs.outputSetString("policy_trace", this.Policy_TraceO);
  }
  getPolicy_TraceO() {
    return this.Policy_TraceO;
  }

  // adaptation_reason
  setAdaptation_ReasonO(Adaptation_ReasonO) {
    this.Adaptation_ReasonO = Adaptation_ReasonO;

    //add code here if needed

    igs.outputSetString("adaptation_reason", this.Adaptation_ReasonO);
  }
  getAdaptation_ReasonO() {
    return this.Adaptation_ReasonO;
  }

  // recommendation
  setRecommendationO(RecommendationO) {
    this.RecommendationO = RecommendationO;

    //add code here if needed

    igs.outputSetString("recommendation", this.RecommendationO);
  }
  getRecommendationO() {
    return this.RecommendationO;
  }

  // target_mode
  setTarget_ModeO(Target_ModeO) {
    this.Target_ModeO = Target_ModeO;

    //add code here if needed

    igs.outputSetString("target_mode", this.Target_ModeO);
  }
  getTarget_ModeO() {
    return this.Target_ModeO;
  }

  // target_pace_s
  setTarget_Pace_SO(Target_Pace_SO) {
    this.Target_Pace_SO = Target_Pace_SO;

    //add code here if needed

    igs.outputSetInt("target_pace_s", this.Target_Pace_SO);
  }
  getTarget_Pace_SO() {
    return this.Target_Pace_SO;
  }

  // target_difficulty
  setTarget_DifficultyO(Target_DifficultyO) {
    this.Target_DifficultyO = Target_DifficultyO;

    //add code here if needed

    igs.outputSetInt("target_difficulty", this.Target_DifficultyO);
  }
  getTarget_DifficultyO() {
    return this.Target_DifficultyO;
  }
};

module.exports = {Adaptation_Engine:Adaptation_Engine};

