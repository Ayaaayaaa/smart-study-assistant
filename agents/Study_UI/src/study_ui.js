//
//  Study_UI
//
//  Created by Ingenuity i/o on 2025/12/30
//
//  Copyright © 2025 Ingenuity i/o. All rights reserved.
//

const igs = require('ingescape');

class Study_Ui {

  constructor() {
    //inputs
    this.Estimator_ExplainI = "";
    this.Ui_StateI = "";
    this.ExplainabilityI = "";
    this.RecommendationI = "";
    this.Feedback_MessageI = "";
    this.Review_CardI = "";
    this.Question_PayloadI = "";
    this.Hint_TextI = "";

    //outputs
    this.Next_RequestO = false;
    this.Confidence_AfterO = 0;
    this.Self_FatigueO = 0;
    this.Self_StressO = 0;
    this.Skip_UsedO = false;
    this.Hint_UsedO = false;
    this.Response_Time_MsO = 0;
    this.Is_CorrectO = false;
    this.DifficultyO = 0;
    this.AnswerO = "";
    this.TopicO = "";
    this.Question_IdO = "";
    this.Ui_EventO = "";

    //add code here if needed

  }

  /////////////////////////////////////////////////////////////////////
  //inputs

  // estimator_explain
  setEstimator_ExplainI(Estimator_ExplainI) {
    this.Estimator_ExplainI = Estimator_ExplainI;

    //add code here if needed

  }
  getEstimator_ExplainI() {
    return this.Estimator_ExplainI;
  }

  // ui_state
  setUi_StateI(Ui_StateI) {
    this.Ui_StateI = Ui_StateI;

    //add code here if needed

  }
  getUi_StateI() {
    return this.Ui_StateI;
  }

  // explainability
  setExplainabilityI(ExplainabilityI) {
    this.ExplainabilityI = ExplainabilityI;

    //add code here if needed

  }
  getExplainabilityI() {
    return this.ExplainabilityI;
  }
setHint_TextI(Hint_TextI) {
    this.Hint_TextI = Hint_TextI;
  }
  getHint_TextI() {
    return this.Hint_TextI;
  }
  // recommendation
  setRecommendationI(RecommendationI) {
    this.RecommendationI = RecommendationI;

    //add code here if needed

  }
  getRecommendationI() {
    return this.RecommendationI;
  }

  // feedback_message
  setFeedback_MessageI(Feedback_MessageI) {
    this.Feedback_MessageI = Feedback_MessageI;

    //add code here if needed

  }
  getFeedback_MessageI() {
    return this.Feedback_MessageI;
  }

  // review_card
  setReview_CardI(Review_CardI) {
    this.Review_CardI = Review_CardI;

    //add code here if needed

  }
  getReview_CardI() {
    return this.Review_CardI;
  }

  // question_payload
  setQuestion_PayloadI(Question_PayloadI) {
    this.Question_PayloadI = Question_PayloadI;

    //add code here if needed

  }
  getQuestion_PayloadI() {
    return this.Question_PayloadI;
  }

  /////////////////////////////////////////////////////////////////////
  //outputs

  // next_request
  setNext_RequestO(Next_RequestO) {
    this.Next_RequestO = Next_RequestO;

    //add code here if needed

    igs.outputSetBool("next_request", this.Next_RequestO);
  }
  getNext_RequestO() {
    return this.Next_RequestO;
  }

  // confidence_after
  setConfidence_AfterO(Confidence_AfterO) {
    this.Confidence_AfterO = Confidence_AfterO;

    //add code here if needed

    igs.outputSetInt("confidence_after", this.Confidence_AfterO);
  }
  getConfidence_AfterO() {
    return this.Confidence_AfterO;
  }

  // self_fatigue
  setSelf_FatigueO(Self_FatigueO) {
    this.Self_FatigueO = Self_FatigueO;

    //add code here if needed

    igs.outputSetInt("self_fatigue", this.Self_FatigueO);
  }
  getSelf_FatigueO() {
    return this.Self_FatigueO;
  }

  // self_stress
  setSelf_StressO(Self_StressO) {
    this.Self_StressO = Self_StressO;

    //add code here if needed

    igs.outputSetInt("self_stress", this.Self_StressO);
  }
  getSelf_StressO() {
    return this.Self_StressO;
  }

  // skip_used
  setSkip_UsedO(Skip_UsedO) {
    this.Skip_UsedO = Skip_UsedO;

    //add code here if needed

    igs.outputSetBool("skip_used", this.Skip_UsedO);
  }
  getSkip_UsedO() {
    return this.Skip_UsedO;
  }

  // hint_used
  setHint_UsedO(Hint_UsedO) {
    this.Hint_UsedO = Hint_UsedO;

    //add code here if needed

    igs.outputSetBool("hint_used", this.Hint_UsedO);
  }
  getHint_UsedO() {
    return this.Hint_UsedO;
  }

  // response_time_ms
  setResponse_Time_MsO(Response_Time_MsO) {
    this.Response_Time_MsO = Response_Time_MsO;

    //add code here if needed

    igs.outputSetInt("response_time_ms", this.Response_Time_MsO);
  }
  getResponse_Time_MsO() {
    return this.Response_Time_MsO;
  }

  // is_correct
  setIs_CorrectO(Is_CorrectO) {
    this.Is_CorrectO = Is_CorrectO;

    //add code here if needed

    igs.outputSetBool("is_correct", this.Is_CorrectO);
  }
  getIs_CorrectO() {
    return this.Is_CorrectO;
  }

  // difficulty
  setDifficultyO(DifficultyO) {
    this.DifficultyO = DifficultyO;

    //add code here if needed

    igs.outputSetInt("difficulty", this.DifficultyO);
  }
  getDifficultyO() {
    return this.DifficultyO;
  }

  // answer
  setAnswerO(AnswerO) {
    this.AnswerO = AnswerO;

    //add code here if needed

    igs.outputSetString("answer", this.AnswerO);
  }
  getAnswerO() {
    return this.AnswerO;
  }

  // topic
  setTopicO(TopicO) {
    this.TopicO = TopicO;

    //add code here if needed

    igs.outputSetString("topic", this.TopicO);
  }
  getTopicO() {
    return this.TopicO;
  }

  // question_id
  setQuestion_IdO(Question_IdO) {
    this.Question_IdO = Question_IdO;

    //add code here if needed

    igs.outputSetString("question_id", this.Question_IdO);
  }
  getQuestion_IdO() {
    return this.Question_IdO;
  }

  // ui_event
  setUi_EventO(Ui_EventO) {
    this.Ui_EventO = Ui_EventO;

    //add code here if needed

    igs.outputSetString("ui_event", this.Ui_EventO);
  }
  getUi_EventO() {
    return this.Ui_EventO;
  }
};

module.exports = {Study_Ui:Study_Ui};

