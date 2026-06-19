$ErrorActionPreference = 'SilentlyContinue'

$claudeDir = $env:CLAUDE_CONFIG_DIR
if (-not $claudeDir) {
  $claudeDir = Join-Path $env:USERPROFILE '.claude'
}

$ponyFlag = Join-Path $claudeDir '.ponytail-active'
$caveFlag = Join-Path $claudeDir '.caveman-active'

$pony = ""
$cave = ""

if (Test-Path -Path $ponyFlag -PathType Leaf) {
  $mode = (Get-Content $ponyFlag -TotalCount 1 | Out-String).Trim().ToLower() -replace '[^a-z0-9-]', ''
  if ($mode -match '^(lite|full|ultra|review)$') {
    $pony = "PONYTAIL:$($mode.ToUpper())"
  }
}

if (Test-Path -Path $caveFlag -PathType Leaf) {
  $mode = (Get-Content $caveFlag -TotalCount 1 | Out-String).Trim().ToLower() -replace '[^a-z0-9-]', ''
  if ($mode -match '^(lite|full|ultra|wenyan-lite|wenyan|wenyan-full|wenyan-ultra|commit|review|compress)$') {
    $cave = "CAVEMAN:$($mode.ToUpper())"
  }
}

if ($pony -and $cave) {
  Write-Host "[$pony" -NoNewline -ForegroundColor Green
  Write-Host "|" -NoNewline
  Write-Host "$cave]" -NoNewline -ForegroundColor Yellow
} elseif ($pony) {
  Write-Host "[$pony]" -NoNewline -ForegroundColor Green
} elseif ($cave) {
  Write-Host "[$cave]" -NoNewline -ForegroundColor Yellow
}
