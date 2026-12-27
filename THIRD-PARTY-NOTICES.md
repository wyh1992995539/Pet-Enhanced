# 第三方声明

## PetRound 字体（SIL Open Font License 1.1）

`pet-client/PetRound.woff2` 从 [ChillType 的寒蝉全圆体 3.0](https://github.com/Warren2060/ChillRound) 提取常用简体字、语气词、标点和西文，转换格式并更名，用于文字聊天、语音对讲和碎碎念。保留了原字形和原作者信息，完整的[字体许可](https://github.com/Warren2060/ChillRound/blob/main/LICENSE)存放在字体的 name 表第 13 项中。字体单独按 SIL OFL 1.1 分发。

© 2023 ChillType, with Reserved Font Name 'ChillRoundF' 'ChillRoundM'.
Copyright (C) 2010 MOTOYA CO., LTD.

## dsh-pet —— 桌宠（代码，MIT）

- 仓库：<https://github.com/PC2005-cloud/dsh-pet>
- npm：<https://www.npmjs.com/package/dsh-pet>
- 作者：PC2005-cloud
- 许可：MIT（Copyright (c) 2026 PC2005-cloud）

**桌宠模块（模块 id `pet`，含 `src/modules/pet/` 与桌面 Electron 客户端）不是本项目自研**，
它的设计、客户端形态与物理逻辑来自 dsh-pet。本项目的移植 / 参考范围：

| 位置 | 来源 | 说明 |
|---|---|---|
| `src/modules/pet/pet-client/physics.js` | `src/shared/physics/{spring,throw,release,squash,constants}.ts` | 去 TypeScript 化的 JS 单文件移植（弹簧跟手、软钳速、抛掷重力与反弹、松手初速、落地挤压） |
| `src/modules/pet/pet-client/main.js` | 主进程窗口/托盘/右键菜单 | 透明置顶窗、右键菜单（工具项 + 动作分类级联）、回到初始位置、托盘与单实例、长轮询与气泡流程的形态参考 |
| `src/modules/pet/pet-client/index.html` | 渲染页 | 透明窗口渲染、动画池/权重/事件驱动的播放形态参考 |
| `src/modules/pet/index.js` | pet pack 约定 | pack 目录约定、`animations`/`weights`/`events`/`physics` 配置形状、工作状态六档与碎碎念动画的中文命名约定 |
| `docs/PET_MODULE_API.md` | 文档 | 上述约定的接口文档（重写，不是原文） |

**未移植**：余额钱包、协议 / state 计数器长轮询、多宠物同屏、浏览器内 Web 版渲染——
Aurabot 只做单只宠物 + Electron 桌面客户端。

### MIT 许可原文（dsh-pet）

```text
MIT License

Copyright (c) 2026 PC2005-cloud

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## dsh-pet-home「大肥鱼的家」—— 小屋（代码 MIT；素材 CC BY-NC-SA 4.0 禁商用）

- 仓库：<https://github.com/zizic04/dsh-pet-home>（`home` 分支，dsh-pet 的二创）
- 原版（必附）：<https://github.com/PC2005-cloud/dsh-pet>

**小屋功能（`pet-client/house.html`、`pet-client/house.js` 与服务端 `/house/*` 路由）的移植 / 参考范围：**

| 位置 | 来源 | 说明 |
|---|---|---|
| `pet-client/house.html` / `house.js` | `runtime/electron-helper/room.html` / `room.js` | 复式小屋场景渲染：世界坐标 1672×941、路网 BFS 走路、上下楼镜头切换、姿势帧轮播/呼吸/补丁、日夜双层、状态机与拖放出屋（去多宠/换装/音效/小游戏，单宠化） |
| `pet-client/main.js` 小屋段 | `runtime/electron-helper/main/room.js` | 第二窗生命周期与「入屋/出屋」交接（隐藏桌面窗、光标处出屋） |
| 运行素材（数据目录 `house/`） | `dsh-pet/assets/pic/house/` | 房间日夜底图、姿势帧、栏杆/楼梯前景、manifest.json 坐标清单。**素材不进本仓库**，随数据目录分发，仅限本机自用 |

**许可约束**：代码 MIT；素材（房间图 / 姿势帧 / 人物形象衍生图）为「大肥鱼」CC BY-NC-SA 4.0
衍生，**禁止任何形式商用**；公开发布须附原仓库与本仓库链接并保持相同方式共享。
本机当前为自用部署，不构成公开发布。

## 三维小屋与角色

以用户提供的桌宠截图及同款本机动作作为造型参考。原版形象来自 [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet)，
复式屋和活动布局参考 [zizic04/dsh-pet-home 的 home 分支](https://github.com/zizic04/dsh-pet-home/tree/home)。
角色采用 [PekolandBBQ 的大肥鱼 Q 版模型 v1.0.2](https://github.com/PekolandBBQ/Deepseek-Dafeiyu-Chibi-3D-Model/tree/v1.0.2)，[上游署名与许可](https://github.com/PekolandBBQ/Deepseek-Dafeiyu-Chibi-3D-Model/blob/v1.0.2/THIRD_PARTY_NOTICES.md)。原型「溟月」由[上善无形](https://space.bilibili.com/4456176)创作，[ZipZipPipe](https://space.bilibili.com/4168597) 设计女仆鲸鱼娘。原作参考 shenshen 桌宠 4.2.1（merzlin）及维护者提供的转身参考，后者作者未确认。围裙上的 DeepSeek 标志及商标权归相应权利人，遵循[品牌规范](https://github.com/deepseek-ai/awesome-deepseek-integration/blob/main/docs/_logo%20svg/guidelines.md)。

本地以女仆装 GLB 的骨架、服装和动作作为改编基础。上游原件 SHA-256 为 `54f8e2b295f8a0998ae42ff8b1a1e13632ec24f715d1aba284461570eb1634ab`。本版在 Blender 4.5.9 LTS 中重建头型、五官、发束、发饰、尾鳍与鞋袜，调整服装和道具，增加八个随动关节、眼睑和口型形态键。另按左右转身的轮廓修改侧发、虹膜、后发与双叶尾鳍。重新雕刻连续外卷、发沟与贴颊发梢，调整下巴和两侧眼眶、加宽尾鳍。小屋中根据坐卧和上下楼动态调整尾鳍与外卷。参考用户提供的三视图以及[路易不动发布的转身视频](https://www.bilibili.com/video/BV1weYR65EWR/)估算拍摄方向。未引入视频画面、音频或上游的程序代码。

enhanced.25 继续调整内置模型的眼睑、虹膜、嘴部、刘海和长卷发，重做围裙上的鲸鱼、鞋扣和裙边。改编后 GLB 的 SHA-256 为 `dc9872bc8c48ceaacfcfe60ffd72bb81858897f57c8bb3cf50fabd6bbc2e69f1`。程序用 gzip 无损嵌入 `loft-maid-data.mjs`。运行时由小屋单独计算角色的行走、坐卧、表情及抓握。角色及视觉改编继续按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 署名、非商业性使用和相同方式共享。

另可在本机加载单独绑定的个人造型，来源为[路易不动分享的展示模型](https://www.bilibili.com/video/BV1weYR65EWR/)。原模型与其本机适配文件均不随模块分发。分享目录未附开放许可，上述 CC BY-NC-SA 4.0 声明仅适用于各自的原作及授权改编部分。

小屋由本项目建模，未打入原版 WebM、底图和姿势帧。
仅使用本包内置角色与场景生成的衍生视觉作品，包括导出的模型、画面及演示，按
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 署名、非商业性使用和相同方式共享。
程序代码遵循 MIT 许可。请同时保留上述署名及本文件中的第三方许可。

## three.js r180

[three.js](https://github.com/mrdoob/three.js/tree/r180) 的核心渲染功能及 GLTFLoader、Reflector、RoundedBoxGeometry、BufferGeometryUtils 等附加模块在本地按需打包到 `pet-client/loft-engine.mjs`。

```text
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```
