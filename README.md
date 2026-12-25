# Rosy Jane · 圣诞星愿贺卡

一封来自 Rosy Jane 的互动圣诞贺卡。输入收件人的名字后，星尘会螺旋汇聚成一棵可以旋转、缩放的 3D 星树，随后亮起树顶星芒与烫金祝福。全程无需联网，也没有第三方依赖。

## 在线访问

永久公开地址：<https://rosyjane.github.io/rosy-jane-christmas-card/>

手机、电脑都可以直接打开，不依赖本地电脑开机或临时隧道。

## 体验

- 开场：墨绿夜色里的星尘信笺，带 Rosy Jane 的玫瑰印章。
- 点亮：约 3.4 秒的星尘汇聚动画，九层松枝、玫瑰与香槟金双花环、层叠玫瑰花饰与立体玻璃彩球逐层成形。
- 互动：鼠标或单指拖动旋转视角，滚轮或双指缩放；左上角可以重新写一张卡。
- 音乐：内置《Jingle Bells》的八音盒编曲，进入后自动播放，可用右上角按钮暂停或继续。
- 祝福：每个名字从六条寄语中抽取一条，落款固定为“来自 Rosy Jane 的冬日来信”。
- 适配：桌面、常见手机竖屏与较矮的小屏手机都有单独的排版和镜头约束。

## 打开方式

直接打开 `index.html` 即可，也可以在本目录运行：

```powershell
python serve.py
```

然后访问 <http://127.0.0.1:4173/index.html>。

地址后加 `?to=名字` 可以预填收信人，例如 `http://127.0.0.1:4173/?to=小满`。仍需点击一次按钮，浏览器才允许播放音乐。

## 个性化

文案、署名和寄语池集中在 [`app.js`](app.js) 顶部的 `CONFIG`。如果更换发信人，同时替换 `index.html` 中开场部分的 `Rosy Jane` 即可。配色集中在 `styles.css` 顶部的 CSS 变量与 `app.js` 的 `COLORS`。

## 预览与验证

- `preview-intro.png`：桌面开场
- `preview-forming.png`：星尘汇聚中段
- `preview-desktop.png`：桌面点亮后
- `preview-mobile-intro.png`、`preview-mobile.png`：390 × 844 手机
- `preview-mobile-compact.png`：375 × 667 小屏手机

`tests/visual-check.mjs` 使用本机 Edge 无头模式实际输入名字、点击点亮并截图，同时检查空名字提示、拖动、音乐开关和重置。运行前需保证本地服务在 `4173` 端口：

```powershell
node tests/visual-check.mjs
```

页面是纯静态站点，把本目录内容放到任意静态托管即可公开访问；GitHub Pages、Cloudflare Pages 或 Vercel 都不需要构建命令。
