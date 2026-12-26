# 桌宠增强版 · Pet Enhanced

基于 [Aurabot 社区桌宠 1.1.0](https://github.com/aureth-labs/dsh-aurabot-qq-mods/tree/pet-v1.1.0/modules/pet) 的独立维护版，沿用模块 ID `pet`、原有客户端和数据目录。由 RookieApe-tao 和 Aurabot 贡献者开发的原版提供了动画、互动、聊天、语音和工作状态联动。

**当前为开发版，面向 Windows 版 DeepSeek Harness 和 Aurabot 1.3.4。** 已在 Windows 验证启停联动与本地连接，未验证 Aurabot V2。

## 随 DSH 启动

右键点击桌宠或它的托盘图标，勾选或取消**随 DSH 自动启动**。首次使用默认勾选。更改立即保存，不会开关当前窗口，也不会添加 Windows 开机启动项。

| 操作 | 预期效果 |
| --- | --- |
| 启动 DSH，Aurabot 和桌宠模块已启用 | 开关开启且客户端及 Electron 已就绪时启动一次 |
| 点 × 收到托盘，或最小化 DSH | 保持桌宠现状 |
| 在面板点「停止桌宠」或在桌宠菜单点「退出桌宠」 | 本次 DSH 运行期间保持停止，插件重载后仍有效 |
| 在「Aurabot → 表达 → 桌宠」手动启动 | 即使关闭自启也能打开，手动启动的桌宠同样跟随 DSH 退出 |
| 从托盘彻底退出 DSH | 客户端检测到主进程结束后退出，检测间隔约一秒 |

若自启已关闭且桌宠没显示，先用面板手动启动，再从右键菜单打开开关。手动执行 `electron main.js` 属于独立运行，没有 DSH 主进程信息。远端直连沿用原版流程。

本机客户端通过独立的 IPv4 回环端口连接，继续校验桌宠令牌。面板保留 DSH 原有认证，具体见 [接口说明](PET_MODULE_API.md)。如果提示客户端缺失或被修改，先备份改动，再按需生成客户端。自启不会自动安装 Electron 或覆盖手改的客户端。

## 开发、验证和更新

`dev` 用于开发。使用 Node.js 24 和 Git，无需先安装 Electron 即可运行自动化测试。

```powershell
node --test
```

面板集成测试需要带测试工具的 [Aurabot 1.3.4 源码](https://github.com/aureth-labs/dsh-aurabot/tree/v1.3.4)。未设置源码目录时，这部分测试会标记为跳过。要跑完整套件，可以在本仓库中执行以下命令。

```powershell
git clone --depth 1 --branch v1.3.4 https://github.com/aureth-labs/dsh-aurabot.git ../aurabot-v1.3.4-test
$env:AURABOT_ROOT = (Resolve-Path '../aurabot-v1.3.4-test').Path
node --test --test-timeout=30000
```

- **独立打包**。提交源码后运行 `node scripts/package.mjs`。脚本从当前提交中选取模块、客户端和许可文档，生成 `dist/Pet-Enhanced-v<版本>.zip` 与 SHA-256 校验文件，不安装、不上传。版本号以 `module.json` 和 `index.mjs` 为准，两个文件需同步。
- **版本管理**。增强版使用 Aurabot 自定义模块机制，独立分发，后续按需合并社区版更新。模块包内只有 `pet/`，不包含市场安装标记 `.aurabot-source.json`。不要把它直接覆盖到保留了该标记的市场模块文件夹中，也不要同时启用旧版 `dsh-pet-link`。
- **数据隔离**。将来切换版本前应先关闭桌宠及 DSH，单独备份原模块及数据。只替换 `modules/pet/` 代码目录，保留 `modules-data/pet/` 和原配置。回退时恢复之前的模块和对应的客户端版本。不要提交运行目录、令牌或面板生成的远端客户端包。

## 上游与许可

代码采用 [MIT 许可](LICENSE)。客户端设计和物理逻辑源于 [dsh-pet](https://github.com/PC2005-cloud/dsh-pet)，完整署名见 [第三方声明](THIRD-PARTY-NOTICES.md)。动画与小屋素材从[上游模块库](https://github.com/aureth-labs/dsh-aurabot-qq-mods)单独取得，适用 CC BY-NC-SA 4.0，未随本仓库分发。

## 语音对讲（1.1.0）

按一下热键开始听，说完再按一下发出去，她自己开口回答，声音从你的扬声器出来。没有通话窗、没有挂断按钮，桌宠只冒一条状态气泡（🎤 在听… / 🤔 在想… / 🔊 在说…）。

为什么是 toggle 而不是按住说话：Electron 的 `globalShortcut` 只有按键按下事件，拿不到抬起，所以按住说话和「静音多少秒断句」都做不了。第一下按下 = 开始录音，第二下按下 = 停止并发送，就是这个原因。

服务端一轮走完 `识别（ASR）→ 她本人思考（api.think）→ 语音合成（可选变声）→ 返回音频`，全程不经过 QQ。

### 面板设置

| 配置项 | 默认 | 说明 |
| --- | --- | --- |
| `voiceHotkey` | `Alt+Space` | 全局热键。留空 = 不启用；被别的程序占用时气泡提醒一次 |
| `callEngine` | `native` | 回答的声音：`native`（插件自带 edge 合成，失败退 Windows 自带语音，**不依赖豆包**）/ `sovits`（本地 GPT-SoVITS）/ `voice`（「语音」页接管，出你自己选了接管才碰） |
| `sovitsUrl` | `http://127.0.0.1:9880` | 仅 `callEngine=sovits` 使用；参考音频沿用「语音」页的 gptsovits 配置 |
| `callRvc` + `callRvcVoice` | 关 / 空 | TTS 出稿后用「翻唱」模块的音色再变一次声，说话唱歌同一个声音 |
| `callMaxChars` | `120` | 一次最多说多少字（口语要短，长了反而不像人） |
| `callAsrUrl` | `http://127.0.0.1:8000` | 备选识别服务（本地 faster-whisper，`POST /v1/audio/transcriptions`） |
| `callMicDeviceId` / `callSpeakerDeviceId` | 空 | 客户端枚举设备后上报，留空 = 系统默认 |
| `callTalkMode` | `toggle` | 固定 toggle，只此一档（原因见上） |

### 依赖的本地服务与降级行为

这一段是重点：**没有任何本地服务时，桌宠不会崩，只是没法对讲**。每一环都有明确降级与一句人话提示。

| 环节 | 依赖 | 缺失/不可用时的行为 |
| --- | --- | --- |
| 耳朵（识别） | 优先 DSH「语音输入」插件；退路是本地 faster-whisper（`callAsrUrl`） | **前置探活**：开录前先探一次（DSH provider 是否启用，或对 `callAsrUrl` 发 `GET /health`，2 秒超时）。不可用就直接返回 `{ok:false, error:'asr-not-ready', message:'本地识别 … 连不上，请在面板配 faster-whisper 或开 DSH 语音输入'}`，客户端弹气泡，**不会让你说完才告诉你没配**。通道通了但识别不出内容 → `asr-failed`（「没听清，再说一遍？」） |
| 嘴（合成） | `callEngine=native` 时用插件自带的 `voice/tts.js`（锁 edge 引擎）；`sovits` 用本地 GPT-SoVITS；`voice` 用「语音」模块 | `native` 失败自动退 Windows 自带语音，**全程不需要任何外部服务**；`sovits` 连不上 → 这一轮返回 `tts-failed`（「声音没合成出来，稍后再试」）并在模块日志里记原因；`voice` 模块没开 → `「语音」模块没开着，接管引擎不可用` |
| 变声（RVC） | 「翻唱」模块已就绪且已导入该音色 | 一律**降级为原声，不失败**：没装/没就绪 → `rvcNote:'翻唱模块没就绪，这一轮没变声（原声）'`；音色名对不上 → `rvcNote:'翻唱里没有音色「X」，这一轮没变声（原声）'`；转换抛错 → `rvcNote:'变声失败，用原声：…'` |
| 大脑 | `api.think` | 抛错或空回复 → `think-failed`（「她一时没想好怎么答，再说一遍？」） |

客户端侧同样四道保险，任何一步失败热键都能立刻再按：取麦 8 秒超时、录音 60 秒自动收口、网络请求 30 秒超时、播放 15 秒兜底。整轮结束（成功或失败）都会 `voice:done` 解锁热键，并有 70 秒活动看门狗兜底防渲染层卡死。

麦克风权限收窄到「只对隐藏录音窗、且只在录音期间放行」——不是对所有窗口常驻放行。

### 接口

模块 route 全路径精确匹配，逐条注册（不做前缀匹配）：

| 路由 | 说明 |
| --- | --- |
| `GET /aurabot/api/voice/talk/config` | 配置快照 + 实时 ASR 探活：`{ok, engine, rvc, rvcVoice, talkMode:'toggle', hotkey, micDeviceId, speakerDeviceId, asrReady, asrReason}` |
| `POST /aurabot/api/voice/talk` | 一轮对讲。上行 `{ audio: <base64 wav/webm> }`（`audioB64` 仅兜底读一次）；成功回 `{ok, heard, replyText, audioB64, mime, engine, ms, rvcNote?}`，失败回 `{ok:false, error, message}` |

两条都走 `x-pet-token` 鉴权。反代部署时把这两条加进放行清单即可（其余路径保持 404）。

### 从「打电话」升级

旧的「打电话」形态（`/client/call/*` 五条路由、通话状态机、挂断写记忆、通话窗）已整体删除，换成上面的单轮对讲。旧配置项 `callPttKey`（按住说话键）与 `callVadSilence`（静音断句阈值）随之移除——它们依赖按键抬起事件和 VAD，而这套实现拿不到抬起、也不做流式断句。面板上直接少了这两项，不会有残留项；其余 `call*` 配置项保留原名。

**升级后客户端文件有变化**（新增 `voice-talk.html` / `voice-talk.js`），面板「桌宠」卡会提示「插件里的客户端更新了」，点一次「重新生成客户端」并重启 Electron 才生效。

## 人物大小

配置项 `petScale`（0.5~2.0，默认 1）：整个桌宠窗口按比例缩放，物理和拖拽跟着一起变。面板「桌宠」卡的大小滑条改的就是这一项（1.0.3 起支持）。

1.0.3 还修了两个手感问题：拖动时按帧合并移动指令（高回报率鼠标不再卡顿），窗口跑出所有屏幕时 30 秒内自己回来。

**升级到 1.0.3 后客户端文件有变化**：面板「桌宠」卡会提示「插件里的客户端更新了」，点一次「重新生成客户端」并重启 Electron 才生效。

## 松手后落地

配置项 `petReleaseLand`（默认开，1.0.4 起支持）：开着时拖动松手会按甩出的速度抛出去、落回屏幕底部（带 Q 弹挤压）；关掉后松手停在哪就在哪，不抛也不落。面板「桌宠」卡的「松手后落地」开关改的就是这一项。

## 动作与自动移动

从 `1.1.0-enhanced.5` 起，散步中点播动作或出现说话动画，播完会继续踏步。停步后按当前工作状态恢复动画，完成、出错提示只播一次。手动拖动、开启专注模式或隐藏桌宠会中断自动移动。鼠标在角色身上停留约两秒触发摸摸，动作冷却为 30 秒。右键菜单中的「查看余额」只显示一项，宿主未接入时显示原因。

## 拖拽与甩抛

从 `1.1.0-enhanced.4` 起，左右拖动以角色轮廓为边界。透明留白可以移出屏幕，靠边松手和定时检查会保留这个位置。气泡在可见范围内排版。系统缩放和桌宠页面缩放不必相同。

从 `1.1.0-enhanced.3` 起，反弹和停稳使用相同的左右边界和底边，修正了落地最后一帧往上跳、贴边时横移的问题。

增强版 `1.1.0-enhanced.2` 修正了 Windows 分数缩放下连续拖动时窗口逐帧变宽、靠近右边缘时向左偏移的问题。移动时同时指定位置和目标尺寸。按住期间，自动散步会让出控制权。主进程按系统指针轨迹判断拖动和松手速度，落地挤压取触地前的速度。关闭「松手落地」时，气泡展开或收起会保留脚底位置。

右键菜单新增「查看余额」：显示 DeepSeek 账户的余额与已用金额（读本机已配置的 key，查不到时气泡提示；面板「查看余额开关」可隐藏该项）。

## 捏她

点住和拖动时人物略微压低到正常高度的 94%。原地按住 450 毫秒会触发一次「捏捏」和气泡，保留原版半高挤压。开始拖动后恢复轻压，松手后恢复原高。

## 重力 / 弹力 / 动作频率

面板「桌宠」卡三个新滑条（1.0.14 起）：

- **重力** `petGravity`（200~4000，默认 1400）：越小飘得越久，越大落得越快；
- **弹力** `petRestitution`（0.3~0.95，默认 0.78）：碰边反弹保留多少速度；
- **动作频率** `petAnimRate`（0.5~2，步进 0.1，默认 1）：挤压、待机轮播等节奏倍率，调大更活泼、调小更慵懒。

## 抓鼠标（默认关）

1.0.14 起「点击追鼠标」（`petClickChase`）与「晃鼠标勾引追」（`petTeaseChase`）**默认都关**——她不再抓主人的光标。想让她扑鼠标，在面板「桌宠」卡把对应开关打开（两个开关任意一个关着，AI 动作表和反应层都进不了 `chase_cursor`）。

## 远端直连（服务器部署）

插件跑在服务器（无桌面）上时，桌宠客户端可以在你自己的电脑上运行、直连服务器插件。

1. 面板「连接」页填**插件对外地址**（如 `https://bot.example.com`），点「验证并保存」；
2. 「桌宠」页点「下载客户端包」，解压到你自己的电脑；
3. 装好 Electron 后在解压目录运行 `npx electron main.js`。

同机部署（桌宠和插件在同一台电脑）**不用配任何东西**——留空即同机模式，行为与旧版完全一致。

### 安全须知（务必读）

- **必须用 https。** 明文 `http://` 的跨机访问**默认被直接阻断**（令牌与气泡内容在公网明文传输等于送人）。反向代理上请配置 TLS；仅内网自测才考虑打开 `allowInsecureRemote`。
- **面板接口默认只允许本机访问。** `/aurabot/api/panel/*` 是管理接口（能改配置、能下客户端包），公网上裸奔等于把管理权交出去。要用远端管理必须显式开 `security.panelRemoteAccess`（面板「安全防护」页），**并且**在反向代理层再加一道认证（Basic Auth / OAuth 等）。
- **反代只放行桌宠客户端实际调用的精确路径**，其余一律 404。

  ⚠ 注意路径：`pet` 属于核心的稳定路由（前缀为空），所以**没有** `/ext/pet/` 这一段——
  按 `/aurabot/api/ext/pet/*` 配 nginx 会全部 404。全部走 `x-pet-token`（素材走 query 参数 `token`），
  最小可用集合（不配客户端起不来）：

  | 路径 | 方法 | 用途 |
  | --- | --- | --- |
  | `/aurabot/api/events` | GET | 长轮询收事件（关闭响应缓冲，`proxy_read_timeout ≥ 60s`） |
  | `/aurabot/api/config` | GET | 拉配置与形象包视图 |
  | `/aurabot/api/asset/*` | GET | 素材动画 webm |

  按需追加（对应客户端功能，不用该功能可以不放行）：

  | 路径 | 方法 | 用途 |
  | --- | --- | --- |
  | `/aurabot/api/playback` | POST | 动画播放回执 |
  | `/aurabot/api/whisper` | POST | 碎碎念（主动搭话） |
  | `/aurabot/api/focus` | POST | 右键菜单切专注模式 |
  | `/aurabot/api/chat`、`/chat/history`、`/chat/state` | POST/GET | 对话框（聊天、历史、状态回执） |
  | `/aurabot/api/behavior`、`/behavior/env`、`/behavior/reaction`、`/behavior/icon/act` | POST | 行为大脑（下发、桌面窗口上报、反应回执、图标动作） |

  **不要图省事写 `/aurabot/api/*`**：那样会把 `douyin` / `heybox` / `group-admin` / `tophub` 等
  **没有 token** 的模块路由一起暴露到公网。

- **放在反向代理后面时，要填 `trustedProxy`。** 插件判断「请求从哪来」只看 TCP 连接的对端地址
  （`socket.remoteAddress`），因为 `X-Forwarded-For` 是客户端自己就能写的头。反代部署时
  连接对端永远是反代自己（如 `127.0.0.1`），不填 `trustedProxy` 的话所有用户都会被当成同机。
  填上反代地址（`127.0.0.1`=本机 nginx、`172.17.0.1`=容器网关，多个用逗号分隔）后，
  插件才会采信 `X-Forwarded-For` 的**最后一跳**作为真实来源（用于限速与明文判定）。
  留空 = 从不相信任何转发头（最安全，适合直连暴露或纯同机）。
  ⚠ 注意有两把 trustedProxy：本模块的 `ext.pet.trustedProxy`（管令牌限速与明文判定）和
  **核心的 `security.trustedProxy`**（管管理面访问闸，在面板「安全防护」页填）——
  反代部署时**两处都要填**，只填一处的话另一边的来源判定还是拿不到真实来源。
- **令牌**是长期 bearer，是跨机场景的唯一防线。泄露后用面板「轮换令牌」应急——旧令牌立即失效，再重新下载客户端包。可设 `tokenTtlDays` 让令牌定期过期（0 = 不过期，默认）。
- **令牌暴力尝试有限速**：同一来源 IP 连续 20 次失败后按指数退避封禁（最长 30 分钟）。
- 客户端包**不要外传**：里面内嵌了 `host.json`（含令牌）。
- `host.json` 与 `host-token` 在支持 POSIX 权限的平台上一律以 **0600** 写盘（仅属主可读写）。

nginx 反代要点：关闭响应缓冲（长轮询 25 秒不能被掐）、`proxy_read_timeout` 设到 60 秒以上、TLS 必须开。
