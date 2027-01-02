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
- 在线更新失败时只使用此前验签通过的本地缓存，不降级使用未验签内容。
- 保留上一个版本脚本用于回滚，删除源时清理对应备份。

## 重新生成目录

在 `lx-music-desktop` 目录下设置 `SOURCE_CENTER_PRIVATE_KEY` 指向离线私钥后运行：

```bash
node build-config/build-sources-index.js
```

私钥不会提交到仓库；仅发布生成的 `sources-index.json`。
