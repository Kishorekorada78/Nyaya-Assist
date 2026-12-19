$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if (Get-NetTCPConnection -LocalPort 8086 -State Listen -ErrorAction SilentlyContinue) {throw 'Port 8086 already in use'}
docker desktop start
docker start nyaya-local
if ($LASTEXITCODE) {throw 'Database container unavailable'}
if (!(Get-NetTCPConnection -LocalPort 11434 -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process ollama.exe -ArgumentList serve -WindowStyle Hidden
}
$env:OLLAMA_HOST='127.0.0.1:11435'
$env:OLLAMA_MODELS="$PWD\.venv\ollama-models"
if (!(Get-NetTCPConnection -LocalPort 11435 -State Listen -ErrorAction SilentlyContinue)) {
$env:CUDA_VISIBLE_DEVICES="-1"
$env:GGML_VK_VISIBLE_DEVICES="-1"
$env:OLLAMA_VULKAN="false"
$env:TEMP="$PSScriptRoot\.venv"
$env:TMP=$env:TEMP
Start-Process ollama.exe -ArgumentList 'serve' -WindowStyle Hidden -RedirectStandardError .venv\ollama.log -RedirectStandardOutput .venv\ollama-out.log
Start-Sleep 3
}

$jdk='C:\Program Files\Java\jdk-22\bin'
$runtime="$PSScriptRoot\.venv\runtime"
New-Item -ItemType Directory -Force $runtime | Out-Null
Push-Location $runtime
try {
  & "$jdk\jar.exe" xf "$PSScriptRoot\backend\target\nyaya-1.0.jar" BOOT-INF
  if ($LASTEXITCODE) {throw 'Could not extract application'}
} finally {Pop-Location}
Copy-Item backend/src/main/resources/application.properties "$runtime\BOOT-INF\classes\application.properties" -Force
Copy-Item backend/src/main/resources/schema.sql "$runtime\BOOT-INF\classes\schema.sql" -Force
$cp="$runtime\BOOT-INF\classes;$runtime\BOOT-INF\lib\*"
& "$jdk\javac.exe" -parameters -proc:none -encoding UTF-8 -cp $cp -d "$runtime\BOOT-INF\classes" (Get-ChildItem backend/src/main/java/nyaya/*.java).FullName
if ($LASTEXITCODE) {throw 'Model compilation failed'}
. .\local-db.ps1
$env:NYAYA_CHAT_PORT='11435'
$env:NYAYA_MODEL='qwen3.5:4b'
try {
  & "$jdk\java.exe" '-Duser.timezone=Asia/Kolkata' -cp $cp nyaya.App
} finally { $env:NYAYA_DB_PASSWORD=$null }


