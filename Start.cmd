@echo off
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
title AeroNexus 12.0
echo AeroNexus - Java 21 required. Keep this window open.
echo After "Started AeroNexus" open http://localhost:%PORT%
echo For first-time admin setup stop this server and run Start-Admin.cmd.
powershell.exe -NoProfile -Command "$job=Start-Job -ArgumentList $env:PORT -ScriptBlock {param($portNumber) $url='http://localhost:'+$portNumber; for($n=0;$n -lt 90;$n++){try{$page=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2; if($page.Content.Contains('AeroNexus / Meridian')){Start-Process $url;return}}catch{};Start-Sleep -Seconds 1}}; java -jar $env:APP_JAR"
pause
