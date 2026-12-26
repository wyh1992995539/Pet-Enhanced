# Pet Enhanced 桌宠客户端

客户端随桌宠模块从 `pet-client/` 生成到 `modules-data/pet/app/`。Electron 需要单独安装。

## 使用 DSH 桌面版

在 **Aurabot → 表达 → 桌宠** 生成客户端、安装 Electron 后，点击「启动桌宠」。如果已安装，可以直接使用。右键桌宠或托盘图标，可以切换「随 DSH 自动启动」，默认开启。开关仅影响下一次启动。关闭自启后仍能从面板手动启动。

点 × 将 DSH 收到托盘时，桌宠继续运行。彻底退出 DSH 时，同一会话内由面板或自启打开的桌宠都会退出。主动选择「退出桌宠」后，本次 DSH 会话将保持停止。

## 独立运行

调试或远端部署时可以在已安装 Electron 的客户端目录执行 `npx electron main.js`。这种启动方式不跟随 DSH，菜单也不会显示自启开关。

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
- **素材版权（重要）**：宠物形象素材（如 dsh-pet 的「大肥鱼」）是 CC BY-NC-SA 4.0 +
  禁止商用，**不随本插件分发，用户自备**；引用 dsh-pet Release 素材请遵守其署名与非商用条款，
  自制素材可参考 dsh-pet 的 MAKE-YOUR-OWN-PET 配方。

## 手动测试气泡（可带动画点播）

```powershell
$h = (Get-Content ..\host.json | ConvertFrom-Json)
Invoke-RestMethod -Method Post -Uri "$($h.baseUrl)$($h.api)/bubble" `
  -Headers @{ 'x-pet-token' = $h.token } -ContentType 'application/json' `
  -Body '{"text":"测试气泡","force":true,"anim":"wave"}'
```
