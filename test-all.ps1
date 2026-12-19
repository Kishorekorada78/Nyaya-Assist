#requires -Version 7.0
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
& .\build.ps1
. .\database.ps1
try {
  & .\.venv\Scripts\python.exe -X utf8 -u evaluation/suite.py
  if ($LASTEXITCODE) {throw "Test suite failed. See output above."}
} finally {$env:NYAYA_DB_PASSWORD=$null}
