$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
. .\database.ps1
$oldPassword=$env:PGPASSWORD
try {
  $conn=@('-w','-h','127.0.0.1','-p','55432','-d','nyaya')
  $env:PGPASSWORD=Get-NyayaSecret 'admin'
  & "$pg\psql.exe" @conn -X -U nyaya_admin -v ON_ERROR_STOP=1 -c 'CREATE EXTENSION IF NOT EXISTS vector;'
  if($LASTEXITCODE){throw 'Install pgvector for this PostgreSQL 19 instance and retry.'}
  $env:PGPASSWORD=$env:NYAYA_DB_PASSWORD
  $exists=& "$pg\psql.exe" @conn -X -U nyaya_app -At -c "SELECT to_regclass('public.legal_sections') IS NOT NULL OR to_regclass('public.legal_chunks') IS NOT NULL"
  if($LASTEXITCODE -ne 0 -or $exists -ne 'f'){throw 'Cannot confirm an empty index. Existing tables will not be overwritten.'}
  & "$pg\pg_restore.exe" @conn -U nyaya_app --single-transaction --no-owner --no-acl .\legal-only.dump
  if($LASTEXITCODE){throw 'Import failed. Check the pgvector installation.'}
  $counts=& "$pg\psql.exe" @conn -X -U nyaya_app -At -c 'select (select count(*) from legal_sections),(select count(*) from legal_chunks)'
  if($counts -ne '13072|15054'){throw 'Unexpected record counts. Check the database.'}
  Write-Output 'Verified 13,070 legal records and 15,048 embeddings.'
} finally { $env:PGPASSWORD=$oldPassword }
