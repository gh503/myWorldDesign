# 本地资料目录（docs/）

把 datasheet PDF、笔记、参考设计放进 **以器件 id 命名的子文件夹**：

```
docs/
├─ esp32s3/
│   ├─ esp32-s3_datasheet.pdf
│   └─ 原理图笔记.md
├─ ams1117/
│   └─ AMS1117.pdf
└─ ...
```

然后在 `data/links.js` 对应器件加一行 `local:'docs/esp32s3/esp32-s3_datasheet.pdf'`，
工具「器件数据库」页(第 10 页)的该器件行就会出现「📁 本地资料」按钮（相对 HTML 所在目录）。

> 没加 `local:` 的器件不显示该按钮——这是按需启用的功能，不是每个器件都必须有。
