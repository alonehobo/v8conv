// Path correspondence between a Configurator XML dump and an EDT project (src/).
//
// Each file of one side is classified as:
//   text    — same content, only BOM / line ends differ;
//   binary  — same bytes;
//   convert — its own counterpart file in another format (Form.xml -> Form.form);
//   merge   — folded into the owner's .mdo (Help.xml, Picture.xml, Templates/T.xml …);
//   object  — the object's descriptor (X.xml <-> X/X.mdo);
//   skip    — no counterpart (ConfigDumpInfo.xml).

export const TEMPLATE_EXT = {
  SpreadsheetDocument: 'mxlx',
  DataCompositionSchema: 'dcs',
  DataCompositionAppearanceTemplate: 'dcsat',
  TextDocument: 'txt',
  BinaryData: 'bin',
  AddIn: 'addin',
  HTMLDocument: 'htmldoc',
  GraphicalSchema: 'scheme',
  ActiveDocument: 'bin',
  GeographicalSchema: 'geos',
};
/** Template types whose content is the single Template.<ext> file. */
const SINGLE_FILE_TEMPLATES = new Set(['SpreadsheetDocument', 'DataCompositionSchema', 'DataCompositionAppearanceTemplate', 'TextDocument', 'BinaryData']);

const MODULE = /^(?:Object|Manager|RecordSet|ValueManager|Command|)Module\.bsl$/;
const CONFIG_MODULE = /^(?:ManagedApplication|OrdinaryApplication|Session|ExternalConnection)Module\.bsl$/;

/** Splits an XML-dump path into the owner chain and the remainder.
 * `Catalogs/A/Forms/F/Ext/Form.xml` -> owner `Catalogs/A/Forms/F`, rest `Ext/Form.xml`. */
function splitExt(rel) {
  const i = rel.indexOf('/Ext/');
  return i < 0 ? null : { owner: rel.slice(0, i), rest: rel.slice(i + 5) };
}

/**
 * XML dump path -> plan entry.
 * @param {string} rel path relative to the dump root
 * @param {(templateXmlRel: string) => string|undefined} templateType reads TemplateType of a template descriptor
 */
export function planFromXml(rel, templateType) {
  if (rel === 'ConfigDumpInfo.xml' || !rel.includes('/') && !rel.endsWith('.xml')) return { kind: 'skip' };
  if (rel === 'Configuration.xml') return { kind: 'object', target: 'Configuration/Configuration.mdo' };
  // Classes EDT does not model go to <project>/unknown as they are (project-files.mjs unknownFiles).
  if (/^Interfaces\//.test(rel)) return { kind: 'skip' };
  if (rel.startsWith('Ext/')) return planConfigurationExt(rel.slice(4));
  // Languages live inside Configuration.mdo.
  if (/^Languages\/[^/]+\.xml$/.test(rel)) return { kind: 'skip' };

  const parts = rel.split('/');
  // Descriptor of a top-level object or of a nested subsystem: K/N.xml, K/N/Subsystems/S.xml
  if (rel.endsWith('.xml') && !rel.includes('/Ext/')) {
    const name = parts[parts.length - 1].slice(0, -4);
    const parent = parts[parts.length - 2];
    if (parent === 'Forms' || parent === 'Templates' || parent === 'Commands' || parent === 'Recalculations') {
      return { kind: 'merge', owner: ownerMdo(parts.slice(0, -2)) };
    }
    return { kind: 'object', target: [...parts.slice(0, -1), name, `${name}.mdo`].join('/') };
  }

  const ext = splitExt(rel);
  if (!ext) return { kind: 'unknown' };
  const { owner, rest } = ext;
  const ownerParts = owner.split('/');
  const objectRoot = objectOf(ownerParts);

  if (MODULE.test(rest)) return { kind: 'text', target: `${owner}/${rest}` };
  // A module stored without source (encrypted) keeps its bytes under the .bsl name.
  if (/^(?:Object|Manager|RecordSet|ValueManager|Command|)Module\.bin$/.test(rest)) return { kind: 'binary', target: `${owner}/${rest.slice(0, -4)}.bsl` };
  if (rest === 'Package.bin') return { kind: 'text', target: `${owner}/Package.xdto` };
  if (rest === 'WSDefinition.xml') return { kind: 'text', target: `${owner}/WsDefinitions.wsdl` };
  if (/^[^/]+\.xsd$/.test(rest)) return { kind: 'text', target: `${owner}/${rest}` };
  if (rest === 'Style.xml') return { kind: 'convert', target: `${owner}/Style.style`, converter: 'style' };
  if (rest === 'AdditionalIndexes.xml') return { kind: 'convert', target: `${owner}/AdditionalIndexes.aindex`, converter: 'aindex' };
  if (rest === 'Form/Module.bsl') return { kind: 'text', target: `${owner}/Module.bsl` };
  if (rest.startsWith('Form/Items/')) return { kind: 'binary', target: `${owner}/${rest.slice(5)}` };
  if (rest === 'Form.xml') return { kind: 'convert', target: `${owner}/Form.form`, converter: 'form' };
  if (rest === 'Form.bin') return { kind: 'convert', target: `${owner}/Form.oform`, converter: 'ordinary-form' };
  if (rest === 'Help.xml' || rest === 'Picture.xml' || rest === 'Predefined.xml' || rest === 'Content.xml' || rest === 'Aggregates.xml') {
    return { kind: 'merge', owner: ownerMdo(objectRoot) };
  }
  if (/^Help\/[^/]+\.html$/.test(rest)) return { kind: 'text', target: `${owner}/${rest}` };
  if (rest.startsWith('Help/')) return { kind: 'binary', target: `${owner}/${rest}` };
  // The picture itself only: a folder beside it (Picture.zip.members, unpacked by another tool) is not
  // part of the dump, EDT does not import it (UNF85).
  if (/^Picture\/[^/]+$/.test(rest)) return { kind: 'binary', target: `${owner}/${rest.slice(8)}` };
  if (rest === 'Rights.xml') return { kind: 'convert', target: `${owner}/Rights.rights`, converter: 'rights' };
  if (rest === 'CommandInterface.xml') return { kind: 'convert', target: `${owner}/CommandInterface.cmi`, converter: 'cmi' };
  if (rest === 'Schedule.xml') return { kind: 'convert', target: `${owner}/Schedule.schedule`, converter: 'schedule' };
  if (rest === 'Flowchart.xml') return { kind: 'convert', target: `${owner}/Flowchart.scheme`, converter: 'flowchart' };
  if (/^Template\.(xml|txt|bin)$/.test(rest)) {
    const type = templateType(`${owner}.xml`) || 'SpreadsheetDocument';
    const edtExt = TEMPLATE_EXT[type] || 'bin';
    const target = `${owner}/Template.${edtExt}`;
    if (rest === 'Template.txt') return { kind: 'text', target };
    if (rest === 'Template.bin') return { kind: 'binary', target };
    if (edtExt === 'dcs') return { kind: 'convert', target, converter: 'template-dcs' };
    if (edtExt === 'dcsat') return { kind: 'text', target };
    return { kind: 'convert', target, converter: `template-${edtExt}` };
  }
  if (/^Template\/[^/]+\.html$/.test(rest)) return { kind: 'text', target: `${owner}/${rest.slice(9)}` };
  // A template stored in one file has no folder beside it: such a folder is foreign (УТ 11.6: value.png
  // beside a composition schema), EDT does not import it.
  if (rest.startsWith('Template/') && !SINGLE_FILE_TEMPLATES.has(templateType(`${owner}.xml`) || 'SpreadsheetDocument')) {
    return { kind: 'binary', target: `${owner}/${rest.slice(9)}` };
  }
  return { kind: 'unknown' };
}

function planConfigurationExt(rest) {
  // The configuration help pages: Ext/Help/ru.html -> Configuration/Help/ru.html.
  if (/^Help\/[^/]+\.html$/.test(rest)) return { kind: 'text', target: `Configuration/${rest}` };
  if (rest.startsWith('Help/')) return { kind: 'binary', target: `Configuration/${rest}` };
  if (CONFIG_MODULE.test(rest)) return { kind: 'text', target: `Configuration/${rest}` };
  const binary = {
    'MobileClientSignature.bin': 'Configuration/MobileClientSign.bin',
  };
  if (binary[rest]) return { kind: 'binary', target: binary[rest] };
  // Configuration pictures keep the file type they were loaded from (png, zip, svg, jpg ...).
  const pic = /^(MainSectionPicture|Splash|Logo)\/Picture\.(\w+)$/.exec(rest);
  if (pic) return { kind: 'binary', target: `Configuration/${pic[1]}.${pic[2]}` };
  const convert = {
    'CommandInterface.xml': ['Configuration/CommandInterface.cmi', 'cmi'],
    'MainSectionCommandInterface.xml': ['Configuration/MainSectionCommandInterface.cmi', 'cmi'],
    'ClientApplicationInterface.xml': ['Configuration/ClientApplicationInterface.cai', 'cai'],
    'HomePageWorkArea.xml': ['Configuration/HomePageWorkArea.hpwa', 'hpwa'],
    'ParentConfigurations.bin': ['Configuration/Configuration.distr', 'parent-configurations'],
    'StandaloneConfigurationContent.bin': ['Configuration/MobileApplicationContent.scc', 'scc'],
  };
  if (convert[rest]) return { kind: 'convert', target: convert[rest][0], converter: convert[rest][1] };
  if (/^ParentConfigurations\/[^/]+\.cf$/.test(rest)) return { kind: 'binary', target: `Configuration/${rest}` };
  return { kind: 'merge', owner: 'Configuration/Configuration.mdo' };
}

// External data processors and reports. Their dump has no Configuration.xml: the descriptor <Name>.xml lies at
// the root, its parts in <Name>/. EDT keeps them in an external-objects project as src/ExternalDataProcessors/<Name>/
// or src/ExternalReports/<Name>/ (one project may hold several). The plan sees a dump path under that folder
// (externalRel), so the rules of top-level objects apply unchanged; produced dump paths drop it again (dumpRel).
export const EXTERNAL_FOLDERS = { ExternalDataProcessor: 'ExternalDataProcessors', ExternalReport: 'ExternalReports' };
const EXTERNAL_PREFIX = /^External(?:DataProcessors|Reports)\//;

/**
 * External objects of a dump: name -> EDT folder, read from the root element of each root descriptor.
 * Empty for a configuration or an extension (Configuration.xml at the root).
 * @param {(rel: string) => string} head the first bytes of a dump file as text
 */
export function externalObjects(files, head) {
  const out = new Map();
  if (files.includes('Configuration.xml')) return out;
  for (const rel of files) {
    if (rel.includes('/') || !rel.endsWith('.xml') || rel === 'ConfigDumpInfo.xml') continue;
    const m = /<MetaDataObject\b[^>]*>\s*<(\w+)/.exec(head(rel));
    if (m && EXTERNAL_FOLDERS[m[1]]) out.set(rel.slice(0, -4), EXTERNAL_FOLDERS[m[1]]);
  }
  return out;
}

/** Dump path -> the path the plan sees: an external object's file under its EDT folder. */
export function externalRel(rel, ext) {
  if (!ext.size) return rel;
  const i = rel.indexOf('/');
  const folder = ext.get(i < 0 ? rel.replace(/\.xml$/, '') : rel.slice(0, i));
  return folder ? `${folder}/${rel}` : rel;
}

/** The other way: an EDT folder of external objects is not part of the dump path. */
export const dumpRel = (rel) => rel.replace(EXTERNAL_PREFIX, '');

/** EDT path of an external object's descriptor (ExternalReports/R/R.mdo). */
export const isExternalMdo = (rel) => /^External(?:DataProcessors|Reports)\/([^/]+)\/\1\.mdo$/.test(rel);

/** Owner chain -> the chain of the top-level (or subsystem) object it belongs to. */
function objectOf(parts) {
  // Forms/F, Templates/T, Commands/C under an object belong to that object.
  const i = parts.findIndex((p, k) => k > 0 && (p === 'Forms' || p === 'Templates' || p === 'Commands' || p === 'Recalculations'));
  return i < 0 ? parts : parts.slice(0, i);
}

function ownerMdo(parts) {
  const name = parts[parts.length - 1];
  return `${parts.join('/')}/${name}.mdo`;
}
