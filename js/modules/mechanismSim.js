/**
 * 知错 EngClinic — 3 合 1 高清交互式机构仿真引擎 (Canvas 2D)
 *
 * 重点升级：
 * 1) 模式 dof：真实 5 构件闭环运动学（A-B-C-D 四杆 + 焊接支臂 ME + C-F-G 滑块），严格 n=5, PL=7, PH=0 => F=1；
 *    错误视图在焊缝 M 放入假铰链，自由度增至 F=2；凸轮高副科普改为独立可选开关。
 * 2) 模式 fourbar：修复 jumpToMinGamma（θ=0 为 BD=d-a=65mm => 49.2°），摇杆死点采用真实 A-B-C 共线检测；
 *    钝角时 γ 扇形绘在锐角补角侧；不可装配时停止跳动并报错。
 * 3) 模式 gear：内啮合接触点严格位于 x2 - r2p 最左内切点；按需绘制（暂停停止 rAF 空转）与 readout 节流。
 */
(function (global) {
  'use strict';

  const EngClinic = (global.EngClinic = global.EngClinic || {});

  function createSimulator(canvas, options) {
    const ctx = canvas.getContext('2d');
    const init = (options && options.initialState) || {};

    const state = {
      mode: (options && options.mode) || init.mode || 'dof',
      playing: init.playing !== undefined ? Boolean(init.playing) : true,
      speed: Number.isFinite(init.speed) ? init.speed : 1.0,
      angle: Number.isFinite(init.angle) ? init.angle : 0.72,
      rafId: null,
      lastTs: 0,
      lastReadoutTs: 0,
      lastReadoutSig: '',
      // 模式 1 参数
      dofStudentView: Boolean(init.dofStudentView),
      showHigherPairDemo: Boolean(init.showHigherPairDemo),
      // 模式 2 参数 (mm)
      a: Number.isFinite(init.a) ? init.a : 35,
      b: Number.isFinite(init.b) ? init.b : 85,
      c: Number.isFinite(init.c) ? init.c : 65,
      d: Number.isFinite(init.d) ? init.d : 100,
      rockerDriveDemo: Boolean(init.rockerDriveDemo),
      // 模式 3 参数
      z1: Number.isFinite(init.z1) ? init.z1 : 20,
      z2: Number.isFinite(init.z2) ? init.z2 : 40,
      z2p: Number.isFinite(init.z2p) ? init.z2p : 25,
      z3: Number.isFinite(init.z3) ? init.z3 : 75,
      inputCw: init.inputCw !== undefined ? Boolean(init.inputCw) : true
    };

    const onReadout = (options && options.onReadout) || function () {};
    let cachedDim = { w: 640, h: 360 };

    function measureCanvas() {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(280, rect.width || 640);
      const h = Math.max(240, rect.height || 360);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cachedDim = { w: w, h: h };
      return cachedDim;
    }

    function emitReadout(payload) {
      const sig = JSON.stringify(payload);
      const now = performance.now();
      if (sig !== state.lastReadoutSig && (now - state.lastReadoutTs > 90 || !state.playing)) {
        state.lastReadoutSig = sig;
        state.lastReadoutTs = now;
        onReadout(payload);
      }
    }

    function drawGrid(w, h) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(29, 78, 216, 0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 28) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    }

    function drawGroundHatch(x, y, width) {
      ctx.save();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - width / 2, y + 10);
      ctx.lineTo(x + width / 2, y + 10);
      ctx.stroke();
      for (let dx = -width / 2 + 4; dx <= width / 2; dx += 8) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y + 10);
        ctx.lineTo(x + dx - 6, y + 18);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawPin(x, y, r, strokeColor, fillColor) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r || 5.5, 0, Math.PI * 2);
      ctx.fillStyle = fillColor || '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = strokeColor || '#0F172A';
      ctx.stroke();
      ctx.restore();
    }

    function drawLink(x1, y1, x2, y2, color, width) {
      ctx.save();
      ctx.strokeStyle = color || '#0F172A';
      ctx.lineWidth = width || 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    // =====================================================
    // 严格四杆闭环运动学求交（A-B-C-D）
    // =====================================================
    function solveFourBar(a, b, c, d, theta) {
      const Bx = a * Math.cos(theta);
      const By = a * Math.sin(theta);
      const Dx = d;
      const Dy = 0;

      const dx = Dx - Bx;
      const dy = Dy - By;
      const BD = Math.hypot(dx, dy);

      if (BD > b + c - 0.001 || BD < Math.abs(b - c) + 0.001) {
        return { valid: false, BD: BD };
      }

      const cosAlpha = (b * b + BD * BD - c * c) / (2 * b * BD);
      const alpha = Math.acos(Math.max(-1, Math.min(1, cosAlpha)));
      const baseAngle = Math.atan2(dy, dx);
      const couplerAngle = baseAngle + alpha;
      const Cx = Bx + b * Math.cos(couplerAngle);
      const Cy = By + b * Math.sin(couplerAngle);

      const cosInterior = (b * b + c * c - BD * BD) / (2 * b * c);
      const interiorDeg = (Math.acos(Math.max(-1, Math.min(1, cosInterior))) * 180) / Math.PI;
      const gamma = interiorDeg > 90 ? 180 - interiorDeg : interiorDeg;

      // 摇杆主动死点检测：A、B、C 三点共线（向量 AB 与 BC 叉积归一化）
      const abx = Bx;
      const aby = By;
      const bcx = Cx - Bx;
      const bcy = Cy - By;
      const lenAB = Math.hypot(abx, aby) || 1;
      const lenBC = Math.hypot(bcx, bcy) || 1;
      const crossNorm = Math.abs(abx * bcy - aby * bcx) / (lenAB * lenBC);

      return {
        valid: true,
        Ax: 0, Ay: 0,
        Bx: Bx, By: By,
        Cx: Cx, Cy: Cy,
        Dx: Dx, Dy: Dy,
        interiorDeg: interiorDeg,
        gamma: gamma,
        abcCollinear: crossNorm < 0.085
      };
    }

    // =====================================================
    // 模式 1：真实 5 构件 7 低副闭环仿真 + 独立高副科普开关
    // =====================================================
    function renderDofMode(w, h) {
      const lang = EngClinic.state.lang;
      const isEn = lang === 'en';
      const isHk = lang === 'zh-HK';
      // 固定严格杆长：a=34, b=92, c=68, d=104 (Grashof成立)
      const sol = solveFourBar(34, 92, 68, 104, state.angle);
      if (!sol.valid) return;

      const L4 = 78;
      const yG = 14;
      const dySlider = sol.Cy - yG;
      const Fx = sol.Cx + Math.sqrt(Math.max(4, L4 * L4 - dySlider * dySlider));
      const Fy = yG;

      // 焊接刚体支臂 ME：正常刚性垂直 BC；学生错误视角在 M 处产生自由角摆动
      const Mx = (sol.Bx + sol.Cx) / 2;
      const My = (sol.By + sol.Cy) / 2;
      const bcAngle = Math.atan2(sol.Cy - sol.By, sol.Cx - sol.Bx);
      const swingOffset = state.dofStudentView ? 0.42 * Math.sin(state.angle * 2.4) : 0;
      const armAngle = bcAngle - Math.PI / 2 + swingOffset;
      const Ex = Mx + 40 * Math.cos(armAngle);
      const Ey = My + 40 * Math.sin(armAngle);

      const maxSpanX = state.showHigherPairDemo ? 260 : 210;
      const scale = Math.min((w * 0.72) / maxSpanX, (h * 0.65) / 135);
      const ox = w * 0.14;
      const oy = h * 0.74;

      function pt(x, y) {
        return { x: ox + x * scale, y: oy - y * scale };
      }

      const A = pt(sol.Ax, sol.Ay);
      const B = pt(sol.Bx, sol.By);
      const C = pt(sol.Cx, sol.Cy);
      const D = pt(sol.Dx, sol.Dy);
      const M = pt(Mx, My);
      const E = pt(Ex, Ey);
      const F = pt(Fx, Fy);

      drawGroundHatch(A.x, A.y, 32);
      drawGroundHatch(D.x, D.y, 32);

      // 导路 G（固定机架）
      ctx.save();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(F.x - 36, F.y + 13);
      ctx.lineTo(F.x + 36, F.y + 13);
      ctx.stroke();
      ctx.restore();

      // 绘制 5 个活动构件
      drawLink(A.x, A.y, B.x, B.y, '#1E293B', 5.5); // 1 曲柄
      drawLink(B.x, B.y, C.x, C.y, '#1D4ED8', 5.5); // 2 焊接体主杆
      drawLink(M.x, M.y, E.x, E.y, state.dofStudentView ? '#DC2626' : '#1D4ED8', 5); // 2 支臂
      drawLink(C.x, C.y, D.x, D.y, '#0F172A', 5.5); // 3 摇杆
      drawLink(C.x, C.y, F.x, F.y, '#0284C7', 5);   // 4 连杆

      // 构件 5：滑块
      ctx.save();
      ctx.fillStyle = '#E0F2FE';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2;
      ctx.fillRect(F.x - 15, F.y - 10, 30, 20);
      ctx.strokeRect(F.x - 15, F.y - 10, 30, 20);
      ctx.restore();

      // 焊缝 M / 错误假铰链标注
      if (state.dofStudentView) {
        drawPin(M.x, M.y, 6.5, '#DC2626', '#FEE2E2');
        ctx.fillStyle = '#DC2626';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(isEn ? 'Split weld! (+1 n)' : (isHk ? '拆開焊縫 (n+1)' : '拆开焊缝 (n+1)'), M.x - 40, M.y - 14);
      } else {
        ctx.save();
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(M.x - 7, M.y - 5); ctx.lineTo(M.x + 7, M.y + 5);
        ctx.moveTo(M.x - 5, M.y + 6); ctx.lineTo(M.x + 6, M.y - 6);
        ctx.stroke();
        ctx.fillStyle = '#059669';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(isEn ? 'Weld M: 1 Body' : (isHk ? '焊縫 M: 合為1體' : '焊缝 M: 合为1体'), M.x - 42, M.y - 12);
        ctx.restore();
      }

      // 复合铰链 C 标注
      const pulse = 9 + 2.5 * Math.sin(state.angle * 3);
      ctx.save();
      ctx.beginPath();
      ctx.arc(C.x, C.y, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      drawPin(C.x, C.y, 6, '#DC2626', '#FEF2F2');

      ctx.fillStyle = '#DC2626';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(
        state.dofStudentView
          ? (isEn ? 'C: miscounted 3 pairs' : (isHk ? 'C 誤算 3 副' : 'C 误算 3 副'))
          : (isEn ? 'C: 3 links = 2 pairs' : (isHk ? 'C 複合鉸鏈 (3桿=2副)' : 'C 复合铰链 (3杆=2副)')),
        C.x - 36,
        C.y - 16
      );

      drawPin(A.x, A.y, 5);
      drawPin(B.x, B.y, 5);
      drawPin(D.x, D.y, 5);
      drawPin(F.x, F.y, 4.5);

      // 独立可选：附加凸轮滚子高副科普（默认关闭以免干扰 PH=0）
      if (state.showHigherPairDemo && w > 380) {
        const camX = w * 0.87;
        const camY = h * 0.54;
        ctx.save();
        ctx.strokeStyle = '#CBD5E1';
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(camX - 48, camY - 76, 92, 134);
        ctx.setLineDash([]);
        ctx.translate(camX, camY);
        ctx.rotate(state.angle);
        ctx.beginPath();
        ctx.ellipse(5, 0, 26, 20, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#EFF6FF';
        ctx.fill();
        ctx.strokeStyle = '#1D4ED8';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        const lobeY = camY - (22 + 5 * Math.sin(state.angle));
        drawLink(camX, lobeY - 8, camX, lobeY - 42, '#475569', 3.5);
        drawPin(camX, lobeY - 8, 6.5, '#0284C7', '#E0F2FE');
        ctx.beginPath();
        ctx.arc(camX, lobeY, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = '#D97706';
        ctx.fill();
        ctx.fillStyle = '#B45309';
        ctx.font = 'bold 10.5px sans-serif';
        ctx.fillText(isEn ? 'Standalone P_H Demo' : (isHk ? '獨立高副科普示意' : '独立高副科普示意'), camX - 44, camY + 48);
      }

      ctx.fillStyle = state.dofStudentView ? '#991B1B' : '#065F46';
      ctx.font = 'bold 12.5px sans-serif';
      ctx.fillText(
        state.dofStudentView
          ? (isEn ? '[Student Fault] n=6, P_L=8, P_H=0 → F=2' : (isHk ? '【學生錯解】n=6, P_L=8, P_H=0 → F=2' : '【学生错解】n=6, P_L=8, P_H=0 → F=2'))
          : (isEn ? '[Verified 5-Link] n=5, P_L=7, P_H=0 → F=1' : (isHk ? '【嚴格 5 構件】n=5, P_L=7, P_H=0 → F=1' : '【严格 5 构件】n=5, P_L=7, P_H=0 → F=1')),
        14,
        24
      );

      emitReadout({
        mode: 'dof',
        n: state.dofStudentView ? 6 : 5,
        pl: state.dofStudentView ? 8 : 7,
        ph: 0,
        f: state.dofStudentView ? 2 : 1,
        isStudentView: state.dofStudentView
      });
    }

    // =====================================================
    // 模式 2：曲柄摇杆机构死点与锐角传动角 γ 仿真
    // =====================================================
    function renderFourBarMode(w, h) {
      const lang = EngClinic.state.lang;
      const isEn = lang === 'en';
      const isHk = lang === 'zh-HK';
      const verify = EngClinic.DiagnosisService.verifyFourBar({ a: state.a, b: state.b, c: state.c, d: state.d });

      if (!verify.valid || !verify.canAssemble) {
        ctx.fillStyle = '#DC2626';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(
          isEn ? '⚠ Link lengths cannot assemble into a closed four-bar loop!' : (isHk ? '⚠ 當前桿長無法裝配成閉環四桿機構（停止計算 γ）' : '⚠ 当前杆长无法装配成闭环四杆机构（停止计算 γ）'),
          18,
          h * 0.45
        );
        emitReadout({
          mode: 'fourbar',
          invalid: true
        });
        return;
      }

      const scale = Math.min((w * 0.62) / (state.d + state.a + 24), (h * 0.65) / Math.max(state.b, state.c, 92));
      const ox = w * 0.24;
      const oy = h * 0.72;

      function toCanvas(pt) {
        return { x: ox + pt.x * scale, y: oy - pt.y * scale };
      }

      const sol = solveFourBar(state.a, state.b, state.c, state.d, state.angle);
      if (!sol.valid) return;

      const A = toCanvas({ x: 0, y: 0 });
      const D = toCanvas({ x: state.d, y: 0 });
      const B = toCanvas({ x: sol.Bx, y: sol.By });
      const C = toCanvas({ x: sol.Cx, y: sol.Cy });

      drawGroundHatch(A.x, A.y, 32);
      drawGroundHatch(D.x, D.y, 32);

      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(D.x, D.y); ctx.stroke();
      ctx.restore();

      const isDeadAlert = state.rockerDriveDemo && sol.abcCollinear;
      const gammaWarn = sol.gamma < 40;

      drawLink(A.x, A.y, B.x, B.y, isDeadAlert ? '#DC2626' : '#1D4ED8', 5.5);
      drawLink(B.x, B.y, C.x, C.y, isDeadAlert ? '#DC2626' : '#0F172A', 5.5);
      drawLink(D.x, D.y, C.x, C.y, '#0284C7', 5.5);

      // 绘制锐角传动角 γ 扇形（钝角时自动画到连杆反向延长线构成锐角）
      let angCoupler = Math.atan2(B.y - C.y, B.x - C.x);
      if (sol.interiorDeg > 90) {
        angCoupler += Math.PI;
        // 绘出短短的延长虚线辅助理解补角
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(C.x, C.y);
        ctx.lineTo(C.x + 32 * Math.cos(angCoupler), C.y + 32 * Math.sin(angCoupler));
        ctx.stroke();
        ctx.restore();
      }
      const angCD = Math.atan2(D.y - C.y, D.x - C.x);
      let diff = angCD - angCoupler;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(C.x, C.y);
      ctx.arc(C.x, C.y, 25, angCoupler, angCoupler + diff, diff < 0);
      ctx.closePath();
      ctx.fillStyle = gammaWarn ? 'rgba(220, 38, 38, 0.25)' : 'rgba(217, 119, 6, 0.22)';
      ctx.fill();
      ctx.strokeStyle = gammaWarn ? '#DC2626' : '#D97706';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = gammaWarn ? '#DC2626' : '#B45309';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('γ = ' + sol.gamma.toFixed(1) + '°', C.x + 12, C.y - 12);
      ctx.restore();

      drawPin(A.x, A.y, 5);
      drawPin(B.x, B.y, 5, isDeadAlert ? '#DC2626' : '#0F172A');
      drawPin(C.x, C.y, 5);
      drawPin(D.x, D.y, 5);

      ctx.fillStyle = '#1E40AF';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('a=' + state.a, (A.x + B.x) / 2 - 20, (A.y + B.y) / 2);
      ctx.fillStyle = '#0F172A';
      ctx.fillText('b=' + state.b, (B.x + C.x) / 2, (B.y + C.y) / 2 - 10);
      ctx.fillStyle = '#0369A1';
      ctx.fillText('c=' + state.c, (C.x + D.x) / 2 + 8, (C.y + D.y) / 2);

      ctx.fillStyle = (isDeadAlert || gammaWarn) ? '#DC2626' : '#065F46';
      ctx.font = 'bold 12.5px sans-serif';
      let topBanner = verify.isCrankRocker
        ? (isEn ? 'Grashof Crank-Rocker · 0 Crank-Drive Dead-Centers' : (isHk ? 'Grashof 曲柄搖桿成立 · 曲柄主動無死點' : 'Grashof 曲柄摇杆成立 · 曲柄主动无死点'))
        : (isEn ? 'Non-Crank-Rocker lengths (still closed loop)' : (isHk ? '當前桿長不滿足曲柄搖桿條件' : '当前杆长不满足曲柄摇杆条件'));
      if (state.rockerDriveDemo) {
        topBanner = isDeadAlert
          ? (isEn ? '⚠ Rocker-Driven Dead-Center! A-B-C Collinear' : (isHk ? '⚠ 搖桿主動死點！A、B、C 三點共線' : '⚠ 摇杆主动死点！A、B、C 三点共线'))
          : (isEn ? 'Rocker-Driven Demo: Watch A-B-C collinearity' : (isHk ? '搖桿主動模式：觀察連桿 BC 與曲柄 AB 共線死點' : '摇杆主动模式：观察连杆 BC 与曲柄 AB 共线死点'));
      }
      ctx.fillText(topBanner, 14, 24);

      emitReadout({
        mode: 'fourbar',
        gamma: sol.gamma.toFixed(1),
        minGamma: verify.minGamma,
        gamma1: verify.gamma1,
        gamma2: verify.gamma2,
        below40: verify.below40
      });
    }

    // =====================================================
    // 模式 3：外啮合 + 内啮合复合齿轮系仿真（真实切点 x2 - r2p）
    // =====================================================
    function drawGearWheel(cx, cy, radius, teeth, angle, stroke, fill, isInternalRing) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      if (isInternalRing) {
        ctx.beginPath();
        ctx.arc(0, 0, radius + 12, 0, Math.PI * 2);
        ctx.arc(0, 0, radius - 2, 0, Math.PI * 2, true);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 12, 0, Math.PI * 2);
        ctx.stroke();

        const nTeeth = Math.min(44, Math.max(18, Math.round(teeth * 0.55)));
        for (let i = 0; i < nTeeth; i++) {
          const a = (i / nTeeth) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (radius - 5), Math.sin(a) * (radius - 5));
          ctx.lineTo(Math.cos(a) * (radius + 2), Math.sin(a) * (radius + 2));
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        const nTeeth = Math.min(34, Math.max(10, Math.round(teeth * 0.55)));
        for (let i = 0; i < nTeeth; i++) {
          const a = (i / nTeeth) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (radius - 2), Math.sin(a) * (radius - 2));
          ctx.lineTo(Math.cos(a) * (radius + 4), Math.sin(a) * (radius + 4));
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.moveTo(-radius * 0.65, 0); ctx.lineTo(radius * 0.65, 0);
        ctx.moveTo(0, -radius * 0.65); ctx.lineTo(0, radius * 0.65);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawDirectionArc(cx, cy, r, cw, color, label) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.2;
      const start = -Math.PI * 0.72;
      const end = -Math.PI * 0.28;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, end);
      ctx.stroke();
      const tipAngle = cw ? end : start;
      ctx.beginPath();
      ctx.arc(cx + r * Math.cos(tipAngle), cy + r * Math.sin(tipAngle), 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = 'bold 10.5px sans-serif';
      ctx.fillText(label, cx - 18, cy - r - 6);
      ctx.restore();
    }

    function renderGearMode(w, h) {
      const lang = EngClinic.state.lang;
      const isEn = lang === 'en';
      const isHk = lang === 'zh-HK';
      const safeZ3 = Math.max(state.z2p + 8, state.z3);
      const g = EngClinic.DiagnosisService.verifyGearTrain({
        z1: state.z1,
        z2: state.z2,
        z2p: state.z2p,
        z3: safeZ3,
        extCount: 1,
        inputCw: state.inputCw
      });
      if (!g.valid) return;

      // 计算居中模数与坐标：x3 = x2 + (r3 - r2p) 使得最左侧内切点严格为 x2 - r2p = x3 - r3
      const rawSpan = g.z1 + g.z2 + Math.max(g.z2 * 0.5, g.z3 - g.z2p * 0.5) + g.z3 * 0.5;
      const mod = Math.min(2.4, (w * 0.76) / Math.max(100, rawSpan), (h * 0.62) / Math.max(50, g.z3));
      const r1 = (g.z1 * mod) / 2;
      const r2 = (g.z2 * mod) / 2;
      const r2p = (g.z2p * mod) / 2;
      const r3 = (g.z3 * mod) / 2;

      const totalW = r1 * 2 + r2 + (r3 - r2p) + r3;
      const cy = h * 0.53;
      const x1 = (w - totalW) / 2 + r1;
      const x2 = x1 + r1 + r2;
      const x3 = x2 + (r3 - r2p);

      const dir1 = g.inputCw ? 1 : -1;
      const theta1 = state.angle * dir1;
      const theta2 = -theta1 * (g.z1 / g.z2);
      const theta3 = theta2 * (g.z2p / g.z3);

      drawGearWheel(x3, cy, r3, g.z3, theta3, '#0F172A', '#F8FAFC', true);
      drawGearWheel(x1, cy, r1, g.z1, theta1, '#1D4ED8', '#EFF6FF', false);
      drawGearWheel(x2, cy, r2, g.z2, theta2, '#0284C7', '#E0F2FE', false);
      drawGearWheel(x2, cy, r2p, g.z2p, theta2, '#1D4ED8', '#DBEAFE', false);

      drawPin(x1, cy, 3.5, '#0F172A', '#0F172A');
      drawPin(x2, cy, 3.5, '#0F172A', '#0F172A');
      drawPin(x3, cy, 3.5, '#0F172A', '#0F172A');

      // 真实几何切点：外切 x1 + r1，内切 x2 - r2p (= x3 - r3)
      const extX = x1 + r1;
      const intX = x2 - r2p;
      drawPin(extX, cy, 5, '#059669', '#A7F3D0');
      drawPin(intX, cy, 5.5, '#DC2626', '#FECACA');

      ctx.font = 'bold 10.5px sans-serif';
      ctx.fillStyle = '#059669';
      ctx.fillText(isEn ? 'Ext (-1)' : (isHk ? '外切(-1)' : '外切(-1)'), extX - 18, cy + r2 + 22);
      ctx.fillStyle = '#DC2626';
      ctx.fillText(isEn ? 'Int Tangency (+1)' : (isHk ? '內切(+1)' : '内切(+1)'), intX - 24, cy - r2p - 14);

      drawDirectionArc(x1, cy, r1 + 11, g.inputCw, '#1D4ED8', g.inputCw ? 'z₁ CW' : 'z₁ CCW');
      drawDirectionArc(x2, cy, r2 + 11, !g.inputCw, '#0284C7', !g.inputCw ? 'z₂ CW' : 'z₂ CCW');
      drawDirectionArc(x3, cy, r3 + 18, g.outputCw, '#DC2626', g.outputCw ? 'z₃ CW' : 'z₃ CCW');

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(
        (isEn ? 'm=1 · i₁₃ = ' : (isHk ? '外嚙合 m=1 · i₁₃ = ' : '外啮合 m=1 · i₁₃ = ')) +
        (g.signedRatio > 0 ? '+' : '') + g.signedRatio +
        (isEn ? (g.outputCw ? ' (CW)' : ' (CCW)') : (isHk ? (g.outputCw ? ' (順時針)' : ' (逆時針)') : (g.outputCw ? ' (顺时针)' : ' (逆时针)'))),
        14,
        24
      );
      ctx.fillStyle = '#64748B';
      ctx.font = '10.5px sans-serif';
      ctx.fillText(
        isEn ? 'Note: Schematic tooth profiles; z₂ and z₂\' are axially offset' : (isHk ? '註：齒廓與雙聯平面錯開為轉向示意（節圓與內切點嚴格相切）' : '注：齿廓与双联平面错开为转向示意（节圆与内切点严格相切）'),
        14,
        h - 10
      );

      emitReadout({
        mode: 'gear',
        magnitude: g.magnitude,
        signedRatio: g.signedRatio,
        inputCw: g.inputCw,
        outputCw: g.outputCw
      });
    }

    function renderOnce() {
      const dim = measureCanvas();
      drawGrid(dim.w, dim.h);
      if (state.mode === 'dof') {
        renderDofMode(dim.w, dim.h);
      } else if (state.mode === 'fourbar') {
        renderFourBarMode(dim.w, dim.h);
      } else {
        renderGearMode(dim.w, dim.h);
      }
    }

    function tick(ts) {
      if (!state.playing) {
        state.rafId = null;
        return;
      }
      if (!state.lastTs) state.lastTs = ts;
      const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
      state.lastTs = ts;
      state.angle += dt * 1.45 * state.speed;
      renderOnce();
      state.rafId = global.requestAnimationFrame(tick);
    }

    function ensureLoop() {
      if (state.playing && !state.rafId) {
        state.lastTs = 0;
        state.rafId = global.requestAnimationFrame(tick);
      }
    }

    function onResize() {
      renderOnce();
    }
    global.addEventListener('resize', onResize);

    renderOnce();
    ensureLoop();

    return {
      setMode: function (mode) {
        state.mode = mode;
        renderOnce();
      },
      setPlaying: function (flag) {
        state.playing = Boolean(flag);
        if (state.playing) {
          ensureLoop();
        } else {
          if (state.rafId) {
            global.cancelAnimationFrame(state.rafId);
            state.rafId = null;
          }
          renderOnce();
        }
      },
      isPlaying: function () {
        return state.playing;
      },
      updateParams: function (patch) {
        Object.keys(patch || {}).forEach(function (k) {
          const v = patch[k];
          if (typeof v === 'number' && !Number.isFinite(v)) return;
          state[k] = v;
        });
        renderOnce();
      },
      getState: function () {
        return Object.assign({}, state, { rafId: null });
      },
      jumpToMinGamma: function () {
        const v = EngClinic.DiagnosisService.verifyFourBar(state);
        if (!v.valid || !v.canAssemble) return;
        this.setPlaying(false);
        // θ=0 时 BD = d - a（对应 γ1）；θ=π 时 BD = d + a（对应 γ2）
        state.angle = v.gamma1 <= v.gamma2 ? 0 : Math.PI;
        renderOnce();
      },
      jumpToRockerDeadCenter: function () {
        const v = EngClinic.DiagnosisService.verifyFourBar(state);
        if (!v.valid || !v.canAssemble) return;
        this.setPlaying(false);
        state.rockerDriveDemo = true;
        // 外伸 A-B-C 共线极限：AC = a + b，三角形 ACD 余弦定理求 ∠CAD
        const ac = state.a + state.b;
        const cosCad = Math.max(-1, Math.min(1, (ac * ac + state.d * state.d - state.c * state.c) / (2 * ac * state.d)));
        state.angle = Math.acos(cosCad);
        renderOnce();
      },
      resetDefaults: function () {
        state.speed = 1.0;
        state.dofStudentView = false;
        state.showHigherPairDemo = false;
        state.a = 35; state.b = 85; state.c = 65; state.d = 100;
        state.rockerDriveDemo = false;
        state.z1 = 20; state.z2 = 40; state.z2p = 25; state.z3 = 75;
        state.inputCw = true;
        this.setPlaying(true);
        renderOnce();
      },
      destroy: function () {
        global.removeEventListener('resize', onResize);
        if (state.rafId) {
          global.cancelAnimationFrame(state.rafId);
          state.rafId = null;
        }
      }
    };
  }

  EngClinic.MechanismSim = {
    createSimulator: createSimulator
  };
})(window);
