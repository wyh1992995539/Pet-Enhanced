// 面板集成测试依赖 Aurabot 的源码仓库和其中的 fake DSH、mock OneBot。
// 只在未指定仓库时跳过。显式指定的仓库若缺文件，导入失败应让测试报错。
import { mock, test } from 'node:test'
import childProcess from 'node:child_process'
import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { Socket } from 'node:net'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const PLUGIN = process.env.AURABOT_ROOT || process.env.AURABOT_PLUGIN_DIR
export const fromPlugin = (path) => import(pathToFileURL(join(PLUGIN, path)).href)
export const panelTest = (name, fn) => test(name, {
  skip: !PLUGIN && '需要设置 AURABOT_ROOT 指向包含 test/helpers 的 Aurabot V1 源码仓库',
}, fn)

export async function installPet(dataDir, selfId) {
  for (const key of ['USERPROFILE', 'PUBLIC', 'HOME', 'APPDATA', 'LOCALAPPDATA']) {
    process.env[key] = dataDir
  }
  process.env.DSH_HOME = join(dataDir, 'dsh')
  process.env.AURABOT_REGISTRY_URL = 'http://127.0.0.1:9/index.json'
  const src = fileURLToPath(new URL('../', import.meta.url))
  const excluded = new Set(['test', 'support', 'scripts', 'dist', 'node_modules'])
  cpSync(src, join(dataDir, 'modules', 'pet'), {
    recursive: true,
    filter: (path) => path === src || (!basename(path).startsWith('.') && !excluded.has(basename(path))),
  })

  // 临时素材只用于通过宿主的就绪检查，避免后台下载真实素材包。
  const petData = join(dataDir, 'modules-data', 'pet')
  const packs = join(petData, 'packs')
  const house = join(petData, 'house')
  mkdirSync(join(packs, 'default-animation'), { recursive: true })
  writeFileSync(join(packs, 'default-config.json'), '{}')
  writeFileSync(join(packs, 'default-animation', 'idle.webm'), 'test')
  mkdirSync(house, { recursive: true })
  writeFileSync(join(house, 'manifest.json'), '{}')
  writeFileSync(join(house, 'room.png'), 'test')

  // 假 DSH 无需调整 Windows 工作区 ACL，也不应启动 Electron、QQ 或其它外部程序。
  const blocked = () => { throw new Error('面板测试禁止启动子进程') }
  mock.method(childProcess, 'execFile', (file, args, options, callback) => {
    if (file === 'icacls' && args[1] === '/grant') return callback(null, '', '')
    return blocked()
  })
  for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFileSync', 'fork']) {
    mock.method(childProcess, name, blocked)
  }
  syncBuiltinESMExports()
  const { startMockOneBot } = await fromPlugin('test/helpers/mock-onebot.js')
  const { createFakeDsh } = await fromPlugin('test/helpers/fake-dsh.js')
  const oneBot = await startMockOneBot({ selfId })
  // 仅允许隔离测试进程连接本轮的 mock OneBot，屏蔽宿主其它后台网络请求。
  const connect = Socket.prototype.connect
  mock.method(Socket.prototype, 'connect', function (...args) {
    const options = Array.isArray(args[0]) ? args[0][0] : args[0]
    if (options?.host !== '127.0.0.1' || Number(options.port) !== oneBot.port) {
      throw new Error('面板测试禁止连接模拟 OneBot 以外的地址')
    }
    return connect.apply(this, args)
  })
  return { oneBot, createFakeDsh }
}
