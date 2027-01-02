# XIAOYU Music 在线音源中心目录

`sources-index.json` 是 XIAOYU Music 在线音源中心使用的签名目录。客户端只收录目录中声明的 HTTPS 脚本，并在安装前校验 SHA-256，在加载前校验目录 Ed25519 签名。

## 目录内容

- 音源来自公开 GitHub 仓库，客户端展示原作者、仓库主页、版本与标签。
- 目录只负责发现、安装、更新与回滚，不代表对第三方脚本行为的担保。
- 第三方脚本为用户主动安装的代码，请自行判断是否信任作者与仓库。

## 客户端安全策略

- 目录与脚本只允许 HTTPS。
- 目录最大 1 MiB，单个脚本最大 2 MiB，请求超时 10 秒，重定向后仍要求 HTTPS。
- 脚本安装前必须匹配目录中的 SHA-256；目录必须通过 Ed25519 签名校验。
- 目录签名覆盖 `catalogRevision`、`indexRevision`、`expiresAt`；客户端持久化历史最高 `indexRevision`，拒绝序号降级与同序号不同内容的重放。
- 目录过期后禁止安装与更新（仍可卸载、回滚）；缓存每次读取都会重新验签，刷新失败才回退到上次有效缓存。
- 在线更新失败时只使用此前验签通过的本地缓存，不降级使用未验签内容。
- 保留上一个版本脚本用于回滚，回滚前校验备份哈希；回滚后的源会被标记为需手动更新，不参与「更新全部」，避免批量操作覆盖主动回滚结果；同源写操作串行执行与原子写入，避免并发覆盖；删除源时清理对应备份。
- 完整性校验不代表脚本安全；界面明确提示第三方脚本会在本机运行，请只安装信任的来源。

## 执行环境与权限边界

- 自定义源在独立的隐藏 `BrowserWindow` 中执行（`src/main/modules/userApi/main.ts`），不会注入主界面。
- 该窗口设置 `nodeIntegration: false`、`nodeIntegrationInWorker: false`、`contextIsolation: true`，拒绝权限请求、新窗口与危险导航事件；第三方脚本不能直接访问 Node.js 或 Electron 模块。
- 由于 preload 需要向脚本提供受限桥接，执行窗口为 `sandbox: false`；脚本只能通过 preload 暴露的 `window.lx` 接口与主进程通信。它不是虚拟机或操作系统级沙箱，不能替代对来源的信任判断。

## 重新生成目录

在 `lx-music-desktop` 目录下设置 `SOURCE_CENTER_PRIVATE_KEY` 指向离线私钥后运行：

```bash
node build-config/build-sources-index.js
```

默认有效期为签发后 45 天；发布前建议用 `SOURCE_INDEX_EXPIRES_AT` 明确指定新的到期时间，并保证 `indexRevision` 递增。

私钥不会提交到仓库；仅发布生成的 `sources-index.json`。
