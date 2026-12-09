/**
 * 知错 EngClinic — 确定性公式复核内核与诊断服务抽象层
 *
 * 【后续接入真实后端 API 指南】
 * 1. 本原型为纯前端静态网站，严禁在前端代码中写入任何模型 API Key。
 * 2. 上线生产环境时，将自定义图像请求发送至自有后端代理接口
 *    （如 POST https://your-api.example.com/api/diagnose），由后端持有密钥并调用视觉模型，
 *    返回后再由本模块 verifyDof / verifyFourBar / verifyGearTrain 做二次确定性复核。
 */
(function (global) {
  'use strict';

  const EngClinic = (global.EngClinic = global.EngClinic || {});

  function parseStrictInt(raw) {
    if (raw === '' || raw === null || raw === undefined) return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || !Number.isInteger(n)) return null;
    return n;
  }

  function parsePositiveNum(raw) {
    if (raw === '' || raw === null || raw === undefined) return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return null;
    return n;
  }

  function deg(rad) {
    return (rad * 180) / Math.PI;
  }

  /**
   * 1. 平面机构自由度确定性复核：F = 3n - 2P_L - P_H
   */
  function verifyDof(params) {
    const n = parseStrictInt(params && params.n);
    const pl = parseStrictInt(params && params.pl);
    const ph = parseStrictInt(params && params.ph);
    const studentF = parseStrictInt(params && params.studentF);

    if (
      n === null || n < 1 || n > 200 ||
      pl === null || pl < 0 || pl > 500 ||
      ph === null || ph < 0 || ph > 200 ||
      studentF === null || Math.abs(studentF) > 1000
    ) {
      return { valid: false, errorKey: 'errDofParams' };
    }

    const trueF = 3 * n - 2 * pl - ph;
    return {
      valid: true,
      n: n,
      pl: pl,
      ph: ph,
      trueF: trueF,
      studentF: studentF,
      isMatch: trueF === studentF,
      delta: studentF - trueF
    };
  }

  /**
   * 2. 曲柄摇杆机构 Grashof 判定、装配性校验与最小传动角 γ_min
   */
  function verifyFourBar(params) {
    const a = parsePositiveNum(params && params.a);
    const b = parsePositiveNum(params && params.b);
    const c = parsePositiveNum(params && params.c);
    const d = parsePositiveNum(params && params.d);

    if (
      a === null || a > 10000 ||
      b === null || b > 10000 ||
      c === null || c > 10000 ||
      d === null || d > 10000
    ) {
      return { valid: false, errorKey: 'errFourbarParams' };
    }

    const sorted = [a, b, c, d].slice().sort(function (x, y) { return x - y; });
    const grashofOk = sorted[0] + sorted[3] <= sorted[1] + sorted[2];
    const isCrankRocker = grashofOk && a < b && a < c && a < d && (a + d < b + c);

    const L1 = Math.abs(d - a);
    const L2 = d + a;
    // 整周装配性：在 θ=0 (BD=|d-a|) 与 θ=π (BD=d+a) 均能构成三角形
    const canAssembleFull = (b + c > L2) && (Math.abs(b - c) < L1);

    if (!canAssembleFull) {
      return {
        valid: true,
        a: a, b: b, c: c, d: d,
        grashofOk: grashofOk,
        isCrankRocker: false,
        canAssemble: false,
        gamma1: null,
        gamma2: null,
        minGamma: null,
        deadCentersCrankDrive: null,
        below40: false,
        errorKey: 'errFourbarUnassemblable'
      };
    }

    const cos1 = (b * b + c * c - L1 * L1) / (2 * b * c);
    const angle1 = deg(Math.acos(Math.max(-1, Math.min(1, cos1))));
    const gamma1 = angle1 > 90 ? 180 - angle1 : angle1;

    const cos2 = (b * b + c * c - L2 * L2) / (2 * b * c);
    const angle2 = deg(Math.acos(Math.max(-1, Math.min(1, cos2))));
    const gamma2 = angle2 > 90 ? 180 - angle2 : angle2;

    const minGamma = Math.min(gamma1, gamma2);

    return {
      valid: true,
      a: a, b: b, c: c, d: d,
      grashofOk: grashofOk,
      isCrankRocker: isCrankRocker,
      canAssemble: true,
      gamma1: Number(gamma1.toFixed(1)),
      gamma2: Number(gamma2.toFixed(1)),
      minGamma: Number(minGamma.toFixed(1)),
      deadCentersCrankDrive: isCrankRocker ? 0 : null,
      below40: minGamma < 40
    };
  }

  /**
   * 3. 含内啮合定轴轮系传动比与转向复核
   */
  function verifyGearTrain(params) {
    const z1 = parseStrictInt(params && params.z1);
    const z2 = parseStrictInt(params && params.z2);
    const z2p = parseStrictInt(params && params.z2p);
    const z3 = parseStrictInt(params && params.z3);
    const extCount = parseStrictInt(params && params.extCount);
    const inputCw = !(params && params.inputCw === false);

    if (
      z1 === null || z1 < 6 || z1 > 1000 ||
      z2 === null || z2 < 6 || z2 > 1000 ||
      z2p === null || z2p < 6 || z2p > 1000 ||
      z3 === null || z3 <= z2p || z3 > 1000 ||
      extCount === null || extCount < 0 || extCount > 50
    ) {
      return { valid: false, errorKey: 'errGearParams' };
    }

    const magnitude = (z2 * z3) / (z1 * z2p);
    const sign = Math.pow(-1, extCount);
    const signedRatio = sign * magnitude;
    const outputCw = sign > 0 ? inputCw : !inputCw;

    return {
      valid: true,
      z1: z1,
      z2: z2,
      z2p: z2p,
      z3: z3,
      extCount: extCount,
      magnitude: Number(magnitude.toFixed(2)),
      sign: sign,
      signedRatio: Number(signedRatio.toFixed(2)),
      inputCw: inputCw,
      outputCw: outputCw
    };
  }

  /**
   * 根据用户确认的参数生成自定义图片诊断对象（绝不静默伪造）
   */
  function buildCustomDiagnosis(formType, values, lang, fileName) {
    const isEn = lang === 'en';
    const isHk = lang === 'zh-HK';

    if (formType === 'dof') {
      const res = verifyDof(values);
      if (!res.valid) return { errorKey: res.errorKey };
      const hasErr = !res.isMatch;
      return {
        isCustom: true,
        isDemoManual: true,
        caseTemplateId: 'dof-welded-hinge',
        fileName: fileName,
        simMode: 'dof',
        topic: isEn ? 'Planar DOF (Manual Check + Formula Audit)' : (isHk ? '平面機構自由度（人工核對 + 公式覆核）' : '平面机构自由度（人工核对 + 公式复核）'),
        errorTags: hasErr
          ? (isEn ? ['Formula Mismatch', 'Check n & Compound Hinges'] : (isHk ? ['數值覆核偏差', '請複核 n 與複合鉸鏈'] : ['数值复核偏差', '请复核 n 与复合铰链']))
          : (isEn ? ['Verified Match'] : (isHk ? ['覆核一致'] : ['复核一致'])),
        steps: [
          {
            idx: 1,
            status: 'ok',
            expr: 'n = ' + res.n + ', P_L = ' + res.pl + ', P_H = ' + res.ph,
            note: isEn ? 'User-confirmed structural counts.' : (isHk ? '人工核對確認後的結構參數。' : '人工核对确认后的结构参数。')
          },
          {
            idx: 2,
            status: hasErr ? 'first_error' : 'ok',
            expr: 'F_student = ' + res.studentF + '  vs  F_check = 3(' + res.n + ') − 2(' + res.pl + ') − ' + res.ph + ' = ' + res.trueF,
            note: hasErr
              ? (isEn ? '[Mismatch] ΔF = ' + res.delta + '. Re-check welded links or compound hinges.' : (isHk ? '【公式覆核不匹配】偏差 ΔF = ' + res.delta + '，請檢查焊接固連構件或複合鉸鏈計數。' : '【公式复核不匹配】偏差 ΔF = ' + res.delta + '，请检查焊接固连构件或复合铰链计数。'))
              : (isEn ? 'Matches Grübler–Kutzbach formula!' : (isHk ? '自由度公式計算與確定性覆核完全一致！' : '自由度公式计算与确定性复核完全一致！'))
          }
        ],
        verifyRows: [
          {
            item: 'F = 3n − 2P_L − P_H',
            student: String(res.studentF),
            engine: String(res.trueF),
            delta: hasErr ? 'Δ = ' + res.delta : '0'
          }
        ],
        socratic: {
          tier1: isEn ? 'Check whether welded segments are merged into 1 rigid link.' : (isHk ? '先確認圖中所有焊接固連的桿件是否已合併為 1 個剛體構件。' : '先确认图中所有焊接固连的杆件是否已合并为 1 个刚体构件。'),
          tier2: isEn ? 'At any k-link compound hinge, count (k − 1) revolute pairs.' : (isHk ? '若同一軸線有 k 個構件匯交，低副數應計 (k − 1) 個而非 k 個。' : '若同一轴线有 k 个构件汇交，低副数应计 (k − 1) 个而非 k 个。'),
          tier3Prompt: isEn ? 'Based on the confirmed parameters, what is the verified DOF value F?' : (isHk ? '按確認參數，機構真實自由度 F 為多少？' : '按确认参数，机构真实自由度 F 为多少？'),
          selfCheckPlaceholder: 'F'
        },
        selfCheckAnswer: String(res.trueF),
        selfCheckAccept: [String(res.trueF)],
        fullSolution: [
          'F = 3 × ' + res.n + ' − 2 × ' + res.pl + ' − ' + res.ph + ' = ' + res.trueF
        ]
      };
    }

    if (formType === 'fourbar') {
      const res = verifyFourBar(values);
      if (!res.valid || !res.canAssemble) return { errorKey: res.errorKey };
      return {
        isCustom: true,
        isDemoManual: true,
        caseTemplateId: 'fourbar-deadcenter',
        fileName: fileName,
        simMode: 'fourbar',
        topic: isEn ? 'Four-Bar Transmission Angle (Manual Check)' : (isHk ? '四桿機構傳動角（人工核對 + 公式覆核）' : '四杆机构传动角（人工核对 + 公式复核）'),
        errorTags: res.below40
          ? (isEn ? ['γ_min < 40° Warning', 'Review Link Ratios'] : (isHk ? ['γ_min < 40° 預警', '建議優化桿長比'] : ['γ_min < 40° 预警', '建议优化杆长比']))
          : (isEn ? ['γ_min ≥ 40° OK', 'No Crank-Drive Dead-Center'] : (isHk ? ['傳動角合規', '曲柄主動無死點'] : ['传动角合规', '曲柄主动无死点'])),
        steps: [
          {
            idx: 1,
            status: res.isCrankRocker ? 'ok' : 'first_error',
            expr: 'a=' + res.a + ', b=' + res.b + ', c=' + res.c + ', d=' + res.d + (res.isCrankRocker ? ' (Grashof Crank-Rocker)' : ' (Non-Crank-Rocker)'),
            note: res.isCrankRocker
              ? (isEn ? 'Satisfies crank-rocker Grashof criteria (0 crank-drive dead-centers).' : (isHk ? '滿足 Grashof 曲柄搖桿條件，曲柄主動無死點。' : '满足 Grashof 曲柄摇杆条件，曲柄主动无死点。'))
              : (isEn ? 'Does not meet shortest-crank Grashof crank-rocker condition.' : (isHk ? '不滿足最短桿為曲柄的 Grashof 條件。' : '不满足最短杆为曲柄的 Grashof 条件。'))
          },
          {
            idx: 2,
            status: res.below40 ? 'cascading' : 'ok',
            expr: 'γ₁(BD=d−a) = ' + res.gamma1 + '°, γ₂(BD=d+a) = ' + res.gamma2 + '° → γ_min = ' + res.minGamma + '°',
            note: res.below40
              ? (isEn ? 'γ_min < 40° empirical threshold.' : (isHk ? '最小傳動角低於經驗許用值 40°。' : '最小传动角低于经验许用值 40°。'))
              : (isEn ? 'γ_min ≥ 40° empirical guideline.' : (isHk ? '最小傳動角滿足經驗許用值 ≥ 40°。' : '最小传动角满足经验许用值 ≥ 40°。'))
          }
        ],
        verifyRows: [
          { item: 'γ₁ (BD=d−a)', student: '—', engine: res.gamma1 + '°', delta: 'θ = 0°' },
          { item: 'γ₂ (BD=d+a)', student: '—', engine: res.gamma2 + '°', delta: 'θ = 180°' },
          { item: 'γ_min', student: '—', engine: res.minGamma + '°', delta: res.below40 ? '< 40°' : '≥ 40°' }
        ],
        socratic: {
          tier1: isEn ? 'Compare (s + l) against (p + q) first.' : (isHk ? '先用最短桿與最長桿之和比較其餘兩桿之和。' : '先用最短杆与最长杆之和比较其余两杆之和。'),
          tier2: isEn ? 'Evaluate both BD = d − a and BD = d + a collinear spans.' : (isHk ? '同時代入 BD = d − a 與 BD = d + a 兩個位置求銳角。' : '同时代入 BD = d − a 与 BD = d + a 两个位置求锐角。'),
          tier3Prompt: isEn ? 'How many dead-centers exist when crank is driver?' : (isHk ? '當曲柄為主動件時，存在幾個死點？' : '当曲柄为主动件时，存在几个死点？'),
          selfCheckPlaceholder: '0'
        },
        selfCheckAnswer: res.isCrankRocker ? '0' : '2',
        selfCheckAccept: res.isCrankRocker ? ['0'] : ['2', '0'],
        fullSolution: [
          'γ₁ = ' + res.gamma1 + '°, γ₂ = ' + res.gamma2 + '°, γ_min = ' + res.minGamma + '°'
        ]
      };
    }

    const gRes = verifyGearTrain(values);
    if (!gRes.valid) return { errorKey: gRes.errorKey };
    return {
      isCustom: true,
      isDemoManual: true,
      caseTemplateId: 'gear-train-direction',
      fileName: fileName,
      simMode: 'gear',
      topic: isEn ? 'Gear Train Ratio (Manual Check)' : (isHk ? '複合輪系傳動比（人工核對 + 公式覆核）' : '复合轮系传动比（人工核对 + 公式复核）'),
      errorTags: [isEn ? '(-1)^m Sign Check' : (isHk ? '外嚙合 (-1)^m 核驗' : '外啮合 (-1)^m 核验')],
      steps: [
        {
          idx: 1,
          status: 'ok',
          expr: '|i₁₃| = (' + gRes.z2 + '×' + gRes.z3 + ') / (' + gRes.z1 + '×' + gRes.z2p + ') = ' + gRes.magnitude,
          note: isEn ? 'Tooth ratio magnitude verified.' : (isHk ? '齒數比大小計算完成。' : '齿数比大小计算完成。')
        },
        {
          idx: 2,
          status: 'ok',
          expr: 'm = ' + gRes.extCount + ' → i₁₃ = ' + (gRes.signedRatio > 0 ? '+' : '') + gRes.signedRatio,
          note: isEn
            ? ('Output sense: ' + (gRes.outputCw ? 'CW' : 'CCW') + ' (internal mesh preserves direction).')
            : (isHk ? ('輸出轉向：' + (gRes.outputCw ? '順時針 (CW)' : '逆時針 (CCW)') + '。') : ('输出转向：' + (gRes.outputCw ? '顺时针 (CW)' : '逆时针 (CCW)') + '。'))
        }
      ],
      verifyRows: [
        { item: '|i₁₃|', student: '—', engine: String(gRes.magnitude), delta: '—' },
        { item: '(-1)^m', student: '—', engine: gRes.sign > 0 ? '+1' : '−1', delta: 'm=' + gRes.extCount }
      ],
      socratic: {
        tier1: isEn ? 'Count external meshes only for direction flips.' : (isHk ? '區分外嚙合與內嚙合，僅外嚙合改變轉向。' : '区分外啮合与内啮合，仅外啮合改变转向。'),
        tier2: isEn ? 'Plug external count m into (-1)^m.' : (isHk ? '將外嚙合次數代入 (-1)^m。' : '将外啮合次数代入 (-1)^m。'),
        tier3Prompt: isEn ? 'What is external mesh count m?' : (isHk ? '目前設定的外嚙合次數 m 為多少？' : '当前设置的外啮合次数 m 为多少？'),
        selfCheckPlaceholder: 'm'
      },
      selfCheckAnswer: String(gRes.extCount),
      selfCheckAccept: [String(gRes.extCount)],
      fullSolution: [
        'i₁₃ = ' + (gRes.signedRatio > 0 ? '+' : '') + gRes.signedRatio + ' (' + (gRes.outputCw ? 'CW' : 'CCW') + ')'
      ]
    };
  }

  /**
   * 拟真 5 步 Agent 流水线执行动画（可随时跳过）
   */
  function runPipeline(onStep, onDone) {
    let step = 0;
    let cancelled = false;
    let timer = null;

    function tick() {
      if (cancelled) return;
      onStep(step);
      step += 1;
      if (step <= 5) {
        timer = setTimeout(tick, 200);
      } else {
        onDone();
      }
    }

    timer = setTimeout(tick, 70);

    return {
      skip: function () {
        if (cancelled) return;
        cancelled = true;
        if (timer) clearTimeout(timer);
        onStep(5);
        onDone();
      },
      cancel: function () {
        cancelled = true;
        if (timer) clearTimeout(timer);
      }
    };
  }

  EngClinic.DiagnosisService = {
    verifyDof: verifyDof,
    verifyFourBar: verifyFourBar,
    verifyGearTrain: verifyGearTrain,
    buildCustomDiagnosis: buildCustomDiagnosis,
    runPipeline: runPipeline
  };
})(window);
