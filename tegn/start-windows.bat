@echo off
rem Dobbeltklik for at starte appen paa Windows.
cd /d "%~dp0"
where py >nul 2>nul && (py -3 start.py & goto end)
python -c "import sys" >nul 2>nul && (python start.py & goto end)
echo Python mangler. Hent det gratis paa https://www.python.org/downloads/
echo Koer derefter denne fil igen.
:end
pause
