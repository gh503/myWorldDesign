/* 功能块库 —— 快速设计的积木
 * 每个功能块 = 一套经过验证的子系统方案:
 *   reqPatch  需求侧变更(触发槽位生成: funcs/motors/power/wireless/display/storage/rtc)
 *   slots     槽位预填选择(块内核心器件)
 *   peripherals 外设预设(直接进 Manifest: 含三问评估答案+安全规则 — 应用了就有分级有护栏)
 *   match     需求匹配函数(命中 → 首页/规划页推荐)
 * 原则: 块只预填, 不锁死 — 用户在选型页仍可换任意器件 */
window.BLOCKS = [
  /* ---- 核心块 ---- */
  {id:'b_core_s3', cat:'核心', icon:'🧠', name:'ESP32-S3 主控块',
   desc:'WiFi+BLE, 双核 240MHz, 8MB Flash / 2MB PSRAM。联网、网关、轻量推理首选。',
   match:r=>['sensor_node','gateway','portable'].includes(r.arch) && (r.wireless==='wifi'||r.wireless==='none'||r.wireless===undefined),
   reqPatch:{}, slots:{mcu:'esp32s3', dbg:'ch340c'}, peripherals:[]},
  {id:'b_core_c3', cat:'核心', icon:'🧠', name:'ESP32-C3 主控块',
   desc:'RISC-V 单核, 成本敏感型节点。够用就好, BOM 立省。',
   match:r=>r.arch==='sensor_node' && (r.cost||'')!=='' && Number(r.cost)<=30,
   reqPatch:{}, slots:{mcu:'esp32c3', dbg:'ch340c'}, peripherals:[]},
  {id:'b_core_rp2040', cat:'核心', icon:'⚙️', name:'RP2040 实时控制块',
   desc:'双核 M0+ + PIO 精确时序。电机控制/多路 PWM/硬实时场景, 无无线。',
   match:r=>(r.motors||[]).length>0 || r.arch==='controller',
   reqPatch:{}, slots:{mcu:'rp2040', dbg:'ch340c'}, peripherals:[]},

  /* ---- 电源块 ---- */
  {id:'b_pwr_usb', cat:'电源', icon:'🔌', name:'USB 5V 供电块',
   desc:'Type-C 取电 + TVS/自恢复保险丝 + LDO 3.3V。桌面/固定供电标准链。',
   match:r=>r.power==='usb',
   reqPatch:{power:'usb'}, slots:{conn:'typec16', inprot:'usblc6', reg33:'xc6220'}, peripherals:[]},
  {id:'b_pwr_li', cat:'电源', icon:'🔋', name:'锂电 18650 供电块',
   desc:'Type-C 充电(TP4056) + 保护(DW01) + 18650 + LDO。含充电管理外设预设 — C 类只读红线。',
   match:r=>r.power==='battery',
   reqPatch:{power:'battery'}, slots:{conn:'typec16', charger:'tp4056', batprot:'dw01', batt:'bat18650', reg33:'xc6220'},
   peripherals:[
     {id:'charger_ic', name:'锂电池充电管理', override:'', answers:{reversible:'no', timescale:'us', observable:'partial'},
      states:['idle','charging','done','fault'], params:[{name:'chg_ma', type:'u32', min:100, max:1000, unit:'mA'}],
      procedures:['get_status'],
      rules:[],
      constraints:['充电参数只能由充电 IC 按 JEITA 曲线执行（不暴露写入原语）','电池温度>45°C 必须硬件停充'],
      interlocks:['NTC 过温硬件停充','过压保护 IC'],
      telemetry:['bat_v','bat_temp_c','chg_current_ma']}]},
  {id:'b_pwr_aa', cat:'电源', icon:'🔋', name:'AA 电池供电块',
   desc:'AA×4 直供 + LDO。免充电管理 — 无 C 类红线, 换电池即"充"。',
   match:r=>r.power==='aa',
   reqPatch:{power:'aa'}, slots:{conn:'xh254', batt:'aabat', reg33:'xc6220'}, peripherals:[]},

  /* ---- 传感块(带外设预设: 应用了就有 A 类分级和遥测) ---- */
  {id:'b_sense_th', cat:'传感', icon:'🌡️', name:'温湿度采集块 SHT40',
   desc:'I2C 高精度温湿度。外设预设: A 类只读 + sample_hz 参数护栏。',
   match:r=>(r.funcs||[]).includes('th'),
   reqPatch:{funcs:['th']}, slots:{s_th:'sht40'},
   peripherals:[
     {id:'sht40_th', name:'温湿度采集 (SHT40)', override:'', answers:{reversible:'yes', timescale:'s', observable:'full'},
      states:['ready'], params:[{name:'sample_hz', type:'u32', min:1, max:10, unit:'Hz'}],
      procedures:['read_once'], rules:[],
      constraints:[], interlocks:[],
      telemetry:['temp_c','rh_pct']}]},
  {id:'b_sense_ntc', cat:'传感', icon:'🌡️', name:'NTC 温度采集块',
   desc:'板载 NTC + ADC 采样。外设预设: A 类 + 高频采样需 ready 状态(value_guard 示范)。',
   match:r=>(r.funcs||[]).includes('temp'),
   reqPatch:{funcs:['temp']}, slots:{s_temp:'ds18b20'},
   peripherals:[
     {id:'ntc_temp', name:'板载温度采集 (ADC)', override:'', answers:{reversible:'yes', timescale:'s', observable:'full'},
      states:['ready','streaming'], params:[{name:'sample_hz', type:'u32', min:1, max:100, unit:'Hz', proc:'start_stream'}],
      procedures:['read_once','start_stream','stop_stream'],
      rules:[{type:'value_guard', proc:'start_stream', param:'sample_hz', op:'>', limit:50, requires_state:'ready'}],
      constraints:[], interlocks:[],
      telemetry:['temp_c','adc_raw']}]},
  {id:'b_sense_imu', cat:'传感', icon:'📐', name:'姿态采集块 MPU6050',
   desc:'I2C 六轴 IMU。运动检测/姿态角的基础块。',
   match:r=>(r.funcs||[]).includes('imu'),
   reqPatch:{funcs:['imu']}, slots:{s_imu:'mpu6050'}, peripherals:[]},
  {id:'b_sense_pir', cat:'传感', icon:'👁️', name:'人体感应块 PIR',
   desc:'红外人体感应, 数字输出。低功耗唤醒场景常客。',
   match:r=>(r.funcs||[]).includes('pir'),
   reqPatch:{funcs:['pir']}, slots:{s_pir:'pir'}, peripherals:[]},

  /* ---- 执行块(带外设预设: B 类 + 完整四类规则示范) ---- */
  {id:'b_act_dc', cat:'执行', icon:'🔄', name:'双路直流电机块 TB6612',
   desc:'1.2A×2 H桥 + 大电容。外设预设: B 类 + state_guard/rate_limit/mutex 三重护栏。',
   match:r=>(r.motors||[]).includes('dc'),
   reqPatch:{motors:['dc']}, slots:{m_dc:'tb6612', elcap:'elcap'},
   peripherals:[
     {id:'pwm_ch1', name:'PWM 通道1（小电机）', override:'', answers:{reversible:'partial', timescale:'ms', observable:'full'},
      states:['idle','running','fault'],
      params:[{name:'freq_hz', type:'u32', min:1, max:1000000, unit:'Hz', proc:'set_freq'},{name:'duty_pct', type:'f32', min:0, max:100, unit:'%', proc:'set_duty'}],
      procedures:['start','stop','set_freq','set_duty'],
      rules:[{type:'state_guard', proc:'set_freq', allowed:['idle']},{type:'rate_limit', proc:'set_duty', min_ms:50},{type:'mutex', proc:'set_duty', blocked_by:['fault'], reset_state:'idle'}],
      constraints:['set_freq 只能在 idle 状态执行','duty_pct>90 连续运行不得超过 10s（热约束）'],
      interlocks:['过流比较器触发 → 硬件立即关断（L0，与软件无关）'],
      telemetry:['actual_freq','current_ma','fet_temp']}]},
  {id:'b_act_relay', cat:'执行', icon:'⚡', name:'继电器控制块',
   desc:'光耦隔离继电器。外设预设: B 类 + 动作速率限制(机械寿命保护)。',
   match:r=>(r.motors||[]).includes('relay'),
   reqPatch:{motors:['relay']}, slots:{m_relay:'relay'},
   peripherals:[
     {id:'relay_k1', name:'继电器 K1', override:'', answers:{reversible:'partial', timescale:'s', observable:'full'},
      states:['off','on'], params:[],
      procedures:['turn_on','turn_off'],
      rules:[{type:'rate_limit', proc:'turn_on', min_ms:500}],
      constraints:['带载切换需外部确认'],
      interlocks:['触点与 MCU 之间光耦隔离'],
      telemetry:['state']}]},

  /* ---- 显示/通信块 ---- */
  {id:'b_disp_oled', cat:'显示', icon:'🖥️', name:'OLED 显示块 0.96"',
   desc:'I2C 128×64。状态显示人机界面的性价比之选。',
   match:r=>r.display==='oled',
   reqPatch:{display:'oled'}, slots:{disp:'oled096'}, peripherals:[]},
  {id:'b_net_4g', cat:'通信', icon:'📡', name:'4G Cat.1 联网块',
   desc:'EC200M 全网通 + 大电容支撑突发电流。无 WiFi 场景的联网方案。',
   match:r=>r.wireless==='4g',
   reqPatch:{wireless:'4g'}, slots:{wireless:'ec200m', elcap:'elcap'}, peripherals:[]},
  {id:'b_net_lora', cat:'通信', icon:'📡', name:'LoRa 远距块',
   desc:'RA01(SX1278) + ESP32 直连。公里级低功耗遥测。',
   match:r=>r.wireless==='lora',
   reqPatch:{wireless:'lora'}, slots:{wireless:'ra01'}, peripherals:[]},
];
