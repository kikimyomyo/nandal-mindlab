/* ===== NANDAL MINDLAB — Simulator Engine ===== */
const SimulatorEngine = {
  currentSim: null,
  currentStage: null,
  choiceHistory: [],
  stageIndex: 0,
  totalStages: 4,

  // Load simulator data
  async load(simId) {
    try {
      const res = await fetch(`data/simulators/${simId}.json`);
      if (!res.ok) throw new Error('Not found');
      this.currentSim = await res.json();
      this.choiceHistory = [];
      this.stageIndex = 0;
      return this.currentSim;
    } catch (e) {
      console.error('Sim load error:', e);
      return null;
    }
  },

  // Get first stage
  getFirstStage() {
    if (!this.currentSim) return null;
    this.currentStage = this.currentSim.stages[0];
    this.stageIndex = 0;
    return this.currentStage;
  },

  // Get stage by ID
  getStage(stageId) {
    if (!this.currentSim) return null;
    const stage = this.currentSim.stages.find(s => s.id === stageId);
    if (stage) {
      this.currentStage = stage;
      // Calculate stage index for progress
      const idx = this.currentSim.stages.indexOf(stage);
      this.stageIndex = Math.min(idx, this.totalStages - 1);
    }
    return stage;
  },

  // Make a choice
  makeChoice(choiceId) {
    if (!this.currentStage) return null;

    const choice = this.currentStage.choices.find(c => c.id === choiceId);
    if (!choice) return null;

    // Record choice
    this.choiceHistory.push({
      stageId: this.currentStage.id,
      choiceId: choice.id,
      choiceText: choice.text
    });

    // Unlock principle if exists
    if (choice.principle) {
      StorageManager.addPrinciple(choice.principle, this.currentSim.id);
    }

    return {
      choice,
      nextStageId: choice.next,
      principle: choice.principle || null
    };
  },

  // Check if stage is final
  isFinalStage(stageId) {
    return stageId === 's4_final';
  },

  // Complete simulator
  complete() {
    if (!this.currentSim) return null;

    // Save completion
    const data = StorageManager.completeSim(
      this.currentSim.id,
      this.choiceHistory
    );

    // Unlock hidden final principle
    const finalStage = this.currentSim.stages.find(s => s.id === 's4_final');
    if (finalStage && finalStage.finalPrinciple) {
      StorageManager.addPrinciple(finalStage.finalPrinciple, this.currentSim.id);
    }

    return data;
  },

  // Get progress percentage
  getProgress() {
    return Math.min((this.stageIndex / (this.totalStages - 1)) * 100, 100);
  }
};
