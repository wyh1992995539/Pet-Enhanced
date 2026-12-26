import { execFile } from 'node:child_process'
import { win32 } from 'node:path'

// 余额密钥只由宿主使用，不让 Electron、安装脚本或进程检测命令继承。
export function petChildEnv(source = process.env) {
  const env = { ...source }
  for (const key of Object.keys(env)) if (key.toUpperCase() === 'DEEPSEEK_API_KEY') delete env[key]
  return env
}

// DSH 桌面版可能直接载入插件，也可能在 Electron 的 Node 子进程中载入。
// 普通 Node、测试进程及其他 Electron 宿主都不应启动本机桌宠。
export function desktopPid(runtime = process) {
  if (runtime.platform !== 'win32' ||
      win32.basename(runtime.execPath).toLowerCase() !== 'deepseek harness.exe') return null
  const pid = runtime.type === 'browser' ? runtime.pid : runtime.ppid
  return Number.isSafeInteger(pid) && pid > 0 && pid <= 0x7fffffff ? pid : null
}

// 同一次 DSH 运行期间，即使重载插件，手动停止也应持续有效。
// 只在本机启动时查一次主进程创建时间，避免 Windows 重用 PID 时沿用旧的停止记录。
export function desktopSession(pid, run = execFile) {
  if (!Number.isSafeInteger(pid) || pid < 1 || pid > 0x7fffffff) throw new TypeError('Invalid desktop PID')
  const ps = win32.join(process.env.SystemRoot || 'C:\\Windows',
    'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  return new Promise((resolve) => {
    run(ps, ['-NoProfile', '-NonInteractive', '-Command',
      `(Get-Process -Id ${pid} -ErrorAction Stop).StartTime.ToUniversalTime().Ticks`],
    { windowsHide: true, timeout: 4000, maxBuffer: 4096, env: petChildEnv() }, (err, stdout) => {
      const ticks = String(stdout).trim()
      resolve({ pid, session: pid + '-' + (!err && /^\d{1,20}$/.test(ticks) ? ticks : '0') })
    })
  })
}
