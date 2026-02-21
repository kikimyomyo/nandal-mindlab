/* ===== NANDAL MINDLAB — Storage Manager ===== */
const STORAGE_KEY = 'nandal_mindlab_data';

const StorageManager = {
  // Default profile structure
  getDefault() {
    return {
      version: 1,
      name: '',
      level: 1,
      exp: 0,
      totalPoints: 0,
      completedSims: [],
      principles: [],
      simHistory: {},
      createdAt: new Date().toISOString(),
    };
  },

  // Load from localStorage
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      console.error('Storage load error:', e);
      return null;
    }
  },

  // Save to localStorage
  save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('Storage save error:', e);
      return false;
    }
  },

  // Initialize or load
  init() {
    let data = this.load();
    if (!data) {
      data = this.getDefault();
      this.save(data);
    }
    return data;
  },

  // Update specific field
  update(key, value) {
    const data = this.load() || this.getDefault();
    data[key] = value;
    this.save(data);
    return data;
  },

  // Add completed simulator
  completeSim(simId, choices) {
    const data = this.load() || this.getDefault();
    if (!data.completedSims.includes(simId)) {
      data.completedSims.push(simId);
      data.exp += 30;
      // Level up: every 100 EXP = 1 level
      data.level = Math.floor(data.exp / 100) + 1;
      // Points: 100 EXP = 1 point
      data.totalPoints = Math.floor(data.exp / 100);
    }
    data.simHistory[simId] = {
      choices,
      completedAt: new Date().toISOString()
    };
    this.save(data);
    return data;
  },

  // Add principle
  addPrinciple(principle, simId) {
    const data = this.load() || this.getDefault();
    const exists = data.principles.find(p => p.id === principle.id);
    if (!exists) {
      data.principles.push({
        ...principle,
        source: simId,
        unlockedAt: new Date().toISOString()
      });
      this.save(data);
    }
    return data;
  },

  // Check if principle is owned
  hasPrinciple(principleId) {
    const data = this.load();
    if (!data) return false;
    return data.principles.some(p => p.id === principleId);
  },

  // Check if sim is completed
  isSimCompleted(simId) {
    const data = this.load();
    if (!data) return false;
    return data.completedSims.includes(simId);
  },

  // Get tier info
  getTier(level) {
    const tiers = [
      { name: '브론즈', minLevel: 1, class: 'tier-bronze', icon: '🥉' },
      { name: '실버', minLevel: 3, class: 'tier-silver', icon: '🥈' },
      { name: '골드', minLevel: 5, class: 'tier-gold', icon: '🥇' },
      { name: '자수정', minLevel: 8, class: 'tier-amethyst', icon: '💜' },
      { name: '사파이어', minLevel: 12, class: 'tier-sapphire', icon: '💎' },
      { name: '에메랄드', minLevel: 17, class: 'tier-emerald', icon: '🟢' },
      { name: '옵시디언', minLevel: 25, class: 'tier-obsidian', icon: '⚫' },
    ];
    let current = tiers[0];
    for (const tier of tiers) {
      if (level >= tier.minLevel) current = tier;
    }
    return current;
  },

  // Reset all data
  reset() {
    localStorage.removeItem(STORAGE_KEY);
  }
};
