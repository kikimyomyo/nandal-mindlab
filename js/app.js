/* ===== NANDAL MINDLAB — Main App ===== */
const App = {
  userData: null,
  currentPage: 'home',

  // Simulator list
  simulators: [
    { id: 'boy-comes', file: 'boy-comes.json' },
    { id: 'safe-deposit', file: 'safe-deposit.json' },
    { id: 'philosophy-intro', file: 'philosophy-intro.json' },
  ],

  // All possible principles for the collection
  allPrinciples: [],

  async init() {
    this.userData = StorageManager.init();

    // Show name input if new user
    if (!this.userData.name) {
      this.showNameInput();
    } else {
      this.hideNameInput();
    }

    // Load all principle definitions
    await this.loadAllPrinciples();

    // Setup navigation
    this.setupNav();

    // Render home page
    this.renderHome();
  },

  // ===== Name Input =====
  showNameInput() {
    document.getElementById('nameOverlay').style.display = 'flex';
  },

  hideNameInput() {
    document.getElementById('nameOverlay').style.display = 'none';
  },

  submitName() {
    const input = document.getElementById('nameInput');
    const name = input.value.trim();
    if (!name) return;

    this.userData = StorageManager.update('name', name);
    this.hideNameInput();
    this.renderHome();
    this.renderProfile();
  },

  // ===== Navigation =====
  setupNav() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.dataset.page;
        this.navigateTo(page);
      });
    });
  },

  navigateTo(page) {
    this.currentPage = page;

    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.page === page);
    });

    // Show/hide pages
    document.getElementById('homePage').style.display = page === 'home' ? 'block' : 'none';
    document.getElementById('principlesPage').style.display = page === 'principles' ? 'block' : 'none';
    document.getElementById('profilePage').style.display = page === 'profile' ? 'block' : 'none';
    document.getElementById('simulatorPage').style.display = page === 'simulator' ? 'block' : 'none';

    // Render
    if (page === 'home') this.renderHome();
    if (page === 'principles') this.renderPrinciples();
    if (page === 'profile') this.renderProfile();

    // Scroll to top
    window.scrollTo(0, 0);
  },

  // ===== Load all principles from simulators =====
  async loadAllPrinciples() {
    this.allPrinciples = [];
    for (const sim of this.simulators) {
      try {
        const res = await fetch(`data/simulators/${sim.id}.json`);
        const data = await res.json();
        // Extract all principles from all stages
        for (const stage of data.stages) {
          if (stage.choices) {
            for (const choice of stage.choices) {
              if (choice.principle) {
                this.allPrinciples.push({
                  ...choice.principle,
                  source: data.title
                });
              }
            }
          }
          // Final principle
          if (stage.finalPrinciple) {
            this.allPrinciples.push({
              ...stage.finalPrinciple,
              source: data.title
            });
          }
        }
      } catch (e) {
        console.error('Load principles error:', e);
      }
    }
  },

  // ===== Home Page =====
  renderHome() {
    this.userData = StorageManager.load() || StorageManager.getDefault();
    const container = document.getElementById('simList');
    container.innerHTML = '';

    this.simulators.forEach(async (sim) => {
      try {
        const res = await fetch(`data/simulators/${sim.id}.json`);
        const data = await res.json();
        const completed = StorageManager.isSimCompleted(sim.id);

        const card = document.createElement('div');
        card.className = 'card fade-in';
        card.innerHTML = `
          ${completed ? '<span class="completed-badge">✓ 완료</span>' : ''}
          <div class="card-emoji">${data.cover}</div>
          <div class="card-title">${data.title}</div>
          <div class="card-author">${data.author}</div>
          <div class="card-desc">${data.description}</div>
          <div class="card-meta">
            <span class="badge badge-category">${data.category}</span>
            <span class="badge badge-difficulty">난이도 ${data.difficulty}</span>
            <span>⏱ ${data.estimatedTime}</span>
            <span>🏆 원칙 ${data.totalPrinciples}개</span>
          </div>
        `;
        card.addEventListener('click', () => this.startSimulator(sim.id));
        container.appendChild(card);
      } catch (e) {
        console.error('Card render error:', e);
      }
    });
  },

  // ===== Simulator =====
  async startSimulator(simId) {
    const sim = await SimulatorEngine.load(simId);
    if (!sim) return;

    this.navigateTo('simulator');
    const stage = SimulatorEngine.getFirstStage();
    this.renderStage(stage);
  },

  renderStage(stage) {
    const container = document.getElementById('simContent');
    const isFinal = SimulatorEngine.isFinalStage(stage.id);

    if (isFinal) {
      this.renderFinalStage(stage);
      return;
    }

    // Progress dots
    const progress = this.buildProgressDots();

    container.innerHTML = `
      <div class="fade-in">
        ${progress}
        <div class="stage-title">${stage.title}</div>
        <div class="situation-text">${stage.situation}</div>
        <div class="question-text">${stage.question}</div>
        <div class="choices-container" id="choicesArea">
          ${stage.choices.map(c => `
            <button class="choice-btn" data-choice="${c.id}">
              <div class="choice-title">${c.text}</div>
              <div class="choice-desc">${c.description}</div>
            </button>
          `).join('')}
        </div>
        <div id="revealArea"></div>
      </div>
    `;

    // Choice event listeners
    container.querySelectorAll('.choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.handleChoice(btn.dataset.choice);
      });
    });
  },

  handleChoice(choiceId) {
    const result = SimulatorEngine.makeChoice(choiceId);
    if (!result) return;

    // Disable all choices
    document.querySelectorAll('.choice-btn').forEach(btn => {
      btn.style.pointerEvents = 'none';
      if (btn.dataset.choice === choiceId) {
        btn.style.borderColor = 'var(--accent)';
        btn.style.background = 'rgba(184, 134, 11, 0.1)';
      } else {
        btn.style.opacity = '0.3';
      }
    });

    // Show philosophy
    const revealArea = document.getElementById('revealArea');
    let html = `
      <div class="philosophy-reveal fade-in">
        <div class="label">💡 철학적 관점</div>
        <div class="text">${result.choice.philosophy}</div>
      </div>
    `;

    // Show principle if unlocked
    if (result.principle) {
      html += `
        <div class="principle-unlock fade-in">
          <div class="icon">${result.principle.icon}</div>
          <div class="label">원칙 획득!</div>
          <div class="name">${result.principle.name}</div>
          <div class="desc">${result.principle.description}</div>
        </div>
      `;
    }

    // Continue button
    html += `
      <button class="continue-btn fade-in" onclick="App.goToNextStage('${result.nextStageId}')">
        다음 단계로 →
      </button>
    `;

    revealArea.innerHTML = html;

    // Smooth scroll to reveal
    revealArea.scrollIntoView({ behavior: 'smooth', block: 'center' });
  },

  goToNextStage(stageId) {
    const stage = SimulatorEngine.getStage(stageId);
    if (stage) {
      this.renderStage(stage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  renderFinalStage(stage) {
    // Complete the simulator
    const updatedData = SimulatorEngine.complete();
    this.userData = updatedData;

    const container = document.getElementById('simContent');
    container.innerHTML = `
      <div class="final-section fade-in">
        <div class="stage-title">${stage.title}</div>
        <div class="situation-text">${stage.situation}</div>

        <div class="author-position">
          <div class="label">📚 저자의 입장</div>
          <div class="text">${stage.authorPosition}</div>
        </div>

        ${stage.finalPrinciple ? `
          <div class="principle-unlock">
            <div class="icon">${stage.finalPrinciple.icon}</div>
            <div class="label">🔓 히든 원칙 해금!</div>
            <div class="name">${stage.finalPrinciple.name}</div>
            <div class="desc">${stage.finalPrinciple.description}</div>
          </div>
        ` : ''}

        <div class="section-title" style="margin-top:24px">📖 이 책과 연결된 다른 책</div>
        ${stage.crossReferences.map(ref => `
          <div class="cross-ref">
            <div class="book-name">📕 ${ref.book}</div>
            <div class="chapter">${ref.chapter}</div>
            <div class="reason">${ref.reason}</div>
          </div>
        `).join('')}

        <div style="text-align:center; margin-top:32px;">
          <div style="font-size:0.85rem; color:var(--accent-light); margin-bottom:8px;">
            +30 EXP 획득! (현재 레벨 ${updatedData.level})
          </div>
          <button class="continue-btn" onclick="App.navigateTo('home')">
            홈으로 돌아가기
          </button>
          <button class="share-btn" style="margin-top:12px; width:100%;" onclick="App.navigateTo('principles')">
            🏆 내 원칙 도감 보기
          </button>
        </div>
      </div>
    `;

    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  buildProgressDots() {
    const total = SimulatorEngine.totalStages;
    const current = SimulatorEngine.stageIndex;
    let dots = '';
    for (let i = 0; i < total; i++) {
      let cls = 'dot';
      if (i < current) cls += ' completed';
      if (i === current) cls += ' active';
      dots += `<div class="${cls}"></div>`;
    }
    return `<div class="sim-progress">${dots}</div>`;
  },

  // ===== Principles Page =====
  renderPrinciples() {
    this.userData = StorageManager.load() || StorageManager.getDefault();
    const container = document.getElementById('principlesGrid');
    container.innerHTML = '';

    const owned = this.userData.principles || [];
    const ownedIds = owned.map(p => p.id);

    // Count
    const totalCount = this.allPrinciples.length;
    const ownedCount = owned.length;

    document.getElementById('principlesCount').textContent =
      `${ownedCount} / ${totalCount} 수집`;

    this.allPrinciples.forEach(p => {
      const isOwned = ownedIds.includes(p.id);
      const div = document.createElement('div');
      div.className = `principle-item ${isOwned ? '' : 'locked'}`;

      if (isOwned) {
        div.innerHTML = `
          <div class="p-icon">${p.icon}</div>
          <div class="p-name">${p.name}</div>
          <div class="p-desc">${p.description}</div>
          <div class="p-source">— ${p.source}</div>
        `;
      } else {
        div.innerHTML = `
          <div class="p-icon">❓</div>
          <div class="p-name">???</div>
          <div class="p-desc">아직 발견하지 못한 원칙</div>
          <div class="p-source">— ${p.source}</div>
        `;
      }

      container.appendChild(div);
    });
  },

  // ===== Profile Page =====
  renderProfile() {
    this.userData = StorageManager.load() || StorageManager.getDefault();
    const data = this.userData;
    const tier = StorageManager.getTier(data.level);
    const expInLevel = data.exp % 100;

    document.getElementById('profileName').textContent = data.name || '이름 없음';
    document.getElementById('profileTier').innerHTML = `${tier.icon} <span class="${tier.class}">${tier.name}</span> · Lv.${data.level}`;
    document.getElementById('profileLevel').textContent = data.level;
    document.getElementById('profilePrinciples').textContent = (data.principles || []).length;
    document.getElementById('profileSims').textContent = (data.completedSims || []).length;
    document.getElementById('expBarFill').style.width = `${expInLevel}%`;
    document.getElementById('expLabel').textContent = `${expInLevel} / 100 EXP`;
    document.getElementById('pointsLabel').textContent = `누적 포인트: ${data.totalPoints}P`;

    // Avatar
    const avatar = document.getElementById('profileAvatar');
    avatar.textContent = tier.icon;
  },

  // ===== Back to home from simulator =====
  backFromSim() {
    this.navigateTo('home');
  }
};

// ===== Init on load =====
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
