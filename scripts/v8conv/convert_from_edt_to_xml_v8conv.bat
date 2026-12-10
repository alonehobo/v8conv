@echo off
setlocal DisableDelayedExpansion
chcp 65001 >nul
rem Выгружает текущую ветку EDT-репозитория в XML через v8conv edt2xml (нужен v8conv 1.0.3 или новее)
rem Настройки путей и режимов читаются из settings_v8conv.json рядом со скриптом
rem cf / cfe / all: --force (аддитивно, ConfigDumpInfo.xml и локальные файлы не удаляются)
rem commit=<hash[,hash2,...]|A..B>: выбирает объекты из истории EDT, конвертирует текущее рабочее дерево с --mirror --objects=...
rem Ошибки загрузки в Конфигуратор из https://github.com/alonehobo/v8conv/issues/5 (расписания, MultiState,
rem лишний CommandSet заимствованных форм) исправлены в v8conv 1.0.3. До этой версии проверяйте дифф таких объектов.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] node not found in PATH. Install Node.js or check PATH.
  pause
  exit /b 1
)

node "%~dp0_run_v8conv.mjs" edt2xml %*
set "RC=%errorlevel%"
pause
exit /b %RC%
