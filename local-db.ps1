# Keep the existing Windows user protection when importing the local Docker credential.
$file = Join-Path $PSScriptRoot 'backend\.env'
$prefix = 'NYAYA_DB_DPAPI='
$line = if (Test-Path $file) {
    Get-Content -LiteralPath $file | Where-Object { $_.StartsWith($prefix) } | Select-Object -Last 1
}
if ($line) {
    $secret = ConvertTo-SecureString $line.Substring($prefix.Length)
} else {
    $secret = Import-Clixml (Join-Path $PSScriptRoot '.venv\db.xml')
    $encrypted = ConvertFrom-SecureString $secret
    [IO.File]::AppendAllText($file, [Environment]::NewLine + $prefix + $encrypted + [Environment]::NewLine)
}
$env:NYAYA_DB_PASSWORD = [Net.NetworkCredential]::new('', $secret).Password
Remove-Variable secret,line
