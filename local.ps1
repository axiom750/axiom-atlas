param([switch]$Frontend)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if ($Frontend) {
    if (-not (Test-Path 'frontend/node_modules/.bin/vite.cmd')) {
        npm.cmd --prefix frontend ci
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }
    npm.cmd --prefix frontend run dev
    exit $LASTEXITCODE
}
if (!(Test-Path .env)) {throw 'Create .env with ADMIN_USERNAME and ADMIN_PASSWORD first.'}
Get-Content .env | ForEach-Object {
    if ($_ -match '^(ADMIN_USERNAME|ADMIN_PASSWORD|ATLAS_LOCAL_PASSWORD)=(.+)$') {
        [Environment]::SetEnvironmentVariable($Matches[1],$Matches[2],'Process')
    }
}
if (!$env:ATLAS_LOCAL_PASSWORD) {
    if (Test-Path backend/.atlas/library.mv.db) {throw 'Restore ATLAS_LOCAL_PASSWORD from your saved .env.'}
    $env:ATLAS_LOCAL_PASSWORD=[Guid]::NewGuid().ToString('N')
    Add-Content .env ("`nATLAS_LOCAL_PASSWORD="+$env:ATLAS_LOCAL_PASSWORD)
}
$env:SPRING_PROFILES_ACTIVE='local'
.\backend\gradlew.bat -p backend bootRun
