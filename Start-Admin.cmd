@echo off
setlocal
cd /d "%~dp0"
if not defined PORT set PORT=8080
set "APP_JAR=aeronexus.jar"
if not exist "%APP_JAR%" (
 set "APP_JAR=target\aeronexus-12.0.jar"
 if not exist "target\aeronexus-12.0.jar" (
  where mvn >nul 2>nul
  if errorlevel 1 (
   echo Maven is required to build this source checkout.
   pause
   exit /b 1
  )
  call mvn -B -ntp clean package
  if errorlevel 1 (
   echo Build failed.
   pause
   exit /b 1
  )
 )
)
where java >nul 2>nul
if errorlevel 1 (
 echo Install Java 21 and reopen this launcher.
 pause
 exit /b 1
)
powershell.exe -NoProfile -Command "$c=New-Object Net.Sockets.TcpClient; try{$c.Connect('127.0.0.1',[int]$env:PORT); exit 1}catch{exit 0}finally{$c.Dispose()}"
if errorlevel 1 (
 echo Port %PORT% is busy. Stop the previous server with Ctrl+C first.
 pause
 exit /b 1
)
title AeroNexus 12.0 - First-time staff setup
echo First-time staff setup for the current database.
echo If admin already exists, use Start.cmd and your existing password.
echo Choose a new demo password, at least 10 characters.
echo Once started open http://localhost:%PORT%/admin.html and sign in as admin.
powershell.exe -NoProfile -Command "$secret=Read-Host 'New admin password' -AsSecureString; if ($secret.Length -lt 10) {Write-Host 'Use at least 10 characters.';exit 1}; $env:AERO_ADMIN_PASSWORD=[System.Net.NetworkCredential]::new('', $secret).Password; if ([Text.Encoding]::UTF8.GetByteCount($env:AERO_ADMIN_PASSWORD) -gt 72) {Write-Host 'Use 72 bytes or fewer.';exit 1}; $job=Start-Job -ArgumentList $env:PORT -ScriptBlock {param($portNumber) $url='http://localhost:'+$portNumber; for($n=0;$n -lt 90;$n++){try{$page=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2; if($page.Content.Contains('AeroNexus / Meridian')){Start-Process ($url+'/admin.html');return}}catch{};Start-Sleep -Seconds 1}}; java -jar $env:APP_JAR"
pause
