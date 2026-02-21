@echo off
echo.
echo ========================================
echo   Starting KORAVO SAGE Engine
echo ========================================
echo.

cd sage-engine

if not exist venv (
    echo Creating Python virtual environment...
    python -m venv venv
)

echo Activating virtual environment...
call venv\Scripts\activate

echo Installing dependencies...
pip install -r requirements.txt -q

echo.
echo Starting SAGE Engine...
python main.py
