$ErrorActionPreference='Stop'
$pg=if ($env:NYAYA_PG_BIN) {$env:NYAYA_PG_BIN} else {"$env:ProgramFiles\PostgreSQL\19\bin"}
if (!(Test-Path "$pg\pg_ctl.exe")) {throw 'Set NYAYA_PG_BIN to the PostgreSQL 19 bin directory'}
$root=Join-Path $env:LOCALAPPDATA 'NyayaAssist'
$data=Join-Path $root 'pg19'
New-Item -ItemType Directory -Force $root | Out-Null
function Get-NyayaSecret($key) {
  $file=Join-Path $root "$key.xml"
  if (!(Test-Path $file)) {
    $bytes=New-Object byte[] 32
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force | Export-Clixml $file
  }
  [Net.NetworkCredential]::new('',(Import-Clixml $file)).Password
}
$adminKey=Get-NyayaSecret 'admin'
$appKey=Get-NyayaSecret 'app'
if (!(Test-Path "$data\PG_VERSION")) {
  $tmp=Join-Path $root ([guid]::NewGuid().ToString())
  try {
    Set-Content -LiteralPath $tmp -Value $adminKey -Encoding ascii
    & "$pg\initdb.exe" -D $data -U nyaya_admin --auth=scram-sha-256 --encoding=UTF8 --locale=C --pwfile=$tmp
  } finally {Remove-Item -LiteralPath $tmp}
  if ($LASTEXITCODE) {throw 'initdb failed'}
  Add-Content "$data\postgresql.conf" "port=55432" -Encoding ASCII
  Add-Content "$data\postgresql.conf" "listen_addresses='127.0.0.1'" -Encoding ASCII
}
& "$pg\pg_ctl.exe" -D $data status | Out-Null
if ($LASTEXITCODE) {
  & "$pg\pg_ctl.exe" -D $data -l "$root\database.log" start -w
  if ($LASTEXITCODE) {throw 'Database startup failed'}
}
if (!(Test-Path "$root\initialized")) {
 $oldPass=$env:PGPASSWORD
 try {
  $env:PGPASSWORD=$adminKey
  @"
SELECT 'CREATE ROLE nyaya_app LOGIN PASSWORD ''$appKey''' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='nyaya_app') \gexec
SELECT 'CREATE DATABASE nyaya OWNER nyaya_app' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname='nyaya') \gexec
"@ | & "$pg\psql.exe" -X -w -h 127.0.0.1 -p 55432 -U nyaya_admin -d postgres -v ON_ERROR_STOP=1
  if ($LASTEXITCODE) {throw 'Database setup failed'}
  New-Item "$root\initialized" -ItemType File | Out-Null
 } finally {$env:PGPASSWORD=$oldPass}
}
$env:NYAYA_DB_PASSWORD=$appKey
Remove-Variable appKey,adminKey
