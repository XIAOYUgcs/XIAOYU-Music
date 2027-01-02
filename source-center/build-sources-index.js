const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const ROOT = path.resolve(__dirname, '..')
const OUTPUT = path.join(ROOT, 'sources-index.json')
const IDENTITIES_FILE = path.join(ROOT, 'source-center', 'source-identities.json')
const CACHE_FILE = process.env.SOURCE_DISCOVERY_CACHE || path.join(__dirname, 'sources-discovery-cache.json')
const PUBLIC_KEY_PATH = process.env.SOURCE_CENTER_PUBLIC_KEY_FILE || path.join(ROOT, 'source-center', 'public-key.pem')
const LEGACY_PUBLIC_KEY_PATH = path.resolve(ROOT, '..', '.source-center-keys', 'public.pem')
const LEGACY_PRIVATE_KEY_PATH = process.env.SOURCE_CENTER_PRIVATE_KEY || path.resolve(ROOT, '..', '.source-center-keys', 'private.pem')
const PRIVATE_KEY_PEM = process.env.SOURCE_CENTER_PRIVATE_KEY_PEM || ''
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || readGitCredential()
const IS_ACTIONS = process.env.GITHUB_ACTIONS === 'true'
const MAX_SCRIPT_BYTES = 2 * 1024 * 1024

function readGitCredential() {
  try {
    const cred = spawnSync('git', ['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8' })
    return (cred.stdout || '').split(/\r?\n/).find(line => line.startsWith('password='))?.slice('password='.length) || ''
  } catch {
    return ''
  }
}

const REPO_SPECS = [
  { repo: 'ryxiang/music-source-hub', ref: 'main', priority: 0, manifest: 'lx-list.json', pick: p => /^lx\/[^/]+\/[^/]+\.js$/.test(p) },
  { repo: 'tzo132/zeemusic-sources', ref: 'main', priority: 1, pick: p => /^sources\/[^/]+\.js$/.test(p) },
  { repo: 'moxi5445/lx-music-cloud', ref: 'main', priority: 1, pick: p => /^members\/[^/]+\.js$/.test(p) },
  { repo: 'pdone/lx-music-source', ref: 'main', priority: 2, pick: p => /^[^/]+\/latest\.js$/.test(p) },
  { repo: 'guoyue2010/lxmusic-', ref: 'main', priority: 2, pick: p => /^V2603_latest\/.*\.js$/.test(p) },
  { repo: 'gujixiaojie/lx-music-aggregated-source', ref: 'main', priority: 2, pick: p => /^[^/]+\.js$/.test(p) || /^versions\/[^/]+\.js$/.test(p) },
  { repo: 'Lingeng27/lx-music-1010-source', ref: 'main', priority: 2, pick: p => /^[^/]+\.js$/.test(p) },
  { repo: 'dszz453/lx-music-sources', ref: 'main', priority: 3, pick: p => /^sources\/[^/]+\.js$/.test(p) },
  { repo: 'BeYourDreams/lx-music-source', ref: 'main', priority: 3, pick: p => /^[^/]+\/latest\.js$/.test(p) },
  { repo: 'szyshr199312/lx-source', ref: 'main', priority: 3, pick: p => /^[^/]+\/latest\.js$/.test(p) },
  { repo: 'dialen2/lx-music-source', ref: 'main', priority: 3, pick: p => /^[^/]+\.js$/.test(p) },
  { repo: 'zzy6-a/lx-source', ref: 'main', priority: 3, pick: p => /^[^/]+\.js$/.test(p) },
  { repo: 'xiaohuozei999/lx-music-source', ref: 'main', priority: 3, pick: p => /^source\/[^/]+\.js$/.test(p) },
  { repo: 'xzh767/lxmusic-source-all', ref: 'main', priority: 4, pick: p => /^[^/]+\.js$/.test(p) },
  { repo: 'chrisaihub/car-lx-music', ref: 'main', priority: 4, pick: p => /^public\/sources\/[^/]+\.js$/.test(p) },
  { repo: 'cdyUuu/lx-music-xinghai-source', ref: 'main', priority: 5, pick: p => /^[^/]+\.js$/.test(p) },
  { repo: 'firely26710/molan-latest', ref: 'main', priority: 5, pick: p => /^latest\.js$/.test(p) },
  { repo: 'shiliu6924/lx-music-source', ref: 'main', priority: 3, pick: p => /^[^/]+\.js$/.test(p) },
  { repo: 'liuyunss/LX-source', ref: 'master', priority: 3, pick: p => /^[^/]+\.js$/.test(p) && !/^build-/i.test(p) },
  { repo: 'ryuusyouhi/Coda-LX-Music-Monitor', ref: 'main', priority: 3, pick: p => /^Sources\/[^/]+\/latest\.js$/.test(p) },
  { repo: 'wycch12345/lx-source-auto', ref: 'main', priority: 4, pick: p => /^sources\/(?!anhe_)[^/]+\.js$/.test(p) },
]

// 保留旧目录的稳定 id，用户已安装的源会随 URL/版本更新继续收到更新
const CORE_SPECS = [
  {
    id: 'pdone-allinone',
    match: c => c.repo === 'pdone/lx-music-source' && c.path === 'allinone/latest.js',
    display: {
      name: '仓库音源整合',
      author: 'pdone',
      description: 'pdone 仓库的整合音源，汇集多平台解析能力；适合作为日常主力源之一。',
      homepage: 'https://github.com/pdone/lx-music-source',
      tags: ['聚合', '多平台'],
    },
  },
  {
    id: 'pdone-fish',
    match: c => /fish[_ -]?music/i.test(c.meta.name) || /(?:^|\/)fish(?:\/|[-_])/i.test(c.path),
    // 仓库镜像常落后于作者自己的发布页；直接从作者公开的版本清单与脚本入口取最新版本。
    dynamic: {
      versionUrl: 'https://m-api.ceseet.me/version.json',
      scriptUrl: 'https://m-api.ceseet.me/script',
      nameRx: /^fish_music$/i,
    },
    display: {
      name: 'fish_music 多平台音源',
      author: '大鱼吃小鱼',
      description: 'fish_music 官方最新版，聚合酷我/网易云/酷狗/QQ/咪咕五大平台；自动跟随作者发布页更新。',
      homepage: 'https://m-api.ceseet.me/',
      scriptUrl: 'https://m-api.ceseet.me/script',
      tags: ['多平台', '五源聚合', '社区常用', '热门'],
    },
  },
  {
    id: 'pdone-jiexiang',
    match: c => (c.repo === 'xzh767/lxmusic-source-all' && /^杰翔聚合音源[0-9.]+\.js$/.test(c.path)) ||
      (c.repo === 'pdone/lx-music-source' && c.path === 'jiexiang/latest.js'),
    display: {
      name: '杰翔聚合音源',
      author: 'pdone',
      description: '杰翔聚合音源，支持多平台音乐解析，适合作为备用或补充来源。',
      homepage: 'https://github.com/pdone/lx-music-source',
      tags: ['聚合', '多平台'],
    },
  },
  {
    id: 'byd-aggregator',
    match: c => c.repo === 'BeYourDreams/lx-music-source' && c.path === 'aggregator/latest.js',
    display: {
      name: '聚合音源 · 自动切换',
      author: 'pdone',
      description: '按优先级自动委托多个社区上游音源的聚合器；上游可用性会影响实际效果。',
      homepage: 'https://github.com/BeYourDreams/lx-music-source',
      tags: ['聚合', '自动切换'],
    },
  },
  {
    id: 'szyshr-allinone',
    match: c => c.repo === 'szyshr199312/lx-source' && c.path === 'allinone/latest.js',
    display: {
      name: '洋仔聚合音源',
      author: '洋仔',
      description: '洋仔聚合音源，整合多平台解析能力；作者仓库同时提供 sources.json 与精简版。',
      homepage: 'https://github.com/szyshr199312/lx-source',
      tags: ['聚合', '多平台'],
    },
  },
  {
    id: 'xiaohuozei-merged',
    match: c => c.repo === 'xiaohuozei999/lx-music-source' && /^source\/lx-music-merged[^/]*\.js$/i.test(c.path),
    display: {
      name: '洛雪合并聚合源',
      author: 'xiaohuozei999',
      description: '把多个子音源合并为一个文件的聚合源，子源以原作者仓库更新为准。',
      homepage: 'https://github.com/xiaohuozei999/lx-music-source',
      tags: ['合并', '多平台'],
    },
    fallbackUrl: 'https://raw.githubusercontent.com/xiaohuozei999/lx-music-source/main/source/lx-music-merged-v1.js',
  },
]

const EXCLUDED_NAME_RX = /示例音源|音乐下载器|^K×H测试$|测试模板|^demo|^example/i
const NAME_ALIASES = new Map([
  ['墨澜音乐源', '墨澜聚合音源'],
  ['非常刀音源', '非常刀'],
  ['聚合api接口(cf)', '聚合api接口'],
  ['聚合api接口(bylerd)', '聚合api接口'],
  ['聚合api接口(bylerd)（decrypt)', '聚合api接口'],
])

const canonicalStringify = (value) => {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(item => canonicalStringify(item)).join(',')}]`
  const keys = Object.keys(value).filter(key => value[key] !== undefined).sort()
  return `{${keys.map(key => `${JSON.stringify(key)}:${canonicalStringify(value[key])}`).join(',')}}`
}
const sha256 = buffer => crypto.createHash('sha256').update(buffer).digest('hex')
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const cleanText = (value, max = 200) => String(value ?? '').split('').map(char => char.charCodeAt(0) < 32 ? ' ' : char).join('').replace(/\s+/g, ' ').replace(/^[-–—:：*#\s]+|[-–—:：*#\s]+$/g, '').trim().slice(0, max)
const normalizeLogicalName = (name) => {
  const base = cleanText(name, 100).toLowerCase().replace(/\[[^\]]*\]/g, '').replace(/[·•|｜/\\_:：'"“”‘’\s]+/g, '').replace(/[（）()]/g, '')
  return NAME_ALIASES.get(base) || base
}
const versionParts = (version) => String(version ?? '').replace(/^v/i, '').split(/[^0-9]+/).filter(Boolean).map(Number)
const compareVersions = (a, b) => {
  const pa = versionParts(a); const pb = versionParts(b)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const diff = (pb[i] || 0) - (pa[i] || 0)
    if (diff) return diff
  }
  return 0
}
const parseMeta = (script) => {
  const header = script.slice(0, 6000)
  const pick = key => {
    const match = header.match(new RegExp(`@${key}\\s+(.+)`))
    return match ? match[1].trim() : ''
  }
  return { name: pick('name'), version: pick('version'), author: pick('author'), description: pick('description'), homepage: pick('homepage') }
}
const parseRawGithubUrl = (url) => {
  const match = /^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/.exec(String(url || ''))
  if (!match) return null
  return { repo: `${match[1]}/${match[2]}`, ref: match[3], path: match[4].split('/').map(decodeURIComponent).join('/') }
}
const toRawUrl = (repo, ref, filePath) => `https://raw.githubusercontent.com/${repo}/${ref}/${filePath.split('/').map(encodeURIComponent).join('/')}`
const toApiContentsUrl = (repo, ref, filePath) => `https://api.github.com/repos/${repo}/contents/${filePath.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(ref)}`
const githubHeaders = (accept = 'application/vnd.github+json') => {
  const headers = { 'User-Agent': 'XIAOYU-Music-SourceCenter-Builder/2.0', Accept: accept, 'X-GitHub-Api-Version': '2022-11-28' }
  if (GITHUB_TOKEN) headers.Authorization = `Bearer ${GITHUB_TOKEN}`
  return headers
}
const fetchWithRetry = async(url, options = {}, attempts = 4) => {
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), options.timeoutMs || 30000)
    try {
      const res = await fetch(url, { ...options, signal: controller.signal })
      if (res.status === 429 || res.status === 403) {
        const text = await res.clone().text()
        if (/rate limit|secondary rate/i.test(text)) throw new Error(`GitHub rate limit: ${text.slice(0, 120)}`)
      }
      return res
    } catch (err) {
      lastError = err
      if (attempt < attempts) await sleep(attempt * 1200)
    } finally {
      clearTimeout(timer)
    }
  }
  throw lastError
}
const githubJson = async(url) => {
  const res = await fetchWithRetry(url, { headers: githubHeaders() })
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${url}`)
  return await res.json()
}
const fetchText = async(url, headers, attempts = 3, timeoutMs = 25000) => {
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetchWithRetry(url, { headers, timeoutMs }, 1)
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`)
      const buffer = Buffer.from(await res.arrayBuffer())
      if (buffer.length > 4 * 1024 * 1024) throw new Error(`File too large: ${url}`)
      return buffer
    } catch (err) {
      lastError = err
      if (attempt < attempts) await sleep(attempt * 700)
    }
  }
  throw lastError
}
const fetchScriptBuffer = async(repo, ref, filePath, blobSha = '') => {
  const apiUrl = toApiContentsUrl(repo, ref, filePath)
  const rawUrl = toRawUrl(repo, ref, filePath)
  const headers = { ...githubHeaders('application/vnd.github.raw+json'), 'Cache-Control': 'no-cache' }
  const tryRaw = () => fetchText(rawUrl + `?t=${Date.now()}`, { 'User-Agent': 'XIAOYU-Music-SourceCenter-Builder/2.0', 'Cache-Control': 'no-cache' }, 1)
  const tryApi = () => fetchText(apiUrl, headers, 1)
  const tryBlob = async() => {
    if (!blobSha) throw new Error('blob sha unavailable')
    let lastError
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const res = await fetch(`https://api.github.com/repos/${repo}/git/blobs/${blobSha}`, {
          headers: githubHeaders(),
          signal: AbortSignal.timeout(95000),
        })
        if (!res.ok) throw new Error(`GitHub blob ${res.status}`)
        const data = await res.json()
        const buffer = Buffer.from(data.content || '', data.encoding === 'base64' ? 'base64' : 'utf8')
        if (buffer.length > 4 * 1024 * 1024) throw new Error('File too large')
        return buffer
      } catch (err) {
        lastError = err
        if (attempt < 4) await sleep(attempt * 1200)
      }
    }
    throw lastError
  }
  if (IS_ACTIONS) {
    try { return await tryRaw() } catch {}
    try { return await tryApi() } catch {}
    return await tryBlob()
  }
  // 本机 raw.githubusercontent.com 解析不稳定，且大文件经 contents 原始端点偶发截断；
  // 本地构建优先用 git/blobs（base64 经单次 JSON 返回，实测 926KB 的 fish_music 约 2 秒）。
  try { return await tryBlob() } catch {}
  try { return await tryApi() } catch {}
  try { return await tryRaw() } catch {}
  throw new Error(`Unable to fetch ${repo}:${filePath}`)
}
const fetchManifest = async(repo, file) => {
  const data = await githubJson(toApiContentsUrl(repo, 'main', file).replace('?ref=main', '?ref=main'))
  if (!data?.content) throw new Error('manifest missing content')
  return JSON.parse(Buffer.from(data.content, 'base64').toString('utf8'))
}
const runPool = async(items, worker, limit = 6) => {
  let index = 0
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async() => {
    while (index < items.length) {
      const item = items[index++]
      await worker(item)
    }
  }))
}

const readCache = () => {
  try {
    const parsed = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'))
    if (parsed && parsed.version === 1 && parsed.files && typeof parsed.files === 'object') return parsed.files
  } catch {}
  return {}
}
const writeCache = (files) => {
  const sorted = {}
  for (const key of Object.keys(files).sort()) sorted[key] = files[key]
  fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true })
  fs.writeFileSync(CACHE_FILE, `${JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), files: sorted }, null, 2)}\n`, 'utf8')
}

const main = async() => {
  let privateKey, publicKey
  if (PRIVATE_KEY_PEM) {
    privateKey = crypto.createPrivateKey(PRIVATE_KEY_PEM.includes('\\n') ? PRIVATE_KEY_PEM.replace(/\\n/g, '\n') : PRIVATE_KEY_PEM)
  } else {
    privateKey = crypto.createPrivateKey(fs.readFileSync(LEGACY_PRIVATE_KEY_PATH))
  }
  const publicKeyPath = fs.existsSync(PUBLIC_KEY_PATH) ? PUBLIC_KEY_PATH : LEGACY_PUBLIC_KEY_PATH
  publicKey = crypto.createPublicKey(fs.readFileSync(publicKeyPath))

  const verifySignature = (raw) => {
    const { signature, ...payload } = raw
    return crypto.verify(null, Buffer.from(canonicalStringify(payload), 'utf8'), publicKey, Buffer.from(signature, 'base64'))
  }
  let previous = null
  try {
    previous = JSON.parse(fs.readFileSync(OUTPUT, 'utf8'))
    if (!verifySignature(previous)) {
      console.warn('Existing index signature is invalid; rebuilding from scratch.')
      previous = null
    }
  } catch { previous = null }
  const prevEntries = new Map((previous?.sources ?? []).map(entry => [entry.id, entry]))
  const prevRevisions = new Map((previous?.sources ?? []).map(entry => [entry.id, entry.revision]))
  const oldCache = readCache()
  const newCache = {}
  const candidates = []
  const manifestByKey = new Map()
  let identities = {}
  try {
    const storedIdentities = JSON.parse(fs.readFileSync(IDENTITIES_FILE, 'utf8'))
    if (!storedIdentities || typeof storedIdentities !== 'object' || Array.isArray(storedIdentities)) throw new Error('invalid JSON root')
    for (const [id, identity] of Object.entries(storedIdentities)) {
      if (!identity || typeof identity.repo !== 'string' || !identity.repo || typeof identity.logicalKey !== 'string' || !identity.logicalKey) {
        throw new Error(`invalid identity ${id}`)
      }
    }
    identities = storedIdentities
  } catch (err) {
    if (err?.code !== 'ENOENT') throw new Error(`source-identities.json is invalid; refusing to sign catalog: ${err.message}`)
  }

  // 读取 ryxiang 手工维护的清单，补齐 fish 等由官方站点分发的最新版信息
  try {
    const ryxiangSpec = REPO_SPECS.find(spec => spec.repo === 'ryxiang/music-source-hub')
    const manifest = await fetchManifest(ryxiangSpec.repo, ryxiangSpec.manifest)
    for (const plugin of manifest.plugins ?? []) {
      const parsed = parseRawGithubUrl(plugin.url)
      if (!parsed || !/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(parsed.repo)) continue
      const key = `${parsed.repo}:${parsed.path}`
      // 清单只能补充已纳入白名单仓库的元信息，不能借清单把任意外部仓库加入抓取列表。
      if (!REPO_SPECS.some(spec => spec.repo === parsed.repo && spec.pick(parsed.path))) continue
      manifestByKey.set(key, plugin)
    }
    console.log(`manifest ryxiang: ${manifest.plugins?.length ?? 0} plugins`)
  } catch (err) {
    console.warn('manifest ryxiang failed:', err.message)
  }

  // 自动收录默认关闭：新仓库必须先由维护者人工审核后加入 REPO_SPECS，避免新仓库复用同名高版本身份。
  // 仅在显式设置 SOURCE_AUTO_DISCOVER=1 时启用调研模式，且不应在定时发布工作流中开启。
  if (process.env.SOURCE_AUTO_DISCOVER === '1') {
    const knownRepos = new Set(REPO_SPECS.map(spec => spec.repo))
    const discovered = []
    const since = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    for (const query of ['lx-music-source in:name,description', 'lx-source in:name,description']) {
      if (discovered.length >= 6) break
      try {
        const res = await fetchWithRetry(
          `https://api.github.com/search/repositories?q=${encodeURIComponent(`${query} pushed:>${since}`)}&sort=updated&order=desc&per_page=20`,
          { headers: githubHeaders() },
          2,
        )
        if (!res.ok) throw new Error(`GitHub search HTTP ${res.status}`)
        const data = await res.json()
        for (const item of data.items ?? []) {
          if (discovered.length >= 6) break
          const repo = item.full_name
          if (!repo || knownRepos.has(repo) || item.fork || item.archived) continue
          if ((item.size ?? 0) > 8000 || (item.stargazers_count ?? 0) < 1) continue
          if (!/lx|洛雪|落雪|音源/i.test(`${item.description ?? ''} ${item.name ?? ''}`)) continue
          knownRepos.add(repo)
          discovered.push(repo)
          REPO_SPECS.push({
            repo,
            ref: item.default_branch || 'main',
            priority: 6,
            autoDiscovered: true,
            pick: p => /(?:^|\/)(?:latest|Latest)\.js$/.test(p) || /^sources\/[^/]+\.js$/.test(p) || /^lx\/[^/]+\/[^/]+\.js$/.test(p),
          })
          console.log(`auto-discovered repo ${repo} stars=${item.stargazers_count} pushed=${String(item.pushed_at).slice(0, 10)}`)
        }
      } catch (err) {
        console.warn(`repo discovery failed: ${err.message}`)
      }
    }
  }

  const failedRepos = new Set()
  for (const spec of REPO_SPECS) {
    let tree
    try {
      tree = await githubJson(`https://api.github.com/repos/${spec.repo}/git/trees/${encodeURIComponent(spec.ref)}?recursive=1`)
    } catch (err) {
      console.warn(`TREE SKIP ${spec.repo}: ${err.message}`)
      failedRepos.add(spec.repo)
      continue
    }
    const files = new Map()
    for (const item of tree.tree ?? []) {
      if (item.type !== 'blob' || !spec.pick(item.path)) continue
      if (!/\.js$/i.test(item.path) || /(?:^|\/)(?:node_modules|vendor|dist|build|tests?|docs?)\//i.test(item.path) || /\.min\.js$/i.test(item.path)) continue
      if ((item.size || 0) < 800 || (item.size || 0) > MAX_SCRIPT_BYTES) continue
      files.set(item.path, { sha: item.sha, size: item.size || 0 })
    }
    if (spec.autoDiscovered && files.size > 12) {
      for (const filePath of [...files.keys()].slice(12)) files.delete(filePath)
    }
    // manifest 指向的脚本即使不在 tree 结果中也补进来
    for (const [key, plugin] of manifestByKey) {
      const parsedKey = key.split(':')
      const repo = `${parsedKey[0]}:${parsedKey[1]}`
      if (repo === spec.repo) {
        const pluginPath = parseRawGithubUrl(plugin.url)?.path
        if (pluginPath && !files.has(pluginPath)) files.set(pluginPath, { sha: '', size: 0 })
      }
    }
    console.log(`${spec.repo}: ${files.size} candidate files`)
    const repoCandidates = []
    let repoHasFailure = false
    await runPool([...files.entries()], async([filePath, info]) => {
      const key = `${spec.repo}:${filePath}`
      const cached = oldCache[key]
      // 非清单脚本若缓存判定为非 LX 源，复用该结论避免每次全量重抓；
      // 清单（manifest）明确列出的脚本必须重新校验，不能被旧的 invalid 缓存挡住。
      const useCache = cached && cached.blobSha === info.sha && info.sha && !cached.failed &&
        (!cached.invalid || !manifestByKey.has(key))
      let entry
      if (useCache) {
        entry = cached
      } else {
        try {
          const buffer = await fetchScriptBuffer(spec.repo, spec.ref, filePath, info.sha)
          const sha = crypto.createHash('sha256').update(buffer).digest('hex')
          const script = buffer.toString('utf8')
          const meta = parseMeta(script)
          const isLx = /lx\.(on|request|utils|env|send|version)|globalThis\.lx|window\.lx/.test(script) || !!manifestByKey.get(key)
          entry = isLx && meta.name && meta.version
            ? { blobSha: info.sha || '', size: buffer.length, sha256: sha, meta }
            : { blobSha: info.sha || '', invalid: true }
        } catch (err) {
          console.log(`FETCH_SKIP ${key}: ${err.message}`)
          newCache[key] = { blobSha: info.sha || '', failed: true }
          repoHasFailure = true
          return
        }
        newCache[key] = entry
      }
      if (useCache) newCache[key] = entry
      if (!entry || entry.invalid || entry.failed) return
      const manifest = manifestByKey.get(key)
      const rawMeta = entry.meta
      const meta = manifest ? {
        name: cleanText(manifest.name, 80) || cleanText(rawMeta.name, 80),
        version: cleanText(manifest.version, 40) || cleanText(rawMeta.version, 40),
        author: cleanText(manifest.author, 60) || cleanText(rawMeta.author, 60),
        description: cleanText(manifest.description, 200) || cleanText(rawMeta.description, 200),
        homepage: /^https?:\/\//.test(rawMeta.homepage || '') ? rawMeta.homepage : `https://github.com/${spec.repo}`,
      } : rawMeta
      repoCandidates.push({
        key,
        repo: spec.repo,
        ref: spec.ref,
        path: filePath,
        priority: spec.priority,
        blobSha: info.sha,
        sha256: entry.sha256,
        size: entry.size,
        meta,
        fromManifest: !!manifest,
        manifestDescription: manifest?.description ? cleanText(manifest.description, 200) : '',
        manifestAuthor: manifest?.author ? cleanText(manifest.author, 60) : '',
      })
    }, 4)
    if (repoHasFailure) failedRepos.add(spec.repo)
    candidates.push(...repoCandidates)
  }
  console.log(`valid candidates: ${candidates.length}`)
  writeCache(newCache)

  const cleanAuthor = (author, fallback) => {
    const value = cleanText(author, 60).replace(/\(\d{5,}\)\s*$/, '').trim()
    if (!value || value.length > 32 || /^https?:\/\//i.test(value) || /qm\.qq\.com|t\.me\/|\*\/|\?\*/.test(value) || /^[-_/\\]+$/.test(value)) return fallback
    return value
  }
  const getHomepage = (meta, repo) => /^https?:\/\//i.test(meta.homepage || '') ? meta.homepage.trim() : `https://github.com/${repo}`
  const getRepoFromEntry = (entry) => {
    const match = `${entry?.scriptUrl || ''} ${entry?.homepage || ''}`.match(/(?:raw\.githubusercontent\.com|github\.com)\/([^/\s]+)\/([^/\s]+)/)
    return match ? `${match[1]}/${match[2]}` : ''
  }
  const compareCandidates = (a, b) => compareVersions(a.meta.version, b.meta.version) ||
    a.priority - b.priority ||
    Number(!/(?:^|\/)(?:latest|lx\.plugin|lumen)\.js$/i.test(a.path)) - Number(!/(?:^|\/)(?:latest|lx\.plugin|lumen)\.js$/i.test(b.path)) ||
    a.path.localeCompare(b.path)
  const makeEntry = (id, candidate, display = {}, oldPrev = null) => {
    const meta = candidate.meta
    const fingerprint = candidate.sha256
    const prev = oldPrev || prevEntries.get(id)
    const revision = prev && prev.sha256 === fingerprint ? prev.revision : (prevRevisions.get(id) ?? 0) + 1
    const tags = [...new Set((display.tags || []).filter(Boolean))].slice(0, 8)
    return {
      id,
      name: display.name || cleanText(meta.name, 80),
      author: display.author || cleanAuthor(candidate.manifestAuthor || meta.author, candidate.repo.split('/')[0]) || '未知作者',
      description: display.description || cleanText(meta.description, 200) || candidate.manifestDescription || `${cleanText(meta.name, 80)} LX Music 自定义音源`,
      version: cleanText(meta.version, 40),
      revision,
      platforms: ['lx-music'],
      scriptUrl: display.scriptUrl || toRawUrl(candidate.repo, candidate.ref, candidate.path),
      sha256: fingerprint,
      homepage: display.homepage || getHomepage(meta, candidate.repo),
      trust: 'checksum',
      tags,
      updatedAt: new Date().toISOString().slice(0, 10),
      _priority: candidate.priority,
    }
  }
  const used = new Set()
  const nextEntries = []
  const coreClaimedKeys = new Set()
  for (const spec of CORE_SPECS) {
    for (const candidate of candidates) {
      if (spec.match(candidate)) coreClaimedKeys.add(candidate.key)
    }
  }
  for (const spec of CORE_SPECS) {
    let chosen
    if (spec.dynamic) {
      try {
        const feed = spec.dynamic
        const feedHeaders = { 'User-Agent': 'XIAOYU-Music-SourceCenter-Builder/2.0', 'Cache-Control': 'no-cache' }
        const versionBuffer = await fetchText(feed.versionUrl, feedHeaders, 4, 25000)
        const versionData = JSON.parse(versionBuffer.toString('utf8'))
        const feedVersion = cleanText(versionData.version, 40).replace(/^v/i, '')
        if (!feedVersion) throw new Error('version feed has no version')
        const scriptBuffer = await fetchText(feed.scriptUrl, feedHeaders, 4, 60000)
        const meta = parseMeta(scriptBuffer.toString('utf8'))
        if (feed.nameRx && !feed.nameRx.test(meta.name || '')) throw new Error(`unexpected script name: ${meta.name || '(missing)'}`)
        const scriptVersion = cleanText(meta.version, 40).replace(/^v/i, '')
        if (scriptVersion !== feedVersion) throw new Error(`version mismatch: feed=${feedVersion}, script=${scriptVersion || '(missing)'}`)
        const fingerprint = sha256(scriptBuffer)
        chosen = {
          key: `official:${spec.id}`,
          repo: 'official-feed',
          ref: 'latest',
          path: 'latest.js',
          priority: 0,
          sha256: fingerprint,
          size: scriptBuffer.length,
          meta,
          fromManifest: false,
          manifestDescription: '',
          manifestAuthor: '',
        }
        console.log(`core ${spec.id}: official feed ${feedVersion} sha256=${fingerprint.slice(0, 12)} ${scriptBuffer.length} bytes`)
      } catch (err) {
        console.warn(`core ${spec.id}: official update feed failed: ${err.message}`)
        const prev = prevEntries.get(spec.id)
        if (prev) {
          console.warn(`core ${spec.id}: keeping previous entry ${prev.version}`)
          nextEntries.push({ ...prev })
          continue
        }
      }
    }
    if (!chosen) {
      const matched = candidates.filter(c => !used.has(c.key) && spec.match(c)).sort(compareCandidates)
      chosen = matched[0]
    }
    if (!chosen) {
      const prev = prevEntries.get(spec.id)
      if (prev) {
        console.warn(`core ${spec.id}: upstream unavailable; keeping previous entry`)
        nextEntries.push({ ...prev })
        continue
      }
      if (spec.fallbackUrl) {
        const parsed = parseRawGithubUrl(spec.fallbackUrl)
        if (parsed) {
          try {
            const buffer = await fetchScriptBuffer(parsed.repo, parsed.ref, parsed.path)
            const meta = parseMeta(buffer.toString('utf8'))
            chosen = {
              key: `${parsed.repo}:${parsed.path}`,
              repo: parsed.repo,
              ref: parsed.ref,
              path: parsed.path,
              priority: 3,
              sha256: sha256(buffer),
              size: buffer.length,
              meta,
              fromManifest: false,
              manifestDescription: '',
              manifestAuthor: '',
            }
          } catch (err) { console.warn(`core ${spec.id} fallback failed: ${err.message}`) }
        }
      }
    }
    if (!chosen) throw new Error(`Missing core source ${spec.id}`)
    used.add(chosen.key)
    nextEntries.push(makeEntry(spec.id, chosen, spec.display))
  }
  const groups = new Map()
  for (const candidate of candidates) {
    if (used.has(candidate.key) || coreClaimedKeys.has(candidate.key)) continue
    const name = cleanText(candidate.meta.name, 80)
    if (!name || EXCLUDED_NAME_RX.test(name)) continue
    const key = normalizeLogicalName(name)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(candidate)
  }
  const newEntries = []
  for (const [logicalKey, group] of groups) {
    const id = `src-${sha256(Buffer.from(logicalKey)).slice(0, 12)}`
    const previous = prevEntries.get(id)
    let identity = identities[id]
    // 身份绑定持久化在 source-center/source-identities.json，源下架后也不会丢失首次来源仓库。
    if (!identity && previous) {
      const inferredRepo = getRepoFromEntry(previous)
      if (inferredRepo) {
        identity = { logicalKey, repo: inferredRepo, boundAt: new Date().toISOString() }
        identities[id] = identity
      }
    }
    let pool = group
    if (identity) {
      // 已存在的逻辑身份绑定首次来源仓库：其他仓库即使同名且版本更高，也不能接管这个 ID。
      pool = group.filter(candidate => candidate.repo === identity.repo)
      if (!pool.length) {
        if (failedRepos.has(identity.repo) && previous) nextEntries.push({ ...previous })
        continue
      }
    }
    pool.sort(compareCandidates)
    const best = pool[0]
    if (!identity) identities[id] = { logicalKey, repo: best.repo, boundAt: new Date().toISOString() }
    const manifestCandidate = pool.find(c => c.fromManifest)
    const description = (manifestCandidate?.manifestDescription && manifestCandidate.manifestDescription.length > cleanText(best.meta.description, 200).length)
      ? manifestCandidate.manifestDescription
      : cleanText(best.meta.description, 200)
    const author = cleanAuthor(best.manifestAuthor || best.meta.author, manifestCandidate?.manifestAuthor || best.repo.split('/')[0])
    if (nextEntries.some(entry => entry.id === id)) continue
    const text = `${best.meta.name} ${description} ${best.meta.author}`
    const tags = []
    if (/聚合|整合|合并|多源|六源|三源|全豆|统一|API|接口|自动切换|墨澜|星海|星尘|宇宙|fish|豆包|杰翔|洋仔|非常刀|裤佬|西瓜|拾光/i.test(text)) tags.push('聚合')
    if (/多平台|全平台|四平台|六平台|五平台|FLAC|SQ|24bit|无损|各平台|平台/i.test(text)) tags.push('多平台')
    if (/公益|免费|本地定制|内部|稳定|备用|beta|测试/i.test(text)) tags.push('备用')
    if (best.fromManifest || best.priority <= 1) tags.push('精选')
    const entry = makeEntry(id, best, {
      name: cleanText(best.meta.name, 80),
      author: author || '未知作者',
      description: description || `${cleanText(best.meta.name, 80)} LX Music 自定义音源`,
      tags,
    })
    newEntries.push({ ...entry, _logicalKey: logicalKey })
  }
  newEntries.sort((a, b) => (a._priority - b._priority) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  for (const entry of newEntries) {
    delete entry._logicalKey
    nextEntries.push(entry)
  }
  // 某个仓库暂时无法访问时，保留该仓库上一次已通过校验的源，避免一次网络抖动导致目录大面积删源。
  if (failedRepos.size) {
    for (const prev of prevEntries.values()) {
      const belongsToFailedRepo = [...failedRepos].some(repo => prev.homepage?.includes(`github.com/${repo}`) || prev.scriptUrl?.includes(`github.com/${repo}`))
      if (!belongsToFailedRepo || nextEntries.some(entry => entry.id === prev.id)) continue
      nextEntries.push({ ...prev })
    }
  }
  for (let i = 0; i < nextEntries.length; i++) {
    const id = nextEntries[i].id
    if (i < CORE_SPECS.length) delete nextEntries[i]._priority
    else delete nextEntries[i]._priority
    // 清理内部字段
    for (const key of Object.keys(nextEntries[i])) if (key.startsWith('_')) delete nextEntries[i][key]
    if (!nextEntries[i].name || !nextEntries[i].version || !nextEntries[i].sha256) throw new Error(`Invalid entry at ${id}`)
  }
  console.log(`selected sources: ${nextEntries.length} (core ${CORE_SPECS.length}, new ${newEntries.length})`)
  console.log(nextEntries.map(entry => `${entry.id} | ${entry.name} | ${entry.version} | ${entry.author}`).join('\n'))
  const previousIds = new Set(prevEntries.keys())
  const nextIds = new Set(nextEntries.map(entry => entry.id))
  const removedIds = [...previousIds].filter(id => !nextIds.has(id))
  const addedIds = [...nextIds].filter(id => !previousIds.has(id))
  if (removedIds.length) console.log(`removed unavailable sources: ${removedIds.join(', ')}`)
  if (addedIds.length) console.log(`added new sources: ${addedIds.join(', ')}`)
  if (previous && previous.sources.length >= 10 && nextEntries.length < previous.sources.length * 0.5) {
    throw new Error(`Catalog shrank unexpectedly: ${previous.sources.length} -> ${nextEntries.length}; refusing to publish`)
  }

  const sourcesForCompare = nextEntries.map(({ updatedAt, revision, ...rest }) => ({ ...rest, revision: prevEntries.get(rest.id)?.revision }))
  const prevSourcesForCompare = (previous?.sources ?? []).map(({ updatedAt, ...rest }) => rest)
  const now = new Date()
  // 尽量复用尚未临近到期的旧有效期，避免源没有变化时每次定时任务都重签并产生空提交。
  // 距离到期不足 7 天时重新签发 45 天有效期。
  const previousExpiresAt = previous?.expiresAt ? Date.parse(previous.expiresAt) : NaN
  const previousExpiryStillHealthy = Number.isFinite(previousExpiresAt) && previousExpiresAt - now.getTime() > 7 * 24 * 60 * 60 * 1000
  const defaultExpiresAt = previousExpiryStillHealthy
    ? previous.expiresAt
    : `${new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)}T23:59:59.000Z`
  const expiresAt = process.env.SOURCE_INDEX_EXPIRES_AT || defaultExpiresAt
  if (Number.isNaN(Date.parse(expiresAt))) throw new Error(`Invalid SOURCE_INDEX_EXPIRES_AT: ${expiresAt}`)
  const sameSources = previous && canonicalStringify(sourcesForCompare) === canonicalStringify(prevSourcesForCompare)
  const sameMetadata = previous?.indexRevision === previous?.catalogRevision && previous?.expiresAt === expiresAt
  const identitiesText = `${JSON.stringify(identities, null, 2)}\n`
  let previousIdentitiesText = ''
  try { previousIdentitiesText = fs.readFileSync(IDENTITIES_FILE, 'utf8') } catch {}
  if (identitiesText !== previousIdentitiesText) fs.writeFileSync(IDENTITIES_FILE, identitiesText, 'utf8')
  if (sameSources && sameMetadata) {
    console.log('sources-index.json is unchanged; keeping existing signature.')
    return
  }
  const catalogRevision = (previous?.catalogRevision ?? 0) + 1
  const pad = value => `${value}`.padStart(2, '0')
  const catalogVersion = `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}-${catalogRevision}`
  const payload = {
    schemaVersion: 1,
    catalogRevision,
    indexRevision: catalogRevision,
    expiresAt,
    catalogVersion,
    updatedAt: now.toISOString(),
    sources: nextEntries,
  }
  const signature = crypto.sign(null, Buffer.from(canonicalStringify(payload), 'utf8'), privateKey)
  const signed = { ...payload, signature: signature.toString('base64') }
  if (!verifySignature(signed)) throw new Error('Generated signature failed self-check')
  fs.writeFileSync(OUTPUT, `${JSON.stringify(signed, null, 2)}\n`, 'utf8')
  console.log(`Wrote ${OUTPUT} catalogRevision=${catalogRevision} expiresAt=${expiresAt} catalogVersion=${catalogVersion} sources=${nextEntries.length}`)
}

main().catch(err => {
  console.error(err)
  process.exitCode = 1
})
