param(
    [string]$Target = $(if ($env:CODEX_HOME) { Join-Path $env:CODEX_HOME 'skills' } else { Join-Path $HOME '.agents\skills' })
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$sourceRoot = Join-Path $repoRoot 'skills'
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupRoot = "$Target-backup-$timestamp"
$backedUp = $false

New-Item -ItemType Directory -Force -Path $Target | Out-Null

Get-ChildItem $sourceRoot -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'SKILL.md') } | ForEach-Object {
    $destination = Join-Path $Target $_.Name
    if (Test-Path $destination) {
        New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null
        Move-Item -LiteralPath $destination -Destination (Join-Path $backupRoot $_.Name)
        $backedUp = $true
    }
    Copy-Item -LiteralPath $_.FullName -Destination $destination -Recurse
    Write-Host "已安装: $($_.Name)"
}

if ($backedUp) {
    Write-Host "原有 Skill 已备份到: $backupRoot"
}
Write-Host '完成。请重启 Codex 并开启新会话。'

