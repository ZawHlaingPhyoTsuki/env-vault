# Install / Update

EnvVault is a local desktop app (Tauri). Builds produce native Linux packages.

## Build locally

```bash
pnpm install
pnpm tauri build
```

Artifacts are written to `src-tauri/target/release/bundle/`:

- `deb/EnvVault_<version>_amd64.deb` (Debian/Ubuntu)
- `rpm/EnvVault-<version>-1.x86_64.rpm` (Fedora/RHEL)
- `appimage/EnvVault_<version>_amd64.AppImage` (portable)

> Version numbers in filenames follow `src-tauri/tauri.conf.json`.

## Install (Linux)

**Debian/Ubuntu (.deb):**

```bash
sudo apt install ./src-tauri/target/release/bundle/deb/EnvVault_*_amd64.deb
```

**Fedora/RHEL (.rpm):**

```bash
sudo rpm -Uvh ./src-tauri/target/release/bundle/rpm/EnvVault-*.x86_64.rpm
```

**AppImage (portable):**

```bash
chmod +x ./src-tauri/target/release/bundle/appimage/EnvVault_*_amd64.AppImage
./src-tauri/target/release/bundle/appimage/EnvVault_*_amd64.AppImage
```

(You can move the AppImage anywhere, e.g. `~/.local/bin/`.)

## Update

EnvVault has no auto-updater. To update:

1. Pull/build the new version (`git pull && pnpm install && pnpm tauri build`).
2. Install the new package the same way as above.
   - `.deb`: `apt install` upgrades the existing package.
   - `.rpm`: `rpm -Uvh` upgrades.
   - `.AppImage`: replace the old AppImage file with the new one.

Convenience script (Linux `.deb`, after build):

```bash
./scripts/update-installed.sh
```

Your vault data is kept across updates:

- **Database:** stored in the app data directory (`~/.local/share/com.envvault.app/envvault.db` on Linux).
- **Master key:** stored in the OS keychain (service `envvault`). It is not inside the app bundle.

Do not delete the app data directory or the keychain entry unless you intend to lose access to the existing vault.
