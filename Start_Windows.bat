@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto launch
echo Creating a local Python environment. First setup needs internet and Python 3.12.
py -3.12 -m venv .venv
if errorlevel 1 goto fail
:launch
if exist ".venv\cinesense-ready" goto run
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
if errorlevel 1 goto fail
echo ready>.venv\cinesense-ready
:run
.venv\Scripts\python.exe demo.py
if errorlevel 1 goto fail
exit /b 0
:fail
echo Setup or startup failed. See the messages above and the instructions in README.md.
pause
exit /b 1
