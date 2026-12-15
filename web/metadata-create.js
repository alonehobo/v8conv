/* New objects of a configuration export (BSLEdit): the descriptor of a new
 * object of any kind the Designer adds to the tree, its empty modules and its
 * entry in Configuration.xml — as a plan of files the host writes.
 *
 * Port of meta-compile and subsystem-compile from cc-1c-skills
 * (github.com/Nikolay-Shirokov/cc-1c-skills), MIT License, © Nick Shirokov:
 * the descriptor of an object without attributes is what meta-compile writes
 * for a definition with only the type and the name (default properties,
 * standard attributes where the platform always writes them, InternalInfo with
 * fresh generated type ids, empty ChildObjects), in the format version of the
 * export (2.18 and 2.21 branches kept). Pure functions over texts: no DOM,
 * no I/O. */
(function (root) {
'use strict';

function C() { return root.MetadataEditCore || {}; }

// ------------------------------------------------------------------ kinds

/* Kinds in the order of the Configuration's ChildObjects (meta-compile
 * CHILD_OBJECT_TYPES), with the folder of the export and the Designer's name. */
var CHILD_OBJECT_TYPES = [
    'Language', 'Subsystem', 'StyleItem', 'Style',
    'CommonPicture', 'SessionParameter', 'Role', 'CommonTemplate',
    'FilterCriterion', 'CommonModule', 'CommonAttribute', 'ExchangePlan',
    'XDTOPackage', 'WebService', 'HTTPService', 'WSReference', 'WebSocketClient',
    'EventSubscription', 'ScheduledJob', 'SettingsStorage', 'FunctionalOption',
    'FunctionalOptionsParameter', 'DefinedType', 'Bot', 'PaletteColor', 'Queue', 'CommonCommand', 'CommandGroup',
    'Constant', 'CommonForm', 'Catalog', 'Document',
    'DocumentNumerator', 'Sequence', 'DocumentJournal', 'Enum',
    'Report', 'DataProcessor', 'InformationRegister', 'AccumulationRegister',
    'ChartOfCharacteristicTypes', 'ChartOfAccounts', 'AccountingRegister',
    'ChartOfCalculationTypes', 'CalculationRegister',
    'BusinessProcess', 'Task', 'ExternalDataSource', 'IntegrationService'
];

var KINDS = {
    Language: ['Язык', 'Languages'],
    StyleItem: ['Элемент стиля', 'StyleItems'],
    Style: ['Стиль', 'Styles'],
    Role: ['Роль', 'Roles'],
    XDTOPackage: ['Пакет XDTO', 'XDTOPackages'],
    Bot: ['Бот', 'Bots'],
    PaletteColor: ['Цвет палитры', 'PaletteColors'],
    Queue: ['Очередь', 'Queues'],
    WebSocketClient: ['WebSocket-клиент', 'WebSocketClients'],
    IntegrationService: ['Сервис интеграции', 'IntegrationServices'],
    Subsystem: ['Подсистема', 'Subsystems'],
    CommonPicture: ['Общая картинка', 'CommonPictures'],
    SessionParameter: ['Параметр сеанса', 'SessionParameters'],
    CommonTemplate: ['Общий макет', 'CommonTemplates'],
    FilterCriterion: ['Критерий отбора', 'FilterCriteria'],
    CommonModule: ['Общий модуль', 'CommonModules'],
    CommonAttribute: ['Общий реквизит', 'CommonAttributes'],
    ExchangePlan: ['План обмена', 'ExchangePlans'],
    WebService: ['Web-сервис', 'WebServices'],
    HTTPService: ['HTTP-сервис', 'HTTPServices'],
    WSReference: ['WS-ссылка', 'WSReferences'],
    EventSubscription: ['Подписка на событие', 'EventSubscriptions'],
    ScheduledJob: ['Регламентное задание', 'ScheduledJobs'],
    SettingsStorage: ['Хранилище настроек', 'SettingsStorages'],
    FunctionalOption: ['Функциональная опция', 'FunctionalOptions'],
    FunctionalOptionsParameter: ['Параметр функциональных опций', 'FunctionalOptionsParameters'],
    DefinedType: ['Определяемый тип', 'DefinedTypes'],
    CommonCommand: ['Общая команда', 'CommonCommands'],
    CommandGroup: ['Группа команд', 'CommandGroups'],
    Constant: ['Константа', 'Constants'],
    CommonForm: ['Общая форма', 'CommonForms'],
    Catalog: ['Справочник', 'Catalogs'],
    Document: ['Документ', 'Documents'],
    DocumentNumerator: ['Нумератор документов', 'DocumentNumerators'],
    Sequence: ['Последовательность', 'Sequences'],
    DocumentJournal: ['Журнал документов', 'DocumentJournals'],
    Enum: ['Перечисление', 'Enums'],
    Report: ['Отчет', 'Reports'],
    DataProcessor: ['Обработка', 'DataProcessors'],
    InformationRegister: ['Регистр сведений', 'InformationRegisters'],
    AccumulationRegister: ['Регистр накопления', 'AccumulationRegisters'],
    ChartOfCharacteristicTypes: ['План видов характеристик', 'ChartsOfCharacteristicTypes'],
    ChartOfAccounts: ['План счетов', 'ChartsOfAccounts'],
    AccountingRegister: ['Регистр бухгалтерии', 'AccountingRegisters'],
    ChartOfCalculationTypes: ['План видов расчета', 'ChartsOfCalculationTypes'],
    CalculationRegister: ['Регистр расчета', 'CalculationRegisters'],
    BusinessProcess: ['Бизнес-процесс', 'BusinessProcesses'],
    Task: ['Задача', 'Tasks'],
    ExternalDataSource: ['Внешний источник данных', 'ExternalDataSources']
};

/* Kinds a format version before the platform that introduced them cannot hold. */
var MIN_FORMAT = { PaletteColor: '2.21', Queue: '2.22' };

/* The format of a dump by its root element (<MetaDataObject version="2.20">), '' when unknown. */
function formatOf(xml) {
    var m = /<MetaDataObject\b[^>]*\sversion="(\d+\.\d+)"/.exec(String(xml || '').slice(0, 4000));
    return m ? m[1] : '';
}

/* Whether a dump of this format can hold the kind; an unknown format holds every kind. */
function allowsKind(kind, format) {
    return !format || !MIN_FORMAT[kind] || formatRank(format) >= formatRank(MIN_FORMAT[kind]);
}

/* The kinds a new object can be of; with a configuration's text, only those its format holds. */
function kinds(configurationXml) {
    var format = formatOf(configurationXml);
    return CHILD_OBJECT_TYPES.filter(function (k) { return KINDS[k] && allowsKind(k, format); }).map(function (k) {
        var item={kind:k,title:KINDS[k][0],dir:KINDS[k][1]};if(MIN_FORMAT[k])item.min_format=MIN_FORMAT[k];return item;
    });
}

// ------------------------------------------------------------- XML pieces

var XMLNS = 'xmlns="http://v8.1c.ru/8.3/MDClasses" xmlns:app="http://v8.1c.ru/8.2/managed-application/core" xmlns:cfg="http://v8.1c.ru/8.1/data/enterprise/current-config" xmlns:cmi="http://v8.1c.ru/8.2/managed-application/cmi" xmlns:ent="http://v8.1c.ru/8.1/data/enterprise" xmlns:lf="http://v8.1c.ru/8.2/managed-application/logform" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xen="http://v8.1c.ru/8.3/xcf/enums" xmlns:xpr="http://v8.1c.ru/8.3/xcf/predef" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
var FORM_XMLNS = 'xmlns="http://v8.1c.ru/8.3/xcf/logform" xmlns:app="http://v8.1c.ru/8.2/managed-application/core" xmlns:cfg="http://v8.1c.ru/8.1/data/enterprise/current-config" xmlns:dcscor="http://v8.1c.ru/8.1/data-composition-system/core" xmlns:dcsset="http://v8.1c.ru/8.1/data-composition-system/settings" xmlns:ent="http://v8.1c.ru/8.1/data/enterprise" xmlns:lf="http://v8.1c.ru/8.2/managed-application/logform" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
var PAL = ' xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette" xmlns:style=';
var CRLF = '\r\n';

function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function uuid() { return C().newUuid(); }

/* «НДСПоСтавкам» → «НДС по ставкам»: meta-compile split_camel_case — words
 * split at case changes, the tail lowercased except runs of two or more
 * capitals not followed by a letter (abbreviations). */
function splitCamelCase(name) {
    if (!name) return name;
    var s = String(name).replace(/([а-яё])([А-ЯЁ])/g, '$1 $2').replace(/([a-z])([A-Z])/g, '$1 $2');
    if (s.length < 2) return s;
    var upper = function (c) { return c !== c.toLowerCase() && c === c.toUpperCase(); };
    var alpha = function (c) { return c.toLowerCase() !== c.toUpperCase(); };
    var keep = [];
    var i = 0;
    while (i < s.length) {
        if (upper(s.charAt(i))) {
            var j = i;
            while (j < s.length && upper(s.charAt(j))) j++;
            if (j - i >= 2 && (j === s.length || !alpha(s.charAt(j))))
                for (var k = i; k < j; k++) keep[k] = true;
            i = j;
        } else i++;
    }
    var out = '';
    for (var n = 0; n < s.length; n++) {
        var c = s.charAt(n);
        out += n === 0 || keep[n] ? c : upper(c) ? c.toLowerCase() : c;
    }
    return out;
}

function formatRank(ver) {
    var m = /^(\d+)\.(\d+)$/.exec(ver || '');
    return m ? parseInt(m[1], 10) * 100 + parseInt(m[2], 10) : 0;
}

/* The writer of one descriptor: lines joined with CRLF at the end. */
function Writer(ctx) {
    var lines = [];
    var w = {
        ctx: ctx,
        lines: lines,
        x: function (s) { lines.push(s); },
        /* <Tag/> for an empty value, a ru item for a string, one item per
         * language for { lang: text }. */
        ml: function (i, tag, val) {
            if (val === null || val === undefined || val === '') { lines.push(i + '<' + tag + '/>'); return; }
            lines.push(i + '<' + tag + '>');
            var items = typeof val === 'object' ? val : { ru: val };
            Object.keys(items).forEach(function (lang) {
                lines.push(i + '\t<v8:item>');
                lines.push(i + '\t\t<v8:lang>' + esc(lang) + '</v8:lang>');
                lines.push(i + '\t\t<v8:content>' + esc(items[lang]) + '</v8:content>');
                lines.push(i + '\t</v8:item>');
            });
            lines.push(i + '</' + tag + '>');
        },
        empty: function (i, tag) { lines.push(i + '<' + tag + '/>'); },
        val: function (i, tag, value) { lines.push(i + '<' + tag + '>' + esc(value) + '</' + tag + '>'); },
        /* Name, Synonym and Comment that open every object's properties. */
        head: function (i) {
            w.val(i, 'Name', ctx.name);
            w.ml(i, 'Synonym', ctx.synonym);
            w.empty(i, 'Comment');
        },
        text: function () { return lines.join(CRLF); }
    };
    return w;
}

// --------------------------------------------------- generated types

var GENERATED = {
    IntegrationService: [['IntegrationServiceManager', 'Manager']],
    Queue: [['QueueMessage', 'Record'], ['QueueManager', 'Manager']],
    Catalog: [['CatalogObject', 'Object'], ['CatalogRef', 'Ref'], ['CatalogSelection', 'Selection'], ['CatalogList', 'List'], ['CatalogManager', 'Manager']],
    Document: [['DocumentObject', 'Object'], ['DocumentRef', 'Ref'], ['DocumentSelection', 'Selection'], ['DocumentList', 'List'], ['DocumentManager', 'Manager']],
    Enum: [['EnumRef', 'Ref'], ['EnumManager', 'Manager'], ['EnumList', 'List']],
    Constant: [['ConstantManager', 'Manager'], ['ConstantValueManager', 'ValueManager'], ['ConstantValueKey', 'ValueKey']],
    InformationRegister: [['InformationRegisterRecord', 'Record'], ['InformationRegisterManager', 'Manager'], ['InformationRegisterSelection', 'Selection'], ['InformationRegisterList', 'List'], ['InformationRegisterRecordSet', 'RecordSet'], ['InformationRegisterRecordKey', 'RecordKey'], ['InformationRegisterRecordManager', 'RecordManager']],
    AccumulationRegister: [['AccumulationRegisterRecord', 'Record'], ['AccumulationRegisterManager', 'Manager'], ['AccumulationRegisterSelection', 'Selection'], ['AccumulationRegisterList', 'List'], ['AccumulationRegisterRecordSet', 'RecordSet'], ['AccumulationRegisterRecordKey', 'RecordKey']],
    AccountingRegister: [['AccountingRegisterRecord', 'Record'], ['AccountingRegisterExtDimensions', 'ExtDimensions'], ['AccountingRegisterRecordSet', 'RecordSet'], ['AccountingRegisterRecordKey', 'RecordKey'], ['AccountingRegisterSelection', 'Selection'], ['AccountingRegisterList', 'List'], ['AccountingRegisterManager', 'Manager']],
    CalculationRegister: [['CalculationRegisterRecord', 'Record'], ['CalculationRegisterManager', 'Manager'], ['CalculationRegisterSelection', 'Selection'], ['CalculationRegisterList', 'List'], ['CalculationRegisterRecordSet', 'RecordSet'], ['CalculationRegisterRecordKey', 'RecordKey'], ['RecalculationsManager', 'Recalcs']],
    ChartOfAccounts: [['ChartOfAccountsObject', 'Object'], ['ChartOfAccountsRef', 'Ref'], ['ChartOfAccountsSelection', 'Selection'], ['ChartOfAccountsList', 'List'], ['ChartOfAccountsManager', 'Manager'], ['ChartOfAccountsExtDimensionTypes', 'ExtDimensionTypes'], ['ChartOfAccountsExtDimensionTypesRow', 'ExtDimensionTypesRow']],
    ChartOfCharacteristicTypes: [['ChartOfCharacteristicTypesObject', 'Object'], ['ChartOfCharacteristicTypesRef', 'Ref'], ['ChartOfCharacteristicTypesSelection', 'Selection'], ['ChartOfCharacteristicTypesList', 'List'], ['Characteristic', 'Characteristic'], ['ChartOfCharacteristicTypesManager', 'Manager']],
    ChartOfCalculationTypes: [['ChartOfCalculationTypesObject', 'Object'], ['ChartOfCalculationTypesRef', 'Ref'], ['ChartOfCalculationTypesSelection', 'Selection'], ['ChartOfCalculationTypesList', 'List'], ['ChartOfCalculationTypesManager', 'Manager'], ['DisplacingCalculationTypes', 'DisplacingCalculationTypes'], ['DisplacingCalculationTypesRow', 'DisplacingCalculationTypesRow'], ['BaseCalculationTypes', 'BaseCalculationTypes'], ['BaseCalculationTypesRow', 'BaseCalculationTypesRow'], ['LeadingCalculationTypes', 'LeadingCalculationTypes'], ['LeadingCalculationTypesRow', 'LeadingCalculationTypesRow']],
    BusinessProcess: [['BusinessProcessObject', 'Object'], ['BusinessProcessRef', 'Ref'], ['BusinessProcessSelection', 'Selection'], ['BusinessProcessList', 'List'], ['BusinessProcessManager', 'Manager'], ['BusinessProcessRoutePointRef', 'RoutePointRef']],
    Task: [['TaskObject', 'Object'], ['TaskRef', 'Ref'], ['TaskSelection', 'Selection'], ['TaskList', 'List'], ['TaskManager', 'Manager']],
    ExchangePlan: [['ExchangePlanObject', 'Object'], ['ExchangePlanRef', 'Ref'], ['ExchangePlanSelection', 'Selection'], ['ExchangePlanList', 'List'], ['ExchangePlanManager', 'Manager']],
    DefinedType: [['DefinedType', 'DefinedType']],
    ExternalDataSource: [['ExternalDataSourceManager', 'Manager'], ['ExternalDataSourceTablesManager', 'TablesManager'], ['ExternalDataSourceCubesManager', 'CubesManager']],
    Table: ['Manager', 'Object', 'Ref', 'List', 'Record', 'RecordSet', 'RecordKey', 'RecordManager'].map(function (category) {
        return ['ExternalDataSourceTable' + category, category];
    }),
    Cube: ['Manager', 'List', 'RecordSet', 'Record', 'RecordKey', 'RecordManager', 'DimensionTables'].map(function (category) {
        return ['ExternalDataSourceCube' + (category === 'DimensionTables' ? 'DimensionsTablesManager' : category), category];
    }),
    DimensionTable: ['Manager', 'Object', 'Ref', 'List'].map(function (category) {
        return ['ExternalDataSourceCubeDimensionTable' + category, category];
    }),
    Recalculation: [['RecalculationRecord', 'Record'], ['RecalculationManager', 'Manager'], ['RecalculationRecordSet', 'RecordSet']],
    DocumentJournal: [['DocumentJournalSelection', 'Selection'], ['DocumentJournalList', 'List'], ['DocumentJournalManager', 'Manager']],
    Report: [['ReportObject', 'Object'], ['ReportManager', 'Manager']],
    DataProcessor: [['DataProcessorObject', 'Object'], ['DataProcessorManager', 'Manager']],
    Sequence: [['SequenceRecord', 'Record'], ['SequenceManager', 'Manager'], ['SequenceRecordSet', 'RecordSet']],
    FilterCriterion: [['FilterCriterionManager', 'Manager'], ['FilterCriterionList', 'List']],
    SettingsStorage: [['SettingsStorageManager', 'Manager']],
    WSReference: [['WSReferenceManager', 'Manager']]
};

function internalInfo(w, i, kind, name) {
    var types = GENERATED[kind];
    if (!types) return;
    w.x(i + '<InternalInfo>');
    if (kind === 'ExchangePlan') w.x(i + '\t<xr:ThisNode>' + uuid() + '</xr:ThisNode>');
    types.forEach(function (gt) {
        w.x(i + '\t<xr:GeneratedType name="' + esc(gt[0] + '.' + name).replace(/"/g, '&quot;') + '" category="' + gt[1] + '">');
        w.x(i + '\t\t<xr:TypeId>' + uuid() + '</xr:TypeId>');
        w.x(i + '\t\t<xr:ValueId>' + uuid() + '</xr:ValueId>');
        w.x(i + '\t</xr:GeneratedType>');
    });
    w.x(i + '</InternalInfo>');
}

// --------------------------------------------------- standard attributes

/* Kinds whose StandardAttributes block the platform always writes (the rest —
 * Catalog, Document, charts, exchange plans — get it only when customized). */
var STANDARD_ATTRIBUTES = {
    Enum: ['Order', 'Ref'],
    InformationRegister: ['Active', 'LineNumber', 'Recorder', 'Period'],
    AccumulationRegister: ['RecordType', 'Active', 'LineNumber', 'Recorder', 'Period'],
    /* PeriodAdjustment only with a period adjustment length; RecordType without correspondence. */
    AccountingRegister: ['Account', 'RecordType', 'Active', 'LineNumber', 'Recorder', 'Period'],
    CalculationRegister: ['RegistrationPeriod', 'ReversingEntry', 'Active', 'EndOfBasePeriod', 'BegOfBasePeriod', 'EndOfActionPeriod', 'BegOfActionPeriod', 'ActionPeriod', 'CalculationType', 'LineNumber', 'Recorder'],
    BusinessProcess: ['Started', 'HeadTask', 'Completed', 'Ref', 'DeletionMark', 'Date', 'Number'],
    Task: ['Executed', 'Description', 'RoutePoint', 'BusinessProcess', 'Ref', 'DeletionMark', 'Date', 'Number'],
    DocumentJournal: ['Type', 'Ref', 'Date', 'Posted', 'DeletionMark', 'Number'],
    /* Charts and exchange plans: meta-compile writes the block only when it is
     * customized, but every object of these kinds in a platform dump has it
     * (Description, Code checked, Parent filled from the filling value —
     * meta-compile std_attr_profile), so a new one gets it too. */
    ExchangePlan: ['ThisNode', 'ReceivedNo', 'SentNo', 'Ref', 'DeletionMark', 'Description', 'Code'],
    ChartOfCharacteristicTypes: ['PredefinedDataName', 'ValueType', 'Description', 'Code', 'IsFolder', 'Parent', 'Predefined', 'DeletionMark', 'Ref'],
    ChartOfAccounts: ['PredefinedDataName', 'Order', 'OffBalance', 'Type', 'Description', 'Code', 'Parent', 'Predefined', 'DeletionMark', 'Ref'],
    ChartOfCalculationTypes: ['PredefinedDataName', 'Predefined', 'Ref', 'DeletionMark', 'ActionPeriodIsBasic', 'Description', 'Code']
};

/* meta-compile std_attr_profile: { attribute: [FillChecking, FillFromFillingValue] }. */
var STANDARD_PROFILE = {
    ExchangePlan: { Description: ['ShowError'], Code: ['ShowError'] },
    ChartOfCharacteristicTypes: { Description: ['ShowError'], Parent: [null, 'true'] },
    ChartOfAccounts: { Description: ['ShowError'], Code: ['ShowError'], Parent: [null, 'true'] },
    ChartOfCalculationTypes: { Description: ['ShowError'] }
};

function standardAttribute(w, i, name, fillChecking, fillFromFillingValue) {
    var x = w.x;
    x(i + '<xr:StandardAttribute name="' + name + '">');
    x(i + '\t<xr:LinkByType/>');
    x(i + '\t<xr:FillChecking>' + (fillChecking || 'DontCheck') + '</xr:FillChecking>');
    x(i + '\t<xr:MultiLine>false</xr:MultiLine>');
    x(i + '\t<xr:FillFromFillingValue>' + (fillFromFillingValue || 'false') + '</xr:FillFromFillingValue>');
    x(i + '\t<xr:CreateOnInput>Auto</xr:CreateOnInput>');
    /* Format 2.18 (8.3.25): every standard attribute has the type reduction mode. */
    if (w.ctx.v218) x(i + '\t<xr:TypeReductionMode>' + (name === 'Owner' ? 'Deny' : 'TransformValues') + '</xr:TypeReductionMode>');
    x(i + '\t<xr:MaxValue xsi:nil="true"/>');
    x(i + '\t<xr:ToolTip/>');
    x(i + '\t<xr:ExtendedEdit>false</xr:ExtendedEdit>');
    x(i + '\t<xr:Format/>');
    x(i + '\t<xr:ChoiceForm/>');
    x(i + '\t<xr:QuickChoice>Auto</xr:QuickChoice>');
    x(i + '\t<xr:ChoiceHistoryOnInput>Auto</xr:ChoiceHistoryOnInput>');
    x(i + '\t<xr:EditFormat/>');
    x(i + '\t<xr:PasswordMode>false</xr:PasswordMode>');
    x(i + '\t<xr:DataHistory>Use</xr:DataHistory>');
    x(i + '\t<xr:MarkNegatives>false</xr:MarkNegatives>');
    x(i + '\t<xr:MinValue xsi:nil="true"/>');
    x(i + '\t<xr:Synonym/>');
    x(i + '\t<xr:Comment/>');
    x(i + '\t<xr:FullTextSearch>Use</xr:FullTextSearch>');
    x(i + '\t<xr:ChoiceParameterLinks/>');
    x(i + '\t<xr:FillValue xsi:nil="true"/>');
    x(i + '\t<xr:Mask/>');
    x(i + '\t<xr:ChoiceParameters/>');
    x(i + '</xr:StandardAttribute>');
}

function standardAttributes(w, i, kind) {
    var list = STANDARD_ATTRIBUTES[kind];
    /* Format 2.20 (8.3.27): an exchange plan has the date of the exchange, the first in the list. */
    if (kind === 'ExchangePlan' && w.ctx.v220) list = ['ExchangeDate'].concat(list);
    if (!list) return;
    var profile = STANDARD_PROFILE[kind] || {};
    w.x(i + '<StandardAttributes>');
    list.forEach(function (a) {
        var p = profile[a] || [];
        standardAttribute(w, i + '\t', a, p[0], p[1]);
    });
    w.x(i + '</StandardAttributes>');
}

/* Standard tabular sections: [name, synonym, [attributes], attribute with ShowError]. */
function standardTabularSections(w, i, sections) {
    w.x(i + '<StandardTabularSections>');
    sections.forEach(function (s) {
        w.x(i + '\t<xr:StandardTabularSection name="' + s[0] + '">');
        w.x(i + '\t\t<xr:Synonym>');
        w.x(i + '\t\t\t<v8:item>');
        w.x(i + '\t\t\t\t<v8:lang/>');
        w.x(i + '\t\t\t\t<v8:content>' + esc(s[1]) + '</v8:content>');
        w.x(i + '\t\t\t</v8:item>');
        w.x(i + '\t\t</xr:Synonym>');
        w.x(i + '\t\t<xr:Comment/>');
        w.x(i + '\t\t<xr:ToolTip/>');
        w.x(i + '\t\t<xr:FillChecking>DontCheck</xr:FillChecking>');
        w.x(i + '\t\t<xr:StandardAttributes>');
        s[2].forEach(function (a) { standardAttribute(w, i + '\t\t\t', a, a === s[3] ? 'ShowError' : null); });
        w.x(i + '\t\t</xr:StandardAttributes>');
        w.x(i + '\t</xr:StandardTabularSection>');
    });
    w.x(i + '</StandardTabularSections>');
}

// ------------------------------------------------------------------ types

function stringType(w, i, length) {
    w.x(i + '<Type>');
    w.x(i + '\t<v8:Type>xs:string</v8:Type>');
    w.x(i + '\t<v8:StringQualifiers>');
    w.x(i + '\t\t<v8:Length>' + length + '</v8:Length>');
    w.x(i + '\t\t<v8:AllowedLength>Variable</v8:AllowedLength>');
    w.x(i + '\t</v8:StringQualifiers>');
    w.x(i + '</Type>');
}

/* The value type of a new characteristic kind: Boolean + String(100) + Number(15,2) + DateTime. */
function characteristicType(w, i) {
    var x = w.x;
    x(i + '<Type>');
    x(i + '\t<v8:Type>xs:boolean</v8:Type>');
    x(i + '\t<v8:Type>xs:string</v8:Type>');
    x(i + '\t<v8:StringQualifiers>');
    x(i + '\t\t<v8:Length>100</v8:Length>');
    x(i + '\t\t<v8:AllowedLength>Variable</v8:AllowedLength>');
    x(i + '\t</v8:StringQualifiers>');
    x(i + '\t<v8:Type>xs:decimal</v8:Type>');
    x(i + '\t<v8:NumberQualifiers>');
    x(i + '\t\t<v8:Digits>15</v8:Digits>');
    x(i + '\t\t<v8:FractionDigits>2</v8:FractionDigits>');
    x(i + '\t\t<v8:AllowedSign>Any</v8:AllowedSign>');
    x(i + '\t</v8:NumberQualifiers>');
    x(i + '\t<v8:Type>xs:dateTime</v8:Type>');
    x(i + '\t<v8:DateQualifiers>');
    x(i + '\t\t<v8:DateFractions>DateTime</v8:DateFractions>');
    x(i + '\t</v8:DateQualifiers>');
    x(i + '</Type>');
}

// ----------------------------------------------------- property emitters

/* Each emitter writes the Properties of a new object of its kind, in the
 * platform's order with meta-compile's defaults. Lists are [tag, value]:
 * a string value is written as text, null as <Tag/>, a function is called. */
function seq(w, i, items) {
    items.forEach(function (it) {
        if (typeof it === 'function') it(w, i);
        else if (it[1] === null) w.empty(i, it[0]);
        else w.val(i, it[0], it[1]);
    });
}

function inputByString(prefix, description, code) {
    return function (w, i) {
        var fields = [];
        if (description) fields.push(prefix + '.StandardAttribute.Description');
        if (code) fields.push(prefix + '.StandardAttribute.Code');
        if (!fields.length) { w.empty(i, 'InputByString'); return; }
        w.x(i + '<InputByString>');
        fields.forEach(function (f) { w.x(i + '\t<xr:Field>' + esc(f) + '</xr:Field>'); });
        w.x(i + '</InputByString>');
    };
}

var stdAttrs = function (kind) { return function (w, i) { standardAttributes(w, i, kind); }; };
var dataHistory = [['DataHistory', 'DontUse'], ['UpdateDataHistoryImmediatelyAfterWrite', 'false'],
    ['ExecuteAfterWriteDataHistoryVersionProcessing', 'false']];
var presentations = [['ObjectPresentation', null], ['ExtendedObjectPresentation', null], ['ListPresentation', null],
    ['ExtendedListPresentation', null], ['Explanation', null]];
var listPresentations = [['ListPresentation', null], ['ExtendedListPresentation', null], ['Explanation', null]];

var PROPERTIES = {
    Role: function () {},
    Language: function (w,i) { w.val(i,'LanguageCode','en'); },
    Style: function () {},
    StyleItem: function (w,i) { w.val(i,'Type','Color');w.x(i+'<Value xsi:type="v8ui:Color">#000000</Value>'); },
    XDTOPackage: function (w,i,n) { w.val(i,'Namespace','urn:configuration:'+n); },
    Bot: function (w,i) { seq(w,i,[['Predefined','true'],['Picture',null]]); },
    PaletteColor: function (w,i) { w.val(i,'Color','#000000'); },
    IntegrationService: function (w,i) { w.empty(i,'ExternalIntegrationServiceAddress'); },
    /* As the platform 8.5.4 creates them (format 2.22). */
    Queue: function (w,i) { seq(w,i,[['Transactioned','true'],['ProcessingPortionSize','1000'],['AutoProcessing','true']]); },
    WebSocketClient: function (w,i) {
        seq(w,i,[['Predefined','false'],['AutoConnect','false'],['ServerURL',null],['User',null],['Password',null],
            function (w2,i2) { w2.x(i2+'<Headers xsi:type="xr:ValueList"/>'); },
            ['UseOSProxy','false'],['UseOSAuthentication','false'],['Timeout','30']]);
    },
    Catalog: function (w, i, n) {
        seq(w, i, [['Hierarchical', 'false'], ['HierarchyType', 'HierarchyFoldersAndItems'], ['LimitLevelCount', 'false'],
            ['LevelCount', '2'], ['FoldersOnTop', 'true'], ['UseStandardCommands', 'true'], ['Owners', null],
            ['SubordinationUse', 'ToItems'], ['CodeLength', '9'], ['DescriptionLength', '25'], ['CodeType', 'String'],
            ['CodeAllowedLength', 'Variable'], ['CodeSeries', 'WholeCatalog'], ['CheckUnique', 'false'],
            ['Autonumbering', 'true'], ['DefaultPresentation', 'AsDescription'], ['Characteristics', null],
            ['PredefinedDataUpdate', 'Auto'], ['EditType', 'InDialog'], ['QuickChoice', 'false'], ['ChoiceMode', 'BothWays'],
            inputByString('Catalog.' + n, true, true), ['SearchStringModeOnInputByString', 'Begin'],
            ['FullTextSearchOnInputByString', 'DontUse'], ['ChoiceDataGetModeOnInputByString', 'Directly'],
            ['DefaultObjectForm', null], ['DefaultFolderForm', null], ['DefaultListForm', null], ['DefaultChoiceForm', null],
            ['DefaultFolderChoiceForm', null], ['AuxiliaryObjectForm', null], ['AuxiliaryFolderForm', null],
            ['AuxiliaryListForm', null], ['AuxiliaryChoiceForm', null], ['AuxiliaryFolderChoiceForm', null],
            ['IncludeHelpInContents', 'false'], ['BasedOn', null], ['DataLockFields', null], ['DataLockControlMode', 'Managed'],
            ['FullTextSearch', 'Use']].concat(presentations, [['CreateOnInput', 'Use'], ['ChoiceHistoryOnInput', 'Auto']], dataHistory));
    },
    Document: function (w, i, n) {
        seq(w, i, [['UseStandardCommands', 'true'], ['Numerator', null], ['NumberType', 'String'], ['NumberLength', '11'],
            ['NumberAllowedLength', 'Variable'], ['NumberPeriodicity', 'Year'], ['CheckUnique', 'true'], ['Autonumbering', 'true'],
            ['Characteristics', null], ['BasedOn', null],
            function (w2, i2) {
                w2.x(i2 + '<InputByString>');
                w2.x(i2 + '\t<xr:Field>' + esc('Document.' + n + '.StandardAttribute.Number') + '</xr:Field>');
                w2.x(i2 + '</InputByString>');
            },
            ['CreateOnInput', 'Use'], ['SearchStringModeOnInputByString', 'Begin'], ['FullTextSearchOnInputByString', 'DontUse'],
            ['ChoiceDataGetModeOnInputByString', 'Directly'], ['DefaultObjectForm', null], ['DefaultListForm', null],
            ['DefaultChoiceForm', null], ['AuxiliaryObjectForm', null], ['AuxiliaryListForm', null], ['AuxiliaryChoiceForm', null],
            ['Posting', 'Allow'], ['RealTimePosting', 'Deny'], ['RegisterRecordsDeletion', 'AutoDelete'],
            ['RegisterRecordsWritingOnPost', 'WriteSelected'], ['SequenceFilling', 'AutoFill'], ['RegisterRecords', null],
            ['PostInPrivilegedMode', 'true'], ['UnpostInPrivilegedMode', 'true'], ['IncludeHelpInContents', 'false'],
            ['DataLockFields', null], ['DataLockControlMode', 'Managed'], ['FullTextSearch', 'Use']]
            .concat(presentations, [['ChoiceHistoryOnInput', 'Auto']], dataHistory));
    },
    Enum: function (w, i) {
        seq(w, i, [['UseStandardCommands', 'false'], stdAttrs('Enum'), ['Characteristics', null], ['QuickChoice', 'true'],
            ['ChoiceMode', 'BothWays'], ['DefaultListForm', null], ['DefaultChoiceForm', null], ['AuxiliaryListForm', null],
            ['AuxiliaryChoiceForm', null]].concat(listPresentations, [['ChoiceHistoryOnInput', 'Auto']]));
    },
    Constant: function (w, i) {
        seq(w, i, [function (w2, i2) { stringType(w2, i2, 10); }, ['UseStandardCommands', 'true'], ['DefaultForm', null],
            ['ExtendedPresentation', null], ['Explanation', null], ['PasswordMode', 'false'], ['Format', null], ['EditFormat', null],
            ['ToolTip', null], ['MarkNegatives', 'false'], ['Mask', null], ['MultiLine', 'false'], ['ExtendedEdit', 'false'],
            nil('MinValue'), nil('MaxValue'), ['FillChecking', 'DontCheck'], ['ChoiceFoldersAndItems', 'Items'],
            ['ChoiceParameterLinks', null], ['ChoiceParameters', null], ['QuickChoice', 'Auto'], ['ChoiceForm', null],
            ['LinkByType', null], ['ChoiceHistoryOnInput', 'Auto'], ['DataLockControlMode', 'Managed']].concat(dataHistory));
    },
    InformationRegister: function (w, i) {
        seq(w, i, [['UseStandardCommands', 'true'], ['EditType', 'InDialog'], ['DefaultRecordForm', null], ['DefaultListForm', null],
            ['AuxiliaryRecordForm', null], ['AuxiliaryListForm', null], stdAttrs('InformationRegister'),
            ['InformationRegisterPeriodicity', 'Nonperiodical'], ['WriteMode', 'Independent'], ['MainFilterOnPeriod', 'false'],
            ['IncludeHelpInContents', 'false'], ['DataLockControlMode', 'Managed'], ['FullTextSearch', 'Use'],
            ['EnableTotalsSliceFirst', 'false'], ['EnableTotalsSliceLast', 'false'], ['RecordPresentation', null],
            ['ExtendedRecordPresentation', null]].concat(listPresentations, dataHistory));
    },
    AccumulationRegister: function (w, i) {
        seq(w, i, [['UseStandardCommands', 'true'], ['DefaultListForm', null], ['AuxiliaryListForm', null], ['RegisterType', 'Balance'],
            ['IncludeHelpInContents', 'false'], stdAttrs('AccumulationRegister'), ['DataLockControlMode', 'Managed'],
            ['FullTextSearch', 'Use'], ['EnableTotalsSplitting', 'true']].concat(listPresentations));
    },
    DefinedType: function (w, i) { w.empty(i, 'Type'); },
    FunctionalOption: function (w, i) {
        seq(w, i, [['Location', null], ['PrivilegedGetMode', 'true'], ['Content', null]]);
    },
    Sequence: function (w, i) {
        seq(w, i, [['MoveBoundaryOnPosting', 'DontMove'], ['Documents', null], ['RegisterRecords', null], ['DataLockControlMode', 'Managed']]);
    },
    FilterCriterion: function (w, i) {
        seq(w, i, [['Type', null], ['UseStandardCommands', 'true'], ['Content', null], ['DefaultForm', null], ['AuxiliaryForm', null]]
            .concat(listPresentations));
    },
    DocumentNumerator: function (w, i) {
        seq(w, i, [['NumberType', 'String'], ['NumberLength', '11'], ['NumberAllowedLength', 'Variable'], ['NumberPeriodicity', 'Year'],
            ['CheckUnique', 'true']]);
    },
    SettingsStorage: function (w, i) {
        seq(w, i, [['DefaultSaveForm', null], ['DefaultLoadForm', null], ['AuxiliarySaveForm', null], ['AuxiliaryLoadForm', null]]);
    },
    CommonForm: function (w, i) {
        seq(w, i, [['FormType', 'Managed'], ['IncludeHelpInContents', 'false'], function (w2, i2) {
            w2.x(i2 + '<UsePurposes>');
            w2.x(i2 + '\t<v8:Value xsi:type="app:ApplicationUsePurpose">PlatformApplication</v8:Value>');
            w2.x(i2 + '\t<v8:Value xsi:type="app:ApplicationUsePurpose">MobilePlatformApplication</v8:Value>');
            w2.x(i2 + '</UsePurposes>');
            /* Format 2.21 (8.5): interface compatibility mode use, between UsePurposes and UseStandardCommands. */
            if (w2.ctx.v221) w2.val(i2, 'UseInInterfaceCompatibilityMode', 'Any');
        }, ['UseStandardCommands', 'false'], ['ExtendedPresentation', null], ['Explanation', null]]);
    },
    SessionParameter: function (w, i) { w.empty(i, 'Type'); },
    CommonCommand: function (w, i) {
        /* The platform refuses a common command of no group: the main window's navigation panel, as Designer offers first. */
        seq(w, i, [['Group', 'NavigationPanelOrdinary'], ['Representation', 'Auto'], ['ToolTip', null], ['Picture', null], ['Shortcut', null],
            ['IncludeHelpInContents', 'false'], ['CommandParameterType', null], ['ParameterUseMode', 'Single'],
            ['ModifiesData', 'false'], ['OnMainServerUnavalableBehavior', 'Auto']]);
    },
    CommandGroup: function (w, i) {
        seq(w, i, [['Representation', 'Auto'], ['ToolTip', null], ['Picture', null], ['Category', 'NavigationPanel']]);
    },
    CommonAttribute: function (w, i) {
        seq(w, i, [function (w2, i2) { stringType(w2, i2, 0); }, ['PasswordMode', 'false'], ['Format', null], ['EditFormat', null],
            ['ToolTip', null], ['MarkNegatives', 'false'], ['Mask', null], ['MultiLine', 'false'], ['ExtendedEdit', 'false'],
            nil('MinValue'), nil('MaxValue'), ['FillFromFillingValue', 'false'],
            function (w2, i2) { w2.x(i2 + '<FillValue xsi:type="xs:string"/>'); },
            ['FillChecking', 'DontCheck'], ['ChoiceFoldersAndItems', 'Items'], ['ChoiceParameterLinks', null],
            ['ChoiceParameters', null], ['QuickChoice', 'Auto'], ['CreateOnInput', 'Auto'], ['ChoiceForm', null],
            ['LinkByType', null], ['ChoiceHistoryOnInput', 'Auto'], ['Content', null], ['AutoUse', 'DontUse'],
            ['DataSeparation', 'DontUse'], ['SeparatedDataUse', 'Independently'], ['DataSeparationValue', null],
            ['DataSeparationUse', null], ['ConditionalSeparation', null], ['UsersSeparation', 'DontUse'],
            ['AuthenticationSeparation', 'DontUse'], ['ConfigurationExtensionsSeparation', 'DontUse'],
            ['Indexing', 'DontIndex'], ['FullTextSearch', 'Use'], ['DataHistory', 'Use']]);
    },
    FunctionalOptionsParameter: function (w, i) { w.empty(i, 'Use'); },
    WSReference: function (w, i) { w.empty(i, 'LocationURL'); },
    CommonPicture: function (w, i) {
        seq(w, i, [['AvailabilityForChoice', 'false'], ['AvailabilityForAppearance', 'false']]);
    },
    CommonTemplate: function (w, i) { w.val(i, 'TemplateType', 'SpreadsheetDocument'); },
    CommonModule: function (w, i) {
        seq(w, i, [['Global', 'false'], ['ClientManagedApplication', 'false'], ['Server', 'true'], ['ExternalConnection', 'false'],
            ['ClientOrdinaryApplication', 'false'], ['ServerCall', 'false'], ['Privileged', 'false'], ['ReturnValuesReuse', 'DontUse']]);
    },
    ScheduledJob: function (w, i) {
        seq(w, i, [['MethodName', null], ['Description', null], ['Key', null], ['Use', 'false'], ['Predefined', 'false'],
            ['RestartCountOnFailure', '3'], ['RestartIntervalOnFailure', '10']]);
    },
    EventSubscription: function (w, i) {
        seq(w, i, [['Source', null], ['Event', 'BeforeWrite'], ['Handler', null]]);
    },
    Report: function (w, i) {
        seq(w, i, [['UseStandardCommands', 'true'], ['DefaultForm', null], ['AuxiliaryForm', null], ['MainDataCompositionSchema', null],
            function (w2, i2) { if (w2.ctx.v222) w2.empty(i2, 'MainAnalyticsSystemSchema'); },
            ['DefaultSettingsForm', null], ['AuxiliarySettingsForm', null], ['DefaultVariantForm', null],
            /* Format 2.21 (8.5): the auxiliary variant form. */
            function (w2, i2) { if (w2.ctx.v221) w2.empty(i2, 'AuxiliaryVariantForm'); },
            ['VariantsStorage', null], ['SettingsStorage', null], ['IncludeHelpInContents', 'false'],
            ['ExtendedPresentation', null], ['Explanation', null]]);
    },
    DataProcessor: function (w, i) {
        seq(w, i, [['UseStandardCommands', 'true'], ['DefaultForm', null], ['AuxiliaryForm', null], ['IncludeHelpInContents', 'false'],
            ['ExtendedPresentation', null], ['Explanation', null]]);
    },
    ExchangePlan: function (w, i, n) {
        seq(w, i, [['UseStandardCommands', 'true'], ['CodeLength', '9'], ['CodeAllowedLength', 'Variable'], ['DescriptionLength', '150'],
            ['DefaultPresentation', 'AsDescription'], ['EditType', 'InDialog'], ['QuickChoice', 'false'], ['ChoiceMode', 'BothWays'],
            inputByString('ExchangePlan.' + n, true, true), ['SearchStringModeOnInputByString', 'Begin'],
            ['FullTextSearchOnInputByString', 'DontUse'], ['ChoiceDataGetModeOnInputByString', 'Directly'],
            ['DefaultObjectForm', null], ['DefaultListForm', null], ['DefaultChoiceForm', null], ['AuxiliaryObjectForm', null],
            ['AuxiliaryListForm', null], ['AuxiliaryChoiceForm', null], stdAttrs('ExchangePlan'), ['Characteristics', null], ['BasedOn', null],
            ['DistributedInfoBase', 'false'], ['IncludeConfigurationExtensions', 'false'], ['CreateOnInput', 'DontUse'],
            ['ChoiceHistoryOnInput', 'Auto'], ['IncludeHelpInContents', 'false'], ['DataLockFields', null],
            ['DataLockControlMode', 'Managed'], ['FullTextSearch', 'Use']].concat(presentations, dataHistory));
    },
    ChartOfCharacteristicTypes: function (w, i, n) {
        seq(w, i, [['UseStandardCommands', 'true'], ['IncludeHelpInContents', 'false'], ['CharacteristicExtValues', null],
            characteristicType, ['Hierarchical', 'false'], ['FoldersOnTop', 'true'], ['CodeLength', '9'],
            ['CodeAllowedLength', 'Variable'], ['DescriptionLength', '100'], ['CodeSeries', 'WholeCharacteristicKind'],
            ['CheckUnique', 'true'], ['Autonumbering', 'true'], ['DefaultPresentation', 'AsDescription'],
            stdAttrs('ChartOfCharacteristicTypes'), ['Characteristics', null],
            ['PredefinedDataUpdate', 'Auto'], ['EditType', 'InDialog'], ['QuickChoice', 'false'], ['ChoiceMode', 'BothWays'],
            inputByString('ChartOfCharacteristicTypes.' + n, true, true), ['CreateOnInput', 'DontUse'],
            ['SearchStringModeOnInputByString', 'Begin'], ['ChoiceDataGetModeOnInputByString', 'Directly'],
            ['FullTextSearchOnInputByString', 'DontUse'], ['ChoiceHistoryOnInput', 'Auto'], ['DefaultObjectForm', null],
            ['DefaultFolderForm', null], ['DefaultListForm', null], ['DefaultChoiceForm', null], ['DefaultFolderChoiceForm', null],
            ['AuxiliaryObjectForm', null], ['AuxiliaryFolderForm', null], ['AuxiliaryListForm', null], ['AuxiliaryChoiceForm', null],
            ['AuxiliaryFolderChoiceForm', null], ['BasedOn', null], ['DataLockFields', null], ['DataLockControlMode', 'Managed'],
            ['FullTextSearch', 'Use']].concat(presentations, dataHistory));
    },
    DocumentJournal: function (w, i) {
        seq(w, i, [['DefaultForm', null], ['AuxiliaryForm', null], ['UseStandardCommands', 'true'], ['RegisteredDocuments', null],
            ['IncludeHelpInContents', 'false'], stdAttrs('DocumentJournal')].concat(listPresentations));
    },
    ChartOfAccounts: function (w, i, n) {
        seq(w, i, [['UseStandardCommands', 'true'], ['IncludeHelpInContents', 'false'], ['BasedOn', null], ['ExtDimensionTypes', null],
            ['MaxExtDimensionCount', '0'], ['CodeMask', null], ['CodeLength', '9'], ['DescriptionLength', '25'],
            ['CodeSeries', 'WholeChartOfAccounts'], ['CheckUnique', 'true'], ['DefaultPresentation', 'AsCode'],
            stdAttrs('ChartOfAccounts'), ['Characteristics', null],
            function (w2, i2) {
                standardTabularSections(w2, i2, [['ExtDimensionTypes', 'Виды субконто',
                    ['TurnoversOnly', 'Predefined', 'ExtDimensionType', 'LineNumber'], 'ExtDimensionType']]);
            },
            ['PredefinedDataUpdate', 'Auto'], ['EditType', 'InDialog'], ['QuickChoice', 'false'], ['ChoiceMode', 'BothWays'],
            inputByString('ChartOfAccounts.' + n, true, true), ['SearchStringModeOnInputByString', 'Begin'],
            ['FullTextSearchOnInputByString', 'DontUse'], ['ChoiceDataGetModeOnInputByString', 'Directly'],
            ['CreateOnInput', 'DontUse'], ['ChoiceHistoryOnInput', 'Auto'], ['DefaultObjectForm', null], ['DefaultListForm', null],
            ['DefaultChoiceForm', null], ['AuxiliaryObjectForm', null], ['AuxiliaryListForm', null], ['AuxiliaryChoiceForm', null],
            ['AutoOrderByCode', 'true'], ['OrderLength', '9'], ['DataLockFields', null], ['DataLockControlMode', 'Managed'],
            ['FullTextSearch', 'Use']].concat(dataHistory, presentations));
    },
    AccountingRegister: function (w, i) {
        seq(w, i, [['UseStandardCommands', 'true'], ['IncludeHelpInContents', 'false'], ['ChartOfAccounts', null],
            ['Correspondence', 'false'], ['PeriodAdjustmentLength', '0'], ['DefaultListForm', null], ['AuxiliaryListForm', null],
            stdAttrs('AccountingRegister'), ['DataLockControlMode', 'Managed'], ['EnableTotalsSplitting', 'true'],
            ['FullTextSearch', 'Use']].concat(listPresentations));
    },
    ChartOfCalculationTypes: function (w, i, n) {
        seq(w, i, [['UseStandardCommands', 'true'], ['CodeLength', '5'], ['DescriptionLength', '100'], ['CodeType', 'String'],
            ['CodeAllowedLength', 'Variable'], ['DefaultPresentation', 'AsDescription'], ['EditType', 'InDialog'],
            ['QuickChoice', 'false'], ['ChoiceMode', 'BothWays'], inputByString('ChartOfCalculationTypes.' + n, true, true),
            ['SearchStringModeOnInputByString', 'Begin'], ['FullTextSearchOnInputByString', 'DontUse'],
            ['ChoiceDataGetModeOnInputByString', 'Directly'], ['CreateOnInput', 'DontUse'], ['ChoiceHistoryOnInput', 'Auto'],
            ['DefaultObjectForm', null], ['DefaultListForm', null], ['DefaultChoiceForm', null], ['AuxiliaryObjectForm', null],
            ['AuxiliaryListForm', null], ['AuxiliaryChoiceForm', null], ['BasedOn', null], ['DependenceOnCalculationTypes', 'DontUse'],
            ['BaseCalculationTypes', null], ['ActionPeriodUse', 'false'], stdAttrs('ChartOfCalculationTypes'), ['Characteristics', null],
            function (w2, i2) {
                var attrs = ['Predefined', 'CalculationType', 'LineNumber'];
                standardTabularSections(w2, i2, [
                    ['LeadingCalculationTypes', 'Ведущие виды расчета', attrs, 'CalculationType'],
                    ['DisplacingCalculationTypes', 'Вытесняющие виды расчета', attrs, 'CalculationType'],
                    ['BaseCalculationTypes', 'Базовые виды расчета', attrs, 'CalculationType']]);
            },
            ['PredefinedDataUpdate', 'Auto'], ['IncludeHelpInContents', 'false'], ['DataLockFields', null],
            ['DataLockControlMode', 'Managed'], ['FullTextSearch', 'Use']].concat(presentations, dataHistory));
    },
    CalculationRegister: function (w, i) {
        seq(w, i, [['UseStandardCommands', 'true'], ['DefaultListForm', null], ['AuxiliaryListForm', null], ['Periodicity', 'Month'],
            ['ActionPeriod', 'false'], ['BasePeriod', 'false'], ['Schedule', null], ['ScheduleValue', null], ['ScheduleDate', null],
            ['ChartOfCalculationTypes', null], ['IncludeHelpInContents', 'false'], stdAttrs('CalculationRegister'),
            ['DataLockControlMode', 'Managed'], ['FullTextSearch', 'Use']].concat(listPresentations));
    },
    BusinessProcess: function (w, i, n) {
        seq(w, i, [['UseStandardCommands', 'true'], ['EditType', 'InDialog'],
            function (w2, i2) {
                w2.x(i2 + '<InputByString>');
                w2.x(i2 + '\t<xr:Field>' + esc('BusinessProcess.' + n + '.StandardAttribute.Number') + '</xr:Field>');
                w2.x(i2 + '</InputByString>');
            },
            ['CreateOnInput', 'DontUse'], ['SearchStringModeOnInputByString', 'Begin'], ['ChoiceDataGetModeOnInputByString', 'Directly'],
            ['FullTextSearchOnInputByString', 'DontUse'], ['DefaultObjectForm', null], ['DefaultListForm', null],
            ['DefaultChoiceForm', null], ['AuxiliaryObjectForm', null], ['AuxiliaryListForm', null], ['AuxiliaryChoiceForm', null],
            ['ChoiceHistoryOnInput', 'Auto'], ['NumberType', 'String'], ['NumberLength', '11'], ['NumberAllowedLength', 'Variable'],
            ['CheckUnique', 'true'], stdAttrs('BusinessProcess'), ['Characteristics', null], ['Autonumbering', 'true'],
            ['BasedOn', null], ['NumberPeriodicity', 'Nonperiodical'], ['Task', null], ['CreateTaskInPrivilegedMode', 'true'],
            ['DataLockFields', null], ['DataLockControlMode', 'Managed'], ['IncludeHelpInContents', 'false'],
            ['FullTextSearch', 'Use']].concat(presentations, dataHistory));
    },
    Task: function (w, i, n) {
        seq(w, i, [['UseStandardCommands', 'true'], ['NumberType', 'String'], ['NumberLength', '14'], ['NumberAllowedLength', 'Variable'],
            ['CheckUnique', 'true'], ['Autonumbering', 'true'], ['TaskNumberAutoPrefix', 'BusinessProcessNumber'],
            ['DescriptionLength', '150'], ['Addressing', null], ['MainAddressingAttribute', null], ['CurrentPerformer', null],
            ['BasedOn', null], stdAttrs('Task'), ['Characteristics', null], ['DefaultPresentation', 'AsDescription'],
            ['EditType', 'InDialog'],
            function (w2, i2) {
                w2.x(i2 + '<InputByString>');
                w2.x(i2 + '\t<xr:Field>' + esc('Task.' + n + '.StandardAttribute.Number') + '</xr:Field>');
                w2.x(i2 + '</InputByString>');
            },
            ['SearchStringModeOnInputByString', 'Begin'], ['FullTextSearchOnInputByString', 'DontUse'],
            ['ChoiceDataGetModeOnInputByString', 'Directly'], ['CreateOnInput', 'DontUse'], ['DefaultObjectForm', null],
            ['DefaultListForm', null], ['DefaultChoiceForm', null], ['AuxiliaryObjectForm', null], ['AuxiliaryListForm', null],
            ['AuxiliaryChoiceForm', null], ['ChoiceHistoryOnInput', 'Auto'], ['IncludeHelpInContents', 'false'],
            ['DataLockFields', null], ['DataLockControlMode', 'Managed'], ['FullTextSearch', 'Use']]
            .concat(presentations, dataHistory));
    },
    HTTPService: function (w, i, n) {
        seq(w, i, [['RootURL', n.toLowerCase()], ['ReuseSessions', 'DontUse'], ['SessionMaxAge', '20']]);
    },
    WebService: function (w, i, n) {
        seq(w, i, [['Namespace', null], ['XDTOPackages', null], ['DescriptorFileName', n + '.1cws'], ['ReuseSessions', 'DontUse'],
            ['SessionMaxAge', '20']]);
    },
    ExternalDataSource: function (w, i) { w.val(i, 'DataLockControlMode', 'Automatic'); },
    Table: function (w, i, name) {
        seq(w, i, [['TableType', 'Table'], ['NameInDataSource', name], ['ExpressionInDataSource', null],
            ['TableDataType', 'NonobjectData'], ['KeyFields', null], ['PresentationField', null], ['ParentField', null]]);
        w.x(i + '<UnfilledParentValue xsi:nil="true"/>');
        seq(w, i, [['Characteristics', null], ['UseStandardCommands', 'true'], ['QuickChoice', 'false'], ['InputByString', null],
            ['CreateOnInput', 'Auto'], ['SearchStringModeOnInputByString', 'Begin'], ['ChoiceDataGetModeOnInputByString', 'Directly'],
            ['ChoiceHistoryOnInput', 'Auto'], ['DefaultObjectForm', null], ['DefaultRecordForm', null], ['DefaultListForm', null],
            ['DefaultChoiceForm', null], ['ObjectPresentation', null], ['ExtendedObjectPresentation', null],
            ['RecordPresentation', null], ['ExtendedRecordPresentation', null], ['ListPresentation', null], ['ExtendedListPresentation', null],
            ['Explanation', null], ['IncludeHelpInContents', 'false'], ['ReadOnly', 'true'], ['TransactionsIsolationLevel', 'Auto'],
            ['DataVersionField', null], ['EditType', 'InDialog'], ['BasedOn', null], ['DataLockFields', null], ['DataLockControlMode', 'Automatic']]);
    },
    Cube: function (w, i, name) {
        seq(w, i, [['NameInDataSource', name], ['Characteristics', null], ['UseStandardCommands', 'false'],
            ['DefaultRecordForm', null], ['DefaultListForm', null], ['RecordPresentation', null], ['ExtendedRecordPresentation', null],
            ['ListPresentation', null], ['ExtendedListPresentation', null], ['Explanation', null], ['IncludeHelpInContents', 'false']]);
    },
    Recalculation: function (w, i) { seq(w, i, [['DataLockControlMode', 'Managed']]); },
    DimensionTable: function (w, i, name) {
        seq(w, i, [['NameInDataSource', name], ['PresentationField', null], ['HierarchyNameInDataSource', null],
            ['LevelNumber', '0'], ['Hierarchical', 'false']]);
        nil('UnfilledParentValue')(w, i);
        seq(w, i, [['UseStandardCommands', 'false'], ['QuickChoice', 'false'], ['DefaultObjectForm', null],
            ['DefaultListForm', null], ['DefaultChoiceForm', null], ['ObjectPresentation', null], ['ExtendedObjectPresentation', null],
            ['ListPresentation', null], ['ExtendedListPresentation', null], ['Explanation', null], ['IncludeHelpInContents', 'false']]);
    },
    Subsystem: function (w, i) {
        seq(w, i, [['IncludeHelpInContents', 'true'], ['IncludeInCommandInterface', 'true'], ['UseOneCommand', 'false'],
            ['Explanation', null], ['Picture', null], ['Content', null]]);
    }
};

function nil(tag) { return function (w, i) { w.x(i + '<' + tag + ' xsi:nil="true"/>'); }; }

// ------------------------------------------------------------ modules

var OBJECT_MODULE = { Catalog: 1, Document: 1, Report: 1, DataProcessor: 1, ExchangePlan: 1, ChartOfAccounts: 1,
    ChartOfCharacteristicTypes: 1, ChartOfCalculationTypes: 1, BusinessProcess: 1, Task: 1 };
var RECORD_SET_MODULE = { InformationRegister: 1, AccumulationRegister: 1, AccountingRegister: 1, CalculationRegister: 1 };
var MANAGER_MODULE = { Report: 1, DataProcessor: 1, Constant: 1, Enum: 1 };
var MODULE = { CommonModule: 1, HTTPService: 1, WebService: 1, IntegrationService: 1, Bot: 1 };

/* [relative path under <Dir>/<Name>/, content] of the files meta-compile
 * creates next to the descriptor. */
function extraFiles(kind, ctx) {
    var out = [];
    if (OBJECT_MODULE[kind]) out.push(['Ext/ObjectModule.bsl', '']);
    if (MANAGER_MODULE[kind]) out.push(['Ext/ManagerModule.bsl', '']);
    if (kind === 'Constant') out.push(['Ext/ValueManagerModule.bsl', '']);
    if (RECORD_SET_MODULE[kind]) out.push(['Ext/RecordSetModule.bsl', '']);
    if (MODULE[kind]) out.push(['Ext/Module.bsl', '']);
    if (kind === 'CommonCommand') out.push(['Ext/CommandModule.bsl', '']);
    /* A spreadsheet document, as the Designer makes it: without the file the dump does not load. */
    if (kind === 'CommonTemplate' && root.MetadataFiles && root.MetadataFiles.emptySpreadsheet) out.push(['Ext/Template.xml', root.MetadataFiles.emptySpreadsheet()]);
    /* The package itself, XML despite the extension; its namespace is the descriptor's. */
    if (kind === 'XDTOPackage') out.push(['Ext/Package.bin', '<package xmlns="http://v8.1c.ru/8.1/xdto" xmlns:xs="http://www.w3.org/2001/XMLSchema"'
        + ' xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" targetNamespace="urn:configuration:' + ctx.name + '"/>']);
    /* An empty WSDL, as the platform dumps one: a full import goes without it, but a partial
     * load (-listFile) of the reference refuses «Файл объекта не существует … WSDefinition.xml». */
    if (kind === 'WSReference') out.push(['Ext/WSDefinition.xml', ['<?xml version="1.0" encoding="UTF-8"?>',
        '<definitions xmlns="http://schemas.xmlsoap.org/wsdl/"',
        '\t\txmlns:soap12bind="http://schemas.xmlsoap.org/wsdl/soap12/"',
        '\t\txmlns:soapbind="http://schemas.xmlsoap.org/wsdl/soap/"',
        '\t\txmlns:tns="urn:configuration:' + ctx.name + '"',
        '\t\txmlns:xsd="http://www.w3.org/2001/XMLSchema"',
        '\t\ttargetNamespace="urn:configuration:' + ctx.name + '"/>'].join(CRLF)]);
    if (kind === 'CommonForm') {
        var ns = ctx.v221 ? FORM_XMLNS.replace(' xmlns:style=', PAL) : FORM_XMLNS;
        out.push(['Ext/Form.xml', ['<?xml version="1.0" encoding="UTF-8"?>',
            '<Form ' + ns + ' version="' + ctx.version + '">',
            '\t<AutoCommandBar name="ФормаКоманднаяПанель" id="-1">',
            '\t\t<Autofill>true</Autofill>',
            '\t</AutoCommandBar>',
            '\t<ChildItems/>',
            '</Form>'].join(CRLF)]);
        out.push(['Ext/Form/Module.bsl', '']);
    }
    return out;
}

// ------------------------------------------------------------ descriptor

/* The descriptor of a new object: { text } or { error }. */
function descriptor(kind, name, synonym, version, owner) {
    if (MIN_FORMAT[kind] && formatRank(version) < formatRank(MIN_FORMAT[kind]))
        return { error: kind + ' требует формат ' + MIN_FORMAT[kind] + ' (платформа ' + (kind === 'Queue' ? '8.5.4' : '8.5.1') + ').' };
    if (!PROPERTIES[kind]) return { error: 'Вид объекта не поддерживается: ' + kind };
    var ctx = { kind: kind, name: name, synonym: synonym, version: version,
        v218: formatRank(version) >= 218, v220: formatRank(version) >= 220, v221: formatRank(version) >= 221, v222: formatRank(version) >= 222 };
    var w = Writer(ctx);
    var ns = ctx.v221 ? XMLNS.replace(' xmlns:style=', PAL) : XMLNS;
    w.x('<?xml version="1.0" encoding="UTF-8"?>');
    w.x('<MetaDataObject ' + ns + ' version="' + version + '">');
    w.x('\t<' + kind + ' uuid="' + uuid() + '">');
    internalInfo(w, '\t\t', kind, owner ? owner + '.' + name : name);
    w.x('\t\t<Properties>');
    w.head('\t\t\t');
    PROPERTIES[kind](w, '\t\t\t', name);
    w.x('\t\t</Properties>');
    /* Constant, DefinedType, CommonModule, ScheduledJob, EventSubscription and the
     * other childless kinds have no ChildObjects at all. */
    if (HAS_CHILDREN[kind]) w.x('\t\t<ChildObjects/>');
    w.x('\t</' + kind + '>');
    w.x('</MetaDataObject>');
    return { text: w.text(), ctx: ctx };
}

var HAS_CHILDREN = {
    Table: 1, Cube: 1, DimensionTable: 1, Recalculation: 1,
    IntegrationService: 1, Queue: 1,
    Catalog: 1, Document: 1, Report: 1, DataProcessor: 1, ExchangePlan: 1, ChartOfCharacteristicTypes: 1,
    ChartOfAccounts: 1, ChartOfCalculationTypes: 1, BusinessProcess: 1, Task: 1, Enum: 1, InformationRegister: 1,
    AccumulationRegister: 1, AccountingRegister: 1, CalculationRegister: 1, DocumentJournal: 1, Sequence: 1,
    FilterCriterion: 1, SettingsStorage: 1, HTTPService: 1, WebService: 1, ExternalDataSource: 1, Subsystem: 1
};

// ------------------------------------------------------ Configuration.xml

var IDENT = /^[A-Za-zА-Яа-яЁё_][0-9A-Za-zА-Яа-яЁё_]*$/;

function decode(s) {
    return C().xmlDecode ? C().xmlDecode(s) : String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

/* Configuration > ChildObjects of Configuration.xml: { node } or { error }. */
function configChildObjects(text) {
    var core = C();
    var tree = core.xmlTree(text);
    var top = core.kid(tree, 'MetaDataObject');
    /* A subsystem's descriptor: its nested subsystems. */
    var conf = core.kid(top, 'Configuration') || core.kid(top, 'Subsystem');
    var list = core.kid(conf, 'ChildObjects');
    if (!list) return { error: 'В Configuration.xml нет узла ChildObjects' };
    return { node: list };
}

/* Configuration.xml with <Kind>Name</Kind> registered as meta-compile does
 * (newObjectPosition=end): after the last entry of the kind, or, when there
 * is none, before the first entry of a kind later in the canonical order, or
 * before </ChildObjects>. { text } or { error }. */
function register(text, kind, name, members) {
    var core = C();
    var found = members ? { node: members } : configChildObjects(text);
    if (found.error) return found;
    var list = found.node;
    var eol = /\r\n/.test(text) ? '\r\n' : '\n';
    var entry = '<' + kind + '>' + esc(name) + '</' + kind + '>';
    var low = name.toLowerCase();
    var dup = core.kidsOf(list, kind).some(function (c) { return decode(text.slice(c.openEnd, c.closeStart)).trim().toLowerCase() === low; });
    if (dup) return { error: 'Объект «' + name + '» уже есть: ' + (KINDS[kind] ? KINDS[kind][0] : kind === 'Recalculation' ? 'Перерасчет' : kind) };
    if (list.empty) {
        var outer = core.lineIndent(text, list.start).indent;
        var step = outer.indexOf('\t') >= 0 || !outer ? '\t' : '    ';
        return { text: text.slice(0, list.start) + '<ChildObjects>' + eol + outer + step + entry + eol + outer + '</ChildObjects>'
            + text.slice(list.end) };
    }
    var kids = list.children;
    var same = core.kidsOf(list, kind);
    var indentOf = function (node) { return core.lineIndent(text, node.start).indent; };
    if (same.length) {
        var last = same[same.length - 1];
        return { text: text.slice(0, last.end) + eol + indentOf(last) + entry + text.slice(last.end) };
    }
    var order = members ? (kind === 'Recalculation' ? ['Attribute', 'Dimension', 'Resource', 'Recalculation', 'Form', 'Template', 'Command']
        : kind === 'DimensionTable' ? ['DimensionTable', 'Dimension', 'Resource', 'Form', 'Command', 'Template']
        : ['Table', 'Cube', 'Function']) : CHILD_OBJECT_TYPES;
    var own = order.indexOf(kind);
    var anchor = null;
    for (var k = 0; k < kids.length && own >= 0; k++) {
        var other = order.indexOf(kids[k].tag);
        if (other > own) { anchor = kids[k]; break; }
    }
    if (anchor) {
        var ind = indentOf(anchor);
        var head = text.lastIndexOf('\n', anchor.start - 1) + 1;
        return { text: text.slice(0, head) + ind + entry + eol + text.slice(head) };
    }
    if (kids.length) {
        var tail = kids[kids.length - 1];
        return { text: text.slice(0, tail.end) + eol + indentOf(tail) + entry + text.slice(tail.end) };
    }
    var closeIndent = core.lineIndent(text, list.closeStart).indent;
    var inner = closeIndent + (closeIndent.indexOf('\t') >= 0 || !closeIndent ? '\t' : '    ');
    return { text: text.slice(0, list.openEnd) + eol + inner + entry + eol + closeIndent + text.slice(list.closeStart) };
}

function createExternalChild(options) {
    var source = String(options.descriptorXml || '');
    var doc = C().documentOf(source);
    if (doc.error) return doc;
    var kind = options.kind;
    var folders = { Table: 'Tables', Cube: 'Cubes', DimensionTable: 'DimensionTables' };
    if (!Object.prototype.hasOwnProperty.call(folders, kind)) return { error: 'Неизвестный вид дочернего объекта источника данных' };
    var isDimensionTable = kind === 'DimensionTable';
    if (doc.kind !== (isDimensionTable ? 'Cube' : 'ExternalDataSource')) {
        return { error: isDimensionTable ? 'Укажите дескриптор куба внешнего источника' : 'Укажите дескриптор внешнего источника данных' };
    }
    var name = String(options.name || '').trim();
    if (!IDENT.test(name)) return { error: 'Имя должно быть идентификатором' };
    var parent = String(options.descriptorPath || '');
    if (!/\.xml$/i.test(parent)) return { error: 'Укажите путь к XML владельца' };
    var owner = doc.name;
    if (isDimensionTable) {
        var parts = parent.split(/[\\/]/);
        var end = parts.length;
        if (parts[end - 2] !== 'Cubes' || parts[end - 4] !== 'ExternalDataSources') {
            return { error: 'Укажите путь к кубу в ExternalDataSources/<Источник>/Cubes/' };
        }
        owner = parts[end - 3] + '.' + doc.name;
    }
    var registered;
    if (doc.list) registered = register(source, kind, name, doc.list);
    else {
        var eol = /\r\n/.test(source) ? '\r\n' : '\n';
        var indent = C().lineIndent(source, doc.node.start);
        registered = { text: source.slice(0, doc.node.closeStart) + indent.step + '<ChildObjects><' + kind + '>' + esc(name) +
            '</' + kind + '></ChildObjects>' + eol + indent.indent + source.slice(doc.node.closeStart) };
    }
    if (registered.error) return registered;
    var made = descriptor(kind, name, options.synonym == null ? splitCamelCase(name) : options.synonym, doc.version, owner);
    var sep = options.sep || '\\';
    var file = parent.slice(0, -4) + sep + folders[kind] + sep + name + '.xml';
    return { files: [{ op: 'create', path: file, content: made.text },
        { op: 'write', path: parent, base: source, content: registered.text }], open: file, id: kind + '.' + name };
}

/* A recalculation of a calculation register: { descriptorPath, descriptorXml (the register), name, synonym?, sep,
 * dimensions? (names of the register's; omitted — all of them) } → plan { files, open, id }. Each dimension of it
 * stands for the register's one, which is also its leading data, as the Designer proposes. */
function createRecalculation(options) {
    var core = C(), source = String(options.descriptorXml || ''), doc = core.documentOf(source), X = root.MetadataExtension;
    if (doc.error) return doc;
    if (doc.kind !== 'CalculationRegister') return { error: 'Перерасчет добавляется к регистру расчета' };
    var refused = X && X.objectBelonging(source) === 'Adopted' && X.ownMemberRefused(doc.kind, 'Recalculation');
    if (refused) return { error: 'Перерасчет: ' + refused };
    var name = String(options.name || '').trim(), parent = String(options.descriptorPath || '');
    if (!IDENT.test(name)) return { error: 'Имя должно быть идентификатором' };
    if (!/\.xml$/i.test(parent)) return { error: 'Укажите путь к XML регистра' };
    var own = core.kidsOf(doc.list, 'Dimension').map(function (d) { return core.nameOf(source, d); });
    var picked = options.dimensions || own;
    var unknown = picked.filter(function (d) { return own.indexOf(d) < 0; });
    if (unknown.length) return { error: 'У регистра ' + doc.name + ' нет измерений: ' + unknown.join(', ') };
    if (!doc.list) return { error: 'У регистра нет ChildObjects' };
    var listed = register(source, 'Recalculation', name, doc.list);
    if (listed.error) return listed;
    var made = descriptor('Recalculation', name, options.synonym == null ? splitCamelCase(name) : options.synonym, doc.version, doc.name);
    if (made.error) return made;
    for (var i = 0; i < picked.length; i++) {
        var edit = root.MetadataEdit.addMember(made.text, { tag: 'Dimension', name: picked[i] });
        if (edit.error) return edit;
        made.text = core.applyEdit(made.text, edit);
    }
    var sep = options.sep || '\\', file = parent.slice(0, -4) + sep + 'Recalculations' + sep + name + '.xml';
    return { files: [{ op: 'create', path: file, content: made.text }, { op: 'write', path: parent, base: source, content: listed.text }],
        open: file, id: 'Recalculation.' + name };
}

/* Names of a kind already in Configuration.xml. */
function existingNames(text, kind) {
    var found = configChildObjects(text);
    if (found.error) return [];
    return C().kidsOf(found.node, kind).map(function (c) { return decode(text.slice(c.openEnd, c.closeStart)).trim(); });
}

// ------------------------------------------------------------------ plan

/* The files of a new object: { files: [{ op: 'create', path, content } ...,
 * { op: 'write', path: Configuration.xml, base, content }], open } or { error }. */
function createObject(options) {
    options = options || {};
    var kind = String(options.kind || '');
    var name = String(options.name || '').trim();
    var conf = String(options.configurationXml || '');
    var sep = options.sep || '\\';
    var rootDir = String(options.root || '').replace(/[\\\/]+$/, '');
    if (!KINDS[kind]) return { error: 'Вид объекта не поддерживается: ' + (kind || '(не указан)') };
    if (!name) return { error: 'Не задано имя объекта' };
    if (!IDENT.test(name)) return { error: 'Имя «' + name + '» не идентификатор: буквы, цифры и _, первой не цифра' };
    if (!conf) return { error: 'Нет текста Configuration.xml' };
    var X = root.MetadataExtension;
    if (X && X.ownObjectRefused && X.isExtension(conf) && X.ownObjectRefused(kind)) return { error: X.ownObjectRefused(kind) };
    var low = name.toLowerCase();
    var known = (options.objects && options.objects[kind]) || [];
    if (known.some(function (n) { return String(n).toLowerCase() === low; }))
        return { error: 'Объект «' + name + '» уже есть: ' + KINDS[kind][0] };
    var vm = /<MetaDataObject\b[^>]*\sversion="(\d+\.\d+)"/.exec(conf);
    var version = vm ? vm[1] : '2.17';
    var synonym = options.synonym !== undefined && options.synonym !== null ? options.synonym : splitCamelCase(name);
    /* Configuration.xml registers a top-level object; a subsystem's descriptor (Subsystems/A.xml), a subsystem
     * nested in it (Subsystems/A/Subsystems/B.xml). */
    var parent = /<MetaDataObject\b[^>]*>\s*<Subsystem\b/.test(conf) ? C().documentOf(conf) : null;
    if (parent && kind !== 'Subsystem') return { error: 'В подсистему вкладывается только подсистема; объект создаётся в Configuration.xml' };
    if (parent && parent.error) return parent;
    var reg = register(conf, kind, name);
    if (reg.error) return reg;
    var made = descriptor(kind, name, synonym, version);
    if (made.error) return made;
    var dir = parent ? rootDir + sep + parent.name + sep + 'Subsystems' : rootDir + sep + KINDS[kind][1];
    var main = dir + sep + name + '.xml';
    var files = [{ op: 'create', path: main, content: made.text }];
    extraFiles(kind, made.ctx).forEach(function (f) {
        files.push({ op: 'create', path: dir + sep + name + sep + f[0].split('/').join(sep), content: f[1] });
    });
    files.push({ op: 'write', path: parent ? options.descriptorPath || rootDir + sep + parent.name + '.xml' : rootDir + sep + 'Configuration.xml', base: conf, content: reg.text });
    return { files: files, open: main };
}

/* A new, empty configuration export (cf-init): Configuration.xml with the
 * Russian language, Languages/Русский.xml and the panels of the client
 * application. `formatVersion` is the target platform's (2.20 for 8.3.27,
 * 2.21 for 8.5), the compatibility mode that platform's version. Returns a
 * plan of three created files, or { error }. */
var MOBILE_FUNCTIONALITIES = [['Biometrics', 'true'], ['Location', 'false'], ['BackgroundLocation', 'false'],
    ['BluetoothPrinters', 'false'], ['WiFiPrinters', 'false'], ['Contacts', 'false'], ['Calendars', 'false'],
    ['PushNotifications', 'false'], ['LocalNotifications', 'false'], ['InAppPurchases', 'false'],
    ['PersonalComputerFileExchange', 'false'], ['Ads', 'false'], ['NumberDialing', 'false'], ['CallProcessing', 'false'],
    ['CallLog', 'false'], ['AutoSendSMS', 'false'], ['ReceiveSMS', 'false'], ['SMSLog', 'false'], ['Camera', 'false'],
    ['Microphone', 'false'], ['MusicLibrary', 'false'], ['PictureAndVideoLibraries', 'false'],
    ['AudioPlaybackAndVibration', 'false'], ['BackgroundAudioPlaybackAndVibration', 'false'], ['InstallPackages', 'false'],
    ['OSBackup', 'true'], ['ApplicationUsageStatistics', 'false'], ['BarcodeScanning', 'false'],
    ['BackgroundAudioRecording', 'false'], ['AllFilesAccess', 'false'], ['Videoconferences', 'false'], ['NFC', 'false'],
    ['DocumentScanning', 'false'], ['SpeechToText', 'false'], ['Geofences', 'false'], ['IncomingShareRequests', 'false'],
    ['AllIncomingShareRequestsTypesProcessing', 'false']];
var CONFIGURATION_CLASS_IDS = ['9cd510cd-abfc-11d4-9434-004095e12fc7', '9fcd25a0-4822-11d4-9414-008048da11f9',
    'e3687481-0a87-462c-a166-9f34594f9bba', '9de14907-ec23-4a07-96f0-85521cb6b53b', '51f2d5d8-ea4d-4064-8892-82951750031e',
    'e68182ea-4237-4383-967f-90c1e3370bc7', 'fb282519-d103-4dd3-bc12-cb271d631dfc'];

/* A new external data processor or report (epf-init / erf-init): its root
 * XML <Имя>.xml and the object module, for a report optionally the main data
 * composition schema. { root (the folder of the export), sep, kind:
 * 'ExternalDataProcessor' | 'ExternalReport', name, synonym, formatVersion,
 * withSchema } -> { files: [{ op: 'create', path, content }], open } or { error }. */
var EXTERNAL_CLASS_IDS = { ExternalDataProcessor: 'c3831ec8-d8d5-4f93-8a22-f9bfae07327f', ExternalReport: 'e41aff26-25cf-4bb6-b6c1-3f478a75f374' };
var EXTERNAL_MODULE = ['#Область ОписаниеПеременных', '', '#КонецОбласти', '', '#Область ПрограммныйИнтерфейс', '', '#КонецОбласти', '',
    '#Область СлужебныеПроцедурыИФункции', '', '#КонецОбласти'].join(CRLF);
var SCHEMA_NAME = 'ОсновнаяСхемаКомпоновкиДанных';

function createExternal(options) {
    options = options || {};
    var kind = options.kind === 'ExternalReport' ? 'ExternalReport' : 'ExternalDataProcessor';
    var name = String(options.name || '').trim();
    if (!IDENT.test(name)) return { error: 'Имя «' + name + '» не идентификатор: буквы, цифры и _, первой не цифра' };
    var version = String(options.formatVersion || '2.17');
    if (!formatRank(version)) return { error: 'Версия формата вида 2.20' };
    var rootDir = String(options.root || '').replace(/[\\\/]+$/, '');
    if (!rootDir) return { error: 'Не указан каталог' };
    var sep = options.sep || (rootDir.indexOf('\\') >= 0 ? '\\' : '/');
    var synonym = options.synonym != null && String(options.synonym) !== '' ? String(options.synonym) : name;
    var xmlns = formatRank(version) >= 221 ? XMLNS.replace(' xmlns:style=', PAL) : XMLNS;
    var report = kind === 'ExternalReport';
    var schema = report && options.withSchema;
    var L = ['<?xml version="1.0" encoding="UTF-8"?>', '<MetaDataObject ' + xmlns + ' version="' + version + '">',
        '\t<' + kind + ' uuid="' + uuid() + '">', '\t\t<InternalInfo>', '\t\t\t<xr:ContainedObject>',
        '\t\t\t\t<xr:ClassId>' + EXTERNAL_CLASS_IDS[kind] + '</xr:ClassId>', '\t\t\t\t<xr:ObjectId>' + uuid() + '</xr:ObjectId>',
        '\t\t\t</xr:ContainedObject>', '\t\t\t<xr:GeneratedType name="' + kind + 'Object.' + esc(name) + '" category="Object">',
        '\t\t\t\t<xr:TypeId>' + uuid() + '</xr:TypeId>', '\t\t\t\t<xr:ValueId>' + uuid() + '</xr:ValueId>', '\t\t\t</xr:GeneratedType>',
        '\t\t</InternalInfo>', '\t\t<Properties>', '\t\t\t<Name>' + esc(name) + '</Name>', '\t\t\t<Synonym>', '\t\t\t\t<v8:item>',
        '\t\t\t\t\t<v8:lang>ru</v8:lang>', '\t\t\t\t\t<v8:content>' + esc(synonym) + '</v8:content>', '\t\t\t\t</v8:item>',
        '\t\t\t</Synonym>', '\t\t\t<Comment/>', '\t\t\t<DefaultForm/>', '\t\t\t<AuxiliaryForm/>'];
    if (report) {
        L.push(schema ? '\t\t\t<MainDataCompositionSchema>ExternalReport.' + esc(name) + '.Template.' + SCHEMA_NAME + '</MainDataCompositionSchema>'
            : '\t\t\t<MainDataCompositionSchema/>');
        L.push('\t\t\t<DefaultSettingsForm/>', '\t\t\t<AuxiliarySettingsForm/>', '\t\t\t<DefaultVariantForm/>', '\t\t\t<VariantsStorage/>',
            '\t\t\t<SettingsStorage/>');
    }
    L.push('\t\t</Properties>');
    if (schema) L.push('\t\t<ChildObjects>', '\t\t\t<Template>' + SCHEMA_NAME + '</Template>', '\t\t</ChildObjects>');
    else L.push('\t\t<ChildObjects/>');
    L.push('\t</' + kind + '>', '</MetaDataObject>');
    var main = rootDir + sep + name + '.xml';
    var dir = rootDir + sep + name;
    var files = [{ op: 'create', path: main, content: L.join(CRLF) },
        { op: 'create', path: dir + sep + 'Ext' + sep + 'ObjectModule.bsl', content: EXTERNAL_MODULE }];
    if (schema) {
        files.push({ op: 'create', path: dir + sep + 'Templates' + sep + SCHEMA_NAME + '.xml', content: [
            '<?xml version="1.0" encoding="UTF-8"?>', '<MetaDataObject ' + xmlns + ' version="' + version + '">',
            '\t<Template uuid="' + uuid() + '">', '\t\t<Properties>', '\t\t\t<Name>' + SCHEMA_NAME + '</Name>', '\t\t\t<Synonym>',
            '\t\t\t\t<v8:item>', '\t\t\t\t\t<v8:lang>ru</v8:lang>', '\t\t\t\t\t<v8:content>Основная схема компоновки данных</v8:content>',
            '\t\t\t\t</v8:item>', '\t\t\t</Synonym>', '\t\t\t<Comment/>', '\t\t\t<TemplateType>DataCompositionSchema</TemplateType>',
            '\t\t</Properties>', '\t</Template>', '</MetaDataObject>'].join(CRLF) });
        files.push({ op: 'create', path: dir + sep + 'Templates' + sep + SCHEMA_NAME + sep + 'Ext' + sep + 'Template.xml', content: schemaDocument() });
    }
    return { files: files, open: main };
}


function createConfiguration(options) {
    options = options || {};
    var name = String(options.name || '').trim();
    if (!IDENT.test(name)) return { error: 'Имя конфигурации должно быть идентификатором' };
    var version = String(options.formatVersion || '2.17');
    var rank = formatRank(version);
    if (!rank) return { error: 'Версия формата вида 2.20' };
    var compat = String(options.compatibilityMode || 'Version8_3_24');
    var synonym = options.synonym != null && String(options.synonym) !== '' ? String(options.synonym) : name;
    var rootDir = String(options.root || '').replace(/[\\\/]+$/, '');
    if (!rootDir) return { error: 'Не указан каталог выгрузки' };
    var sep = options.sep || (rootDir.indexOf('\\') >= 0 ? '\\' : '/');
    var is221 = rank >= 221, is218 = rank >= 218;
    var xmlns = is221 ? XMLNS.replace(' xmlns:style=', PAL) : XMLNS;
    var mobile = MOBILE_FUNCTIONALITIES.slice();
    if (is218) mobile.push(['TextToSpeech', 'false']);
    var L = [];
    var x = function (s) { L.push(s); };
    x('<?xml version="1.0" encoding="UTF-8"?>');
    x('<MetaDataObject ' + xmlns + ' version="' + version + '">');
    x('\t<Configuration uuid="' + uuid() + '">');
    x('\t\t<InternalInfo>');
    CONFIGURATION_CLASS_IDS.forEach(function (id) {
        x('\t\t\t<xr:ContainedObject>');
        x('\t\t\t\t<xr:ClassId>' + id + '</xr:ClassId>');
        x('\t\t\t\t<xr:ObjectId>' + uuid() + '</xr:ObjectId>');
        x('\t\t\t</xr:ContainedObject>');
    });
    x('\t\t</InternalInfo>');
    x('\t\t<Properties>');
    x('\t\t\t<Name>' + esc(name) + '</Name>');
    x('\t\t\t<Synonym>');
    x('\t\t\t\t<v8:item>');
    x('\t\t\t\t\t<v8:lang>ru</v8:lang>');
    x('\t\t\t\t\t<v8:content>' + esc(synonym) + '</v8:content>');
    x('\t\t\t\t</v8:item>');
    x('\t\t\t</Synonym>');
    ['<Comment/>', '<NamePrefix/>', '<ConfigurationExtensionCompatibilityMode>' + compat + '</ConfigurationExtensionCompatibilityMode>',
        '<DefaultRunMode>ManagedApplication</DefaultRunMode>', '<UsePurposes>',
        '\t<v8:Value xsi:type="app:ApplicationUsePurpose">PlatformApplication</v8:Value>', '</UsePurposes>',
        '<ScriptVariant>Russian</ScriptVariant>', '<DefaultRoles/>',
        options.vendor ? '<Vendor>' + esc(options.vendor) + '</Vendor>' : '<Vendor/>',
        options.version ? '<Version>' + esc(options.version) + '</Version>' : '<Version/>',
        '<UpdateCatalogAddress/>', '<IncludeHelpInContents>false</IncludeHelpInContents>',
        '<UseManagedFormInOrdinaryApplication>false</UseManagedFormInOrdinaryApplication>',
        '<UseOrdinaryFormInManagedApplication>false</UseOrdinaryFormInManagedApplication>',
        '<AdditionalFullTextSearchDictionaries/>', '<CommonSettingsStorage/>', '<ReportsUserSettingsStorage/>',
        '<ReportsVariantsStorage/>', '<FormDataSettingsStorage/>', '<DynamicListsUserSettingsStorage/>', '<URLExternalDataStorage/>',
        '<Content/>', '<DefaultReportForm/>', '<DefaultReportVariantForm/>', '<DefaultReportSettingsForm/>',
        '<DefaultReportAppearanceTemplate/>', '<DefaultDynamicListSettingsForm/>', '<DefaultSearchForm/>',
        '<DefaultDataHistoryChangeHistoryForm/>', '<DefaultDataHistoryVersionDataForm/>',
        '<DefaultDataHistoryVersionDifferencesForm/>', '<DefaultCollaborationSystemUsersChoiceForm/>'
    ].forEach(function (s) { x('\t\t\t' + s); });
    if (is221) {
        ['<AuxiliaryReportForm/>', '<AuxiliaryReportVariantForm/>', '<AuxiliaryReportSettingsForm/>',
            '<AuxiliaryDynamicListSettingsForm/>', '<AuxiliaryDataHistoryChangeHistoryForm/>',
            '<AuxiliaryDataHistoryVersionDataForm/>', '<AuxiliaryDataHistoryVersionDifferencesForm/>',
            '<AuxiliaryCollaborationSystemUsersChoiceForm/>'].forEach(function (s) { x('\t\t\t' + s); });
    }
    x('\t\t\t<RequiredMobileApplicationPermissions/>');
    x('\t\t\t<UsedMobileApplicationFunctionalities>');
    mobile.forEach(function (f) {
        x('\t\t\t\t<app:functionality>');
        x('\t\t\t\t\t<app:functionality>' + f[0] + '</app:functionality>');
        x('\t\t\t\t\t<app:use>' + f[1] + '</app:use>');
        x('\t\t\t\t</app:functionality>');
    });
    x('\t\t\t</UsedMobileApplicationFunctionalities>');
    x('\t\t\t<StandaloneConfigurationRestrictionRoles/>');
    x('\t\t\t<MobileApplicationURLs/>');
    x('\t\t\t<AllowedIncomingShareRequestTypes/>');
    if (is221) {
        x('\t\t\t<MainClientApplicationWindowInterfaceVariant>NavigationLeft</MainClientApplicationWindowInterfaceVariant>');
        x('\t\t\t<ClientApplicationTheme>Auto</ClientApplicationTheme>');
    }
    x('\t\t\t<MainClientApplicationWindowMode>Normal</MainClientApplicationWindowMode>');
    if (is221) x('\t\t\t<ClientApplicationWindowsOpenVariant>OpenDataInDialogs</ClientApplicationWindowsOpenVariant>');
    x('\t\t\t<DefaultInterface/>');
    if (is221) { x('\t\t\t<Caption/>'); x('\t\t\t<ShortCaption/>'); }
    ['<DefaultStyle/>', '<DefaultLanguage>Language.Русский</DefaultLanguage>', '<BriefInformation/>', '<DetailedInformation/>',
        '<Copyright/>', '<VendorInformationAddress/>', '<ConfigurationInformationAddress/>',
        '<DataLockControlMode>Managed</DataLockControlMode>', '<ObjectAutonumerationMode>NotAutoFree</ObjectAutonumerationMode>',
        '<ModalityUseMode>DontUse</ModalityUseMode>',
        '<SynchronousPlatformExtensionAndAddInCallUseMode>DontUse</SynchronousPlatformExtensionAndAddInCallUseMode>',
        '<InterfaceCompatibilityMode>TaxiEnableVersion8_2</InterfaceCompatibilityMode>'].forEach(function (s) { x('\t\t\t' + s); });
    if (is221) x('\t\t\t<Version85InterfaceMigrationMode>DontUse</Version85InterfaceMigrationMode>');
    x('\t\t\t<DatabaseTablespacesUseMode>DontUse</DatabaseTablespacesUseMode>');
    if (rank >= 222) x('\t\t\t<DynamicDataRestructuringUseMode>Use</DynamicDataRestructuringUseMode>');
    x('\t\t\t<CompatibilityMode>' + compat + '</CompatibilityMode>');
    x('\t\t\t<DefaultConstantsForm/>');
    x('\t\t</Properties>');
    x('\t\t<ChildObjects>');
    x('\t\t\t<Language>Русский</Language>');
    x('\t\t</ChildObjects>');
    x('\t</Configuration>');
    x('</MetaDataObject>');
    var language = ['<?xml version="1.0" encoding="UTF-8"?>', '<MetaDataObject ' + xmlns + ' version="' + version + '">',
        '\t<Language uuid="' + uuid() + '">', '\t\t<Properties>', '\t\t\t<Name>Русский</Name>', '\t\t\t<Synonym>',
        '\t\t\t\t<v8:item>', '\t\t\t\t\t<v8:lang>ru</v8:lang>', '\t\t\t\t\t<v8:content>Русский</v8:content>', '\t\t\t\t</v8:item>',
        '\t\t\t</Synonym>', '\t\t\t<Comment/>', '\t\t\t<LanguageCode>ru</LanguageCode>', '\t\t</Properties>', '\t</Language>',
        '</MetaDataObject>'];
    var panels = ['<?xml version="1.0" encoding="UTF-8"?>',
        '<ClientApplicationInterface xmlns="http://v8.1c.ru/8.2/managed-application/core" xmlns:xs="http://www.w3.org/2001/XMLSchema" '
            + 'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="InterfaceLayouter">',
        '\t<top>', '\t\t<panel id="' + uuid() + '">', '\t\t\t<uuid>cbab57f2-a0f3-4f0a-89ea-4cb19570ab75</uuid>', '\t\t</panel>', '\t</top>',
        '\t<left>', '\t\t<panel id="' + uuid() + '">', '\t\t\t<uuid>b553047f-c9aa-4157-978d-448ecad24248</uuid>', '\t\t</panel>', '\t</left>',
        '\t<panelDef id="b553047f-c9aa-4157-978d-448ecad24248"/>', '\t<panelDef id="13322b22-3960-4d68-93a6-fe2dd7f28ca3"/>',
        '\t<panelDef id="c933ac92-92cd-459d-81cc-e0c8a83ced99"/>', '\t<panelDef id="cbab57f2-a0f3-4f0a-89ea-4cb19570ab75"/>',
        '\t<panelDef id="b2735bd3-d822-4430-ba59-c9e869693b24"/>', '</ClientApplicationInterface>'];
    var configuration = rootDir + sep + 'Configuration.xml';
    return { files: [
        { op: 'create', path: configuration, content: L.join(CRLF) },
        { op: 'create', path: rootDir + sep + 'Languages' + sep + 'Русский.xml', content: language.join(CRLF) },
        { op: 'create', path: rootDir + sep + 'Ext' + sep + 'ClientApplicationInterface.xml', content: panels.join(CRLF) }
    ], open: configuration };
}

function fileBaseConfiguration() {
    var plan = createConfiguration({ root: 'source', name: 'ПустаяБаза' });
    var role = descriptor('Role', 'ПолныеПрава', 'Полные права', '2.17');
    return {
        configuration: plan.files[0].content.replace('\t\t</ChildObjects>', '\t\t\t<Role>ПолныеПрава</Role>' + CRLF + '\t\t</ChildObjects>'),
        language: plan.files[1].content,
        roleXml: role.text,
        rights: '<?xml version="1.0" encoding="UTF-8"?>' + CRLF
            + '<Rights xmlns="http://v8.1c.ru/8.2/roles" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="Rights" version="2.17">' + CRLF
            + '\t<setForNewObjects>true</setForNewObjects>' + CRLF
            + '\t<setForAttributesByDefault>true</setForAttributesByDefault>' + CRLF
            + '\t<independentRightsOfChildObjects>false</independentRightsOfChildObjects>' + CRLF
            + '</Rights>'
    };
}

/* A standalone DCS document; the external report plan uses the same generator. */
function schemaDocument(){return [
    '<?xml version="1.0" encoding="UTF-8"?>', '<DataCompositionSchema xmlns="http://v8.1c.ru/8.1/data-composition-system/schema"',
    '\t\txmlns:dcscom="http://v8.1c.ru/8.1/data-composition-system/common"', '\t\txmlns:dcscor="http://v8.1c.ru/8.1/data-composition-system/core"',
    '\t\txmlns:dcsset="http://v8.1c.ru/8.1/data-composition-system/settings"', '\t\txmlns:v8="http://v8.1c.ru/8.1/data/core"',
    '\t\txmlns:v8ui="http://v8.1c.ru/8.1/data/ui"', '\t\txmlns:xs="http://www.w3.org/2001/XMLSchema"',
    '\t\txmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">', '\t<dataSource>', '\t\t<name>ИсточникДанных1</name>',
    '\t\t<dataSourceType>Local</dataSourceType>', '\t</dataSource>', '</DataCompositionSchema>'].join(CRLF);}

root.MetadataCreate = {
    createSchema: schemaDocument,
    kinds: kinds,
    formatOf: formatOf,
    allowsKind: allowsKind,
    createConfiguration: createConfiguration,
    fileBaseConfiguration: fileBaseConfiguration,
    createExternal: createExternal,
    createObject: createObject,
    createExternalChild: createExternalChild,
    createRecalculation: createRecalculation,
    descriptor: function (kind, name, options) {
        options = options || {};
        var made = descriptor(kind, name, options.synonym !== undefined ? options.synonym : splitCamelCase(name),
            options.version || '2.17');
        return made.error ? made : { text: made.text };
    },
    register: register,
    existingNames: existingNames,
    splitCamelCase: splitCamelCase,
    CHILD_OBJECT_TYPES: CHILD_OBJECT_TYPES
};
if (typeof module === 'object' && module && module.exports) module.exports = root.MetadataCreate;

})(typeof window !== 'undefined' ? window : globalThis);
