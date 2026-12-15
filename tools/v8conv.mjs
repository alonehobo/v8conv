#!/usr/bin/env node
// v8conv: one command line for the own 1C converters, no platform needed.
//   binaries (.cf/.cfe/.epf/.erf) <-> Configurator XML dump   tools/v8-pack.mjs
//   Configurator XML dump <-> 1C:EDT project                   tools/edt-xml/cli.mjs
// Each step runs its converter as a child process: both keep process-wide state (exit codes, warnings
// collected until exit, a restart with a larger heap), so they are not imported here.
// The help, the option check and docs/v8conv.md come from COMMANDS below (tests/v8conv.test.mjs keeps the docs in sync).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { rmTreeSync } from './edt-xml/rmtree.mjs';

export const VERSION = '1.0.6';
const here = path.dirname(fileURLToPath(import.meta.url));
const TOOLS = { pack: path.join(here, 'v8-pack.mjs'), edt: path.join(here, 'edt-xml', 'cli.mjs') };

/* Options shared by several commands. `value`: the placeholder of a value; none — a switch. `to`: the converter that
 * gets it in a two-step command (pack — v8-pack.mjs, edt — edt-xml), `own` — v8conv itself. */
const O = {
  format: { value: '83|85|854', help: 'формат выгрузки: 8.3.27 (83), 8.5.1 (85), 8.5.4 (854). По умолчанию — версия, сохранённая в файле (распаковка), или версия корневого XML выгрузки (сборка: 2.21 → 85, 2.22 → 854)' },
  parent: { value: 'файл.cf|каталог', help: 'расширение (.cfe): родительская конфигурация — CF или её XML-выгрузка; по ней разрешаются ссылки на заимствованные объекты' },
  like: { value: 'designer', help: 'внешняя обработка/отчёт: выгрузка как у Конфигуратора в пустой базе (типы и хранилища конфигурации отброшены). По умолчанию — как у ibcmd' },
  platformLanguage: { name: 'platform-language', value: 'ru|en', help: 'язык автоматически созданных подписей диаграмм CF (по умолчанию — язык системы)' },
  versionProof: { name: 'version-proof', value: 'файл.json', help: 'снимок хешей и отделённых данных неизменённой выгрузки (для точной обратной сборки)' },
  requireComplete: { name: 'require-complete', help: 'ошибка вместо частичного результата: всё должно быть переведено без потерь' },
  notes: { value: 'файл', help: 'записать все замечания о непереведённом в файл (в консоль — первые 40)' },
  source: { value: 'исходный.cf', help: 'исходный бинарный файл: неизменённые потоки сохраняют свои байты и версии' },
  context: { value: 'путь|auto', help: 'контекст метаданных для сборки: путь, список через «;» или auto' },
  requirePropertyRoundtrip: { name: 'require-property-roundtrip', help: 'отклонить свойства XML CF/CFE, которые сборка не может сохранить' },
  jobs: { value: 'N', help: 'число потоков (1 — в текущем потоке). По умолчанию — все ядра, кроме одного, меньше при нехватке памяти' },
  only: { value: 'regex', help: 'только файлы источника, чьи относительные пути подходят под регулярное выражение' },
  objects: { value: 'список', help: 'только эти объекты, через запятую (Catalog.Товары, Catalogs/Товары, Subsystem.A.Subsystem.B, Configuration), в существующий результат. Добавленный или удалённый объект тянет за собой конфигурацию' },
  exactObjects: { name: 'exact-objects', help: 'с --objects: конфигурацию не добавлять никогда' },
  mirror: { help: 'результат повторяет источник: непустой результат допустим, совпадающие файлы не переписываются, лишние файлы выгрузки или проекта удаляются (чужие, как .git и README, остаются)' },
  force: { help: 'писать в непустой каталог результата' },
  warnings: { value: 'файл.json', help: 'полный список предупреждений (сводка — в stderr)' },
  top: { value: 'N', help: 'сколько групп расхождений показать в отчёте сравнения' },
  work: { value: 'каталог', to: 'own', help: 'каталог промежуточной XML-выгрузки; сохраняется после работы. По умолчанию — временный каталог, удаляется' },
};
const opt = (key, extra = {}) => ({ name: O[key].name || key, ...O[key], ...extra });

export const COMMANDS = {
  unpack: {
    group: 'Бинарные файлы ⇄ XML-выгрузка',
    summary: 'распаковать .cf/.cfe/.epf/.erf в XML-выгрузку Конфигуратора',
    usage: 'unpack <файл.cf|.cfe|.epf|.erf> <каталог-выгрузки>',
    args: [['файл', 'бинарный файл 1С'], ['каталог-выгрузки', 'куда записать XML (не нужен с --hash)']],
    min: (flags) => (flags.hash ? 1 : 2), max: 2,
    about: 'Распаковывает конфигурацию, расширение, внешнюю обработку или отчёт в файлы XML-выгрузки — такие же, как пишет Конфигуратор или ibcmd. Платформа 1С не нужна.',
    options: [opt('format'), opt('parent'), opt('like'), opt('platformLanguage'), opt('versionProof'),
      { name: 'ibcmd-projection', help: 'расширение 2.22: записать проекцию родителя в заимствованные формы, как ibcmd' },
      opt('requireComplete'),
      { name: 'hash', value: 'файл.json', help: 'строгая распаковка в SHA-256 файлов без записи XML (каталог не указывается)' },
      { name: 'hashes', value: 'файл.json', help: 'со строгой распаковкой: сохранить SHA-256 файлов (вне каталога выгрузки)' },
      opt('notes')],
    examples: ['unpack Обработка.epf out/Обработка', 'unpack base.cf dump --format=85', 'unpack ext.cfe ext-dump --parent=base.cf'],
    steps: (a, f) => [{ tool: 'pack', argv: ['unpack', ...a, ...f] }],
    pre: (a) => needBinary(a[0]),
  },
  pack: {
    group: 'Бинарные файлы ⇄ XML-выгрузка',
    summary: 'собрать XML-выгрузку в .cf/.cfe/.epf/.erf',
    usage: 'pack <каталог-выгрузки> <файл.cf|.cfe|.epf|.erf>',
    args: [['каталог-выгрузки', 'XML-выгрузка Конфигуратора или ibcmd'], ['файл', 'бинарный файл результата; вид — по расширению']],
    about: 'Собирает бинарный файл из XML-выгрузки без платформы. С --source неизменённые части берутся из исходного файла байт в байт.',
    options: [opt('format'), opt('source'), opt('parent'), opt('context'), opt('like', { help: 'выгрузка Конфигуратора (пары хранимого соответствия в их порядке). По умолчанию — выгрузка ibcmd' }),
      opt('versionProof'), opt('requireComplete'), opt('requirePropertyRoundtrip'), opt('notes')],
    examples: ['pack out/Обработка Обработка.epf', 'pack dump base.cf --source=base-original.cf'],
    steps: (a, f) => [{ tool: 'pack', argv: ['pack', ...a, ...f] }],
    pre: (a) => needDumpFor(a[0], a[1]),
  },
  xml2edt: {
    group: 'XML-выгрузка ⇄ проект EDT',
    summary: 'XML-выгрузка Конфигуратора → проект 1C:EDT',
    usage: 'xml2edt <каталог-выгрузки> <каталог-проекта>',
    args: [['каталог-выгрузки', 'XML-выгрузка конфигурации, расширения, внешних обработок или отчётов'], ['каталог-проекта', 'проект EDT (src/ внутри); пустой, если нет --force/--mirror/--objects']],
    about: 'Конвертирует выгрузку в проект EDT. То, что EDT не хранит, сохраняется в комментариях его файлов, поэтому edt2xml возвращает выгрузку байт в байт (отключается --no-keep).',
    options: [opt('jobs'), opt('only'), opt('objects'), opt('exactObjects'), opt('mirror'), opt('force'),
      { name: 'check', value: 'эталонный-проект', help: 'ничего не писать: сравнить результат с эталоном и напечатать отчёт' },
      { name: 'no-keep', help: 'не сохранять в файлах EDT то, что EDT теряет' },
      { name: 'base-project', value: 'имя', help: 'расширение или внешние объекты: имя проекта EDT базовой конфигурации (выгрузка его не содержит)' },
      { name: 'base-dump', value: 'каталог', help: 'расширение: XML-выгрузка базовой конфигурации (вид заимствованной формы без основного реквизита)' },
      opt('warnings'), opt('top')],
    examples: ['xml2edt dump edt/MyConf', 'xml2edt dump edt/MyConf --mirror', 'xml2edt dump edt/MyConf --objects=Catalog.Товары,Document.Заказ'],
    steps: (a, f) => [{ tool: 'edt', argv: ['xml2edt', ...a, ...f] }],
    pre: (a) => needDump(a[0]),
  },
  edt2xml: {
    group: 'XML-выгрузка ⇄ проект EDT',
    summary: 'проект 1C:EDT → XML-выгрузка Конфигуратора',
    usage: 'edt2xml <каталог-проекта> <каталог-выгрузки>',
    args: [['каталог-проекта', 'проект EDT (с src/)'], ['каталог-выгрузки', 'куда записать XML; пустой, если нет --force/--mirror/--objects']],
    about: 'Конвертирует проект EDT в XML-выгрузку Конфигуратора, пригодную для загрузки в базу или для pack.',
    options: [opt('jobs'), opt('only'), opt('objects'), opt('exactObjects'), opt('mirror'), opt('force'),
      { name: 'check', value: 'эталонная-выгрузка', help: 'ничего не писать: сравнить результат с эталоном и напечатать отчёт' },
      opt('warnings'), opt('top')],
    examples: ['edt2xml edt/MyConf dump', 'edt2xml edt/MyConf dump --mirror'],
    steps: (a, f) => [{ tool: 'edt', argv: ['edt2xml', ...a, ...f] }],
    pre: (a) => needProject(a[0]),
  },
  bin2edt: {
    group: 'Сквозные',
    summary: 'CF/CFE/EPF/ERF → проект 1C:EDT (unpack + xml2edt)',
    usage: 'bin2edt <файл.cf|.cfe|.epf|.erf> <каталог-проекта>',
    args: [['файл', 'конфигурация (.cf), расширение (.cfe), внешняя обработка (.epf) или отчёт (.erf)'], ['каталог-проекта', 'проект EDT; пустой, если нет --force/--mirror']],
    about: 'Распаковывает файл во временную XML-выгрузку и конвертирует её в проект EDT. Промежуточную выгрузку можно сохранить параметром --work. Если --parent — каталог выгрузки, он же передаётся как --base-dump.',
    options: [opt('format', { to: 'pack' }), opt('parent', { to: 'pack' }), opt('like', { to: 'pack' }), opt('platformLanguage', { to: 'pack' }),
      opt('requireComplete', { to: 'pack' }), opt('notes', { to: 'pack' }),
      opt('jobs', { to: 'edt' }), opt('mirror', { to: 'edt' }), opt('force', { to: 'edt' }),
      { name: 'no-keep', to: 'edt', help: 'не сохранять в файлах EDT то, что EDT теряет' },
      { name: 'base-project', value: 'имя', to: 'edt', help: 'расширение или внешний объект: имя проекта EDT базовой конфигурации' },
      { name: 'base-dump', value: 'каталог', to: 'edt', help: 'расширение: XML-выгрузка базовой конфигурации' },
      opt('warnings', { to: 'edt' }), opt('work')],
    examples: ['bin2edt ext.cfe edt/Ext --parent=base.cf --base-project=Base', 'bin2edt base.cf edt/Base --work=dump --jobs=4', 'bin2edt Обработка.epf edt/Обработка'],
    steps: (a, f, x) => {
      const [file, project] = a;
      const edt = [...f.edt];
      const parent = valueOf(f.pack, 'parent');
      if (parent && !valueOf(edt, 'base-dump') && isDir(parent)) edt.push(`--base-dump=${parent}`);
      return [
        { tool: 'pack', argv: ['unpack', file, x.work, ...f.pack], label: 'распаковка' },
        { tool: 'edt', argv: ['xml2edt', x.work, project, ...edt], label: 'конвертация в EDT' },
      ];
    },
    pre: (a, flags) => {
      if (!flags.force && !flags.mirror && nonEmpty(a[1])) return `каталог проекта не пуст: ${a[1]} (укажите --force или --mirror)`;
      const bad = needBinary(a[0]);
      if (bad) return bad;
      if (flags.work && nonEmpty(flags.work)) return `каталог --work не пуст: ${flags.work}`;
      return null;
    },
    work: true,
  },
  edt2bin: {
    group: 'Сквозные',
    summary: 'проект 1C:EDT → CF/CFE/EPF/ERF (edt2xml + pack)',
    usage: 'edt2bin <каталог-проекта> <файл.cf|.cfe|.epf|.erf>',
    args: [['каталог-проекта', 'проект EDT конфигурации, расширения или одного внешнего объекта'], ['файл', 'результат: .cf, .cfe, .epf (обработка) или .erf (отчёт)']],
    about: 'Конвертирует проект EDT во временную XML-выгрузку и собирает из неё бинарный файл. Промежуточную выгрузку можно сохранить параметром --work.',
    options: [opt('jobs', { to: 'edt' }), opt('warnings', { to: 'edt' }),
      opt('format', { to: 'pack' }), opt('source', { to: 'pack' }), opt('parent', { to: 'pack' }), opt('context', { to: 'pack' }),
      opt('like', { to: 'pack', help: 'выгрузка в виде Конфигуратора. По умолчанию — ibcmd' }),
      opt('requireComplete', { to: 'pack', help: 'ошибка вместо частичного результата: файл не собирается, если конвертация или сборка что-то отбросила' }), opt('requirePropertyRoundtrip', { to: 'pack' }), opt('notes', { to: 'pack' }), opt('work')],
    examples: ['edt2bin edt/Ext ext.cfe --parent=base.cf', 'edt2bin edt/Base base.cf --source=base-original.cf', 'edt2bin edt/Обработка Обработка.epf'],
    steps: (a, f, x) => [
      // Strict: what the conversion leaves out stops the build, pack cannot see it in the dump.
      { tool: 'edt', argv: ['edt2xml', a[0], x.work, ...f.edt, ...(x.workGiven ? ['--mirror'] : []), ...(f.pack.includes('--require-complete') ? ['--require-complete'] : [])], label: 'конвертация в XML' },
      { tool: 'pack', argv: ['pack', x.work, a[1], ...f.pack], label: 'сборка' },
    ],
    pre: (a, flags) => needProjectFor(a[0], a[1]) || (flags.work ? sameWork(a[0], flags.work) : null),
    work: true,
  },
  compare: {
    group: 'Проверка',
    summary: 'сравнить два дерева файлов (результат и эталон)',
    usage: 'compare <результат> <эталон>',
    args: [['результат', 'каталог, полученный конвертером'], ['эталон', 'каталог для сравнения']],
    about: 'Печатает отчёт расхождений, сгруппированных по виду; с --json сохраняет группы в файл.',
    options: [opt('only'), opt('top'), { name: 'json', value: 'файл', help: 'записать группы расхождений в JSON' }],
    examples: ['compare dump-new dump-old --top=20'],
    steps: (a, f) => [{ tool: 'edt', argv: ['compare', ...a, ...f] }],
  },
  roundtrip: {
    group: 'Проверка',
    summary: 'EDT → XML → EDT и сравнение с исходным проектом',
    usage: 'roundtrip <каталог-проекта> <рабочий-каталог>',
    args: [['каталог-проекта', 'проект EDT'], ['рабочий-каталог', 'для xml/ и edt/ промежуточных результатов']],
    about: 'Проверяет, что проект проходит конвертацию туда и обратно без изменений.',
    options: [opt('only'), opt('jobs'), { name: 'check', help: 'второй проход сравнивать в потоках, не записывая edt/' }, opt('warnings'), opt('top')],
    examples: ['roundtrip edt/MyConf work'],
    steps: (a, f) => [{ tool: 'edt', argv: ['roundtrip', ...a, ...f] }],
  },
  xmltrip: {
    group: 'Проверка',
    summary: 'XML → EDT → XML и сравнение с исходной выгрузкой',
    usage: 'xmltrip <каталог-выгрузки> <рабочий-каталог>',
    args: [['каталог-выгрузки', 'XML-выгрузка'], ['рабочий-каталог', 'для edt/ и xml/ промежуточных результатов']],
    about: 'Проверяет, что выгрузка возвращается из EDT байт в байт.',
    options: [opt('jobs'), opt('warnings')],
    examples: ['xmltrip dump work'],
    steps: (a, f) => [{ tool: 'edt', argv: ['xmltrip', ...a, ...f] }],
  },
};

export const EXIT = [
  [0, 'успех: всё переведено по известным правилам'],
  [1, 'ошибка: файл не переведён, исключение конвертера'],
  [2, 'неверный вызов: команда, аргументы или параметры'],
  [3, 'выполнено с предупреждениями: часть данных не переведена по известным правилам (см. --warnings, --notes)'],
];

const valueOf = (argv, name) => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const nonEmpty = (p) => isDir(p) && fs.readdirSync(p).length > 0;

// External data processors and reports: the dump holds <Name>.xml (ExternalDataProcessor / ExternalReport) at its
// root and no Configuration.xml; the EDT project keeps them in src/ExternalDataProcessors/<Name>/ or src/ExternalReports/<Name>/.
const EXTERNAL_FOLDER = { epf: 'ExternalDataProcessors', erf: 'ExternalReports' };
const isExternal = (file) => /\.(epf|erf)$/i.test(file);
/** External objects of a dump: [[name, 'epf'|'erf']]. */
function dumpExternals(dir) {
  const out = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.xml') || f === 'ConfigDumpInfo.xml' || !fs.statSync(path.join(dir, f)).isFile()) continue;
    const head = fs.readFileSync(path.join(dir, f), 'utf8').slice(0, 2048);
    const m = /<MetaDataObject\b[^>]*>\s*<External(DataProcessor|Report)\b/.exec(head);
    if (m) out.push([f.slice(0, -4), m[1] === 'Report' ? 'erf' : 'epf']);
  }
  return out;
}
/** External objects of an EDT project: [[name, 'epf'|'erf']]. */
function projectExternals(dir) {
  const out = [];
  for (const [kind, folder] of Object.entries(EXTERNAL_FOLDER)) {
    const root = path.join(dir, 'src', folder);
    if (!isDir(root)) continue;
    for (const n of fs.readdirSync(root)) if (fs.existsSync(path.join(root, n, `${n}.mdo`))) out.push([n, kind]);
  }
  return out;
}
const needDump = (dir) => (!isDir(dir) ? `каталог не найден: ${dir}`
  : fs.existsSync(path.join(dir, 'Configuration.xml')) || dumpExternals(dir).length ? null
    : `не XML-выгрузка (нет Configuration.xml и корневого файла внешней обработки или отчёта): ${dir}`);
const needProject = (dir) => (fs.existsSync(path.join(dir, 'src', 'Configuration', 'Configuration.mdo')) || projectExternals(dir).length ? null
  : fs.existsSync(path.join(dir, 'src')) ? `не проект конфигурации, расширения или внешних объектов (нет src/Configuration/Configuration.mdo, src/ExternalDataProcessors, src/ExternalReports): ${dir}`
    : `не проект EDT (нет src/): ${dir}`);
const BINARY = /\.(cf|cfe|epf|erf)$/i;
const needKind = (file) => (BINARY.test(file) ? null : `неизвестный вид файла (нужен .cf, .cfe, .epf или .erf): ${file}`);
const needBinary = (file) => (!fs.existsSync(file) ? `файл не найден: ${file}` : isDir(file) ? `это каталог, а не файл: ${file}` : needKind(file));
const textOf = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } };
/** A configuration goes to .cf and an extension to .cfe; `extension` tells which the sources in `dir` are. */
const needConfigKind = (extension, file, dir) => (extension === /\.cfe$/i.test(file) ? null
  : `${extension ? 'расширение собирается в .cfe' : 'конфигурация собирается в .cf'}, не в ${path.basename(file)}: ${dir}`);
/** pack: the dump must be of what the file's extension names. */
function needDumpFor(dir, file) {
  const bad = needDump(dir) || needKind(file);
  if (bad) return bad;
  if (fs.existsSync(path.join(dir, 'Configuration.xml'))) {
    if (isExternal(file)) return `выгрузка конфигурации или расширения собирается в .cf или .cfe, не в ${path.basename(file)}: ${dir}`;
    return needConfigKind(/<ConfigurationExtensionPurpose>|<ObjectBelonging>/.test(textOf(path.join(dir, 'Configuration.xml'))), file, dir);
  }
  if (!isExternal(file)) return `выгрузка внешнего объекта собирается в .epf или .erf, не в ${path.basename(file)}: ${dir}`;
  const kind = file.slice(-3).toLowerCase(), ext = dumpExternals(dir);
  return ext.some(([, k]) => k === kind) ? null : `в выгрузке ${kind === 'epf' ? 'внешний отчёт' : 'внешняя обработка'} ${ext[0][0]}: укажите файл .${ext[0][1]}`;
}
/** edt2bin --work: a folder in use is refreshed only when it holds the dump of this very configuration. */
function sameWork(project, work) {
  if (!nonEmpty(work)) return null;
  const uuid = (file) => /<(?:\w+:)?Configuration\b[^>]*?\suuid="([^"]+)"/.exec(textOf(file))?.[1];
  const mine = uuid(path.join(project, 'src', 'Configuration', 'Configuration.mdo')), theirs = uuid(path.join(work, 'Configuration.xml'));
  return mine && theirs && mine !== theirs ? `в каталоге --work выгрузка другой конфигурации: ${work}` : null;
}
/** edt2bin: the kind of the project must fit the file; a binary holds one external object. */
function needProjectFor(dir, file) {
  const bad = needProject(dir) || needKind(file);
  if (bad) return bad;
  const ext = projectExternals(dir);
  const mdo = path.join(dir, 'src', 'Configuration', 'Configuration.mdo');
  const isConfig = fs.existsSync(mdo);
  if (!isExternal(file)) return isConfig ? needConfigKind(/<configurationExtensionPurpose>|<objectBelonging>/.test(textOf(mdo)), file, dir) : `проект внешних объектов собирается в .epf или .erf, не в ${path.basename(file)}: ${dir}`;
  if (isConfig) return `проект конфигурации или расширения собирается в .cf или .cfe, не в ${path.basename(file)}: ${dir}`;
  const kind = file.slice(-3).toLowerCase();
  const fit = ext.filter(([, k]) => k === kind);
  if (ext.length !== 1) return `в проекте ${ext.length} внешних объектов (${ext.map(([n]) => n).join(', ')}): файл собирается из одного; конвертируйте edt2xml и соберите pack каждый объект отдельно`;
  if (!fit.length) return `в проекте ${kind === 'epf' ? 'внешний отчёт' : 'внешняя обработка'} ${ext[0][0]}: укажите файл .${ext[0][1]}`;
  return null;
}

export class UsageError extends Error {}

/** Closest name for a typo (Levenshtein distance up to 2), or null. */
export function suggest(word, names) {
  const d = (a, b) => {
    const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  };
  let best = null, bestD = 3;
  for (const n of names) { const k = d(word, n); if (k < bestD) { best = n; bestD = k; } }
  return best;
}

/**
 * Arguments of a command: positional ones, the options as `--name[=value]` for the converters (split by `to`),
 * and the flags as an object. `--name value` is accepted for an option that takes a value.
 */
export function parseArgs(name, argv) {
  const cmd = COMMANDS[name];
  const byName = new Map(cmd.options.map((o) => [o.name, o]));
  const args = [], flags = {}, routed = { pack: [], edt: [], own: [], all: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') { args.push(...argv.slice(i + 1)); break; }
    if (!a.startsWith('--') || a === '-') {
      if (/^-[^-]/.test(a)) throw new UsageError(`неизвестный параметр: ${a}`);
      args.push(a);
      continue;
    }
    const eq = a.indexOf('=');
    const key = eq < 0 ? a.slice(2) : a.slice(2, eq);
    const o = byName.get(key);
    if (!o) {
      const s = suggest(key, byName.keys());
      throw new UsageError(`неизвестный параметр команды ${name}: --${key}${s ? ` (может быть, --${s}?)` : ''}`);
    }
    let value;
    if (o.value) {
      value = eq >= 0 ? a.slice(eq + 1) : argv[++i];
      if (value === undefined || value === '' || (eq < 0 && value.startsWith('--'))) throw new UsageError(`параметру --${key} нужно значение <${o.value}>`);
    } else if (eq >= 0) throw new UsageError(`параметр --${key} не принимает значение`);
    if (key in flags) throw new UsageError(`параметр --${key} указан дважды`);
    flags[key] = value ?? true;
    const text = value === undefined ? `--${key}` : `--${key}=${value}`;
    routed[o.to || 'all'].push(text);
  }
  const min = typeof cmd.min === 'function' ? cmd.min(flags) : cmd.min ?? cmd.args.length;
  const max = cmd.max ?? cmd.args.length;
  if (args.length < min) throw new UsageError(`не хватает аргументов: ${cmd.args.slice(args.length, min).map(([n]) => `<${n}>`).join(' ')}`);
  if (args.length > max) throw new UsageError(`лишний аргумент: ${args[max]}`);
  return { args, flags, routed };
}

const wrap = (text, width, indent) => {
  const out = [];
  let line = '';
  for (const w of text.split(/\s+/)) {
    if (line && line.length + 1 + w.length > width) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w;
  }
  if (line) out.push(line);
  return out.join(`\n${' '.repeat(indent)}`);
};
const columns = (rows, gap = 2, width = 100) => {
  const w = Math.max(...rows.map(([k]) => k.length)) + gap;
  return rows.map(([k, v]) => `  ${k.padEnd(w)}${wrap(v, width - w - 2, w + 2)}`).join('\n');
};

/** The overall help. */
export function mainHelp() {
  const groups = new Map();
  for (const [name, c] of Object.entries(COMMANDS)) {
    if (!groups.has(c.group)) groups.set(c.group, []);
    groups.get(c.group).push([name, c.summary]);
  }
  return [
    `v8conv ${VERSION} — конвертер исходников 1С без платформы:`,
    '  бинарные файлы (.cf .cfe .epf .erf) ⇄ XML-выгрузка Конфигуратора ⇄ проект 1C:EDT',
    '',
    'Использование:',
    '  v8conv <команда> <аргументы> [параметры]',
    '  v8conv help <команда>        справка по команде (или: v8conv <команда> --help)',
    '',
    ...[...groups].flatMap(([g, rows]) => [`${g}:`, columns(rows), '']),
    'Общие параметры:',
    columns([['-h, --help', 'показать справку'], ['-V, --version', 'показать версию']]),
    '',
    'Значения параметров: --имя=значение или --имя значение.',
    '',
    'Коды выхода:',
    columns(EXIT.map(([c, t]) => [String(c), t])),
    '',
    'Примеры:',
    '  v8conv bin2edt base.cf edt/Base',
    '  v8conv edt2bin edt/Base base.cf --source=base.cf',
    '  v8conv unpack Обработка.epf src/Обработка',
    '  v8conv unpack base.cf dump --format=85',
    '',
    'Документация: docs/v8conv.md',
  ].join('\n');
}

/** The help of one command. */
export function commandHelp(name) {
  const c = COMMANDS[name];
  const parts = [`v8conv ${name} — ${c.summary}`, '', 'Использование:', `  v8conv ${c.usage} [параметры]`, '', wrap(c.about, 98, 0), '',
    'Аргументы:', columns(c.args.map(([n, t]) => [`<${n}>`, t])), ''];
  const label = { pack: 'Распаковка и сборка (v8-pack)', edt: 'Конвертация XML ⇄ EDT (edt-xml)', own: 'Общие' };
  // Groups in the order of the steps (edt2bin converts first, then packs).
  const routedGroups = c.work ? [...c.steps([], { pack: [], edt: [] }, {}).map((s) => s.tool), 'own'] : [null];
  for (const to of routedGroups) {
    const opts = c.options.filter((o) => (to ? (o.to || 'own') === to : true));
    if (!opts.length) continue;
    parts.push(to ? `Параметры — ${label[to]}:` : 'Параметры:');
    parts.push(columns(opts.map((o) => [`--${o.name}${o.value ? `=<${o.value}>` : ''}`, o.help])), '');
  }
  parts.push('Примеры:', ...c.examples.map((e) => `  v8conv ${e}`), '', `Коды выхода: ${EXIT.map(([k]) => k).join(', ')} — см. v8conv --help.`);
  return parts.join('\n');
}

/** Runs one converter step; returns its exit code. */
function runStep(step, { stdio = 'inherit' } = {}) {
  const r = spawnSync(process.execPath, [TOOLS[step.tool], ...step.argv], { stdio });
  if (r.error) throw r.error;
  return r.status ?? 1;
}

/** The command line; returns the exit code. `io` replaces the console and the runner in tests. */
export function main(argv, io = {}) {
  const out = io.out || ((s) => process.stdout.write(`${s}\n`));
  const err = io.err || ((s) => process.stderr.write(`${s}\n`));
  const run = io.run || runStep;
  const [first, ...rest] = argv;
  if (!first || first === '-h' || first === '--help') { out(mainHelp()); return first ? 0 : 2; }
  if (first === '-V' || first === '--version') { out(`v8conv ${VERSION} (node ${process.versions.node})`); return 0; }
  if (first === 'help') {
    if (!rest.length) { out(mainHelp()); return 0; }
    if (!COMMANDS[rest[0]]) return unknown(rest[0], err);
    out(commandHelp(rest[0]));
    return 0;
  }
  if (!COMMANDS[first]) return unknown(first, err);
  if (rest.includes('-h') || rest.includes('--help')) { out(commandHelp(first)); return 0; }
  const cmd = COMMANDS[first];
  let parsed;
  try { parsed = parseArgs(first, rest); } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    err(`v8conv ${first}: ${e.message}`);
    err(`Использование: v8conv ${cmd.usage} [параметры]   (v8conv help ${first})`);
    return 2;
  }
  const { args, flags, routed } = parsed;
  const problem = cmd.pre?.(args, flags);
  if (problem) { err(`v8conv ${first}: ${problem}`); return 2; }
  const route = { pack: [...routed.pack, ...routed.all], edt: [...routed.edt, ...routed.all] };
  const x = {};
  if (cmd.work) {
    x.workGiven = !!flags.work;
    x.work = flags.work ? path.resolve(flags.work) : fs.mkdtempSync(path.join(os.tmpdir(), 'v8conv-'));
  }
  const flat = [...routed.all];
  const steps = cmd.steps(args, cmd.work ? route : flat, x);
  let code = 0;
  try {
    for (const [i, step] of steps.entries()) {
      if (steps.length > 1) err(`[${i + 1}/${steps.length}] ${step.label}`);
      const c = run(step);
      // 3 (warnings) lets the next step run and stays the result unless an error follows.
      if (c !== 0 && c !== 3) {
        if (steps.length > 1) err(`v8conv ${first}: шаг «${step.label}» завершился с кодом ${c}${x.workGiven ? '' : ' (промежуточный каталог удалён; сохранить его — --work)'}`);
        return c;
      }
      code = Math.max(code, c);
    }
  } finally {
    if (cmd.work && !x.workGiven) rmTreeSync(x.work);
  }
  return code;
}

function unknown(name, err) {
  const s = suggest(name, Object.keys(COMMANDS));
  err(`v8conv: неизвестная команда «${name}»${s ? `. Может быть, «${s}»?` : ''}`);
  err('Список команд: v8conv --help');
  return 2;
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = main(process.argv.slice(2));
}
