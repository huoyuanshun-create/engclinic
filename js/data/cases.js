/**
 * 知错 EngClinic — 3 个《机械原理》核心错题案例 + 6 道变式题 + 三语公式卡 + 微检验题 + 精确几何 SVG
 */
(function (global) {
  'use strict';

  const EngClinic = (global.EngClinic = global.EngClinic || {});

  // 案例 1 SVG：按 1.8 px/unit 严格 Grashof 比例（a=34, b=92, c=68, d=104; 34+104 < 92+68）绘制 5 构件 7 低副
  // A=(72,212), B=(104.4,160.1), C=(254.3,90.0), D=(259.2,212), M=(179.4,125.0), E=(210.0,190.2), F=(356.0,186.8)
  const SVG_CASE_DOF = `
  <svg viewBox="0 0 460 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Planar 5-link Grashof DOF diagram">
    <rect width="460" height="270" fill="#FFFFFF"/>
    <g stroke="#E2E8F0" stroke-width="1">
      <line x1="0" y1="54" x2="460" y2="54"/><line x1="0" y1="108" x2="460" y2="108"/>
      <line x1="0" y1="162" x2="460" y2="162"/><line x1="0" y1="216" x2="460" y2="216"/>
    </g>
    <!-- 机架固定铰支座 A 与 D -->
    <path d="M52 220 L92 220 M60 220 L53 230 M72 220 L65 230 M84 220 L77 230" stroke="#475569" stroke-width="2"/>
    <path d="M239 220 L279 220 M247 220 L240 230 M259 220 L252 230 M271 220 L264 230" stroke="#475569" stroke-width="2"/>
    <!-- 构件 1：最短曲柄 AB (可整周回转) -->
    <line x1="72" y1="212" x2="104.4" y2="160.1" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/>
    <text x="68" y="182" font-size="11" font-weight="700" fill="#1E293B">1</text>
    <!-- 构件 2：焊接 T 形刚体（主杆 BC 与焊接支臂 ME 刚性固连） -->
    <line x1="104.4" y1="160.1" x2="254.3" y2="90.0" stroke="#1D4ED8" stroke-width="5" stroke-linecap="round"/>
    <line x1="179.4" y1="125.0" x2="210.0" y2="190.2" stroke="#1D4ED8" stroke-width="5" stroke-linecap="round"/>
    <text x="148" y="106" font-size="11" font-weight="700" fill="#1D4ED8">2 (BC+ME)</text>
    <!-- 焊缝 M 高亮 -->
    <path d="M172 119 L187 131 M173 132 L186 118" stroke="#DC2626" stroke-width="2.6"/>
    <text x="196" y="162" font-size="10.5" font-weight="700" fill="#DC2626">Weld M</text>
    <!-- 构件 3：摇杆 CD -->
    <line x1="254.3" y1="90.0" x2="259.2" y2="212" stroke="#0F172A" stroke-width="5" stroke-linecap="round"/>
    <text x="266" y="156" font-size="11" font-weight="700" fill="#0F172A">3</text>
    <!-- 构件 4：连杆 CF（与构件2、3在C形成3杆复合铰链） -->
    <line x1="254.3" y1="90.0" x2="356.0" y2="186.8" stroke="#0284C7" stroke-width="4.5" stroke-linecap="round"/>
    <text x="312" y="128" font-size="11" font-weight="700" fill="#0284C7">4</text>
    <!-- 构件 5：滑块 F 与固定导路 G -->
    <rect x="339" y="175" width="34" height="24" rx="3" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.2"/>
    <text x="351" y="168" font-size="11" font-weight="700" fill="#0369A1">5</text>
    <line x1="316" y1="202" x2="408" y2="202" stroke="#475569" stroke-width="2.5"/>
    <path d="M324 202 L318 210 M340 202 L334 210 M356 202 L350 210 M372 202 L366 210 M388 202 L382 210" stroke="#475569" stroke-width="1.6"/>
    <text x="390" y="218" font-size="10.5" font-weight="700" fill="#475569">G (导路)</text>
    <!-- 铰链节点 -->
    <circle cx="72" cy="212" r="5" fill="#fff" stroke="#0F172A" stroke-width="2.4"/>
    <circle cx="104.4" cy="160.1" r="5" fill="#fff" stroke="#0F172A" stroke-width="2.4"/>
    <circle cx="254.3" cy="90.0" r="7" fill="#FEF2F2" stroke="#DC2626" stroke-width="2.5"/>
    <circle cx="259.2" cy="212" r="5" fill="#fff" stroke="#0F172A" stroke-width="2.4"/>
    <circle cx="356.0" cy="186.8" r="4.8" fill="#fff" stroke="#0F172A" stroke-width="2.4"/>
    <!-- 标注 -->
    <text x="58" y="208" font-size="11.5" font-weight="700" fill="#0F172A">A</text>
    <text x="90" y="152" font-size="11.5" font-weight="700" fill="#0F172A">B</text>
    <text x="236" y="74" font-size="11.5" font-weight="700" fill="#DC2626">C (3杆复合铰链)</text>
    <text x="268" y="208" font-size="11.5" font-weight="700" fill="#0F172A">D</text>
    <text x="376" y="190" font-size="11" font-weight="700" fill="#0F172A">F</text>
    <!-- 学生草稿角标 -->
    <rect x="12" y="12" width="182" height="44" rx="6" fill="#FEF2F2" stroke="#FECACA"/>
    <text x="20" y="29" font-size="11" fill="#991B1B" font-family="monospace">草稿: n=6(拆焊缝), PL=8</text>
    <text x="20" y="47" font-size="11" fill="#991B1B" font-family="monospace" font-weight="700">F = 3(6)-2(8) = 2 (?)</text>
  </svg>`;

  // 案例 2 SVG：严格按 2.4 px/mm 真实比例（a=84, b=204, c=156, d=240）计算装配坐标
  // A=(80,212), D=(320,212)
  // 实线位置 θ=58°：B=(124.5,140.8), C=(318.2,56.0)
  // 内叠极位 θ=0°（BD=d-a=65mm=156px）：B1=(164,212), C1=(297.4,57.6) 严格满足 B1C1=204px, DC1=156px
  const SVG_CASE_FOURBAR = `
  <svg viewBox="0 0 460 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="True-scale four-bar crank-rocker diagram">
    <rect width="460" height="270" fill="#FFFFFF"/>
    <line x1="80" y1="212" x2="320" y2="212" stroke="#94A3B8" stroke-width="2" stroke-dasharray="5 4"/>
    <!-- 固定铰链 A、D -->
    <path d="M62 222 L98 222 M70 222 L64 231 M82 222 L76 231 M94 222 L88 231" stroke="#475569" stroke-width="2"/>
    <path d="M302 222 L338 222 M310 222 L304 231 M322 222 L316 231 M334 222 L328 231" stroke="#475569" stroke-width="2"/>
    <!-- 极位一虚线（内叠共线 θ=0°, BD=d-a=65 mm, γ1=49.2°） -->
    <line x1="80" y1="212" x2="164" y2="212" stroke="#DC2626" stroke-width="3" stroke-dasharray="4 3"/>
    <line x1="164" y1="212" x2="297.4" y2="57.6" stroke="#93C5FD" stroke-width="2.5" stroke-dasharray="4 3"/>
    <line x1="320" y1="212" x2="297.4" y2="57.6" stroke="#BAE6FD" stroke-width="2.5" stroke-dasharray="4 3"/>
    <circle cx="164" cy="212" r="4" fill="#FEE2E2" stroke="#DC2626" stroke-width="1.8"/>
    <circle cx="297.4" cy="57.6" r="4" fill="#EFF6FF" stroke="#3B82F6" stroke-width="1.8"/>
    <!-- 当前一般位置（实线 θ=58°, 等比例 a=35, b=85, c=65, d=100） -->
    <line x1="80" y1="212" x2="124.5" y2="140.8" stroke="#1D4ED8" stroke-width="5" stroke-linecap="round"/>
    <line x1="124.5" y1="140.8" x2="318.2" y2="56.0" stroke="#0F172A" stroke-width="5" stroke-linecap="round"/>
    <line x1="320" y1="212" x2="318.2" y2="56.0" stroke="#0284C7" stroke-width="5" stroke-linecap="round"/>
    <!-- 传动角 γ 真实扇形（CB 与 CD 夹角） -->
    <path d="M291.6 67.6 A 29 29 0 0 0 318.5 85.0" fill="none" stroke="#D97706" stroke-width="2.6"/>
    <text x="278" y="96" fill="#B45309" font-size="13" font-weight="700">γ</text>
    <!-- 铰链 -->
    <circle cx="80" cy="212" r="5" fill="#fff" stroke="#0F172A" stroke-width="2.4"/>
    <circle cx="124.5" cy="140.8" r="5" fill="#fff" stroke="#0F172A" stroke-width="2.4"/>
    <circle cx="318.2" cy="56.0" r="5" fill="#fff" stroke="#0F172A" stroke-width="2.4"/>
    <circle cx="320" cy="212" r="5" fill="#fff" stroke="#0F172A" stroke-width="2.4"/>
    <!-- 真实比例标注 -->
    <text x="72" y="170" font-size="11" fill="#1D4ED8" font-weight="700">a=35</text>
    <text x="195" y="88" font-size="11" fill="#0F172A" font-weight="700">b=85</text>
    <text x="328" y="142" font-size="11" fill="#0284C7" font-weight="700">c=65</text>
    <text x="175" y="232" font-size="11" fill="#475569" font-weight="700">机架 d = 100 mm (比例1:1)</text>
    <!-- 学生错解角标 -->
    <rect x="12" y="12" width="222" height="44" rx="6" fill="#FEF2F2" stroke="#FECACA"/>
    <text x="20" y="29" font-size="11" fill="#991B1B" font-family="monospace">错解: 曲柄主动有2个死点</text>
    <text x="20" y="46" font-size="11" fill="#991B1B" font-family="monospace" font-weight="700">漏算内叠共线 BD = d - a</text>
  </svg>`;

  // 案例 3 SVG：严格按 1.25 px/齿绘制：r1=25, r2=50, r2'=31.25, r3=93.75
  // O1=(95,145), O2=(170,145) [外切点=(120,145)], O3=(232.5,145) [中心距62.5=r3-r2', 内切点=(138.75,145)]
  const SVG_CASE_GEAR = `
  <svg viewBox="0 0 460 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="True-pitch compound internal gear train">
    <rect width="460" height="270" fill="#FFFFFF"/>
    <!-- 齿轮3：内齿圈 (O3=232.5, r3=93.75) -->
    <circle cx="232.5" cy="145" r="103" fill="#F8FAFC" stroke="#0F172A" stroke-width="4"/>
    <circle cx="232.5" cy="145" r="93.75" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.2" stroke-dasharray="5 4"/>
    <!-- 齿轮2：外齿轮 (O2=170, r2=50)（与2'轴向错开） -->
    <circle cx="170" cy="145" r="50" fill="#E0F2FE" fill-opacity="0.72" stroke="#0284C7" stroke-width="2.5" stroke-dasharray="4 3"/>
    <!-- 齿轮2'：同轴小齿轮 (O2=170, r2'=31.25) 与 z3 在最左点 (138.75,145) 严格内切 -->
    <circle cx="170" cy="145" r="31.25" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.8"/>
    <!-- 齿轮1：主动外齿轮 (O1=95, r1=25) 与 z2 在 (120,145) 严格外切 -->
    <circle cx="95" cy="145" r="25" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2.8"/>
    <!-- 中心轴 -->
    <circle cx="95" cy="145" r="3.5" fill="#0F172A"/>
    <circle cx="170" cy="145" r="3.5" fill="#0F172A"/>
    <circle cx="232.5" cy="145" r="3.5" fill="#0F172A"/>
    <!-- 严格几何切点标注 -->
    <circle cx="120" cy="145" r="4.8" fill="#059669"/>
    <text x="66" y="212" font-size="10.5" fill="#059669" font-weight="700">外啮合切点 (-1)</text>
    <circle cx="138.75" cy="145" r="5.2" fill="#DC2626"/>
    <text x="106" y="88" font-size="10.5" fill="#DC2626" font-weight="700">内切接触点 (+1 不换向)</text>
    <!-- 齿数标注 -->
    <text x="80" y="149" font-size="10.5" font-weight="700" fill="#1E40AF">z₁=20</text>
    <text x="172" y="110" font-size="10.5" font-weight="700" fill="#0369A1">z₂=40</text>
    <text x="158" y="162" font-size="10.5" font-weight="700" fill="#1D4ED8">z₂'=25</text>
    <text x="275" y="149" font-size="11" font-weight="700" fill="#0F172A">z₃=75</text>
    <text x="220" y="260" font-size="10" fill="#64748B">注：z₂与z₂'同轴且轴向错开平面，节圆严格相切</text>
    <!-- 转向箭头 -->
    <path d="M82 114 A 22 22 0 0 1 110 114" fill="none" stroke="#1D4ED8" stroke-width="2.2"/>
    <polygon points="110,114 103,110 106,118" fill="#1D4ED8"/>
    <text x="72" y="102" font-size="10.5" fill="#1D4ED8" font-weight="700">ω₁ CW</text>
    <!-- 学生错解角标 -->
    <rect x="12" y="12" width="188" height="42" rx="6" fill="#FEF2F2" stroke="#FECACA"/>
    <text x="20" y="29" font-size="11" fill="#991B1B" font-family="monospace">错解: (-1)² × 6 = +6</text>
    <text x="20" y="45" font-size="11" fill="#991B1B" font-family="monospace" font-weight="700">误把内啮合计入换向</text>
  </svg>`;

  EngClinic.CASES = [
    // =====================================================
    // 案例 1：平面机构自由度计算（严格 5 构件 7 低副）
    // =====================================================
    {
      id: 'dof-welded-hinge',
      simMode: 'dof',
      svgDiagram: SVG_CASE_DOF,
      hotspot: { x: 32, y: 26, w: 28, h: 32 },
      confidence: 0.96,
      selfCheckAnswer: '5',
      selfCheckAccept: ['5', 'n=5'],
      zh: {
        shortTitle: '平面机构自由度计算',
        shortDesc: '把焊接固连构件分开数导致 n 多算 1，同时复合铰链处 P_L 多算 1',
        title: '案例 1：平面连杆机构自由度计算（Grübler–Kutzbach 公式）',
        topic: '平面机构自由度 · 固连构件与复合铰链',
        hotspotLabel: '首错区：焊缝 M 与复合铰链 C',
        problemStatement: '图示平面机构中，杆 BC 与支臂 ME 在焊缝 M 处刚性焊接固连；节点 C 处有 3 个活动构件共轴形成复合铰链；构件 5 为沿固定水平导路 G 滑动的滑块。逐副核查该机构的自由度 F。',
        errorTags: ['固连构件识别', '复合铰链计数', '隐蔽双错叠加'],
        steps: [
          {
            idx: 1,
            status: 'ok',
            expr: '高副数 P_H = 0（全为转动副与移动副，无点/线接触高副）',
            note: '高副数量识别准确。'
          },
          {
            idx: 2,
            status: 'first_error',
            expr: '活动构件数：学生在焊缝 M 处拆开计数，得到 n = 6（错误）',
            hintNote: '【首错步定位】请注意焊缝 M 的连接性质：刚性焊接后的多段杆件无相对运动，计数 n 时应如何处理？请先通过下方苏格拉底引导自行修正。',
            note: '【首错步定位】杆 BC 与支臂 ME 焊接固连无相对运动，必须整体合并计为 1 个刚体构件（构件 2）。正确活动构件共 5 个：1(曲柄AB)、2(焊接体BC+ME)、3(摇杆CD)、4(连杆CF)、5(滑块)。'
          },
          {
            idx: 3,
            status: 'cascading',
            expr: '低副数：学生在复合铰链 C 处误数 3 个副，得 P_L = 8；代入 F = 3(6) - 2(8) = 2',
            hintNote: '【连带受影响】复合铰链 C 处的多杆汇交计数及前一步建模均存在偏差，请完成下方三阶自测后查看详细逐副清单。',
            note: '【双错叠加】低副逐副清单应为：A(1)、B(1)、C 处 3 杆汇交复合铰链(3−1=2)、D(1)、F(1)、导路 G 移动副(1)，总计 P_L = 7。由于 n 多算 1(+3) 且 P_L 多算 1(−2)，错算出了 F = 2，掩盖了前两步建模错误。'
          }
        ],
        verifyRows: [
          { item: '活动构件数 n', student: '6（拆开焊接体）', engine: '5（1~5 合并计）', delta: '+1（首错根因）' },
          { item: '低副数 P_L', student: '8（C点多计1副）', engine: '7（A,B,2×C,D,F,G）', delta: '+1（复合铰链误数）' },
          { item: '高副数 P_H', student: '0', engine: '0', delta: '0（一致）' },
          { item: '自由度 F', student: 'F = 3×6 − 2×8 = 2', engine: 'F = 3×5 − 2×7 = 1', delta: 'ΔF = +1（错误）' }
        ],
        socratic: {
          tier1: '先看焊缝 M：BC 与支臂 ME 刚性焊接在一起后，它们之间还有相对转动或移动吗？在统计活动构件数 n 时应合并为几个构件？',
          tier2: '再看节点 C：共有 k = 3 个活动构件（构件 2、3、4）同轴铰接。按复合铰链规则，k 个构件汇交提供的转动副数是 k 还是 (k − 1)？',
          tier3Prompt: '将焊缝 M 两侧合并为 1 个刚体构件后，图中正确的活动构件总数 n 是多少？',
          selfCheckPlaceholder: '输入 n 的整数值'
        },
        fullSolution: [
          '1. 统计活动构件（n = 5）：曲柄 1(AB)、焊接刚体 2(BC+ME)、摇杆 3(CD)、连杆 4(CF)、滑块 5(F)，不含机架，共 5 个。',
          '2. 逐副统计低副（P_L = 7）：单转动副 A(1)、B(1)、D(1)、F(1) 共 4 个；复合铰链 C 汇交 3 个构件提供 3 − 1 = 2 个转动副；滑块与导路 G 构成 1 个移动副，总计 P_L = 4 + 2 + 1 = 7。',
          '3. 代入公式（P_H = 0）：F = 3n − 2P_L − P_H = 3×5 − 2×7 − 0 = 1（机构具有确定运动）。'
        ],
        variants: [
          {
            id: 'dof-v1',
            question: '【变式题 1】某平面机构共有 5 个活动构件，其中节点 M 处有 4 个活动构件共轴形成复合铰链，其余各处共有 4 个单低副（含转动副与移动副），且无高副。该机构的自由度 F 为多少？',
            options: ['F = 1', 'F = 2', 'F = 3', 'F = 0'],
            correctIndex: 0,
            explanation: '节点 M 有 4 个构件汇交，复合铰链提供 4 − 1 = 3 个转动副；加上其余 4 个单低副，低副总数为 P_L = 3 + 4 = 7，高副 P_H = 0。因此 F = 3×5 − 2×7 − 0 = 1。'
          },
          {
            id: 'dof-v2',
            question: '【变式题 2】两根平行杆通过焊缝与横梁刚性固连成门形刚架（无内部铰接），并与机架连接。在计算自由度统计 n 时，该门形焊接体应计为几个活动构件？',
            options: ['3 个构件', '2 个构件', '1 个构件', '取决于焊缝长度'],
            correctIndex: 2,
            explanation: '刚性焊接消除了各杆件之间的全部相对自由度，使其作为同一刚体整体运动，因此无论由几段焊成，均只计为 1 个活动构件。'
          }
        ],
        reviewCheck: {
          question: '快速复盘检验：若节点 C 有 4 个活动构件同轴铰接，在计算低副总数 P_L 时该处应计入几个转动副？',
          options: ['4 个', '3 个', '2 个', '5 个'],
          correctIndex: 1
        },
        formulaCard: {
          title: '平面机构自由度公式（Grübler–Kutzbach）',
          equation: 'F = 3n − 2P_L − P_H',
          vars: [
            'F：机构自由度（确定运动需等于原动件数）',
            'n：活动构件总数（不含机架，焊接固连体合并计 1）',
            'P_L：低副总数（转动副 + 移动副，含复合铰链）',
            'P_H：高副总数（点、线接触副，如凸轮/齿轮）'
          ],
          conditions: [
            '仅适用于平面运动机构（每个自由构件有 3 个平面自由度）',
            '有局部自由度时在计算结果中扣除；有虚约束时应识别并避免重复计入约束'
          ],
          traps: [
            '焊接 / 铆接固连的多段杆件只能算 n = 1，切勿拆分数！',
            'k 个构件同轴形成复合铰链时，转动副数为 (k − 1)'
          ]
        }
      },
      'zh-HK': {
        shortTitle: '平面機構自由度計算',
        shortDesc: '將焊接固連構件分開數導致 n 多算 1，同時複合鉸鏈處 P_L 多算 1',
        title: '案例 1：平面連桿機構自由度計算（Grübler–Kutzbach 公式）',
        topic: '平面機構自由度 · 固連構件與複合鉸鏈',
        hotspotLabel: '首錯區：焊縫 M 與複合鉸鏈 C',
        problemStatement: '圖示平面機構中，桿 BC 與支臂 ME 在焊縫 M 處剛性焊接固連；節點 C 處有 3 個活動構件共軸形成複合鉸鏈；構件 5 為沿固定水平導路 G 滑動的滑塊。逐副核查該機構的自由度 F。',
        errorTags: ['固連構件識別', '複合鉸鏈計數', '隱蔽雙錯疊加'],
        steps: [
          {
            idx: 1,
            status: 'ok',
            expr: '高副數 P_H = 0（全為轉動副與移動副，無點/線接觸高副）',
            note: '高副數量識別準確。'
          },
          {
            idx: 2,
            status: 'first_error',
            expr: '活動構件數：學生在焊縫 M 處拆開計數，得到 n = 6（錯誤）',
            hintNote: '【首錯步定位】請注意焊縫 M 的連接性質：剛性焊接後的兩段桿件無相對運動，計數 n 時應如何合併？請先透過下方引導自行修正。',
            note: '【首錯步定位】桿 BC 與支臂 ME 焊接固連無相對運動，必須整體合併計為 1 個剛體構件（構件 2）。正確活動構件共 5 個：1(曲柄AB)、2(焊接體BC+ME)、3(搖桿CD)、4(連桿CF)、5(滑塊)。'
          },
          {
            idx: 3,
            status: 'cascading',
            expr: '低副數：學生在複合鉸鏈 C 處誤數 3 個副，得 P_L = 8；代入 F = 3(6) − 2(8) = 2',
            hintNote: '【連帶受影響】複合鉸鏈 C 處的多桿匯交計數與前一步存在疊加偏差，完成下方三階自測後將解鎖詳細逐副清單。',
            note: '【雙錯疊加】低副逐副清單應為：A(1)、B(1)、C 處 3 桿匯交複合鉸鏈(3−1=2)、D(1)、F(1)、導路 G 移動副(1)，總計 P_L = 7。由於 n 多算 1(+3) 且 P_L 多算 1(−2)，錯算出 F = 2，掩蓋了前兩步建模錯誤。'
          }
        ],
        verifyRows: [
          { item: '活動構件數 n', student: '6（拆開焊接體）', engine: '5（1~5 合併計）', delta: '+1（首錯根因）' },
          { item: '低副數 P_L', student: '8（C點多計1副）', engine: '7（A,B,2×C,D,F,G）', delta: '+1（複合鉸鏈誤數）' },
          { item: '高副數 P_H', student: '0', engine: '0', delta: '0（一致）' },
          { item: '自由度 F', student: 'F = 3×6 − 2×8 = 2', engine: 'F = 3×5 − 2×7 = 1', delta: 'ΔF = +1（錯誤）' }
        ],
        socratic: {
          tier1: '先看焊縫 M：BC 與支臂 ME 剛性焊接在一起後，它們之間還有相對轉動或移動嗎？統計活動構件數 n 時應合併為幾個構件？',
          tier2: '再看節點 C：共有 k = 3 個活動構件（構件 2、3、4）同軸鉸接。按複合鉸鏈規則，k 個構件匯交提供的轉動副數是 k 還是 (k − 1)？',
          tier3Prompt: '將焊縫 M 兩側合併為 1 個剛體構件後，圖中正確的活動構件總數 n 是多少？',
          selfCheckPlaceholder: '輸入 n 的整數值'
        },
        fullSolution: [
          '1. 統計活動構件（n = 5）：曲柄 1(AB)、焊接剛體 2(BC+ME)、搖桿 3(CD)、連桿 4(CF)、滑塊 5(F)，不含機架，共 5 個。',
          '2. 逐副統計低副（P_L = 7）：單轉動副 A(1)、B(1)、D(1)、F(1) 共 4 個；複合鉸鏈 C 匯交 3 個構件提供 3 − 1 = 2 個轉動副；滑塊與導路 G 構成 1 個移動副，總計 P_L = 4 + 2 + 1 = 7。',
          '3. 代入公式（P_H = 0）：F = 3n − 2P_L − P_H = 3×5 − 2×7 − 0 = 1（機構具有確定運動）。'
        ],
        variants: [
          {
            id: 'dof-v1',
            question: '【變式題 1】某平面機構共有 5 個活動構件，其中節點 M 處有 4 個活動構件共軸形成複合鉸鏈，其餘各處共有 4 個單低副（含轉動副與移動副），且無高副。該機構的自由度 F 為多少？',
            options: ['F = 1', 'F = 2', 'F = 3', 'F = 0'],
            correctIndex: 0,
            explanation: '節點 M 有 4 個構件匯交，複合鉸鏈提供 4 − 1 = 3 個轉動副；加上其餘 4 個單低副，低副總數為 P_L = 3 + 4 = 7，高副 P_H = 0。因此 F = 3×5 − 2×7 − 0 = 1。'
          },
          {
            id: 'dof-v2',
            question: '【變式題 2】兩根平行桿透過焊縫與橫樑剛性固連成門形剛架（無內部鉸接），並與機架連接。計算自由度統計 n 時，該門形焊接體應計為幾個活動構件？',
            options: ['3 個構件', '2 個構件', '1 個構件', '取決於焊縫長度'],
            correctIndex: 2,
            explanation: '剛性焊接消除了各桿件之間的全部相對自由度，使其作為同一剛體整體運動，因此無論由幾段焊成，均只計為 1 個活動構件。'
          }
        ],
        reviewCheck: {
          question: '快速複盤檢驗：若節點 C 有 4 個活動構件同軸鉸接，計算低副總數 P_L 時該處應計入幾個轉動副？',
          options: ['4 個', '3 個', '2 個', '5 個'],
          correctIndex: 1
        },
        formulaCard: {
          title: '平面機構自由度公式（Grübler–Kutzbach）',
          equation: 'F = 3n − 2P_L − P_H',
          vars: [
            'F：機構自由度（確定運動需等於原動件數）',
            'n：活動構件總數（不含機架，焊接固連體合併計 1）',
            'P_L：低副總數（轉動副 + 移動副，含複合鉸鏈）',
            'P_H：高副總數（點、線接觸副，如凸輪/齒輪）'
          ],
          conditions: [
            '僅適用於平面運動機構（每個自由構件有 3 個平面自由度）',
            '有局部自由度時在計算結果中扣除；有虛約束時應識別並避免重複計入約束'
          ],
          traps: [
            '焊接 / 鉚接固連的多段桿件只能算 n = 1，切勿拆分數！',
            'k 個構件同軸形成複合鉸鏈時，轉動副數為 (k − 1)'
          ]
        }
      },
      en: {
        shortTitle: 'Planar Mechanism DOF',
        shortDesc: 'Split a welded rigid member (+1 n) and overcounted compound hinge (+1 P_L)',
        title: 'Case 1: Planar Mechanism DOF (Grübler–Kutzbach Criterion)',
        topic: 'Degrees of Freedom · Welded Body & Compound Hinge',
        hotspotLabel: 'First Error: Weld M & Joint C',
        problemStatement: 'In the planar 5-link mechanism shown, bar BC and arm ME are rigidly welded at M; joint C connects 3 moving links (2, 3, 4) as a compound hinge; slider 5 translates along fixed guide G. Find the degree of freedom F.',
        errorTags: ['Welded Link Grouping', 'Compound Hinge', 'Offsetting Double Error'],
        steps: [
          {
            idx: 1,
            status: 'ok',
            expr: 'Higher pairs P_H = 0 (all joints are revolute or prismatic lower pairs)',
            note: 'Correct identification of joint types.'
          },
          {
            idx: 2,
            status: 'first_error',
            expr: 'Moving links: Student counted welded branches separately, getting n = 6 (Wrong)',
            hintNote: '[First Error] Check weld M: welded segments have zero relative motion—should they be merged? Verify your fix below first.',
            note: '[First Error] Bar BC and arm ME are welded at M with zero relative motion and MUST be counted as 1 rigid body (Link 2). Correct moving links n = 5 (Crank 1, Welded Link 2, Rocker 3, Link 4, Slider 5).'
          },
          {
            idx: 3,
            status: 'cascading',
            expr: 'Lower pairs: Student counted 3 pairs at C (P_L = 8) → F = 3(6) − 2(8) = 2',
            hintNote: '[Cascading Impact] Compound hinge C count and the previous modeling step are both off. Unlock full inventory after Tier-3 check.',
            note: '[Dual Error Masking] Exact lower-pair inventory: A(1), B(1), 3-link compound hinge C (3−1=2), D(1), F(1), prismatic guide G(1) → P_L = 7. Overcounting both n(+3) and P_L(−2) masked both errors behind F = 2.'
          }
        ],
        verifyRows: [
          { item: 'Moving links n', student: '6 (split weld)', engine: '5 (Links 1–5)', delta: '+1 (Root Error)' },
          { item: 'Lower pairs P_L', student: '8 (3 at C)', engine: '7 (A,B,2×C,D,F,G)', delta: '+1 (Compound Hinge)' },
          { item: 'Higher pairs P_H', student: '0', engine: '0', delta: '0 (Match)' },
          { item: 'DOF F', student: 'F = 3(6)−2(8) = 2', engine: 'F = 3(5)−2(7) = 1', delta: 'ΔF = +1 (Wrong)' }
        ],
        socratic: {
          tier1: 'Inspect weld M: once BC and ME are rigidly welded, can they move relative to each other? How many rigid links do they form?',
          tier2: 'Inspect joint C where k = 3 moving links (2, 3, 4) share one pin axis. Does a k-link compound hinge provide k pairs or (k − 1) pairs?',
          tier3Prompt: 'After merging the welded branches at M, what is the true number of moving links n?',
          selfCheckPlaceholder: 'Enter integer n'
        },
        fullSolution: [
          '1. Moving links (n = 5): Crank 1(AB), Welded T-link 2(BC+ME), Rocker 3(CD), Link 4(CF), Slider 5(F).',
          '2. Lower pairs (P_L = 7): 4 single revolutes (A, B, D, F) + (3 − 1) = 2 pairs at compound hinge C + 1 prismatic pair at guide G = 7.',
          '3. Compute DOF (P_H = 0): F = 3(5) − 2(7) − 0 = 1 (constrained motion with 1 driver).'
        ],
        variants: [
          {
            id: 'dof-v1',
            question: '[Variant 1] A planar mechanism has n = 5 moving links, 1 compound hinge connecting 4 moving links at M, 4 single lower pairs (revolute/prismatic), and 0 higher pairs. What is F?',
            options: ['F = 1', 'F = 2', 'F = 3', 'F = 0'],
            correctIndex: 0,
            explanation: 'Compound hinge of 4 links contributes 4 − 1 = 3 pairs. Total P_L = 3 + 4 = 7, P_H = 0. Thus F = 3(5) − 2(7) − 0 = 1.'
          },
          {
            id: 'dof-v2',
            question: '[Variant 2] Two parallel bars are welded to a crossbeam to form a rigid U-frame attached to the ground. How many moving links does the welded U-frame count as?',
            options: ['3 links', '2 links', '1 link', 'Depends on weld length'],
            correctIndex: 2,
            explanation: 'Rigid welding eliminates internal relative DOF, so the entire welded structure counts as 1 rigid moving link.'
          }
        ],
        reviewCheck: {
          question: 'Quick Check: If 4 moving links share one pin axis at joint C, how many revolute pairs does this compound hinge contribute to P_L?',
          options: ['4 pairs', '3 pairs', '2 pairs', '5 pairs'],
          correctIndex: 1
        },
        formulaCard: {
          title: 'Planar DOF (Grübler–Kutzbach Criterion)',
          equation: 'F = 3n − 2P_L − P_H',
          vars: [
            'F: Degree of Freedom (must equal number of drivers)',
            'n: Total moving rigid links (exclude ground; welded parts = 1)',
            'P_L: Total lower pairs (revolute + prismatic)',
            'P_H: Total higher pairs (cam / gear contact)'
          ],
          conditions: [
            'Valid for planar mechanisms only (3 DOF per free link)',
            'Subtract idle DOF from F after counting; identify redundant constraints to avoid over-constraining counts'
          ],
          traps: [
            'Welded/riveted assemblies count as n = 1, never split them',
            'A k-link compound hinge provides (k − 1) revolute pairs'
          ]
        }
      }
    },

    // =====================================================
    // 案例 2：曲柄摇杆机构死点与最小传动角判断
    // =====================================================
    {
      id: 'fourbar-deadcenter',
      simMode: 'fourbar',
      svgDiagram: SVG_CASE_FOURBAR,
      hotspot: { x: 16, y: 58, w: 30, h: 25 },
      confidence: 0.94,
      selfCheckAnswer: '0',
      selfCheckAccept: ['0', '无', '無', 'none', 'no'],
      zh: {
        shortTitle: '曲柄摇杆死点与传动角',
        shortDesc: '混淆主动件误判有死点，且漏算 BD = d−a 内叠共线极值导致最小传动角算错',
        title: '案例 2：曲柄摇杆机构死点与最小传动角 γ_min 判断',
        topic: '四杆机构急回特性 · 死点位置与传动角',
        hotspotLabel: '首错区：混淆主动件且漏算 BD = d−a',
        problemStatement: '已知曲柄摇杆机构各杆长：曲柄 a = 35 mm，连杆 b = 85 mm，摇杆 c = 65 mm，固定机架 AD 长度 d = 100 mm。当曲柄 AB 为主动件时，判断是否存在死点位置，并求机构运动中的最小传动角 γ_min。',
        errorTags: ['主动件与死点混淆', '漏算 BD=d−a 极值', '传动角补角转换'],
        steps: [
          {
            idx: 1,
            status: 'ok',
            expr: 'Grashof 判据：a + d = 135 mm < b + c = 150 mm，且最短杆 a 为连架杆 → 确为曲柄摇杆机构',
            note: '机构类型判断正确。'
          },
          {
            idx: 2,
            status: 'first_error',
            expr: '学生结论：因为连杆与摇杆有两次共线，所以曲柄主动时存在 2 个死点（错误）',
            hintNote: '【首错步定位】此处混淆了主动件与从动件的死点判定条件：请判断曲柄为主动件时，连杆与从动摇杆能否共线？',
            note: '【首错步定位】死点（γ = 0°）仅发生在「从动件」与连杆共线时。本题曲柄为主动件、摇杆为从动件，曲柄整周回转期间连杆与摇杆永不共线（γ > 0），故死点数 = 0！只有摇杆主动时，连杆 BC 与曲柄 AB 共线才出现 2 个死点。'
          },
          {
            idx: 3,
            status: 'cascading',
            expr: '最小传动角：学生仅计算曲柄与机架外伸共线 BD = d+a = 135 mm，算得 γ_min = 52.2°',
            hintNote: '【关键位置漏算】极小传动角需要在曲柄与机架「两次共线」位置同时比较，当前漏算了另一侧共线位置，自测解锁后可查看完整余弦推导。',
            note: '【关键位置漏算】最小传动角出现在曲柄与机架「两次共线」时，变化的是 B、D 两铰链距离 BD（机架 AD 恒为 100 mm）。内叠共线 BD = d − a = 65 mm 时 γ₁ = arccos((85²+65²−65²)/(2×85×65)) ≈ 49.2°；外伸共线 BD = d + a = 135 mm 时 γ₂ ≈ 52.2°。故 γ_min = 49.2°（满足工程经验许用值 ≥ 40°）。'
          }
        ],
        verifyRows: [
          { item: '曲柄主动死点数', student: '2 个（混淆主动件）', engine: '0 个（无死点）', delta: '概念相反（首错）' },
          { item: '内叠共线 γ₁ (BD=d−a=65)', student: '未计算（漏项）', engine: '49.2°', delta: '漏掉更小极值' },
          { item: '外伸共线 γ₂ (BD=d+a=135)', student: '52.2°', engine: '52.2°', delta: '0（一致）' },
          { item: '最小传动角 γ_min', student: '52.2°', engine: '49.2°', delta: '−3.0° 误差' }
        ],
        socratic: {
          tier1: '死点发生在从动件传动角 γ = 0°（连杆与从动件共线）的瞬间。当「曲柄」为主动件、「摇杆」为从动件时，连杆 BC 与摇杆 CD 可能共线成 0° 或 180° 吗？',
          tier2: '曲柄 AB 整周回转时，最小传动角出现在曲柄与机架共线的哪两个位置？把 BD = d − a 与 BD = d + a 分别代入余弦定理求锐角比大小！',
          tier3Prompt: '请确认：当曲柄 AB 为主动件时，该机构共有几个死点位置？（填数字）',
          selfCheckPlaceholder: '输入死点个数'
        },
        fullSolution: [
          '1. 死点判定：曲柄主动、摇杆从动时，由于 b + c > a + d，连杆 BC 与摇杆 CD 永不共线，不存在死点（死点数 = 0）。',
          '2. 曲柄与机架内叠共线（BD = d − a = 65 mm，θ = 0°）：cos∠BCD₁ = (85² + 65² − 65²) / (2×85×65) = 85/130 ≈ 0.6538 → γ₁ = 49.17° ≈ 49.2°。',
          '3. 曲柄与机架外伸共线（BD = d + a = 135 mm，θ = 180°）：cos∠BCD₂ = (85² + 65² − 135²) / (2×85×65) = −6775/11050 ≈ −0.6131 → ∠BCD₂ ≈ 127.81°（钝角），取锐角补角 γ₂ = 180° − 127.81° = 52.19° ≈ 52.2°。',
          '4. 结论：γ_min = min(49.2°, 52.2°) = 49.2°（满足一般工程经验许用值 γ_min ≥ 40°）。'
        ],
        variants: [
          {
            id: 'fb-v1',
            question: '【变式题 1】若将本题改为「摇杆 CD 为主动件，曲柄 AB 为从动件」，在哪些瞬时会出现死点位置？',
            options: [
              '连杆 BC 与曲柄 AB 共线（共 2 处）',
              '连杆 BC 与摇杆 CD 共线（共 2 处）',
              '曲柄 AB 与机架 AD 共线（共 2 处）',
              '依然没有死点'
            ],
            correctIndex: 0,
            explanation: '死点总发生在「连杆与从动件共线」之时。摇杆主动时，从动件为曲柄 AB，故连杆 BC 与曲柄 AB 共线（A、B、C 三点共线）的 2 个摇杆极限位置即为死点。'
          },
          {
            id: 'fb-v2',
            question: '【变式题 2】当曲柄摇杆机构在曲柄与机架共线位置算出连杆与摇杆内角 ∠BCD = 132° 时，此时的传动角 γ 应记为多少度？',
            options: ['132°', '48°', '42°', '90°'],
            correctIndex: 1,
            explanation: '传动角 γ 定义为连杆传力方向与从动件速度方向所夹的锐角（0° ≤ γ ≤ 90°）。当 ∠BCD 为钝角 132° 时，取其补角 γ = 180° − 132° = 48°。'
          }
        ],
        reviewCheck: {
          question: '快速复盘检验：曲柄主动的曲柄摇杆机构求 γ_min 时，曲柄与机架两次共线对应的 BD 距离分别是多少？',
          options: ['仅 d + a', '仅 d − a', 'd − a 与 d + a 两者皆需比较', '恒等于机架 d'],
          correctIndex: 2
        },
        formulaCard: {
          title: '曲柄摇杆共线位置与最小传动角',
          equation: 'γ_min = min(γ₁, γ₂) ，其中 cos∠BCD = (b² + c² − BD²) / (2bc), BD = d ∓ a',
          vars: [
            'a, b, c, d：曲柄、连杆、摇杆、机架长度（AD = d 恒定）',
            'BD：曲柄与机架共线时两铰链 B、D 间距离（d−a 与 d+a）',
            'γ：传动角（压力角 α 余角，恒取锐角 0° ≤ γ ≤ 90°）'
          ],
          conditions: [
            '先校验 Grashof 条件：最短杆 + 最长杆 ≤ 其余两杆之和',
            '若求得 ∠BCD > 90°，则传动角取补角 γ = 180° − ∠BCD'
          ],
          traps: [
            '曲柄主动无死点；摇杆主动（连杆 BC 与曲柄 AB 共线）才有 2 个死点！',
            '必须同时对比 BD = d − a 与 BD = d + a 两个位置，取较小锐角为 γ_min'
          ]
        }
      },
      'zh-HK': {
        shortTitle: '曲柄搖桿死點與傳動角',
        shortDesc: '混淆主動件誤判有死點，且漏算 BD = d−a 內疊共線極值導致最小傳動角算錯',
        title: '案例 2：曲柄搖桿機構死點與最小傳動角 γ_min 判斷',
        topic: '四桿機構急回特性 · 死點位置與傳動角',
        hotspotLabel: '首錯區：混淆主動件且漏算 BD = d−a',
        problemStatement: '已知曲柄搖桿機構各桿長：曲柄 a = 35 mm，連桿 b = 85 mm，搖桿 c = 65 mm，固定機架 AD 長度 d = 100 mm。當曲柄 AB 為主動件時，判斷是否存在死點位置，並求機構運動中的最小傳動角 γ_min。',
        errorTags: ['主動件與死點混淆', '漏算 BD=d−a 極值', '傳動角補角轉換'],
        steps: [
          {
            idx: 1,
            status: 'ok',
            expr: 'Grashof 判據：a + d = 135 mm < b + c = 150 mm，且最短桿 a 為連架桿 → 確為曲柄搖桿機構',
            note: '機構類型判斷正確。'
          },
          {
            idx: 2,
            status: 'first_error',
            expr: '學生結論：因為連桿與搖桿有兩次共線，所以曲柄主動時存在 2 個死點（錯誤）',
            hintNote: '【首錯步定位】此處混淆了主動件與從動件的死點判定條件：請判斷曲柄為主動件時，連桿與從動搖桿能否共線？',
            note: '【首錯步定位】死點（γ = 0°）僅發生在「從動件」與連桿共線時。本題曲柄為主動件、搖桿為從動件，曲柄整週迴轉期間連桿與搖桿永不共線（γ > 0），故死點數 = 0！只有搖桿主動時，連桿 BC 與曲柄 AB 共線才出現 2 個死點。'
          },
          {
            idx: 3,
            status: 'cascading',
            expr: '最小傳動角：學生僅計算曲柄與機架外伸共線 BD = d+a = 135 mm，算得 γ_min = 52.2°',
            hintNote: '【關鍵位置漏算】極小傳動角需在曲柄與機架「兩次共線」位置同時比較，目前漏算了另一側共線位置，自測解鎖後可查看完整推導。',
            note: '【關鍵位置漏算】最小傳動角出現在曲柄與機架「兩次共線」時，變化的是 B、D 兩鉸鏈距離 BD（機架 AD 恆為 100 mm）。內疊共線 BD = d − a = 65 mm 時 γ₁ ≈ 49.2°；外伸共線 BD = d + a = 135 mm 時 γ₂ ≈ 52.2°。故 γ_min = 49.2°（滿足工程經驗許用值 ≥ 40°）。'
          }
        ],
        verifyRows: [
          { item: '曲柄主動死點數', student: '2 個（混淆主動件）', engine: '0 個（無死點）', delta: '概念相反（首錯）' },
          { item: '內疊共線 γ₁ (BD=d−a=65)', student: '未計算（漏項）', engine: '49.2°', delta: '漏掉更小極值' },
          { item: '外伸共線 γ₂ (BD=d+a=135)', student: '52.2°', engine: '52.2°', delta: '0（一致）' },
          { item: '最小傳動角 γ_min', student: '52.2°', engine: '49.2°', delta: '−3.0° 誤差' }
        ],
        socratic: {
          tier1: '死點發生在從動件傳動角 γ = 0°（連桿與從動件共線）的瞬間。當「曲柄」為主動件、「搖桿」為從動件時，連桿 BC 與搖桿 CD 可能共線成 0° 或 180° 嗎？',
          tier2: '曲柄 AB 整週迴轉時，最小傳動角出現在曲柄與機架共線的哪兩個位置？把 BD = d − a 與 BD = d + a 分別代入餘弦定理求銳角比較大小！',
          tier3Prompt: '請確認：當曲柄 AB 為主動件時，該機構共有幾個死點位置？（填數字）',
          selfCheckPlaceholder: '輸入死點個數'
        },
        fullSolution: [
          '1. 死點判定：曲柄主動、搖桿從動時，由於 b + c > a + d，連桿 BC 與搖桿 CD 永不共線，不存在死點（死點數 = 0）。',
          '2. 曲柄與機架內疊共線（BD = d − a = 65 mm，θ = 0°）：cos∠BCD₁ = (85² + 65² − 65²) / (2×85×65) = 85/130 ≈ 0.6538 → γ₁ = 49.17° ≈ 49.2°。',
          '3. 曲柄與機架外伸共線（BD = d + a = 135 mm，θ = 180°）：cos∠BCD₂ = (85² + 65² − 135²) / (2×85×65) ≈ −0.6131 → ∠BCD₂ ≈ 127.81°，取銳角補角 γ₂ = 180° − 127.81° = 52.19° ≈ 52.2°。',
          '4. 結論：γ_min = min(49.2°, 52.2°) = 49.2°（滿足一般工程經驗許用值 γ_min ≥ 40°）。'
        ],
        variants: [
          {
            id: 'fb-v1',
            question: '【變式題 1】若將本題改為「搖桿 CD 為主動件，曲柄 AB 為從動件」，在哪些瞬時會出現死點位置？',
            options: [
              '連桿 BC 與曲柄 AB 共線（共 2 處）',
              '連桿 BC 與搖桿 CD 共線（共 2 處）',
              '曲柄 AB 與機架 AD 共線（共 2 處）',
              '依然沒有死點'
            ],
            correctIndex: 0,
            explanation: '死點總發生在「連桿與從動件共線」之時。搖桿主動時，從動件為曲柄 AB，故連桿 BC 與曲柄 AB 共線（A、B、C 三點共線）的 2 個搖桿極限位置即為死點。'
          },
          {
            id: 'fb-v2',
            question: '【變式題 2】當曲柄搖桿機構在曲柄與機架共線位置算出連桿與搖桿內角 ∠BCD = 132° 時，此時的傳動角 γ 應記為多少度？',
            options: ['132°', '48°', '42°', '90°'],
            correctIndex: 1,
            explanation: '傳動角 γ 定義為連桿傳力方向與從動件速度方向所夾的銳角（0° ≤ γ ≤ 90°）。當 ∠BCD 為鈍角 132° 時，取其補角 γ = 180° − 132° = 48°。'
          }
        ],
        reviewCheck: {
          question: '快速複盤檢驗：曲柄主動的曲柄搖桿機構求 γ_min 時，曲柄與機架兩次共線對應的 BD 距離分別是多少？',
          options: ['僅 d + a', '僅 d − a', 'd − a 與 d + a 兩者皆需比較', '恆等於機架 d'],
          correctIndex: 2
        },
        formulaCard: {
          title: '曲柄搖桿共線位置與最小傳動角',
          equation: 'γ_min = min(γ₁, γ₂) ，其中 cos∠BCD = (b² + c² − BD²) / (2bc), BD = d ∓ a',
          vars: [
            'a, b, c, d：曲柄、連桿、搖桿、機架長度（AD = d 恆定）',
            'BD：曲柄與機架共線時兩鉸鏈 B、D 間距離（d−a 與 d+a）',
            'γ：傳動角（壓力角 α 餘角，恆取銳角 0° ≤ γ ≤ 90°）'
          ],
          conditions: [
            '先校驗 Grashof 條件：最短桿 + 最長桿 ≤ 其餘兩桿之和',
            '若求得 ∠BCD > 90°，則傳動角取補角 γ = 180° − ∠BCD'
          ],
          traps: [
            '曲柄主動無死點；搖桿主動（連桿 BC 與曲柄 AB 共線）才有 2 個死點！',
            '必須同時對比 BD = d − a 與 BD = d + a 兩個位置，取較小銳角為 γ_min'
          ]
        }
      },
      en: {
        shortTitle: 'Four-Bar Dead-Center & γ_min',
        shortDesc: 'Confused driver link for dead-center & omitted inner collinear span BD = d−a',
        title: 'Case 2: Crank-Rocker Dead-Center & Minimum Transmission Angle γ_min',
        topic: 'Four-Bar Kinematics · Dead-Center & Transmission Angle',
        hotspotLabel: 'First Error: Wrong driver & missing BD=d−a',
        problemStatement: 'Given a crank-rocker linkage with crank a = 35 mm, coupler b = 85 mm, rocker c = 65 mm, and fixed ground frame AD = d = 100 mm. With crank AB as the driver, check for dead-center positions and find γ_min.',
        errorTags: ['Driver vs Follower Dead-Center', 'Missing BD=d−a Extremum', 'Obtuse Angle Complement'],
        steps: [
          {
            idx: 1,
            status: 'ok',
            expr: 'Grashof check: a + d = 135 mm < b + c = 150 mm (shortest link a adjacent to frame) → Crank-rocker',
            note: 'Mechanism classification is correct.'
          },
          {
            idx: 2,
            status: 'first_error',
            expr: 'Student: Coupler and rocker align twice, so crank-driven mode has 2 dead-centers (Wrong)',
            hintNote: '[First Error] Dead-center conditions depend on the FOLLOWER link. Check whether coupler and follower rocker ever align when the crank drives.',
            note: '[First Error] Dead-centers (γ = 0°) occur ONLY when the coupler aligns with the FOLLOWER. Here crank AB drives rocker CD; γ remains strictly positive all cycle (0 dead-centers). Dead-centers occur only if rocker drives crank.'
          },
          {
            idx: 3,
            status: 'cascading',
            expr: 'Min γ: Student evaluated only outer crank-frame alignment BD = d+a = 135 mm → γ_min = 52.2°',
            hintNote: '[Omitted Extremum] Both crank-frame collinear spans must be checked; the inner collinear span was missed. Unlock full derivation below.',
            note: '[Omitted Inner Position] Notice AD = 100 mm stays fixed while pin span BD varies: inner collinear (BD = d−a = 65 mm, θ=0°) gives γ₁ ≈ 49.2°, outer (BD = d+a = 135 mm, θ=180°) gives γ₂ ≈ 52.2°. Thus γ_min = 49.2° (meets empirical ≥ 40°).'
          }
        ],
        verifyRows: [
          { item: 'Dead-centers (crank input)', student: '2 (wrong link)', engine: '0 (none)', delta: 'Reversed concept' },
          { item: 'Inner collinear γ₁ (BD=d−a)', student: 'Omitted', engine: '49.2°', delta: 'Missed true min' },
          { item: 'Outer collinear γ₂ (BD=d+a)', student: '52.2°', engine: '52.2°', delta: '0° (Match)' },
          { item: 'Overall γ_min', student: '52.2°', engine: '49.2°', delta: '−3.0° error' }
        ],
        socratic: {
          tier1: 'A dead-center occurs when the coupler aligns with the follower (γ = 0°). When crank AB drives rocker CD, can coupler BC and rocker CD ever become collinear?',
          tier2: 'When the crank drives, γ_min occurs at the two crank-frame collinear positions. Plug BOTH BD = d − a and BD = d + a into the Law of Cosines.',
          tier3Prompt: 'How many dead-center positions exist when crank AB is the input driver? (Enter integer)',
          selfCheckPlaceholder: 'Enter count'
        },
        fullSolution: [
          '1. Dead-center check: Since crank AB is the driver and b+c > a+d, coupler BC and rocker CD never align → 0 dead-centers.',
          '2. Inner collinear (BD = d − a = 65 mm, θ=0°): cos∠BCD₁ = (85² + 65² − 65²)/(2·85·65) = 0.6538 → γ₁ = 49.2°.',
          '3. Outer collinear (BD = d + a = 135 mm, θ=180°): cos∠BCD₂ = (85² + 65² − 135²)/(2·85·65) = −0.6131 → ∠BCD₂ = 127.8°, acute γ₂ = 180° − 127.8° = 52.2°.',
          '4. Final result: γ_min = min(49.2°, 52.2°) = 49.2° (meets empirical engineering guideline ≥ 40°).'
        ],
        variants: [
          {
            id: 'fb-v1',
            question: '[Variant 1] If rocker CD becomes the input driver and crank AB is the follower, when do dead-centers occur?',
            options: [
              'When coupler BC aligns with crank AB (A-B-C collinear, 2 positions)',
              'When coupler BC aligns with rocker CD (2 positions)',
              'When crank AB aligns with frame AD (2 positions)',
              'Still zero dead-centers'
            ],
            correctIndex: 0,
            explanation: 'Dead-centers occur when the coupler aligns with the driven follower—now crank AB (A, B, C collinear at rocker extreme limits).'
          },
          {
            id: 'fb-v2',
            question: '[Variant 2] If the cosine rule gives interior angle ∠BCD = 132° at a crank-frame collinear position, what is the transmission angle γ?',
            options: ['132°', '48°', '42°', '90°'],
            correctIndex: 1,
            explanation: 'Transmission angle γ is always the acute angle (0° ≤ γ ≤ 90°), so γ = 180° − 132° = 48°.'
          }
        ],
        reviewCheck: {
          question: 'Quick Check: For crank-driven γ_min, which two BD pin spans must both be evaluated via Law of Cosines?',
          options: ['Only d + a', 'Only d − a', 'Both d − a and d + a', 'Constant frame d'],
          correctIndex: 2
        },
        formulaCard: {
          title: 'Crank-Rocker Collinear Extrema & γ_min',
          equation: 'γ_min = min(γ₁, γ₂),  cos∠BCD = (b² + c² − BD²) / (2bc),  BD = d ∓ a',
          vars: [
            'a, b, c, d: Crank, coupler, rocker, ground lengths (AD = d constant)',
            'BD: Pin-to-pin span when crank aligns with frame (d−a and d+a)',
            'γ: Acute transmission angle (0° ≤ γ ≤ 90°)'
          ],
          conditions: [
            'Verify Grashof criterion: s + l ≤ p + q with crank adjacent to frame',
            'If interior angle ∠BCD > 90°, take γ = 180° − ∠BCD'
          ],
          traps: [
            'Crank-driven mode has NO dead-centers; rocker-driven mode has 2 (A-B-C collinear)',
            'Always evaluate BOTH BD = d − a and BD = d + a before taking minimum'
          ]
        }
      }
    },

    // =====================================================
    // 案例 3：含内啮合齿轮传动比方向判断
    // =====================================================
    {
      id: 'gear-train-direction',
      simMode: 'gear',
      svgDiagram: SVG_CASE_GEAR,
      hotspot: { x: 24, y: 38, w: 28, h: 28 },
      confidence: 0.95,
      selfCheckAnswer: '1',
      selfCheckAccept: ['1', 'm=1'],
      zh: {
        shortTitle: '齿轮传动比方向判断',
        shortDesc: '传动比数值算对，但误把内啮合也计入 (-1)^m 导致转向判反',
        title: '案例 3：含内啮合定轴轮系传动比大小与转向判定',
        topic: '定轴轮系 · 外啮合与内啮合转向规则',
        hotspotLabel: '首错区：内啮合切点不换向',
        problemStatement: '图示平行轴定轴轮系：主动轮 z₁ = 20（顺时针输入）与齿轮 z₂ = 40 外啮合；与 z₂ 同轴固连且轴向错开的齿轮 z₂\' = 25 与内齿圈 z₃ = 75 内啮合。求总传动比 i₁₃ 的大小及输出轮 3 的转向。',
        errorTags: ['内啮合转向规则', '(-1)^m 外啮合计数', '同轴轮转向一致'],
        steps: [
          {
            idx: 1,
            status: 'ok',
            expr: '传动比绝对值 |i₁₃| = (z₂ · z₃) / (z₁ · z₂\') = (40 × 75) / (20 × 25) = 6',
            note: '各级从动轮齿数积与主动轮齿数积之比计算准确。'
          },
          {
            idx: 2,
            status: 'first_error',
            expr: '转向符号：学生数出共有 2 对啮合齿轮，代入 (-1)^m 得 (-1)² = +1 → 判为同向（错误）',
            hintNote: '【首错步定位】公式 (-1)^m 中的指数 m 有严格适用对象：请区分外啮合与内啮合对转向的影响后再重新计数。',
            note: '【首错步定位】公式 (-1)^m 中的 m 仅代表「外啮合」对数！z₂\' 与 z₃ 为「内啮合」，在切点处线速度同向，两轮旋转方向一致（不换向）。全轮系外啮合次数 m = 1（仅 z₁-z₂ 处）。'
          },
          {
            idx: 3,
            status: 'cascading',
            expr: '学生结论：i₁₃ = +6，输出轮 3 为顺时针',
            hintNote: '【结论受影响】因前一步转向计数有误，输出符号与转向判定受连带影响。完成三阶自测后解锁完整推导。',
            note: '【结论受影响】正确符号为 (-1)¹ = −1，即 i₁₃ = −6；轮 1 顺时针 → 轮 2/2\' 逆时针 → 内齿圈 3 与 2\' 同向，故轮 3 实际为「逆时针」。'
          }
        ],
        verifyRows: [
          { item: '传动比大小 |i₁₃|', student: '6', engine: '6', delta: '0（数值正确）' },
          { item: '外啮合次数 m', student: '2（含了内啮合）', engine: '1（仅 z₁-z₂）', delta: '+1（规则首错）' },
          { item: '转向符号 (-1)^m', student: '+1（同向）', engine: '−1（反向）', delta: '方向完全相反' },
          { item: '轮 3 实际转向', student: '顺时针 (CW)', engine: '逆时针 (CCW)', delta: '错误' }
        ],
        socratic: {
          tier1: '想象一个齿轮在「内齿圈」内部啮合推动它旋转：当内部小齿轮逆时针转动时，外侧内齿圈会顺着它一起逆时针转，还是反转？',
          tier2: '既然内啮合两轮转向相同，那么只有哪种啮合会引起转向反转？数一数本轮系中真正改变转向的「外啮合」有几处？',
          tier3Prompt: '请修正公式 (-1)^m 中的指数：该轮系中「外啮合」的次数 m 等于几？',
          selfCheckPlaceholder: '输入 m 的值'
        },
        fullSolution: [
          '1. 计算传动比大小：|i₁₃| = (z₂ × z₃) / (z₁ × z₂\') = (40 × 75) / (20 × 25) = 3000 / 500 = 6。',
          '2. 逐级追踪转向：轮 1 顺时针 →（1-2 外啮合，反向）→ 轮 2 与同轴轮 2\' 逆时针 →（2\'-3 内啮合，同向）→ 轮 3 逆时针。',
          '3. 外啮合次数 m = 1，故总传动比 i₁₃ = (-1)¹ × 6 = −6（负号表示轮 3 与轮 1 转向相反，输出为逆时针）。'
        ],
        variants: [
          {
            id: 'gear-v1',
            question: '【变式题 1】在齿轮 1（z₁=20）与齿轮 2（z₂=40）之间插入一个惰轮 z_idle=30（全部外啮合），则 |i₁₂| 的大小与转向分别如何变化？',
            options: [
              '大小不变（仍为 2），转向变为与轮 1 同向',
              '大小变大，转向不变',
              '大小变为 1.5，转向同向',
              '大小不变，转向仍与轮 1 反向'
            ],
            correctIndex: 0,
            explanation: '惰轮齿数在分子分母中相消，不改变总传动比大小 |i₁₂| = 2；但外啮合次数由 1 次增至 2 次，(-1)² = +1，输出转向改为与主动轮同向。'
          },
          {
            id: 'gear-v2',
            question: '【变式题 2】某平行轴定轴轮系共有 1 处外啮合和 2 处内啮合（各轮无交叉轴），输入轮逆时针旋转，输出轮的转向为？',
            options: ['顺时针', '逆时针', '静止不动', '无法确定'],
            correctIndex: 0,
            explanation: '2 处内啮合均不改变转向，仅 1 处外啮合令转向反转一次（m = 1），故输出轮由逆时针变为顺时针。'
          }
        ],
        reviewCheck: {
          question: '快速复盘检验：在平行轴轮系转向公式 (-1)^m 中，指数 m 统计的是？',
          options: ['总啮合对数（外+内）', '仅外啮合对数', '仅内啮合对数', '齿轮总个数'],
          correctIndex: 1
        },
        formulaCard: {
          title: '定轴平行轴轮系传动比公式',
          equation: 'i₁ₖ = (−1)^m · (Π 从动轮齿数) / (Π 主动轮齿数)',
          vars: [
            'i₁ₖ：首轮 1 到末轮 k 的角速度比 ω₁ / ωₖ',
            'm：全轮系中「外啮合」的对数（不含内啮合！）',
            '“+” 号表示同向，“−” 号表示转向相反'
          ],
          conditions: [
            '仅在所有齿轮轴线「互相平行」时可用 (−1)^m 判断正负号',
            '空间锥齿轮 / 蜗杆传动必须改用画箭头法逐级标注转向'
          ],
          traps: [
            '外啮合转向相反（× −1）；内啮合转向相同（× +1）！',
            '同轴固连的双联齿轮（如 z₂ 与 z₂\'）角速度与转向完全一致'
          ]
        }
      },
      'zh-HK': {
        shortTitle: '齒輪傳動比方向判斷',
        shortDesc: '傳動比數值算對，但誤將內嚙合也計入 (-1)^m 導致轉向判反',
        title: '案例 3：含內嚙合定軸輪系傳動比大小與轉向判定',
        topic: '定軸輪系 · 外嚙合與內嚙合轉向規則',
        hotspotLabel: '首錯區：內嚙合切點不換向',
        problemStatement: '圖示平行軸定軸輪系：主動輪 z₁ = 20（順時針輸入）與齒輪 z₂ = 40 外嚙合；與 z₂ 同軸固連且軸向錯開的齒輪 z₂\' = 25 與內齒圈 z₃ = 75 內嚙合。求總傳動比 i₁₃ 的大小及輸出輪 3 的轉向。',
        errorTags: ['內嚙合轉向規則', '(-1)^m 外嚙合計數', '同軸輪轉向一致'],
        steps: [
          {
            idx: 1,
            status: 'ok',
            expr: '傳動比絕對值 |i₁₃| = (z₂ · z₃) / (z₁ · z₂\') = (40 × 75) / (20 × 25) = 6',
            note: '各級從動輪齒數積與主動輪齒數積之比計算準確。'
          },
          {
            idx: 2,
            status: 'first_error',
            expr: '轉向符號：學生數出共有 2 對嚙合齒輪，代入 (-1)^m 得 (-1)² = +1 → 判為同向（錯誤）',
            hintNote: '【首錯步定位】公式 (-1)^m 中的指數 m 有嚴格適用對象：請區分外嚙合與內嚙合對轉向的影響後再重新計數。',
            note: '【首錯步定位】公式 (-1)^m 中的 m 僅代表「外嚙合」對數！z₂\' 與 z₃ 為「內嚙合」，在切點處線速度同向，兩輪旋轉方向一致（不換向）。全輪系外嚙合次數 m = 1（僅 z₁-z₂ 處）。'
          },
          {
            idx: 3,
            status: 'cascading',
            expr: '學生結論：i₁₃ = +6，輸出輪 3 為順時針',
            hintNote: '【結論受影響】因前一步轉向計數有誤，輸出符號與轉向判定受連帶影響。完成三階自測後解鎖完整推導。',
            note: '【結論受影響】正確符號為 (-1)¹ = −1，即 i₁₃ = −6；輪 1 順時針 → 輪 2/2\' 逆時針 → 內齒圈 3 與 2\' 同向，故輪 3 實際為「逆時針」。'
          }
        ],
        verifyRows: [
          { item: '傳動比大小 |i₁₃|', student: '6', engine: '6', delta: '0（數值正確）' },
          { item: '外嚙合次數 m', student: '2（含了內嚙合）', engine: '1（僅 z₁-z₂）', delta: '+1（規則首錯）' },
          { item: '轉向符號 (-1)^m', student: '+1（同向）', engine: '−1（反向）', delta: '方向完全相反' },
          { item: '輪 3 實際轉向', student: '順時針 (CW)', engine: '逆時針 (CCW)', delta: '錯誤' }
        ],
        socratic: {
          tier1: '想像一個齒輪在「內齒圈」內部嚙合推動它旋轉：當內部小齒輪逆時針轉動時，外側內齒圈會順著它一起逆時針轉，還是反轉？',
          tier2: '既然內嚙合兩輪轉向相同，那麼只有哪種嚙合會引起轉向反轉？數一數本輪系中真正改變轉向的「外嚙合」有幾處？',
          tier3Prompt: '請修正公式 (-1)^m 中的指數：該輪系中「外嚙合」的次數 m 等於幾？',
          selfCheckPlaceholder: '輸入 m 的值'
        },
        fullSolution: [
          '1. 計算傳動比大小：|i₁₃| = (z₂ × z₃) / (z₁ × z₂\') = (40 × 75) / (20 × 25) = 3000 / 500 = 6。',
          '2. 逐級追蹤轉向：輪 1 順時針 →（1-2 外嚙合，反向）→ 輪 2 與同軸輪 2\' 逆時針 →（2\'-3 內嚙合，同向）→ 輪 3 逆時針。',
          '3. 外嚙合次數 m = 1，故總傳動比 i₁₃ = (-1)¹ × 6 = −6（負號表示輪 3 與輪 1 轉向相反，輸出為逆時針）。'
        ],
        variants: [
          {
            id: 'gear-v1',
            question: '【變式題 1】在齒輪 1（z₁=20）與齒輪 2（z₂=40）之間插入一個惰輪 z_idle=30（全部外嚙合），則 |i₁₂| 的大小與轉向分別如何變化？',
            options: [
              '大小不變（仍為 2），轉向變為與輪 1 同向',
              '大小變大，轉向不變',
              '大小變為 1.5，轉向同向',
              '大小不變，轉向仍與輪 1 反向'
            ],
            correctIndex: 0,
            explanation: '惰輪齒數在分子分母中相消，不改變總傳動比大小 |i₁₂| = 2；但外嚙合次數由 1 次增至 2 次，(-1)² = +1，輸出轉向改為與主動輪同向。'
          },
          {
            id: 'gear-v2',
            question: '【變式題 2】某平行軸定軸輪系共有 1 處外嚙合和 2 處內嚙合（各輪無交叉軸），輸入輪逆時針旋轉，輸出輪的轉向為？',
            options: ['順時針', '逆時針', '靜止不動', '無法確定'],
            correctIndex: 0,
            explanation: '2 處內嚙合均不改變轉向，僅 1 處外嚙合令轉向反轉一次（m = 1），故輸出輪由逆時針變為順時針。'
          }
        ],
        reviewCheck: {
          question: '快速複盤檢驗：在平行軸輪系轉向公式 (-1)^m 中，指數 m 統計的是？',
          options: ['總嚙合對數（外+內）', '僅外嚙合對數', '僅內嚙合對數', '齒輪總個數'],
          correctIndex: 1
        },
        formulaCard: {
          title: '定軸平行軸輪系傳動比公式',
          equation: 'i₁ₖ = (−1)^m · (Π 從動輪齒數) / (Π 主動輪齒數)',
          vars: [
            'i₁ₖ：首輪 1 到末輪 k 的角速度比 ω₁ / ωₖ',
            'm：全輪系中「外嚙合」的對數（不含內嚙合！）',
            '「+」號表示同向，「−」號表示轉向相反'
          ],
          conditions: [
            '僅在所有齒輪軸線「互相平行」時可用 (−1)^m 判斷正負號',
            '空間錐齒輪 / 蝸桿傳動必須改用畫箭頭法逐級標註轉向'
          ],
          traps: [
            '外嚙合轉向相反（× −1）；內嚙合轉向相同（× +1）！',
            '同軸固連的雙聯齒輪（如 z₂ 與 z₂\'）角速度與轉向完全一致'
          ]
        }
      },
      en: {
        shortTitle: 'Gear Train Ratio & Direction',
        shortDesc: 'Correct magnitude |i|=6, but included internal mesh in (-1)^m and flipped rotation sense',
        title: 'Case 3: Compound Gear Train Ratio & Rotation Direction',
        topic: 'Gear Trains · External vs Internal Mesh Sign Rule',
        hotspotLabel: 'First Error: Internal tangency preserves sense',
        problemStatement: 'In the parallel-axis compound gear train: input gear z₁ = 20 (CW) meshes externally with z₂ = 40; coaxial gear z₂\' = 25 (axially offset from z₂) meshes internally with ring gear z₃ = 75. Find gear ratio i₁₃ and output rotation sense.',
        errorTags: ['Internal Mesh Sign', '(-1)^m External Count', 'Coaxial Gear Coupling'],
        steps: [
          {
            idx: 1,
            status: 'ok',
            expr: 'Magnitude |i₁₃| = (z₂ · z₃) / (z₁ · z₂\') = (40 × 75) / (20 × 25) = 6',
            note: 'Product of driven teeth over product of driving teeth is exact.'
          },
          {
            idx: 2,
            status: 'first_error',
            expr: 'Sign check: Student counted 2 total meshes → (-1)² = +1 → same direction (Wrong)',
            hintNote: '[First Error] Exponent m in (-1)^m has a strict mesh-type rule. Distinguish external vs internal meshes before recounting.',
            note: '[First Error] Exponent m in (-1)^m counts EXTERNAL meshes ONLY! Internal meshing (z₂\'-z₃) keeps both gears rotating in the SAME direction. Thus m = 1.'
          },
          {
            idx: 3,
            status: 'cascading',
            expr: 'Student answer: i₁₃ = +6 (Gear 3 rotates CW)',
            hintNote: '[Cascading Output] Output sign and rotation sense are affected by Step 2. Complete Tier-3 check to unlock full trace.',
            note: '[Cascading Output] Correct sign is (-1)¹ = −1, giving i₁₃ = −6. Gear 1 (CW) → Gear 2/2\' (CCW) → Internal ring 3 (CCW, opposite to input).'
          }
        ],
        verifyRows: [
          { item: 'Ratio magnitude |i₁₃|', student: '6', engine: '6', delta: '0 (Correct)' },
          { item: 'External mesh count m', student: '2 (counted internal)', engine: '1 (z₁-z₂ only)', delta: '+1 (Root Error)' },
          { item: 'Direction sign (-1)^m', student: '+1 (Same)', engine: '−1 (Opposite)', delta: 'Reversed sense' },
          { item: 'Gear 3 sense', student: 'Clockwise (CW)', engine: 'Counter-CW (CCW)', delta: 'Wrong' }
        ],
        socratic: {
          tier1: 'Picture an internal pinion pushing inside a ring gear: when the pinion turns CCW, does the outer ring spin CCW with it, or reverse?',
          tier2: 'Since internal meshing preserves direction, only external meshes flip rotation. How many EXTERNAL meshes exist in this train?',
          tier3Prompt: 'Enter the corrected external-mesh exponent m for (-1)^m:',
          selfCheckPlaceholder: 'Enter m'
        },
        fullSolution: [
          '1. Magnitude: |i₁₃| = (40 × 75) / (20 × 25) = 6.',
          '2. Trace direction: Gear 1 (CW) → external mesh flips to Gear 2 & coaxial 2\' (CCW) → internal mesh preserves sense → Ring Gear 3 (CCW).',
          '3. External meshes m = 1, hence i₁₃ = (-1)¹ × 6 = −6 (opposite to input, CCW).'
        ],
        variants: [
          {
            id: 'gear-v1',
            question: '[Variant 1] Inserting an external idler gear (z_idle = 30) between z₁=20 and z₂=40 changes |i₁₂| and direction how?',
            options: [
              'Magnitude stays 2; output direction flips to match input',
              'Magnitude increases; direction stays opposite',
              'Magnitude becomes 1.5; same direction',
              'Both magnitude and direction stay unchanged'
            ],
            correctIndex: 0,
            explanation: 'Idler tooth count cancels out in the ratio product, keeping |i|=2, while adding 1 external mesh changes m from 1 to 2 so (-1)² = +1.'
          },
          {
            id: 'gear-v2',
            question: '[Variant 2] A parallel-axis gear train has 1 external mesh and 2 internal meshes. If the input turns CCW, how does the output turn?',
            options: ['Clockwise (CW)', 'Counter-Clockwise (CCW)', 'Locked / stationary', 'Cannot be determined'],
            correctIndex: 0,
            explanation: 'Both internal meshes preserve rotation direction; the single external mesh (m=1) reverses CCW to CW.'
          }
        ],
        reviewCheck: {
          question: 'Quick Check: In the parallel-axis gear sign formula (-1)^m, what does exponent m count?',
          options: ['All meshes (ext + int)', 'External meshes only', 'Internal meshes only', 'Total gear count'],
          correctIndex: 1
        },
        formulaCard: {
          title: 'Parallel-Axis Compound Gear Train Ratio',
          equation: 'i₁ₖ = (−1)^m · (Π Driven Teeth) / (Π Driving Teeth)',
          vars: [
            'i₁ₖ: Angular velocity ratio ω₁ / ωₖ',
            'm: Count of EXTERNAL gear meshes only',
            '(+) same rotation sense; (−) opposite rotation sense'
          ],
          conditions: [
            '(−1)^m sign rule applies ONLY when all gear axes are parallel',
            'Use arrow tracing on pitch surfaces for bevel or worm gears'
          ],
          traps: [
            'External mesh reverses direction (−1); internal mesh preserves it (+1)',
            'Coaxial compound gears share identical ω and rotation sense'
          ]
        }
      }
    }
  ];

  EngClinic.getCaseById = function (id) {
    return EngClinic.CASES.find(function (c) { return c.id === id; }) || EngClinic.CASES[0];
  };
})(window);
