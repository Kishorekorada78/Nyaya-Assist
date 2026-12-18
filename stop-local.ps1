$ErrorActionPreference='Stop'
$listener=Get-NetTCPConnection -LocalPort 8086 -State Listen -ErrorAction SilentlyContinue
if ($listener) {
  $app=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
  if ($app.Name -ne 'java.exe' -or !$app.CommandLine.Contains("$PSScriptRoot\.venv\runtime") -or $app.CommandLine -notmatch 'nyaya\.App') {throw 'Unrecognized process on port 8086'}
  Stop-Process -Id $app.ProcessId
}
docker stop nyaya-local
