/* ============================================================
 * 器件核心库（工具内置维护，请勿手改——手改会被工具升级覆盖）
 * 要新增/修改器件请改同目录 components.custom.js
 * 字段说明见 器件库使用说明.md
 * ============================================================ */
window.HWDB_CORE = [
// ---------- 主控 ----------
{id:'esp32s3', cat:'主控', name:'ESP32-S3-WROOM-1-N8R2', spec:'WiFi+BLE5 | 双核240MHz | 8MB Flash+2MB PSRAM', pkg:'模组(预认证)', price:18, act:120, slp:0.01, v:3.3, alt:'ESP32-S3-WROOM-1-N16R8', note:'WiFi+蓝牙一体，FCC/CE/SRRC 预认证，生态最大', tags:['wifi','bt','mcu']},
{id:'esp32c3', cat:'主控', name:'ESP32-C3-MINI-1', spec:'WiFi+BLE5 | RISC-V 160MHz | 4MB Flash', pkg:'模组(预认证)', price:10, act:80, slp:0.005, v:3.3, alt:'ESP32-C3-WROOM-02', note:'低成本 WiFi 方案，性价比极高', tags:['wifi','bt','mcu','lowpower']},
{id:'nrf52832', cat:'主控', name:'nRF52832 模组', spec:'BLE5 | Cortex-M4F 64MHz | 超低功耗', pkg:'模组(预认证)', price:15, act:5, slp:0.002, v:3.3, alt:'nRF52840 模组', note:'纯 BLE 长续航首选，休眠电流 µA 级', tags:['bt','mcu','lowpower']},
{id:'stm32f103', cat:'主控', name:'STM32F103C8T6', spec:'Cortex-M3 72MHz | 64KB Flash | 无无线', pkg:'LQFP-48', price:6.5, act:30, slp:0.005, v:3.3, alt:'GD32F103C8T6', note:'工控常青树，实时控制好；无线需外加模组', tags:['mcu','realtime']},
{id:'gd32f303', cat:'主控', name:'GD32F303RCT6', spec:'Cortex-M4 120MHz | 256KB Flash | 无无线', pkg:'LQFP-64', price:8, act:35, slp:0.005, v:3.3, alt:'STM32F303RCT6', note:'国产替代，供应稳定，性价比高', tags:['mcu','realtime']},
{id:'stm32f407', cat:'主控', name:'STM32F407VET6', spec:'Cortex-M4F 168MHz | 512KB Flash | 以太网MAC', pkg:'LQFP-100', price:18, act:60, slp:0.005, v:3.3, alt:'GD32F407VET6', note:'复杂工业控制/网关，接口丰富', tags:['mcu','realtime','eth']},
{id:'stm32l431', cat:'主控', name:'STM32L431CBT6', spec:'Cortex-M4F 80MHz | 超低功耗 | 无无线', pkg:'LQFP-48', price:9, act:8, slp:0.001, v:3.3, alt:'STM32L433CBT6', note:'电池供电+无无线需求时的低功耗选择', tags:['mcu','lowpower']},
{id:'rp2040', cat:'主控', name:'RP2040', spec:'双核Cortex-M0+ 133MHz | 无无线', pkg:'QFN-56', price:5, act:25, slp:0.01, v:3.3, alt:'RP2350', note:'树莓派生态，PIO 可编程 IO 适合特殊时序', tags:['mcu']},
{id:'rk3566', cat:'主控', name:'瑞芯微 RK3566 核心板', spec:'4核A55 | 2+32GB | Linux/Android | HDMI/MIPI', pkg:'核心板SO-DIMM', price:160, act:1500, slp:5, v:5, alt:'RK3568 核心板', note:'带屏/边缘网关首选，把DDR/电源树外包给核心板', tags:['linux','display','mpu']},
{id:'rk3588', cat:'主控', name:'瑞芯微 RK3588 核心板', spec:'8核A76+A55 | 8+64GB | 6TOPS NPU | Linux', pkg:'核心板', price:450, act:4000, slp:10, v:5, alt:'RK3576 核心板', note:'本地 AI 视觉推理（检测/识别）选它', tags:['linux','display','mpu','ai']},
{id:'rpi_cm4', cat:'主控', name:'树莓派 CM4 (2+32GB)', spec:'4核A72 | WiFi/BT | Linux | 官方支持MHS', pkg:'核心板SO-DIMM', price:280, act:1500, slp:5, v:5, alt:'CM5', note:'生态与文档最好；MHS 官方早期支持平台', tags:['linux','display','mpu','wifi']},
// ---------- 电源 ----------
{id:'ams1117', cat:'电源', name:'AMS1117-3.3', spec:'LDO 3.3V/1A | 压差1.1V | 输入≤15V', pkg:'SOT-223', price:0.15, act:5, slp:5, v:3.3, alt:'XC6220B331MR', note:'最便宜；压差大发热高，仅适合 5V→3.3V 小电流', tags:['ldo']},
{id:'xc6220', cat:'电源', name:'XC6220B331MR', spec:'LDO 3.3V/1A | 低压差100mV | 低噪声', pkg:'SOT-25', price:0.3, act:0.1, slp:0.1, v:3.3, alt:'RT9193-33', note:'电池供电友好（低压差），纹波敏感电路优选', tags:['ldo','lowpower']},
{id:'sy8120', cat:'电源', name:'SY8120B (Buck)', spec:'同步降压 | 输入4.5~18V | 输出可调/2A | 效率95%', pkg:'SOT-23-6', price:0.8, act:0.5, slp:0.5, v:3.3, alt:'MP1584EN', note:'宽压输入降压主力，按 datasheet Layout 抄', tags:['buck']},
{id:'mp1584', cat:'电源', name:'MP1584EN (Buck)', spec:'降压 | 输入4.5~28V | 3A | 效率92%', pkg:'SOIC-8', price:1.2, act:0.5, slp:0.5, v:5, alt:'XL4015(5A)', note:'DC 12/24V 输入一级降压到 5V 用', tags:['buck','widein']},
{id:'tp4056', cat:'电源', name:'TP4056 充电管理', spec:'单节锂电充电 | 1A 线性 | 4.2V', pkg:'SOP-8', price:0.3, act:0, slp:0, v:5, alt:'TC4056A', note:'经典单节锂电充电；注意无升压/无保护需另配', tags:['charger']},
{id:'ip5306', cat:'电源', name:'IP5306 电源SOC', spec:'充电2.4A+升压2.4A+电量指示 | 一体', pkg:'ESOP-8', price:2.5, act:1, slp:0.1, v:5, alt:'IP5407', note:'移动电源单芯片方案，便携设备省事', tags:['charger','boost']},
{id:'dw01', cat:'电源', name:'DW01 + 8205A 保护', spec:'过充/过放/过流保护 | 单节锂电', pkg:'SOT-23-6', price:0.2, act:0, slp:0, v:4.2, alt:'XB5352', note:'锂电池必备保护板，别省这两毛钱', tags:['protect']},
{id:'bat18650', cat:'电池', name:'18650 电芯 2600mAh', spec:'3.7V 2600mAh | 300~500次循环', pkg:'18650', price:12, act:0, slp:0, v:3.7, risk:'寿命短板：300~500次循环后容量衰减至80%', alt:'21700 5000mAh', note:'选品牌电芯（松下/三星/亿纬），杂牌是坑', tags:['battery']},
{id:'lipo2000', cat:'电池', name:'软包锂电 2000mAh', spec:'3.7V 2000mAh | 带保护板 | 300~500次循环', pkg:'软包', price:15, act:0, slp:0, v:3.7, risk:'寿命短板：300~500次循环；鼓包风险，结构留膨胀空间', alt:'103450 1800mAh', note:'便携设备常用形态，注意固定与防刺穿', tags:['battery']},
{id:'aabat', cat:'电池', name:'AA 电池座×2 (碱性/镍氢)', spec:'3V | 免充电 | 更换式', pkg:'电池座', price:2, act:0, slp:0, v:3, alt:'CR123A', note:'超低功耗节点可跑数年；选防漏液品牌电池', tags:['battery']},
// ---------- 通信 ----------
{id:'ec200m', cat:'通信', name:'移远 EC200M 4G Cat1', spec:'LTE Cat1 | 10Mbps | 需SIM | 峰值电流2A!', pkg:'LCC 模组', price:35, act:60, slp:1.2, v:3.8, peak:2000, risk:'峰值电流 2A：电源必须支持，并配 1000µF 低ESR电容', alt:'Air780E', note:'无 WiFi 场景的广域网方案，待机功耗不低', tags:['4g']},
{id:'air780e', cat:'通信', name:'合宙 Air780E 4G Cat1', spec:'LTE Cat1 | 极致性价比 | 峰值2A!', pkg:'LCC 模组', price:30, act:50, slp:0.9, v:3.8, peak:2000, risk:'峰值电流 2A：电源必须支持，并配 1000µF 低ESR电容', alt:'EC200M', note:'国产性价比之选，LuatOS 可二次开发', tags:['4g']},
{id:'ra01', cat:'通信', name:'RA-01 (SX1278 LoRa)', spec:'433MHz LoRa | 空旷3~5km | SPI', pkg:'SMD 模组', price:8, act:20, slp:0.001, v:3.3, alt:'Ra-02', note:'自组网/低功耗远传；国内注意频段合规', tags:['lora']},
{id:'atgm336h', cat:'通信', name:'ATGM336H GPS+北斗', spec:'双模定位 | UART NMEA | 冷启动32s', pkg:'模组', price:12, act:25, slp:0.01, v:3.3, alt:'中科微 ATGM332D', note:'户外定位标配，天线要净空', tags:['gps']},
{id:'ch340c', cat:'通信', name:'CH340C USB转串口', spec:'USB↔TTL 调试口 | 内置晶振', pkg:'SOP-8', price:1.5, act:12, slp:0, v:3.3, alt:'CP2102', note:'调试/烧录必备，量产可留焊盘不贴', tags:['uart']},
// ---------- 传感器 ----------
{id:'sht40', cat:'传感器', name:'SHT40 温湿度', spec:'±0.2°C / ±1.5%RH | I2C | 车规级稳定性', pkg:'DFN-4', price:6, act:0.5, slp:0.0002, v:3.3, alt:'SHT30(±3%RH, ¥4)', note:'温湿度标杆料，长期漂移小', tags:['sensor','i2c']},
{id:'bme280', cat:'传感器', name:'BME280 温湿压', spec:'温度+湿度+气压 | I2C/SPI', pkg:'LGA-8', price:10, act:0.8, slp:0.0001, v:3.3, alt:'BMP280(无湿度, ¥4)', note:'一颗顶三颗，气象类项目标配', tags:['sensor','i2c']},
{id:'mpu6050', cat:'传感器', name:'MPU6050 六轴IMU', spec:'3轴加速度+3轴陀螺仪 | I2C', pkg:'QFN-24', price:3, act:3.8, slp:0.01, v:3.3, alt:'LSM6DS3(更低功耗)', note:'成熟便宜；注意已官宣停产，量大建议 LSM6DS3', tags:['sensor','i2c']},
{id:'bh1750', cat:'传感器', name:'BH1750 光照', spec:'1~65535 lux | I2C', pkg:'WSOF-6', price:1.5, act:0.2, slp:0.001, v:3.3, alt:'OPT3001', note:'光照检测标准件', tags:['sensor','i2c']},
{id:'ds18b20', cat:'传感器', name:'DS18B20 温度', spec:'-55~125°C ±0.5°C | 单总线 | 可防水封装', pkg:'TO-92/探头', price:2, act:1, slp:0.001, v:3.3, alt:'PT100+MAX31865(高精度)', note:'接触式测温首选，可多点挂载', tags:['sensor','1wire']},
{id:'pir', cat:'传感器', name:'HC-SR501 人体红外', spec:'PIR 感应距离7m | 数字输出', pkg:'模块', price:3, act:0.1, slp:0.1, v:5, alt:'AM312(更小)', note:'人体存在检测最便宜方案', tags:['sensor','gpio']},
{id:'hx711', cat:'传感器', name:'HX711 称重前端', spec:'24位ADC | 配应变片/称重传感器', pkg:'SOP-16', price:2, act:1.5, slp:0.001, v:3.3, alt:'NAU7802', note:'电子秤方案标配', tags:['sensor']},
{id:'ina219', cat:'传感器', name:'INA219 电流/功率监测', spec:'±3.2A / 26V | I2C | 高边采样', pkg:'SOT-23-8', price:2.5, act:1, slp:0.001, v:3.3, alt:'INA226(更宽压)', note:'监测整机/单路功耗，调试神器', tags:['sensor','i2c']},
{id:'mq2', cat:'传感器', name:'MQ-2 烟雾/可燃气', spec:'半导体式 | 模拟输出 | 需预热', pkg:'模块', price:4, act:150, slp:150, v:5, risk:'寿命短板：加热丝约2~3年；需预热1分钟；加热电流150mA 不适合电池', alt:'SGP30(数字式TVOC)', note:'加热功耗大，仅市电供电场景', tags:['sensor','analog']},
{id:'inmp441', cat:'传感器', name:'INMP441 数字麦克风', spec:'I2S 输出 | 61dB SNR', pkg:'LGA', price:6, act:1.4, slp:0.001, v:3.3, alt:'MSM261S4030H0', note:'拾音/声控项目常用', tags:['sensor','i2s']},
// ---------- 显示 ----------
{id:'oled096', cat:'显示', name:'0.96寸 OLED (SSD1306)', spec:'128×64 | I2C | 自发光', pkg:'模组', price:8, act:20, slp:0.01, v:3.3, risk:'寿命短板：长期固定显示会烧屏，建议自动熄屏', alt:'0.91寸 OLED', note:'小屏显示最省事方案', tags:['display','i2c']},
{id:'tft114', cat:'显示', name:'1.14寸 TFT (ST7789)', spec:'135×240 彩屏 | SPI | 带背光', pkg:'模组', price:12, act:40, slp:0.1, v:3.3, alt:'1.3寸 ST7789', note:'彩色小屏，背光耗电是大头', tags:['display','spi']},
{id:'eink21', cat:'显示', name:'2.13寸 电子墨水屏', spec:'250×122 | SPI | 断电保持显示', pkg:'模组', price:40, act:5, slp:0, v:3.3, risk:'刷新次数寿命约100万次；全刷有残影需定期全局刷新', alt:'GDEH0213B73', note:'电池长续航显示唯一解，刷新慢(2s/次)', tags:['display','spi','lowpower']},
{id:'rgb43', cat:'显示', name:'4.3寸 RGB 电容触摸屏', spec:'480×272 | RGB接口 | 需MPU驱动', pkg:'模组', price:60, act:300, slp:1, v:5, alt:'5寸/7寸 MIPI 屏', note:'配合 RK3566/3588 核心板使用', tags:['display','rgb']},
// ---------- 存储/时钟 ----------
{id:'w25q128', cat:'存储', name:'W25Q128JV Flash', spec:'16MB NOR Flash | SPI | 10万次擦写', pkg:'SOIC-8', price:2, act:5, slp:0.001, v:3.3, risk:'擦写寿命10万次：频繁写需做磨损均衡', alt:'W25Q64', note:'固件/字库/日志存储标配', tags:['storage','spi']},
{id:'at24c256', cat:'存储', name:'AT24C256 EEPROM', spec:'32KB | I2C | 100万次擦写', pkg:'SOP-8', price:0.8, act:0.5, slp:0.001, v:3.3, alt:'BL24C256', note:'存配置参数最合适', tags:['storage','i2c']},
{id:'fram', cat:'存储', name:'FM25CL64B FRAM', spec:'8KB 铁电 | SPI | 10^14次擦写 | 掉电即存', pkg:'SOP-8', price:8, act:0.3, slp:0.001, v:3.3, alt:'MB85RS64', note:'高频记录数据(秒级)必选，无寿命焦虑', tags:['storage','spi','lowpower']},
{id:'tfcard', cat:'存储', name:'TF 卡座 + 卡', spec:'大数据量记录 | SPI/SDIO', pkg:'卡座', price:5, act:30, slp:0.1, v:3.3, risk:'寿命短板：TF卡擦写寿命有限，选MLC/工业卡', alt:'eMMC', note:'日志/图像存储；注意卡座防松脱', tags:['storage']},
{id:'ds3231', cat:'时钟', name:'DS3231 RTC + CR2032', spec:'±2ppm 高精度RTC | I2C | 温度补偿', pkg:'SOIC-16', price:3, act:0.1, slp:0.001, v:3.3, alt:'PCF8563(更便宜)', note:'掉电走时需要备用纽扣电池 CR2032(+¥1.5)', tags:['rtc','i2c']},
// ---------- 执行器 ----------
{id:'tb6612', cat:'执行器', name:'TB6612FNG 电机驱动', spec:'双路直流电机 | 1.2A连续/3.2A峰值 | PWM', pkg:'SSOP-24', price:2, act:5, slp:0.001, v:5, risk:'电机电流不进此估算：电机需独立供电回路+续流', alt:'AT8236', note:'比 L298N 效率高得多，小型直流电机首选', tags:['motor']},
{id:'drv8825', cat:'执行器', name:'DRV8825 步进驱动', spec:'2.5A | 32细分 | 8.2~45V', pkg:'HTSSOP-28', price:4, act:10, slp:0.01, v:12, risk:'大电流需加散热片；电流调节电位器必须先校准', alt:'TMC2209(静音/无传感器归位)', note:'42步进标配；TMC2209 更静音但贵些', tags:['motor','stepper']},
{id:'sg90', cat:'执行器', name:'SG90 舵机', spec:'180° | 1.8kg·cm | 5V PWM', pkg:'成品', price:6, act:200, slp:0, v:5, risk:'寿命短板：塑料齿轮磨损；堵转电流可达650mA', alt:'MG90S(金属齿)', note:'便宜但齿轮易磨损，频繁动作选金属齿', tags:['motor','servo']},
{id:'relay', cat:'执行器', name:'HF32F 继电器 10A', spec:'5V线圈 | 触点10A/250VAC', pkg:'插件', price:2, act:70, slp:0, v:5, risk:'寿命短板：机械10万次/带载1~10万次；频繁通断请选MOSFET/固态继电器', alt:'HFD2 信号继电器', note:'控制强电回路隔离好；注意线圈反向二极管', tags:['switch']},
{id:'ao3400', cat:'执行器', name:'AO3400 N-MOSFET', spec:'30V/5.8A | 低边开关 | SOT-23', pkg:'SOT-23', price:0.1, act:0.01, slp:0, v:3.3, alt:'AO3406', note:'低压直流负载开关(灯带/风扇/电磁阀)无寿命焦虑', tags:['switch']},
{id:'ws2812', cat:'执行器', name:'WS2812B RGB灯珠', spec:'单线寻址 | 5V | 每颗全亮60mA', pkg:'5050', price:0.5, act:20, slp:0, v:5, alt:'SK6812', note:'数量按实际灯数改；>10颗需独立5V供电', tags:['led']},
{id:'buzzer', cat:'执行器', name:'无源蜂鸣器', spec:'PWM驱动 | 需三极管放大', pkg:'插件/贴片', price:0.5, act:30, slp:0, v:5, alt:'有源蜂鸣器(直接电平驱动)', note:'提示音；无源可播放简单音调', tags:['audio']},
// ---------- 接口与保护 ----------
{id:'typec16', cat:'接口与保护', name:'USB-C 母座 16P', spec:'USB2.0 | 5V/3A', pkg:'SMD', price:0.5, act:0, slp:0, v:5, alt:'6P 简化版(仅供电)', note:'仅供电选 6P 版更便宜好焊', tags:['conn']},
{id:'usblc6', cat:'接口与保护', name:'USBLC6-2SC6 ESD防护', spec:'USB 数据线 ESD 阵列', pkg:'SOT-23-6', price:0.4, act:0, slp:0, v:5, alt:'PESD5V0', note:'对外接口必加，几毛钱防售后', tags:['esd']},
{id:'smbj', cat:'接口与保护', name:'SMBJ TVS 二极管', spec:'按电源电压选型 | 600W 瞬态', pkg:'SMB', price:0.15, act:0, slp:0, v:0, alt:'SMBJ5.0A / SMBJ24A', note:'DC 输入口防浪涌必备', tags:['tvs']},
{id:'ptc', cat:'接口与保护', name:'自恢复保险丝 1.1A', spec:'6V 1.1A | 过流自恢复', pkg:'0805', price:0.3, act:0, slp:0, v:0, alt:'按电流选规格', note:'USB 供电入口串联，防短路烧板', tags:['fuse']},
{id:'xh254', cat:'接口与保护', name:'XH2.54 连接器套装', spec:'2P~6P | 2.5mm间距带锁扣', pkg:'插件', price:1, act:0, slp:0, v:0, alt:'PH2.0(更小)', note:'传感器/电池对外接线用', tags:['conn']},
// ---------- 辅料 ----------
{id:'passives', cat:'辅料', name:'阻容包 (0402/0603)', spec:'按原理图配 | 含去耦电容 100nF×N', pkg:'贴片', price:3, act:0, slp:0, v:0, alt:'-', note:'去耦电容每个电源引脚一颗100nF，别省', tags:['passive']},
{id:'crystal8', cat:'辅料', name:'8MHz 晶振 + 负载电容', spec:'±20ppm | STM32/GD32 外部高速晶振', pkg:'3225', price:0.5, act:0, slp:0, v:0, alt:'直接用内部HSI(省料)', note:'对时钟精度要求不高可用内部 RC 省掉', tags:['passive']},
{id:'pcb', cat:'辅料', name:'PCB 打样 (4层板)', spec:'按面积计价 | 建议4层完整地平面', pkg:'-', price:50, act:0, slp:0, v:0, alt:'2层板(¥20，EMC风险高)', note:'有无线/高速信号强烈建议4层板', tags:['pcb']},
{id:'elcap', cat:'辅料', name:'电解电容 1000µF/16V', spec:'105°C 5000h 低ESR', pkg:'插件', price:0.8, act:0, slp:0, v:0, risk:'寿命短板：电解电容是整机寿命最短件之一，选105°C长寿命规格', alt:'固态电容(更长寿命)', note:'4G模组/电机电源储能必备', tags:['passive']},
];
