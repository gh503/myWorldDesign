/* ============================================================
 * 器件扩展库（用户维护文件 —— 平时只改这个文件）
 *
 * 四种用法：
 *  1. 新增器件：往数组里加对象，id 全库唯一
 *  2. 修改核心库器件：写同 id 的对象，整个对象覆盖核心库
 *  3. 隐藏核心库器件：{id:'要隐藏的id', deleted:true}
 *  4. 挂本地资料：links 里加 local:'docs/器件id/xxx.pdf'（相对 html 的路径）
 *
 * 字段：id / cat(类别) / name(型号) / spec(关键参数) / pkg(封装) /
 *       price(参考价¥) / act(工作mA) / slp(休眠mA) / v(电压域V) /
 *       risk(寿命风险) / alt(备选料) / note(备注) /
 *       links:{off官网, ds数据手册, ref参考设计, buy购买, local本地资料}
 *
 * 保存本文件后，回到浏览器按 Cmd+Shift+R（Mac）或 Ctrl+Shift+R（Win）强刷生效。
 * 也可以在页面「器件数据库」里编辑后点「📥 导出库为文件」，用下载内容替换本文件。
 * ============================================================ */
window.HWDB_CUSTOM = [
  // 示例（去掉注释即生效）：
  // {id:'my_sensor', cat:'传感器', name:'我的定制传感器', spec:'量程0~10V | RS485 | Modbus',
  //  pkg:'模组', price:25, act:10, slp:0.01, v:5, risk:'', alt:'-',
  //  note:'项目专用，供应商XXX', links:{off:'https://example.com', local:'docs/my_sensor/manual.pdf'}},
];
