@echo off
setlocal DisableDelayedExpansion
chcp 65001 >nul
rem Переносит XML в текущую ветку EDT-репозитория через v8conv xml2edt (проверено на v8conv 1.0.1)
rem Настройки путей и режимов читаются из settings_v8conv.json рядом со скриптом
rem cf / cfe / all: полный перенос с --mirror --no-keep
rem commit=<hash[,hash2,...]|A..B>: выбирает объекты из истории XML, конвертирует текущее рабочее дерево с --mirror --no-keep --objects=...
rem При SMART_EOL_NORMALIZATION=true восстанавливает исходные EOL из HEAD только для файлов, записанных текущей конвертацией

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] node not found in PATH. Install Node.js or check PATH.
  pause
  exit /b 1
)

node "%~dp0_run_v8conv.mjs" xml2edt %*
set "RC=%errorlevel%"
pause
exit /b %RC%
