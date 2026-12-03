// Registry of format converters. A converter takes { root, rel, parts } and
// returns the bytes of the counterpart file. Missing entries are reported as
// pending by the drivers, so coverage grows one format at a time.
import { xmlToMdo } from './mdo.mjs';
import { rightsToEdt, rightsToXml } from './rights.mjs';
import { scheduleToEdt } from './schedule.mjs';
import { cmiToEdt } from './cmi.mjs';
import { formToEdt } from './form.mjs';
import { configurationToEdt, standaloneContentToEdt, hpwaToEdt, caiToEdt, parentConfigurationsToEdt } from './configuration.mjs';
import { templateHtmldoc, templateScheme, templateAddin, templateGeos, flowchart } from './template-misc.mjs';
import { style } from './style.mjs';
import { aindex } from './aindex.mjs';
import { oform } from './oform.mjs';
import { readFile, toEdtText, stripBom, configuratorEol } from './io.mjs';
import { warn } from './warn.mjs';

const text = ({ root, rel }) => toEdtText(readFile(root, rel));
// A template whose line ends are not the Configurator's rule (a CRLF typed inside a text): EDT keeps CRLF
// everywhere, so the way back writes them by the rule.
const template = (a) => {
  const raw = readFile(a.root, a.rel);
  const t = stripBom(raw).toString('utf8');
  if (configuratorEol(t.replace(/\r\n/g, '\n')) !== t) warn('loss', 'template-line-ends', 'EDT keeps every line end as CRLF: line ends inside texts come back by the Configurator rule');
  // toEdtText(raw) from the text already decoded.
  return Buffer.from(t.replace(/\r*\n/g, '\r\n'), 'utf8');
};
// The configuration root has rules of its own; every other descriptor goes the generic way.
const object = (a) => (a.rel === 'Configuration.xml' ? configurationToEdt(a) : xmlToMdo(a));

export const converters = {
  xml2edt: {
    object, rights: rightsToEdt, schedule: scheduleToEdt, cmi: cmiToEdt, text, form: formToEdt,
    // A spreadsheet template is the Configurator XML itself, without BOM and with CRLF.
    'template-mxlx': template,
    // The 8.3.27 "any infobase reference" is AnyRef in EDT.
    'template-dcs': (a) => {
      const t = template(a).toString('utf8');
      if (t.includes(':AnyIBRef<')) warn('loss', 'dcs-any-ib-ref', 'EDT keeps AnyIBRef as AnyRef: it comes back as AnyRef');
      return Buffer.from(t.replace(/:AnyIBRef</g, ':AnyRef<'), 'utf8');
    },
    'template-htmldoc': templateHtmldoc, 'template-scheme': templateScheme, 'template-addin': templateAddin, 'template-geos': templateGeos,
    flowchart, style, aindex, 'ordinary-form': oform,
    cai: caiToEdt, hpwa: hpwaToEdt, scc: standaloneContentToEdt, 'parent-configurations': parentConfigurationsToEdt,
  },
  edt2xml: { rights: rightsToXml },
};
