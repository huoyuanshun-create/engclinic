/**
 * 知错 EngClinic — 双主题公式卡渲染与自适应高度 2x 高清 PNG 导出
 */
(function (global) {
  'use strict';

  const EngClinic = (global.EngClinic = global.EngClinic || {});

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderFormulaCardHtml(cardData, theme) {
    const t = EngClinic.t;
    const themeClass = theme === 'blueprint' ? 'theme-blueprint' : 'theme-light';

    return `
      <div class="formula-card-preview ${themeClass}" id="formulaCardVisual">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <div style="font-size:0.76rem;opacity:0.75;font-weight:600;">知错 EngClinic · Study Card</div>
            <h3 style="margin:4px 0 0;font-size:1.15rem;">${escapeHtml(cardData.title)}</h3>
          </div>
          <span class="pill ${theme === 'blueprint' ? 'pill-blue' : 'pill-slate'}">1/3/7/15d</span>
        </div>

        <div class="formula-main-equation math-expr">${escapeHtml(cardData.equation)}</div>

        <div class="formula-subbox" style="margin-bottom:12px;">
          <strong style="display:block;margin-bottom:6px;">${t('formulaVarsTitle')}</strong>
          <ul style="margin:0;padding-left:18px;display:grid;gap:4px;">
            ${cardData.vars.map(function (v) { return '<li>' + escapeHtml(v) + '</li>'; }).join('')}
          </ul>
        </div>

        <div class="formula-grid-2">
          <div class="formula-subbox">
            <strong style="display:block;margin-bottom:6px;">${t('formulaCondTitle')}</strong>
            <ul style="margin:0;padding-left:18px;display:grid;gap:4px;">
              ${cardData.conditions.map(function (c) { return '<li>' + escapeHtml(c) + '</li>'; }).join('')}
            </ul>
          </div>
          <div class="formula-subbox">
            <strong style="display:block;margin-bottom:6px;color:${theme === 'blueprint' ? '#FCA5A5' : '#DC2626'};">⚠ ${t('formulaTrapTitle')}</strong>
            <ul style="margin:0;padding-left:18px;display:grid;gap:4px;">
              ${cardData.traps.map(function (tr) { return '<li>' + escapeHtml(tr) + '</li>'; }).join('')}
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  function wrapLines(ctx, text, maxWidth) {
    const chars = Array.from(String(text));
    const lines = [];
    let current = '';
    for (let i = 0; i < chars.length; i++) {
      const test = current + chars[i];
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = chars[i];
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  /**
   * 两阶段排版测量 + 2x 高清 PNG 导出（绝不截断或溢出长公式与英文文本）
   */
  function downloadPng(cardData, theme, fileSlug) {
    const t = EngClinic.t;
    const W = 960;
    const dpr = 2;
    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');

    // 第一阶段：计算所有折行所需精确高度
    mCtx.font = 'bold 25px sans-serif';
    const titleLines = wrapLines(mCtx, cardData.title, W - 88);

    mCtx.font = 'bold 22px Georgia, serif';
    const eqLines = wrapLines(mCtx, cardData.equation, W - 128);
    const eqBoxH = Math.max(66, eqLines.length * 30 + 34);

    mCtx.font = '15px sans-serif';
    const varLineGroups = cardData.vars.map(function (v) { return wrapLines(mCtx, '• ' + v, W - 104); });
    const varTotalLines = varLineGroups.reduce(function (s, lns) { return s + lns.length; }, 0);

    const colW = (W - 116) / 2;
    mCtx.font = '14.5px sans-serif';
    const condLineGroups = cardData.conditions.map(function (c) { return wrapLines(mCtx, '• ' + c, colW); });
    const trapLineGroups = cardData.traps.map(function (tr) { return wrapLines(mCtx, '• ' + tr, colW); });
    const condLines = condLineGroups.reduce(function (s, lns) { return s + lns.length; }, 0);
    const trapLines = trapLineGroups.reduce(function (s, lns) { return s + lns.length; }, 0);

    const titleEndY = 66 + titleLines.length * 32;
    const eqTopY = titleEndY + 12;
    const varsStartY = eqTopY + eqBoxH + 34;
    const colsStartY = varsStartY + 28 + varTotalLines * 22 + 18;
    const colsHeight = 28 + Math.max(condLines, trapLines) * 22;
    const H = Math.max(640, colsStartY + colsHeight + 70);

    // 第二阶段：按动态高度 H 绘制高清卡片
    const canvas = document.createElement('canvas');
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const isDark = theme === 'blueprint';
    ctx.fillStyle = isDark ? '#0B1930' : '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = isDark ? 'rgba(147, 197, 253, 0.08)' : 'rgba(29, 78, 216, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    ctx.strokeStyle = isDark ? '#1E3A8A' : '#BFDBFE';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.fillStyle = isDark ? '#93C5FD' : '#1D4ED8';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('知错 EngClinic · Engineering Formula Card', 44, 54);

    ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
    ctx.font = 'bold 25px sans-serif';
    let ty = 88;
    titleLines.forEach(function (ln) {
      ctx.fillText(ln, 44, ty);
      ty += 32;
    });

    ctx.fillStyle = isDark ? 'rgba(30, 64, 175, 0.42)' : '#EFF6FF';
    ctx.fillRect(44, eqTopY, W - 88, eqBoxH);
    ctx.strokeStyle = isDark ? '#3B82F6' : '#93C5FD';
    ctx.lineWidth = 2;
    ctx.strokeRect(44, eqTopY, W - 88, eqBoxH);

    ctx.fillStyle = isDark ? '#DBEAFE' : '#1E40AF';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    let ey = eqTopY + 34;
    eqLines.forEach(function (ln) {
      ctx.fillText(ln, W / 2, ey);
      ey += 30;
    });
    ctx.textAlign = 'left';

    let y = varsStartY;
    ctx.fillStyle = isDark ? '#93C5FD' : '#1D4ED8';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(t('formulaVarsTitle'), 44, y);
    y += 28;

    ctx.fillStyle = isDark ? '#E2E8F0' : '#334155';
    ctx.font = '15px sans-serif';
    varLineGroups.forEach(function (lns) {
      lns.forEach(function (ln) {
        ctx.fillText(ln, 50, y);
        y += 22;
      });
    });

    let yLeft = colsStartY;
    let yRight = colsStartY;

    ctx.fillStyle = isDark ? '#6EE7B7' : '#059669';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(t('formulaCondTitle'), 44, yLeft);
    yLeft += 26;
    ctx.fillStyle = isDark ? '#E2E8F0' : '#334155';
    ctx.font = '14.5px sans-serif';
    condLineGroups.forEach(function (lns) {
      lns.forEach(function (ln) {
        ctx.fillText(ln, 48, yLeft);
        yLeft += 22;
      });
    });

    ctx.fillStyle = isDark ? '#FCA5A5' : '#DC2626';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('⚠ ' + t('formulaTrapTitle'), 44 + colW + 28, yRight);
    yRight += 26;
    ctx.fillStyle = isDark ? '#FEE2E2' : '#991B1B';
    ctx.font = '14.5px sans-serif';
    trapLineGroups.forEach(function (lns) {
      lns.forEach(function (ln) {
        ctx.fillText(ln, 48 + colW + 28, yRight);
        yRight += 22;
      });
    });

    ctx.fillStyle = isDark ? '#64748B' : '#94A3B8';
    ctx.font = '13px sans-serif';
    ctx.fillText('EngClinic · 1/3/7/15d Spaced Repetition Study Card', 44, H - 32);

    const link = document.createElement('a');
    link.download = 'engclinic-' + (fileSlug || 'formula') + '-' + theme + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function copyFormulaSummary(cardData) {
    const t = EngClinic.t;
    const text = [
      cardData.title,
      cardData.equation,
      '',
      '[' + t('formulaVarsTitle') + ']',
      cardData.vars.join('\n'),
      '',
      '[' + t('formulaCondTitle') + ']',
      cardData.conditions.join('\n'),
      '',
      '[' + t('formulaTrapTitle') + ']',
      cardData.traps.join('\n')
    ].join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return false;
      });
    }
    return Promise.resolve(false);
  }

  EngClinic.FormulaCard = {
    renderFormulaCardHtml: renderFormulaCardHtml,
    downloadPng: downloadPng,
    copyFormulaSummary: copyFormulaSummary
  };
})(window);
