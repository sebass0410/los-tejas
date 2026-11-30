# Arranca el servidor de desarrollo de Los Tejas Punk en segundo plano.
# Sirve para ver los cambios en vivo en http://localhost:3000 sin que
# WebStorm/navegador predeterminado intercepte la apertura (BROWSER=none).
#
# Uso:  powershell -ExecutionPolicy Bypass -File .\start-dev.ps1
# Parar: cierra la ventana de node o usa el Administrador de tareas.

$ErrorActionPreference = 'Stop'

$raiz = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $raiz

$env:Path = "C:\Program Files\nodejs;C:\Windows\System32;C:\Windows;" + $env:Path
$env:BROWSER = 'none'

Write-Host 'Iniciando Los Tejas Punk en http://localhost:3000 ...' -ForegroundColor Cyan
& "C:\Windows\System32\cmd.exe" /c "npm start"
