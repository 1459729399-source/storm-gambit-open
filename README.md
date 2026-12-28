# 暴雨弈局 · 开源历史版 v0.8.0

**随机备战与合成**　开局随机角色进入备战席，加入高难度羁绊禁用、满编演练和可用合成配方。 三名随机角色从备战席开始。点击「一键上阵」后再进入战斗。

[Windows 安装版（MSI）](https://github.com/1459729399-source/storm-gambit-open/releases/tag/v0.8.0) · [操作手册](docs/CONTROLS.md) · [当前开源版](https://github.com/1459729399-source/storm-gambit-open)

## 版本说明

此版本根据保留的 0.8.0 源码快照重新构建，保留对应版本的战斗、经营和界面逻辑。公开构建共用文字铭牌渲染器、静音回退和独立的开源版桌面打包配置。未附带原作插画、骨骼、录音或音乐。为避免旧进度相互覆盖，历史开源版使用按版本区分的本地存档键。此安装包也使用独立的安装目录、快捷方式和安装产品标识。

## 启动与验证

使用 Node.js 24 和 npm。请在当前版本目录下运行以下命令。

```sh
npm ci --ignore-scripts
npm run verify
npm run dev
```

浏览器访问终端打印的本地地址。也可在构建后执行 `npm run test:smoke` 验证开局、战斗和读档。Windows 默认使用 Edge，其他平台可先运行 `npx playwright install chromium`。

运行 `npm run installer` 可在 Windows x64 上生成 MSI，需要 PowerShell 7 和支持 WiX 5 的 .NET 环境。 首次打包会获取固定版本的 Electron。请在全新检出的源码目录中打包，避免带入本地素材。

## 许可

自研代码按 [GPL-3.0-or-later](LICENSE) 发布，外部素材与第三方软件各自保留相应权利。请阅读 [版权与使用声明](NOTICE.md)。
