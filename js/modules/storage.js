/**
 * 知错 EngClinic — localStorage 错题本与 1/3/7/15 天遗忘曲线调度引擎
 * 含严格 schema 白名单清洗、重复保存不重置进度、答题选择持久化与零答题 null 准确率。
 */
(function (global) {
  'use strict';

  const EngClinic = (global.EngClinic = global.EngClinic || {});

  const KEYS = {
    LANG: 'engclinic_v1_lang',
    MISTAKES: 'engclinic_v1_mistakes',
    QUIZ: 'engclinic_v1_quiz_stats'
  };

  const INTERVALS = [1, 3, 7, 15];
  const VALID_LANGS = ['zh', 'zh-HK', 'en'];
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  function toDateStr(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function addDays(baseDateStr, days) {
    const parts = baseDateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() + days);
    return toDateStr(dt);
  }

  function cleanStr(val, maxLen) {
    if (typeof val !== 'string') return '';
    return val.slice(0, maxLen || 140);
  }

  function isValidDateStr(str) {
    if (typeof str !== 'string' || !DATE_RE.test(str)) return false;
    const p = str.split('-').map(Number);
    const dt = new Date(p[0], p[1] - 1, p[2]);
    return dt.getFullYear() === p[0] && dt.getMonth() === p[1] - 1 && dt.getDate() === p[2];
  }

  function sanitizeMistakeRecord(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = cleanStr(raw.id, 64);
    const caseId = cleanStr(raw.caseId, 64);
    if (!id || !caseId) return null;

    const today = toDateStr(new Date());
    const stageNum = Number.isInteger(raw.stage) && raw.stage >= 0 && raw.stage < INTERVALS.length ? raw.stage : 0;
    const nextDate = isValidDateStr(raw.nextReviewDate) ? raw.nextReviewDate : today;
    const createdDate = isValidDateStr(raw.createdDate) ? raw.createdDate : today;

    return {
      id: id,
      caseId: caseId,
      titleZh: cleanStr(raw.titleZh, 120) || '错题记录',
      titleHk: cleanStr(raw.titleHk, 120) || cleanStr(raw.titleZh, 120) || '錯題記錄',
      titleEn: cleanStr(raw.titleEn, 120) || 'Error Record',
      topicKey: cleanStr(raw.topicKey, 32) || 'other',
      topicZh: cleanStr(raw.topicZh, 60) || '其他知识点',
      topicHk: cleanStr(raw.topicHk, 60) || cleanStr(raw.topicZh, 60) || '其他知識點',
      topicEn: cleanStr(raw.topicEn, 60) || 'Other Topic',
      errorTagZh: cleanStr(raw.errorTagZh, 60) || '错因待复习',
      errorTagHk: cleanStr(raw.errorTagHk, 60) || cleanStr(raw.errorTagZh, 60) || '錯因待複習',
      errorTagEn: cleanStr(raw.errorTagEn, 60) || 'Needs Review',
      stage: stageNum,
      intervalDays: INTERVALS[stageNum],
      nextReviewDate: nextDate,
      createdDate: createdDate,
      reviewCount: Number.isInteger(raw.reviewCount) && raw.reviewCount >= 0 ? raw.reviewCount : 0,
      mastered: Boolean(raw.mastered),
      isDemo: Boolean(raw.isDemo),
      isCustom: Boolean(raw.isCustom)
    };
  }

  function getDefaultMistakes() {
    const today = toDateStr(new Date());
    return [
      {
        id: 'demo-dof',
        caseId: 'dof-welded-hinge',
        titleZh: '平面机构自由度计算（焊缝固连 + 复合铰链）',
        titleHk: '平面機構自由度計算（焊縫固連 + 複合鉸鏈）',
        titleEn: 'Planar Mechanism DOF (Welded Link & Compound Hinge)',
        topicKey: 'dof',
        topicZh: '自由度与复合铰链',
        topicHk: '自由度與複合鉸鏈',
        topicEn: 'DOF & Compound Hinge',
        errorTagZh: '固连构件识别',
        errorTagHk: '固連構件識別',
        errorTagEn: 'Welded Link Grouping',
        stage: 0,
        intervalDays: 1,
        nextReviewDate: today,
        createdDate: addDays(today, -1),
        reviewCount: 0,
        mastered: false,
        isDemo: true,
        isCustom: false
      },
      {
        id: 'demo-fourbar',
        caseId: 'fourbar-deadcenter',
        titleZh: '曲柄摇杆机构死点与最小传动角判断',
        titleHk: '曲柄搖桿機構死點與最小傳動角判斷',
        titleEn: 'Crank-Rocker Dead-Center & Min Transmission Angle',
        topicKey: 'fourbar',
        topicZh: '死点与传动角',
        topicHk: '死點與傳動角',
        topicEn: 'Dead-Center & γ_min',
        errorTagZh: '漏算 BD=d−a 极值',
        errorTagHk: '漏算 BD=d−a 極值',
        errorTagEn: 'Missing BD=d−a Extremum',
        stage: 1,
        intervalDays: 3,
        nextReviewDate: addDays(today, 2),
        createdDate: addDays(today, -1),
        reviewCount: 1,
        mastered: false,
        isDemo: true,
        isCustom: false
      }
    ];
  }

  function safeRead(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function sanitizeQuizMap(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object' || !raw.answered || typeof raw.answered !== 'object') {
      return { answered: out };
    }
    Object.keys(raw.answered).forEach(function (vid) {
      const entry = raw.answered[vid];
      if (!entry || typeof entry !== 'object') return;
      if (!Number.isInteger(entry.selectedIndex)) return;
      const isCorr = Boolean(entry.isCorrect);
      out[cleanStr(vid, 48)] = {
        selectedIndex: entry.selectedIndex,
        isCorrect: isCorr,
        firstTryCorrect: entry.firstTryCorrect !== undefined ? Boolean(entry.firstTryCorrect) : isCorr,
        ts: Number.isFinite(entry.ts) ? entry.ts : Date.now()
      };
    });
    return { answered: out };
  }

  function ensureInitialized() {
    const rawMistakes = safeRead(KEYS.MISTAKES, null);
    if (!Array.isArray(rawMistakes)) {
      safeWrite(KEYS.MISTAKES, getDefaultMistakes());
    } else {
      const cleaned = rawMistakes.map(sanitizeMistakeRecord).filter(Boolean);
      if (cleaned.length !== rawMistakes.length) {
        safeWrite(KEYS.MISTAKES, cleaned);
      }
    }

    const rawQuiz = safeRead(KEYS.QUIZ, null);
    if (!rawQuiz || typeof rawQuiz !== 'object') {
      safeWrite(KEYS.QUIZ, { answered: {} });
    }
  }

  function getLang() {
    try {
      const saved = global.localStorage.getItem(KEYS.LANG);
      return VALID_LANGS.indexOf(saved) >= 0 ? saved : 'zh';
    } catch (e) {
      return 'zh';
    }
  }

  function setLang(lang) {
    const valid = VALID_LANGS.indexOf(lang) >= 0 ? lang : 'zh';
    try {
      global.localStorage.setItem(KEYS.LANG, valid);
      return true;
    } catch (e) {
      return false;
    }
  }

  function getMistakes() {
    ensureInitialized();
    const raw = safeRead(KEYS.MISTAKES, []);
    if (!Array.isArray(raw)) return [];
    const seen = {};
    const out = [];
    raw.forEach(function (item) {
      const rec = sanitizeMistakeRecord(item);
      if (rec && !seen[rec.id]) {
        seen[rec.id] = true;
        out.push(rec);
      }
    });
    return out;
  }

  /**
   * 保存内置案例：排除预置演示记录，且若已存在个人保存记录则不重置进度
   */
  function saveCaseToMistakes(caseObj) {
    const list = getMistakes();
    const existing = list.find(function (item) {
      return item.caseId === caseObj.id && !item.isCustom && !item.isDemo;
    });
    if (existing) {
      return { existed: true, savedOk: true, record: existing };
    }

    const today = toDateStr(new Date());
    const newRecord = {
      id: 'm-' + Date.now(),
      caseId: caseObj.id,
      titleZh: caseObj.zh.shortTitle,
      titleHk: caseObj['zh-HK'].shortTitle,
      titleEn: caseObj.en.shortTitle,
      topicKey: caseObj.simMode || 'dof',
      topicZh: caseObj.zh.topic.split('·')[0].trim(),
      topicHk: caseObj['zh-HK'].topic.split('·')[0].trim(),
      topicEn: caseObj.en.topic.split('·')[0].trim(),
      errorTagZh: caseObj.zh.errorTags[0],
      errorTagHk: caseObj['zh-HK'].errorTags[0],
      errorTagEn: caseObj.en.errorTags[0],
      stage: 0,
      intervalDays: 1,
      nextReviewDate: addDays(today, 1),
      createdDate: today,
      reviewCount: 0,
      mastered: false,
      isDemo: false,
      isCustom: false
    };

    list.unshift(newRecord);
    const ok = safeWrite(KEYS.MISTAKES, list);
    return { existed: false, savedOk: ok, record: newRecord };
  }

  /**
   * 保存自定义上传人工核对诊断至错题本
   */
  function saveCustomMistake(customDiag, baseCase) {
    const list = getMistakes();
    const today = toDateStr(new Date());
    const fileLabel = cleanStr(customDiag.fileName || 'uploaded', 40);
    const newRecord = {
      id: 'mc-' + Date.now(),
      caseId: baseCase.id,
      titleZh: '上传复核：' + fileLabel + '（' + baseCase.zh.shortTitle + '）',
      titleHk: '上載覆核：' + fileLabel + '（' + baseCase['zh-HK'].shortTitle + '）',
      titleEn: 'Upload Audit: ' + fileLabel + ' (' + baseCase.en.shortTitle + ')',
      topicKey: customDiag.simMode || baseCase.simMode || 'dof',
      topicZh: baseCase.zh.topic.split('·')[0].trim(),
      topicHk: baseCase['zh-HK'].topic.split('·')[0].trim(),
      topicEn: baseCase.en.topic.split('·')[0].trim(),
      errorTagZh: (customDiag.errorTags && customDiag.errorTags[0]) || baseCase.zh.errorTags[0],
      errorTagHk: (customDiag.errorTags && customDiag.errorTags[0]) || baseCase['zh-HK'].errorTags[0],
      errorTagEn: (customDiag.errorTags && customDiag.errorTags[0]) || baseCase.en.errorTags[0],
      stage: 0,
      intervalDays: 1,
      nextReviewDate: addDays(today, 1),
      createdDate: today,
      reviewCount: 0,
      mastered: false,
      isDemo: false,
      isCustom: true
    };
    list.unshift(newRecord);
    const ok = safeWrite(KEYS.MISTAKES, list);
    return { existed: false, savedOk: ok, record: newRecord };
  }

  function completeReview(id, isMastered) {
    const list = getMistakes();
    const today = toDateStr(new Date());
    const target = list.find(function (m) { return m.id === id; });
    if (!target) return null;

    target.reviewCount += 1;
    if (isMastered) {
      const nextStage = Math.min(target.stage + 1, INTERVALS.length - 1);
      const reachedEnd = target.stage >= INTERVALS.length - 1;
      target.stage = nextStage;
      target.intervalDays = INTERVALS[nextStage];
      target.mastered = reachedEnd;
      target.nextReviewDate = addDays(today, INTERVALS[nextStage]);
    } else {
      target.stage = 0;
      target.intervalDays = 1;
      target.mastered = false;
      target.nextReviewDate = addDays(today, 1);
    }

    safeWrite(KEYS.MISTAKES, list);
    return target;
  }

  function removeMistake(id) {
    const list = getMistakes().filter(function (m) { return m.id !== id; });
    return safeWrite(KEYS.MISTAKES, list);
  }

  /**
   * 仅恢复缺失的预置演示记录，不覆盖用户自己诊断保存的数据
   */
  function restoreDemoMistakes() {
    const current = getMistakes();
    const defaults = getDefaultMistakes();
    defaults.forEach(function (defItem) {
      const has = current.some(function (c) { return c.id === defItem.id; });
      if (!has) current.push(defItem);
    });
    return safeWrite(KEYS.MISTAKES, current);
  }

  function clearAllUserData() {
    const ok1 = safeWrite(KEYS.MISTAKES, []);
    const ok2 = safeWrite(KEYS.QUIZ, { answered: {} });
    return ok1 && ok2;
  }

  function isDueTodayOrPast(record) {
    if (record.mastered) return false;
    return record.nextReviewDate <= toDateStr(new Date());
  }

  function recordQuizAttempt(variantId, selectedIndex, isCorrect) {
    ensureInitialized();
    const data = sanitizeQuizMap(safeRead(KEYS.QUIZ, { answered: {} }));
    const prev = data.answered[variantId];
    data.answered[variantId] = {
      selectedIndex: selectedIndex,
      isCorrect: Boolean(isCorrect),
      firstTryCorrect: prev ? prev.firstTryCorrect : Boolean(isCorrect),
      ts: Date.now()
    };
    return safeWrite(KEYS.QUIZ, data);
  }

  function clearCaseQuizStats(variantIds) {
    ensureInitialized();
    const data = sanitizeQuizMap(safeRead(KEYS.QUIZ, { answered: {} }));
    (variantIds || []).forEach(function (vid) {
      delete data.answered[vid];
    });
    return safeWrite(KEYS.QUIZ, data);
  }

  function getQuizStats() {
    ensureInitialized();
    const data = sanitizeQuizMap(safeRead(KEYS.QUIZ, { answered: {} }));
    const entries = Object.values(data.answered);
    const total = entries.length;
    const correct = entries.filter(function (e) { return e.firstTryCorrect; }).length;
    return {
      total: total,
      correct: correct,
      accuracy: total === 0 ? null : Math.round((correct / total) * 100),
      answeredMap: data.answered
    };
  }

  EngClinic.Storage = {
    INTERVALS: INTERVALS,
    toDateStr: toDateStr,
    addDays: addDays,
    getLang: getLang,
    setLang: setLang,
    getMistakes: getMistakes,
    saveCaseToMistakes: saveCaseToMistakes,
    saveCustomMistake: saveCustomMistake,
    completeReview: completeReview,
    removeMistake: removeMistake,
    restoreDemoMistakes: restoreDemoMistakes,
    clearAllUserData: clearAllUserData,
    isDueTodayOrPast: isDueTodayOrPast,
    recordQuizAttempt: recordQuizAttempt,
    clearCaseQuizStats: clearCaseQuizStats,
    getQuizStats: getQuizStats
  };
})(window);
