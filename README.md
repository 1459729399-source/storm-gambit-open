# 暴雨弈局 · 开源历史版 v0.6.1

**选敌与手动存档**　可以为指向性技能选择目标，支持商店锁定、激情上限和手动存读档。 开局三名角色已在前线。确认启程后可直接开始战斗。

[Windows 免安装版（ZIP）](https://github.com/1459729399-source/storm-gambit-open/releases/tag/v0.6.1) · [操作手册](docs/CONTROLS.md) · [当前开源版](https://github.com/1459729399-source/storm-gambit-open)

## 版本说明

此版本根据保留的 0.6.1 源码快照重新构建，保留对应版本的战斗、经营和界面逻辑。公开构建共用文字铭牌渲染器、静音回退和独立的开源版桌面打包配置。未附带原作插画、骨骼、录音或音乐。快照缺少网页入口、桌面外壳及部分构建配置，已沿用开源版的对应文件。为避免旧进度相互覆盖，历史开源版使用按版本区分的本地存档键。

## 启动与验证

使用 Node.js 24 和 npm。请在当前版本目录下运行以下命令。

```sh
npm ci --ignore-scripts
npm run verify
npm run dev
```

浏览器访问终端打印的本地地址。也可在构建后执行 `npm run test:smoke` 验证开局、战斗和读档。Windows 默认使用 Edge，其他平台可先运行 `npx playwright install chromium`。

在 Windows x64 上运行 `npm run package`，再使用 PowerShell 7 执行 `pwsh -NoProfile -File tools/release.ps1`，可构建免安装 ZIP。 首次打包会获取固定版本的 Electron。请在全新检出的源码目录中打包，避免带入本地素材。

## 许可

自研代码按 [GPL-3.0-or-later](LICENSE) 发布，外部素材与第三方软件各自保留相应权利。请阅读 [版权与使用声明](NOTICE.md)。
