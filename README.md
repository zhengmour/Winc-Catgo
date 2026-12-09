# Winc-Catgo

Winc-Catgo integrates Catgo previews in Winc for Windows x64. Catgo uses the bundled Windows runtime for local files and a managed runtime on the SSH server for remote files.

Download **Winc-Catgo-Portable-windows-x64.zip** from [Releases](https://github.com/zhengmour/Winc-Catgo/releases/latest), extract the complete folder, and launch **winc.exe**. Use **Settings → About → Software Update** for subsequent updates. The earlier local-only test build needs this one-time migration. Copy its portable **data/config.json** into the new folder before first launch to keep those settings.

GitHub Actions checks the latest stable releases from [Winc](https://github.com/DEEIX-AI/Winc) and [Catgo](https://github.com/Hello-QM/catgo-LRG) daily. It applies the integration patch to the Winc tag and packages the official Catgo Python wheel for Windows and Linux. It builds the Winc SSH server binaries for x64 and ARM64 Linux. The offline Catgo runtime supports Linux x64 with Python 3.12 and glibc 2.28 or newer. Other supported SSH environments use the remote Python fallback.

The workflow uses its own Ed25519 release key. The app checks both the feed and the payload. Build failures leave the prior release active. Maintainers can trigger the workflow manually from Actions. If an upstream change conflicts, refresh the patch against the new tag before retrying.
