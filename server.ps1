# 夾娃娃機：教室電腦用的小型網頁伺服器
# 只用 Windows 內建的 PowerShell，不需要安裝任何東西。
# 關掉這個視窗，伺服器就會停止。

param([int]$Port = 8080, [switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
$www = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'www'))

$mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.js'   = 'text/javascript; charset=utf-8'
  '.mjs'  = 'text/javascript; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.webmanifest' = 'application/manifest+json'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.gif'  = 'image/gif'
  '.webp' = 'image/webp'
  '.ico'  = 'image/x-icon'
  '.mp3'  = 'audio/mpeg'
  '.wav'  = 'audio/wav'
  '.ogg'  = 'audio/ogg'
  '.glb'  = 'model/gltf-binary'
  '.woff2'= 'font/woff2'
}

function Get-LanAddresses {
  $ips = @()
  try {
    # 優先找有預設閘道的網卡（也就是真的連上 Wi-Fi 或有線網路的那一張）
    $ips = @(Get-NetIPConfiguration -ErrorAction Stop |
      Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } |
      ForEach-Object { $_.IPv4Address.IPAddress })
  } catch { }
  if ($ips.Count -eq 0) {
    $ips = @([System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) |
      Where-Object { $_.AddressFamily -eq 'InterNetwork' -and -not $_.ToString().StartsWith('127.') -and -not $_.ToString().StartsWith('169.254.') } |
      ForEach-Object { $_.ToString() })
  }
  return @($ips | Select-Object -Unique)
}

function Send-Response($stream, [int]$code, [string]$status, [string]$type, [byte[]]$body, [bool]$headOnly) {
  $header = "HTTP/1.1 $code $status`r`n" +
            "Content-Type: $type`r`n" +
            "Content-Length: $($body.Length)`r`n" +
            "Cache-Control: no-cache`r`n" +
            "Connection: close`r`n`r`n"
  $hb = [System.Text.Encoding]::ASCII.GetBytes($header)
  $stream.Write($hb, 0, $hb.Length)
  if (-not $headOnly -and $body.Length -gt 0) { $stream.Write($body, 0, $body.Length) }
  $stream.Flush()
}

function Send-Text($stream, [int]$code, [string]$status, [string]$text, [bool]$headOnly) {
  Send-Response $stream $code $status 'text/plain; charset=utf-8' ([System.Text.Encoding]::UTF8.GetBytes($text)) $headOnly
}

function Invoke-Client($client) {
  $client.ReceiveTimeout = 3000
  $client.SendTimeout = 15000
  $stream = $client.GetStream()
  $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 4096, $true)
  $line = $reader.ReadLine()
  if ([string]::IsNullOrEmpty($line)) { return }
  while ($true) {
    $h = $reader.ReadLine()
    if ($null -eq $h -or $h -eq '') { break }
  }

  $parts = $line.Split(' ')
  if ($parts.Count -lt 2) { Send-Text $stream 400 'Bad Request' 'Bad Request' $false; return }
  $method = $parts[0].ToUpperInvariant()
  $headOnly = ($method -eq 'HEAD')
  if ($method -ne 'GET' -and -not $headOnly) { Send-Text $stream 405 'Method Not Allowed' 'Method Not Allowed' $false; return }

  $path = [System.Uri]::UnescapeDataString($parts[1].Split('?')[0].Split('#')[0])

  if ($path -eq '/api/info') {
    $urls = @(Get-LanAddresses | ForEach-Object { "http://$($_):$script:ActivePort/" })
    $json = '{"port":' + $script:ActivePort + ',"urls":[' + (($urls | ForEach-Object { '"' + $_ + '"' }) -join ',') + ']}'
    Send-Response $stream 200 'OK' 'application/json; charset=utf-8' ([System.Text.Encoding]::UTF8.GetBytes($json)) $headOnly
    return
  }

  if ($path.EndsWith('/')) { $path += 'index.html' }
  $rel = $path.TrimStart('/').Replace('/', '\')
  $full = [System.IO.Path]::GetFullPath((Join-Path $www $rel))
  # 防止讀到 www 資料夾以外的檔案
  if (-not $full.StartsWith($www + '\', [System.StringComparison]::OrdinalIgnoreCase)) {
    Send-Text $stream 403 'Forbidden' 'Forbidden' $headOnly; return
  }
  if (-not [System.IO.File]::Exists($full)) {
    Send-Text $stream 404 'Not Found' 'Not Found' $headOnly; return
  }
  $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
  $type = $mime[$ext]
  if (-not $type) { $type = 'application/octet-stream' }
  Send-Response $stream 200 'OK' $type ([System.IO.File]::ReadAllBytes($full)) $headOnly
}

# 找一個沒被佔用的連接埠
$listener = $null
for ($p = $Port; $p -lt $Port + 20; $p++) {
  try {
    $listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $p)
    $listener.Start()
    $script:ActivePort = $p
    break
  } catch {
    $listener = $null
  }
}
if (-not $listener) {
  Write-Host "找不到可以使用的連接埠（$Port 到 $($Port + 19) 都被佔用）。" -ForegroundColor Red
  exit 1
}

$host.UI.RawUI.WindowTitle = "夾娃娃機伺服器（關掉這個視窗就會停止）"
Write-Host ""
Write-Host "  夾娃娃機已經啟動！" -ForegroundColor Green
Write-Host ""
Write-Host "  大螢幕（這台電腦）： http://localhost:$script:ActivePort/"
$lan = Get-LanAddresses
if ($lan.Count -gt 0) {
  foreach ($ip in $lan) { Write-Host "  學生手機（同一個 Wi-Fi）： http://$($ip):$script:ActivePort/" -ForegroundColor Yellow }
} else {
  Write-Host "  找不到這台電腦的網路位址，請確認已經連上 Wi-Fi 或網路線。" -ForegroundColor Red
}
Write-Host ""
Write-Host "  第一次啟動時，如果 Windows 問是否允許網路存取，請選「允許」。"
Write-Host "  下課後關掉這個視窗，伺服器就會停止。"
Write-Host ""

if (-not $NoBrowser) { Start-Process "http://localhost:$script:ActivePort/" }

try {
  while ($true) {
    if (-not $listener.Pending()) { Start-Sleep -Milliseconds 15; continue }
    $client = $listener.AcceptTcpClient()
    try { Invoke-Client $client }
    catch { }
    finally { $client.Close() }
  }
} finally {
  $listener.Stop()
}
