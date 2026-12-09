/**
 * 知错 EngClinic — 四大页面视图渲染与交互控制器
 * 涵盖：真实 60 秒评委导览、防代写三阶解锁门禁、上传校验闭环、仿真状态保留、微检验复盘、XSS 转义。
 */
(function (global) {
  'use strict';

  const EngClinic = (global.EngClinic = global.EngClinic || {});

  function esc(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const uiState = {
    activeCaseId: 'dof-welded-hinge',
    activeSubTab: 'diagnosis', // diagnosis | sim | quiz | formula
    showHotspot: true,
    // 自定义上传与人工核对状态
    customMode: false,
    customObjectUrl: null,
    customImageName: '',
    customFormType: 'dof',
    customFormValues: {},
    customErrorKey: '',
    customSaved: false,
    customDiagnosis: null,
    // 流水线动画
    pipelineRunning: false,
    pipelineStep: 5,
    pipelineHandle: null,
    // 防代写与苏格拉底状态
    socraticTier: 1,
    selfCheckPassed: false,
    solutionSkipped: false,
    selfCheckMsgKey: '',
    showSolution: false,
    // 变式题状态与公式卡主题
    quizHiddenForRetry: {},
    formulaTheme: 'light',
    // 仿真器实例与跨 Tab/语言状态保留
    simInstance: null,
    simModeOverride: null,
    savedSimStates: {},
    // 错题本视图状态
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    calSelectedDate: null,
    reviewModalId: null,
    reviewCheckChoice: null,
    // 工作流状态
    wfActiveIndex: 0,
    wfPlaying: false,
    wfTimer: null,
    // 60 秒评委导览状态
    tourActive: false,
    tourStep: 0
  };

  function revokeCustomObjectUrl() {
    if (uiState.customObjectUrl) {
      try {
        URL.revokeObjectURL(uiState.customObjectUrl);
      } catch (e) {
        // ignore
      }
      uiState.customObjectUrl = null;
    }
  }

  function snapshotSimState() {
    if (uiState.simInstance) {
      const st = uiState.simInstance.getState();
      uiState.savedSimStates[st.mode] = st;
    }
  }

  function cleanupSim() {
    if (uiState.simInstance) {
      snapshotSimState();
      uiState.simInstance.destroy();
      uiState.simInstance = null;
    }
  }

  function cleanupWorkflowReplay() {
    if (uiState.wfTimer) {
      clearInterval(uiState.wfTimer);
      uiState.wfTimer = null;
    }
    uiState.wfPlaying = false;
  }

  function getActiveDiagnosisObject() {
    const lang = EngClinic.state.lang;
    const baseCase = EngClinic.getCaseById(
      uiState.customMode
        ? (uiState.customFormType === 'fourbar' ? 'fourbar-deadcenter' : (uiState.customFormType === 'gear' ? 'gear-train-direction' : 'dof-welded-hinge'))
        : uiState.activeCaseId
    );
    if (uiState.customMode) {
      return {
        isCustom: true,
        id: 'custom-' + uiState.customFormType,
        simMode: uiState.customFormType,
        confidence: null,
        selfCheckAnswer: uiState.customDiagnosis ? uiState.customDiagnosis.selfCheckAnswer : '',
        selfCheckAccept: uiState.customDiagnosis ? uiState.customDiagnosis.selfCheckAccept : [],
        data: uiState.customDiagnosis,
        baseCase: baseCase
      };
    }
    return {
      isCustom: false,
      id: baseCase.id,
      simMode: baseCase.simMode,
      confidence: baseCase.confidence,
      selfCheckAnswer: baseCase.selfCheckAnswer,
      selfCheckAccept: baseCase.selfCheckAccept,
      data: baseCase[lang] || baseCase.zh,
      baseCase: baseCase
    };
  }

  // =====================================================
  // 60 秒评委导览浮条（6 步真导览）
  // =====================================================
  function applyTourStep(stepIdx) {
    const clamped = Math.max(0, Math.min(5, stepIdx));
    uiState.tourStep = clamped;
    uiState.tourActive = true;

    if (clamped === 0) {
      selectCaseAndRun('dof-welded-hinge', true);
      uiState.activeSubTab = 'diagnosis';
      EngClinic.navigate('diagnosis');
    } else if (clamped === 1) {
      uiState.customMode = false;
      uiState.activeCaseId = 'dof-welded-hinge';
      uiState.pipelineRunning = false;
      uiState.activeSubTab = 'diagnosis';
      uiState.socraticTier = 3;
      EngClinic.navigate('diagnosis');
    } else if (clamped === 2) {
      uiState.customMode = false;
      uiState.activeCaseId = 'dof-welded-hinge';
      uiState.pipelineRunning = false;
      uiState.activeSubTab = 'sim';
      uiState.simModeOverride = 'dof';
      EngClinic.navigate('diagnosis');
    } else if (clamped === 3) {
      uiState.customMode = false;
      uiState.activeCaseId = 'dof-welded-hinge';
      uiState.pipelineRunning = false;
      uiState.activeSubTab = 'quiz';
      EngClinic.navigate('diagnosis');
    } else if (clamped === 4) {
      EngClinic.navigate('review');
    } else if (clamped === 5) {
      EngClinic.navigate('workflow');
    }
    renderTourBanner();
  }

  function renderTourBanner() {
    const host = document.getElementById('judgeTourBanner');
    if (!host) return;
    if (!uiState.tourActive) {
      host.innerHTML = '';
      return;
    }
    const t = EngClinic.t;
    const dict = EngClinic.I18N[EngClinic.state.lang] || EngClinic.I18N.zh;
    const steps = dict.tourSteps || EngClinic.I18N.zh.tourSteps;
    const step = steps[uiState.tourStep] || steps[0];

    host.innerHTML = `
      <div class="judge-tour-bar">
        <div class="container judge-tour-inner">
          <div style="flex:1 1 320px;">
            <span class="pill pill-blue" style="margin-right:8px;">
              ${esc(t('tourStepBadge', { cur: uiState.tourStep + 1, total: steps.length }))}
            </span>
            <strong>${esc(step.title)}</strong>
            <div style="font-size:0.84rem;color:#CBD5E1;margin-top:3px;">${esc(step.desc)}</div>
          </div>
          <div class="judge-tour-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="tourPrevBtn" ${uiState.tourStep === 0 ? 'disabled' : ''}>${t('tourPrev')}</button>
            ${uiState.tourStep < steps.length - 1
              ? `<button type="button" class="btn btn-primary btn-sm" id="tourNextBtn">${t('tourNext')} →</button>`
              : ''}
            <button type="button" class="btn btn-secondary btn-sm" id="tourExitBtn">✕ ${t('tourExit')}</button>
          </div>
        </div>
      </div>
    `;

    const prev = host.querySelector('#tourPrevBtn');
    const next = host.querySelector('#tourNextBtn');
    const exit = host.querySelector('#tourExitBtn');
    if (prev) prev.addEventListener('click', function () { applyTourStep(uiState.tourStep - 1); });
    if (next) next.addEventListener('click', function () { applyTourStep(uiState.tourStep + 1); });
    if (exit) exit.addEventListener('click', function () {
      uiState.tourActive = false;
      renderTourBanner();
    });
  }

  // =====================================================
  // 1. 首页渲染
  // =====================================================
  function renderHome(root) {
    cleanupSim();
    cleanupWorkflowReplay();
    renderTourBanner();

    const t = EngClinic.t;
    const lang = EngClinic.state.lang;

    const sampleCards = EngClinic.CASES.map(function (c, idx) {
      const cLang = c[lang] || c.zh;
      return `
        <div class="card sample-preview-card">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
              <span class="pill pill-blue">#${idx + 1} · ${esc(cLang.topic.split('·')[0].trim())}</span>
              <span class="pill pill-red">${esc(cLang.errorTags[0])}</span>
            </div>
            <div class="sample-thumb">${c.svgDiagram}</div>
            <h3 style="margin:12px 0 6px;font-size:1.02rem;">${esc(cLang.shortTitle)}</h3>
            <p style="font-size:0.86rem;color:var(--text-secondary);margin:0;">${esc(cLang.shortDesc)}</p>
          </div>
          <button type="button" class="btn btn-soft" data-open-case="${esc(c.id)}">${t('openInDiagnosis')} →</button>
        </div>
      `;
    }).join('');

    root.innerHTML = `
      <div class="view-fade">
        <section class="hero-section">
          <div class="hero-grid">
            <div>
              <div class="hero-badge-row">
                <span class="pill pill-blue">${t('heroBadgeTrack')}</span>
                <span class="pill pill-green">${t('heroBadgeTech')}</span>
              </div>
              <h1 class="hero-title">
                ${t('heroTitlePre')}<span>${t('heroTitleHighlight')}</span>${lang === 'en' ? t('heroTitlePost') : ''}
              </h1>
              <p class="hero-desc">${t('heroDesc')}</p>
              <div class="hero-cta-row">
                <button type="button" class="btn btn-primary" id="homeStartBtn">${t('heroCtaStart')} →</button>
                <button type="button" class="btn btn-soft" id="homeTourBtn">▶ ${t('heroCtaTour')}</button>
                <button type="button" class="btn btn-secondary" id="homeWfBtn">${t('heroCtaWorkflow')}</button>
              </div>
            </div>
            <div class="hero-stat-panel">
              <div class="hero-stat-item">
                <div class="hero-stat-icon" style="background:var(--error-first-bg);color:var(--error-first);">01</div>
                <div>
                  <strong style="font-size:0.93rem;">${t('heroStat1Title')}</strong>
                  <div style="font-size:0.82rem;color:var(--text-secondary);">${t('heroStat1Desc')}</div>
                </div>
              </div>
              <div class="hero-stat-item">
                <div class="hero-stat-icon" style="background:var(--socratic-bg);color:var(--socratic);">02</div>
                <div>
                  <strong style="font-size:0.93rem;">${t('heroStat2Title')}</strong>
                  <div style="font-size:0.82rem;color:var(--text-secondary);">${t('heroStat2Desc')}</div>
                </div>
              </div>
              <div class="hero-stat-item">
                <div class="hero-stat-icon" style="background:var(--primary-soft);color:var(--primary);">03</div>
                <div>
                  <strong style="font-size:0.93rem;">${t('heroStat3Title')}</strong>
                  <div style="font-size:0.82rem;color:var(--text-secondary);">${t('heroStat3Desc')}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div class="section-heading">
          <h2>${t('samplesHomeTitle')}</h2>
          <p>${t('samplesHomeSub')}</p>
        </div>
        <div class="grid-3">${sampleCards}</div>

        <div class="section-heading">
          <h2>${t('loopTitle')}</h2>
          <p>${t('loopSubtitle')}</p>
        </div>
        <div class="loop-flow">
          <div class="loop-step">
            <span class="loop-step-num">1</span>
            <h3>${t('loop1Title')}</h3>
            <p>${t('loop1Desc')}</p>
          </div>
          <div class="loop-step">
            <span class="loop-step-num">2</span>
            <h3>${t('loop2Title')}</h3>
            <p>${t('loop2Desc')}</p>
          </div>
          <div class="loop-step">
            <span class="loop-step-num">3</span>
            <h3>${t('loop3Title')}</h3>
            <p>${t('loop3Desc')}</p>
          </div>
          <div class="loop-step">
            <span class="loop-step-num">4</span>
            <h3>${t('loop4Title')}</h3>
            <p>${t('loop4Desc')}</p>
          </div>
        </div>

        <div class="card pilot-card">
          <div class="card-header">
            <h2 class="card-title">🏫 ${t('pilotTitle')}</h2>
            <span class="pill pill-blue">${t('pilotBadge')}</span>
          </div>
          <div class="grid-3">
            <div>
              <strong style="font-size:0.92rem;">${t('pilotCol1Title')}</strong>
              <p style="font-size:0.84rem;color:var(--text-secondary);margin:4px 0 0;">${t('pilotCol1Desc')}</p>
            </div>
            <div>
              <strong style="font-size:0.92rem;">${t('pilotCol2Title')}</strong>
              <p style="font-size:0.84rem;color:var(--text-secondary);margin:4px 0 0;">${t('pilotCol2Desc')}</p>
            </div>
            <div>
              <strong style="font-size:0.92rem;">${t('pilotCol3Title')}</strong>
              <p style="font-size:0.84rem;color:var(--text-secondary);margin:4px 0 0;">${t('pilotCol3Desc')}</p>
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#homeStartBtn').addEventListener('click', function () {
      EngClinic.navigate('diagnosis');
    });
    root.querySelector('#homeWfBtn').addEventListener('click', function () {
      EngClinic.navigate('workflow');
    });
    root.querySelector('#homeTourBtn').addEventListener('click', function () {
      applyTourStep(0);
    });
    root.querySelectorAll('[data-open-case]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectCaseAndRun(btn.getAttribute('data-open-case'), false);
        EngClinic.navigate('diagnosis');
      });
    });
  }

  function selectCaseAndRun(caseId, skipAnim) {
    if (uiState.pipelineHandle) uiState.pipelineHandle.cancel();
    revokeCustomObjectUrl();
    uiState.activeCaseId = caseId;
    uiState.customMode = false;
    uiState.customDiagnosis = null;
    uiState.customErrorKey = '';
    uiState.activeSubTab = 'diagnosis';
    uiState.simModeOverride = null;
    uiState.socraticTier = 1;
    uiState.selfCheckPassed = false;
    uiState.solutionSkipped = false;
    uiState.selfCheckMsgKey = '';
    uiState.showSolution = false;

    if (skipAnim) {
      uiState.pipelineRunning = false;
      uiState.pipelineStep = 5;
      return;
    }

    uiState.pipelineRunning = true;
    uiState.pipelineStep = 0;

    uiState.pipelineHandle = EngClinic.DiagnosisService.runPipeline(
      function (step) {
        uiState.pipelineStep = step;
        updatePipelineBarDom();
      },
      function () {
        uiState.pipelineRunning = false;
        const appRoot = document.getElementById('appRoot');
        if (appRoot && global.location.hash === '#diagnosis') {
          renderDiagnosis(appRoot);
        } else {
          updatePipelineBarDom();
        }
      }
    );
  }

  function updatePipelineBarDom() {
    const bar = document.getElementById('pipelineProgressBox');
    if (!bar) return;
    if (!uiState.pipelineRunning) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'block';
    const chips = bar.querySelectorAll('.pipeline-chip');
    chips.forEach(function (chip, idx) {
      chip.classList.remove('running', 'done');
      if (idx + 1 < uiState.pipelineStep) {
        chip.classList.add('done');
      } else if (idx + 1 === uiState.pipelineStep) {
        chip.classList.add('running');
      }
    });
  }

  // =====================================================
  // 2. 错题诊断页渲染
  // =====================================================
  function renderDiagnosis(root) {
    cleanupSim();
    cleanupWorkflowReplay();
    renderTourBanner();

    const t = EngClinic.t;
    const lang = EngClinic.state.lang;
    const active = getActiveDiagnosisObject();
    const d = active.data;
    const mistakes = EngClinic.Storage.getMistakes();
    const isAlreadySaved = active.isCustom
      ? uiState.customSaved
      : mistakes.some(function (m) { return m.caseId === active.id && !m.isCustom && !m.isDemo; });

    const sampleButtons = EngClinic.CASES.map(function (c, i) {
      const cLang = c[lang] || c.zh;
      const isActive = !uiState.customMode && uiState.activeCaseId === c.id;
      return `
        <button type="button" class="sample-btn ${isActive ? 'active' : ''}" data-case-btn="${esc(c.id)}">
          <span class="sample-index">${i + 1}</span>
          <div>
            <div style="font-weight:700;font-size:0.9rem;color:var(--text-main);">${esc(cLang.shortTitle)}</div>
            <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:2px;">${esc(cLang.shortDesc)}</div>
          </div>
        </button>
      `;
    }).join('');

    let previewHtml = '';
    if (uiState.customMode && uiState.customObjectUrl) {
      previewHtml = `<img src="${esc(uiState.customObjectUrl)}" alt="Uploaded engineering problem preview"/>`;
    } else {
      const hs = active.baseCase.hotspot;
      const baseLang = active.baseCase[lang] || active.baseCase.zh;
      const hotspotEl = uiState.showHotspot
        ? `<div class="error-hotspot-box" style="left:${hs.x}%;top:${hs.y}%;width:${hs.w}%;height:${hs.h}%;">
             <span class="error-hotspot-label">${esc(baseLang.hotspotLabel)}</span>
           </div>`
        : '';
      previewHtml = `${active.baseCase.svgDiagram}${hotspotEl}`;
    }

    const customPanelHtml = uiState.customMode ? `
      <div class="card" style="margin-bottom:16px;border-color:var(--error-cascade-border);background:var(--error-cascade-bg);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong style="color:#9A3412;">⚠ ${t('customWarnTitle')}</strong>
          <span class="pill pill-orange">${t('caseMetaManualTag')}</span>
        </div>
        <p style="font-size:0.86rem;color:#7C2D12;margin:8px 0 10px;">
          ${t('customWarnDesc', { name: esc(uiState.customImageName || 'upload.png') })}
        </p>
        <div class="custom-verify-form" id="customVerifyForm">
          <div class="field-group">
            <label for="customTypeSelect">${t('customTypeLabel')}</label>
            <select id="customTypeSelect">
              <option value="dof" ${uiState.customFormType === 'dof' ? 'selected' : ''}>${t('customTypeDof')}</option>
              <option value="fourbar" ${uiState.customFormType === 'fourbar' ? 'selected' : ''}>${t('customTypeFourbar')}</option>
              <option value="gear" ${uiState.customFormType === 'gear' ? 'selected' : ''}>${t('customTypeGear')}</option>
            </select>
          </div>
          ${renderCustomParamFields(uiState.customFormType)}
        </div>
        ${uiState.customErrorKey ? `<div class="form-error-banner">${esc(t(uiState.customErrorKey))}</div>` : ''}
        <div style="margin-top:12px;">
          <button type="button" class="btn btn-primary btn-sm" id="runCustomVerifyBtn">${t('btnRunCustomVerify')}</button>
        </div>
      </div>
    ` : '';

    const pipelineHtml = `
      <div class="pipeline-progress" id="pipelineProgressBox" style="display:${uiState.pipelineRunning ? 'block' : 'none'};">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong style="font-size:0.9rem;color:var(--primary);">${t('diagRunningTitle')}</strong>
          <button type="button" class="btn btn-secondary btn-sm" id="skipPipeBtn">${t('diagSkipAnim')}</button>
        </div>
        <div class="pipeline-steps-bar">
          <div class="pipeline-chip">${t('pipeStep1')}</div>
          <div class="pipeline-chip">${t('pipeStep2')}</div>
          <div class="pipeline-chip">${t('pipeStep3')}</div>
          <div class="pipeline-chip">${t('pipeStep4')}</div>
          <div class="pipeline-chip">${t('pipeStep5')}</div>
        </div>
      </div>
    `;

    // 流水线播放期间隐藏结果卡片防穿帮
    let subContentHtml = '';
    if (uiState.pipelineRunning && uiState.activeSubTab === 'diagnosis') {
      subContentHtml = `
        <div class="pipeline-skeleton">
          <div class="pill pill-blue" style="margin-bottom:10px;">⏳ ${t('diagRunningTitle')}</div>
          <p style="margin:0;font-size:0.9rem;">${t('diagSkeletonText')}</p>
        </div>
      `;
    } else if (uiState.activeSubTab === 'diagnosis') {
      if (uiState.customMode && !d) {
        subContentHtml = `
          <div style="padding:20px;text-align:center;color:var(--text-secondary);">
            <p style="margin:0;font-size:0.94rem;">${t('customPendingHint')}</p>
          </div>
        `;
      } else {
        subContentHtml = renderDiagnosisSubTab(active, d, isAlreadySaved);
      }
    } else if (uiState.activeSubTab === 'sim') {
      subContentHtml = renderSimSubTab(active);
    } else if (uiState.activeSubTab === 'quiz') {
      subContentHtml = renderQuizSubTab(active.baseCase);
    } else {
      subContentHtml = renderFormulaSubTab(active.baseCase);
    }

    root.innerHTML = `
      <div class="view-fade diag-layout">
        <aside class="card">
          <div class="card-header">
            <h2 class="card-title">${t('diagLeftTitle')}</h2>
          </div>

          <div style="font-size:0.82rem;font-weight:600;color:var(--text-secondary);margin-bottom:8px;">
            ${t('diagSampleHint')}
          </div>
          <div class="sample-btn-list">${sampleButtons}</div>

          <label class="upload-zone" id="uploadDropZone" style="display:block;">
            <input type="file" id="problemFileInput" accept="image/*" class="sr-only"/>
            <div style="font-weight:600;font-size:0.88rem;color:var(--primary);margin-bottom:4px;">
              📷 ${t('diagUploadTitle')}
            </div>
            <div style="font-size:0.76rem;color:var(--text-muted);">${t('diagUploadSub')}</div>
          </label>
          ${uiState.customErrorKey && !uiState.customMode ? `<div class="form-error-banner">${esc(t(uiState.customErrorKey))}</div>` : ''}

          <div class="preview-box">${previewHtml}</div>

          ${!uiState.customMode ? `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm" id="toggleHotspotBtn">${t('diagToggleBox')}</button>
              <span class="pill pill-slate">${Math.round(active.confidence * 100)}% OCR${esc(t('ocrSampleSuffix'))}</span>
            </div>
            <p style="font-size:0.84rem;color:var(--text-secondary);margin:10px 0 0;">
              ${esc((active.baseCase[lang] || active.baseCase.zh).problemStatement || '')}
            </p>
          ` : ''}
        </aside>

        <section>
          ${customPanelHtml}
          ${pipelineHtml}

          <div class="sub-tabs" role="tablist">
            <button type="button" class="sub-tab-btn ${uiState.activeSubTab === 'diagnosis' ? 'active' : ''}" data-subtab="diagnosis">
              🔍 ${t('tabDiagnosis')}
            </button>
            <button type="button" class="sub-tab-btn ${uiState.activeSubTab === 'sim' ? 'active' : ''}" data-subtab="sim">
              ⚙ ${t('tabSim')}
            </button>
            <button type="button" class="sub-tab-btn ${uiState.activeSubTab === 'quiz' ? 'active' : ''}" data-subtab="quiz">
              ✏ ${t('tabQuiz')}
            </button>
            <button type="button" class="sub-tab-btn ${uiState.activeSubTab === 'formula' ? 'active' : ''}" data-subtab="formula">
              📐 ${t('tabFormula')}
            </button>
          </div>

          <div class="card">${subContentHtml}</div>
        </section>
      </div>
    `;

    bindDiagnosisEvents(root, active);
    updatePipelineBarDom();
  }

  function renderCustomParamFields(type) {
    const t = EngClinic.t;
    const v = uiState.customFormValues || {};
    if (type === 'dof') {
      return `
        <div class="field-group"><label for="cpN">${t('lblCpN')}</label><input type="number" id="cpN" value="${esc(v.n !== undefined ? v.n : 5)}" min="1" max="30"/></div>
        <div class="field-group"><label for="cpPL">${t('lblCpPL')}</label><input type="number" id="cpPL" value="${esc(v.pl !== undefined ? v.pl : 7)}" min="0" max="60"/></div>
        <div class="field-group"><label for="cpPH">${t('lblCpPH')}</label><input type="number" id="cpPH" value="${esc(v.ph !== undefined ? v.ph : 0)}" min="0" max="30"/></div>
        <div class="field-group"><label for="cpStudF">${t('lblCpStudF')}</label><input type="number" id="cpStudF" value="${esc(v.studentF !== undefined ? v.studentF : 2)}" min="-10" max="30"/></div>
      `;
    }
    if (type === 'fourbar') {
      return `
        <div class="field-group"><label for="cpA">${t('lblCpA')}</label><input type="number" id="cpA" value="${esc(v.a !== undefined ? v.a : 35)}" min="1" max="200"/></div>
        <div class="field-group"><label for="cpB">${t('lblCpB')}</label><input type="number" id="cpB" value="${esc(v.b !== undefined ? v.b : 85)}" min="1" max="300"/></div>
        <div class="field-group"><label for="cpC">${t('lblCpC')}</label><input type="number" id="cpC" value="${esc(v.c !== undefined ? v.c : 65)}" min="1" max="300"/></div>
        <div class="field-group"><label for="cpD">${t('lblCpD')}</label><input type="number" id="cpD" value="${esc(v.d !== undefined ? v.d : 100)}" min="1" max="300"/></div>
      `;
    }
    return `
      <div class="field-group"><label for="cpZ1">${t('lblCpZ1')}</label><input type="number" id="cpZ1" value="${esc(v.z1 !== undefined ? v.z1 : 20)}" min="6" max="200"/></div>
      <div class="field-group"><label for="cpZ2">${t('lblCpZ2')}</label><input type="number" id="cpZ2" value="${esc(v.z2 !== undefined ? v.z2 : 40)}" min="6" max="200"/></div>
      <div class="field-group"><label for="cpZ2p">${t('lblCpZ2p')}</label><input type="number" id="cpZ2p" value="${esc(v.z2p !== undefined ? v.z2p : 25)}" min="6" max="200"/></div>
      <div class="field-group"><label for="cpZ3">${t('lblCpZ3')}</label><input type="number" id="cpZ3" value="${esc(v.z3 !== undefined ? v.z3 : 75)}" min="10" max="300"/></div>
      <div class="field-group"><label for="cpExtM">${t('lblCpExtM')}</label><input type="number" id="cpExtM" value="${esc(v.extCount !== undefined ? v.extCount : 1)}" min="0" max="10" step="1"/></div>
    `;
  }

  function renderDiagnosisSubTab(active, d, isAlreadySaved) {
    const t = EngClinic.t;
    const unlocked = uiState.selfCheckPassed || uiState.solutionSkipped;

    const stepsHtml = (d.steps || []).map(function (st) {
      const badgeCls = st.status === 'first_error' ? 'pill-red' : (st.status === 'cascading' ? 'pill-orange' : 'pill-green');
      const badgeText = st.status === 'first_error' ? t('statusFirstError') : (st.status === 'cascading' ? t('statusCascading') : t('statusOk'));
      const displayNote = (!unlocked && st.hintNote) ? st.hintNote : st.note;
      return `
        <div class="step-item status-${esc(st.status)}">
          <div class="step-item-head">
            <span class="step-expr">Step ${st.idx}: ${esc(st.expr)}</span>
            <span class="pill ${badgeCls}">${badgeText}</span>
          </div>
          <div class="step-note">${esc(displayNote)}</div>
        </div>
      `;
    }).join('');

    const verifyRowsHtml = (d.verifyRows || []).map(function (r) {
      return `
        <tr>
          <td><strong>${esc(r.item)}</strong></td>
          <td>${esc(r.student)}</td>
          <td style="color:var(--verified);font-weight:700;">${esc(r.engine)}</td>
          <td>${esc(r.delta)}</td>
        </tr>
      `;
    }).join('');

    const tagsHtml = (d.errorTags || []).map(function (tag) {
      return `<span class="pill pill-red">${esc(tag)}</span>`;
    }).join('');

    const confBadge = active.isCustom
      ? `<span class="pill pill-orange">${t('caseMetaManualTag')}</span>`
      : `<span class="pill pill-green">${t('caseMetaConf')}: ${Math.round((active.confidence || 0.95) * 100)}%${esc(t('ocrSampleSuffix'))}</span>`;

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <h2 style="margin:0 0 8px;font-size:1.15rem;">${esc(d.title || d.topic)}</h2>
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
              <span class="pill pill-blue">${t('caseMetaTopic')}: ${esc(d.topic)}</span>
              ${confBadge}
              ${tagsHtml}
            </div>
          </div>
          <button type="button" class="btn ${isAlreadySaved ? 'btn-soft' : 'btn-primary'} btn-sm" id="saveMistakeBtn">
            ${isAlreadySaved ? t('btnSavedMistake') : ('+ ' + t('btnSaveMistake'))}
          </button>
        </div>

        <h3 style="font-size:0.95rem;margin:14px 0 8px;">${t('stepsSectionTitle')}</h3>
        <div class="step-list">${stepsHtml}</div>

        <!-- 三阶苏格拉底防代写引导（放在标准数值表之前，先引导后解锁） -->
        <div class="socratic-box">
          <strong style="font-size:0.96rem;color:#92400E;">💡 ${t('socraticTitle')}</strong>
          <p style="font-size:0.84rem;color:#78350F;margin:4px 0 8px;">${t('socraticDesc')}</p>

          <div class="socratic-tier">
            <span class="pill pill-amber">${t('tier1Label')}</span>
            <p style="margin:6px 0 0;font-size:0.88rem;">${esc(d.socratic.tier1)}</p>
            ${uiState.socraticTier < 2 ? `
              <button type="button" class="btn btn-secondary btn-sm" id="unlockTier2Btn" style="margin-top:8px;">
                ${t('btnShowTier2')}
              </button>
            ` : ''}
          </div>

          ${uiState.socraticTier >= 2 ? `
            <div class="socratic-tier">
              <span class="pill pill-amber">${t('tier2Label')}</span>
              <p style="margin:6px 0 0;font-size:0.88rem;">${esc(d.socratic.tier2)}</p>
              ${uiState.socraticTier < 3 ? `
                <button type="button" class="btn btn-secondary btn-sm" id="unlockTier3Btn" style="margin-top:8px;">
                  ${t('btnShowTier3')}
                </button>
              ` : ''}
            </div>
          ` : ''}

          ${uiState.socraticTier >= 3 ? `
            <div class="socratic-tier">
              <span class="pill pill-blue">${t('tier3Label')}</span>
              <p style="margin:6px 0 4px;font-size:0.88rem;">${esc(d.socratic.tier3Prompt)}</p>
              <div class="socratic-check-row">
                <input type="text" class="socratic-input" id="selfCheckInput" placeholder="${esc(d.socratic.selfCheckPlaceholder)}"/>
                <button type="button" class="btn btn-primary btn-sm" id="checkSelfBtn">${t('btnCheckSelf')}</button>
              </div>
              ${uiState.selfCheckMsgKey ? `
                <div style="margin-top:8px;font-size:0.84rem;font-weight:600;color:${uiState.selfCheckPassed ? 'var(--verified)' : 'var(--error-first)'};">
                  ${esc(t(uiState.selfCheckMsgKey))}
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>

        ${!unlocked ? `
          <div class="integrity-gate">
            <strong style="color:var(--primary);font-size:0.92rem;">🔒 ${t('integrityGateTitle')}</strong>
            <p style="margin:0;font-size:0.84rem;color:var(--text-secondary);">${t('integrityGateDesc')}</p>
            <div>
              <button type="button" class="btn btn-secondary btn-sm" id="skipSelfCheckUnlockBtn">${t('btnSkipSelfCheck')}</button>
            </div>
          </div>
        ` : `
          <h3 style="font-size:0.95rem;margin:18px 0 8px;">${t('verifyTableTitle')}</h3>
          <div class="verify-table-wrap">
            <table class="verify-table">
              <thead>
                <tr>
                  <th>${t('verifyColItem')}</th>
                  <th>${t('verifyColStudent')}</th>
                  <th>${t('verifyColEngine')}</th>
                  <th>${t('verifyColDelta')}</th>
                </tr>
              </thead>
              <tbody>${verifyRowsHtml}</tbody>
            </table>
          </div>

          <div class="full-solution-box">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
              <strong style="color:#065F46;">✓ ${t('fullSolutionTitle')}</strong>
              <button type="button" class="btn btn-secondary btn-sm" id="toggleFullSolutionBtn">${t('btnHideSolution')}</button>
            </div>
            ${uiState.showSolution ? (d.fullSolution || []).map(function (line) {
              return '<div style="font-size:0.88rem;margin-bottom:5px;">' + esc(line) + '</div>';
            }).join('') : ''}
          </div>
        `}

        <div class="step-next-bar">
          <span style="font-size:0.82rem;color:var(--text-muted);">${t('simLegendNote')}</span>
          <button type="button" class="btn btn-soft btn-sm" data-goto-subtab="sim">${t('nextStepSim')}</button>
        </div>
      </div>
    `;
  }

  function renderSimSubTab(active) {
    const t = EngClinic.t;
    const mode = uiState.simModeOverride || active.simMode || 'dof';
    const saved = uiState.savedSimStates[mode] || {};
    const isPlaying = saved.playing !== undefined ? saved.playing : true;
    const speed = saved.speed !== undefined ? saved.speed : 1.0;

    let controlsHtml = '';
    if (mode === 'dof') {
      const isStud = Boolean(saved.dofStudentView);
      const showCam = Boolean(saved.showHigherPairDemo);
      controlsHtml = `
        <div class="sim-controls-grid">
          <div class="slider-control" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;grid-column:1 / -1;">
            <span style="font-size:0.86rem;color:var(--text-secondary);">${t('simLegendNote')}</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" id="dofToggleViewBtn">
                ${isStud ? t('simDofCorrectView') : t('simDofStudentView')}
              </button>
              <button type="button" class="btn ${showCam ? 'btn-soft' : 'btn-secondary'} btn-sm" id="dofCamToggleBtn">
                ${t('simToggleCamDemo')}
              </button>
            </div>
          </div>
        </div>
      `;
    } else if (mode === 'fourbar') {
      const a = saved.a !== undefined ? saved.a : 35;
      const b = saved.b !== undefined ? saved.b : 85;
      const c = saved.c !== undefined ? saved.c : 65;
      const d = saved.d !== undefined ? saved.d : 100;
      controlsHtml = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
          <button type="button" class="btn btn-soft btn-sm" id="fbMinGammaBtn">${t('simJumpMinGamma')}</button>
          <button type="button" class="btn btn-soft btn-sm" id="fbJumpDeadBtn">${t('simJumpDeadCenter')}</button>
          <button type="button" class="btn btn-secondary btn-sm" id="fbToggleDriveBtn">${t('simToggleDrive')}</button>
        </div>
        <div class="sim-controls-grid">
          <div class="slider-control">
            <div class="slider-control-head"><span>${t('slCrankA')}</span><span id="valA">${a} mm</span></div>
            <input type="range" id="slA" min="20" max="55" value="${a}"/>
          </div>
          <div class="slider-control">
            <div class="slider-control-head"><span>${t('slCouplerB')}</span><span id="valB">${b} mm</span></div>
            <input type="range" id="slB" min="65" max="115" value="${b}"/>
          </div>
          <div class="slider-control">
            <div class="slider-control-head"><span>${t('slRockerC')}</span><span id="valC">${c} mm</span></div>
            <input type="range" id="slC" min="50" max="95" value="${c}"/>
          </div>
          <div class="slider-control">
            <div class="slider-control-head"><span>${t('slFrameD')}</span><span id="valD">${d} mm</span></div>
            <input type="range" id="slD" min="80" max="125" value="${d}"/>
          </div>
        </div>
      `;
    } else {
      const z1 = saved.z1 !== undefined ? saved.z1 : 20;
      const z2 = saved.z2 !== undefined ? saved.z2 : 40;
      const z2p = saved.z2p !== undefined ? saved.z2p : 25;
      const z3 = saved.z3 !== undefined ? saved.z3 : 75;
      controlsHtml = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
          <button type="button" class="btn btn-soft btn-sm" id="gearToggleDirBtn">${t('simToggleGearDir')}</button>
        </div>
        <div class="sim-controls-grid">
          <div class="slider-control">
            <div class="slider-control-head"><span>${t('slGearZ1')}</span><span id="valZ1">${z1}</span></div>
            <input type="range" id="slZ1" min="14" max="36" value="${z1}"/>
          </div>
          <div class="slider-control">
            <div class="slider-control-head"><span>${t('slGearZ2')}</span><span id="valZ2">${z2}</span></div>
            <input type="range" id="slZ2" min="28" max="60" value="${z2}"/>
          </div>
          <div class="slider-control">
            <div class="slider-control-head"><span>${t('slGearZ2p')}</span><span id="valZ2p">${z2p}</span></div>
            <input type="range" id="slZ2p" min="16" max="38" value="${z2p}"/>
          </div>
          <div class="slider-control">
            <div class="slider-control-head"><span>${t('slGearZ3')}</span><span id="valZ3">${z3}</span></div>
            <input type="range" id="slZ3" min="52" max="96" value="${z3}"/>
          </div>
        </div>
      `;
    }

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${mode === 'dof' ? 'btn-primary' : 'btn-secondary'}" data-sim-mode="dof">${t('simModeDof')}</button>
            <button type="button" class="btn btn-sm ${mode === 'fourbar' ? 'btn-primary' : 'btn-secondary'}" data-sim-mode="fourbar">${t('simModeFourbar')}</button>
            <button type="button" class="btn btn-sm ${mode === 'gear' ? 'btn-primary' : 'btn-secondary'}" data-sim-mode="gear">${t('simModeGear')}</button>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="btn btn-soft btn-sm" id="simPlayPauseBtn">${isPlaying ? ('⏸ ' + t('simPause')) : ('▶ ' + t('simPlay'))}</button>
            <button type="button" class="btn btn-secondary btn-sm" id="simResetBtn">${t('simReset')}</button>
          </div>
        </div>

        <div class="sim-canvas-wrap">
          <canvas id="mechanismSimCanvas"></canvas>
          <div class="sim-readout-bar" id="simReadoutBar">--</div>
        </div>

        <div class="slider-control" style="margin-bottom:10px;">
          <div class="slider-control-head">
            <span>${t('simSpeed')}</span>
            <span id="valSimSpeed">${Number(speed).toFixed(1)}x</span>
          </div>
          <input type="range" id="slSimSpeed" min="0.2" max="2.5" step="0.1" value="${speed}"/>
        </div>

        ${controlsHtml}

        <div class="step-next-bar">
          <span></span>
          <button type="button" class="btn btn-soft btn-sm" data-goto-subtab="quiz">${t('nextStepQuiz')}</button>
        </div>
      </div>
    `;
  }

  function renderQuizSubTab(baseCase) {
    const t = EngClinic.t;
    const lang = EngClinic.state.lang;
    const d = baseCase[lang] || baseCase.zh;
    const stats = EngClinic.Storage.getQuizStats();

    const cards = d.variants.map(function (v, idx) {
      const storedEntry = stats.answeredMap[v.id];
      const hiddenRetry = Boolean(uiState.quizHiddenForRetry[v.id]);
      const chosen = (!hiddenRetry && storedEntry) ? storedEntry.selectedIndex : undefined;
      const answered = chosen !== undefined;
      const isRight = answered && chosen === v.correctIndex;

      const optsHtml = v.options.map(function (opt, oIdx) {
        let cls = '';
        if (answered) {
          if (oIdx === v.correctIndex) cls = 'correct';
          else if (oIdx === chosen) cls = 'wrong';
        }
        return `
          <button type="button" class="quiz-option-btn ${cls}" data-quiz-id="${esc(v.id)}" data-opt-idx="${oIdx}" ${answered ? 'disabled' : ''}>
            <strong>${String.fromCharCode(65 + oIdx)}.</strong>
            <span>${esc(opt)}</span>
          </button>
        `;
      }).join('');

      return `
        <div class="quiz-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
            <strong>#${idx + 1}</strong>
            <div style="display:flex;gap:8px;align-items:center;">
              ${answered ? `<span class="pill ${isRight ? 'pill-green' : 'pill-red'}">${isRight ? t('quizCorrectBadge') : t('quizWrongBadge')}</span>` : ''}
              ${answered && !isRight ? `<button type="button" class="btn btn-secondary btn-sm" data-retry-quiz="${esc(v.id)}">${t('quizRetryBtn')}</button>` : ''}
            </div>
          </div>
          <p style="margin:0 0 8px;font-weight:600;">${esc(v.question)}</p>
          <div class="quiz-options">${optsHtml}</div>
          ${answered ? `
            <div style="padding:10px 12px;border-radius:var(--radius-sm);background:#fff;border:1px solid var(--border-subtle);font-size:0.86rem;color:var(--text-secondary);">
              <strong>${t('quizExplLabel')}</strong>${esc(v.explanation)}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    return `
      <div>
        <div class="card-header">
          <div>
            <h2 class="card-title">${t('quizSectionTitle')}</h2>
            <p style="font-size:0.84rem;color:var(--text-muted);margin:4px 0 0;">${t('quizSectionSub')}</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="quizResetBtn">${t('quizResetBtn')}</button>
        </div>
        ${cards}
        <div class="step-next-bar">
          <span></span>
          <button type="button" class="btn btn-soft btn-sm" data-goto-subtab="formula">${t('nextStepFormula')}</button>
        </div>
      </div>
    `;
  }

  function renderFormulaSubTab(baseCase) {
    const t = EngClinic.t;
    const lang = EngClinic.state.lang;
    const fc = (baseCase[lang] || baseCase.zh).formulaCard;

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-sm ${uiState.formulaTheme === 'light' ? 'btn-primary' : 'btn-secondary'}" id="fcLightBtn">${t('formulaThemeLight')}</button>
            <button type="button" class="btn btn-sm ${uiState.formulaTheme === 'blueprint' ? 'btn-primary' : 'btn-secondary'}" id="fcDarkBtn">${t('formulaThemeBlueprint')}</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-soft btn-sm" id="fcCopyBtn">${t('formulaCopyText')}</button>
            <button type="button" class="btn btn-primary btn-sm" id="fcDownloadBtn">⬇ ${t('formulaDownloadPng')}</button>
          </div>
        </div>
        ${EngClinic.FormulaCard.renderFormulaCardHtml(fc, uiState.formulaTheme)}
        <div class="step-next-bar">
          <span></span>
          <button type="button" class="btn btn-soft btn-sm" id="gotoReviewFromFormulaBtn">${t('nextStepReview')}</button>
        </div>
      </div>
    `;
  }

  function bindDiagnosisEvents(root, active) {
    const t = EngClinic.t;

    root.querySelectorAll('[data-case-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectCaseAndRun(btn.getAttribute('data-case-btn'), false);
        renderDiagnosis(root);
      });
    });

    const fileInput = root.querySelector('#problemFileInput');
    const dropZone = root.querySelector('#uploadDropZone');
    function handleFile(file) {
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        uiState.customErrorKey = 'errInvalidFileType';
        renderDiagnosis(root);
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        uiState.customErrorKey = 'errFileTooLarge';
        renderDiagnosis(root);
        return;
      }
      let tempUrl = '';
      try {
        tempUrl = URL.createObjectURL(file);
      } catch (e) {
        uiState.customErrorKey = 'errFileReadFailed';
        renderDiagnosis(root);
        return;
      }

      const probeImg = new Image();
      probeImg.onload = function () {
        revokeCustomObjectUrl();
        uiState.customObjectUrl = tempUrl;
        uiState.customMode = true;
        uiState.customImageName = file.name;
        uiState.customDiagnosis = null; // 必须等用户确认参数后才生成诊断
        uiState.customErrorKey = '';
        uiState.customSaved = false;
        uiState.simModeOverride = uiState.customFormType; // 同步仿真 Tab 避免串台
        uiState.activeSubTab = 'diagnosis';
        uiState.socraticTier = 1;
        uiState.selfCheckPassed = false;
        uiState.solutionSkipped = false;
        uiState.selfCheckMsgKey = '';
        uiState.showSolution = false;
        renderDiagnosis(root);
      };
      probeImg.onerror = function () {
        try { URL.revokeObjectURL(tempUrl); } catch (e) {}
        uiState.customErrorKey = 'errImageDecodeFailed';
        renderDiagnosis(root);
      };
      probeImg.src = tempUrl;
    }

    if (fileInput) {
      fileInput.addEventListener('change', function (e) {
        handleFile(e.target.files[0]);
      });
    }
    if (dropZone) {
      dropZone.addEventListener('dragover', function (e) {
        e.preventDefault();
        dropZone.classList.add('dragover');
      });
      dropZone.addEventListener('dragleave', function () {
        dropZone.classList.remove('dragover');
      });
      dropZone.addEventListener('drop', function (e) {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleFile(e.dataTransfer.files[0]);
        }
      });
    }

    const customTypeSel = root.querySelector('#customTypeSelect');
    if (customTypeSel) {
      customTypeSel.addEventListener('change', function () {
        uiState.customFormType = customTypeSel.value;
        uiState.customFormValues = {};
        uiState.customDiagnosis = null;
        uiState.customErrorKey = '';
        uiState.customSaved = false;
        uiState.simModeOverride = uiState.customFormType;
        renderDiagnosis(root);
      });
    }

    const runCustomBtn = root.querySelector('#runCustomVerifyBtn');
    if (runCustomBtn) {
      runCustomBtn.addEventListener('click', function () {
        const vals = {};
        if (uiState.customFormType === 'dof') {
          vals.n = root.querySelector('#cpN').value;
          vals.pl = root.querySelector('#cpPL').value;
          vals.ph = root.querySelector('#cpPH').value;
          vals.studentF = root.querySelector('#cpStudF').value;
        } else if (uiState.customFormType === 'fourbar') {
          vals.a = root.querySelector('#cpA').value;
          vals.b = root.querySelector('#cpB').value;
          vals.c = root.querySelector('#cpC').value;
          vals.d = root.querySelector('#cpD').value;
        } else {
          vals.z1 = root.querySelector('#cpZ1').value;
          vals.z2 = root.querySelector('#cpZ2').value;
          vals.z2p = root.querySelector('#cpZ2p').value;
          vals.z3 = root.querySelector('#cpZ3').value;
          vals.extCount = root.querySelector('#cpExtM').value;
        }
        uiState.customFormValues = vals;
        const result = EngClinic.DiagnosisService.buildCustomDiagnosis(
          uiState.customFormType,
          vals,
          EngClinic.state.lang,
          uiState.customImageName
        );
        if (result.errorKey) {
          uiState.customErrorKey = result.errorKey;
          uiState.customDiagnosis = null;
        } else {
          uiState.customErrorKey = '';
          uiState.customDiagnosis = result;
          uiState.customSaved = false;
          uiState.socraticTier = 1;
          uiState.selfCheckPassed = false;
          uiState.solutionSkipped = false;
          uiState.selfCheckMsgKey = '';
          uiState.showSolution = false;
        }
        renderDiagnosis(root);
      });
    }

    const toggleHotspotBtn = root.querySelector('#toggleHotspotBtn');
    if (toggleHotspotBtn) {
      toggleHotspotBtn.addEventListener('click', function () {
        uiState.showHotspot = !uiState.showHotspot;
        renderDiagnosis(root);
      });
    }
    const skipPipeBtn = root.querySelector('#skipPipeBtn');
    if (skipPipeBtn) {
      skipPipeBtn.addEventListener('click', function () {
        if (uiState.pipelineHandle) uiState.pipelineHandle.skip();
        uiState.pipelineRunning = false;
        renderDiagnosis(root);
      });
    }

    root.querySelectorAll('[data-subtab], [data-goto-subtab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        snapshotSimState();
        uiState.activeSubTab = btn.getAttribute('data-subtab') || btn.getAttribute('data-goto-subtab');
        renderDiagnosis(root);
      });
    });

    const saveBtn = root.querySelector('#saveMistakeBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        let res;
        if (active.isCustom && active.data) {
          if (uiState.customSaved) {
            EngClinic.navigate('review');
            return;
          }
          res = EngClinic.Storage.saveCustomMistake(active.data, active.baseCase);
          uiState.customSaved = true;
        } else {
          res = EngClinic.Storage.saveCaseToMistakes(active.baseCase);
        }
        EngClinic.updateNavBadge();
        if (!res.savedOk) {
          EngClinic.showToast(t('toastStorageWarn'));
        } else {
          EngClinic.showToast(res.existed ? t('toastAlreadySaved') : t('toastSaved'));
        }
        if (res.existed) {
          EngClinic.navigate('review');
        } else {
          renderDiagnosis(root);
        }
      });
    }

    const t2Btn = root.querySelector('#unlockTier2Btn');
    if (t2Btn) {
      t2Btn.addEventListener('click', function () {
        uiState.socraticTier = 2;
        renderDiagnosis(root);
      });
    }
    const t3Btn = root.querySelector('#unlockTier3Btn');
    if (t3Btn) {
      t3Btn.addEventListener('click', function () {
        uiState.socraticTier = 3;
        renderDiagnosis(root);
      });
    }
    const checkBtn = root.querySelector('#checkSelfBtn');
    if (checkBtn) {
      checkBtn.addEventListener('click', function () {
        const val = (root.querySelector('#selfCheckInput').value || '').trim().toLowerCase();
        const accepts = (active.selfCheckAccept || [active.selfCheckAnswer]).map(function (s) {
          return String(s).toLowerCase();
        });
        if (accepts.indexOf(val) >= 0) {
          uiState.selfCheckPassed = true;
          uiState.selfCheckMsgKey = 'selfCheckPass';
          uiState.showSolution = true;
        } else {
          uiState.selfCheckPassed = false;
          uiState.selfCheckMsgKey = 'selfCheckFail';
        }
        renderDiagnosis(root);
      });
    }
    const skipCheckBtn = root.querySelector('#skipSelfCheckUnlockBtn');
    if (skipCheckBtn) {
      skipCheckBtn.addEventListener('click', function () {
        if (global.confirm(t('skipConfirmMsg'))) {
          uiState.solutionSkipped = true;
          uiState.showSolution = true;
          renderDiagnosis(root);
        }
      });
    }
    const solBtn = root.querySelector('#toggleFullSolutionBtn');
    if (solBtn) {
      solBtn.addEventListener('click', function () {
        uiState.showSolution = !uiState.showSolution;
        renderDiagnosis(root);
      });
    }

    // 仿真器挂载与状态恢复
    const simCanvas = root.querySelector('#mechanismSimCanvas');
    if (simCanvas) {
      const mode = uiState.simModeOverride || active.simMode || 'dof';
      const readoutEl = root.querySelector('#simReadoutBar');
      const sim = EngClinic.MechanismSim.createSimulator(simCanvas, {
        mode: mode,
        initialState: uiState.savedSimStates[mode] || {},
        onReadout: function (info) {
          if (!readoutEl) return;
          if (info.mode === 'dof') {
            readoutEl.innerHTML = `
              <span class="pill ${info.isStudentView ? 'pill-red' : 'pill-green'}">n = ${info.n}</span>
              <span class="pill pill-blue">P_L = ${info.pl}</span>
              <span class="pill pill-slate">P_H = ${info.ph}</span>
              <span class="pill ${info.isStudentView ? 'pill-red' : 'pill-green'}">F = ${info.f}</span>
            `;
          } else if (info.mode === 'fourbar') {
            if (info.invalid) {
              readoutEl.innerHTML = `<span class="pill pill-red">${esc(t('errFourbarUnassemblable'))}</span>`;
            } else {
              readoutEl.innerHTML = `
                <span class="pill ${Number(info.gamma) < 40 ? 'pill-red' : 'pill-amber'}">${esc(t('roRealtimeGamma'))} = ${info.gamma}°</span>
                <span class="pill pill-blue">γ₁(BD=d−a) = ${info.gamma1}°</span>
                <span class="pill pill-blue">γ₂(BD=d+a) = ${info.gamma2}°</span>
                <span class="pill ${info.below40 ? 'pill-red' : 'pill-green'}">γ_min = ${info.minGamma}°</span>
              `;
            }
          } else {
            readoutEl.innerHTML = `
              <span class="pill pill-blue">${esc(t('roRatioMag'))} = ${info.magnitude}</span>
              <span class="pill pill-red">${esc(t('roRatioSigned'))} = ${info.signedRatio > 0 ? '+' : ''}${info.signedRatio}</span>
              <span class="pill pill-slate">z₁: ${info.inputCw ? 'CW' : 'CCW'}</span>
              <span class="pill pill-green">z₃: ${info.outputCw ? 'CW' : 'CCW'}</span>
            `;
          }
        }
      });
      uiState.simInstance = sim;

      root.querySelectorAll('[data-sim-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          snapshotSimState();
          uiState.simModeOverride = btn.getAttribute('data-sim-mode');
          renderDiagnosis(root);
        });
      });

      const ppBtn = root.querySelector('#simPlayPauseBtn');
      if (ppBtn) {
        ppBtn.addEventListener('click', function () {
          const next = !sim.isPlaying();
          sim.setPlaying(next);
          snapshotSimState();
          ppBtn.textContent = next ? ('⏸ ' + t('simPause')) : ('▶ ' + t('simPlay'));
        });
      }

      const resetBtn = root.querySelector('#simResetBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          sim.resetDefaults();
          delete uiState.savedSimStates[mode];
          renderDiagnosis(root);
        });
      }

      const spSlider = root.querySelector('#slSimSpeed');
      if (spSlider) {
        spSlider.addEventListener('input', function () {
          const v = Number(spSlider.value);
          root.querySelector('#valSimSpeed').textContent = v.toFixed(1) + 'x';
          sim.updateParams({ speed: v });
          snapshotSimState();
        });
      }

      const dofBtn = root.querySelector('#dofToggleViewBtn');
      if (dofBtn) {
        dofBtn.addEventListener('click', function () {
          const cur = sim.getState().dofStudentView;
          sim.updateParams({ dofStudentView: !cur });
          snapshotSimState();
          dofBtn.textContent = !cur ? t('simDofCorrectView') : t('simDofStudentView');
        });
      }

      const dofCamBtn = root.querySelector('#dofCamToggleBtn');
      if (dofCamBtn) {
        dofCamBtn.addEventListener('click', function () {
          const cur = sim.getState().showHigherPairDemo;
          sim.updateParams({ showHigherPairDemo: !cur });
          snapshotSimState();
          renderDiagnosis(root);
        });
      }

      [['slA', 'valA', 'a'], ['slB', 'valB', 'b'], ['slC', 'valC', 'c'], ['slD', 'valD', 'd']].forEach(function (item) {
        const el = root.querySelector('#' + item[0]);
        if (el) {
          el.addEventListener('input', function () {
            const val = Number(el.value);
            root.querySelector('#' + item[1]).textContent = val + ' mm';
            const patch = {};
            patch[item[2]] = val;
            sim.updateParams(patch);
            snapshotSimState();
          });
        }
      });

      const minGBtn = root.querySelector('#fbMinGammaBtn');
      if (minGBtn) {
        minGBtn.addEventListener('click', function () {
          sim.jumpToMinGamma();
          snapshotSimState();
          if (ppBtn) ppBtn.textContent = '▶ ' + t('simPlay');
        });
      }
      const deadBtn = root.querySelector('#fbJumpDeadBtn');
      if (deadBtn) {
        deadBtn.addEventListener('click', function () {
          sim.jumpToRockerDeadCenter();
          snapshotSimState();
          if (ppBtn) ppBtn.textContent = '▶ ' + t('simPlay');
        });
      }
      const toggleDriveBtn = root.querySelector('#fbToggleDriveBtn');
      if (toggleDriveBtn) {
        toggleDriveBtn.addEventListener('click', function () {
          const cur = sim.getState().rockerDriveDemo;
          sim.updateParams({ rockerDriveDemo: !cur });
          snapshotSimState();
        });
      }

      [['slZ1', 'valZ1', 'z1'], ['slZ2', 'valZ2', 'z2'], ['slZ2p', 'valZ2p', 'z2p'], ['slZ3', 'valZ3', 'z3']].forEach(function (item) {
        const el = root.querySelector('#' + item[0]);
        if (el) {
          el.addEventListener('input', function () {
            const val = Number(el.value);
            root.querySelector('#' + item[1]).textContent = String(val);
            const patch = {};
            patch[item[2]] = val;
            sim.updateParams(patch);
            snapshotSimState();
          });
        }
      });

      const gearDirBtn = root.querySelector('#gearToggleDirBtn');
      if (gearDirBtn) {
        gearDirBtn.addEventListener('click', function () {
          const cur = sim.getState().inputCw;
          sim.updateParams({ inputCw: !cur });
          snapshotSimState();
        });
      }
    }

    // 同类题作答与重试
    root.querySelectorAll('[data-quiz-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const qId = btn.getAttribute('data-quiz-id');
        const optIdx = Number(btn.getAttribute('data-opt-idx'));
        delete uiState.quizHiddenForRetry[qId];
        const variant = (active.baseCase[EngClinic.state.lang] || active.baseCase.zh).variants.find(function (v) { return v.id === qId; });
        if (variant) {
          EngClinic.Storage.recordQuizAttempt(qId, optIdx, optIdx === variant.correctIndex);
        }
        renderDiagnosis(root);
      });
    });

    root.querySelectorAll('[data-retry-quiz]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const qId = btn.getAttribute('data-retry-quiz');
        uiState.quizHiddenForRetry[qId] = true;
        renderDiagnosis(root);
      });
    });

    const quizResetBtn = root.querySelector('#quizResetBtn');
    if (quizResetBtn) {
      quizResetBtn.addEventListener('click', function () {
        const ids = (active.baseCase[EngClinic.state.lang] || active.baseCase.zh).variants.map(function (v) {
          delete uiState.quizHiddenForRetry[v.id];
          return v.id;
        });
        EngClinic.Storage.clearCaseQuizStats(ids);
        renderDiagnosis(root);
      });
    }

    const fcLightBtn = root.querySelector('#fcLightBtn');
    const fcDarkBtn = root.querySelector('#fcDarkBtn');
    const fcDownloadBtn = root.querySelector('#fcDownloadBtn');
    const fcCopyBtn = root.querySelector('#fcCopyBtn');
    const gotoReviewBtn = root.querySelector('#gotoReviewFromFormulaBtn');

    if (fcLightBtn) fcLightBtn.addEventListener('click', function () { uiState.formulaTheme = 'light'; renderDiagnosis(root); });
    if (fcDarkBtn) fcDarkBtn.addEventListener('click', function () { uiState.formulaTheme = 'blueprint'; renderDiagnosis(root); });
    if (fcDownloadBtn) {
      fcDownloadBtn.addEventListener('click', function () {
        const fc = (active.baseCase[EngClinic.state.lang] || active.baseCase.zh).formulaCard;
        EngClinic.FormulaCard.downloadPng(fc, uiState.formulaTheme, active.baseCase.id);
        EngClinic.showToast(t('toastPngExported'));
      });
    }
    if (fcCopyBtn) {
      fcCopyBtn.addEventListener('click', function () {
        const fc = (active.baseCase[EngClinic.state.lang] || active.baseCase.zh).formulaCard;
        EngClinic.FormulaCard.copyFormulaSummary(fc).then(function (ok) {
          EngClinic.showToast(ok ? t('formulaCopied') : t('formulaCopyFailed'));
        });
      });
    }
    if (gotoReviewBtn) {
      gotoReviewBtn.addEventListener('click', function () {
        EngClinic.navigate('review');
      });
    }
  }

  // =====================================================
  // 3. 错题本与复习队列页
  // =====================================================
  function renderReview(root) {
    cleanupSim();
    cleanupWorkflowReplay();
    renderTourBanner();

    const t = EngClinic.t;
    const lang = EngClinic.state.lang;
    const isEn = lang === 'en';
    const isHk = lang === 'zh-HK';
    const mistakes = EngClinic.Storage.getMistakes();
    const quizStats = EngClinic.Storage.getQuizStats();

    const dueCount = mistakes.filter(EngClinic.Storage.isDueTodayOrPast).length;
    const masteredCount = mistakes.filter(function (m) { return m.mastered; }).length;
    const demoCount = mistakes.filter(function (m) { return m.isDemo; }).length;
    const userCount = mistakes.length - demoCount;
    const userDueCount = mistakes.filter(function (m) {
      return !m.isDemo && EngClinic.Storage.isDueTodayOrPast(m);
    }).length;
    const demoDueCount = dueCount - userDueCount;

    const filteredList = uiState.calSelectedDate
      ? mistakes.filter(function (m) { return m.nextReviewDate === uiState.calSelectedDate; })
      : mistakes;

    const queueRows = filteredList.length > 0 ? filteredList.map(function (m) {
      const isDue = EngClinic.Storage.isDueTodayOrPast(m);
      const stageDay = EngClinic.Storage.INTERVALS[m.stage] || 1;
      const title = isEn ? m.titleEn : (isHk ? (m.titleHk || m.titleZh) : m.titleZh);
      const topic = isEn ? m.topicEn : (isHk ? (m.topicHk || m.topicZh) : m.topicZh);
      const errTag = isEn ? m.errorTagEn : (isHk ? (m.errorTagHk || m.errorTagZh) : m.errorTagZh);
      return `
        <div class="mistake-row">
          <div style="flex:1 1 260px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
              ${m.mastered
                ? `<span class="pill pill-green">${t('masteredBadge')}</span>`
                : (isDue ? `<span class="pill pill-red">${t('dueNowBadge')}</span>` : `<span class="pill pill-blue">${t('stageLabel')}: ${stageDay}d</span>`)}
              <span class="pill pill-slate">${esc(topic)}</span>
              <span class="pill pill-orange">${esc(errTag)}</span>
              ${m.isDemo ? `<span class="pill pill-amber">${t('demoBadge')}</span>` : ''}
              ${m.isCustom ? `<span class="pill pill-blue">${t('customBadge')}</span>` : ''}
            </div>
            <strong style="font-size:0.95rem;">${esc(title)}</strong>
            <div style="font-size:0.8rem;color:var(--text-muted);margin-top:3px;">
              ${t('nextReviewLabel')}: <span class="mono">${esc(m.nextReviewDate)}</span> · ${isEn ? 'Reviews' : (isHk ? '累計複習' : '累计复习')}: ${m.reviewCount}
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" data-review-open="${esc(m.id)}">${t('btnReviewNow')}</button>
            <button type="button" class="btn btn-secondary btn-sm" data-reopen-case="${esc(m.caseId)}">${t('btnGoDiagnose')}</button>
            <button type="button" class="btn btn-secondary btn-sm" data-del-mistake="${esc(m.id)}">${t('btnDeleteRecord')}</button>
          </div>
        </div>
      `;
    }).join('') : `<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:0.9rem;">${t('emptyQueue')}</div>`;

    // 复盘微检验弹窗
    const activeModalRecord = uiState.reviewModalId
      ? mistakes.find(function (m) { return m.id === uiState.reviewModalId; })
      : null;

    let modalHtml = '';
    if (activeModalRecord) {
      const refCase = EngClinic.getCaseById(activeModalRecord.caseId);
      const rc = (refCase[lang] || refCase.zh).reviewCheck;
      const chosen = uiState.reviewCheckChoice;
      const answered = chosen !== null;
      const passed = answered && chosen === rc.correctIndex;
      const title = isEn ? activeModalRecord.titleEn : (isHk ? (activeModalRecord.titleHk || activeModalRecord.titleZh) : activeModalRecord.titleZh);

      modalHtml = `
        <div class="modal-backdrop" id="reviewModalBackdrop" role="dialog" aria-modal="true">
          <div class="modal-card">
            <h3 style="margin:0 0 8px;">${t('modalReviewTitle')}</h3>
            <p style="font-weight:600;color:var(--primary);margin-bottom:8px;">${esc(title)}</p>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:10px;">${t('modalReviewCheckIntro')}</p>
            <div style="background:var(--bg-page);border:1px solid var(--border-subtle);border-radius:var(--radius-md);padding:12px;margin-bottom:14px;">
              <strong style="font-size:0.9rem;display:block;margin-bottom:8px;">${esc(rc.question)}</strong>
              <div class="quiz-options" style="margin:0;">
                ${rc.options.map(function (opt, idx) {
                  let cls = '';
                  if (answered) {
                    if (idx === rc.correctIndex) cls = 'correct';
                    else if (idx === chosen) cls = 'wrong';
                  }
                  return `
                    <button type="button" class="quiz-option-btn ${cls}" data-rc-opt="${idx}" ${answered ? 'disabled' : ''}>
                      <strong>${String.fromCharCode(65 + idx)}.</strong>
                      <span>${esc(opt)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${answered ? `
                <div style="margin-top:8px;font-size:0.84rem;font-weight:600;color:${passed ? 'var(--verified)' : 'var(--error-first)'};">
                  ${passed ? t('modalCheckPass') : t('modalCheckFail')}
                </div>
              ` : ''}
            </div>
            <div style="display:grid;gap:10px;">
              <button type="button" class="btn btn-success" id="modalMasteredBtn" ${passed ? '' : 'disabled'}>✓ ${t('btnMarkMastered')}</button>
              <button type="button" class="btn btn-soft" id="modalFuzzyBtn">↺ ${t('btnMarkFuzzy')}</button>
              <button type="button" class="btn btn-secondary" id="modalCloseBtn">${t('btnClose')}</button>
            </div>
          </div>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="view-fade">
        <div class="card-header" style="margin-bottom:18px;">
          <div>
            <h1 style="margin:0;font-size:1.45rem;">${t('reviewTitle')}</h1>
            <p style="margin:4px 0 0;color:var(--text-secondary);font-size:0.9rem;">${t('reviewSub')}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="restoreDemoBtn">↺ ${t('reviewRestoreDemo')}</button>
            <button type="button" class="btn btn-secondary btn-sm" id="clearAllDataBtn">🗑 ${t('reviewClearAll')}</button>
          </div>
        </div>

        <div class="grid-4" style="margin-bottom:20px;">
          <div class="card">
            <div style="font-size:0.82rem;color:var(--text-muted);">${t('statTotalMistakes')}</div>
            <div style="font-size:1.65rem;font-weight:800;color:var(--text-main);">${mistakes.length}</div>
            <div style="font-size:0.76rem;color:var(--text-muted);">${esc(t('statUserVsDemo', { u: userCount, d: demoCount }))}</div>
          </div>
          <div class="card">
            <div style="font-size:0.82rem;color:var(--text-muted);">${t('statDueToday')}</div>
            <div style="font-size:1.65rem;font-weight:800;color:${dueCount > 0 ? 'var(--error-first)' : 'var(--verified)'};">${dueCount}</div>
            <div style="font-size:0.76rem;color:var(--text-muted);">${esc(t('statUserVsDemo', { u: userDueCount, d: demoDueCount }))}</div>
          </div>
          <div class="card">
            <div style="font-size:0.82rem;color:var(--text-muted);">${t('statMastered')}</div>
            <div style="font-size:1.65rem;font-weight:800;color:var(--primary);">${masteredCount}</div>
          </div>
          <div class="card">
            <div style="font-size:0.82rem;color:var(--text-muted);">${t('statAccuracy')}</div>
            <div style="font-size:1.65rem;font-weight:800;color:var(--verified);">
              ${quizStats.accuracy === null ? '—' : (quizStats.accuracy + '%')}
            </div>
            <div style="font-size:0.76rem;color:var(--text-muted);">
              ${quizStats.total === 0 ? esc(t('statNoQuizYet')) : (quizStats.correct + '/' + quizStats.total)}
            </div>
          </div>
        </div>

        <div class="review-layout">
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">${t('dueQueueTitle')}</h2>
              ${uiState.calSelectedDate ? `
                <button type="button" class="btn btn-soft btn-sm" id="clearDateFilterBtn">
                  ${esc(uiState.calSelectedDate)} ✕
                </button>
              ` : ''}
            </div>
            <div style="display:grid;gap:10px;">${queueRows}</div>
          </div>

          <div style="display:grid;gap:18px;">
            <div class="card">
              <h2 class="card-title" style="margin-bottom:12px;">📅 ${t('calendarTitle')}</h2>
              ${EngClinic.ReviewCharts.renderCalendarHtml(uiState.calYear, uiState.calMonth, uiState.calSelectedDate, mistakes, lang)}
            </div>

            <div class="card">
              <h2 class="card-title" style="margin-bottom:8px;">📊 ${t('weakChartTitle')}</h2>
              ${EngClinic.ReviewCharts.renderWeakTopicsSvg(mistakes, lang)}
            </div>

            <div class="card">
              <h2 class="card-title" style="margin-bottom:8px;">📈 ${t('ebbinghausTitle')}</h2>
              ${EngClinic.ReviewCharts.renderEbbinghausSvg(lang)}
            </div>
          </div>
        </div>
      </div>
      ${modalHtml}
    `;

    bindReviewEvents(root);
  }

  function bindReviewEvents(root) {
    const t = EngClinic.t;

    const restoreBtn = root.querySelector('#restoreDemoBtn');
    if (restoreBtn) {
      restoreBtn.addEventListener('click', function () {
        if (!global.confirm(t('confirmRestoreDemo'))) return;
        EngClinic.Storage.restoreDemoMistakes();
        uiState.calSelectedDate = null;
        EngClinic.updateNavBadge();
        EngClinic.showToast(t('toastRestoredDemo'));
        renderReview(root);
      });
    }

    const clearAllBtn = root.querySelector('#clearAllDataBtn');
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', function () {
        if (!global.confirm(t('confirmClearAll'))) return;
        EngClinic.Storage.clearAllUserData();
        uiState.calSelectedDate = null;
        uiState.customSaved = false;
        EngClinic.updateNavBadge();
        EngClinic.showToast(t('toastClearedAll'));
        renderReview(root);
      });
    }

    const clearFilterBtn = root.querySelector('#clearDateFilterBtn');
    if (clearFilterBtn) {
      clearFilterBtn.addEventListener('click', function () {
        uiState.calSelectedDate = null;
        renderReview(root);
      });
    }

    root.querySelectorAll('[data-cal-date]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const ds = btn.getAttribute('data-cal-date');
        uiState.calSelectedDate = uiState.calSelectedDate === ds ? null : ds;
        renderReview(root);
      });
    });

    const prevBtn = root.querySelector('#calPrevBtn');
    const nextBtn = root.querySelector('#calNextBtn');
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        uiState.calMonth -= 1;
        if (uiState.calMonth < 0) { uiState.calMonth = 11; uiState.calYear -= 1; }
        renderReview(root);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        uiState.calMonth += 1;
        if (uiState.calMonth > 11) { uiState.calMonth = 0; uiState.calYear += 1; }
        renderReview(root);
      });
    }

    root.querySelectorAll('[data-review-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        uiState.reviewModalId = btn.getAttribute('data-review-open');
        uiState.reviewCheckChoice = null;
        renderReview(root);
      });
    });

    root.querySelectorAll('[data-reopen-case]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectCaseAndRun(btn.getAttribute('data-reopen-case'), false);
        EngClinic.navigate('diagnosis');
      });
    });

    root.querySelectorAll('[data-del-mistake]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        EngClinic.Storage.removeMistake(btn.getAttribute('data-del-mistake'));
        EngClinic.updateNavBadge();
        renderReview(root);
      });
    });

    root.querySelectorAll('[data-rc-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        uiState.reviewCheckChoice = Number(btn.getAttribute('data-rc-opt'));
        renderReview(root);
      });
    });

    const mMastered = root.querySelector('#modalMasteredBtn');
    const mFuzzy = root.querySelector('#modalFuzzyBtn');
    const mClose = root.querySelector('#modalCloseBtn');
    if (mMastered) {
      mMastered.addEventListener('click', function () {
        EngClinic.Storage.completeReview(uiState.reviewModalId, true);
        uiState.reviewModalId = null;
        uiState.reviewCheckChoice = null;
        EngClinic.updateNavBadge();
        EngClinic.showToast(t('toastReviewedUp'));
        renderReview(root);
      });
    }
    if (mFuzzy) {
      mFuzzy.addEventListener('click', function () {
        EngClinic.Storage.completeReview(uiState.reviewModalId, false);
        uiState.reviewModalId = null;
        uiState.reviewCheckChoice = null;
        EngClinic.updateNavBadge();
        EngClinic.showToast(t('toastReviewedReset'));
        renderReview(root);
      });
    }
    if (mClose) {
      mClose.addEventListener('click', function () {
        uiState.reviewModalId = null;
        uiState.reviewCheckChoice = null;
        renderReview(root);
      });
    }
  }

  // =====================================================
  // 4. Agent 工作流与安全页（支持原地高亮回放）
  // =====================================================
  function buildWorkflowDetailHtml(stepIdx) {
    const t = EngClinic.t;
    const lang = EngClinic.state.lang;
    const steps = EngClinic.WORKFLOW.steps;
    const activeStep = steps[stepIdx] || steps[0];
    const activeLang = activeStep[lang] || activeStep.zh;

    return `
      <div class="card-header">
        <div>
          <h2 class="card-title">${esc(activeLang.title)}</h2>
          <span class="mono" style="font-size:0.82rem;color:var(--primary);">${esc(activeStep.toolName)} · ${esc(activeStep.latency)}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <span class="pill pill-slate">${t('wfSampleBadge')}</span>
          ${activeLang.loopNote ? `<span class="pill pill-amber">↺ ${esc(activeLang.loopNote)}</span>` : ''}
        </div>
      </div>
      <p style="font-size:0.92rem;color:var(--text-secondary);margin-bottom:14px;">${esc(activeLang.desc)}</p>
      <div class="grid-2">
        <div>
          <div style="font-size:0.8rem;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">${t('wfIoInput')}</div>
          <pre class="json-inspector">${esc(JSON.stringify(activeStep.sampleIn, null, 2))}</pre>
        </div>
        <div>
          <div style="font-size:0.8rem;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">${t('wfIoOutput')}</div>
          <pre class="json-inspector">${esc(JSON.stringify(activeStep.sampleOut, null, 2))}</pre>
        </div>
      </div>
    `;
  }

  function updateWorkflowInPlace(root) {
    const t = EngClinic.t;
    root.querySelectorAll('[data-wf-idx]').forEach(function (node) {
      const idx = Number(node.getAttribute('data-wf-idx'));
      node.classList.toggle('active', idx === uiState.wfActiveIndex);
      node.classList.toggle('playing', uiState.wfPlaying && idx === uiState.wfActiveIndex);
    });
    const detail = root.querySelector('#wfDetailPanel');
    if (detail) {
      detail.innerHTML = buildWorkflowDetailHtml(uiState.wfActiveIndex);
    }
    const replayBtn = root.querySelector('#wfReplayBtn');
    if (replayBtn) {
      replayBtn.className = 'btn ' + (uiState.wfPlaying ? 'btn-secondary' : 'btn-primary') + ' btn-sm';
      replayBtn.textContent = uiState.wfPlaying ? ('⏹ ' + t('wfStopBtn')) : ('▶ ' + t('wfPlayBtn'));
    }
  }

  function renderWorkflow(root) {
    cleanupSim();
    renderTourBanner();
    const t = EngClinic.t;
    const lang = EngClinic.state.lang;
    const steps = EngClinic.WORKFLOW.steps;

    const nodesHtml = steps.map(function (st, idx) {
      const sl = st[lang] || st.zh;
      const cls = idx === uiState.wfActiveIndex ? (uiState.wfPlaying ? 'active playing' : 'active') : '';
      return `
        <button type="button" class="wf-node ${cls}" data-wf-idx="${idx}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
            <span class="pill ${st.id === 'symbolic' ? 'pill-green' : 'pill-blue'}">${esc(sl.badge)}</span>
            <span class="mono" style="font-size:0.74rem;color:var(--text-muted);">${esc(st.latency)}</span>
          </div>
          <strong style="display:block;font-size:0.9rem;color:var(--text-main);">${esc(sl.title)}</strong>
          <div class="mono" style="font-size:0.74rem;color:var(--text-secondary);margin-top:4px;">${esc(st.toolName)}</div>
        </button>
      `;
    }).join('');

    const safetyHtml = EngClinic.WORKFLOW.safetyPillars.map(function (p) {
      const pl = p[lang] || p.zh;
      const pillMap = { amber: 'pill-amber', green: 'pill-green', red: 'pill-red', blue: 'pill-blue' };
      return `
        <div class="card">
          <span class="pill ${pillMap[p.color] || 'pill-blue'}" style="margin-bottom:8px;">${esc(t('safetyBadgeLabel'))}</span>
          <h3 style="font-size:1rem;margin-bottom:6px;">${esc(pl.title)}</h3>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin:0;">${esc(pl.desc)}</p>
        </div>
      `;
    }).join('');

    root.innerHTML = `
      <div class="view-fade">
        <div class="card-header" style="margin-bottom:16px;">
          <div>
            <h1 style="margin:0;font-size:1.45rem;">${t('wfTitle')}</h1>
            <p style="margin:4px 0 0;color:var(--text-secondary);font-size:0.9rem;">${t('wfSub')}</p>
          </div>
          <button type="button" class="btn ${uiState.wfPlaying ? 'btn-secondary' : 'btn-primary'} btn-sm" id="wfReplayBtn">
            ${uiState.wfPlaying ? ('⏹ ' + t('wfStopBtn')) : ('▶ ' + t('wfPlayBtn'))}
          </button>
        </div>

        <div class="workflow-nodes">${nodesHtml}</div>
        <div class="card" id="wfDetailPanel" style="margin-bottom:24px;">${buildWorkflowDetailHtml(uiState.wfActiveIndex)}</div>

        <div class="section-heading">
          <h2>${t('safetyTitle')}</h2>
        </div>
        <div class="grid-2">${safetyHtml}</div>
      </div>
    `;

    root.querySelectorAll('[data-wf-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        cleanupWorkflowReplay();
        uiState.wfActiveIndex = Number(btn.getAttribute('data-wf-idx'));
        updateWorkflowInPlace(root);
      });
    });

    const replayBtn = root.querySelector('#wfReplayBtn');
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        if (uiState.wfPlaying) {
          cleanupWorkflowReplay();
          updateWorkflowInPlace(root);
          return;
        }
        uiState.wfPlaying = true;
        uiState.wfActiveIndex = 0;
        updateWorkflowInPlace(root);
        uiState.wfTimer = setInterval(function () {
          uiState.wfActiveIndex = (uiState.wfActiveIndex + 1) % steps.length;
          updateWorkflowInPlace(root);
        }, 1200);
      });
    }
  }

  // Esc 关闭复盘弹窗
  global.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && uiState.reviewModalId) {
      uiState.reviewModalId = null;
      uiState.reviewCheckChoice = null;
      const root = document.getElementById('appRoot');
      if (root && global.location.hash === '#review') renderReview(root);
    }
  });

  EngClinic.Views = {
    renderHome: renderHome,
    renderDiagnosis: renderDiagnosis,
    renderReview: renderReview,
    renderWorkflow: renderWorkflow,
    renderTourBanner: renderTourBanner,
    selectCaseAndRun: selectCaseAndRun
  };
})(window);
