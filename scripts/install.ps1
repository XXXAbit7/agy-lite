[CmdletBinding()]
param(
  [switch]$SkipShortcuts
)

$ErrorActionPreference = 'Stop'
$SourceRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$PluginDest = Join-Path $HOME '.gemini\config\plugins\agy-lite'
$DataDir = Join-Path $HOME '.gemini\antigravity\plugin_data\agy-lite'
$ShortcutStatePath = Join-Path $DataDir 'shortcut-backup.json'

Write-Host "[agy-lite] Installing from $SourceRoot -> $PluginDest"

New-Item -ItemType Directory -Path $PluginDest -Force | Out-Null
New-Item -ItemType Directory -Path $DataDir -Force | Out-Null

$copyItems = @('plugin.json', 'assets', 'lib', 'sidecars', 'ui', 'scripts', 'README.md')
foreach ($item in $copyItems) {
  $src = Join-Path $SourceRoot $item
  if (-not (Test-Path -LiteralPath $src)) { continue }
  $dst = Join-Path $PluginDest $item
  if (Test-Path -LiteralPath $src -PathType Container) {
    New-Item -ItemType Directory -Path $dst -Force | Out-Null
    Copy-Item -Path (Join-Path $src '*') -Destination $dst -Recurse -Force
  } else {
    Copy-Item -LiteralPath $src -Destination $dst -Force
  }
}

if (-not $SkipShortcuts) {
  $ws = New-Object -ComObject WScript.Shell
  $shortcutPaths = @(
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Antigravity.lnk'),
    (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Antigravity.lnk'),
    (Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\Antigravity.lnk')
  )
  $backups = @{}
  if (Test-Path -LiteralPath $ShortcutStatePath) {
    try {
      $existing = Get-Content -LiteralPath $ShortcutStatePath -Raw | ConvertFrom-Json
      foreach ($p in $existing.PSObject.Properties) { $backups[$p.Name] = $p.Value }
    } catch {}
  }

  $updated = 0
  foreach ($lnk in $shortcutPaths) {
    if (-not (Test-Path -LiteralPath $lnk)) { continue }
    $sc = $ws.CreateShortcut($lnk)
    if ($sc.TargetPath -notmatch 'Antigravity\.exe$') { continue }
    $origArgs = [string]$sc.Arguments
    if (-not $backups.ContainsKey($lnk)) {
      $backups[$lnk] = $origArgs
    }
    if ($origArgs -notmatch '--remote-debugging-port=') {
      $sc.Arguments = (($origArgs.Trim() + ' --remote-debugging-port=0').Trim())
      $sc.Save()
      $updated++
    }
  }
  $backups | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $ShortcutStatePath -Encoding UTF8
  Write-Host "[agy-lite] Updated $updated Windows shortcut(s) with --remote-debugging-port=0 (no proxy flags written)."
}

Write-Host "[agy-lite] Installed successfully!"
Write-Host "[agy-lite] Next step: fully quit Antigravity and reopen from your Desktop/Start Menu shortcut."
