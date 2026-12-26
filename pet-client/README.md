# Pet Enhanced 桌宠客户端

客户端随桌宠模块从 `pet-client/` 生成到 `modules-data/pet/app/`。Electron 需要单独安装。

## 使用 DSH 桌面版

在 **Aurabot → 表达 → 桌宠** 生成客户端、安装 Electron 后，点击「启动桌宠」。如果已安装，可以直接使用。右键桌宠或托盘图标，可以切换「随 DSH 自动启动」，默认开启。开关仅影响下一次启动。关闭自启后仍能从面板手动启动。

点 × 将 DSH 收到托盘时，桌宠继续运行。彻底退出 DSH 时，同一会话内由面板或自启打开的桌宠都会退出。主动选择「退出桌宠」后，本次 DSH 会话将保持停止。

## 独立运行

调试或远端部署时可以在已安装 Electron 的客户端目录执行 `npx electron main.js`。这种启动方式不跟随 DSH，菜单也不会显示自启开关。

## 三维小屋

右键桌宠选「回小屋」，进入同一客户端内的本机网页。点「回桌面」、关闭窗口或把角色拖出窗口即可回到桌面。进出小屋会转交未发送的文字草稿。

| 操作 | 效果 |
| --- | --- |
| 点地板、点家具 | 绕开家具步行，走到沙发、茶几、餐桌、电脑、厨房和窗边等位置 |
| 按住角色拖动 | 放在本层空地或家具附近。拖动期间按 Esc 可取消 |
| 左上角楼层按钮、点楼梯 | 沿楼梯去另一层。点床脚看手机，点床头睡觉 |
| 单击角色、点「对话」、按 Enter | 打开输入区。Enter 发送，Shift + Enter 换行，Esc 收起 |
| 鼠标左键拖动空白处、右键拖动、滚轮 | 旋转、平移、缩放。按 1、2、3、4 依次切换全景、跟随、特写和俯视 |
| R、H | 重置为全景、切换界面显示 |
| 右上角「自主活动」 | 自行选取活动。手动安排和交谈优先，暂停后仍能手动控制 |

「去吃饭」「坐在沙发上」「去睡觉吧」等明确短句在本机接单时即可触发。模型回复到达后不会把她拉回上一个指令。普通对话和桌宠沿用同一条 /chat 路径。历史只用于界面显示。专注、语音占用、关闭词和对话开关仍生效。小屋不另存聊天记录，渲染页拿不到桌宠令牌。

在设置中选择日景、夜景或跟随本机时间。精细模式包含镜面、地板倒影和景深，轻量模式适合低功耗设备。可在启动客户端前设置环境变量 `AURABOT_PET_GPU=high` 请求高性能显卡。系统和驱动决定实际使用的设备。若需始终进入原二维小屋，设置 `AURABOT_PET_HOUSE=classic`，并保留原小屋素材。

### 开发构建

正常运行直接读取本地 `loft-engine.mjs`。只有更新渲染库时才需要重建。在仓库根目录执行以下命令，依赖留在独立的开发目录中。

```powershell
npm install --prefix ../loft-deps --ignore-scripts --no-save --no-audit --no-fund three@0.180.0 esbuild@0.25.11
node scripts/build-loft.mjs ../loft-deps
```

`loft-state.cjs` 列出部署文件。更改文件名时同步检查客户端生成、更新及打包。程序生成的三维形象与场景适用 CC BY-NC-SA 4.0，详见模块的第三方声明。

## 它怎么连上插件

- 客户端读取上一级目录的 `host.json`，连接失败会重读。Windows 桌面同机模式使用桌宠自己的 `127.0.0.1` 端口，远端模式使用配置的服务地址。
- 请求使用 `x-pet-token` 验证身份。媒体 URL 也可能含令牌，请勿分享 `host.json`、含令牌的 URL 或远端客户端包。
- 客户端通过 HTTP 长轮询获取事件，不监听任何端口。

## 窗口行为

置顶、透明无边框、JS 拖拽（按住小鲸鱼拖动，松手时按甩出速度抛物线飞行 + 边界反弹 + Q 弹挤压，
物理逻辑在 `physics.js`，纯函数、来自 dsh-pet 的 MIT 物理模块移植）、托盘退出、单实例锁；
专注模式（focus.json）开启时收起气泡且不再弹主动气泡。

## 动画与形象包（可选）

- 没有任何动画素材时显示静态小鲸鱼 + 文字气泡，一切功能照常。
- 想要动画：把 `.webm`（VP9 透明通道，640×360 左右）放到
  `<数据目录>/modules-data/pet/packs/<包名>-animation/`，可选配同名 `<包名>-config.json`
  指定动画池与权重（详见 docs/PET_MODULE_API.md 的 pack 约定）。默认找 `default` 包。
- 客户端从 `GET /asset/<包>/<文件>.webm?token=` 拉素材播（idle 池轮播、说话从 speak 池抽、
  事件可带 `anim` 点播，播完回 idle）。
- **原版素材版权（重要）**：原版动画素材（如 dsh-pet 的「大肥鱼」）是 CC BY-NC-SA 4.0 +
  禁止商用，**不随本插件分发，用户自备**；引用 dsh-pet Release 素材请遵守其署名与非商用条款，
  自制素材可参考 dsh-pet 的 MAKE-YOUR-OWN-PET 配方。

## 手动测试气泡（可带动画点播）

```powershell
$h = (Get-Content ..\host.json | ConvertFrom-Json)
Invoke-RestMethod -Method Post -Uri "$($h.baseUrl)$($h.api)/bubble" `
  -Headers @{ 'x-pet-token' = $h.token } -ContentType 'application/json' `
  -Body '{"text":"测试气泡","force":true,"anim":"wave"}'
```
