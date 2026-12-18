$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$env:JAVA_HOME='C:\Program Files\Java\jdk-24'
$maven=(Get-ChildItem "$HOME\.m2\wrapper\dists\apache-maven-3.9.11" -Recurse -Filter mvn.cmd | Select-Object -First 1).FullName
if (!$maven) {$maven='mvn.cmd'}
& $maven -q -f backend/pom.xml package
if ($LASTEXITCODE) {throw 'Backend build failed'}
npm.cmd run build
if ($LASTEXITCODE) {throw 'Frontend build failed'}
