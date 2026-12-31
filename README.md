# XIAOYU Music

> 一款由 **XIAOYUgcs** 基于开源项目 [LX Music](https://github.com/lyswhut/lx-music-desktop)（Apache-2.0）v2.12.7 二次开发的桌面音乐播放器。
>
> 本仓库用于发布 **XIAOYU Music** 的安装包、升级包、自动更新文件与使用说明。本项目为个人改版，不代表 LX Music 官方，也未获得原作者的背书。

## 下载与安装

最新版本请到 [GitHub Releases](https://github.com/XIAOYUgcs/XIAOYU-Music/releases) 下载：

| 文件 | 用途 |
| --- | --- |
| `XIAOYU-Music-v2.13.5-x64-Setup.exe` | 首次安装（推荐）。按向导安装，默认只为你当前用户安装 |
| `XIAOYU-Music-v2.13.5-x64-Upgrade.exe` | 手动覆盖升级包：安装过一次后，以后双击即可覆盖程序文件并重启 |

- 安装包没有数字签名，Windows SmartScreen 可能提示“未知发布者”，请核对 Release 页面或交付目录中的 SHA-256。
- 首次启动会出现许可协议与欢迎提示，勾选接受即可。
- 新版安装包使用独立的安装标识，不会覆盖官方 LX Music；可以与官方版共存，但建议不要同时运行两个版本写同一份数据。
- 用户数据保存在 `%APPDATA%\XIAOYU-Music`。**首次启动会自动从旧目录 `%APPDATA%\lx-music-desktop\LxDatas` 复制一份旧数据**（如果新目录尚不存在），原数据保留不变。便携模式（程序目录存在 `portable` 文件夹）继续使用便携目录的数据。

## 自动更新提醒（2.12.8 起，2.13.1 国内源优先）

从 XIAOYU Music 2.12.8 开始，安装在电脑上的版本会通过 `electron-updater` 自动检查新版本；从 **2.13.1** 起升级为双源：

1. **腾讯云 COS 国内源优先**：`https://xiaoyu-music-updates-1590810241.cos.ap-chongqing.myqcloud.com/updates/`（重庆地域、公有读私有写，只存放公开的更新文件）。客户端先读取这里的 `latest.yml` 和 `version.json`；检查失败、没有可用更新或下载失败时，自动回退到 **GitHub Releases** 再检查/下载一次。
2. 每次发布正式 Release 时，需要把同一组文件发布到 GitHub Releases，并同步上传到 COS 的 `updates/` 目录：`latest.yml`、最新版 `Setup.exe`、对应的 `.exe.blockmap`、`version.json`（以及可选的 `Upgrade.exe`、`SHA256SUMS.txt`）。
3. 客户端启动时（以及设置里的“软件更新 → 检查更新”）会先读取 COS 的 `latest.yml`；发现新版本后会弹出更新窗口，显示版本说明，可点击“下载更新”，下载完成后“立即重启更新”。如果国内源不可用，会自动改用 GitHub Releases，用户无需手动切换。
4. 旧的 `LX Music DIY 2.12.7` 或官方版没有指向本仓库的更新配置，**需要手动安装一次 XIAOYU Music 2.12.8 安装包**；之后的新版本即可收到更新提醒。
5. 如果选择“忽略更新该版本”，可在设置里的版本更新窗口重新检查。

> 注意：请以正式版（非 Draft、非 Pre-release）发布，`latest.yml` 与安装包的版本号、文件名必须与 `version.json` 对应。详细发布步骤见下文。

## 界面与功能亮点

- **主题皮肤与黑胶唱片机（2.13.4）**：右上角主题切换器升级为 12 款皮肤：极光玻璃、樱语、海盐、薄荷、暖阳、星夜、羊年新春、水墨、晨曦、森屿、霓虹、雪境；其中晨曦/森屿/霓虹/雪境与羊年新春使用 AI 场景素材，羊年主题带真实 3D 小羊与灯笼。播放详情页使用 Blender 5.3 建模渲染的黑胶唱片机（石墨黑机身、铜环、金属唱臂、真实黑胶纹理），播放时唱片旋转、暂停时停转并保留当前角度，播放页仍保留主题极光与粒子动效。
- **自定义源管理升级（2.13.5）**：支持多选文件批量导入、递归扫描音源文件夹（`.js`）、以及将多个音源合并为单个新音源；同平台重复歌曲自动去重并优先保留最高音质，请求失败自动回退。合并时可选择已导入音源或本地文件/文件夹。弹窗统一为圆角玻璃风格。
- **歌词体验升级（2.13.5）**：播放详情页与桌面歌词的滚动、放大、高亮节奏更同步；当前行放大不再挤压或推偏整列歌词。桌面歌词改为透明无背景，锁定/置顶后只显示歌词，悬浮时顶部控制栏居中显示，适配各种桌面壁纸。
- **设置精简（2.13.5）**：移除“主题颜色”、“启用下载功能”（下载功能常驻）与播放栏进度条样式选项；播放栏歌词按钮文字改为「词」。
- **主题唱片机（2.13.5）**：播放详情页唱片机改为随主题变化的俯视分件（8 款材质配色）；播放时唱臂合拢落针，暂停时唱臂抬起打开，暂停时保留唱片旋转角度。
- **收藏的歌单与分享导入（2.13.4）**：已创建的歌单可点星标收藏，侧栏新增“收藏的歌单”分区。分享歌单可复制“分享文本 + 口令”或存为 `.xyplaylist` 文件；导入时可粘贴好友的分享文本/口令/链接，也可选择文件，导入后自动加入“收藏的歌单”。
- **桌面窗口与交互（2.13.4）**：顶部空白处可按住拖动窗口、空白处双击进入/退出全屏（带 130ms 遮罩过渡，避免大卡片闪烁）；窗口右侧、底部与右下角可按住缩放（最小 900×600），各种尺寸下界面自适应。歌单/搜索/排行榜列表支持双击播放、右键菜单、表头拖拽调列宽、双击复位；排行榜左侧榜单恢复平滑滑块。
- **自动更新双源（2.13.1）**：默认优先腾讯云 COS 国内更新源，检查或下载失败时自动回退到 GitHub Releases；更新说明同样国内源优先。国内访问更新更快、更稳定，无需手动切换更新渠道。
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

5. 发布更新（国内源 + GitHub 双源）：
   - 将 `release\` 下的 6 个文件（`Setup.exe`、`.blockmap`、`latest.yml`、`version.json`、`Upgrade.exe`、`SHA256SUMS.txt`）上传到 COS 桶 `xiaoyu-music-updates-1590810241`（重庆）的 `updates/` 目录；
   - 在 GitHub 的 `XIAOYUgcs/XIAOYU-Music` → Releases → Draft a new release：Tag 填 `vX.Y.Z`（Create new tag on publish），标题 `XIAOYU Music vX.Y.Z`，上传同一组 6 个文件，发布 Release（不要勾选 Draft / Pre-release）；
   - 同时更新仓库根目录的 `README.md` 与 `version.json`。客户端下一次检查即可通过 COS 收到更新；COS 不可用时会自动回退到 GitHub Releases。

> 发布辅助脚本与 COS 密钥请只保存在本地（不要上传仓库或交付目录）。自动更新元数据固定读取 `https://xiaoyu-music-updates-1590810241.cos.ap-chongqing.myqcloud.com/updates/latest.yml`（失败回退 GitHub Releases 的 `latest.yml`）；版本说明读取 COS 的 `updates/version.json`，失败再回退 GitHub Releases / 仓库根目录。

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

## 许可与致谢

- 本项目基于 **LX Music 桌面版**（[lyswhut/lx-music-desktop](https://github.com/lyswhut/lx-music-desktop)）修改，遵循 **Apache License 2.0**。原项目的版权、许可证与声明保留在 `LICENSE` 与 `THIRD-PARTY-NOTICES.md` 中。
- 界面设计参考了 nano-banana 生成的视觉样图，以及 MIT 许可的 [xiaxia-motion-library](https://github.com/xiaxia-motion/xiaxia-motion-library) 中的部分动效思路（仅借鉴设计，未嵌入其源码）。
- 本仓库的改版代码、界面与发布由 XIAOYUgcs 维护；如喜欢，欢迎在 GitHub 给一个 Star。
