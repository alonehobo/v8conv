// Configuration root and its companions: Configuration.xml -> Configuration.mdo and the
// Ext/ files that have their own EDT format (.cai, .hpwa, .scc, .distr).
//
// The generic descriptor converter (mdo.mjs) learns property rules per class from many
// objects; Configuration is a singleton with many unique properties, so its rules are
// written out here.
import fs from 'node:fs';
import { parseXml } from '../v8-xml.mjs';
import { readFile } from './io.mjs';
import { el, serializeEdt } from './xml-write.mjs';
import { kids, kid, attrOf, lc, recordProps } from './shape.mjs';
import { xmlToMdo, helpNode, extensionNode, mdoSchema } from './mdo.mjs';
import { adopted, EXT_NS } from './mdo-ext.mjs';
import { warn } from './warn.mjs';

const text = (f, v) => el(f, [], [], v);

/** ChildObjects tag of Configuration.xml -> EDT feature, in the order EDT writes them. */
const CHILD_FEATURES = [
  ['Subsystem', 'subsystems'], ['StyleItem', 'styleItems'], ['Style', 'styles'], ['CommonPicture', 'commonPictures'],
  // Interfaces of the ordinary application (БП 2.0): listed here, their files kept under unknown/.
  ['Interface', 'interfaces'],
  ['SessionParameter', 'sessionParameters'], ['Role', 'roles'], ['CommonTemplate', 'commonTemplates'],
  ['FilterCriterion', 'filterCriteria'], ['CommonModule', 'commonModules'], ['CommonAttribute', 'commonAttributes'],
  ['ExchangePlan', 'exchangePlans'], ['XDTOPackage', 'xDTOPackages'], ['WebService', 'webServices'],
  ['HTTPService', 'httpServices'], ['WSReference', 'wsReferences'], ['EventSubscription', 'eventSubscriptions'],
  ['ScheduledJob', 'scheduledJobs'], ['SettingsStorage', 'settingsStorages'], ['FunctionalOption', 'functionalOptions'],
  ['FunctionalOptionsParameter', 'functionalOptionsParameters'], ['DefinedType', 'definedTypes'],
  ['CommonCommand', 'commonCommands'], ['CommandGroup', 'commandGroups'], ['Constant', 'constants'],
  ['CommonForm', 'commonForms'], ['Catalog', 'catalogs'], ['Document', 'documents'],
  ['DocumentNumerator', 'documentNumerators'], ['Sequence', 'sequences'], ['DocumentJournal', 'documentJournals'],
  ['Enum', 'enums'], ['Report', 'reports'], ['DataProcessor', 'dataProcessors'],
  ['InformationRegister', 'informationRegisters'], ['AccumulationRegister', 'accumulationRegisters'],
  ['ChartOfCharacteristicTypes', 'chartsOfCharacteristicTypes'], ['ChartOfAccounts', 'chartsOfAccounts'],
  ['AccountingRegister', 'accountingRegisters'], ['ChartOfCalculationTypes', 'chartsOfCalculationTypes'],
  ['CalculationRegister', 'calculationRegisters'], ['BusinessProcess', 'businessProcesses'], ['Task', 'tasks'],
  ['ExternalDataSource', 'externalDataSources'],
  ['IntegrationService', 'integrationServices'], ['Bot', 'bots'], ['WebSocketClient', 'webSocketClients'], ['PaletteColor', 'paletteColors'],
];
const FEATURE_RANK = new Map(CHILD_FEATURES.map(([t], i) => [t, i]));
const FEATURE_NAME = new Map(CHILD_FEATURES);

/** Enumeration values EDT spells differently. */
const USE_PURPOSE = { PlatformApplication: 'PersonalComputer', MobilePlatformApplication: 'MobileDevice' };
/** Values EDT omits (the feature default). */
const DEFAULTS = {
  MainClientApplicationWindowMode: 'Normal',
  SynchronousPlatformExtensionAndAddInCallUseMode: 'Use',
  ModalityUseMode: 'Use', // конфигурация Г (ERP 2): EDT omits it
  DatabaseTablespacesUseMode: 'DontUse',
  DataLockControlMode: 'Automatic', // УТП Казахстан (8.2.13): EDT omits it
  InterfaceCompatibilityMode: 'Taxi',
  // 8.5 properties (БСП 3.2) and the newest extension compatibility mode.
  MainClientApplicationWindowInterfaceVariant: 'NavigationLeft',
  ClientApplicationTheme: 'Auto',
  ClientApplicationWindowsOpenVariant: 'OpenDataInTabs',
  ConfigurationExtensionCompatibilityMode: 'Version8_5_1',
  // EDT omits DontUse (ЗУП КОРП); Use is written (Розница).
  Version85InterfaceMigrationMode: 'DontUse',
  // The first literal of an enumeration is never written (value-oracle.mjs, EDT 2026.2).
  DefaultRunMode: 'Auto', ScriptVariant: 'English', ObjectAutonumerationMode: 'AutoFree',
  // An extension: Patch is not written (148 of 152 extensions of a corpus of extensions); AddOn, Customization are.
  ConfigurationExtensionPurpose: 'Patch',
};
/** Properties whose position differs from the dump: EDT writes them next to the reference they decorate. */
const SPECIAL = new Set(['InternalInfo', 'UsePurposes', 'UsedMobileApplicationFunctionalities', 'AllowedIncomingShareRequestTypes', 'DefaultLanguage']);

const localized = (f, x) => kids(x, 'item').map((i) => el(f, [], [text('key', kid(i, 'lang')?.text ?? ''), text('value', kid(i, 'content')?.text ?? '')]));
const compat = (v) => (/^Version\d/.test(v) ? v.replace(/^Version/, '').replace(/_/g, '.') : v);

/** Mobile functionalities: only enabled ones are written; the first enum literal is the feature default and carries no name. */
function mobileFunctionalities(x) {
  const FIRST = 'Biometrics';
  const list = kids(x).filter((i) => kid(i, 'use')?.text === 'true').map((i) => {
    const n = kid(i, 'functionality')?.text;
    return el('functionality', [], [...(n === FIRST ? [] : [text('functionality', n)]), text('use', 'true')]);
  });
  // Permission messages follow the functionalities; the first permission literal carries no name either.
  const msgs = kids(x, 'permissionMessage').map((m) => {
    const n = kid(m, 'permission')?.text;
    for (const c of kids(m)) if (!['permission', 'description'].includes(c.local)) warn('drop', 'config-permission-message', c.local);
    return el('permissionMessage', [], [...(n && n !== FIRST ? [text('permission', n)] : []), ...localized('description', kid(m, 'description') ?? { children: [] })]);
  });
  for (const c of kids(x)) if (!['functionality', 'permissionMessage'].includes(c.local)) warn('drop', 'config-mobile-element', c.local);
  return list.length || msgs.length ? [el('usedMobileApplicationFunctionalities', [], [...list, ...msgs])] : [];
}

/** Processing variant of an incoming share request: the dump keeps a number, EDT an enum literal (0 is the default). */
export const SHARE_VARIANT = { 1: 'Edit' };

/** Incoming share request: the one filled of mime / uti / ext; non-default variant and custom flag follow. */
function shareTypes(x) {
  return kids(x).map((v) => {
    const out = [];
    for (const n of ['mime', 'uti', 'ext']) { const t = kid(v, n)?.text; if (t) out.push(text(n, t)); }
    const pv = kid(v, 'processingVariant')?.text;
    if (pv && pv !== '0') {
      if (!SHARE_VARIANT[pv]) warn('loss', 'share-processing-variant', `processingVariant ${pv}: no EDT value known, written as is`);
      out.push(text('processingVariant', SHARE_VARIANT[pv] || pv));
    }
    if (kid(v, 'isCustom')?.text === 'true') out.push(text('isCustom', 'true'));
    return el('allowedIncomingShareRequestTypes', [], out);
  });
}

/** Generic property: empty/false/default -> nothing; list of items -> repeated feature; scalar -> text. */
function property(p, ctx) {
  const n = p.local, f = lc(n), ch = p.children;
  if (n === 'Name') return [text('name', p.text)];
  // EDT does not model the interfaces of the ordinary application, nor keeps the default one.
  if (n === 'DefaultInterface') { if (p.text) warn('loss', 'configuration-default-interface', `${p.text}: EDT keeps no default interface`); return []; }
  if (n === 'Synonym') return localized('synonym', p);
  if (n === 'UsePurposes') return kids(p).map((v) => text('usePurposes', USE_PURPOSE[v.text] || v.text));
  if (n === 'UsedMobileApplicationFunctionalities') return mobileFunctionalities(p);
  if (n === 'AllowedIncomingShareRequestTypes') return shareTypes(p);
  // The main section picture goes before ShortCaption (8.5), else before DefaultStyle (Аптека), else before DefaultLanguage.
  if (n === 'ShortCaption' && ctx.mainPicture) { ctx.mainPicture = false; return [el('mainSectionPicture'), ...localized(f, p)]; }
  if (n === 'DefaultStyle' && ctx.mainPicture && p.text) { ctx.mainPicture = false; return [el('mainSectionPicture'), ...property(p, ctx)]; }
  if (n === 'DefaultLanguage') {
    return [...(ctx.mainPicture ? [el('mainSectionPicture')] : []), ...(p.text ? [text(f, p.text)] : [])];
  }
  if (ch.length && ch.every((c) => c.local === 'item' && kid(c, 'lang'))) {
    const out = localized(f, p);
    return n === 'DetailedInformation' ? [...out, ...(ctx.logo ? [el('logo')] : []), ...(ctx.splash ? [el('splash')] : [])] : out;
  }
  if (ch.length) return ch.map((c) => text(f, c.text));
  let out = [];
  // An extension writes its compatibility mode even at the newest one (УНФ 8.5: 8.5.1).
  if (p.text !== '' && p.text !== undefined && p.text !== 'false' && (DEFAULTS[n] !== p.text || (ctx.extension && n === 'ConfigurationExtensionCompatibilityMode'))) {
    out = [text(f, /Compatibility(Mode)?$/.test(n) && n !== 'InterfaceCompatibilityMode' ? compat(p.text) : p.text)];
  }
  return out;
}

/** Re-indents a standalone mdclass:Language descriptor into an inline `languages` element. */
function inlineLanguage(root, rel) {
  const lines = xmlToMdo({ root, rel, parts: [] }).toString('utf8').split('\r\n');
  // uuid and what follows it (the base language of a borrowed one: extendedConfigurationObject).
  const attrs = lines[1].match(/ uuid="[^"]+"(?: [\w:]+="[^"]*")*/)[0];
  return [`  <languages${attrs}>`, ...lines.slice(2, -2).map((l) => `  ${l}`), '  </languages>'];
}

/**
 * Configuration.xml -> Configuration.mdo.
 * @param {{root: string, rel: string, parts?: string[]}} a parts: merged Ext files of the dump
 */
export function configurationToEdt({ root, rel = 'Configuration.xml', parts = [] }) {
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  const cls = doc.children.find((c) => attrOf(c, 'uuid')) || doc.children[0];
  const props = kid(cls, 'Properties');
  const partSet = new Set(parts.map((p) => p.replace(/^Ext\//, '')));
  const ctx = { mainPicture: partSet.has('MainSectionPicture.xml'), splash: partSet.has('Splash.xml'), logo: partSet.has('Logo.xml'), extension: kid(props, 'ObjectBelonging')?.text === 'Adopted' };

  const contained = kids(kid(cls, 'InternalInfo') || { children: [] }, 'ContainedObject')
    .map((c) => el('containedObjects', [['classId', kid(c, 'ClassId').text], ['objectId', kid(c, 'ObjectId').text]]));
  const nodes = [];
  let helpAt = -1;
  // EDT writes the window mode after the addresses, the dump before the language.
  const ordered = [...props.children], mode = ordered.findIndex((p) => p.local === 'MainClientApplicationWindowMode');
  const after = ordered.findIndex((p) => p.local === 'ConfigurationInformationAddress');
  if (mode >= 0 && after > mode) ordered.splice(after, 0, ...ordered.splice(mode, 1));
  for (const p of ordered) {
    nodes.push(...property(p, ctx));
    if (p.local === 'IncludeHelpInContents') helpAt = nodes.length;
    if (p.local === 'Comment' || (p.local === 'Synonym' && !kid(props, 'Comment'))) { /* containedObjects follow below */ }
  }
  // containedObjects sit right after name / synonym / comment.
  const at = nodes.findIndex((n) => n.name !== 'name' && n.name !== 'synonym' && n.name !== 'comment');
  nodes.splice(at < 0 ? nodes.length : at, 0, ...contained);
  // Help pages (Ext/Help.xml) follow includeHelpInContents.
  const help = helpNode(root, parts.find((p) => p === 'Ext/Help.xml'));
  if (help.length) {
    // Help follows IncludeHelpInContents (written or left out as false).
    nodes.splice(helpAt < 0 ? nodes.length : helpAt + contained.length, 0, ...help);
  }
  // A configuration extension (ObjectBelonging=Adopted): the extension block, and the learned EDT order of
  // its properties (the dump writes ObjectBelonging first, EDT after name / synonym / comment).
  const xmlns = [['xmlns:mdclass', 'http://g5.1c.ru/v8/dt/metadata/mdclass']];
  const rp = recordProps(props);
  if (adopted(rp)) {
    const state = { root, objRel: 'Configuration' };
    nodes.push(extensionNode('Configuration', rp, kid(cls, 'InternalInfo'), state));
    const order = mdoSchema().Configuration?.edtOrder || [];
    const rank = new Map(order.map((n, i) => [n, i]));
    for (const n of nodes) if (!rank.has(n.name)) warn('guess', 'configuration-unseen-order', `${n.name}: kept in the dump's place`);
    const sorted = nodes.map((n, i) => [n, i]).sort((a, b) => (rank.get(a[0].name) ?? a[1]) - (rank.get(b[0].name) ?? b[1]) || a[1] - b[1]).map(([n]) => n);
    nodes.splice(0, nodes.length, ...sorted);
    xmlns.unshift(['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance']);
    xmlns.push(['xmlns:mdclassExtension', EXT_NS]);
  }
  const head = serializeEdt(el('mdclass:Configuration', [...xmlns, ['uuid', attrOf(cls, 'uuid')]], nodes))
    .toString('utf8').split('\r\n');
  // head: decl, <root>, ...nodes, </root>, '' — languages and child lists are written as lines below.
  const closing = head.length - 2;

  const body = [];
  const children = kid(cls, 'ChildObjects');
  const byTag = new Map();
  for (const c of kids(children)) {
    if (!byTag.has(c.local)) byTag.set(c.local, []);
    byTag.get(c.local).push(c.text);
  }
  for (const name of byTag.get('Language') || []) body.push(...inlineLanguage(root, `Languages/${name}.xml`));
  const tags = [...byTag.keys()].filter((t) => t !== 'Language')
    .sort((a, b) => (FEATURE_RANK.get(a) ?? 1e6) - (FEATURE_RANK.get(b) ?? 1e6));
  for (const t of tags) {
    if (!FEATURE_RANK.has(t)) warn('guess', 'configuration-unseen-child', `${t}: feature name and place not seen`);
    const f = FEATURE_NAME.get(t) || `${lc(t)}s`;
    for (const name of byTag.get(t)) body.push(`  <${f}>${t}.${name}</${f}>`);
  }
  return Buffer.from([...head.slice(0, closing), ...body, head[closing], ''].join('\r\n'), 'utf8');
}

/** Ext/StandaloneConfigurationContent.bin (XML in a .bin wrapper) -> MobileApplicationContent.scc. */
export function standaloneContentToEdt({ root, rel = 'Ext/StandaloneConfigurationContent.bin' }) {
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  const out = [];
  for (const c of kids(doc)) {
    if (c.local === 'UsedItem' || c.local === 'UnusedItem') out.push(el(lc(c.local), [['metadata', kid(c, 'Metadata').text]]));
    else if (c.local === 'PriorityItem') out.push(el('priorityItem', [['metadata', kid(c, 'Metadata').text], ['priority', kid(c, 'Priority').text]]));
    else if (c.local === 'DataExchangeSettings') {
      const attrs = [];
      const plan = kid(c, 'ExchangePlanUUID')?.text;
      if (plan) attrs.push(['exchangePlan', plan]);
      for (const [x, a] of [['ExchangeOnChangeData', 'exchangeOnChangeData'], ['ExchangePeriod', 'exchangePeriod'], ['TransactionCount', 'transactionCount'], ['InactiveNodesCleanupTimeout', 'inactiveNodesCleanupTimeout']]) {
        const v = kid(c, x)?.text;
        if (v !== undefined && !(x === 'InactiveNodesCleanupTimeout' && v === '0')) attrs.push([a, v]);
      }
      out.push(el('dataExchangeSettings', attrs));
    }
  }
  return serializeEdt(el('scc:StandaloneContent', [['xmlns:scc', 'http://g5.1c.ru/v8/dt/scc']], out));
}

/** Ext/HomePageWorkArea.xml -> .hpwa */
export function hpwaToEdt({ root, rel = 'Ext/HomePageWorkArea.xml' }) {
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  const nodes = [];
  const t = kid(doc, 'WorkingAreaTemplate');
  // One column is the default template.
  if (t && t.text !== 'OneColumn') nodes.push(text('workingAreaTemplate', t.text));
  for (const col of doc.children.filter((c) => /Column$/.test(c.local))) {
    const items = kids(col, 'Item').map((it) => {
      const v = kid(it, 'Visibility');
      const vis = [];
      if (kid(v, 'Common')?.text === 'true') vis.push(text('common', 'true'));
      for (const r of kids(v, 'Value')) {
        vis.push(el('for', [], [...(r.text === 'true' ? [text('value', 'true')] : []), text('role', attrOf(r, 'name'))]));
      }
      return el('items', [], [text('form', kid(it, 'Form').text), text('height', kid(it, 'Height')?.text ?? ''), el('visibility', [], vis)]);
    });
    nodes.push(el('columns', [], items));
  }
  return serializeEdt(el('hpwa:HomePageWorkArea', [['xmlns:hpwa', 'http://g5.1c.ru/v8/dt/hpwa']], nodes));
}

/** Well-known client interface panels (panel definition uuid -> EDT name). */
const PANELS = {
  '8e10648b-f52d-4ec2-b4dd-87de33778d95': 'ToolsPanel',
  'cbab57f2-a0f3-4f0a-89ea-4cb19570ab75': 'OpenedPanel',
  'b553047f-c9aa-4157-978d-448ecad24248': 'SectionPanel',
  '13322b22-3960-4d68-93a6-fe2dd7f28ca3': 'FavoritePanel',
  'c933ac92-92cd-459d-81cc-e0c8a83ced99': 'HistoryPanel',
  'b2735bd3-d822-4430-ba59-c9e869693b24': 'FunctionsPanel',
};
/** The section panel is written with pictures and text; the dump keeps no display type for it. */
const PANEL_DISPLAY = { SectionPanel: 'PictureAndText' };

/** Ext/ClientApplicationInterface.xml -> .cai */
export function caiToEdt({ root, rel = 'Ext/ClientApplicationInterface.xml' }) {
  const doc = parseXml(readFile(root, rel).toString('utf8'));
  const used = new Set();
  const nodes = [];
  const spr = new Map(kids(doc, 'panelDef').filter((d) => kid(d, 'spr')).map((d) => [attrOf(d, 'id'), kid(d, 'spr').text]));
  for (const d of kids(doc, 'panelDef')) for (const c of kids(d)) if (c.local !== 'spr') warn('drop', 'cai-panel-definition', c.local);
  const panelAttrs = (id, uuid) => {
    const name = PANELS[uuid];
    if (!name) throw new Error(`unknown interface panel ${uuid}`);
    const a = [['id', id], ['name', name]];
    // The panel definition's display type (spr); without it the section panel shows pictures and text.
    const shown = spr.get(uuid) ?? PANEL_DISPLAY[name];
    if (shown) a.push(['displayType', shown]);
    return a;
  };
  // A side holds a single panel (CaiPanel) or a group whose nested panels are listed flat (CaiGroup).
  const panelsOf = (x) => [...kids(x, 'panel'), ...kids(x, 'group').flatMap(panelsOf)];
  // A side may repeat (two <top> blocks): each block's groups and panels follow in order.
  // EDT writes the sides top, bottom, left (ДО КОРП: bottom before left, as in no dump); right is not in the corpus.
  if (kids(doc, 'right').length) warn('guess', 'cai-right-side', 'the place of the right side is not in the corpus');
  for (const side of ['top', 'bottom', 'left', 'right']) {
    for (const c of kids(doc, side).flatMap((s) => kids(s))) {
      if (c.local === 'panel') {
        const uuid = kid(c, 'uuid').text;
        used.add(uuid);
        nodes.push(el(side, [['xsi:type', 'cai:CaiPanel'], ...panelAttrs(attrOf(c, 'id'), uuid)]));
        continue;
      }
      if (c.local !== 'group') continue;
      const panels = panelsOf(c).map((p) => {
        const uuid = kid(p, 'uuid').text;
        used.add(uuid);
        return el('panels', panelAttrs(attrOf(p, 'id'), uuid));
      });
      nodes.push(el(side, [['xsi:type', 'cai:CaiGroup'], ['id', attrOf(c, 'id')]], panels));
    }
  }
  for (const d of kids(doc, 'panelDef')) {
    const id = attrOf(d, 'id');
    if (used.has(id)) continue;
    if (!PANELS[id]) throw new Error(`unknown interface panel ${id}`);
    // An unplaced panel keeps its display type too (SectionPanel: PictureAndText).
    nodes.push(el('unset', panelAttrs(id, id)));
  }
  // xsi is declared only when a group uses it (Тестировщик: every panel unplaced, no xsi:type).
  const xsi = nodes.some((n) => n.attrs?.some(([k]) => k === 'xsi:type')) ? [['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance']] : [];
  return serializeEdt(el('cai:ClientApplicationInterface', [...xsi, ['xmlns:cai', 'http://g5.1c.ru/v8/dt/cai']], nodes));
}

/** Tokens of a 1C brace list: strings unquoted, brackets and commas dropped. */
function braceValues(src) {
  const out = [];
  const n = src.length;
  let i = 0;
  while (i < n) {
    const c = src.charCodeAt(i);
    if (c === 123 || c === 125 || c === 44 || c === 10 || c === 13) { i++; continue; }
    if (c === 34) {
      let s = '';
      i++;
      for (;;) {
        const q = src.indexOf('"', i);
        s += src.slice(i, q);
        if (src.charCodeAt(q + 1) === 34) { s += '"'; i = q + 2; continue; }
        i = q + 1;
        break;
      }
      out.push(s);
      continue;
    }
    let j = i;
    while (j < n && ',{}\r\n'.indexOf(src[j]) < 0) j++;
    out.push(src.slice(i, j));
    i = j;
  }
  return out;
}

const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** Update rule blocks (12 values after the distributives) seen with EDT references; all give the same rules element. */
const KNOWN_RULES = new Set(['1,0,1,1,1,0,1,0,1,1,1,1', '1,0,0,0,1,0,1,0,1,1,1,1', '1,0,1,0,1,0,1,0,1,1,1,1']);
const RULES_ATTRS = 'existingIdenticalObjectsWithFreeModeKeepMode="true" existingIdenticalObjectsWithWarningModeKeepMode="true" existingDifferentObjectsWithFreeModeKeepMode="true" existingDifferentObjectsWithFreeMode="ChangesAllowed" existingDifferentObjectsWithWarningModeKeepMode="true" existingDifferentObjectsWithWarningMode="ChangesAllowed"';
const SUPPORT_MODE = { 0: null, 1: 'ChangesAllowed', 2: 'Cancelled' };
// The second value of an item: the mode of the vendor object (Экзаменатор: 2 = ProtectMode).
const PARENT_MODE = { 0: null, 2: 'ProtectMode' };

/**
 * Ext/ParentConfigurations.bin (vendor support list, 1C brace text) -> Configuration.distr.
 * Layout: {6, ?, count, parentId, ?, configVersion, release, provider, name, itemCount,
 * itemCount x (mode, 0, userId, parentId), 0, 0, distributives count, key, rules...}. Only a single parent
 * configuration is understood; the rules block is known for one value (see KNOWN_RULES_TAIL).
 */
export function parentConfigurationsToEdt({ root, rel = 'Ext/ParentConfigurations.bin' }) {
  const v = braceValues(readFile(root, rel).toString('utf8').replace(/^﻿/, ''));
  if (v[0] !== '6' || v[2] !== '1') throw new Error(`unsupported ParentConfigurations layout: ${v.slice(0, 3)}`);
  const [, , , id, , version, release, provider, name, count] = v;
  const items = +count;
  const first = 10;
  const tail = v.slice(first + items * 4);
  // tail: 0, 0, distributives count, count x (key, 0), rules block.
  const keys = [];
  for (let i = 0; i < +tail[2]; i++) keys.push(tail[3 + 2 * i]);
  const rules = tail.slice(3 + 2 * keys.length).join(',');
  if (!KNOWN_RULES.has(rules)) throw new Error(`unknown rules block: ${rules}`);
  // Header flags: v[1] — the file is a distributive, v[4] — the parent is stored in the configuration itself.
  const fileState = v[1] === '1' ? ' fileState="Distributive"' : '';
  const storeMode = v[4] === '1' ? ' storeMode="Self"' : '';
  const out = ['<?xml version="1.0" encoding="UTF-8"?>',
    `<distributionSupport:DistributionSupport xmlns:distributionSupport="http://g5.1c.ru/v8/dt/distribution/model" version="6"${fileState} updateAvailable="true">`,
    `  <parentConfigurationInfos id="${id}"${storeMode} configRelease="${escAttr(release)}" providerName="${escAttr(provider)}" configName="${escAttr(name)}" configVersion="${version}">`,
    `    <rules ${RULES_ATTRS}/>`,
    '    <supportLanguages/>'];
  // EDT keeps the items in a Java HashMap keyed by userId: iteration is by bucket, ties in insertion order.
  let cap = 16;
  while (items > cap * 0.75) cap *= 2;
  const bucket = (u) => {
    const w = [0, 8, 16, 24].map((o) => parseInt(u.replace(/-/g, '').slice(o, o + 8), 16) | 0);
    const h = w[0] ^ w[1] ^ w[2] ^ w[3];
    return (h ^ (h >>> 16)) & (cap - 1);
  };
  const rows = [];
  for (let k = 0, p = first; k < items; k++, p += 4) {
    const mode = SUPPORT_MODE[v[p]];
    if (mode === undefined) throw new Error(`unknown support mode ${v[p]}`);
    const pmode = PARENT_MODE[v[p + 1]];
    if (pmode === undefined) throw new Error(`unknown parent support mode ${v[p + 1]}`);
    if (mode && pmode) warn('guess', 'distr-both-modes', `${v[p + 2]}: userMode and parentMode together, attribute order not seen`);
    rows.push({ b: bucket(v[p + 2]), k, line: `    <items userId="${v[p + 2]}" parentId="${v[p + 3]}"${pmode ? ` parentMode="${pmode}"` : ''}${mode ? ` userMode="${mode}"` : ''}/>` });
  }
  rows.sort((a, b) => a.b - b.b || a.k - b.k);
  for (const r of rows) out.push(r.line);
  out.push('  </parentConfigurationInfos>', ...keys.map((k) => `  <distributives key="${k}"/>`), '</distributionSupport:DistributionSupport>', '');
  return Buffer.from(out.join('\r\n'), 'utf8');
}
