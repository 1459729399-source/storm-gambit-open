# 本地素材接口

开源版不需要素材包。默认渲染器在 [scene.ts](../src/stage/scene.ts) 中使用 PixiJS 排列文字铭牌，角色属性与 [技能倍率](../src/data/spells.ts) 由规则层提供。加入本地图片不会改变结算。

## 加入自有素材

在 `public/` 下按需添加下列文件，重新启动开发服务器或重新构建。文件名区分大小写。`id` 对应 [角色表](../src/data/roster.json) 的数字编号。以下路径均相对 `public/`。

| 位置 | 用途 |
| --- | --- |
| `art/{id}-face.webp` | 头像和商店预览 |
| `art/{id}-art.webp`、`art/{id}-alt-art.webp` | 详情页的初始和晋升造型 |
| `art/{id}.webp`、`art/{id}-alt.webp` | 备战与战斗中的静态形象 |
| `skills/` | 调用 [skillFile](../src/data/skillArt.ts) 获取三个技能槽位的 PNG 文件名 |
| `props/edict-1.webp` 至 `props/edict-4.webp` | 各律令的横幅，未配置时使用罗马数字 |
| `props/currency.png` 和 `props/ticket.png` | 金币与免费刷新券 |
| `props/{code}.png` | 道具图标，编号来自 [rules.ts](../src/data/rules.ts) |
| `affinity/` | [羁绊图标](../src/data/traitArt.ts) 与 [属性、类别及星级图标](../src/ui/Parts.tsx) |
| `realms/{id}.png` | 五费角色的仪式背景 |
| `sounds/{key}.mp3` | [音效](../src/stage/soundtrack.ts)、[配乐](../src/data/score.json) 及环境声 |
| `voices/` | 自有角色语音，按下方说明配置 |

以编号 3023 为例，添加 `public/art/3023-face.webp` 后，头像会读取这个文件。其他未配置的位置继续显示文字。音频未配置时不会初始化声音播放。使用配乐或环境循环音时，请按实际素材长度检查循环点和淡入淡出时长。

## 角色配音

将自有录音放入 `public/voices/`，在本地编辑 `src/data/voices.json`。每个编号下的四组条目依次用于第一技能、第二技能、仪式和选敌。空数组表示静音。下方示例只配置第一技能。

```json
{
  "3023": [
    [{ "out": "demo.mp3", "gain": 0.9 }],
    [],
    [],
    []
  ]
}
```

仓库中的语音清单应保持为空。请在提交前确认 `git diff --cached` 中没有本地录音信息。对接骨骼动画时，可参考 [rigScene.ts](../src/stage/rigScene.ts) 和 [software.ts](../src/stage/software.ts)。它们是可选的适配源码，不在默认构建或类型检查范围内。接入时还需准备有权使用的骨骼、图集、动画配置、运行库并核对许可。

## 打包前检查

`public/` 中的本地文件会被 Vite 复制到构建目录，即使 Git 忽略它们。发行时建议从全新克隆开始，检查 `dist/` 内的实际文件。只加入有权按对应方式发布的内容。[版权与使用声明](../NOTICE.md) 说明了代码与外部素材的许可范围。
