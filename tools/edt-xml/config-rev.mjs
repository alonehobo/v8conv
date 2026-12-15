// EDT -> Configurator XML for the configuration root and its companions (inverse of configuration.mjs):
// Configuration.mdo -> Configuration.xml + Languages/*.xml + Ext/MainSectionPicture.xml, Ext/Splash.xml,
// .cai / .hpwa / .scc / .distr -> Ext/*.xml|bin.
// Each converter: ({ src, rel }) => [{ path, data }] (rel = EDT path under src, path = dump-relative).
// Values the forward drops (false, empty, defaults) are restored from the property tables below.
import { compatNum, formatOfProject, isFormat85 } from './modes.mjs';
// EDT-side reads go through edt-fs.mjs: the single-pass keep answers them from memory.
import fs from './edt-fs.mjs';
import path from 'node:path';
import { parseXml } from '../v8-xml.mjs';
import { el } from './xml-write.mjs';
import { serializeCfg } from './rev-write.mjs';
import { kids, kid, attrOf, lc } from './shape.mjs';
import { warn } from './warn.mjs';
import { SHARE_VARIANT } from './configuration.mjs';

/** EDT processing variant of an incoming share request -> the number of the dump. */
function shareVariant(v) {
  if (v === undefined) return '0';
  const n = Object.keys(SHARE_VARIANT).find((k) => SHARE_VARIANT[k] === v);
  if (n === undefined && !/^\d+$/.test(v)) warn('loss', 'share-processing-variant', `processingVariant ${v}: no dump number known, written as 0`);
  return n ?? (/^\d+$/.test(v) ? v : '0');
}

const text = (name, v) => el(name, [], [], v === '' || v === undefined ? undefined : v);
const read = (src, rel) => parseXml(fs.readFileSync(path.join(src, ...rel.split('/')), 'utf8'));

const NS = {
  xs: ['xmlns:xs', 'http://www.w3.org/2001/XMLSchema'],
  xsi: ['xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance'],
  xr: ['xmlns:xr', 'http://v8.1c.ru/8.3/xcf/readable'],
  ext: ['xmlns', 'http://v8.1c.ru/8.3/xcf/extrnprops'],
  ver: ['version', '2.20'],
};
const MD_NS = [
  ['xmlns', 'http://v8.1c.ru/8.3/MDClasses'], ['xmlns:app', 'http://v8.1c.ru/8.2/managed-application/core'],
  ['xmlns:cfg', 'http://v8.1c.ru/8.1/data/enterprise/current-config'], ['xmlns:cmi', 'http://v8.1c.ru/8.2/managed-application/cmi'],
  ['xmlns:ent', 'http://v8.1c.ru/8.1/data/enterprise'], ['xmlns:lf', 'http://v8.1c.ru/8.2/managed-application/logform'],
  ['xmlns:style', 'http://v8.1c.ru/8.1/data/ui/style'], ['xmlns:sys', 'http://v8.1c.ru/8.1/data/ui/fonts/system'],
  ['xmlns:v8', 'http://v8.1c.ru/8.1/data/core'], ['xmlns:v8ui', 'http://v8.1c.ru/8.1/data/ui'],
  ['xmlns:web', 'http://v8.1c.ru/8.1/data/ui/colors/web'], ['xmlns:win', 'http://v8.1c.ru/8.1/data/ui/colors/windows'],
  ['xmlns:xen', 'http://v8.1c.ru/8.3/xcf/enums'], ['xmlns:xpr', 'http://v8.1c.ru/8.3/xcf/predef'],
  NS.xr, NS.xs, NS.xsi, NS.ver,
];

/** EDT feature -> ChildObjects tag (inverse of CHILD_FEATURES in configuration.mjs). */
const FEATURE_TAG = {
  subsystems: 'Subsystem', styleItems: 'StyleItem', styles: 'Style', commonPictures: 'CommonPicture',
  sessionParameters: 'SessionParameter', roles: 'Role', commonTemplates: 'CommonTemplate', filterCriteria: 'FilterCriterion',
  commonModules: 'CommonModule', commonAttributes: 'CommonAttribute', exchangePlans: 'ExchangePlan', xDTOPackages: 'XDTOPackage',
  webServices: 'WebService', httpServices: 'HTTPService', wsReferences: 'WSReference', eventSubscriptions: 'EventSubscription',
  scheduledJobs: 'ScheduledJob', settingsStorages: 'SettingsStorage', functionalOptions: 'FunctionalOption',
  functionalOptionsParameters: 'FunctionalOptionsParameter', definedTypes: 'DefinedType', commonCommands: 'CommonCommand',
  commandGroups: 'CommandGroup', constants: 'Constant', commonForms: 'CommonForm', catalogs: 'Catalog', documents: 'Document',
  documentNumerators: 'DocumentNumerator', sequences: 'Sequence', documentJournals: 'DocumentJournal', enums: 'Enum',
  reports: 'Report', dataProcessors: 'DataProcessor', informationRegisters: 'InformationRegister',
  accumulationRegisters: 'AccumulationRegister', chartsOfCharacteristicTypes: 'ChartOfCharacteristicTypes',
  chartsOfAccounts: 'ChartOfAccounts', accountingRegisters: 'AccountingRegister', chartsOfCalculationTypes: 'ChartOfCalculationTypes',
  calculationRegisters: 'CalculationRegister', businessProcesses: 'BusinessProcess', tasks: 'Task', externalDataSources: 'ExternalDataSource',
  integrationServices: 'IntegrationService', bots: 'Bot',
};

/** ChildObjects kinds in the Configurator's order (dumps of конфигурация А and the synthetic pair); an unknown kind goes last. */
const CHILD_ORDER = ['Language', 'Subsystem', 'StyleItem', 'Style', 'CommonPicture', 'SessionParameter', 'Role', 'CommonTemplate',
  'FilterCriterion', 'CommonModule', 'CommonAttribute', 'ExchangePlan', 'XDTOPackage', 'WebService', 'HTTPService', 'WSReference',
  'WebSocketClient', 'EventSubscription', 'ScheduledJob', 'SettingsStorage', 'FunctionalOption', 'FunctionalOptionsParameter',
  'DefinedType', 'Bot', 'PaletteColor', 'CommonCommand', 'CommandGroup', 'Constant', 'CommonForm', 'Catalog', 'Document', 'DocumentNumerator',
  'Sequence', 'DocumentJournal', 'Enum', 'Report', 'DataProcessor', 'InformationRegister', 'AccumulationRegister',
  'ChartOfCharacteristicTypes', 'ChartOfAccounts', 'AccountingRegister', 'ChartOfCalculationTypes', 'CalculationRegister',
  'BusinessProcess', 'Task', 'ExternalDataSource', 'IntegrationService'];

/** Properties in Configurator order. Kinds: t text, b boolean (default false), l localized, c compatibility, e enum + default, r list. */
const PROPS = [
  ['Name', 't'], ['Synonym', 'l'], ['Comment', 't'], ['NamePrefix', 't'], ['ConfigurationExtensionCompatibilityMode', 'c', 'Version8_5_1'],
  ['DefaultRunMode', 'e', 'Auto'], ['UsePurposes', 'purposes'], ['ScriptVariant', 'e', 'English'], ['DefaultRoles', 'r'], ['Vendor', 't'],
  ['Version', 't'], ['UpdateCatalogAddress', 't'], ['IncludeHelpInContents', 'b'], ['UseManagedFormInOrdinaryApplication', 'b'],
  ['UseOrdinaryFormInManagedApplication', 'b'], ['AdditionalFullTextSearchDictionaries', 'r'], ['CommonSettingsStorage', 't'],
  ['ReportsUserSettingsStorage', 't'], ['ReportsVariantsStorage', 't'], ['FormDataSettingsStorage', 't'],
  ['DynamicListsUserSettingsStorage', 't'], ['URLExternalDataStorage', 't'], ['Content', 'r'], ['DefaultReportForm', 't'],
  ['DefaultReportVariantForm', 't'], ['DefaultReportSettingsForm', 't'], ['DefaultReportAppearanceTemplate', 't'],
  ['DefaultDynamicListSettingsForm', 't'], ['DefaultSearchForm', 't'], ['DefaultDataHistoryChangeHistoryForm', 't'],
  ['DefaultDataHistoryVersionDataForm', 't'], ['DefaultDataHistoryVersionDifferencesForm', 't'],
  ['DefaultCollaborationSystemUsersChoiceForm', 't'],
  // The auxiliary forms came with 8.5, after the main ones.
  ['AuxiliaryReportForm', 't', undefined, 85], ['AuxiliaryReportVariantForm', 't', undefined, 85],
  ['AuxiliaryReportSettingsForm', 't', undefined, 85], ['AuxiliaryDynamicListSettingsForm', 't', undefined, 85],
  ['AuxiliaryDataHistoryChangeHistoryForm', 't', undefined, 85], ['AuxiliaryDataHistoryVersionDataForm', 't', undefined, 85],
  ['AuxiliaryDataHistoryVersionDifferencesForm', 't', undefined, 85], ['AuxiliaryCollaborationSystemUsersChoiceForm', 't', undefined, 85],
  ['RequiredMobileApplicationPermissions', 'r'],
  ['UsedMobileApplicationFunctionalities', 'mobile'], ['StandaloneConfigurationRestrictionRoles', 'r'],
  ['MobileApplicationURLs', 'r'], ['AllowedIncomingShareRequestTypes', 'share'],
  ['MainClientApplicationWindowInterfaceVariant', 'e', 'NavigationLeft', 85], ['ClientApplicationTheme', 'e', 'Auto', 85],
  ['MainClientApplicationWindowMode', 'e', 'Normal'], ['ClientApplicationWindowsOpenVariant', 'e', 'OpenDataInTabs', 85],
  ['DefaultInterface', 't'], ['Caption', 'l', undefined, 85], ['ShortCaption', 'l', undefined, 85], ['DefaultStyle', 't'], ['DefaultLanguage', 't'],
  ['BriefInformation', 'l'], ['DetailedInformation', 'l'], ['Copyright', 'l'], ['VendorInformationAddress', 'l'],
  ['ConfigurationInformationAddress', 'l'], ['DataLockControlMode', 'e', 'Automatic'], ['ObjectAutonumerationMode', 'e', 'AutoFree'],
  ['ModalityUseMode', 'e', 'Use'], ['SynchronousPlatformExtensionAndAddInCallUseMode', 'e', 'Use'], ['InterfaceCompatibilityMode', 'e', 'Taxi'],
  ['Version85InterfaceMigrationMode', 'e', 'DontUse', 85],
  ['DatabaseTablespacesUseMode', 'e', 'DontUse'], ['CompatibilityMode', 'c'], ['DefaultConstantsForm', 't'],
];

/**
 * The root of an extension (ObjectBelonging Adopted): its own property list. Each setting taken from the base
 * (run mode, roles, language, interface) is written when the block or the project has it (extensionProps).
 */
const EXT_PROPS = [
  ['ObjectBelonging', 't'], ['Name', 't'], ['Synonym', 'l'], ['Comment', 't'], ['ConfigurationExtensionPurpose', 'e', 'Patch'],
  ['KeepMappingToExtendedConfigurationObjectsByIDs', 'b'], ['NamePrefix', 't'], ['ConfigurationExtensionCompatibilityMode', 'c', 'Version8_5_1'],
  ['DefaultRunMode', 'e', 'base'], ['UsePurposes', 'purposes'], ['ScriptVariant', 'e', 'English'], ['DefaultRoles', 'r', 'base'], ['Vendor', 't'],
  ['Version', 't'], ['Caption', 'l', 'v85'], ['ShortCaption', 'l', 'v85'], ['DefaultLanguage', 't', 'base'], ['BriefInformation', 'l'], ['DetailedInformation', 'l'], ['Copyright', 'l'],
  ['VendorInformationAddress', 'l'], ['ConfigurationInformationAddress', 'l'], ['InterfaceCompatibilityMode', 'e', 'base'],
];
const BASE_DEFAULTS = { InterfaceCompatibilityMode: 'Taxi', DefaultRunMode: 'Auto' };
/** `v85`: the 8.5 captions exist in a dump of format 2.21 only (УНФ 8.5 extension). */
function extensionProps(edt, ext, v85) {
  const has = (n) => kid(edt, lc(n)) || kid(ext, lc(n));
  // Each setting taken from the base, and the use purposes, is in the dump exactly when EDT has it (204 extension pairs
  // of the corpus: DefaultRunMode 43/43, DefaultLanguage 39/39, InterfaceCompatibilityMode 38/38, UsePurposes 205/205).
  // Empty default roles EDT does not keep: 5 of 23 dumps with DefaultRunMode and no roles in EDT have <DefaultRoles/>.
  if (has('DefaultRunMode') && !has('DefaultRoles')) warn('loss', 'cfg-ext-empty-default-roles', 'EDT keeps no empty DefaultRoles: left out, as in 18 of 23 dumps');
  // Version85InterfaceMigrationMode and the auxiliary forms are properties of 8.5, the block has them in its mode only.
  const list = EXT_PROPS.flatMap((p) => [p, ...EXT_BLOCK_PROPS.filter(([n, , after]) => after === p[0] && kid(ext, lc(n))).map(([n, k, , d]) => [n, k, d])]);
  return list.filter(([n, , d]) => (d !== 'base' || has(n)) && (d !== 'v85' || v85) && !(n === 'UsePurposes' && !has(n)))
    .map(([n, k, d]) => property(n, k, d === 'base' ? BASE_DEFAULTS[n] : d === 'v85' ? undefined : d, edt));
}
const form = (d) => ['Report', ...d, 'DynamicListSettings', 'Search', 'DataHistoryChangeHistory', 'DataHistoryVersionData', 'DataHistoryVersionDifferences', 'CollaborationSystemUsersChoice'].map((n) => `${n}Form`);
const ROOT_FORMS = [...form(['ReportVariant', 'ReportSettings']).map((n) => `Default${n}`),
  ...form(['ReportVariant', 'ReportSettings']).filter((n) => n !== 'SearchForm').map((n) => `Auxiliary${n}`)];
/**
 * Settings of the base a block names (checked) or the extension replaces (Extended): the dump has them, between the
 * properties every extension has. `[property, kind, the property it stands after, default]`, in the dump's order.
 */
const EXT_BLOCK_PROPS = [...ROOT_FORMS.map((n) => [n, 't', 'Version']), ['DefaultStyle', 't', 'ShortCaption'],
  ['ModalityUseMode', 'e', 'ConfigurationInformationAddress', 'Use'], ['SynchronousPlatformExtensionAndAddInCallUseMode', 'e', 'ConfigurationInformationAddress', 'Use'],
  ['Version85InterfaceMigrationMode', 'e', 'InterfaceCompatibilityMode', 'DontUse'], ['DatabaseTablespacesUseMode', 'e', 'InterfaceCompatibilityMode', 'DontUse'],
  ['CompatibilityMode', 'c', 'InterfaceCompatibilityMode']];
/** Parts of the root an extension states Extended, in the dump's order (modules, forms, style, interface, pictures). */
const EXT_STATES = ['ManagedApplicationModule', 'SessionModule', 'ExternalConnectionModule', 'OrdinaryApplicationModule',
  ...form(['ReportSettings', 'ReportVariant']).map((n) => `Default${n}`), ...ROOT_FORMS.filter((n) => n.startsWith('Aux')), 'DefaultStyle',
  'CommandInterface', 'HomePageWorkArea', 'MainSectionCommandInterface', 'Logo', 'Splash', 'MainSectionPicture'];
/**
 * The states of the block the extension replaces or is notified of. A command interface the block does not name has no file,
 * but the Configurator may state it Extended all the same; the extension's own compatibility mode tells best: below 8.3.27
 * the dumps mostly list both (33 of 36 in 59 extensions), from 8.3.27 they do not (19 of 23).
 * A module the extension has is Extended even where the block leaves it out (the ordinary application's module).
 */
function extensionStates(ext, mode, hasModule = () => false) {
  const listed = !/^\d+\.\d+\.\d+$/.test(mode ?? '') || compatNum(mode) < 8003027;
  if (listed && ['commandInterface', 'mainSectionCommandInterface'].some((p) => !kid(ext, p))) warn('loss', 'cfg-ext-command-interface', 'EDT keeps no state of the command interfaces: written Extended, as in most dumps of the mode');
  const unsaid = (p) => (p.endsWith('Module') ? hasModule(p) : listed && p.endsWith('CommandInterface'));
  return EXT_STATES.map((p) => [p, kid(ext, lc(p))?.text ?? (unsaid(p) ? 'Extended' : undefined)]).filter(([, s]) => s === 'Extended' || s === 'Notify')
    .map(([p, s]) => el('xr:PropertyState', [], [text('xr:Property', p), text('xr:State', s)]));
}

/** Mobile functionalities in platform order; the first one has no name in EDT. */
const MOBILE = ['Biometrics', 'Location', 'BackgroundLocation', 'BluetoothPrinters', 'WiFiPrinters', 'Contacts', 'Calendars',
  'PushNotifications', 'LocalNotifications', 'InAppPurchases', 'PersonalComputerFileExchange', 'Ads', 'NumberDialing',
  'CallProcessing', 'CallLog', 'AutoSendSMS', 'ReceiveSMS', 'SMSLog', 'Camera', 'Microphone', 'MusicLibrary',
  'PictureAndVideoLibraries', 'AudioPlaybackAndVibration', 'BackgroundAudioPlaybackAndVibration', 'InstallPackages', 'OSBackup',
  'ApplicationUsageStatistics', 'BarcodeScanning', 'BackgroundAudioRecording', 'AllFilesAccess', 'Videoconferences', 'NFC',
  'DocumentScanning', 'SpeechToText', 'Geofences', 'IncomingShareRequests', 'AllIncomingShareRequestsTypesProcessing', 'TextToSpeech'];
const USE_PURPOSE = { PersonalComputer: 'PlatformApplication', MobileDevice: 'MobilePlatformApplication' };

const localized = (name, edts) => el(name, [], edts.map((i) => el('v8:item', [], [
  text('v8:lang', kid(i, 'key')?.text ?? ''), text('v8:content', kid(i, 'value')?.text ?? '')])));
const compat = (v) => (/^\d+(\.\d+)*$/.test(v) ? `Version${v.replace(/\./g, '_')}` : v);

function property(name, kind, def, edt) {
  const es = kids(edt, lc(name));
  const e0 = es[0];
  switch (kind) {
    case 'l': return localized(name, es);
    case 'purposes': return el(name, [], es.map((e) => el('v8:Value', [['xsi:type', 'app:ApplicationUsePurpose']], [], USE_PURPOSE[e.text] || e.text)));
    case 'r': return el(name, [], es.map((e) => el('xr:Item', [['xsi:type', 'xr:MDObjectRef']], [], e.text)));
    case 'mobile': {
      const list = e0 ? kids(e0) : [];
      const on = new Set(list.filter((e) => e.local === 'functionality' && kid(e, 'use')?.text === 'true').map((e) => kid(e, 'functionality')?.text ?? 'Biometrics'));
      const msgs = list.filter((e) => e.local === 'permissionMessage').map((m) => el('app:permissionMessage', [], [
        text('app:permission', kid(m, 'permission')?.text ?? 'Biometrics'), localized('app:description', kids(m, 'description'))]));
      return el(name, [], [...MOBILE.map((n) => el('app:functionality', [], [text('app:functionality', n), text('app:use', on.has(n) ? 'true' : 'false')])), ...msgs]);
    }
    case 'share': {
      return el(name, [], es.map((e) => el('v8:Value', [['xsi:type', 'app:AllowedIncomingShareRequestType']], [
        text('app:mime', kid(e, 'mime')?.text ?? ''), text('app:uti', kid(e, 'uti')?.text ?? ''), text('app:ext', kid(e, 'ext')?.text ?? ''),
        el('app:processingVariant', [['xsi:type', 'xs:decimal']], [], shareVariant(kid(e, 'processingVariant')?.text)),
        text('app:isCustom', kid(e, 'isCustom')?.text ?? 'false'),
      ])));
    }
    case 'b': return text(name, e0 ? e0.text : 'false');
    case 'e': return text(name, e0 ? e0.text : def);
    case 'c': return text(name, e0 ? compat(e0.text) : def ?? '');
    default: return text(name, e0 ? e0.text : '');
  }
}

/** An extension's borrowed language: an empty InternalInfo, a synonym only where it is the extension's (Extended). */
function languageXml(l, rootNs = MD_NS) {
  if (kid(l, 'objectBelonging')?.text === 'Adopted') {
    return serializeCfg(el('MetaDataObject', rootNs, [el('Language', [['uuid', attrOf(l, 'uuid')]], [el('InternalInfo'), el('Properties', [], [
      text('ObjectBelonging', 'Adopted'), text('Name', kid(l, 'name')?.text ?? ''),
      // an extension of another configuration: the block marks the synonym Extended, the dump has it (1 of 1).
      ...(kid(kid(l, 'extension') || { children: [] }, 'synonym')?.text === 'Extended' ? [localized('Synonym', kids(l, 'synonym'))] : []),
      text('Comment', kid(l, 'comment')?.text ?? ''),
      ...(attrOf(l, 'extendedConfigurationObject') ? [text('ExtendedConfigurationObject', attrOf(l, 'extendedConfigurationObject'))] : []),
      // In the dump exactly when EDT has it (200 of 200 extension pairs; 3 dumps have none).
      ...(kid(l, 'languageCode') ? [text('LanguageCode', kid(l, 'languageCode').text ?? '')] : []),
    ])])]));
  }
  const props = [
    text('Name', kid(l, 'name')?.text ?? ''), localized('Synonym', kids(l, 'synonym')),
    text('Comment', kid(l, 'comment')?.text ?? ''), text('LanguageCode', kid(l, 'languageCode')?.text ?? ''),
  ];
  return serializeCfg(el('MetaDataObject', rootNs, [el('Language', [['uuid', attrOf(l, 'uuid')]], [el('Properties', [], props)])]));
}

/** The picture file name follows the project file (8.5 keeps a picture set as Picture.zip). */
const extPicture = (file = 'Picture.png') => serializeCfg(el('ExtPicture', [NS.ext, NS.xr, NS.xs, NS.xsi, NS.ver], [
  el('Picture', [], [text('xr:Abs', file), text('xr:LoadTransparent', 'false')])]));

function configuration({ src, rel = 'Configuration/Configuration.mdo' }) {
  const edt = read(src, rel);
  const files = [];
  const info = kids(edt, 'containedObjects').map((c) => el('xr:ContainedObject', [], [
    text('xr:ClassId', attrOf(c, 'classId')), text('xr:ObjectId', attrOf(c, 'objectId'))]));
  const nodes = [];
  const ext = kid(edt, 'objectBelonging')?.text === 'Adopted' ? kid(edt, 'extension') : null;
  const hasModule = (m) => fs.existsSync(path.join(src, path.dirname(rel), `${m}.bsl`));
  if (ext) info.push(...extensionStates(ext, kid(edt, 'configurationExtensionCompatibilityMode')?.text, hasModule));
  if (info.length) nodes.push(el('InternalInfo', [], info));
  // The format of the project's platform (modes.mjs formatOfProject): the forward converter takes EDT's defaults by it.
  const modeText = kid(edt, 'compatibilityMode')?.text ?? '';
  const modeNumber = /^\d+\.\d+\.\d+$/.test(modeText) ? compatNum(modeText) : 8003027;
  const format = formatOfProject(src, modeNumber);
  // Properties of 8.5 exist only in a dump in the format of 8.5 (УТ 11.6: compatibility 8.3.27 in format 2.21).
  const v85 = isFormat85(format);
  nodes.push(el('Properties', [], ext ? extensionProps(edt, ext, v85)
    : PROPS.filter(([, , , m]) => !m || v85).map(([n, k, d]) => property(n, k, d, edt))));

  const child = [];
  for (const l of kids(edt, 'languages')) {
    const name = kid(l, 'name').text;
    child.push(el('Language', [], [], name));
    files.push({ path: `Languages/${name}.xml`, data: languageXml(l, MD_NS.map((a) => (a === NS.ver ? ['version', format] : a))) });
  }
  const known = new Set([...PROPS, ...EXT_PROPS, ...EXT_BLOCK_PROPS].map(([n]) => lc(n)).concat('extension'));
  for (const c of kids(edt)) {
    const f = c.local;
    if (known.has(f) || ['languages', 'containedObjects', 'mainSectionPicture', 'splash', 'logo', 'help'].includes(f)) continue;
    const tag = FEATURE_TAG[f] || f.charAt(0).toUpperCase() + f.slice(1).replace(/s$/, '');
    child.push(el(tag, [], [], c.text.slice(c.text.indexOf('.') + 1)));
  }
  // The Configurator lists objects by kind in its own order; EDT appends newer kinds (bots, webSocketClients) at the end.
  const rank = (t) => { const i = CHILD_ORDER.indexOf(t); return i < 0 ? CHILD_ORDER.length : i; };
  child.sort((a, b) => rank(a.name) - rank(b.name));
  nodes.push(child.length ? el('ChildObjects', [], child) : el('ChildObjects'));
  const rootNs = MD_NS.map((a) => (a === NS.ver ? ['version', format] : a));
  files.unshift({ path: 'Configuration.xml', data: serializeCfg(el('MetaDataObject', rootNs, [el('Configuration', [['uuid', attrOf(edt, 'uuid')]], nodes)])) });
  // The picture keeps its file type: Splash.jpg -> Picture.jpg (png when the file is absent).
  const picFile = (n) => { const d = path.join(src, 'Configuration'); const f = fs.existsSync(d) && fs.readdirSync(d).find((x) => x.startsWith(`${n}.`)); return `Picture.${f ? f.slice(n.length + 1) : 'png'}`; };
  if (kid(edt, 'mainSectionPicture')) files.push({ path: 'Ext/MainSectionPicture.xml', data: extPicture(picFile('MainSectionPicture')) });
  if (kid(edt, 'logo')) files.push({ path: 'Ext/Logo.xml', data: extPicture(picFile('Logo')) });
  if (kid(edt, 'splash')) files.push({ path: 'Ext/Splash.xml', data: extPicture(picFile('Splash')) });
  const help = kid(edt, 'help');
  if (help) {
    files.push({ path: 'Ext/Help.xml', data: serializeCfg(el('Help', [NS.ext, NS.xs, NS.xsi, NS.ver], kids(help, 'pages').map((p) => text('Page', kid(p, 'lang')?.text ?? '')))) });
  }
  return files;
}

const PANEL_UUID = {
  SectionPanel: 'b553047f-c9aa-4157-978d-448ecad24248', FavoritePanel: '13322b22-3960-4d68-93a6-fe2dd7f28ca3',
  HistoryPanel: 'c933ac92-92cd-459d-81cc-e0c8a83ced99', OpenedPanel: 'cbab57f2-a0f3-4f0a-89ea-4cb19570ab75',
  FunctionsPanel: 'b2735bd3-d822-4430-ba59-c9e869693b24', ToolsPanel: '8e10648b-f52d-4ec2-b4dd-87de33778d95',
};

function cai({ src, rel = 'Configuration/ClientApplicationInterface.cai' }) {
  const edt = read(src, rel);
  const uuidOf = (n) => PANEL_UUID[n] || (() => { throw new Error(`unknown interface panel ${n}`); })();
  const nodes = [];
  for (const side of ['top', 'left', 'right', 'bottom']) {
    const groups = kids(edt, side).map((g) => (attrOf(g, 'type') === 'cai:CaiPanel'
      ? el('panel', [['id', attrOf(g, 'id')]], [text('uuid', uuidOf(attrOf(g, 'name')))])
      : el('group', [['id', attrOf(g, 'id')]], kids(g, 'panels').map((p) =>
        el('group', [], [el('panel', [['id', attrOf(p, 'id')]], [text('uuid', uuidOf(attrOf(p, 'name')))])])))));
    if (groups.length) nodes.push(el(side, [], groups));
  }
  // Only the panels the configuration knows are defined. ToolsPanel has a definition in most dumps (10 of 14 in the
  // corpus) and none in the rest, with the same EDT source: written, as EDT's own export does; the keep comment restores
  // the rest.
  const known = new Set();
  const walk = (x) => { const n = attrOf(x, 'name'); if (n) known.add(n); kids(x).forEach(walk); };
  walk(edt);
  // A display type other than the section panel's own (pictures and text) goes back as the definition's spr.
  const shown = new Map();
  const look = (x) => { const n = attrOf(x, 'name'); const d = attrOf(x, 'displayType'); if (n && d) shown.set(n, d); kids(x).forEach(look); };
  look(edt);
  const spr = (n) => { const d = shown.get(n); return d && !(n === 'SectionPanel' && d === 'PictureAndText') ? [text('spr', d)] : []; };
  for (const n of Object.keys(PANEL_UUID)) if (known.has(n)) nodes.push(el('panelDef', [['id', PANEL_UUID[n]]], spr(n)));
  const root = el('ClientApplicationInterface', [['xmlns', 'http://v8.1c.ru/8.2/managed-application/core'], NS.xs, NS.xsi, ['xsi:type', 'InterfaceLayouter']], nodes);
  return [{ path: 'Ext/ClientApplicationInterface.xml', data: serializeCfg(root) }];
}

function hpwa({ src, rel = 'Configuration/HomePageWorkArea.hpwa' }) {
  const edt = read(src, rel);
  const nodes = [];
  const t = kid(edt, 'workingAreaTemplate')?.text ?? 'OneColumn';
  nodes.push(text('WorkingAreaTemplate', t));
  const names = t === 'OneColumn' ? ['Column'] : ['LeftColumn', 'RightColumn'];
  kids(edt, 'columns').forEach((col, i) => {
    const items = kids(col, 'items').map((it) => {
      const v = kid(it, 'visibility');
      const vis = [text('xr:Common', kid(v, 'common')?.text === 'true' ? 'true' : 'false')];
      for (const f of kids(v, 'for')) vis.push(el('xr:Value', [['name', kid(f, 'role')?.text ?? '']], [], kid(f, 'value')?.text === 'true' ? 'true' : 'false'));
      const h = kid(it, 'height')?.text;
      return el('Item', [], [text('Form', kid(it, 'form')?.text ?? ''), ...(h ? [text('Height', h)] : []), el('Visibility', [], vis)]);
    });
    nodes.push(items.length ? el(names[i], [], items) : el(names[i]));
  });
  return [{ path: 'Ext/HomePageWorkArea.xml', data: serializeCfg(el('HomePageWorkArea', [NS.ext, NS.xr, NS.xs, NS.xsi, NS.ver], nodes)) }];
}

function scc({ src, rel = 'Configuration/MobileApplicationContent.scc' }) {
  const edt = read(src, rel);
  const nodes = [];
  for (const c of kids(edt)) {
    const m = attrOf(c, 'metadata');
    if (c.local === 'usedItem' || c.local === 'unusedItem') {
      nodes.push(el(c.local === 'usedItem' ? 'UsedItem' : 'UnusedItem', [], [text('Metadata', m)]));
    } else if (c.local === 'priorityItem') {
      nodes.push(el('PriorityItem', [], [text('Metadata', m), text('Priority', attrOf(c, 'priority'))]));
    } else if (c.local === 'dataExchangeSettings') {
      const a = (n) => attrOf(c, n);
      nodes.push(el('DataExchangeSettings', [], [
        ...(a('exchangePlan') ? [text('ExchangePlanUUID', a('exchangePlan'))] : []),
        text('ExchangeOnChangeData', a('exchangeOnChangeData')), text('ExchangePeriod', a('exchangePeriod')),
        text('TransactionCount', a('transactionCount')), text('InactiveNodesCleanupTimeout', a('inactiveNodesCleanupTimeout') ?? '0'),
      ]));
    }
  }
  const root = el('StandaloneContent', [NS.ext, NS.xs, NS.xsi, NS.ver], nodes);
  return [{ path: 'Ext/StandaloneConfigurationContent.bin', data: serializeCfg(root) }];
}

/** Update rules block: EDT keeps only the resulting rules, so the most common block of the dumps is written. */
const RULES = '1,0,0,0,1,0,1,0,1,1,1,1';
const USER_MODE = { '': 0, ChangesAllowed: 1, Cancelled: 2 };
const userMode = (m = '') => { if (!(m in USER_MODE)) throw new Error(`unknown support mode ${m}`); return String(USER_MODE[m]); };
const PARENT_MODE = { '': 0, ProtectMode: 2 };
const parentMode = (m = '') => { if (!(m in PARENT_MODE)) throw new Error(`unknown parent support mode ${m}`); return String(PARENT_MODE[m]); };
const quote = (s) => `"${s.replace(/"/g, '""')}"`;

function parentConfigurations({ src, rel = 'Configuration/Configuration.distr' }) {
  const edt = read(src, rel);
  const info = kid(edt, 'parentConfigurationInfos');
  const items = kids(info, 'items');
  // Items go out in EDT order: the forward sorts them by hash bucket, ties by position, which keeps this order.
  const out = ['6', attrOf(edt, 'fileState') === 'Distributive' ? '1' : '0', '1', attrOf(info, 'id'), attrOf(info, 'storeMode') === 'Self' ? '1' : '0', attrOf(info, 'configVersion'), quote(attrOf(info, 'configRelease')),
    quote(attrOf(info, 'providerName')), quote(attrOf(info, 'configName')), String(items.length)];
  for (const i of items) out.push(userMode(attrOf(i, 'userMode') ?? ''), parentMode(attrOf(i, 'parentMode') ?? ''), attrOf(i, 'userId'), attrOf(i, 'parentId'));
  const keys = kids(edt, 'distributives').map((d) => attrOf(d, 'key'));
  out.push('0', '0', String(keys.length), ...keys.flatMap((k) => [k, '0']), RULES);
  return [{ path: 'Ext/ParentConfigurations.bin', data: Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(`{${out.join(',')}}`, 'utf8')]) }];
}

/**
 * Projects of older EDT versions keep the vendor list as the dump has it: the file goes back byte for byte. Next to a
 * Configuration.distr it is a leftover: that one is the format EDT works with, so the list is made of it.
 */
function parentConfigurationsBin({ src, rel = 'Configuration/ParentConfigurations.bin' }) {
  if (fs.existsSync(path.join(src, 'Configuration', 'Configuration.distr'))) {
    warn('guess', 'parent-configurations-both', 'the project has Configuration.distr too: the vendor list is written from it');
    return [];
  }
  return [{ path: 'Ext/ParentConfigurations.bin', data: fs.readFileSync(path.join(src, ...rel.split('/'))) }];
}

export const configReverse = { configuration, cai, hpwa, scc, 'parent-configurations': parentConfigurations, 'parent-configurations-bin': parentConfigurationsBin };
