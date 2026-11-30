$env:Path = "C:\Windows\System32;C:\Windows;" + $env:Path
$ok = $false
for ($i = 1; $i -le 12; $i++) {
    Start-Sleep -Seconds 10
    try {
        $r = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 10
        Write-Output "Intento $i - STATUS: $($r.StatusCode)"
        $ok = $true
        break
    }
    catch {
        Write-Output "Intento $i - aun no responde"
    }
}
if (-not $ok) { Write-Output "SERVIDOR NO RESPONDE tras 120s" }
