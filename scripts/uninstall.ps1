[CmdletBinding()]
param(
  [switch]$KeepSettings
)

$ErrorActionPreference = 'Stop'
Set-Location $HOME

$PluginDest = Join-Path $HOME '.gemini\config\plugins\agy-lite'
$DataDir = Join-Path $HOME '.gemini\antigravity\plugin_data\agy-lite'
$SidecarDataDir = Join-Path $HOME '.gemini\antigravity\sidecar_data\agy-lite'
$ShortcutStatePath = Join-Path $DataDir 'shortcut-backup.json'

# 1. Restore modified Windows shortcuts
if (Test-Path -LiteralPath $ShortcutStatePath) {
  $ws = New-Object -ComObject WScript.Shell
  try {
    $backups = Get-Content -LiteralPath $ShortcutStatePath -Raw | ConvertFrom-Json
    foreach ($prop in $backups.PSObject.Properties) {
      $lnk = $prop.Name
      if (Test-Path -LiteralPath $lnk) {
        $sc = $ws.CreateShortcut($lnk)
        $sc.Arguments = [string]$prop.Value
        $sc.Save()
      }
    }
    Write-Host "[agy-lite] Restored Antigravity shortcuts."
  } catch {
    Write-Warning "Failed to restore shortcuts: $($_.Exception.Message)"
  }
}

# 2. Remove plugin installation & sidecar runtime dirs
foreach ($dir in @($PluginDest, $SidecarDataDir)) {
  if (Test-Path -LiteralPath $dir) {
    Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction Continue
  }
}

if (-not $KeepSettings -and (Test-Path -LiteralPath $DataDir)) {
  Remove-Item -LiteralPath $DataDir -Recurse -Force -ErrorAction Continue
}

Write-Host "[agy-lite] Uninstalled cleanly. Native chat history and other plugins were untouched."
