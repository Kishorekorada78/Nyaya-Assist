#requires -Version 7.0
param([switch]$CheckOnly,[switch]$WithVoice)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$missing=@()
foreach ($tool in 'git','node','npm.cmd','java','javac','py','ollama.exe','curl.exe') {
    if (!(Get-Command $tool -ErrorAction SilentlyContinue)) { $missing+=$tool }
}
if (!(Get-Command mvn.cmd -ErrorAction SilentlyContinue) -and
    !(Get-ChildItem "$HOME\.m2\wrapper\dists" -Filter mvn.cmd -Recurse -ErrorAction SilentlyContinue)) {
    $missing+='Maven (mvn.cmd)'
}
if (Get-Command py -ErrorAction SilentlyContinue) {
    py -3.12 --version
    if ($LASTEXITCODE) { $missing+='Python 3.12' }
}
$bin=if($env:NYAYA_PG_BIN){$env:NYAYA_PG_BIN}else{"$env:ProgramFiles\PostgreSQL\19\bin"}
$install=Split-Path $bin
foreach ($file in 'pg_ctl.exe','psql.exe','initdb.exe') {
    if (!(Test-Path "$bin\$file")) { $missing+="$bin\$file" }
}
if (!(Test-Path "$install\share\extension\vector.control") -and
    !(Test-Path "$env:LOCALAPPDATA\NyayaAssist\pgvector\extension\vector.control")) {
    foreach ($file in 'C:\msys64\ucrt64\bin\gcc.exe',"$install\include\server\postgres.h","$install\lib\postgres.lib") {
        if (!(Test-Path $file)) { $missing+=$file }
    }
}
if ($missing.Count) {throw "Missing prerequisites. See README.md. $($missing -join ', ')"}
Write-Host 'Prerequisite files found. Check versions against README.md.'
if ($CheckOnly) {return}
if (Get-NetTCPConnection -LocalPort 8086 -State Listen -ErrorAction SilentlyContinue) {
    throw 'Stop the existing app on port 8086 before first-time setup.'
}
if (!(Test-Path .venv\Scripts\python.exe)) {
    py -3.12 -m venv .venv
    if ($LASTEXITCODE) {throw 'Could not create Python environment'}
}
$python='.venv\Scripts\python.exe'
& $python -m pip install mcp==1.30.0 'psycopg[binary]==3.3.10' pymupdf==2.3 pypdf==7.4.0 tesserocr==2.13.0 pillow==13.0.0 espeakng-loader==0.2.4
if ($LASTEXITCODE) {throw 'Python dependencies failed'}
if ($WithVoice) {
    & $python -m pip install faster-whisper==1.2.1 playwright==1.66.1
    if ($LASTEXITCODE) {throw 'Voice or browser dependencies failed'}
    & $python -c "from huggingface_hub import snapshot_download; snapshot_download('Systran/faster-whisper-small',local_dir='.venv/whisper-small',allow_patterns=['config.json','tokenizer.json','vocabulary.txt','model.bin'])"
    if ($LASTEXITCODE) {throw 'Whisper download failed'}
}
npm.cmd --prefix frontend ci
if ($LASTEXITCODE) {throw 'npm ci failed'}
& .\build.ps1
try {Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 3 | Out-Null}
catch {
    Start-Process ollama.exe -ArgumentList 'serve' -WindowStyle Hidden
    for ($i=0;$i -lt 20;$i++) {
        Start-Sleep 1
        try {Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 2 | Out-Null; break}
        catch {if ($i -eq 19) {throw 'Start Ollama and retry'}}
    }
}
foreach ($model in 'all-minilm:22m','qwen3.5:4b') {
    ollama pull $model
    if ($LASTEXITCODE) {throw "Ollama could not fetch $model"}
}
& .\rebuild-legal.ps1
Write-Host 'Setup complete. Run .\start.ps1 and open http://127.0.0.1:8086/'
