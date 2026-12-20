$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if (!$env:JAVA_HOME -or !(Test-Path "$env:JAVA_HOME\bin\javac.exe")) {
  $homeLine=java -XshowSettings:properties -version 2>&1 | Select-String '^\s*java.home = '
  $env:JAVA_HOME=($homeLine.ToString() -split ' = ',2)[1].Trim()
}
if (!(Test-Path "$env:JAVA_HOME\bin\javac.exe")) {throw 'Set JAVA_HOME to JDK 21 or newer'}
$maven=(Get-Command mvn.cmd -ErrorAction SilentlyContinue).Source
if (!$maven) {
  $maven=(Get-ChildItem "$HOME\.m2\wrapper\dists" -Recurse -Filter mvn.cmd -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
}
if (!$maven) {throw 'Install Maven and add mvn.cmd to PATH'}
& $maven -q -f backend/pom.xml package
if ($LASTEXITCODE) {throw 'Backend build failed'}
npm.cmd --prefix frontend run build
if ($LASTEXITCODE) {throw 'Frontend build failed'}
