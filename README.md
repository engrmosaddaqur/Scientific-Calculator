# SIFI CALCULATOR

Advanced Scientific Calculator, Symbolic CAS, 2D Graphing Calculator, Calculus Suite, Matrix/Vector/Complex Engine & Universal Unit Converter (Developer: Mosaddaq, v1.0).

## Download Android (`.apk`) & Windows (`.exe`)

Whenever you push to `main` / `master`, push a `v*` tag, or run **Build Android APK & Windows EXE** in GitHub Actions, the workflow automatically builds and publishes:

- **Android APK**: `SIFI-CALCULATOR-android.apk`
- **Windows Installer (.exe)**: `SIFI-CALCULATOR-Setup-win-x64.exe`
- **Windows Portable (.exe)**: `SIFI-CALCULATOR-Portable-win-x64.exe`

### Troubleshooting GitHub Release Permissions

If GitHub blocks creating a release with a `403 Resource not accessible by integration` error, enable write permissions once in your repository:

1. Open **Settings → Actions → General** on GitHub.
2. Under **Workflow permissions**, select **Read and write permissions** and click **Save**.
3. Re-run the **Build Android APK & Windows EXE** workflow in the **Actions** tab.
