//
//  Learner_Model
//
//  Created by Ingenuity i/o on 2025/12/29
//
//  Copyright © 2025 Ingenuity i/o. All rights reserved.
//

const igs = require('ingescape');

class Learner_Model {

  constructor() {
    //inputs
    this.Fatigue_LevelI = 0;
    this.Stress_LevelI = 0;
    this.Is_CorrectI = false;
    this.Response_Time_MsI = 0;
    this.DifficultyI = 0;
    this.TopicI = "";
    this.Question_IdI = "";

    //outputs
    this.Learning_ExplainO = "";
    this.Review_QueueO = "";
    this.Weak_TopicsO = "";
    this.Mastery_By_TopicO = "";

    //add code here if needed

  }

  /////////////////////////////////////////////////////////////////////
  //inputs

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

  // difficulty
  setDifficultyI(DifficultyI) {
    this.DifficultyI = DifficultyI;

    //add code here if needed

  }
  getDifficultyI() {
    return this.DifficultyI;
  }

  // topic
  setTopicI(TopicI) {
    this.TopicI = TopicI;

    //add code here if needed

  }
  getTopicI() {
    return this.TopicI;
  }

  // question_id
  setQuestion_IdI(Question_IdI) {
    this.Question_IdI = Question_IdI;

    //add code here if needed

  }
  getQuestion_IdI() {
    return this.Question_IdI;
  }

  /////////////////////////////////////////////////////////////////////
  //outputs

  // learning_explain
  setLearning_ExplainO(Learning_ExplainO) {
    this.Learning_ExplainO = Learning_ExplainO;

    //add code here if needed

    igs.outputSetString("learning_explain", this.Learning_ExplainO);
  }
  getLearning_ExplainO() {
    return this.Learning_ExplainO;
  }

  // review_queue
  setReview_QueueO(Review_QueueO) {
    this.Review_QueueO = Review_QueueO;

    //add code here if needed

    igs.outputSetString("review_queue", this.Review_QueueO);
  }
  getReview_QueueO() {
    return this.Review_QueueO;
  }

  // weak_topics
  setWeak_TopicsO(Weak_TopicsO) {
    this.Weak_TopicsO = Weak_TopicsO;

    //add code here if needed

    igs.outputSetString("weak_topics", this.Weak_TopicsO);
  }
  getWeak_TopicsO() {
    return this.Weak_TopicsO;
  }

  // mastery_by_topic
  setMastery_By_TopicO(Mastery_By_TopicO) {
    this.Mastery_By_TopicO = Mastery_By_TopicO;

    //add code here if needed

    igs.outputSetString("mastery_by_topic", this.Mastery_By_TopicO);
  }
  getMastery_By_TopicO() {
    return this.Mastery_By_TopicO;
  }
};

module.exports = {Learner_Model:Learner_Model};

