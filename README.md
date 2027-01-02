# XIAOYU Music

> 一款由 **XIAOYUgcs** 基于开源项目 [LX Music](https://github.com/lyswhut/lx-music-desktop)（Apache-2.0）v2.12.7 二次开发的桌面音乐播放器。
>
> 本仓库用于发布 **XIAOYU Music** 的安装包、升级包、自动更新文件与使用说明。本项目为个人改版，不代表 LX Music 官方，也未获得原作者的背书。

## 下载与安装

最新版本请到 [GitHub Releases](https://github.com/XIAOYUgcs/XIAOYU-Music/releases) 下载：

| 文件 | 用途 |
| --- | --- |
| `XIAOYU-Music-v2.13.10-x64-Setup.exe` | 首次安装（推荐）。按向导安装，默认只为你当前用户安装 |
| `XIAOYU-Music-v2.13.10-x64-Upgrade.exe` | 手动覆盖升级包：安装过一次后，以后双击即可覆盖程序文件并重启 |

- 安装包没有数字签名，Windows SmartScreen 可能提示“未知发布者”，请核对 Release 页面或交付目录中的 SHA-256。
- 首次启动会出现许可协议与欢迎提示，勾选接受即可。
- 新版安装包使用独立的安装标识，不会覆盖官方 LX Music；可以与官方版共存，但建议不要同时运行两个版本写同一份数据。
- 用户数据保存在 `%APPDATA%\XIAOYU-Music`。**首次启动会自动从旧目录 `%APPDATA%\lx-music-desktop\LxDatas` 复制一份旧数据**（如果新目录尚不存在），原数据保留不变。便携模式（程序目录存在 `portable` 文件夹）继续使用便携目录的数据。

## 自动更新提醒（2.12.8 起，2.13.6 起 GitHub 单源）

从 XIAOYU Music 2.12.8 开始，安装在电脑上的版本会通过 `electron-updater` 自动检查新版本；从 **2.13.6** 起暂停使用腾讯云 COS，自动更新统一通过 **GitHub Releases** 检查和下载：

1. 更新元数据从 `XIAOYU-Music` 仓库的 GitHub Releases 读取：`latest.yml`、最新版 `Setup.exe`、对应的 `.exe.blockmap`、`version.json`（以及可选的 `Upgrade.exe`、`SHA256SUMS.txt`）。
2. 客户端启动时（以及设置里的“软件更新 → 检查更新”）会读取 GitHub 的 `latest.yml`；发现新版本后会弹出更新窗口，显示版本说明，可点击“下载更新”，下载完成后“立即重启更新”。
3. 旧的 `LX Music DIY 2.12.7` 或官方版没有指向本仓库的更新配置，**需要手动安装一次 XIAOYU Music 2.12.8 安装包**；之后的新版本即可收到更新提醒。
4. 如果选择“忽略更新该版本”，可在设置里的版本更新窗口重新检查。
5. 腾讯云 COS 暂时停用（免费额度仅抵扣标准存储，外网下行流量和请求仍会计费）；只有显式设置运行时环境变量 `XIAOYU_UPDATE_COS_URL` 时才启用 COS 源。

> 注意：请以正式版（非 Draft、非 Pre-release）发布，`latest.yml` 与安装包的版本号、文件名必须与 `version.json` 对应。详细发布步骤见下文。

## 界面与功能亮点

- **主题皮肤与黑胶唱片机（2.13.4 / 2.13.5）**：右上角主题切换器升级为 12 款皮肤：极光玻璃、樱语、海盐、薄荷、暖阳、星夜、羊年新春、水墨、晨曦、森屿、霓虹、雪境；其中晨曦/森屿/霓虹/雪境与羊年新春使用 AI 场景素材，羊年主题带真实 3D 小羊与灯笼。播放详情页使用 Blender 5.3 俯视分件唱片机（随主题切换材质配色），播放时唱臂合拢落针，暂停时唱臂抬起打开，唱片暂停保留当前角度。
- **自定义源管理升级（2.13.5）**：支持多选文件批量导入、递归扫描音源文件夹（`.js`）、以及将多个音源合并为单个新音源；同平台重复歌曲自动去重并优先保留最高音质，请求失败自动回退。合并时可选择已导入音源或本地文件/文件夹。弹窗统一为圆角玻璃风格。
- **在线音源中心（2.13.7）**：在「设置 → 自定义源 → 自定义源管理 → 在线音源中心」中可搜索、按可安装/已安装/可更新筛选社区音源，并一键安装、批量安装、检查更新、更新、回滚和卸载。目录使用 Ed25519 签名，签名包含序号与有效期；客户端持久化最高序号拒绝重放、过期后禁止安装或更新，缓存每次读取都重新验签，刷新失败时才回退到上次有效缓存。脚本下载强制 HTTPS 与 SHA-256 校验；更新前自动备份旧版本，回滚前校验备份哈希，可一键回滚；回滚后的源默认不参与「更新全部」，需手动更新以避免覆盖主动回滚结果；批量失败项会逐项列出并可重试。目录静态托管在 GitHub，不需要自建服务器。第三方脚本在独立隐藏窗口中运行，禁用 Node 集成并拒绝权限/新窗口，仅通过受限桥接通信；权限边界详见 [source-center/README.md](source-center/README.md)。
- **音源市场持续更新（2.13.10）**：在线音源目录扩展到 65 个社区音源 / 30 个已审核公开仓库，GitHub Actions 每 30 分钟自动重新校验并签名目录，同时移除上游已删除的失效脚本；新上游仓库须人工审核，核心源与既有非核心逻辑 ID 均绑定可信来源仓库，目录异常缩水会拒绝发布。在线音源中心移除重叠的小刷新图标，改为「手动检查更新」按钮并放在「自动更新」左侧；关闭按钮热区增大到 36px，窗口在窄屏下保持居中对称。客户端自动更新失败时 10 分钟后自动重试，已实测 fish_music 与杰翔聚合音源的自动升级。
- **自动更新修复（2.13.9）**：在线音源中心的自动更新改为启动约 30 秒后及此后每 3 小时强制刷新签名目录（仍校验 Ed25519/序号/有效期，失败回退缓存），不再因本地 6 小时目录缓存而漏掉刚发布的上游新版。fish_music 目录源改为直接跟随作者官方版本清单与脚本入口，镜像滞后时不会将目录降级到旧版。
- **音源市场与自动更新（2.13.8）**：在线音源中心自动聚合 16 个公开仓库的 62 个社区音源，GitHub Actions 每 30 分钟扫描上游、去重择优并用 Ed25519 重签目录；客户端启动后及每 3 小时自动检查，自动更新已安装且未回滚的音源并保留回滚能力。新增全选当前筛选、多选、批量安装、更新全部与一键部署（安装并设为当前优先音源）。修复小窗口下自定义源管理/在线导入/合并音源弹窗右侧被裁切的问题。
- **歌词体验升级（2.13.5）**：播放详情页与桌面歌词的滚动、放大、高亮节奏更同步；当前行放大不再挤压或推偏整列歌词。桌面歌词改为透明无背景，锁定/置顶后只显示歌词，悬浮时顶部控制栏居中显示，适配各种桌面壁纸。
- **设置精简（2.13.5）**：移除“主题颜色”、“启用下载功能”（下载功能常驻）与播放栏进度条样式选项；播放栏歌词按钮文字改为「词」。
- **桌面歌词升级（2.13.6）**：新增 9 款歌词主题（自动/极光玻璃/樱语/薄荷/海盐/霓虹/影院/夜幕/水墨），取消旧字体颜色设置；控制栏移到歌词上方并胶囊化；未锁定悬停显示极淡玻璃边界框，锁定悬停约 1 秒显示解锁按钮。
- **全屏过渡（2.13.6 / 2.13.8）**：双击顶部进入/退出全屏，使用当前画面快照遮罩 + 单次原生 setFullScreen + GPU 合成缩放淡出，避免逐帧设置窗口尺寸造成的卡顿与清屏感；退出时在原生切换完成后再恢复不可缩放样式，避免窗口卡在全屏尺寸。
- **收藏的歌单与分享导入（2.13.4）**：已创建的歌单可点星标收藏，侧栏新增“收藏的歌单”分区。分享歌单可复制“分享文本 + 口令”或存为 `.xyplaylist` 文件；导入时可粘贴好友的分享文本/口令/链接，也可选择文件，导入后自动加入“收藏的歌单”。
- **桌面窗口与交互（2.13.4 / 2.13.6）**：顶部空白处可按住拖动窗口、空白处双击进入/退出全屏（2.13.6 起为平滑动画过渡）；窗口右侧、底部与右下角可按住缩放（最小 900×600），各种尺寸下界面自适应。歌单/搜索/排行榜列表支持双击播放、右键菜单、表头拖拽调列宽、双击复位；排行榜左侧榜单恢复平滑滑块。
- **自动更新（2.13.6）**：暂停使用腾讯云 COS，默认通过 GitHub Releases 检查并下载更新。
- **排行榜音源下拉修复（2.13.1）**：修复排行榜右上角“音源选择”下拉在部分窗口尺寸下被歌曲列表遮挡、显示不全的问题。
- **搜索自动去重（2.13.0）**：聚合搜索时同名、同歌手、同版本的歌曲只展示一条；优先保留当前可播放音源，再按 `flac24bit > flac > wav > ape > 320k > 192k > 128k` 选择最高音质。列表顶部显示本次合并数量，可一键切换“查看全部原始结果”；单源搜索只按同源 ID 精确去重。
- **多源自动回退（2.13.0）**：点击播放或下载时，若首选音源不可用会自动尝试同首歌曲的其他可用音源；右键歌曲可手动“切换播放源”，查看全部候选来源。
- **更安心的队列与歌单（2.13.0）**：播放队列与歌单中删除歌曲后 5 秒内可撤销；异常退出后恢复上次播放队列；支持歌单归属查询、歌单体检查（本地文件缺失、在线音源失效检测与自动替换/移除）、本地文件夹“刷新新增歌曲”和“重定位本地文件夹”。
- **更多实用能力（2.13.0）**：M3U8 歌单导入/导出、首页“今日热搜”与“最近播放”、设置搜索、更新弹窗重做（下载进度、稍后提醒、跳过版本、历史版本说明）；搜索清空/切换来源/翻页时的并发请求不再错乱回填。
- 极光玻璃（Aurora Glass）浅色界面：珊瑚橙与冰蓝渐变、玻璃卡片与黑胶唱片动效。
- 发现音乐首页：当前歌曲主视觉卡片、“接下来播放”队列、每日推荐与最近常听。
- “正在播放”独立页面（侧栏入口，取代原“试听列表”）：
  - 小窗口紧凑布局，一屏约 5 行队列；
  - 全屏/宽屏自动切换左右双栏（左侧音乐与歌词、右侧独立队列，含歌手/专辑列）；
  - 队列行可一键立即播放或垃圾桶移出；当前播放行与侧栏高亮实时按 DOM 测量对齐，全屏/缩放均不错位；
  - 歌词预览按 LRC 时间戳跟随播放，当前句高亮。
- 播放详情页：封面取色柔焦背景、封面下方标题/歌手/专辑、放大并高亮当前歌词、制作信息自动弱化、左上角圆形返回按钮。
- 底部播放器：悬浮玻璃播放条、可点击/拖动的波形进度条、宽屏自适应；右下角“播放列表”按钮弹出 420×480 队列浮层（支持立即播放、移出、查看完整列表、Esc/点外关闭），不再强制跳转页面。
- 下载格式：右键歌曲 → 下载，可选择 **MP3（最佳音质）**（自动选取源站可用的 320K → 192K → 128K MP3，不转码）或其它可用格式；批量下载同样支持。下载列表品质列直接显示 `MP3 · 320K`、`FLAC` 等最终格式。
- 设置页、搜索页、歌单页、排行榜的间距、对比度与浮层已统一优化；应用图标、Logo、关于页、协议、托盘与窗口标题均替换为 XIAOYU Music。

## 更新发布流程（维护者）

1. 修改 `package.json` 和 `package-lock.json` 的版本号（例如 `2.12.9`），更新 `publish/version.json` 的 `version`、`desc` 与 `history`。
2. 在 Windows PowerShell 中构建（路径按实际环境调整）：

```powershell
$root = 'D:\deepseek测试\lx-music-desktop'
Set-Location $root
& 'F:\nodejs\npm.cmd' run lint
& 'F:\nodejs\node.exe' 'node_modules\typescript\bin\tsc' --noEmit -p src/renderer/tsconfig.json --skipLibCheck
& 'F:\nodejs\npm.cmd' run build:theme
& 'F:\nodejs\npm.cmd' run build:renderer
& 'F:\nodejs\npm.cmd' run build:main
& 'F:\nodejs\node.exe' build-config/pack.js
```

3. 打包（本机使用 ASCII 临时目录，避免 NSIS 中文路径问题；`electronDist` 指向已安装的 Electron）：

```powershell
$env:ELECTRON_DIST = "$root\node_modules\electron\dist"
$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
$env:TEMP = "$root\.nsis-tmp"; $env:TMP = "$root\.nsis-tmp"
New-Item -ItemType Directory -Force $env:TEMP | Out-Null
& 'F:\nodejs\node.exe' build-config/build-pack.js target=dir
& 'F:\nodejs\node.exe' build-config/build-pack.js target=win arch=x64 type=setup
& 'F:\nodejs\node.exe' build-config/build-upgrade.js
```

4. 把发布文件集中到 `release\`：

```powershell
& 'F:\nodejs\node.exe' build-config/build-release.js
```

5. 发布更新（GitHub Releases 单源）：
   - 在 GitHub 的 `XIAOYUgcs/XIAOYU-Music` → Releases 创建 `vX.Y.Z` 正式 Release，上传 `release\` 下的 6 个文件（`Setup.exe`、`.blockmap`、`latest.yml`、`version.json`、`Upgrade.exe`、`SHA256SUMS.txt`）；
   - 同时更新仓库根目录的 `README.md` 与 `version.json`。客户端下一次检查即可通过 GitHub Releases 收到更新。

> 腾讯云 COS 暂时停用，发布不再上传 COS；自动更新与版本说明均读取 GitHub Releases / 仓库根目录。发布辅助脚本与本地凭据请勿上传仓库或交付目录。

## 从源码构建 / 开发

环境：Windows 10/11 x64、Node.js、npm、Git；依赖已安装在本地环境。基础脚本与上游 LX Music 相同：

```powershell
npm install
npm run dev
npm run lint
npm run build:renderer
npm run build:main
```

主要改造文件：`build-config/build-pack.js`（品牌、appId、GitHub publish、NSIS 身份）、`build-config/upgrade.nsi` 与 `build-upgrade.js`（独立升级包）、`src/main/app.ts`（新用户数据目录与旧数据迁移）、`src/renderer/utils/update.js`（更新信息地址）、`src/renderer/components/layout/*`（界面与关于/协议/更新弹窗）等。

## 在线音源中心目录维护

- 目录文件：仓库根目录的 `sources-index.json`，由客户端自动读取并验签；公钥内置在 `src/main/modules/sourceCenter/config.ts`。
- 生成签名目录：维护者本地准备 Ed25519 私钥（不进入仓库），执行 `node build-config/build-sources-index.js`，脚本会拉取各脚本、计算 SHA-256、写入 `catalogRevision` / `indexRevision` / `expiresAt` 并签名输出 `sources-index.json`。环境变量 `SOURCE_CENTER_PRIVATE_KEY` 可指定私钥路径；`SOURCE_INDEX_EXPIRES_AT` 可显式设置有效期（ISO 时间），未设置时默认签发 45 天有效。
- 发布：把更新后的 `sources-index.json` 提交到仓库根目录即可；客户端会校验签名、序号与脚本哈希。签名目录序号只能递增，同序号不同内容会被拒绝；目录过期后客户端只允许卸载/回滚已安装源，安装与更新会被禁用，需先重新签发并刷新目录。
- 新增/升级音源：请在目录条目中同步提升 `revision`（内容有变化时），客户端的「检查更新/更新全部」会按目录版本更新并保留可回滚备份。
- 安全说明：自定义源是第三方 JavaScript 脚本，安装后在本机运行。音源中心只保证目录来源与下载内容未被篡改（完整性校验），不能保证脚本没有恶意行为或长期可用，请只安装信任的来源。

## 许可与致谢

- 本项目基于 **LX Music 桌面版**（[lyswhut/lx-music-desktop](https://github.com/lyswhut/lx-music-desktop)）修改，遵循 **Apache License 2.0**。原项目的版权、许可证与声明保留在 `LICENSE` 与 `THIRD-PARTY-NOTICES.md` 中。
- 界面设计参考了 nano-banana 生成的视觉样图，以及 MIT 许可的 [xiaxia-motion-library](https://github.com/xiaxia-motion/xiaxia-motion-library) 中的部分动效思路（仅借鉴设计，未嵌入其源码）。
- 本仓库的改版代码、界面与发布由 XIAOYUgcs 维护；如喜欢，欢迎在 GitHub 给一个 Star。
