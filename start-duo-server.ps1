$ErrorActionPreference = "Stop"

$appDir = "D:\duo app\duo-source"
$viteEntry = Join-Path $appDir "node_modules\vite\bin\vite.js"
$logFile = Join-Path $appDir ".duo-server.log"
$errLogFile = Join-Path $appDir ".duo-server.err.log"

$existing = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue
if ($existing) {
  Write-Output "DUO server is already listening on http://localhost:8080/ (PID: $($existing[0].OwningProcess))"
  exit 0
}

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  throw "Node.js not found in PATH"
}

$proc = Start-Process `
  -FilePath $nodeCmd.Source `
  -ArgumentList "`"$viteEntry`" --port 8080" `
  -WorkingDirectory $appDir `
  -WindowStyle Hidden `
  -RedirectStandardOutput $logFile `
  -RedirectStandardError $errLogFile `
  -PassThru

Start-Sleep -Seconds 2
$listening = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue
if ($listening) {
  Write-Output "DUO server started cleanly on http://localhost:8080/ (PID: $($proc.Id))"
} else {
  Write-Output "DUO server launched (PID: $($proc.Id)); check $logFile if still initializing."
}
