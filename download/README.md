# 白帆湾 · Windows 安装指南

**[下载桌宠模块 ZIP](https://github.com/wyh1992995539/Pet-Enhanced/raw/refs/heads/download-v1.1.0-enhanced.27/download/Pet-Enhanced-v1.1.0-enhanced.27.zip)** · [SHA-256](Pet-Enhanced-v1.1.0-enhanced.27.zip.sha256) · [对应源码](https://github.com/wyh1992995539/Pet-Enhanced/tree/14d29138b8c6945d9e1527c966e9fd75fb0c4ccf)

适用于 Windows 桌面版 DeepSeek Harness 和 Aurabot 1.3.4。三维小屋需要 WebGL 2。Aurabot V2 尚未测试。请下载上面单独的模块包，GitHub 绿色 Code 按钮下载的是整个源码仓库。

## 在另一台电脑安装

1. 在目标电脑安装并启动一次 DSH 和 Aurabot，确认插件可以打开。若已有桌宠，先停止桌宠并备份原模块、配置和数据。完全退出 DSH，留意托盘。
2. 解压模块 ZIP，将里面的 `pet` 文件夹放到 Aurabot 数据目录的 `modules` 下。默认路径为 `%USERPROFILE%\.dsh\plugins-data\aurabot\modules\pet\module.json`。已有同名模块时，先把旧目录移到 `modules` 之外备份，避免混入旧文件或市场标记。保留 `modules-data`。旧版 `dsh-pet-link` 请停用。
3. 打开 DSH，在 Aurabot 中启用桌宠。到「表达 → 桌宠」选择「下载 / 生成客户端」或「重新生成客户端」，按需安装 Electron，再启动桌宠。首次使用可能需要联网下载桌面形象包。
4. 右键桌宠选「回小屋」。点客厅推拉门去海边，在栈桥按 **1** 看全景。点「更多 → 坐秋千」体验花园，再点「睡觉」看她上楼。

## 造型与对话

包内已有可用的三维角色。若你有权使用已适配的个人造型，可在自己的电脑之间私下复制 `%USERPROFILE%\.dsh\plugins-data\aurabot\modules-data\pet\whale-local-25.glb`，在另一台电脑的同一相对位置放好后重新进屋。小屋只接受匹配的文件，缺少或校验不通过时使用内置造型。

安装包不含个人模型、桌面素材包、账号、令牌、聊天记录和记忆。对话、记忆和语音使用目标电脑自己的 Aurabot 配置。请勿将整个个人数据目录上传到仓库。

## 版本与许可

版本为 `1.1.0-enhanced.27`。在下载目录运行 `Get-FileHash .\Pet-Enhanced-v1.1.0-enhanced.27.zip -Algorithm SHA256`，与上方校验文件比较。

模块保留 [MIT 许可](../LICENSE) 和 [第三方声明](../THIRD-PARTY-NOTICES.md)。内置角色及其视觉改编按 CC BY-NC-SA 4.0 分发，详见[角色署名](../pet-client/loft-art.md)。
