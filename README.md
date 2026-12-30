# 大鱼吃小鱼

[进入珊瑚海](https://ghio.remixjc.cn/FishtoFish/) · [游戏中心](https://ghio.remixjc.cn/games-nav/)

![大鱼吃小鱼开场画面](public/cover.webp)

从一条小丑鱼开始。吃掉比你小的鱼，避开头顶有红色三角的捕食者。红色虚线预告鲨鱼即将突袭，可以提前离开，也可以冲刺穿过去。

- **电脑**　移动鼠标、方向键或 WASD 控制方向。点击海面或按空格冲刺。Esc 或 P 暂停，Esc 继续。
- **触屏**　按住海面任意位置拖动，用另一根手指点右下角冲刺。
- **进化**　2 至 6 级每次从三种能力中选一项。连续进食最高可获得 10 倍得分。
- **终局**　升至 7 级后，在 12 秒内追上金甲鲨。超时会退回 6 级并保留 65% 成长进度。
- **记录**　最高分、鱼类图鉴和音效偏好保存在当前浏览器。禁用本地存储时仍可游玩。

## 开发

使用 Node.js 24、Vite、TypeScript、Phaser 3。美术由 Krill GPT Image 2.6 生成，切图和透明边缘处理后转为 WebP。音效由 Web Audio 实时合成。

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

`src/world.ts` 以固定时间步长处理游戏规则，`src/scene.ts` 负责渲染，`src/controls.ts` 统一键鼠与触控输入，`src/main.ts` 管理菜单、状态栏及本地记录。参见[设计说明](docs/design-spec.md)。

推送到 main 后，GitHub Actions 运行测试和构建，将 dist 发布至 GitHub Pages。
