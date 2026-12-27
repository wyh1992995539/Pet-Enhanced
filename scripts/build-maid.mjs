// node scripts/build-maid.mjs <大肥鱼.glb> 仅接受核对过的 v1.0.2 发布文件。
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
const raw=readFileSync(process.argv[2])
if(createHash('sha256').update(raw).digest('hex')!=='54f8e2b295f8a0998ae42ff8b1a1e13632ec24f715d1aba284461570eb1634ab')throw Error('模型版本不匹配')
const gltf=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)))
if([...gltf.buffers,...gltf.images].some(entry=>entry.uri))throw Error('仅允许内嵌资源')
const chunks=gzipSync(raw,{level:9}).toString('base64').match(/.{1,8192}/g)
writeFileSync(new URL('../pet-client/loft-maid-data.mjs',import.meta.url),
  '/*! PekolandBBQ v1.0.2 · 上善无形 / ZipZipPipe · CC BY-NC-SA 4.0 · see THIRD-PARTY-NOTICES.md */\n'+
  "export default [\n'"+chunks.join("',\n'")+"',\n]\n")
