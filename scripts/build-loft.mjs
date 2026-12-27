// 可复现的本地 WebGL 运行库。构建依赖只在开发目录安装，桌宠无需联网或额外安装。
// npm install --ignore-scripts --no-save --no-audit --no-fund three@0.180.0 esbuild@0.25.11
// node scripts/build-loft.mjs [含上述 node_modules 的目录]
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const deps = resolve(process.argv[2] || '.')
const require = createRequire(resolve(deps, 'package.json'))
const root = dirname(dirname(require.resolve('three')))
const { buildSync, version } = require('esbuild')
if (JSON.parse(readFileSync(resolve(root, 'package.json'))).version !== '0.180.0' || version !== '0.25.11') {
  throw Error('需要 three 0.180.0、esbuild 0.25.11')
}
const copyright = readFileSync(resolve(root, 'LICENSE'), 'utf8').trim()
const bundle = buildSync({
  stdin: {
    resolveDir: deps, contents: `
    export { AmbientLight, BackSide, Box3, BoxGeometry, BufferAttribute, BufferGeometry,
      CanvasTexture, CircleGeometry, Color, ConeGeometry, CatmullRomCurve3, CylinderGeometry,
      DirectionalLight, DoubleSide, EllipseCurve, Euler, ExtrudeGeometry, Float32BufferAttribute,
      Fog, FrontSide, Group, HemisphereLight, IcosahedronGeometry, LatheGeometry,
      LinearFilter, LinearSRGBColorSpace, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
      MeshLambertMaterial, MeshStandardMaterial, Object3D, OrthographicCamera, PCFSoftShadowMap,
      PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, PointLight, Quaternion, Raycaster,
      RepeatWrapping, RingGeometry, Scene, Shape, ShapeGeometry, SphereGeometry, SpotLight,
      SRGBColorSpace, Spherical, TextureLoader, TorusGeometry, TubeGeometry,
      Vector2, Vector3, WebGLRenderer, Bone, Skeleton, SkinnedMesh,
      WebGLRenderTarget, DepthTexture, ShaderMaterial, HalfFloatType, NoColorSpace, UnsignedIntType, NearestFilter,
      Uint16BufferAttribute, AnimationMixer, AnimationClip, VectorKeyframeTrack, QuaternionKeyframeTrack
    } from 'three'
    export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
    export { Reflector } from 'three/addons/objects/Reflector.js'
    export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
    export { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
    `,
  },
  format: 'esm', banner: { js: '/*! three.js r180 • scripts/build-loft.mjs\n' + copyright + '\n*/' },
  write: false,
  legalComments: 'inline', bundle: true, minify: true, target: 'chrome130',
})
// 统一生成文件的换行，并去除内嵌 GLSL 行末空白，便于复现与差异检查。
const engine = bundle.outputFiles[0].text.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '')
writeFileSync(fileURLToPath(new URL('../pet-client/loft-engine.mjs', import.meta.url)), engine)
