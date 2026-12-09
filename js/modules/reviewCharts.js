/**
 * 知错 EngClinic — 复习日历、动态分桶薄弱点图与艾宾浩斯遗忘曲线 (纯原生 SVG)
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

  /**
   * 1. 动态分桶薄弱知识点统计图（SVG）
   */
  function renderWeakTopicsSvg(mistakes, lang) {
    const isEn = lang === 'en';
    const isHk = lang === 'zh-HK';
    const palette = {
      dof: '#1D4ED8',
      fourbar: '#0284C7',
      gear: '#D97706',
      other: '#64748B'
    };

    const buckets = {};
    mistakes.forEach(function (m) {
      const key = m.topicKey || 'other';
      if (!buckets[key]) {
        const label = isEn ? m.topicEn : (isHk ? (m.topicHk || m.topicZh) : m.topicZh);
        buckets[key] = {
          label: label || key,
          count: 0,
          due: 0,
          color: palette[key] || '#475569'
        };
      }
      buckets[key].count += 1;
      if (EngClinic.Storage.isDueTodayOrPast(m)) {
        buckets[key].due += 1;
      }
    });

    const items = Object.values(buckets);
    if (items.length === 0) {
      return `
        <svg viewBox="0 0 470 90" width="100%" height="90" xmlns="http://www.w3.org/2000/svg">
          <text x="235" y="48" text-anchor="middle" font-size="12.5" fill="#64748B">
            ${esc(isEn ? 'No logged weak topics yet.' : (isHk ? '暫無薄弱知識點記錄' : '暂无薄弱知识点记录'))}
          </text>
        </svg>
      `;
    }

    const maxVal = Math.max(2, items.reduce(function (mx, it) { return Math.max(mx, it.count); }, 0));
    const svgH = Math.max(110, 24 + items.length * 46);

    let rowsSvg = '';
    items.forEach(function (it, idx) {
      const y = 16 + idx * 46;
      const barW = Math.max(8, (it.count / maxVal) * 205);
      const unitTxt = isEn ? 'rec' : (isHk ? '題' : '题');
      const dueSuffix = isEn ? ' due)' : (isHk ? ' 待複習)' : ' 待复习)');
      const dueTxt = it.due > 0 ? (' (' + it.due + dueSuffix) : '';
      rowsSvg += `
        <text x="8" y="${y + 13}" font-size="11.5" font-weight="600" fill="#0F172A">${esc(it.label.slice(0, 14))}</text>
        <rect x="152" y="${y}" width="210" height="18" rx="5" fill="#F1F5F9"/>
        <rect x="152" y="${y}" width="${barW}" height="18" rx="5" fill="${it.color}"/>
        <text x="372" y="${y + 13}" font-size="11.5" font-weight="700" fill="#334155">
          ${it.count} ${unitTxt}${esc(dueTxt)}
        </text>
      `;
    });

    return `
      <svg viewBox="0 0 470 ${svgH}" width="100%" height="${svgH}" xmlns="http://www.w3.org/2000/svg">
        ${rowsSvg}
      </svg>
    `;
  }

  /**
   * 2. 艾宾浩斯 1/3/7/15 天记忆保持率对比模型（明确标注教学示意）
   */
  function renderEbbinghausSvg(lang) {
    const isEn = lang === 'en';
    const isHk = lang === 'zh-HK';
    const noRev = isEn ? 'Without Review' : (isHk ? '無複習快速衰減' : '无复习快速衰减');
    const titleLabel = isEn
      ? '1/3/7/15d Model (Illustrative)'
      : (isHk ? '1/3/7/15 天間隔保持率（模型示意）' : '1/3/7/15 天间隔保持率（模型示意）');

    return `
      <svg viewBox="0 0 470 190" width="100%" height="190" xmlns="http://www.w3.org/2000/svg">
        <line x1="42" y1="20" x2="42" y2="152" stroke="#CBD5E1" stroke-width="1.5"/>
        <line x1="42" y1="152" x2="445" y2="152" stroke="#CBD5E1" stroke-width="1.5"/>
        <line x1="42" y1="52" x2="445" y2="52" stroke="#A7F3D0" stroke-width="1" stroke-dasharray="4 4"/>
        <text x="8" y="56" font-size="10" fill="#059669" font-weight="700">80%</text>
        <text x="8" y="28" font-size="10" fill="#64748B">100%</text>
        <text x="14" y="154" font-size="10" fill="#64748B">0%</text>

        <path d="M42 26 Q 90 115, 170 132 T 435 144" fill="none" stroke="#DC2626" stroke-width="2" stroke-dasharray="5 4"/>
        <text x="275" y="132" font-size="10.5" fill="#DC2626">${esc(noRev)}</text>

        <path d="M42 26 Q 62 66, 86 72 L 86 28 Q 125 60, 165 65 L 165 26 Q 225 52, 285 55 L 285 24 Q 360 42, 435 44"
              fill="none" stroke="#1D4ED8" stroke-width="2.6"/>

        <circle cx="86" cy="28" r="4.5" fill="#1D4ED8"/>
        <circle cx="165" cy="26" r="4.5" fill="#1D4ED8"/>
        <circle cx="285" cy="24" r="4.5" fill="#1D4ED8"/>
        <circle cx="435" cy="44" r="4.5" fill="#059669"/>

        <text x="36" y="170" font-size="10.5" fill="#475569">Day 0</text>
        <text x="76" y="170" font-size="10.5" fill="#1D4ED8" font-weight="700">1d</text>
        <text x="155" y="170" font-size="10.5" fill="#1D4ED8" font-weight="700">3d</text>
        <text x="275" y="170" font-size="10.5" fill="#1D4ED8" font-weight="700">7d</text>
        <text x="415" y="170" font-size="10.5" fill="#059669" font-weight="700">15d</text>
        <text x="200" y="18" font-size="10.5" fill="#1D4ED8" font-weight="700">${esc(titleLabel)}</text>
      </svg>
    `;
  }

  /**
   * 3. 交互式月视图复习日历 HTML
   */
  function renderCalendarHtml(year, month, selectedDateStr, mistakes, lang) {
    const isEn = lang === 'en';
    const isHk = lang === 'zh-HK';
    const todayStr = EngClinic.Storage.toDateStr(new Date());
    const weekdays = isEn
      ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      : ['日', '一', '二', '三', '四', '五', '六'];

    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const dateMap = {};
    mistakes.forEach(function (m) {
      if (!dateMap[m.nextReviewDate]) dateMap[m.nextReviewDate] = [];
      dateMap[m.nextReviewDate].push(m);
    });

    const monthLabel = isEn
      ? firstDay.toLocaleString('en-US', { year: 'numeric', month: 'long' })
      : (year + (isHk ? ' 年 ' : ' 年 ') + (month + 1) + ' 月');

    let cells = weekdays.map(function (w) {
      return '<div class="cal-weekday">' + w + '</div>';
    }).join('');

    for (let i = 0; i < startWeekday; i++) {
      cells += '<div class="cal-day empty"></div>';
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const ds = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      const items = dateMap[ds] || [];
      const isToday = ds === todayStr;
      const isSel = ds === selectedDateStr;
      const dots = items.slice(0, 4).map(function (it) {
        const cls = it.mastered ? 'done' : (ds <= todayStr ? 'due' : 'upcoming');
        return '<span class="cal-dot ' + cls + '"></span>';
      }).join('');

      cells += `
        <button type="button" class="cal-day ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-cal-date="${esc(ds)}">
          <span>${d}</span>
          <span class="cal-dots">${dots}</span>
        </button>
      `;
    }

    return `
      <div class="calendar-header">
        <button type="button" class="btn btn-secondary btn-sm" id="calPrevBtn" aria-label="Prev Month">◀</button>
        <strong>${esc(monthLabel)}</strong>
        <button type="button" class="btn btn-secondary btn-sm" id="calNextBtn" aria-label="Next Month">▶</button>
      </div>
      <div class="calendar-grid">${cells}</div>
    `;
  }

  EngClinic.ReviewCharts = {
    renderWeakTopicsSvg: renderWeakTopicsSvg,
    renderEbbinghausSvg: renderEbbinghausSvg,
    renderCalendarHtml: renderCalendarHtml
  };
})(window);
