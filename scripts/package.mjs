// 只从当前提交提取允许发布的源码。禁止顺手打入工作区或客户端数据。
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import loftState from '../pet-client/loft-state.cjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true, maxBuffer: 64 * 1024 * 1024 })
const files = [
  'index.mjs', 'local-transport.mjs', 'desktop-session.mjs', 'balance.mjs', 'chat-reactions.mjs', 'memory-sync.mjs', 'memory-facts.mjs', 'module.json',
  'LICENSE', 'THIRD-PARTY-NOTICES.md', 'README.md', 'PET_MODULE_API.md',
  ...['main.js', 'desktop-link.cjs', 'preload.js', 'index.html', 'physics.js', 'life.js',
    'packmeta.js', 'behavior.js', 'chat.html', 'PetRound.woff2', 'voice-talk.html', 'voice-talk.js',
    'house.html', 'house.js', 'package.json', 'README.md', ...loftState.files].map(name => 'pet-client/' + name),
]
const commit = git('rev-parse', 'HEAD').toString().trim()
if (git('status', '--porcelain', '--', ...files).length) {
  throw new Error('发布文件包含未提交的改动。请先核对并提交。')
}
const { id, version } = JSON.parse(git('show', commit + ':module.json'))
if (id !== 'pet' || !/^\d+\.\d+\.\d+-enhanced\.\d+$/.test(version)) throw new Error('请核对模块名和增强版版本号')
const listing = git('ls-tree', '-r', '--name-only', commit, '--', ...files).toString().trim().split('\n')
if (listing.length !== files.length || files.some(name => !listing.includes(name))) {
  throw new Error('缺少发布文件，请检查版本清单')
}
const zip = git('archive', '--format=zip', '--prefix=pet/', commit, '--', ...files)
const name = 'Pet-Enhanced-v' + version + '.zip'
const dist = join(root, 'dist')
const sha256 = createHash('sha256').update(zip).digest('hex')
mkdirSync(dist, { recursive: true })
writeFileSync(join(dist, name), zip)
writeFileSync(join(dist, name + '.sha256'), sha256 + '  ' + name + '\n')
console.log(name, commit, sha256)
