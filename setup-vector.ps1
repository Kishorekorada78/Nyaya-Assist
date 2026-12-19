$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
. .\database.ps1
$conn=@('-X','-w','-h','127.0.0.1','-p','55432','-U','nyaya_admin','-d','nyaya','-v','ON_ERROR_STOP=1')
$previous=$env:PGPASSWORD
try {
  $env:PGPASSWORD=Get-NyayaSecret admin
  $available=& "$pg\psql.exe" @conn -Atc "SELECT EXISTS(SELECT FROM pg_available_extensions WHERE name='vector')"
  if ($LASTEXITCODE) {throw 'Could not inspect extensions'}
  if ($available -ne 't') {
    $compiler='C:\msys64\ucrt64\bin'
    if (!(Test-Path "$compiler\gcc.exe")) {throw 'Install pgvector for PostgreSQL 19 or MSYS2 UCRT64 GCC'}
    $source='.venv\pgvector'
    if (!(Test-Path $source)) {
      git clone -q --depth 1 --branch v1.0.0 https://github.com/pgvector/pgvector.git $source
      if ($LASTEXITCODE) {throw 'Cannot retrieve pgvector'}
    }
    if ((git -C $source rev-parse HEAD) -ne '5ffa949c3f286ec8fe3b37ec4c17dd24d2522afc' -or (git -C $source status --porcelain)) {throw 'Unexpected pgvector source'}
    $compat='.venv\strtof.c'
    if (!(Test-Path $compat)) {Invoke-WebRequest https://raw.githubusercontent.com/postgres/postgres/REL_19_STABLE/src/port/strtof.c -OutFile $compat}
    if ((Get-FileHash $compat).Hash -ne '3A59312912D60544BD865FC5376EBC3FDF21136D363D8F6BF238AE74FF2806AF') {throw 'Review changed PostgreSQL compatibility source'}
    $include=Join-Path (Split-Path $pg) include
    $lib=Join-Path (Split-Path $pg) lib
    $src=(Get-ChildItem "$source\src\*.c").FullName
    $oldPath=$env:Path
    try {
      $env:Path="$compiler;$oldPath"
      & "$compiler\gcc.exe" -O2 -shared "-I$include\server\port\win32" "-I$include\server" "-I$include" -o .venv/vector.dll @src $compat "$lib\postgres.lib"
      if ($LASTEXITCODE) {throw 'pgvector compilation failed'}
    } finally { $env:Path=$oldPath }
    $dir="$root\pgvector"
    New-Item -ItemType Directory -Force "$dir\extension" | Out-Null
    Copy-Item .venv/vector.dll $dir
    Copy-Item "$source\LICENSE" $dir
    Copy-Item "$source\sql\vector.sql" "$dir\extension\vector--1.0.0.sql"
    $folder=$dir.Replace('\','/').Replace("'","''")
    (Get-Content "$source\vector.control" -Raw).Replace('$libdir',$folder) | Set-Content "$dir\extension\vector.control" -Encoding UTF8
    & "$pg\psql.exe" @conn -c "ALTER DATABASE nyaya SET extension_control_path = '$folder;`$system'"
    if ($LASTEXITCODE) {throw 'Cannot set project extension path'}
  }
  & "$pg\psql.exe" @conn -c "CREATE EXTENSION IF NOT EXISTS vector; SELECT extversion,vector_dims('[1,0]'::vector) FROM pg_extension WHERE extname='vector';"
  if ($LASTEXITCODE) {throw 'pgvector installation failed'}
} finally {$env:PGPASSWORD=$previous}
