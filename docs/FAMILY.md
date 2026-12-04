# 水獭家族：架构 · 素材 · 发版

家族唯一说明。Agent 入口：`.cursor/skills/otter-library/SKILL.md`（指向本文）。

## 仓库

| 仓 | 职责 | 文档放哪 |
|----|------|----------|
| `otter-library/` | 素材真相，与 OSS 同构 | 本仓 `README.md`（路径）+ 本文（流程） |
| `otter-site/` | CLI、`family.json`、`otter_kit`、官网 | **本文** + `tool/expr_keys.md` |
| `otter-git` / `otter-tools` | 桌面 App | 各仓 `README.md`（怎么跑 / 发版） |
| `otter-gametime` | 移动 App | `README.md` + `store/`（上架文案，不进包） |
| `otter-link` | 全端代理 App（源码仅推私有 Codeup） | 本仓 `README.md` |
| `otter-link-site` | 水獭连接独立官网 + GitHub Release 产物仓 | 本仓 `README.md` |
| `otter-films/` | 片子工程 | 各片子目录 `SPEC.md` / `README.md` |

**原则**：家族流程与路径只维护本文；进安装包的说明写在 App 仓；不进包的素材只在 `otter-library` / OSS。

## 本地 ↔ OSS（同构，无 `latest/`）

```
otter-library/{expr,common,catalog,otter-*}/  ↔  library/{same}/
otter-library/private/                        ↔  library/private/
```

| 区 | 路径 | 说明 |
|----|------|------|
| 公用 | `expr/{still,anim}/{270,540}` · `common` · `catalog` | 家族共用 |
| App | `{app}/`（icon · splash · shots · macos/windows/ios/android · games/ai/store…） | 按项目分 |
| 母版 | `private/master` · `private/source` · `private/expr`（含 1080） | 仅发版机 |
| 安装包 | `library/release/{app}/v{ver}/` | 只留当前 download 版 |

同内容**硬链**，禁止再拷一份。不保留旧 `library/latest/` 或类型顶栏 `brand|media|badges|…`。

### 版本字段（勿混）

| 字段 | 含义 | 谁涨 |
|------|------|------|
| `family.libraryVersion` | 与家族主版本对齐 | `lib publish --version` |
| `family.libraryBuild` | 仅 OSS/素材树世代 | `lib publish --bump` |
| App `pubspec` | 安装包 version+build | `ship` / 商店发版 |

展示 `3.2.0+N` 里加号后是 **libraryBuild**，不是 App `+N`。

## CLI（在 otter-site 或 App 内 `./tool/otter`）

```bash
./tool/otter check              # 契约
./tool/otter check .            # 再查当前 App（瘦包无 anim）

./tool/otter lib pull           # OSS → 本地 library
./tool/otter lib brand          # private/master → {app}/ + common/
./tool/otter lib export         # source → private/expr，270/540 硬链到 expr/
./tool/otter lib publish --bump --keep-none --notes "…"

./tool/otter assets             # 默认：brand + still/270（进包）
./tool/otter assets pull expr full   # 仅开发预览才拉 anim 进工程

./tool/otter package [--notarize|--skip-build|--keep-old]
./tool/otter ship --no-wait --push
./tool/otter mirror <app> <ver>
./tool/otter status <app>
./tool/otter film pull|ingest <app>
```

脚本对照：`sync_oss.py` · `app/assets.py` · `release/ship.py` · `release/release.py` · `check.py`。

代理：`NO_PROXY` 含 `.aliyuncs.com`。

## 表情契约

钥匙清单：`tool/expr_keys.md`。

1. 改清单 + `private/source`
2. `lib export` → `lib publish`
3. 各 App：`./tool/otter assets`
4. `./tool/otter check` / `check .`
5. 若改路径布局：升 `otter_kit` tag → 三端 `pubspec` ref

| 用途 | 路径 |
|------|------|
| 包内静帧 | `assets/otter/expr/still/270/<key>.webp` |
| OSS 动图 | `library/expr/anim/{270\|540}/` |
| 游时徽章 | `library/otter-gametime/badges/`（包内同步一份） |

禁止：`still_270` · `anim_270` · `expr/v3/` · `config/family.json` · 工程内长期堆 `anim/` · `library/latest/`。

## 发版

### 全家族通用规则（打包 · 命名 · 提交）

- **macOS 打包统一入口**：在各 App 根目录优先执行 `./tool/otter package`（正式发布加 `--notarize` 签名公证），自动读取 `otter.json` 的 `package` 段并调用 `tool/pre-package.sh`。
- **DMG / ZIP 必含内容**：DMG 根目录必须包含 `<应用名>.app`、`Applications` 快捷方式和 `安装说明.txt`；ZIP 包含 `<应用名>.app` 和 `安装说明.txt`（全家族 `otter-git`、`otter-tools`、`otter-link` 一致）。
- **产物命名与清理**：
  - 本地 `dist/` 统一带版本号与时间戳：`<File>-<版本>-<平台>-<架构>-<YYYYMMDD-HHMM>.<ext>`（例如 `OtterLink-2.0.6-macos-arm64-20261205-0225.dmg`）。
  - 上传至 GitHub Release / OSS 时转为稳定文件名（例如 `OtterLink-macos-arm64.dmg`），保证官网与更新检测链接稳定。
  - 每次发版完成后清理 `dist/` 中的旧版或过时构建，仅保留当前版本产物。
- **Git 提交规范**：提交信息统一使用简体中文 Conventional Commits（如 `feat(...)`、`fix(...)`、`release:`、`chore(...)`）。

### 桌面（Git / Tools）

```bash
./tool/otter check
cd ../otter-git && ./tool/otter assets && ./tool/otter ship --no-wait --push
# Win 齐后：./tool/otter mirror otter-git <版本>
```

### 游时（otter-gametime，移动）

- iOS：App Store（Apple ID 见 `family.json` → `apps.otter-gametime.stores.ios`）
- Android **上架 / 官网 APK：只打 `android-arm64`（64 位）**，禁止默认三 ABI 胖包；`android/app/build.gradle.kts` 须 `ndk.abiFilters = arm64-v8a`，避免插件残留其它 ABI
- 产物：`OtterGameTime-android.apk`（arm64-only）再打成 `OtterGameTime-android.zip`  
  - 国内：`files.android` = **zip** → OSS  
  - 海外：`files.android_apk` = **apk** → GitHub Release（OSS 默认域禁裸 `.apk`）  
  - zip + apk 都上传 `library/release/otter-gametime/v{version}/` 与 GitHub Release
- 命令：

```bash
cd ../otter-gametime
fvm flutter build apk --release --target-platform android-arm64
cp build/app/outputs/flutter-apk/app-release.apk dist/OtterGameTime-android.apk
cd dist && zip -j OtterGameTime-android.zip OtterGameTime-android.apk
# 在 otter-site：./tool/otter publish otter-gametime <version> dist路径/{zip,apk}
```

- 商店图：`otter-library/otter-gametime/store/`；文案：App 仓 `store/`

### 水獭连接（otter-link，独立发版）

- **仓库隔离**：`otter-link` 源码仓仅推送阿里云 Codeup 私有仓 `origin`（`NO_PROXY` 须含 `.aliyuncs.com`），严禁将源码推送到 GitHub；公开仓 `ShaoAsher/otter-link` 仅用于承载独立官网（`otter-link-site`）与 GitHub Release 安装包。
- **三端构建**：
  - macOS：在 `otter-link/` 下走 `./tool/otter package`（正式发布加 `--notarize`），前置脚本 `tool/pre-package.sh` 自动内置 `sing-box` 并随 DMG/ZIP 生成 `安装说明.txt`；本地产物保留版本号与时间戳。
  - Android：`flutter build apk --release --target-platform android-arm64`，本地复制为 `dist/OtterLink-<版本>-android-arm64-<YYYYMMDD-HHMM>.apk`。
  - iOS：`flutter build ipa --release --export-options-plist=ios/ExportOptions.plist` 上架 App Store。
- **Release 与官网同步**：上传 `OtterLink-macos-arm64.dmg`、`OtterLink-macos-arm64.zip`、`OtterLink-android-arm64.apk` 至 GitHub Release `v<版本>`，并同步更新 `otter-link-site/releases.json` 与 `otter-link-site/index.html` 后推送。

**官网**：Pages 读 `family.json`；素材 `data-brand` / `data-media` / `data-expr` 走 `shared/family.js`。

## 官网 family.js

- `data-media` → `family.media`（`…/library/{app}/`）；含 `shots/…`、`promo.mp4` 等
- `data-brand` → `family.brand`（`…/library/`），值如 `otter-git/icon.png`
- `data-expr` → `family.expr`
- 国内下载 OSS，海外 GitHub Release

## 不要做

- 用 Git 管母版大文件
- 不进包的资源丢进 App 工程目录
- 同内容再拷一份（应用硬链）
- 只改 App 资源路径不升 kit
- Windows CI 里 `ci_upload.py git`（必须 `otter-git`）
- 保留或兼容 `library/latest/` / 旧类型顶栏
- 游时 Android 上架 / OSS 下载打三 ABI 胖包（必须 `--target-platform android-arm64`）
- 打 macOS DMG 漏掉 `安装说明.txt`，或本地 `dist/` 产物漏掉版本号与时间戳
- 发版后在 `dist/` 长期堆积旧版产物
- 将 `otter-link` 源码推送到 GitHub（仅限私有 Codeup）
