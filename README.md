# 暴雨弈局 · Storm Gambit Open

**[下载 Windows x64 安装包 · v0.8.3](https://github.com/1459729399-source/storm-gambit-open/releases/download/v0.8.3/StormGambitOpen-0.8.3-x64.msi)** · [版本索引与免安装包](docs/RELEASES.md) · [GitHub Releases](https://github.com/1459729399-source/storm-gambit-open/releases)

单人策略卡牌游戏。用金币招募角色，把主力放在前线组成牌库，安排幕后成员提供支援，再用合卡、装备和羁绊打过五个章节。第 25 波获胜后可以继续挑战无尽模式。

**安装后即可离线游玩。** 开源版有 60 个可招募角色、18 条羁绊、20 档逐级解锁难度、满编演练和本地存读档。角色和卡面使用文字铭牌，战斗保留程序特效。默认静音，不需要下载其他游戏的资源。

[操作手册](docs/CONTROLS.md) · [本地素材接口](docs/MEDIA.md) · [版权与使用声明](NOTICE.md) · [GPL-3.0-or-later](LICENSE)

## v0.8.3 更新

- **阵容扩展**　新加入 16 人，单羁绊和双羁绊各 8 人。可在备战时直接换下前线或幕后成员，空队且金币不足时有应急上阵选项。
- **名人卡图鉴**　标题页可查看全部 32 张名人卡和 11 页玩法指南。名人卡显示编号、类别和品阶，4 道领队律令和 8 张特殊手牌使用各自的文字标识。
- **金币收支**　点备战余额或战后的「金币收益」可查看每一战的收入、开支和重试记录。角色详情显示出售价格的计算方式，碰牌赠卡和应急支援的免费份数不计入售价。
- **战斗与无尽**　调整商店、后期升级费用、首回合减伤和三星五费的登场顺序。退出旧客户端再升级，可继续使用开源版 0.8.2 的自动进度、手动存档和难度记录。

## v0.8.2 更新

- **全难度开关**　打开「启程准备」，点击右上角的「开发者 · 解锁全难度」。可直接选择全部 20 档，再点一次恢复逐档解锁。设置保存在本机，跳级成绩单独记录。
- **手牌与仪式**　手牌顶部显示三格星位，底部显示算力和类别。「克制」随目标更新。激情满时，左侧出现可点击的拱形仪式牌。普通牌的数字键顺序保持不变。
- **合卡动效**　移牌合成时，两张牌先靠拢再升阶。可在设置中减少动态效果。开源版继续用文字铭牌区分技能和角色。

## 从源码启动浏览器版

使用 Node.js 24 和 npm。在项目根目录运行以下命令。

```sh
git clone https://github.com/1459729399-source/storm-gambit-open.git
cd storm-gambit-open
npm ci --ignore-scripts
npm run dev
```

在浏览器打开终端打印的本地地址。选择「开始弈局」，确认第一档难度和一条律令。三名随机角色会先进入备战席。点击「一键上阵」，再点「开始战斗」。第一局可以开启托管，也可以手动选择攻击目标。

游戏存档保存在当前浏览器的本地存储。换设备、换浏览器或更换访问端口都会使用不同的存储空间。开源版与其他版本使用不同的存档键。

## 测试和构建

| 命令 | 用途 |
| --- | --- |
| `npm test` | 检查战斗、抽牌、经营、羁绊、存档、难度和演出时间线 |
| `npm run verify` | 检查公开文件范围，运行测试、类型检查和生产构建 |
| `npm run preview` | 通过本地服务器试玩已构建的 `dist/` |
| `npm run test:smoke` | 验证首屏、开局、上阵和战斗，并检查加载错误 |
| `npm run test:card-hand` | 检查五张仪式牌与满手牌同屏、选敌、合卡和临时升阶 |
| `npm run test:ladder` | 检查开发者开关、20 档正常解锁、通关奖杯与风眼印记 |
| `npm run test:fame` | 检查 32 张名人卡、选秀和持有栏 |
| `npm run test:accounts` | 检查逐战收支、重试和旧记录 |
| `npm run test:guide` | 检查 11 页引导和不同窗口尺寸 |
| `npm run test:roster-layout` | 检查 60 个角色的详情和装备售价 |
| `npm run test:coach` | 验证满员换位和应急上阵 |
| `npm run test:endless` | 验证无尽模式和登场顺序 |
| `npm run test:campaign` | 通过界面完成固定种子战役，检查存档和无尽模式 |
| `npm run balance` | 运行各档难度的固定策略模拟 |

浏览器测试需要先执行 `npm run build`。Windows 默认使用 Microsoft Edge。其他平台可先执行 `npx playwright install chromium`。可用环境变量 `STORM_BROWSER` 指定已安装的 Playwright 浏览器通道。

### Windows 客户端

在 Windows x64 环境中，执行 `npm run package` 生成独立的 Electron 客户端，再执行 `npm run desktop` 启动。首次打包需要联网获取对应版本的 Electron。运行 `npm run installer` 可构建 MSI，还需要 PowerShell 7 及可运行 WiX 5 的 .NET 环境。构建脚本会校验固定版本的 WiX 工具包。

发布自行构建的客户端时，请同时提供与该构建对应的源代码及必要的构建材料，保留许可证和第三方声明。不要把未获准分发的本地文件混入发行包。

## 源码导览

| 目录 | 适合从这里开始的工作 |
| --- | --- |
| [src/engine](src/engine) | 修改招募、商店、布阵、战斗结算、难度和存档 |
| [src/data](src/data) | 调整角色属性、技能倍率、物品和羁绊 |
| [src/ui](src/ui) | 修改 React 界面、拖拽和键盘操作 |
| [src/stage](src/stage) | 查看 PixiJS 舞台、技能特效及动画时间线 |
| [tests](tests) | 用固定种子重现问题，增加回归测试 |
| [desktop](desktop) · [installer](installer) | 查看桌面外壳和 Windows 安装逻辑 |

## 许可与贡献

欢迎通过 [Issues](https://github.com/1459729399-source/storm-gambit-open/issues) 报告问题。请提供游戏版本、难度、波次和复现步骤。提交改动前请运行 `npm run verify`，并确认没有携带个人路径、密钥、存档或未获准公开的素材。

本项目由玩家独立维护，开源代码采用 **GPL-3.0-or-later**，详见 [LICENSE](LICENSE) 和 [NOTICE.md](NOTICE.md)。第三方素材、商标与运行库保留各自权利。项目不会在启动时远程拉取原作素材。

*Storm Gambit Open is a single-player, turn-based strategy card game. The Chinese interface uses text labels and procedural effects. The default build requires no external game assets.*
