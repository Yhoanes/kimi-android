<div align="center">

  <br/>

  <img src="docs/assets/logo.png" alt="Kimi Code for Android Logo" width="96" height="96" style="border-radius: 22px; margin-bottom: 12px;" />

  <h1 align="center">Kimi Code for Android</h1>

  <p><font color="#7d8590">Standalone <b>Moonshot AI Kimi Code (<code>v2.9.0</code> / Desktop <code>v1.6.0</code>)</b> autonomous coding agent workbench &amp; native <b>ARM64 Android</b> APK — created and engineered by <a href="https://github.com/Yhoanes"><b>Yhoanes</b></a> (zero PRoot, zero Electron, zero cloud relay, zero Gradle).</font></p>

  <p>
    <code>v2.9.0-r1</code> &nbsp;&bull;&nbsp;
    <code>Android 9.0+ (API 28+)</code> &nbsp;&bull;&nbsp;
    <code>Direct Kernel execve() ARM64</code> &nbsp;&bull;&nbsp;
    <code>Vue 3 Desktop UI + xterm.js PTY</code> &nbsp;&bull;&nbsp;
    <code>EN / ZH / ES / AR (Full RTL)</code> &nbsp;&bull;&nbsp;
    <code>Android Keystore AES-256-GCM</code> &nbsp;&bull;&nbsp;
    <code>Native Rust Zstd Bootstrap (~1.3s)</code> &nbsp;&bull;&nbsp;
    <code>Live GitHub ARM64 Plugin Marketplace</code> &nbsp;&bull;&nbsp;
    <code>ADB Bridge / Shizuku + Live OTA</code>
  </p>

  <!-- arm64-suite-badges -->
  <p align="center">
    <a href="https://yhoanes.github.io/kimi-android/"><img src="https://img.shields.io/badge/Website-yhoanes.github.io-5e9eff?style=flat-square&amp;labelColor=0d1117" alt="Official Website" /></a>
    <a href="https://github.com/Yhoanes/kimi-android/releases/latest"><img src="https://img.shields.io/github/v/release/Yhoanes/kimi-android?label=APK%20Release&amp;color=34d399&amp;labelColor=0d1117&amp;style=flat-square" alt="Latest APK Release" /></a>
    <a href="https://discord.gg/BuMGkGCtBv"><img src="https://img.shields.io/badge/Discord-ARM64%20%26%20AI%20Lab-5865F2?style=flat-square&amp;logo=discord&amp;logoColor=white&amp;labelColor=0d1117" alt="Discord Community" /></a>
    <a href="https://yhoanes.github.io/#support"><img src="https://img.shields.io/badge/Sponsor-USDT%20%C2%B7%20Binance-4c8dff?style=flat-square&amp;logo=tether&amp;logoColor=white&amp;labelColor=0d1117" alt="Sponsor Project" /></a>
  </p>

  <br/>

  <img src="docs/assets/hero_workspace.jpg" alt="Kimi Code for Android — Native Desktop-Parity AI Coding Workbench on Android" width="60%" />

</div>

<br/>

---

## Architectural Overview

**Kimi Code for Android (`v2.9.0-r1`)** brings Moonshot AI's official open-source **Kimi Code (`@moonshot-ai/kap-server` + `agent-core-v2` + `minidb` + `tree-sitter-bash` + Vue 3 Desktop Web UI)** directly to Android phones and tablets as a self-contained `75 MB` native ARM64 APK (`com.km.ide`).

Instead of slow `proot-distro` containers, emulated Linux VMs, or remote SSH relays, **Kimi Code for Android** executes directly on mobile ARM64 silicon via Linux kernel `execve()`: combining a zero-dependency **Native Rust + Zstandard JNI bootstrap engine (`libkm_bootstrap.so`)**, an isolated `Node.js v24.22.3 LTS` + `glibc 2.44` ARM64 runtime (`PT_INTERP` + `$ORIGIN` RPATH + `liblse_compat.so` + `@lydell/node-pty` + persistent V8 `NODE_COMPILE_CACHE`), hardware-backed **Android Keystore AES-256-GCM** credential sealing, and a complete **10-byte prefix-parity Android Bionic Linux userspace** (`/data/user/0/com.km.ide/files/usr`) powered by **`km-box`**.

> [!IMPORTANT]
> **10-Byte Native Prefix Parity (`com.km.ide` == `com.termux`):** By engineering an exact 10-byte Android package identifier (`com.km.ide` for release, `com.km.dev` for side-by-side dev builds), the embedded Bionic userspace preserves binary path-length parity with standard Bionic packages — enabling native execution of `bash`, `git`, `ripgrep`, `clang`, `rust`, `python`, `nodejs`, `ffmpeg`, `ghidra`, and `openjdk-21` at physical UFS storage speeds with **zero `PRoot` syscall translation overhead**.

```mermaid
flowchart LR
    UI["Android WebView<br/>Official Kimi Code Vue 3 UI + xterm.js"]
    HOST["Java Host (com.km.ide)<br/>Keystore Vault + SAF + OAuth + OTA"]
    RUST["Rust JNI Engine (libkm_bootstrap.so)<br/>mmap ZIP_STORED + Zstd + ELF Fixup"]
    CORE["Native ARM64 Engine (127.0.0.1:45227)<br/>Node v24.22.3 + kap-server + node-pty"]
    USR["Bionic Linux Userspace (usr/)<br/>km-box, pkg, bash, rg, git, rish"]
    MCP["Live GitHub ARM64 Marketplace<br/>Craft Anything, Video, Device Hub, ADB, GitHub"]

    RUST -->|"~1.3s Cold Extract"| CORE
    RUST -->|"31-Byte Prefix Rewrite"| USR
    UI <-->|"Per-Boot Bearer Auth + WS /api/v1/ws + /api/android/pty"| CORE
    UI <-->|"256-Bit Token @JavascriptInterface + window.kimiDesktop"| HOST
    HOST -->|"Keystore KIMI_CREDENTIAL_SECRET"| CORE
    CORE -->|"Direct Kernel execve() + node-pty"| USR
    CORE <-->|"stdio / HTTP MCP + ~/.kimi-code/skills"| MCP
    HOST -->|"Live catalog.json Sync + SHA-256"| MCP
```

---

## Core Engineering Pillars

| Subsystem | Technical Implementation |
| :--- | :--- |
| **Desktop-Identical Kimi Code Workbench** | Runs Moonshot AI's authentic `kimi-server-v2` (`@moonshot-ai/kap-server` + `agent-core-v2` + `minidb` + `tree-sitter-bash`) and Vue 3 Desktop UI locally on `127.0.0.1:45227` — complete with multi-project workspaces, `Always Ask` interactive approvals, subagents, skills, slash commands, Git worktrees, SSH/Remote Control, `Kimi (kimi.com / kimi.ai)` OAuth, and custom OpenAI/Gemini/Anthropic-compatible BYOK providers. |
| **Interactive ARM64 `xterm.js` Terminal** | Compiles Kimi Code Desktop's full `TerminalPanel` and wires `window.kimiDesktop` to an authenticated WebSocket PTY bridge (`/api/android/pty`) backed by Linux ARM64 `@lydell/node-pty` + native Bionic `bash`, `pkg`, `git`, and `km-box` with zero Termux dependency. |
| **Native Rust + Zstandard Bootstrap (`libkm_bootstrap.so`)** | Memory-maps (`mmap` + `MADV_SEQUENTIAL`) `ZIP_STORED` `.tar.zst` archives directly from the APK with 16 KB page alignment, verifies SHA-256 in memory, extracts `kimi-core.tar.zst` in **~1.3s**, and performs in-place 31-byte ELF, symlink, and shebang prefix fixups (`< 1 ms` manifest-stamp fast-path on daily launches). |
| **Capability-Hardened Security &amp; Keystore Vault** | Seals a persistent 256-bit master secret inside hardware **Android Keystore (`AES-256-GCM`)** passed strictly in memory (`KIMI_CREDENTIAL_SECRET`), binds a randomized WebView interface gated by a per-session 256-bit constant-time `bridgeAuthToken` scrubbed from `window`, enforces canonical Zip-Slip/symlink guards, and uses `0%` idle CPU `inotify` (`FileObserver`) IPC queues. |
| **Native UI Integrations (Zero Floating Overlays)** | All Android features live natively inside Kimi Code's own Vue 3 components via [`patches/kimi-android-parity.patch`](patches/kimi-android-parity.patch) and `window.__KM_ANDROID_PLATFORM__`: **4 Built-in Languages (`English`, `简体中文`, `Español`, `العربية` with full RTL &amp; bidirectional chat/composer support while keeping code/diffs/terminal strictly LTR)**, **`ARM64` Plugin Marketplace** inside **Settings &rarr; Plugins**, **OLED Pure Black** inside **Settings &rarr; General &rarr; Appearance**, **In-App GitHub Releases OTA Updater** inside **Settings &rarr; About** (`UpdateIndicator.vue` + `UpdateDialog.vue`), **Android SAF** folder picker, and **Chrome Custom Tabs OAuth** (`kimicode://oauth-success`). |
| **Native Bionic `km-box` Userspace &amp; Bridges** | Pure-Bionic ARM64 Rust multicall toolkit (`km-box`, `pkg`, `km-daemon`, `km-fix-paths`, `km-notify`), `libkm-go-dns.so` + `libtermux-exec.so` preload shims, `rg`, `bash`, `git`, `curl`, complete `runtime/bin` bridges, and auto-configured `rish` (ADB Bridge / Shizuku). |

---

## Visual Walkthrough

### 1. Native Onboarding, Languages (EN / ZH / ES / AR RTL), Themes &amp; Flexible Model Providers
Choose your language (**English**, **简体中文**, **Español**, or **العربية** with full RTL layout and bidirectional writing), appearance (`System`, `Moon bright`, or `Moon dark`), and sign in seamlessly with **`kimi.com` / `kimi.ai`** via Chrome Custom Tabs — or bring your own API key (**Gemini**, **OpenAI**, **OpenRouter**, **Anthropic**, or local OpenAI-compatible endpoints):

<p align="center">
  <img src="docs/assets/onboarding_welcome.jpg" alt="Kimi Code for Android — Welcome Onboarding &amp; Theme Picker" width="48%" />
  &nbsp;
  <img src="docs/assets/onboarding_providers.jpg" alt="Kimi Code for Android — Kimi OAuth &amp; Custom BYOK Model Providers" width="48%" />
</p>

---

### 2. Live Autonomous ARM64 MCP Execution &amp; Interactive Approvals
Run native compiled ARM64 Rust MCP servers directly on-device inside Kimi Code with interactive **`Approve action?`** prompts (`Approve for session` / `Feedback` / `Reject` / `Approve`), extended Thinking mode, and real-time binary, APK, firmware &amp; packet analysis via **Craft Anything + Ghidra**:

<p align="center">
  <img src="docs/assets/mcp_live_approval.jpg" alt="Kimi Code for Android — Live Craft Anything MCP Tool Approval Prompt" width="48%" />
  &nbsp;
  <img src="docs/assets/mcp_craft_anything_result.jpg" alt="Kimi Code for Android — Verified Craft Anything Reverse Engineering Output" width="48%" />
</p>

---

### 3. Native Plugin Manager (`Settings → Plugins → ARM64`)
Browse, search, refresh, install, toggle, and uninstall **17 Native Android ARM64 MCP Plugins** directly inside Kimi Code's own **Settings &rarr; Plugins &rarr; ARM64** tab — live-synced with [`Yhoanes/antigravity-android-plugins`](https://github.com/Yhoanes/antigravity-android-plugins) with SHA-256 verification, automatic `SKILL.md` syncing into `~/.kimi-code/skills/`, and automatic MCP registration into `~/.kimi-code/cli/mcp.json` &amp; `~/.agents/mcp.json`:

<p align="center">
  <img src="docs/assets/plugins_android_arm64.jpg" alt="Kimi Code for Android — Native Settings Plugins ARM64 Marketplace" width="100%" />
</p>

| Native ARM64 Plugin | Version | Capabilities on Android |
| :--- | :---: | :--- |
| **AGY Video Studio 3D (Rust)** | `v3.0.2` | 18 native Rust MCP tools + **Blender 5.0.0 Headless** (`Cycles` + `OpenImageDenoise`), `blender-3d-director` skill, 48 kHz Rust music/SFX DSP, `h264_mediacodec` 60 FPS GPU encode, CapCut &amp; Shizuku. |
| **PeakCut Pro: Live &amp; AI Clipper** | `v1.0.0` | 12 native Rust MCP tools for hot live-stream clipping (YouTube, Twitch &amp; Kick while live) &amp; `9:16` Shorts with `auto_face` speaker tracking, Split-Screen, karaoke captions &amp; offline `sherpa-onnx`. |
| **AGY Device Hub (Rescue Bridge)** | `v1.0.0` | 14 native Rust MCP tools + `agy-hub` CLI: portable diagnostic &amp; rescue hub for PCs (Windows PowerShell, macOS, Linux over LAN/Tailscale/USB Tethering), USB-C OTG Android devices, and USB-Serial UART consoles. |
| **Remotion Studio Android** | `v1.0.1` | 10 native Rust MCP tools + ported **Remotion `4.0.544`** engine (`musl` Rust compositor + Headless Chromium + `h264_mediacodec` GPU) to program and render 60 FPS React/TypeScript videos. |
| **Craft Anything + Ghidra** | `v0.5.0` | **335 native Rust MCP tools** (`<50 MB` RAM) for ELF/PE/Mach-O, APK/DEX, `.NET`/NativeAOT, WASM, CUDA/PTX, ESP32/UF2, Godot `.pck`, Unity IL2CPP &amp; GameCube/Wii `.dol` + on-demand ARM64 **Ghidra 12.1.4** (`craft-ghidra-setup`). |
| **CLI-Anything Studio &amp; Hub** | `v1.0.0` | 10 native Rust MCP tools + `cli-hub v0.4.1` to browse/install **103+ agent-native CLIs** in `<3s`, run Capability Matrices, and scaffold/validate PEP 420 harnesses (`52/52` checks). |
| **ARTEX Security Suite (3 Plugins)** | `v1.0.0` | **`artex-audit`** (Dual-Graph SQLite WAL + `127.0.0.1:8787` console), **`artex-recon`** (JS bundle/SPA RBAC/Shadow API recon), and **`artex-defense`** (Sigma, Suricata, MITRE ATT&amp;CK v16 &amp; host triage). |
| **Game Studio 2D/3D** | `v2.0.0` | 16 native Rust MCP tools + ARM64 `GDExtension` (`C++`/`Rust`) compiler + 100% local offline signed `.apk` builder and 120–144 FPS Vulkan profiler for **Godot 4.7**. |
| **Unity Studio Android** | `v1.0.0` | 13 native Rust MCP tools + ported **Unity CLI `v1.0.0`** for Unity 6.3 LTS URP 2D/3D scaffolding, deterministic `.meta`/YAML auditing, `$0` GameCI builds, and live `rish` debugging. |
| **AGY ADB Bridge** | `v1.0.1` | Standalone native Rust wireless ADB 6-digit pairing (`127.0.0.1:5555` offline TCP mode — **no external Shizuku app required**), zero-polling mDNS discovery, and Shizuku fallback. |
| **GitHub MCP** | `v2.1.1` | 91 native ARM64 GitHub tools (repositories, PRs, code reviews, Issues, Actions CI/CD logs, security alerts) + native Bionic Git/GH OAuth bridge. |
| **Chrome DevTools MCP** | `v1.10.4` | Headless native ARM64 Chromium automation via Chrome DevTools Protocol (DOM snapshots, network inspection, screenshots, and Core Web Vitals auditing). |
| **Android CLI &amp; Science Suite** | `v1.0+` | On-device APK/DEX inspection, `logcat`/`dumpsys` telemetry, plus structured scientific computing &amp; research skills. |

---

### 4. Native OLED Pure Black, In-App OTA Updates &amp; Agent Controls
Complete Android-tuned desktop settings parity — **General** (native **OLED Pure Black** `#000000` toggle synced to Android system bars &amp; adaptive icons, typography &amp; fonts), **About** (`2.8.1-r2` version badge, live **Check for updates**, **Auto-download updates**, and **Troubleshooting log** export), and **Agent &amp; Sessions** (`Thinking by default`, `Global AGENTS.md`, `Subagent model`, `Steer / Queue`):

<p align="center">
  <img src="docs/assets/settings_general_oled.jpg" alt="Kimi Code for Android — General Settings &amp; Native OLED Pure Black Toggle" width="48%" />
  &nbsp;
  <img src="docs/assets/settings_about_ota.jpg" alt="Kimi Code for Android — About, Real APK Version &amp; Native GitHub Releases OTA Updater" width="48%" />
</p>

<p align="center">
  <img src="docs/assets/settings_agent_sessions.jpg" alt="Kimi Code for Android — Agent Defaults, Global AGENTS.md &amp; Subagent Settings" width="52%" />
</p>

---

## System Requirements

| Component | Minimum | Recommended |
| :--- | :--- | :--- |
| **OS Version** | Android 9.0 Pie (`API 28`) | Android 12 – 16+ |
| **CPU Architecture** | `arm64-v8a` (`aarch64`) | Snapdragon 8 Gen 1+ / Tensor G2+ / Dimensity 9000+ |
| **Memory (RAM)** | `4 GB` | `8 GB – 16 GB` (especially when running Ghidra 12.1.4, Blender, or Chromium) |
| **Free Storage** | `800 MB` (`75 MB` APK + extracted runtime) | `4 GB+` (for `clang`, `rust`, `python`, `openjdk-21`, and Ghidra) |
| **Root Access** | **Not Required** | Optional **AGY ADB Bridge** plugin (or **Shizuku**) for `uid=2000(shell)` |

---

## Installation &amp; Building From Source

### Option A — Install Official Signed Release APK (OTA-Enabled)
1. Download `KimiCode-v2.9.0-r1.apk` from [**GitHub Releases**](https://github.com/Yhoanes/kimi-android/releases/latest).
2. Install on your Android phone or tablet (future releases update seamlessly in-place via **Settings &rarr; About &rarr; Check for updates** with RSA-4096 signing-certificate SHA-256 verification without losing chats, API keys, or workspaces):
   ```bash
   # Via ADB from PC:
   adb install -r KimiCode-v2.9.0-r1.apk

   # Or on-device via AGY ADB Bridge / Shizuku:
   rish -c "pm install -r /sdcard/Download/KimiCode-v2.9.0-r1.apk"
   ```

### Option B — Gradle-Free Deterministic Build Pipeline
**Kimi Code for Android** compiles end-to-end **without Gradle or Android Studio** — on Windows, Linux (`aarch64`/`x86_64`), or directly on Android using JDK 17+, Python `3.14+` (`compression.zstd`), Android SDK Build-Tools (`aapt`, `zipalign`, `apksigner`), Android NDK `clang`, and `rustc` (`aarch64-linux-android`).

Place your production signing configuration at `~/.keys/kimi-signing.env` (or set `KM_RELEASE_KEYSTORE_ENV=/path/to/kimi-signing.env`):

```bash
git clone https://github.com/Yhoanes/kimi-android.git
cd kimi-android

# Production Release APK -> dist/KimiCode-v2.9.0-r1.apk (package: com.km.ide, port: 45227, v3 RSA-4096 signed)
python build.py

# Side-by-Side Dev APK -> dist/KimiCode-dev-v2.9.0-r1.apk (package: com.km.dev, port: 45228)
python build.py --dev
```

---

## Frequently Asked Questions

**Does Kimi Code for Android require Root, Termux, or PRoot?**  
No. It runs **100% natively in Android userspace** inside its own standalone sandbox (`com.km.ide`, port `45227`) with zero Termux dependency and zero `PRoot` overhead — and coexists cleanly side-by-side with other ARM64 IDEs (`Antigravity`, `Qwen Code`, `ZCode`, `Claude`, `OpenCode`, `DeepSeek`, `Codex`).

**Can I use my own API keys (Gemini, OpenAI, OpenRouter, Anthropic) in addition to Kimi?**  
Yes. You can sign in with your **Kimi (`kimi.com` / `kimi.ai`)** account or configure any custom provider directly during onboarding or in **Settings &rarr; Model Providers** (for example, Google AI Studio `gemini-3.1-flash-lite`, OpenRouter, or Anthropic/OpenAI-compatible endpoints).

**How do OTA updates work?**  
Official releases published on [GitHub Releases](https://github.com/Yhoanes/kimi-android/releases) are signed with the dedicated Kimi Code Android production RSA-4096 certificate. The native OTA updater inside **Settings &rarr; About** checks for updates, displays Markdown release notes in Kimi Code's native update dialog, verifies the signing-certificate SHA-256 against the installed APK, and upgrades in-place via Shizuku/`rish` or Android's PackageInstaller while preserving all sessions, credentials, and workspaces.

**How do newly published Android ARM64 plugins appear?**  
The native **ARM64** tab inside **Settings &rarr; Plugins** syncs live with [`Yhoanes/antigravity-android-plugins/main/catalog.json`](https://github.com/Yhoanes/antigravity-android-plugins). Tapping the refresh button pulls newly published ARM64 plugins with SHA-256 verification without needing to rebuild the APK. For **Craft Anything + Ghidra**, all 335 Rust MCP tools work immediately out of the box, and full **Ghidra 12.1.4 + OpenJDK 21** can be installed on demand by running `craft-ghidra-setup` in the integrated terminal.

---

## Repository Structure

```text
kimi-android/
├── app/src/main/           # Hardened Java Android Host (com.km.ide), Keystore Vault, SAF, OAuth & OTA
├── build.py                # Cross-platform deterministic 12-phase Gradle-free APK build orchestrator
├── build/                  # BuildConfig generator (gen_android_config.py) & staging pipeline
├── config/                 # Centralized app identity (app.env), paths & tool declarations
├── core/                   # Zstd-compressed ARM64 Kimi Code core (kimi-core.tar.zst), certs, skills & shims
├── dist/                   # Output directory for aligned & RSA-4096 signed APKs (gitignored)
├── docs/assets/            # Official Kimi Code logo & live Android screenshots for README
├── env/                    # Bionic Linux bootstrap.tar.zst, Rust km-box, libkm-go-dns.so, rg & pkg
├── patches/                # Upstream Kimi Code Android parity patch (kimi-android-parity.patch)
├── tools/                  # Self-contained android.jar, r8.jar & Rust JNI bootstrap (tools/rust-bootstrap)
└── web/                    # Native desktop/Android bridge (__km_android_boot.js) & offline ARM64 catalog
```

---

## License, Copyright &amp; Attribution Terms

**Copyright &copy; 2026 [Yhoanes](https://github.com/Yhoanes)** — Created and engineered by **Yhoanes**. All rights reserved over the standalone Android host architecture, hardware Android Keystore vault integration, native Rust `libkm_bootstrap.so` Zstandard bootstrap engine, `km-box` multicall runtime, capability-hardened WebView &amp; OAuth integration, live GitHub ARM64 Plugin Marketplace integration, build pipeline, documentation, visual assets, and compiled APK distributions.

Built upon upstream open-source **Kimi Code** ([`MoonshotAI/kimi-cli`](https://github.com/MoonshotAI/kimi-cli), Apache License 2.0). See [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE) for full licensing and third-party attributions:

* **Mandatory Attribution (`BY`):** Any copy, fork, redistribution, modified version, derivative work, or binary/APK distribution **must** retain the [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE) files intact, prominently credit **Yhoanes** as the original creator and author of **Kimi Code for Android**, and include a visible link to [https://github.com/Yhoanes/kimi-android](https://github.com/Yhoanes/kimi-android).
* **Strict Non-Commercial Use Only (`NC`):** Selling, monetizing, charging any fee/subscription/paywall, commercial hardware/software bundling, or commercial distribution of this software, modified versions, or its compiled APK binaries is **strictly prohibited** without prior written authorization from **Yhoanes**.

<div align="center">
  <p><font color="#7d8590">Copyright &copy; 2026 <a href="https://github.com/Yhoanes">Yhoanes</a> &nbsp;&bull;&nbsp; <a href="LICENSE">Non-Commercial &amp; Mandatory Attribution License (BY-NC)</a></font></p>
</div>
