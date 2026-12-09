/**
 * 知错 EngClinic — Agent 8 步神经符号工具调用链（参考架构示意）与 4 项安全设计
 */
(function (global) {
  'use strict';

  const EngClinic = (global.EngClinic = global.EngClinic || {});

  EngClinic.WORKFLOW = {
    steps: [
      {
        id: 'ocr',
        toolName: 'vision_ocr_parser',
        latency: '~320 ms (示意)',
        zh: {
          title: '1. OCR 与版面识别',
          badge: '多模态输入',
          desc: '提取手写步骤文本、公式符号及工程简图几何区域坐标（Bounding Box），隔离学生姓名与学号等个人字段。',
          loopNote: null
        },
        'zh-HK': {
          title: '1. OCR 與版面識別',
          badge: '多模態輸入',
          desc: '提取手寫步驟文本、公式符號及工程簡圖幾何區域座標（Bounding Box），隔離學生姓名與學號等個人欄位。',
          loopNote: null
        },
        en: {
          title: '1. OCR & Layout Parser',
          badge: 'Multimodal Input',
          desc: 'Extracts handwritten derivation lines, math tokens, and mechanism bounding boxes while stripping PII.',
          loopNote: null
        },
        sampleIn: {
          image_hash: 'sha256:9f2a...c41b',
          pii_redaction: true,
          lang_hint: ['zh', 'zh-HK', 'en']
        },
        sampleOut: {
          ocr_confidence: 0.96,
          detected_steps: 3,
          diagram_bbox: [32, 26, 28, 32],
          tokens: ['n=6', 'PL=8', 'PH=0', 'F=3(6)-2(8)=2']
        }
      },
      {
        id: 'multimodal',
        toolName: 'kinematic_topology_extractor',
        latency: '~540 ms (示意)',
        zh: {
          title: '2. 多模态机构拓扑理解',
          badge: '视觉理解',
          desc: '识别图中的焊缝固连符号、多杆汇交复合铰链、凸轮/齿轮高副接触点，构建结构化机构拓扑图。',
          loopNote: null
        },
        'zh-HK': {
          title: '2. 多模態機構拓撲理解',
          badge: '視覺理解',
          desc: '識別圖中的焊縫固連符號、多桿匯交複合鉸鏈、凸輪/齒輪高副接觸點，構建結構化機構拓撲圖。',
          loopNote: null
        },
        en: {
          title: '2. Multimodal Topology Extraction',
          badge: 'Vision Understanding',
          desc: 'Detects weld symbols, multi-link compound hinges, and cam/gear higher pairs into a structured kinematic graph.',
          loopNote: null
        },
        sampleIn: {
          diagram_crop: 'bbox_01',
          domain: 'theory_of_machines'
        },
        sampleOut: {
          welded_groups: [['link_BC', 'arm_ME']],
          compound_hinges: [{ joint: 'C', links_count: 3, pairs: 2 }],
          extracted_params: { n: 5, PL: 7, PH: 0 }
        }
      },
      {
        id: 'symbolic',
        toolName: 'deterministic_formula_verifier',
        latency: '~45 ms (示意)',
        zh: {
          title: '3. 确定性公式复核（防幻觉核心）',
          badge: '自检闭环',
          desc: '脱离大模型概率算术，调用确定性数学内核复核 F、γ_min 或 i₁₃。若参数不自洽或无法装配，自动触发回退重检或人工核对！',
          loopNote: '若参数冲突或不可装配 → 回退至步骤 2 或进入「人工核对模式」'
        },
        'zh-HK': {
          title: '3. 確定性公式覆核（防幻覺核心）',
          badge: '自檢閉環',
          desc: '脫離大模型概率算術，調用確定性數學內核覆核 F、γ_min 或 i₁₃。若參數不自洽或無法裝配，自動觸發回退重檢或人工核對！',
          loopNote: '若參數衝突或不可裝配 → 回退至步驟 2 或進入「人工核對模式」'
        },
        en: {
          title: '3. Deterministic Formula Verifier',
          badge: 'Self-Check Loop',
          desc: 'Bypasses LLM arithmetic guessing via deterministic kinematics equations. Invalid geometry triggers fallback check.',
          loopNote: 'If invalid or unassemblable → Rollback to Step 2 or Human Check'
        },
        sampleIn: {
          criterion: 'grubler_kutzbach',
          student_params: { n: 6, PL: 8, PH: 0 },
          verified_params: { n: 5, PL: 7, PH: 0 }
        },
        sampleOut: {
          student_F: 2,
          verified_F: 1,
          delta_F: 1,
          deterministic_pass: true
        }
      },
      {
        id: 'diagnosis',
        toolName: 'first_error_localizer',
        latency: '~280 ms (示意)',
        zh: {
          title: '4. 首错步定位与错因归因',
          badge: '核心诊断',
          desc: '逐行对齐学生过程与复核链，标记「第一处偏离步（Root Cause）」与后续级联受影响步，避免笼统判错。',
          loopNote: null
        },
        'zh-HK': {
          title: '4. 首錯步定位與錯因歸因',
          badge: '核心診斷',
          desc: '逐行對齊學生過程與覆核鏈，標記「第一處偏離步（Root Cause）」與後續級聯受影響步，避免籠統判錯。',
          loopNote: null
        },
        en: {
          title: '4. First-Error Localization',
          badge: 'Core Diagnosis',
          desc: 'Aligns student steps against the verified trace to isolate the first root mistake from downstream cascading errors.',
          loopNote: null
        },
        sampleIn: {
          steps_count: 3,
          formula_diff: { n_diff: 1, PL_diff: 1 }
        },
        sampleOut: {
          first_error_step: 2,
          cascading_steps: [3],
          error_taxonomy: ['welded_link_split', 'compound_hinge_overcount']
        }
      },
      {
        id: 'kg',
        toolName: 'knowledge_graph_lookup',
        latency: '~90 ms (示意)',
        zh: {
          title: '5. 工科知识图谱检索',
          badge: '知识点定位',
          desc: '将错因标签映射至《机械原理》知识图谱前置节点，抽取适用边界、易错警示与公式卡片模板。',
          loopNote: null
        },
        'zh-HK': {
          title: '5. 工科知識圖譜檢索',
          badge: '知識點定位',
          desc: '將錯因標籤映射至《機械原理》知識圖譜前置節點，抽取適用邊界、易錯警示與公式卡片模板。',
          loopNote: null
        },
        en: {
          title: '5. Knowledge Graph Retrieval',
          badge: 'Concept Mapping',
          desc: 'Maps error tags to prerequisite nodes in Theory of Machines to fetch formula conditions and misconception traps.',
          loopNote: null
        },
        sampleIn: {
          error_taxonomy: ['welded_link_split', 'compound_hinge_overcount']
        },
        sampleOut: {
          kg_node: 'TM-01-03: Planar_DOF_Special_Cases',
          prerequisites: ['Rigid_Body_Definition', 'Kinematic_Pair_Classification'],
          formula_id: 'fc_grubler_kutzbach'
        }
      },
      {
        id: 'variants',
        toolName: 'variant_generator_and_checker',
        latency: '~410 ms (示意)',
        zh: {
          title: '6. 同类变式题生成与自检',
          badge: '防错题自检',
          desc: '针对同知识点匹配 2 道参数变式题，并由公式内核核对答案唯一性与数值自洽性。',
          loopNote: null
        },
        'zh-HK': {
          title: '6. 同類變式題生成與自檢',
          badge: '防錯題自檢',
          desc: '針對同知識點匹配 2 道參數變式題，並由公式內核核對答案唯一性與數值自洽性。',
          loopNote: null
        },
        en: {
          title: '6. Variant Generator & Self-Check',
          badge: 'Verified Output',
          desc: 'Prepares 2 targeted variants on the exact weak node and verifies answer uniqueness via deterministic math.',
          loopNote: null
        },
        sampleIn: {
          target_node: 'TM-01-03',
          count: 2
        },
        sampleOut: {
          variants_generated: 2,
          formula_validation: '2/2 passed',
          socratic_tiers: 3
        }
      },
      {
        id: 'sim',
        toolName: 'mechanism_sim_binder',
        latency: '~60 ms (示意)',
        zh: {
          title: '7. 交互式机构仿真参数绑定',
          badge: '可视化纠偏',
          desc: '将诊断参数直接绑定至 Canvas 闭环机构仿真引擎，直观对比学生错解模型与正确模型。',
          loopNote: null
        },
        'zh-HK': {
          title: '7. 互動式機構仿真參數綁定',
          badge: '視覺化糾偏',
          desc: '將診斷參數直接綁定至 Canvas 閉環機構仿真引擎，直觀對比學生錯解模型與正確模型。',
          loopNote: null
        },
        en: {
          title: '7. Mechanism Simulator Binding',
          badge: 'Visual Aid',
          desc: 'Binds verified geometry and fault states directly to the interactive Canvas kinematics engine.',
          loopNote: null
        },
        sampleIn: {
          case_id: 'dof-welded-hinge',
          highlight: ['weld_M', 'compound_hinge_C']
        },
        sampleOut: {
          sim_mode: 'dof',
          interactive_controls: ['view_toggle', 'speed', 'play_pause']
        }
      },
      {
        id: 'schedule',
        toolName: 'spaced_repetition_scheduler',
        latency: '~25 ms (示意)',
        zh: {
          title: '8. 遗忘曲线复习排期',
          badge: '1/3/7/15 天闭环',
          desc: '依据 1/3/7/15 天间隔调度生成复习日程并写入本地存储，配合微检验打卡持续巩固。',
          loopNote: null
        },
        'zh-HK': {
          title: '8. 遺忘曲線複習排期',
          badge: '1/3/7/15 天閉環',
          desc: '依據 1/3/7/15 天間隔調度生成複習日程並寫入本地儲存，配合微檢驗打卡持續鞏固。',
          loopNote: null
        },
        en: {
          title: '8. Spaced Repetition Scheduler',
          badge: '1/3/7/15d Loop',
          desc: 'Schedules 1/3/7/15-day review intervals into localStorage with micro-check verification.',
          loopNote: null
        },
        sampleIn: {
          case_id: 'dof-welded-hinge',
          initial_confidence: 'needs_practice'
        },
        sampleOut: {
          intervals_days: [1, 3, 7, 15],
          next_review_date: 'T + 1 day',
          storage_scope: 'localStorage_only'
        }
      }
    ],

    safetyPillars: [
      {
        color: 'amber',
        zh: {
          title: '1. 提示优先防代写（真实门禁锁）',
          desc: '完整解答与公式复核标准值默认锁定，必须通过第 3 阶参数自测（或主动确认跳过）才解锁，防止作业直接抄答案。'
        },
        'zh-HK': {
          title: '1. 提示優先防代寫（真實門禁鎖）',
          desc: '完整解答與公式覆核標準值預設鎖定，必須通過第 3 階參數自測（或主動確認跳過）才解鎖，防止作業直接抄答案。'
        },
        en: {
          title: '1. Hint-First Anti-Cheating Gate',
          desc: 'Verified values and full derivations stay locked until Tier-3 self-check passes (or explicit reflection confirmation).'
        }
      },
      {
        color: 'green',
        zh: {
          title: '2. 确定性公式复核防算错',
          desc: '所有自由度、余弦传动角、不可装配校验与轮系传动比均由确定性数学函数计算，彻底消除模型算术幻觉。'
        },
        'zh-HK': {
          title: '2. 確定性公式覆核防算錯',
          desc: '所有自由度、餘弦傳動角、不可裝配校驗與輪系傳動比均由確定性數學函數計算，徹底消除模型算術幻覺。'
        },
        en: {
          title: '2. Deterministic Formula Verification',
          desc: 'All DOF counts, transmission angles, assembly checks, and gear ratios run deterministically—zero math hallucinations.'
        }
      },
      {
        color: 'red',
        zh: {
          title: '3. 低置信度标注与严格输入校验',
          desc: '本地上传图片时不伪造 OCR 结果，先提示人工确认题型与参数，并拦截小数齿数/不可装配杆长等非法输入。'
        },
        'zh-HK': {
          title: '3. 低置信度標註與嚴格輸入校驗',
          desc: '本地上載圖片時不偽造 OCR 結果，先提示人工確認題型與參數，並攔截小數齒數/不可裝配桿長等非法輸入。'
        },
        en: {
          title: '3. Honest Fallback & Strict Validation',
          desc: 'Uploaded images never fake OCR confidence; manual parameters are validated strictly against assembly and integer rules.'
        }
      },
      {
        color: 'blue',
        zh: {
          title: '4. 数据最小化、XSS 转义与零密钥',
          desc: '图片仅本地预览不外传，localStorage 读入执行白名单清洗，所有插值转义且全站无任何 API Key。'
        },
        'zh-HK': {
          title: '4. 數據最小化、XSS 轉義與零密鑰',
          desc: '圖片僅本地預覽不外傳，localStorage 讀入執行白名單清洗，所有插值轉義且全站無任何 API Key。'
        },
        en: {
          title: '4. Data Minimization & Zero Keys',
          desc: 'Images stay local, localStorage inputs are schema-sanitized, HTML attributes are escaped, and zero API keys exist.'
        }
      }
    ]
  };
})(window);
