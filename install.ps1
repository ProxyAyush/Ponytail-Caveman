[CmdletBinding()]
param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$InstallerArgs
)
$ErrorActionPreference = "Stop"

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  Write-Error "Error: Node.js (>=18) is required for installation."
  exit 1
}

$nodeMajor = [int](& node -p "process.versions.node.split('.')[0]")
if ($nodeMajor -lt 18) {
  Write-Error "Error: Node version is $nodeMajor. Need Node >=18."
  exit 1
}

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$local = Join-Path $here "bin/install.js"
if (Test-Path $local) {
  & node $local @InstallerArgs
  exit $LASTEXITCODE
} else {
  $npx = Get-Command npx -ErrorAction SilentlyContinue
  if (-not $npx) {
    Write-Error "Error: npx is required."
    exit 1
  }
  & npx -y "github:ProxyAyush/Ponytail-Caveman" @InstallerArgs
  exit $LASTEXITCODE
}
