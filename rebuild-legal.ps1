# Run with the application stopped. Rebuilds the legal index only.
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if (Get-NetTCPConnection -LocalPort 8086 -State Listen -ErrorAction SilentlyContinue) {throw 'Stop Nyaya on port 8086 before replacing the index.'}
$python='.venv\Scripts\python.exe'
if (!(Test-Path $python)) {throw 'Create the Python 3.12 environment first. See README.md.'}
& .\setup-vector.ps1
. .\database.ps1
try {
  foreach ($task in 'restore_snapshot','restore_states','ocr_state','expand','rebuild_snapshot','test_retrieval') {
    & $python -X utf8 -u "tools/$task.py"
    if ($LASTEXITCODE) {throw "Failed at $task"}
  }
} finally {$env:NYAYA_DB_PASSWORD=$null}
