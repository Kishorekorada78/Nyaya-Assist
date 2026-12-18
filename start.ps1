$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if (Test-Path .venv\db.xml) {
  & .\start-local.ps1
  return
}
. .\database.ps1
try {Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 3 | Out-Null} catch { Start-Process ollama.exe -ArgumentList 'serve' -WindowStyle Hidden }
try {
  Copy-Item backend/target/nyaya-1.0.jar "$root\nyaya-runtime.jar" -Force
  & java -jar "$root\nyaya-runtime.jar"
} finally {$env:NYAYA_DB_PASSWORD=$null}
