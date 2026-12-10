import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function readOptionalString(cfg, key) {
  const val = cfg[key];
  if (val === undefined || val === null) return '';
  if (typeof val !== 'string') {
    throw new Error(`${key} must be a string in settings_v8conv.json`);
  }
  return val.trim();
}

function resolveOptionalDir(baseDir, rawPath) {
  if (!rawPath) return '';
  return path.resolve(baseDir, rawPath);
}

function toRelOrDot(baseDir, targetDir) {
  if (!baseDir || !targetDir) return '';
  const rel = path.relative(baseDir, targetDir).replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  return rel === '' ? '.' : rel;
}

export function loadSettings(configPath) {
  if (!fs.existsSync(configPath)) {
    throw new Error(
      `Settings file not found: ${configPath}\n`
      + 'Copy settings_v8conv_example.json to settings_v8conv.json and fill in your paths.'
    );
  }

  let cfg;
  try {
    const rawText = fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, '');
    cfg = JSON.parse(rawText);
  } catch (err) {
    throw new Error(`Invalid JSON in ${configPath}: ${err.message}`);
  }

  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) {
    throw new Error(`Root value of ${configPath} must be a JSON object`);
  }

  const xmlRepo = readOptionalString(cfg, 'XML_PATCH_REPO');
  const edtRepo = readOptionalString(cfg, 'EDT_MIRROR_PATCH_REPO');
  if (!xmlRepo) throw new Error('XML_PATCH_REPO is required in settings_v8conv.json');
  if (!edtRepo) throw new Error('EDT_MIRROR_PATCH_REPO is required in settings_v8conv.json');

  const xmlRepoAbs = path.resolve(xmlRepo);
  const edtRepoAbs = path.resolve(edtRepo);

  const cfXml = resolveOptionalDir(xmlRepoAbs, readOptionalString(cfg, 'CF_PATCH_XML'));
  const cfeXml = resolveOptionalDir(xmlRepoAbs, readOptionalString(cfg, 'CFE_PATCH_XML'));
  const cfEdt = resolveOptionalDir(edtRepoAbs, readOptionalString(cfg, 'CF_EDT_MIRROR_PATCH_XML'));
  const cfeEdt = resolveOptionalDir(edtRepoAbs, readOptionalString(cfg, 'CFE_EDT_MIRROR_PATCH_XML'));

  const tempRaw = readOptionalString(cfg, 'TEMP_PATCH_V8CONV');
  const tempBase = tempRaw ? path.resolve(tempRaw) : (process.env.TEMP || process.env.TMP || os.tmpdir());
  const baseProjectNameEdt = readOptionalString(cfg, 'BASE_PROJECT_NAME_EDT');

  let smartEol = true;
  if (cfg.SMART_EOL_NORMALIZATION !== undefined && cfg.SMART_EOL_NORMALIZATION !== null) {
    if (typeof cfg.SMART_EOL_NORMALIZATION !== 'boolean') {
      throw new Error('SMART_EOL_NORMALIZATION must be a boolean (true or false) in settings_v8conv.json');
    }
    smartEol = cfg.SMART_EOL_NORMALIZATION;
  }

  return {
    XML_REPO: xmlRepoAbs,
    EDT_REPO: edtRepoAbs,
    CF_XML: cfXml,
    CFE_XML: cfeXml,
    CF_EDT: cfEdt,
    CFE_EDT: cfeEdt,
    CF_XML_REL: toRelOrDot(xmlRepoAbs, cfXml),
    CFE_XML_REL: toRelOrDot(xmlRepoAbs, cfeXml),
    CF_EDT_REL: toRelOrDot(edtRepoAbs, cfEdt),
    CFE_EDT_REL: toRelOrDot(edtRepoAbs, cfeEdt),
    TEMP_BASE: tempBase,
    BASE_PROJECT_NAME_EDT: baseProjectNameEdt,
    SMART_EOL_NORMALIZATION: smartEol,
  };
}

const isMain = process.argv[1]
  && path.resolve(process.argv[1]).toLowerCase() === path.resolve(fileURLToPath(import.meta.url)).toLowerCase();

if (isMain) {
  const cfgPath = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), 'settings_v8conv.json');
  try {
    const s = loadSettings(cfgPath);
    for (const [k, v] of Object.entries(s)) {
      console.log(`${k}=${v}`);
    }
  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  }
}
