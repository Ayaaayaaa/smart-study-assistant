//
//  Content_Manager
//
//  Created by Ingenuity i/o on 2025/12/29
//

const igs = require("ingescape");

class Content_Manager {
  constructor() {
    // inputs
    this.Review_QueueI = "";
    this.Weak_TopicsI = "";
    this.Target_ModeI = "";
    this.Target_DifficultyI = 0;
    this.Next_RequestI = false;
    this.Ui_EventI = "";

    // outputs
    this.Question_PayloadO = "";
    this.Hint_TextO = "";
  }

  // ---------- inputs ----------
  setReview_QueueI(v) { this.Review_QueueI = v; }
  getReview_QueueI() { return this.Review_QueueI; }

  setWeak_TopicsI(v) { this.Weak_TopicsI = v; }
  getWeak_TopicsI() { return this.Weak_TopicsI; }

  setTarget_ModeI(v) { this.Target_ModeI = v; }
  getTarget_ModeI() { return this.Target_ModeI; }

  setTarget_DifficultyI(v) { this.Target_DifficultyI = v; }
  getTarget_DifficultyI() { return this.Target_DifficultyI; }

  setNext_RequestI(v) { this.Next_RequestI = v; }
  getNext_RequestI() { return this.Next_RequestI; }

  setUi_EventI(v) { this.Ui_EventI = v; }
  getUi_EventI() { return this.Ui_EventI; }

  // ---------- outputs ----------
  setQuestion_PayloadO(v) {
    this.Question_PayloadO = v;
    igs.outputSetString("question_payload", this.Question_PayloadO);
  }
  getQuestion_PayloadO() { return this.Question_PayloadO; }

  setHint_TextO(v) {
    this.Hint_TextO = v;
    igs.outputSetString("hint_text", this.Hint_TextO);
  }
  getHint_TextO() { return this.Hint_TextO; }
}

module.exports = { Content_Manager };
