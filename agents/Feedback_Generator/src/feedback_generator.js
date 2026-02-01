//
//  Feedback_Generator
//
//  Computes correctness + feedback from (question_id, answer) using data/questions.json
//

const igs = require("ingescape");

class Feedback_Generator {
  constructor() {
    // inputs (from Study_UI + Content_Manager + Adaptation/Learner)
    this.Mastery_By_TopicI = "";
    this.Adaptation_ReasonI = "";
    this.RecommendationI = "";
    this.Fatigue_LevelI = 0;
    this.Stress_LevelI = 0;
    this.Question_PayloadI = "";   // optional (UI receives it too)
    this.Question_IdI = "";        //  NEW
    this.AnswerI = "";             //  NEW
    this.Confidence_AfterI = 0;    // optional
    this.Response_Time_MsI = 0;    // optional
    this.Hint_UsedI = false;       // optional
    this.Skip_UsedI = false;       // optional

    // outputs
    this.Is_CorrectO = false;      //  NEW (publish)
    this.ExplainabilityO = "";
    this.Feedback_MessageO = "";
    this.Review_CardO = "";
  }

  // -------- inputs --------
  setMastery_By_TopicI(v) { this.Mastery_By_TopicI = v; }
  getMastery_By_TopicI() { return this.Mastery_By_TopicI; }

  setAdaptation_ReasonI(v) { this.Adaptation_ReasonI = v; }
  getAdaptation_ReasonI() { return this.Adaptation_ReasonI; }

  setRecommendationI(v) { this.RecommendationI = v; }
  getRecommendationI() { return this.RecommendationI; }

  setFatigue_LevelI(v) { this.Fatigue_LevelI = v; }
  getFatigue_LevelI() { return this.Fatigue_LevelI; }

  setStress_LevelI(v) { this.Stress_LevelI = v; }
  getStress_LevelI() { return this.Stress_LevelI; }

  setQuestion_PayloadI(v) { this.Question_PayloadI = v; }
  getQuestion_PayloadI() { return this.Question_PayloadI; }

  setQuestion_IdI(v) { this.Question_IdI = v; }
  getQuestion_IdI() { return this.Question_IdI; }

  setAnswerI(v) { this.AnswerI = v; }
  getAnswerI() { return this.AnswerI; }

  setConfidence_AfterI(v) { this.Confidence_AfterI = v; }
  getConfidence_AfterI() { return this.Confidence_AfterI; }

  setResponse_Time_MsI(v) { this.Response_Time_MsI = v; }
  getResponse_Time_MsI() { return this.Response_Time_MsI; }

  setHint_UsedI(v) { this.Hint_UsedI = !!v; }
  getHint_UsedI() { return this.Hint_UsedI; }

  setSkip_UsedI(v) { this.Skip_UsedI = !!v; }
  getSkip_UsedI() { return this.Skip_UsedI; }

  // -------- outputs --------
  setIs_CorrectO(v) {
    this.Is_CorrectO = !!v;
    igs.outputSetBool("is_correct", this.Is_CorrectO);
  }
  getIs_CorrectO() { return this.Is_CorrectO; }

  setExplainabilityO(v) {
    this.ExplainabilityO = v;
    igs.outputSetString("explainability", this.ExplainabilityO);
  }
  getExplainabilityO() { return this.ExplainabilityO; }

  setFeedback_MessageO(v) {
    this.Feedback_MessageO = v;
    igs.outputSetString("feedback_message", this.Feedback_MessageO);
  }
  getFeedback_MessageO() { return this.Feedback_MessageO; }

  setReview_CardO(v) {
    this.Review_CardO = v;
    igs.outputSetString("review_card", this.Review_CardO);
  }
  getReview_CardO() { return this.Review_CardO; }
}

module.exports = { Feedback_Generator };
