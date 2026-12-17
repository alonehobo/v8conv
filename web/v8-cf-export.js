/* A configuration or an extension (.cf/.cfe) as the Designer's XML export,
 * read from the file itself: no platform, no Configurator. Containers are
 * web/v8-container.js, forms web/v8-form-export.js, the brace format and the
 * small pieces web/v8-export.js. Where every property of a descriptor lives in
 * its record is not written here: web/v8-cf-rules.js holds it, learned from
 * pairs of files and ibcmd's exports of them (artifacts/own-cf), per export
 * format (8.3.27: 2.20, 8.5: 2.21), kind and record shape. What a rule does
 * not cover is reported in `notes`, never guessed.
 *
 * unpackConfiguration(source, opts) → Promise of { name, kind, format, files:
 * { relative path: string | Uint8Array }, notes }. `source` gives the
 * payload's streams: { names(), has(name), load(name) → Promise of inflated
 * bytes }; `sourceOf(container, inflateRaw)` makes one of a V8Container.
 * opts: { format: '83' | '85' | '854' (by the file when absent), onProgress(done, all),
 *         prepareParent(format, formNames): optional parent index for the selected format and forms } */
(function (root) {
'use strict';

var X = root.V8Export || (typeof require === 'function' ? require('./v8-export.js') : null);
var FX = root.V8FormExport || (typeof require === 'function' ? require('./v8-form-export.js') : null);
var COVERAGE = root.V8CellCoverage || (typeof require === 'function' ? require('./v8-cell-coverage.js') : {});
function rules() { return fixFormatRules(root.V8CfRules || (typeof require === 'function' ? require('./v8-cf-rules.js') : null)); }
function webSocketClientRules(R) {
    R.classes['a7641777-7813-45c6-96ef-9d51587a6ac6'] = 'WebSocketClient';
    R.dirs.WebSocketClient = 'WebSocketClients';
    function flag(tag, path) {
        return { path: path, conv: 'map', map: { '0': '<' + tag + '>false</' + tag + '>', '1': '<' + tag + '>true</' + tag + '>' } };
    }
    var props = {
        Name: { path: '.1.1.2', conv: 'str' }, Synonym: { path: '.1.1.3', conv: 'loc' }, Comment: { path: '.1.1.4', conv: 'str' },
        Predefined: flag('Predefined', '.1.2'), AutoConnect: flag('AutoConnect', '.1.10'),
        ServerURL: { path: '.1.3', conv: 'str' }, User: { path: '.1.4', conv: 'str' }, Password: { path: '.1.5', conv: 'str' },
        Headers: { path: '.1.6', conv: 'webSocketHeaders' }, UseOSProxy: flag('UseOSProxy', '.1.7'),
        UseOSAuthentication: flag('UseOSAuthentication', '.1.8'), Timeout: { path: '.1.9', conv: 'lit' }
    };
    ['83', '85'].forEach(function (format) {
        R.kinds[format].WebSocketClient = { '0/11': { props: props, order: Object.keys(props), internal: '-', childFrame: 'none', children: [] } };
        Object.values(R.kinds[format].Configuration).forEach(function (config) {
            var children = config.children;
            if (!children || children.includes('WebSocketClient')) return;
            var pos = children.indexOf('EventSubscription');
            children.splice(pos < 0 ? children.length : pos, 0, 'WebSocketClient');
        });
    });
}
function queueRules(R) {
    R.classes['c2d63c52-1e2e-45af-bb2d-490d6cf869bf'] = 'Queue';
    R.dirs.Queue = 'Queues';
    R.memberTags.Queue = { 'a6920727-2081-4d6f-a541-898249e20e25': 'Attribute', 'ea726175-fe9a-463c-a451-c28de8399970': 'Dimension' };
    R.modules.Queue = [['.1', 'ManagerModule.bsl']];
    function props(path) {
        return {
            Name: { path: path + '.2', conv: 'str' }, Synonym: { path: path + '.3', conv: 'loc' },
            Comment: { path: path + '.4', conv: 'str' }
        };
    }
    function flag(tag, path) {
        return { path: path, conv: 'map', map: { '0': '<' + tag + '>false</' + tag + '>', '1': '<' + tag + '>true</' + tag + '>' } };
    }
    var queue = Object.assign(props('.1.5'), {
        Transactioned: flag('Transactioned', '.1.6'),
        ProcessingPortionSize: { path: '.1.7', conv: 'lit' },
        AutoProcessing: flag('AutoProcessing', '.1.8')
    });
    var member = Object.assign(props('.0.1.1'), { Type: { path: '.0.1.2', conv: 'type' } });
    var internal = [
        '<InternalInfo>',
        '<xr:GeneratedType name="QueueMessage.{name}" category="Record">',
        '<xr:TypeId>{@.1.1}</xr:TypeId>', '<xr:ValueId>{@.1.2}</xr:ValueId>', '</xr:GeneratedType>',
        '<xr:GeneratedType name="QueueManager.{name}" category="Manager">',
        '<xr:TypeId>{@.1.3}</xr:TypeId>', '<xr:ValueId>{@.1.4}</xr:ValueId>', '</xr:GeneratedType>',
        '</InternalInfo>'
    ].join('\n');
    var kinds = R.kinds['85'];
    kinds.Queue = { '0/9': { props: queue, order: Object.keys(queue), internal: internal, childFrame: 'empty', children: ['Dimension', 'Attribute'] } };
    ['Dimension', 'Attribute'].forEach(function (tag) {
        kinds['Queue/' + tag] = { '0/2>2/3': { props: member, order: Object.keys(member), internal: '-', childFrame: 'none', children: [] } };
    });
    Object.values(kinds.Configuration).forEach(function (config) {
        if (!config.children || config.children.includes('Queue')) return;
        var pos = config.children.indexOf('CommonCommand');
        config.children.splice(pos < 0 ? config.children.length : pos, 0, 'Queue');
    });
}
function externalDataRules(R) {
    R.classes['5274d9fc-9c3a-4a71-8f5e-a0db8ab23de5'] = 'ExternalDataSource';
    R.memberTags.ExternalDataSource = { 'e3403acd-1c95-421b-87e4-4dfa29d38b52': 'Table',
        '2bb208ca-e441-4023-9ab9-32a7807a85d0': 'Cube',
        'a98a108a-49a0-4dcf-bfd0-aa4b89eeb3f5': 'Function' };
    R.memberTags.Table = { 'c7075688-01c1-41ba-bd1c-1023c8189079': 'Field', '3daea016-69b7-4ed4-9453-127911372fe6': 'Template',
        '17816ebc-4068-496e-adc4-8879945a832f': 'Form', '5bb6f09e-5d80-41f6-8070-9faa4d15b69b': 'Command' };
    R.modules.Table = [['.1', 'ManagerModule.bsl'], ['.2', 'ObjectModule.bsl'], ['.3', 'RecordSetModule.bsl']];
    R.memberTags.Cube = { '631411f3-8c65-4066-a78f-57a72e015c1c': 'DimensionTable',
        '7374aaf6-fe8c-4bba-8574-2075a293f0b6': 'Dimension', 'cead2290-2080-4077-a57b-73051d618683': 'Resource',
        '3daea016-69b7-4ed4-9453-127911372fe6': 'Template',
        '3448e506-5add-4fce-a604-7305466b2d8e': 'Form', '4ee40ec7-3469-439f-adb4-aa26ce2d3ec3': 'Command' };
    R.memberTags.DimensionTable = { 'c7075688-01c1-41ba-bd1c-1023c8189079': 'Field', '3daea016-69b7-4ed4-9453-127911372fe6': 'Template',
        '2367cec0-5648-49d7-95f0-76d387653517': 'Form', '8352a2a3-943d-43a2-95d9-1c592b1d337d': 'Command' };
    R.modules.Cube = [['.1', 'ManagerModule.bsl'], ['.2', 'RecordSetModule.bsl']];
    R.modules.Recalculation = [['.0', 'RecordSetModule.bsl']];
    R.modules.DimensionTable = [['.1', 'ManagerModule.bsl'], ['.2', 'ObjectModule.bsl']];
    R.memberDirs.Table = 'Tables';
    R.memberDirs.Cube = 'Cubes';
    R.memberDirs.DimensionTable = 'DimensionTables';
    function types(prefix, names, positions, qualified) {
        return ['<InternalInfo>'].concat(names.flatMap(function (name, i) {
            var at = positions[i];
            var type = name === 'DimensionTables' ? 'DimensionsTablesManager' : name;
            /* a table's record and record set are the source's in the old modes: ExternalDataSourceRecord, but ExternalDataSourceTableRecordKey */
            var family = prefix === 'ExternalDataSourceTable' && /^Record(?:Set)?$/.test(name) ? 'ExternalDataSource' : prefix;
            return ['<xr:GeneratedType name="' + family + type + (qualified ? '.{owner}.{name}' : '.{name}') + '" category="' + name + '">',
                '<xr:TypeId>{@.1.' + at + '}</xr:TypeId>', '<xr:ValueId>{@.1.' + (at + 1) + '}</xr:ValueId>', '</xr:GeneratedType>'];
        }), ['</InternalInfo>']).join('\n');
    }
    function props(namePath, specs) {
        var all = [['Name', namePath + '.2', 'str'], ['Synonym', namePath + '.3', 'loc'], ['Comment', namePath + '.4', 'str']].concat(specs);
        return Object.fromEntries(all.map(function (spec) {
            var tag = spec[0], path = spec[1], conv = spec[2];
            return [tag, Array.isArray(conv) ? { path: path, conv: 'map', map: Object.fromEntries(conv.map(function (v, i) {
                return [String(i), '<' + tag + '>' + v + '</' + tag + '>'];
            })) } : { path: path, conv: conv }];
        }));
    }
    function adoptable(properties, checked) {
        // Native adopted descriptors leave the base properties out of their XML.
        var own = { path: '@belong', present: ['0'] };
        function visibility(tag) {
            var check = checked && checked[tag];
            return check ? { path: '@belong', present: ['0'], adopted: {
                path: '@ps:' + (Array.isArray(check) ? check[0] : check), present: Array.isArray(check) ? check.slice(1) : ['2'] } } : own;
        }
        var frame = {
            ObjectBelonging: { path: '@belong', conv: 'map', map: { 1: '<ObjectBelonging>Adopted</ObjectBelonging>' },
                presence: { path: '@belong', present: ['1'] } },
            Name: properties.Name,
            Synonym: Object.assign({}, properties.Synonym, { presence: visibility('Synonym') }),
            Comment: properties.Comment,
            ExtendedConfigurationObject: { path: '@eco', conv: 'ref',
                presence: { path: '@ps:9595ddd6-e72c-47ad-a156-672db811628c', present: ['2'] } }
        };
        Object.keys(properties).forEach(function (tag) {
            if (Object.hasOwn(frame, tag)) return;
            frame[tag] = Object.assign({}, properties[tag], { presence: visibility(tag) });
        });
        return frame;
    }
    var flag = ['false', 'true'], lock = ['Automatic', 'Managed', 'AutomaticAndManaged'];
    // An adopted descriptor writes localized overrides as extension-owned properties.
    var presentations = {
        Synonym: ['cf4abea3-37b2-11d4-940f-008048da11f9', '3'],
        ObjectPresentation: ['d79e10d1-ebb6-46c3-a053-55c3b7248b7e', '3'],
        ExtendedObjectPresentation: ['3613fe2b-442b-4723-a0dd-4bad030dcfa5', '3'],
        RecordPresentation: ['b2f35c4e-8ffd-4e78-bb87-f7a7f14916e3', '3'],
        ExtendedRecordPresentation: ['efb47759-ee9f-4a50-b774-e4722073df6e', '3'],
        ListPresentation: ['b894dce6-9f10-45d6-958f-45993525a044', '3'],
        ExtendedListPresentation: ['97f5ad64-29e4-410f-8ead-ec0dd5c5e58d', '3'],
        Explanation: ['719346a1-02d5-4311-a141-4d22470a7ac3', '3']
    };
    var source = adoptable(props('.1.1.1', [['DataLockControlMode', '.1.9', lock]]), { Synonym: presentations.Synonym });
    var table = props('.1.1.1', [
        ['TableType', '.1.43', ['Table', 'Expression']], ['NameInDataSource', '.1.17', 'str'], ['ExpressionInDataSource', '.1.44.1', 'str'],
        ['TableDataType', '.1.16', ['ObjectData', 'NonobjectData']], ['KeyFields', '.1.18', 'fields'],
        ['PresentationField', '.1.19', 'ref'], ['ParentField', '.1.38', 'ref'], ['UnfilledParentValue', '.1.39', 'fill'],
        ['Characteristics', '.1.32', 'characteristics'],
        ['UseStandardCommands', '.1.21', flag], ['QuickChoice', '.1.20', flag], ['InputByString', '.1.33.1', 'fields'],
        ['CreateOnInput', '.1.40', ['Auto', 'DontUse', 'Use']],
        ['SearchStringModeOnInputByString', '.1.41.0', ['Begin', 'AnyPart']],
        ['ChoiceDataGetModeOnInputByString', '.1.41.2', ['Directly', 'Background']], ['ChoiceHistoryOnInput', '.1.42', ['Auto', 'DontUse']],
        ['DefaultObjectForm', '.1.26', 'ref'], ['DefaultRecordForm', '.1.25', 'ref'], ['DefaultListForm', '.1.24', 'ref'], ['DefaultChoiceForm', '.1.23', 'ref'],
        ['ObjectPresentation', '.1.34', 'loc'], ['ExtendedObjectPresentation', '.1.35', 'loc'],
        ['RecordPresentation', '.1.27', 'loc'], ['ExtendedRecordPresentation', '.1.28', 'loc'], ['ListPresentation', '.1.29', 'loc'],
        ['ExtendedListPresentation', '.1.30', 'loc'], ['Explanation', '.1.31', 'loc'],
        ['IncludeHelpInContents', '.1.22', flag], ['ReadOnly', '.1.45', flag],
        ['TransactionsIsolationLevel', '.1.46', ['Auto', 'ReadUncommitted', 'ReadCommitted', 'RepeatableRead', 'Serializable']],
        ['DataVersionField', '.1.47', 'ref'], ['EditType', '.1.48', ['InList', 'InDialog', 'BothWays']],
        ['BasedOn', '.1.49', 'mdrefs'], ['DataLockFields', '.1.50.1', 'fields'], ['DataLockControlMode', '.1.51', lock]
    ]);
    table.SearchStringModeOnInputByString.map = { 1: '<SearchStringModeOnInputByString>Begin</SearchStringModeOnInputByString>',
        2: '<SearchStringModeOnInputByString>AnyPart</SearchStringModeOnInputByString>' };
    var field = props('.0.1.1.1', [
        ['Type', '.0.1.1.2', 'type'], ['PasswordMode', '.0.1.2', flag], ['Format', '.0.1.3', 'loc'], ['EditFormat', '.0.1.18', 'loc'],
        ['ToolTip', '.0.1.4', 'loc'], ['MarkNegatives', '.0.1.5', flag], ['Mask', '.0.1.6', 'str'], ['MultiLine', '.0.1.7', flag],
        ['ExtendedEdit', '.0.1.17', flag], ['MinValue', '.0.1.8', 'fill'], ['MaxValue', '.0.1.9', 'fill'],
        ['FillFromFillingValue', '.0.1.20', flag], ['FillValue', '.0.1.19', 'value'], ['FillChecking', '.0.1.13', ['DontCheck', 'ShowError']],
        ['ChoiceParameterLinks', '.0.1.14', 'linksStd'], ['ChoiceParameters', '.0.1.16', 'params'], ['QuickChoice', '.0.1.12', ['DontUse', 'Use', 'Auto']],
        ['CreateOnInput', '.0.1.21', ['Auto', 'DontUse', 'Use']], ['ChoiceHistoryOnInput', '.0.1.22', ['Auto', 'DontUse']],
        ['ChoiceForm', '.0.1.11', 'ref'], ['NameInDataSource', '.0.2', 'str'], ['ReadOnly', '.0.3', flag], ['AllowNull', '.0.4', flag]
    ]);
    var externalFunction = props('.0.1.1.1', [
        ['ReturnValue', '.0.2', flag], ['Type', '.0.1.1.2', 'type'], ['ExpressionInDataSource', '.0.3.1', 'str']
    ]);
    var cube = props('.1.1.1', [
        ['NameInDataSource', '.1.14', 'str'], ['Characteristics', '.1.24', 'characteristics'],
        ['UseStandardCommands', '.1.15', flag], ['DefaultRecordForm', '.1.18', 'ref'], ['DefaultListForm', '.1.17', 'ref'],
        ['RecordPresentation', '.1.19', 'loc'], ['ExtendedRecordPresentation', '.1.20', 'loc'],
        ['ListPresentation', '.1.21', 'loc'], ['ExtendedListPresentation', '.1.22', 'loc'],
        ['Explanation', '.1.23', 'loc'], ['IncludeHelpInContents', '.1.16', flag]
    ]);
    var dimensionTable = props('.1.1.1', [
        ['NameInDataSource', '.1.13', 'str'], ['PresentationField', '.1.15', 'ref'],
        ['HierarchyNameInDataSource', '.1.26', 'str'], ['LevelNumber', '.1.27', 'lit'], ['Hierarchical', '.1.30', flag],
        ['UnfilledParentValue', '.1.29', 'fill'], ['UseStandardCommands', '.1.17', flag], ['QuickChoice', '.1.16', flag],
        ['DefaultObjectForm', '.1.12', 'ref'], ['DefaultListForm', '.1.11', 'ref'], ['DefaultChoiceForm', '.1.10', 'ref'],
        ['ObjectPresentation', '.1.20', 'loc'], ['ExtendedObjectPresentation', '.1.21', 'loc'],
        ['ListPresentation', '.1.18', 'loc'], ['ExtendedListPresentation', '.1.19', 'loc'],
        ['Explanation', '.1.23', 'loc'], ['IncludeHelpInContents', '.1.24', flag]
    ]);
    // Explicit default forms are extended properties, including an empty form reference.
    var defaultObjectForm = ['b69601f3-4cf6-11d4-9415-008048da11f9', '3'];
    var defaultRecordForm = ['eb69bd85-1628-4846-8279-fade997cbcde', '3'];
    var defaultListForm = ['b69601f5-4cf6-11d4-9415-008048da11f9', '3'];
    var defaultChoiceForm = ['b69601f6-4cf6-11d4-9415-008048da11f9', '3'];
    table = adoptable(table, Object.assign({}, presentations, { NameInDataSource: '80d8c15a-41c3-4ce7-bfb3-4f1aede2649b',
        TableDataType: '14c0a585-f30b-428b-8ed3-9c6563826997', KeyFields: '9a526d8b-ceb4-41b6-89cd-83ae835d870b',
        TableType: '4b8645b1-82ab-4b77-bdd2-47705b455eca', ExpressionInDataSource: 'e17188af-805e-4eb5-8a77-b5b296a79007',
        PresentationField: 'b5937463-8629-4b26-b4ee-7914d9ac1d82', ReadOnly: 'a57d5e9c-3d4d-4824-a8e0-168f2137385f',
        DefaultObjectForm: defaultObjectForm, DefaultRecordForm: defaultRecordForm,
        DefaultListForm: defaultListForm, DefaultChoiceForm: defaultChoiceForm }));
    cube = adoptable(cube, Object.assign({}, presentations, { NameInDataSource: '9f862ca1-da81-44f0-bd9e-b945fb90349d',
        DefaultRecordForm: defaultRecordForm, DefaultListForm: defaultListForm }));
    dimensionTable = adoptable(dimensionTable, Object.assign({}, presentations, { NameInDataSource: '8d13725e-bf6f-4cee-9add-cc60ed338079',
        PresentationField: '489424a7-3c35-4603-b7ab-db2f0d94b108', DefaultObjectForm: defaultObjectForm,
        DefaultListForm: defaultListForm, DefaultChoiceForm: defaultChoiceForm }));
    var dimension = {};
    Object.keys(field).slice(0, Object.keys(field).indexOf('NameInDataSource')).forEach(function (tag) {
        if (tag === 'ChoiceParameterLinks') dimension.ChoiceFoldersAndItems =
            props('.0.1.1.1', [['ChoiceFoldersAndItems', '.0.1.10', ['Items', 'Folders', 'FoldersAndItems']]]).ChoiceFoldersAndItems;
        if (tag !== 'ChoiceHistoryOnInput' && tag !== 'ChoiceForm') dimension[tag] = field[tag];
    });
    dimension.ChoiceForm = field.ChoiceForm;
    dimension.LinkByType = { path: '.0.1.15', conv: 'linkType' };
    dimension.ChoiceHistoryOnInput = field.ChoiceHistoryOnInput;
    var resource = Object.fromEntries(['Name', 'Synonym', 'Comment', 'Type', 'PasswordMode', 'Format', 'EditFormat', 'ToolTip',
        'MarkNegatives', 'Mask', 'MultiLine', 'ChoiceParameterLinks', 'ChoiceParameters', 'QuickChoice', 'ChoiceForm',
        'ExtendedEdit', 'NameInDataSource'].map(function (tag) { return [tag, field[tag]]; }));
    var fieldTypeState = 'b1053250-abe6-11d4-9434-004095e12fc7';
    field = adoptable(field, { Type: fieldTypeState, NameInDataSource: '11490fb7-6ac9-4045-bb2f-0d32ba506d9e',
        ReadOnly: '9ca892ac-d677-4705-b723-51e8fc422545', AllowNull: '32ed47af-caf6-46db-b4a1-f2654a02bf52' });
    dimension = adoptable(dimension, { Type: fieldTypeState });
    resource = adoptable(resource, { Type: fieldTypeState, NameInDataSource: '8e4b201d-2411-4536-b40d-62d7d4028cde' });
    externalFunction = adoptable(externalFunction, { Type: [fieldTypeState, '3'], ReturnValue: '1a732a15-aa56-46ed-a102-352eb30cd90c',
        ExpressionInDataSource: 'e02e90ab-b2ad-45c6-9025-907785e83212' });
    ['83', '85'].forEach(function (format) {
        var kinds = R.kinds[format];
        ['Table/Field', 'DimensionTable/Field', 'ExternalDataSource/Function', 'Cube/Dimension', 'Cube/Resource'].forEach(function (kind) {
            R.pstate.frames[format + ':cfe:' + kind] = { b1true: 'empty' };
        });
        kinds.ExternalDataSource = { '2/10>0/2': { order: Object.keys(source), props: source, children: ['Table', 'Cube', 'Function'],
            internal: types('ExternalDataSource', ['Manager', 'TablesManager', 'CubesManager'], [2, 4, 6]) } };
        kinds.Table = { '11/52>0/2': { order: Object.keys(table), props: table, children: ['Field', 'Form', 'Command', 'Template'],
            internal: types('ExternalDataSourceTable', ['Manager', 'Object', 'Ref', 'List', 'Record', 'RecordSet', 'RecordKey', 'RecordManager'],
                [2, 10, 12, 14, 6, 4, 8, 36], true) } };
        kinds['Table/Field'] = { '1/5>27/23>2/3': { order: Object.keys(field), props: field, childFrame: 'none' } };
        kinds['ExternalDataSource/Function'] = { '0/4>27/23>2/3': {
            order: Object.keys(externalFunction), props: externalFunction, childFrame: 'none'
        } };
        kinds.Cube = { '0/27>0/2': { order: Object.keys(cube), props: cube,
            children: ['DimensionTable', 'Dimension', 'Resource', 'Form', 'Command', 'Template'],
            internal: types('ExternalDataSourceCube', ['Manager', 'List', 'RecordSet', 'Record', 'RecordKey', 'RecordManager', 'DimensionTables'],
                [2, 10, 4, 6, 8, 25, 12], true) } };
        kinds.DimensionTable = { '0/33>0/2': { order: Object.keys(dimensionTable), props: dimensionTable,
            children: ['Field', 'Form', 'Command', 'Template'], childFrame: 'empty',
            internal: types('ExternalDataSourceCubeDimensionTable', ['Manager', 'Object', 'Ref', 'List'], [2, 4, 6, 8], true) } };
        kinds['DimensionTable/Field'] = kinds['Table/Field'];
        var commandKinds = Object.assign({}, kinds['Document/Command']);
        var adoptedCommandShape = '0/2>0/4>1/3>9/13';
        var command = commandKinds[adoptedCommandShape];
        if (command) {
            var group = Object.assign({}, command.props.Group, { presence: { path: '@belong', present: ['0'],
                adopted: { path: '@ps:482411f7-457f-4889-a7c9-9adbfb1c7bd4', present: ['2'] } } });
            commandKinds[adoptedCommandShape] = Object.assign({}, command, { props: Object.assign({}, command.props, { Group: group }) });
        }
        ['Table/Command', 'Cube/Command', 'DimensionTable/Command'].forEach(function (kind) {
            kinds[kind] = commandKinds;
            R.pstate.frames[format + ':cfe:' + kind] = { b1true: 'empty' };
        });
        kinds['Cube/Dimension'] = { '27/2>27/23>2/3': { order: Object.keys(dimension), props: dimension, childFrame: 'none' } };
        kinds['Cube/Resource'] = { '0/3>27/23>2/3': { order: Object.keys(resource), props: resource, childFrame: 'none' } };
        Object.values(kinds.Configuration).forEach(function (config) {
            if (config.children && !config.children.includes('ExternalDataSource')) {
                var pos = config.children.indexOf('IntegrationService');
                config.children.splice(pos < 0 ? config.children.length : pos, 0, 'ExternalDataSource');
            }
        });
    });
}
/* a shape learned where the format, the edit format and the mask were all empty put them in one cell; the attribute block 27 keeps
 * Format in cell 3, Mask in 6 and EditFormat in 18 (23 shapes learned apart; БСП Календари.ВремяНачала: ДФ=ЧЧ:мм lost on packing) */
var COMMAND_GROUP_STATE = '@ps:482411f7-457f-4889-a7c9-9adbfb1c7bd4';
var COMMAND_PARAMETER_TYPE_PROPERTY = '7d14f63a-87e8-4188-a28b-02da93f6bcbd';
var SUBSCRIPTION_SOURCE_PROPERTY = '41721fe8-6dcb-4585-9ec2-5577d430cf6b';

function fixFormatRules(R) {
    if (!R || R.__formatFixed) return R;
    R.__formatFixed = true;
    externalDataRules(R);
    webSocketClientRules(R);
    queueRules(R);
    if (R.pstate) {
        Object.assign(R.pstate.names.Constant ||= {}, {
            '3e58c91f-9aaa-4f42-8999-4baf33907b75': 'ValueManagerModule',
            'd1b64a2c-8078-4982-8190-8f81aefda192': 'ManagerModule'
        });
        R.pstate.order.Constant = ['ValueManagerModule', 'ManagerModule'];
        (R.pstate.names.Configuration ||= {})['3035a9db-d6b2-450e-8b22-4430577f8dab'] = 'Logo';
        R.pstate.order.Configuration = ['ManagedApplicationModule', 'SessionModule', 'OrdinaryApplicationModule',
            'ExternalConnectionModule', 'CommandInterface', 'MainSectionCommandInterface', 'Logo'];
        // The property ids are the same for every kind; the learned names miss these two charts.
        ['ChartOfAccounts', 'ChartOfCalculationTypes'].forEach(function (kind) {
            Object.assign(R.pstate.names[kind] ||= {}, {
                'f440939a-f130-413b-9c9a-2b18c4af69c6': 'Predefined',
                'a637f77f-3840-441d-a1c3-699c8c5cb7e0': 'ObjectModule',
                'd1b64a2c-8078-4982-8190-8f81aefda192': 'ManagerModule'
            });
            R.pstate.order[kind] ||= ['Predefined', 'ObjectModule', 'ManagerModule'];
        });
    }
    // Shapes learned from adopted objects only: the adoption is still the record's own flag (an extension's own object has none).
    Object.values(R.kinds || {}).forEach(function (kinds) {
        Object.keys(kinds).forEach(function (kind) {
            if (kind === 'Configuration') return;
            Object.values(kinds[kind]).forEach(function (shape) {
                var adoption = shape.props?.ObjectBelonging;
                if (adoption?.conv === 'const' && !adoption.presence) adoption.presence = { path: '@belong', present: ['1'] };
            });
        });
    });
    if (R.predef) {
        // Where the state of an extension's item stands: before the flags of an account, after the lists of a calculation type.
        var accountOrder = R.predef.ChartOfAccounts.order, calculationOrder = R.predef.ChartOfCalculationTypes.order;
        if (!accountOrder.includes('ExtensionState')) accountOrder.splice(accountOrder.indexOf('AccountingFlags'), 0, 'ExtensionState');
        if (!calculationOrder.includes('ExtensionState')) calculationOrder.splice(calculationOrder.indexOf('ChildItems'), 0, 'ExtensionState');
    }
    var ownedCatalogSynonym = R.kinds?.['85']?.Catalog?.['57/61>0/2']?.props?.Synonym?.presence;
    if (ownedCatalogSynonym) ownedCatalogSynonym.belong = ['0'];
    var directAccountingCommand = '0/2>1/3>9/13';
    var accountingCommand = R.kinds?.['83']?.['AccountingRegister/Command']?.[directAccountingCommand];
    if (accountingCommand) {
        accountingCommand.props.Picture = { path: '.0.1.2.1', conv: 'picture' };
        var directCommand = R.kinds['83']['DataProcessor/Command']?.[directAccountingCommand];
        if (directCommand?.props.ModifiesData) {
            accountingCommand.props.ModifiesData = Object.assign({}, directCommand.props.ModifiesData,
                { presence: accountingCommand.props.ModifiesData?.presence });
        }
        if (R.kinds?.['85']) (R.kinds['85']['AccountingRegister/Command'] ||= {})[directAccountingCommand] ||= accountingCommand;
    }
    if (R.ci?.std) R.ci.std['Task 0'] = 'OpenList';
    ['83', '85'].forEach(function (format) {
        var commandGroup = R.kinds?.[format]?.CommandGroup?.['3/7'];
        if (commandGroup && !commandGroup.props.ExtendedConfigurationObject) {
            commandGroup.props.ExtendedConfigurationObject = { path: '@eco', conv: 'ref',
                presence: { path: '@ps:9595ddd6-e72c-47ad-a156-672db811628c', present: ['2'] } };
            commandGroup.order = commandGroup.order.slice();
            commandGroup.order.splice(commandGroup.order.indexOf('Comment') + 1, 0, 'ExtendedConfigurationObject');
        }
        var sessionParameter = R.kinds?.[format]?.SessionParameter?.['1/2>2/3'];
        if (sessionParameter?.props.ObjectBelonging) {
            sessionParameter.props.ObjectBelonging.presence = { path: '@belong', present: ['1'] };
        }
        var registerAttribute = R.kinds?.[format]?.['AccumulationRegister/Attribute']?.['4/6>27/23>2/3'];
        if (registerAttribute?.props.ObjectBelonging) {
            registerAttribute.props.ObjectBelonging.presence = { path: '@belong', present: ['1'] };
        }
        Object.values(R.kinds?.[format]?.Document || {}).forEach(function (shape) {
            var period = shape.props.NumberPeriodicity;
            if (period?.path === '.1.13' && period.map) period.map['2'] = '<NumberPeriodicity>Quarter</NumberPeriodicity>';
        });
        Object.values(R.kinds?.[format]?.Configuration || {}).forEach(function (shape) {
            var mode = shape.props.MainClientApplicationWindowMode;
            if (mode?.path === '.3.1.1.45' && mode.map) {
                mode.map['2'] = '<MainClientApplicationWindowMode>FullscreenWorkplace</MainClientApplicationWindowMode>';
            }
        });
        Object.values(R.kinds?.[format] || {}).forEach(function (shapes) {
            Object.values(shapes).forEach(function (shape) {
                var map = shape.props?.DataLockControlMode?.map;
                if (map?.['2'] === '<DataLockControlMode>Managed</DataLockControlMode>') map['2'] = '<DataLockControlMode>AutomaticAndManaged</DataLockControlMode>';
            });
        });
        [['CommonTemplate', '4/3'], ['Template', '2/3']].forEach(function ([kind, signature]) {
            var props = R.kinds?.[format]?.[kind]?.[signature]?.props;
            // A template adopted by name has no parent UUID in the exported XML.
            if (props?.ExtendedConfigurationObject?.path === '@eco') {
                props.ExtendedConfigurationObject = Object.assign({}, props.ExtendedConfigurationObject, { omitCell: NIL });
            }
            var type = props?.TemplateType;
            if (!type?.map) return;
            type.map['2'] = '<TemplateType>ActiveDocument</TemplateType>';
            type.map['5'] = '<TemplateType>GeographicalSchema</TemplateType>';
        });
        var bot = R.kinds?.[format]?.Bot?.['1/4'];
        if (bot) {
            bot.props.Predefined = { path: '.1.2', conv: 'map', map: {
                '0': '<Predefined>false</Predefined>',
                '1': '<Predefined>true</Predefined>'
            } };
            bot.props.Picture = { path: '.1.3', conv: 'picture' };
        }
    });
    [['Template', '2/3', '3/4'], ['CommonTemplate', '4/3', '5/4']].forEach(function (layout) {
        var shapes = R.kinds['85']?.[layout[0]], legacy = shapes?.[layout[1]];
        if (!legacy) return;
        var templateType = legacy.props.TemplateType;
        shapes[layout[2]] = Object.assign({}, legacy, { props: Object.assign({}, legacy.props, {
            TemplateType: Object.assign({}, templateType, { map: Object.assign({}, templateType.map, {
                '10': '<TemplateType>AnalyticsSystemSchema</TemplateType>'
            }) })
        }) });
    });
    var report85 = R.kinds['85']?.Report;
    if (report85?.['20/19>0/2']) report85['21/20>0/2'] = report85['20/19>0/2'];
    if (R.valueClasses) {
        R.valueClasses.AuxiliaryVariantForm = ['text'];
        R.valueClasses.SettingsStorage = ['text'];
    }
    // A chart of accounts can contain user-defined tabular sections and their attributes.
    if (R.memberTags && R.memberTags.ChartOfAccounts) {
        R.memberTags.ChartOfAccounts['4c7fec95-d1bd-4508-8a01-f1db090d9af8'] = 'TabularSection';
        (R.memberTags['ChartOfAccounts/TabularSection'] ||= {})['888744e1-b616-11d4-9436-004095e12fc7'] = 'Attribute';
    }
    // Members the schema of the platform allows and no file of the corpus had; the groups are of records ibcmd built.
    if (R.memberTags) {
        Object.entries({ Enum: '6d8d73a7-ba29-401d-9032-3872ec2d6433', CalculationRegister: 'acdf0f11-2d59-4e37-9945-c6721871a8fe',
            ChartOfCalculationTypes: '2e90c75b-2f0c-4899-a7d4-5426eaefc96e' }).forEach(function (entry) {
            if (R.memberTags[entry[0]]) R.memberTags[entry[0]][entry[1]] = 'Command';
        });
        ['CalculationRegister', 'ChartOfCalculationTypes', 'SettingsStorage'].forEach(function (kind) {
            if (R.memberTags[kind]) R.memberTags[kind]['3daea016-69b7-4ed4-9453-127911372fe6'] = 'Template';
        });
    }
    if (R.memberTags?.Task) R.memberTags.Task['3daea016-69b7-4ed4-9453-127911372fe6'] = 'Template';
    // An accounting register's templates: the same group as the other registers' (acs: GeneralJournal.HelpInfo, 8.5.4).
    if (R.memberTags?.AccountingRegister) R.memberTags.AccountingRegister['3daea016-69b7-4ed4-9453-127911372fe6'] = 'Template';
    if (R.bag && R.bag.codes) R.bag.codes['ChartOfAccounts/TabularSection'] = { '{-16}': 'LineNumber' };
    /* the tablespaces' mode: cell 58 of the configuration's body, 0 used (ibcmd 8.3.27 keeps it up to the mode of 8.3.22) */
    Object.values(R.kinds).forEach(function (kinds) {
        Object.keys(kinds.Configuration || {}).forEach(function (sig) {
            var size = />\d+\/(\d+)>0\/2$/.exec(sig), props = kinds.Configuration[sig].props, rule = props.DatabaseTablespacesUseMode;
            if (size && +size[1] > 58 && rule && rule.conv === 'const') props.DatabaseTablespacesUseMode = Object.assign({}, rule, { path: '.3.1.1.58',
                conv: 'map', map: { '0': '<DatabaseTablespacesUseMode>Use</DatabaseTablespacesUseMode>', '1': '<DatabaseTablespacesUseMode>DontUse</DatabaseTablespacesUseMode>' },
                older: '<DatabaseTablespacesUseMode>DontUse</DatabaseTablespacesUseMode>' });
        });
    });
    /* the values of a standard attribute's properties the corpus never had (ibcmd 8.3.27, tools/v8-md-xdto-oracle.mjs):
     * one unread value lost the whole list */
    Object.values(R.bag && R.bag.props || {}).forEach(function (p) {
        var flag = /^xr:(MultiLine|PasswordMode|ExtendedEdit|MarkNegatives)$/.test(p.tag);
        if (flag && p.map) p.map['{"B",1}'] = '<' + p.tag + '>true</' + p.tag + '>';
        if (p.tag === 'xr:TypeReductionMode' && p.map) p.map['{"#",502b7765-f89c-4fd0-924f-0a28d3dc09b7,{502b7765-f89c-4fd0-924f-0a28d3dc09b7,1}}'] = '<xr:TypeReductionMode>DeleteData</xr:TypeReductionMode>';
    });
    /* a recalculation of a calculation register has the register's Read and Update (БСП _ДемоДобавлениеИзменениеЗарплаты) */
    var RRn = R.rights && R.rights.names, cr = RRn && RRn.CalculationRegister;
    if (RRn && RRn.Configuration) {
        RRn.Configuration['4df6d046-3bf8-4dda-991c-53ba664296a5'] = 'ExclusiveModeTerminationAtSessionStart';
    }
    if (cr && !RRn['CalculationRegister.Recalculation']) {
        RRn['CalculationRegister.Recalculation'] = {};
        Object.keys(cr).forEach(function (u) { if (cr[u] === 'Read' || cr[u] === 'Update') RRn['CalculationRegister.Recalculation'][u] = cr[u]; });
        R.rights.order['CalculationRegister.Recalculation'] = (R.rights.order.CalculationRegister || ['Read', 'Update']).filter(function (n) { return n === 'Read' || n === 'Update'; });
    }
    // Ordinary application interfaces keep record 7/4 in both formats.
    var interface83 = R.kinds && R.kinds['83'] && R.kinds['83'].Interface && R.kinds['83'].Interface['7/4'];
    if (interface83 && R.kinds['85']) {
        var interfaces85 = R.kinds['85'].Interface ||= {};
        interfaces85['7/4'] ||= interface83;
    }
    var palette = R.kinds && R.kinds['85'] && R.kinds['85'].PaletteColor;
    if (palette && palette['0/3']) palette['0/3'].props.Color = { path: '.1.2', conv: 'color' };
    var enumValues = R.kinds && R.kinds['85'] && R.kinds['85']['Enum/EnumValue'];
    if (enumValues && enumValues['1/3']) enumValues['1/3'].props.Color = { path: '.0.2', conv: 'color' };
    Object.keys(R.kinds || {}).forEach(function (f) {
        var accountKinds = R.kinds[f];
        var modules = accountKinds.CommonModule;
        if (modules && modules['12/10'] && !modules['6/8']) {
            var module = modules['12/10'];
            modules['6/8'] = Object.assign({}, module, {
                order: module.order.filter(function (tag) {
                    return tag !== 'ClientOrdinaryApplication' && tag !== 'ServerCall' && tag !== 'ReturnValuesReuse';
                })
            });
        }
        if (modules?.['12/10']) {
            // Adopted modules export the synonym when extended and the reuse mode when checked.
            var moduleFlags = modules['12/10'].props;
            moduleFlags.Synonym.presence = { path: '@ps:cf4abea3-37b2-11d4-940f-008048da11f9', present: ['3'], belong: ['0'] };
            [
                ['Global', '7dbb2bc7-6bae-4b81-91cb-681317272a0b'],
                ['ClientManagedApplication', '74ce8a02-abd2-46a6-8544-8cfbb4e8c6e0'],
                ['Server', '6275a02e-96f0-4347-975a-2d661e6a0675'],
                ['ExternalConnection', 'd12660a6-7298-4ae2-a332-b95a6459a280'],
                ['ClientOrdinaryApplication', '436af77a-e846-4084-818b-740a3378518e'],
                ['ServerCall', 'c474bab9-d13a-4fbd-bfb0-9214d6dc2fde'],
                ['ReturnValuesReuse', '07ddee68-6fc0-4b88-9616-7792446d12b8']
            ].forEach(function (entry) {
                moduleFlags[entry[0]].presence = { path: '@ps:' + entry[1], present: ['2'], belong: ['0'] };
            });
        }
        var subscriptions = accountKinds.EventSubscription;
        var subscription = subscriptions && subscriptions['1/6'];
        if (subscription) {
            var subscriptionProps = subscription.props;
            subscription.order = ['ObjectBelonging', 'Name', 'Synonym', 'Comment', 'ExtendedConfigurationObject', 'Source', 'Event', 'Handler'];
            subscriptionProps.ObjectBelonging = { conv: 'const', value: '<ObjectBelonging>Adopted</ObjectBelonging>',
                presence: { path: '@belong', present: ['1'] } };
            subscriptionProps.Synonym.presence = { path: '@ps:cf4abea3-37b2-11d4-940f-008048da11f9', present: ['3'], belong: ['0'] };
            subscriptionProps.ExtendedConfigurationObject = { path: '@eco', conv: 'ref',
                presence: { path: '@ps:9595ddd6-e72c-47ad-a156-672db811628c', present: ['2'] } };
            subscriptionProps.Source.presence = { path: '@ps:41721fe8-6dcb-4585-9ec2-5577d430cf6b', present: ['3'], belong: ['0'] };
            // The event and handler are inherited from the parent and omitted by the platform in adopted descriptors.
            subscriptionProps.Event.presence = subscriptionProps.Handler.presence = { path: '@belong', present: ['0'] };
            if (!subscriptions['0/7']) {
                // The older record includes a subsystem list before the main properties.
                subscriptions['0/7'] = Object.assign({}, subscription, {
                    props: Object.assign({}, subscriptionProps, {
                        Source: Object.assign({}, subscriptionProps.Source, { path: '.1.3' }),
                        Event: Object.assign({}, subscriptionProps.Event, { path: '.1.4' })
                    })
                });
            }
        }
        Object.values(accountKinds.CommonCommand || {}).forEach(function (command) {
            if (command.props.Group && command.props.ObjectBelonging) command.props.Group = Object.assign({}, command.props.Group, {
                presence: { path: '@ps:482411f7-457f-4889-a7c9-9adbfb1c7bd4', present: ['2'], belong: ['0'] }
            });
        });
        var jobs = accountKinds.ScheduledJob;
        Object.values(jobs || {}).forEach(function (job) {
            job.props.ExtendedConfigurationObject = { path: '@eco', conv: 'ref',
                presence: { path: '@ps:9595ddd6-e72c-47ad-a156-672db811628c', present: ['2'] } };
        });
        if (jobs && jobs['2/10'] && !jobs['1/11']) {
            var job = jobs['2/10'];
            var jobProps = Object.assign({}, job.props);
            ['Key', 'Description', 'Use', 'Predefined', 'RestartCountOnFailure', 'RestartIntervalOnFailure'].forEach(function (tag) {
                var rule = jobProps[tag];
                jobProps[tag] = Object.assign({}, rule, { path: '.1.' + (Number(rule.path.slice(3)) + 1) });
            });
            jobs['1/11'] = Object.assign({}, job, { props: jobProps });
        }
        [
            ['Enum', '19/20>0/2', { DefaultListForm: '.1.9', DefaultChoiceForm: '.1.10' }],
            ['InformationRegister', '29/36>0/2', { DefaultRecordForm: '.1.16', DefaultListForm: '.1.17' }],
            ['Constant', '14/12>25/21>2/3', { DefaultForm: '.1.10' }]
        ].forEach(function (entry) {
            var descriptor = (accountKinds[entry[0]] || {})[entry[1]];
            if (!descriptor) return;
            Object.keys(entry[2]).forEach(function (tag) {
                descriptor.props[tag] = { path: entry[2][tag], conv: 'ref' };
            });
        });
        var constant82 = (accountKinds.Constant || {})['14/12>25/21>2/3'];
        if (constant82) constant82.props.ToolTip = { path: '.1.1.4', conv: 'loc' };
        var sequence = (accountKinds.Sequence || {})['6/12>0/2'];
        if (sequence) sequence.props.DataLockControlMode = { path: '.1.11', conv: 'map', map: {
            '0': '<DataLockControlMode>Automatic</DataLockControlMode>',
            '1': '<DataLockControlMode>Managed</DataLockControlMode>',
            '2': '<DataLockControlMode>AutomaticAndManaged</DataLockControlMode>'
        } };
        var automaticSequence = (accountKinds.Sequence || {})['5/12>0/2'];
        if (automaticSequence && sequence) automaticSequence.props.RegisterRecords = sequence.props.RegisterRecords;
        var calculationTypes33 = (accountKinds.ChartOfCalculationTypes || {})['33/60>0/2'];
        if (calculationTypes33) calculationTypes33.props.BaseCalculationTypes = { path: '.1.28', conv: 'mdrefs' };
        var calculationTypes35 = (accountKinds.ChartOfCalculationTypes || {})['35/63>0/2'];
        // The root count describes the child groups. CodeLength is inside the descriptor.
        [calculationTypes33, calculationTypes35].forEach(function (descriptor) {
            if (descriptor) descriptor.props.CodeLength = Object.assign({}, descriptor.props.CodeLength, { path: '.1.25', conv: 'lit' });
        });
        ['Attribute', 'Dimension', 'Resource'].forEach(function (member) {
            Object.entries(accountKinds['AccumulationRegister/' + member] || {}).forEach(function (entry) {
                if (!entry[0].endsWith('>25/21>2/3')) return;
                Object.assign(entry[1].props, {
                    Format: { path: '.0.1.3', conv: 'loc' },
                    EditFormat: { path: '.0.1.18', conv: 'loc' },
                    ChoiceParameterLinks: { path: '.0.1.14', conv: 'linksStd' },
                    MaxValue: { path: '.0.1.9', conv: 'fill' }
                });
            });
        });
        var resources = accountKinds['InformationRegister/Resource'] || {};
        ['7/5>27/23>2/3', '8/7>27/23>2/3'].forEach(function (shape) {
            var resource = resources[shape];
            if (!resource) return;
            resource.props.ChoiceHistoryOnInput = Object.assign({}, resource.props.ChoiceHistoryOnInput, {
                path: '.0.1.22', conv: 'map',
                map: { '0': '<ChoiceHistoryOnInput>Auto</ChoiceHistoryOnInput>', '1': '<ChoiceHistoryOnInput>DontUse</ChoiceHistoryOnInput>' }
            });
            delete resource.props.ChoiceHistoryOnInput.value;
        });
        var resource = resources['8/7>27/23>2/3'];
        if (resource) {
            resource.props.BinaryDataStorageLocationUse = {
                path: '.0.5', conv: 'map',
                map: { '0': '<BinaryDataStorageLocationUse>Use</BinaryDataStorageLocationUse>', '1': '<BinaryDataStorageLocationUse>DontUse</BinaryDataStorageLocationUse>' }
            };
            if (!resource.order.includes('BinaryDataStorageLocationUse')) resource.order.push('BinaryDataStorageLocationUse');
        }
        // The attributes keep it after their own cells too (cell oracle, ibcmd 8.5.4).
        [['ExchangePlan/Attribute', '4/7>27/23>2/3', '.0.5'], ['Document/Attribute', '6/7>27/23>2/3', '.0.5'], ['Catalog/Attribute', '6/8>27/23>2/3', '.0.6']].forEach(function (member) {
            var attribute = (accountKinds[member[0]] || {})[member[1]];
            if (!attribute) return;
            attribute.props.BinaryDataStorageLocationUse = { path: member[2], conv: 'map',
                map: { '0': '<BinaryDataStorageLocationUse>Use</BinaryDataStorageLocationUse>', '1': '<BinaryDataStorageLocationUse>DontUse</BinaryDataStorageLocationUse>' } };
            if (!attribute.order.includes('BinaryDataStorageLocationUse')) attribute.order.push('BinaryDataStorageLocationUse');
        });
        // Record 9 stores these properties in the same cells for catalog and business process commands.
        var commandShape = '0/2>0/4>1/3>9/13';
        var processCommand = (accountKinds['BusinessProcess/Command'] || {})[commandShape];
        var catalogCommand = (accountKinds['Catalog/Command'] || {})[commandShape];
        var filterCommand = (accountKinds['FilterCriterion/Command'] || {})[commandShape];
        if (catalogCommand) {
            // Characteristic types use the same member command record, including its picture cell.
            (accountKinds['ChartOfCharacteristicTypes/Command'] ||= {})[commandShape] = catalogCommand;
        }
        if (filterCommand && catalogCommand) {
            filterCommand.props.ParameterUseMode = Object.assign({}, catalogCommand.props.ParameterUseMode,
                { presence: filterCommand.props.ParameterUseMode?.presence });
        }
        if (processCommand && catalogCommand) {
            ['Picture', 'ToolTip', 'ParameterUseMode', 'ModifiesData'].forEach(function (tag) {
                processCommand.props[tag] = catalogCommand.props[tag];
            });
        }
        var reportCommand = (accountKinds['Report/Command'] || {})['0/2>1/3>9/13'];
        if (reportCommand && catalogCommand) {
            reportCommand.props.ModifiesData = Object.assign({}, catalogCommand.props.ModifiesData, { path: '.0.1.2.10' });
        }
        var accumulationCommand = (accountKinds['AccumulationRegister/Command'] || {})['0/2>1/3>9/13'];
        if (accumulationCommand) accumulationCommand.props.Picture = { path: '.0.1.2.1', conv: 'picture' };
        var accountCommand = (accountKinds['ChartOfAccounts/Command'] || {})[commandShape];
        if (accountCommand) accountCommand.props.Picture = { path: '.0.1.3.2.1', conv: 'picture' };
        var exchangeCommand = (accountKinds['ExchangePlan/Command'] || {})[commandShape];
        if (exchangeCommand) {
            exchangeCommand.props.Picture = { path: '.0.1.3.2.1', conv: 'picture' };
            if (catalogCommand) {
                var mode = catalogCommand.props.ParameterUseMode;
                exchangeCommand.props.ParameterUseMode = { path: mode.path, conv: mode.conv, map: mode.map };
            }
        }
        [processCommand, exchangeCommand].forEach(function (command) {
            if (command?.props.Group?.conv === 'map') command.props.Group.map[NIL] = '<Group/>';
        });
        var webOperation = (accountKinds['WebService/Operation'] || {})['1/7'];
        if (webOperation) {
            var operation83 = R.kinds['83']?.['WebService/Operation']?.['1/7'];
            if (f === '85' && operation83) webOperation.props.DataLockControlMode = operation83.props.DataLockControlMode;
            var adopted = { path: '@belong', present: ['1'] };
            webOperation.props.ObjectBelonging.presence = adopted;
            webOperation.props.ExtendedConfigurationObject.presence = adopted;
            webOperation.props.Transactioned = { path: '.0.4', conv: 'map', map: {
                '0': '<Transactioned>false</Transactioned>', '1': '<Transactioned>true</Transactioned>'
            }, presence: webOperation.props.Transactioned.presence };
        }
        // Version 7 already stores the parameter pattern and usage mode in the same cells as version 9.
        ['Document/Command', 'DataProcessor/Command', 'InformationRegister/Command'].forEach(function (kind) {
            var commands = accountKinds[kind];
            if (!commands) return;
            var wrapper = kind === 'Document/Command' ? '0/2>0/4>1/3>' : '0/2>1/3>';
            var modern = commands[wrapper + '9/13'];
            var legacy = commands[wrapper + '7/12'] || commands[wrapper + '8/12'];
            if (!modern || !legacy) return;
            var props = Object.assign({}, legacy.props);
            ['CommandParameterType', 'ParameterUseMode'].forEach(function (tag) {
                props[tag] = Object.assign({}, modern.props[tag], { presence: legacy.props[tag]?.presence });
            });
            if (kind === 'DataProcessor/Command') props.Comment = Object.assign({}, legacy.props.Comment, { path: modern.props.Comment.path });
            commands[wrapper + '7/12'] = Object.assign({}, legacy, { props: props });
            var version8 = commands[wrapper + '8/12'];
            if (kind === 'DataProcessor/Command' && version8) {
                version8.props.CommandParameterType = props.CommandParameterType;
                version8.props.ParameterUseMode = props.ParameterUseMode;
                version8.props.Comment = props.Comment;
            }
        });
        var exchanges = accountKinds.ExchangePlan || {};
        if (exchanges['35/49'] && exchanges['37/51']) {
            exchanges['35/49'].props.DataLockFields = exchanges['37/51'].props.DataLockFields;
        }
        var exchangeAttributes = accountKinds['ExchangePlan/Attribute'] || {};
        var historyRule = accountKinds['Catalog/Attribute']?.['6/8>27/23>2/3']?.props.ChoiceHistoryOnInput;
        if (historyRule) Object.keys(exchangeAttributes).forEach(function (signature) {
            var props = exchangeAttributes[signature].props;
            if (!signature.endsWith('>27/23>2/3') || !props.ChoiceHistoryOnInput) return;
            props.ChoiceHistoryOnInput = Object.assign({}, historyRule, { presence: props.ChoiceHistoryOnInput.presence });
        });
        var accumulationDimensions = accountKinds['AccumulationRegister/Dimension'] || {};
        var dimension6 = accumulationDimensions['6/6>27/23>2/3'], dimension8 = accumulationDimensions['8/6>27/23>2/3'];
        if (dimension6 && dimension8) dimension6.props.UseInTotals = dimension8.props.UseInTotals;
        if (accumulationDimensions['6/6>25/21>2/3'] && dimension8) {
            accumulationDimensions['6/6>25/21>2/3'].props.UseInTotals = { path: '.0.5', conv: 'map', map: dimension8.props.UseInTotals.map };
        }
        var commonCommands = accountKinds.CommonCommand || {};
        var commonCommand7 = commonCommands['2/2>1/3>7/12'], commonCommand9 = commonCommands['2/2>1/3>9/13'];
        if (commonCommand7 && commonCommand9) commonCommand7.props.ModifiesData = commonCommand9.props.ModifiesData;
        var informationRegisters = accountKinds.InformationRegister || {};
        var register33 = informationRegisters['33/39>0/2'], register30 = informationRegisters['30/37>0/2'];
        var register29 = informationRegisters['29/36>0/2'];
        if (register29 && register33) register29.props.EnableTotalsSliceLast = register33.props.EnableTotalsSliceLast;
        if (register30 && !informationRegisters['32/37>0/2']) {
            informationRegisters['32/37>0/2'] = Object.assign({}, register30, { props: Object.assign({}, register30.props) });
        }
        if (register33 && informationRegisters['32/37>0/2']) {
            informationRegisters['32/37>0/2'].props.FullTextSearch = register33.props.FullTextSearch;
        }
        var accumulationResources = accountKinds['AccumulationRegister/Resource'] || {};
        var resource4 = accumulationResources['4/3>27/23>2/3'], resource5 = accumulationResources['5/3>27/23>2/3'];
        if (resource4 && resource5) {
            resource4.props.MarkNegatives = Object.assign({}, resource5.props.MarkNegatives, { presence: resource4.props.MarkNegatives.presence });
        }
        var reportAttributes = accountKinds['Report/Attribute'] || {};
        var attribute25 = reportAttributes['0/2>25/21>2/3'], attribute27 = reportAttributes['0/2>27/23>2/3'];
        if (attribute25 && attribute27) {
            attribute25.props.FillChecking = Object.assign({}, attribute27.props.FillChecking, { presence: attribute25.props.FillChecking.presence });
        }
        // The legacy report command keeps the version-8 prefix, including the localized tooltip.
        var reportCommands = accountKinds['Report/Command'] || {};
        var reportCommand8 = reportCommands['0/2>1/3>8/12'];
        var ungroupedReportCommand = reportCommands['0/2>0/3>7/12'];
        // the corpus had no keys in these records; the other kinds keep them in the same cell
        if (reportCommand8) reportCommand8.props.Shortcut = { path: '.0.1.2.5', conv: 'shortcut' };
        if (reportCommand8 && ungroupedReportCommand) {
            ungroupedReportCommand.props.CommandParameterType = reportCommand8.props.CommandParameterType;
        }
        if (reportCommand8 && !reportCommands['0/2>1/3>7/12']) {
            reportCommands['0/2>1/3>7/12'] = Object.assign({}, reportCommand8, { props: Object.assign({}, reportCommand8.props) });
        }
        [
            ['AccumulationRegister/Resource', '4/3>27/23>2/3', '.0.1.4'],
            ['AccumulationRegister/Dimension', '6/6>27/23>2/3', '.0.1.4'],
            ['Catalog/Attribute', '6/4>27/23>2/3', '.0.1.4'],
            ['ExchangePlan/Attribute', '1/4>27/23>2/3', '.0.1.4'],
            ['ExchangePlan/Attribute', '6/4>27/23>2/3', '.0.1.4'],
            ['Catalog/Command', '0/2>0/4>1/3>7/12', '.0.1.3.2.3'],
            ['DataProcessor/Command', '0/2>1/3>7/12', '.0.1.2.3'],
            ['DataProcessor/Command', '0/2>1/3>8/12', '.0.1.2.3'],
            ['Report/Command', '0/2>1/3>7/12', '.0.1.2.3'],
            ['Document/Command', '0/2>0/4>1/3>7/12', '.0.1.3.2.3']
        ].forEach(function (entry) {
            var shape = (accountKinds[entry[0]] || {})[entry[1]];
            if (!shape || !shape.props.ToolTip) return;
            shape.props.ToolTip = { path: entry[2], conv: 'loc', presence: shape.props.ToolTip.presence };
        });
        var legacyCatalogAttribute = accountKinds['Catalog/Attribute']?.['6/4>27/23>2/3'];
        if (legacyCatalogAttribute) {
            legacyCatalogAttribute.props.Format = { path: '.0.1.3', conv: 'loc' };
            legacyCatalogAttribute.props.EditFormat = { path: '.0.1.18', conv: 'loc' };
        }
        Object.values(accountKinds.BusinessProcess || {}).forEach(function (shape) {
            if (!shape.children || !shape.children.includes('Command')) return;
            var children = shape.children.filter(function (tag) { return tag !== 'Template'; });
            children.splice(children.indexOf('Command'), 0, 'Template');
            shape.children = children;
        });
        // Empty training examples hid these independent form and presentation cells.
        [
            ['ExchangePlan', '37/51', { AuxiliaryObjectForm: '.1.31', AuxiliaryListForm: '.1.32', AuxiliaryChoiceForm: '.1.33' }],
            ['ChartOfCharacteristicTypes', '34/59>0/2', { DefaultFolderChoiceForm: '.1.30', AuxiliaryObjectForm: '.1.39', AuxiliaryFolderForm: '.1.40', AuxiliaryListForm: '.1.41', AuxiliaryChoiceForm: '.1.42', AuxiliaryFolderChoiceForm: '.1.43' }],
            ['AccumulationRegister', '28/26>0/2', { AuxiliaryListForm: '.1.22', ExtendedListPresentation: '.1.24' }],
            ['Catalog', '47/53>0/2', { ExtendedObjectPresentation: '.1.47', ListPresentation: '.1.48', ExtendedListPresentation: '.1.49', Explanation: '.1.50' }],
            ['Enum', '19/20>0/2', { AuxiliaryListForm: '.1.13', AuxiliaryChoiceForm: '.1.14', ExtendedListPresentation: '.1.16' }],
            ['Enum', '20/21>0/2', { AuxiliaryListForm: '.1.13', AuxiliaryChoiceForm: '.1.14' }]
        ].forEach(function (entry) {
            var shape = accountKinds[entry[0]] && accountKinds[entry[0]][entry[1]];
            if (!shape) return;
            Object.keys(entry[2]).forEach(function (tag) {
                shape.props[tag] = Object.assign({}, shape.props[tag], {
                    path: entry[2][tag], conv: /Form$/.test(tag) ? 'ref' : 'loc'
                });
                delete shape.props[tag].value;
            });
        });
        var catalogs = accountKinds.Catalog || {};
        if (catalogs['47/53>0/2'] && catalogs['46/53>0/2']) {
            catalogs['47/53>0/2'].props.HierarchyType = catalogs['46/53>0/2'].props.HierarchyType;
            catalogs['47/53>0/2'].props.LimitLevelCount = catalogs['46/53>0/2'].props.LimitLevelCount;
        }
        var exchangePlan28 = (accountKinds.ExchangePlan || {})['28/41'];
        if (exchangePlan28) exchangePlan28.props.CodeAllowedLength.path = '.1.39';
        ['27/41', '28/41'].forEach(function (signature) {
            var props = accountKinds.ExchangePlan?.[signature]?.props;
            if (!props) return;
            props.DataLockFields = { conv: 'const', value: '<DataLockFields/>', presence: props.DataLockFields?.presence };
        });
        var exchangeAttributes = accountKinds['ExchangePlan/Attribute'];
        var legacyExchangeAttribute = exchangeAttributes?.['1/4>25/21>2/3']?.props;
        if (legacyExchangeAttribute) {
            var currentExchangeAttribute = exchangeAttributes['1/4>27/23>2/3'].props;
            legacyExchangeAttribute.FillFromFillingValue = currentExchangeAttribute.FillFromFillingValue;
            legacyExchangeAttribute.FillChecking = currentExchangeAttribute.FillChecking;
        }
        var exchangePlans = accountKinds.ExchangePlan || {}, exchangePlan31 = exchangePlans['31/45'];
        if (exchangePlan31 && !exchangePlans['32/45']) {
            exchangePlans['32/45'] = Object.assign({}, exchangePlan31, {
                props: Object.assign({}, exchangePlan31.props), order: exchangePlan31.order.slice()
            });
        }
        if (exchangePlans['32/45'] && exchangePlans['37/51']) {
            exchangePlans['32/45'].children = exchangePlans['37/51'].children;
        }
        /* Versions 31 and 33 were learned from plans whose comment repeats other texts: versions 32 and 35 have the same cells. */
        ['31/45', '33/46'].forEach(function (signature) {
            var old = exchangePlans[signature], model = exchangePlans['37/51'];
            if (!old || !model) return;
            var slots = { DefaultObjectForm: 14, DefaultListForm: 19, DefaultChoiceForm: 20, AuxiliaryObjectForm: 31, AuxiliaryListForm: 32, AuxiliaryChoiceForm: 33 };
            Object.keys(slots).forEach(function (tag) { old.props[tag] = { path: '.1.' + slots[tag], conv: 'ref', presence: old.props[tag]?.presence }; });
            old.props.DataLockControlMode = { path: '.1.28', conv: 'map', map: model.props.DataLockControlMode.map };
            old.props.StandardAttributes = { path: '.1.30.1', conv: 'stdattrs', presence: { path: '.1.30.0', present: ['1'] } };
        });
        var constants = accountKinds.Constant || {};
        if (constants['15/15>27/23>2/3']) constants['15/15>27/23>2/3'].props.ChoiceHistoryOnInput = {
            path: '.1.1.22', conv: 'map', presence: constants['15/15>27/23>2/3'].props.ChoiceHistoryOnInput?.presence,
            map: { '0': '<ChoiceHistoryOnInput>Auto</ChoiceHistoryOnInput>', '1': '<ChoiceHistoryOnInput>DontUse</ChoiceHistoryOnInput>' }
        };
        if (constants['13/11>25/21>2/3']) constants['13/11>25/21>2/3'].props.DefaultForm = { path: '.1.10', conv: 'ref' };
        var sequences = accountKinds.Sequence || {};
        if (sequences['5/12>0/2'] && sequences['6/12>0/2']) {
            sequences['5/12>0/2'].props.DataLockControlMode = sequences['6/12>0/2'].props.DataLockControlMode;
        }
        /* A member of a tabular section keeps its full text search in cell 3 in every version of its record. */
        var sectionMember = accountKinds['Catalog/Attribute']?.['6/4>25/21>2/3'];
        if (sectionMember) {
            sectionMember.props.FullTextSearch = { path: '.0.3', conv: 'map',
                map: { '0': '<FullTextSearch>DontUse</FullTextSearch>', '1': '<FullTextSearch>Use</FullTextSearch>' } };
            (accountKinds['ChartOfCalculationTypes/Attribute'] || {})['6/4>25/21>2/3'] ||= sectionMember;
        }
        var options = accountKinds.FunctionalOption || {};
        if (options['2/5'] && !options['1/4']) {
            /* version 1 ends before the privileged mode: the platform switches it on for an option kept in a constant only */
            options['1/4'] = Object.assign({}, options['2/5'], { props: Object.assign({}, options['2/5'].props, {
                PrivilegedGetMode: { path: '.1.2', conv: 'privilegedOfConstant' }
            }) });
        }
        var tasks = accountKinds.Task || {};
        if (tasks['28/45'] && tasks['33/52'] && !tasks['28/45'].props.StandardAttributes) {
            tasks['28/45'].props.StandardAttributes = { path: '.1.34.1', conv: 'stdattrs', presence: { path: '.1.34.0', present: ['1'] } };
            tasks['28/45'].order = tasks['28/45'].order.filter(function (tag) { return tag !== 'StandardAttributes'; });
            var standardAt = tasks['33/52'].order.indexOf('StandardAttributes'), before = tasks['33/52'].order.slice(0, standardAt).reverse()
                .find(function (tag) { return tasks['28/45'].order.includes(tag); });
            tasks['28/45'].order.splice(tasks['28/45'].order.indexOf(before) + 1, 0, 'StandardAttributes');
        }
        var addressing = accountKinds['Task/AddressingAttribute']?.['3/5>25/21>2/3'];
        if (addressing) addressing.props.AddressingDimension = { path: '.0.3', conv: 'ref' };
        // Record 37 keeps the same document prefix through cell 49 as record 40.
        // The native exporter accepts both; number length is not an enum flag.
        var legacyDocument = accountKinds.Document && accountKinds.Document['37/50>0/2'];
        var currentDocument = accountKinds.Document && accountKinds.Document['40/53>0/2'];
        if (legacyDocument && currentDocument) {
            legacyDocument.children = currentDocument.children;
            ['Numerator', 'NumberType', 'NumberAllowedLength', 'CheckUnique', 'Autonumbering',
                'PostInPrivilegedMode', 'UnpostInPrivilegedMode', 'AuxiliaryObjectForm', 'AuxiliaryListForm', 'AuxiliaryChoiceForm',
                'Posting', 'RealTimePosting', 'RegisterRecordsDeletion', 'RegisterRecordsWritingOnPost', 'IncludeHelpInContents',
                'DataLockControlMode', 'RegisterRecords', 'StandardAttributes', 'BasedOn', 'DataLockFields', 'ChoiceHistoryOnInput'].forEach(function (tag) {
                legacyDocument.props[tag] = Object.assign({}, currentDocument.props[tag], { presence: legacyDocument.props[tag].presence });
            });
        }
        // These accepted legacy records retain their metadata prefix. Read each
        // property from its own cell, including shapes learned from empty forms.
        var catalogShapes = accountKinds.Catalog || {}, fullCatalog55 = R.kinds['85']?.Catalog?.['55/59>0/2'];
        if (f === '83' && fullCatalog55) {
            // The compact rule was learned from adoption. Own catalogs use the full record.
            catalogShapes['55/59>0/2'] = Object.assign({}, fullCatalog55, {
                order: fullCatalog55.order.slice(), props: Object.assign({}, fullCatalog55.props)
            });
        }
        [
            ['ExchangePlan', ['28/41'], '37/51', ['FullTextSearch']],
            ['ExchangePlan', ['32/45'], '37/51', [
                'ExtendedListPresentation', 'ChoiceHistoryOnInput', 'UseStandardCommands', 'DefaultObjectForm', 'DefaultListForm', 'DataLockControlMode',
                'DefaultChoiceForm', 'AuxiliaryObjectForm', 'AuxiliaryListForm', 'AuxiliaryChoiceForm',
                'DistributedInfoBase', 'CodeAllowedLength', 'StandardAttributes', 'Explanation',
                'ObjectPresentation', 'ExtendedObjectPresentation', 'ListPresentation', 'IncludeHelpInContents'
            ]],
            ['ExchangePlan', ['27/41', '28/41'], '37/51', ['BasedOn']],
            ['ExchangePlan', ['31/45', '32/45', '33/46'], '37/51', ['BasedOn', 'DataLockFields']],
            ['ExchangePlan', ['35/49', '36/50'], '37/51', [
                'UseStandardCommands', 'CodeAllowedLength', 'QuickChoice', 'ChoiceMode', 'DefaultChoiceForm',
                'AuxiliaryObjectForm', 'AuxiliaryListForm', 'AuxiliaryChoiceForm', 'IncludeHelpInContents',
                'DataLockControlMode', 'FullTextSearch'
            ]],
            ['ExchangePlan', ['31/45'], '37/51', ['UseStandardCommands', 'DistributedInfoBase', 'ChoiceHistoryOnInput']],
            ['ExchangePlan', ['35/49'], '37/51', ['DistributedInfoBase', 'EditType', 'BasedOn']],
            ['ExchangePlan', ['36/50'], '37/51', ['DistributedInfoBase', 'DataLockFields', 'ChoiceHistoryOnInput']],
            ['ExchangePlan/Attribute', ['1/4>27/23>2/3', '3/5>27/23>2/3'], '4/7>27/23>2/3', ['PasswordMode']],
            ['ExchangePlan/Attribute', ['3/5>27/23>2/3'], '4/7>27/23>2/3', ['DataHistory']],
            ['Catalog', ['53/58>0/2'], '57/61>0/2', [
                'ChoiceMode', 'CodeSeries', 'QuickChoice', 'DefaultFolderForm', 'DefaultFolderChoiceForm', 'BasedOn',
                'ChoiceHistoryOnInput', 'PredefinedDataUpdate', 'SearchStringModeOnInputByString', 'DataLockFields', 'AuxiliaryListForm'
            ]],
            ['Catalog', ['55/59>0/2'], '57/61>0/2', ['LimitLevelCount']],
            ['Catalog', ['54/59>0/2'], '57/61>0/2', ['HierarchyType', 'LimitLevelCount', 'ChoiceHistoryOnInput', 'FullTextSearch']],
            ['Catalog', ['54/59>0/2', '55/59>0/2'], '57/61>0/2', [
                'DataHistory', 'SearchStringModeOnInputByString', 'FullTextSearchOnInputByString'
            ]],
            ['Document', ['38/51>0/2', '39/51>0/2'], '40/53>0/2', [
                'DataHistory', 'SearchStringModeOnInputByString', 'FullTextSearchOnInputByString', 'CreateOnInput'
            ]],
            ['ChartOfCalculationTypes', ['33/60>0/2'], '35/63>0/2', [
                'UseStandardCommands', 'DefaultObjectForm', 'DefaultListForm', 'DefaultChoiceForm',
                'DependenceOnCalculationTypes', 'StandardAttributes', 'CodeAllowedLength', 'IncludeHelpInContents', 'DataLockControlMode'
            ]],
            ['ChartOfCharacteristicTypes', ['27/51>0/2', '32/56>0/2'], '34/59>0/2', [
                'UseStandardCommands', 'IncludeHelpInContents', 'Hierarchical', 'FoldersOnTop', 'CodeLength',
                'CodeAllowedLength', 'CodeSeries', 'CheckUnique', 'Autonumbering', 'EditType', 'QuickChoice',
                'ChoiceMode', 'DefaultObjectForm', 'DefaultFolderForm', 'DefaultListForm', 'DefaultChoiceForm',
                'DefaultFolderChoiceForm', 'AuxiliaryObjectForm', 'AuxiliaryFolderForm', 'AuxiliaryListForm',
                'AuxiliaryChoiceForm', 'AuxiliaryFolderChoiceForm', 'DataLockControlMode', 'FullTextSearch',
                'ObjectPresentation', 'ExtendedObjectPresentation', 'ListPresentation', 'ExtendedListPresentation',
                'Explanation', 'StandardAttributes'
            ]],
            ['AccumulationRegister', ['26/26>0/2'], '28/26>0/2', [
                'AuxiliaryListForm', 'IncludeHelpInContents', 'FullTextSearch', 'ListPresentation', 'ExtendedListPresentation', 'Explanation'
            ]],
            ['AccumulationRegister/Attribute', ['3/4>27/23>2/3'], '4/6>27/23>2/3', ['MarkNegatives']],
            ['AccumulationRegister/Resource', ['4/3>25/21>2/3'], '5/3>27/23>2/3', ['MarkNegatives', 'FillChecking', 'ToolTip', 'QuickChoice']],
            ['AccumulationRegister/Dimension', ['6/6>25/21>2/3'], '6/6>27/23>2/3', ['FillChecking']],
            ['Constant', ['14/12>27/23>2/3'], '16/17>27/23>2/3', ['ChoiceHistoryOnInput', 'PasswordMode']],
            ['Constant', ['13/11>25/21>2/3', '14/12>25/21>2/3'], '16/17>27/23>2/3', ['UseStandardCommands', 'PasswordMode']],
            ['Constant', ['14/12>25/21>2/3'], '16/17>27/23>2/3', ['Explanation', 'ExtendedPresentation', 'ChoiceParameters', 'MaxValue']],
            ['BusinessProcess', ['25/42'], '30/49', [
                'UseStandardCommands', 'EditType', 'NumberType', 'NumberAllowedLength', 'CheckUnique',
                'Autonumbering', 'NumberPeriodicity', 'CreateTaskInPrivilegedMode', 'DataLockControlMode',
                'IncludeHelpInContents', 'FullTextSearch'
            ]],
            ['DataProcessor', ['16/12>0/2'], '17/12>0/2', ['AuxiliaryForm', 'Explanation', 'ExtendedPresentation']],
            ['InformationRegister', ['27/34>0/2'], '33/39>0/2', [
                'WriteMode', 'DefaultRecordForm', 'DefaultListForm', 'AuxiliaryRecordForm', 'AuxiliaryListForm',
                'IncludeHelpInContents', 'FullTextSearch', 'ExtendedListPresentation'
            ]],
            ['InformationRegister', ['30/37>0/2', '32/37>0/2'], '33/39>0/2', [
                'AuxiliaryRecordForm', 'AuxiliaryListForm', 'Explanation', 'DataHistory'
            ]],
            ['InformationRegister', ['29/36>0/2', '30/37>0/2', '32/37>0/2'], '33/39>0/2', ['EnableTotalsSliceFirst']],
            ['InformationRegister', ['29/36>0/2'], '33/39>0/2', ['ExtendedListPresentation', 'ExtendedRecordPresentation']],
            ['InformationRegister/Attribute', ['3/5>27/23>2/3'], '4/5>27/23>2/3', ['ToolTip']],
            ['InformationRegister/Attribute', ['2/4>27/23>2/3'], '4/5>27/23>2/3', ['Mask']],
            ['Catalog/Attribute', ['5/6>27/23>2/3'], '6/8>27/23>2/3', ['MarkNegatives']],
            ['ChartOfAccounts/Attribute', ['2/5>27/23>2/3'], '3/7>27/23>2/3', ['ToolTip', 'FillValue']],
            ['Catalog/Attribute', ['3/5>27/23>2/3'], '6/8>27/23>2/3', ['PasswordMode', 'Mask']],
            ['Catalog/Attribute', ['8/5>27/23>2/3'], '6/8>27/23>2/3', ['PasswordMode']],
            ['Catalog/Attribute', ['3/5>25/21>2/3'], '6/8>27/23>2/3', ['FillFromFillingValue']],
            ['Catalog/Command', ['0/2>0/4>1/3>7/12'], '0/2>0/4>1/3>9/13', ['ParameterUseMode', 'Comment', 'ModifiesData']],
            ['InformationRegister/Command', ['0/2>1/3>7/12'], '0/2>1/3>9/13', ['ToolTip', 'ModifiesData']],
            ['Report/Command', ['0/2>1/3>7/12'], '0/2>1/3>9/13',
                f === '85' ? ['ParameterUseMode', 'Comment', 'Picture'] : []],
            ['Catalog/Attribute', ['6/4>25/21>2/3'], '8/5>27/23>2/3', ['FillChecking', 'ToolTip']],
            ['Document/Attribute', ['3/4>25/21>2/3'], '6/7>27/23>2/3', ['ChoiceParameterLinks', 'ChoiceParameters']],
            ['Catalog/Attribute', ['3/5>25/21>2/3'], '6/8>27/23>2/3', ['Use']],
            ['Document/Attribute', ['3/4>25/21>2/3', '3/4>27/23>2/3'], '6/7>27/23>2/3', ['FullTextSearch']],
            ['Document/Attribute', ['3/4>27/23>2/3', '4/5>27/23>2/3'], '6/7>27/23>2/3', ['Format']],
            ['Document/Attribute', ['4/5>27/23>2/3'], '6/7>27/23>2/3', ['MarkNegatives']],
            ['Document/Attribute', ['7/5>27/23>2/3'], '8/5>27/23>2/3', ['MarkNegatives']],
            ['Document/Attribute', ['3/4>27/23>2/3'], '6/7>27/23>2/3', ['EditFormat']],
            ['Document/Attribute', ['6/4>25/21>2/3'], '8/5>27/23>2/3', ['FillChecking', 'Indexing']],
            ['Catalog/Attribute', ['6/4>27/23>2/3'], '8/5>27/23>2/3', ['FullTextSearch', 'MarkNegatives']],
            ['Document/Attribute', ['6/4>27/23>2/3'], '8/5>27/23>2/3', ['ToolTip', 'FullTextSearch', 'MarkNegatives']],
            ['DataProcessor/Attribute', ['0/2>25/21>2/3'], '0/2>27/23>2/3', ['ToolTip', 'PasswordMode']],
            ['InformationRegister/Resource', ['5/4>25/21>2/3', '5/4>27/23>2/3'], '7/5>27/23>2/3', ['PasswordMode']],
            ['InformationRegister/Resource', ['5/4>27/23>2/3'], '7/5>27/23>2/3', ['Mask']],
            ['InformationRegister/Dimension', ['6/7>25/21>2/3'], '6/7>27/23>2/3', ['FillChecking']],
            ['ChartOfCalculationTypes/Attribute', ['2/4>27/23>2/3'], '4/7>27/23>2/3', ['ToolTip']],
            ['ChartOfCharacteristicTypes/Attribute', ['1/5>27/23>2/3'], '3/8>27/23>2/3', ['ToolTip', 'Use', 'FillValue']],
            ['ChartOfCharacteristicTypes/Attribute', ['1/5>25/21>2/3'], '3/8>27/23>2/3', ['FillFromFillingValue']],
            ['ChartOfCharacteristicTypes/Attribute', ['2/6>27/23>2/3'], '3/8>27/23>2/3', ['Mask']],
            ['ChartOfCharacteristicTypes/Attribute', ['8/5>27/23>2/3'], '3/8>27/23>2/3',
                f === '83' ? ['FillFromFillingValue', 'FillValue'] : []],
            // Cells of earlier members known as a constant from the few seen before (Альфа: an indexed attribute).
            ['ChartOfCharacteristicTypes/Attribute', ['6/4>25/21>2/3'], '8/5>27/23>2/3', ['Indexing', 'FullTextSearch']],
            ['AccumulationRegister/Attribute', ['2/4>25/21>2/3'], '4/6>27/23>2/3', ['FullTextSearch']],
            ['Task/Attribute', ['1/4>25/21>2/3'], '8/5>27/23>2/3', ['FullTextSearch']],
            ['BusinessProcess/Attribute', ['1/4>25/21>2/3'], '8/5>27/23>2/3', ['FullTextSearch']],
            ['Task/AddressingAttribute', ['3/5>25/21>2/3'], '4/6>27/23>2/3', ['PasswordMode', 'Format', 'EditFormat', 'ToolTip',
                'MarkNegatives', 'Mask', 'MultiLine', 'ExtendedEdit', 'MinValue', 'MaxValue', 'FillFromFillingValue', 'FillValue', 'FillChecking',
                'ChoiceFoldersAndItems', 'ChoiceParameterLinks', 'ChoiceParameters', 'QuickChoice', 'ChoiceForm', 'LinkByType']]
        ].forEach(function (entry) {
            var shapes = accountKinds[entry[0]], current = shapes && shapes[entry[2]];
            if (!current) return;
            entry[1].forEach(function (signature) {
                var legacy = shapes[signature];
                if (!legacy) return;
                entry[3].forEach(function (tag) {
                    if (!current.props[tag]) return;
                    var previous = legacy.props[tag];
                    legacy.props[tag] = Object.assign({}, current.props[tag], {
                        presence: previous ? previous.presence : { path: '@belong', present: ['0'] }
                    });
                    if (legacy.order.indexOf(tag) < 0) legacy.order.splice(legacy.order.indexOf('Characteristics'), 0, tag);
                });
            });
        });
        // The comment of a command stands in its name block beside the name, whatever the record's version.
        Object.keys(accountKinds).filter(function (kind) { return kind.endsWith('/Command'); }).forEach(function (kind) {
            Object.values(accountKinds[kind]).forEach(function (shape) {
                var name = shape.props.Name?.path;
                if (!/\.9\.2$/.test(name || '')) return;
                shape.props.Comment = { path: name.replace(/2$/, '4'), conv: 'str', presence: shape.props.Comment?.presence };
            });
        });
        ['4/5>9/4', '4/5>12/5'].forEach(function (signature) {
            var commonForm = accountKinds.CommonForm?.[signature];
            if (!commonForm) return;
            commonForm.props.ExtendedPresentation = Object.assign({}, commonForm.props.ExtendedPresentation, { path: '.1.2', conv: 'loc', older: '<ExtendedPresentation/>' });
            commonForm.props.Explanation = Object.assign({}, commonForm.props.Explanation, { path: '.1.3', conv: 'loc', older: '<Explanation/>' });
        });
        var legacyProcess = accountKinds.BusinessProcess?.['25/42'];
        if (legacyProcess) propertyDefaults(legacyProcess.props, { DataLockFields: '' });
        [['Catalog', '57/61>0/2', ['54/59>0/2', '55/59>0/2']],
            ['Document', '40/53>0/2', ['38/51>0/2', '39/51>0/2', '40/53>0/2']],
            ['ChartOfCharacteristicTypes', '34/59>0/2', ['34/59>0/2']],
            ['ExchangePlan', '37/51', ['37/51']],
            ['ChartOfAccounts', '32/57>0/2', ['32/57>0/2']],
            ['ChartOfCalculationTypes', '35/63>0/2', ['35/63>0/2']],
            ['BusinessProcess', '30/49', ['30/49']],
            ['Task', '33/52', ['33/52']]].forEach(function (entry) {
            var tag = 'ChoiceDataGetModeOnInputByString', choiceMode = R.kinds['85']?.[entry[0]]?.[entry[1]]?.props[tag];
            if (!choiceMode) return;
            entry[2].forEach(function (signature) {
                var legacy = accountKinds[entry[0]]?.[signature];
                if (legacy?.props[tag]) legacy.props[tag] = choiceMode;
            });
        });
        var afterHistoryTag = 'ExecuteAfterWriteDataHistoryVersionProcessing';
        var afterHistoryOff = '<' + afterHistoryTag + '>false</' + afterHistoryTag + '>';
        var afterHistoryOn = '<' + afterHistoryTag + '>true</' + afterHistoryTag + '>';
        [
            ['ExchangePlan', '37/51', '.1.48'],
            ['ExchangePlan', '35/49', '.1.48'],
            ['Catalog', '56/61>0/2', '.1.60'],
            ['Document', '40/53>0/2', '.1.52'],
            ['ChartOfCharacteristicTypes', '34/59>0/2', '.1.58'],
            ['Task', '33/52', '.1.51'],
            ['Catalog', '57/61>0/2', '.1.60'],
            ['InformationRegister', '33/39>0/2', '.1.38'],
            ['BusinessProcess', '30/49', '.1.48'],
            ['ChartOfCalculationTypes', '35/63>0/2', '.1.62'],
            ['Constant', '16/17>27/23>2/3', '.1.16']
        ].forEach(function ([kind, signature, path]) {
            var shape = accountKinds[kind]?.[signature];
            var previous = shape?.props[afterHistoryTag];
            if (previous?.conv !== 'const') return;
            shape.props[afterHistoryTag] = { path: path, conv: 'map', map: { '0': afterHistoryOff, '1': afterHistoryOn },
                presence: previous.presence, recordSignature: signature, signatureDefault: previous.value };
        });
        [
            ['ChoiceHistoryOnInput', '.0.1.22', ['Auto', 'DontUse'], [
                ['InformationRegister/Attribute', '5/7>27/23>2/3'],
                ['AccumulationRegister/Dimension', '8/6>27/23>2/3'],
                ['AccumulationRegister/Resource', '5/3>27/23>2/3'],
                ['AccountingRegister/Resource', '2/6>27/23>2/3']
            ]],
            ['PasswordMode', '.0.1.2', ['false', 'true'], [
                ['Document/Attribute', '6/7>27/23>2/3'],
                ['InformationRegister/Dimension', '10/9>27/23>2/3'],
                ['AccumulationRegister/Dimension', '8/6>27/23>2/3'],
                ['AccumulationRegister/Resource', '5/3>27/23>2/3'],
                ['AccountingRegister/Resource', '2/6>27/23>2/3']
            ]],
            ['MarkNegatives', '.0.1.5', ['false', 'true'], [
                ['InformationRegister/Dimension', '10/9>27/23>2/3'],
                ['AccumulationRegister/Dimension', '8/6>27/23>2/3']
            ]],
            ['FullTextSearch', '.0.5', ['DontUse', 'Use'], [
                ['AccountingRegister/Resource', '2/6>27/23>2/3']
            ]]
        ].forEach(function ([tag, path, values, forms]) {
            var map = Object.fromEntries(values.map(function (value, code) {
                return [String(code), '<' + tag + '>' + value + '</' + tag + '>'];
            }));
            forms.forEach(function ([kind, signature]) {
                var shape = accountKinds[kind]?.[signature];
                var previous = shape?.props[tag];
                if (previous?.conv !== 'const') return;
                shape.props[tag] = { path: path, conv: 'map', map: map, presence: previous.presence,
                    recordSignature: signature, signatureDefault: previous.value };
            });
        });
        var dimensionReduction = accountKinds['InformationRegister/Dimension']?.['10/9>27/23>2/3']?.props.TypeReductionMode;
        if (dimensionReduction?.map) dimensionReduction.map['2'] = '<TypeReductionMode>Deny</TypeReductionMode>';
        var enumeration = accountKinds.Enum?.['19/20>0/2'];
        if (enumeration) {
            var enumProps = Object.assign({}, enumeration.props);
            var enumSlots = { UseStandardCommands: 7, DefaultListForm: 10, DefaultChoiceForm: 11, ChoiceMode: 12 };
            Object.keys(enumSlots).forEach(function (tag) {
                enumProps[tag] = Object.assign({}, enumProps[tag], { path: '.1.' + enumSlots[tag] });
            });
            propertyDefaults(enumProps, { QuickChoice: 'true', AuxiliaryListForm: '', AuxiliaryChoiceForm: '',
                ListPresentation: '', ExtendedListPresentation: '', Explanation: '', ChoiceHistoryOnInput: 'Auto' });
            delete enumProps.StandardAttributes;
            accountKinds.Enum['12/13>0/2'] = Object.assign({}, enumeration, { props: enumProps,
                internal: enumeration.internal.replace('{@.1.8}', '{@.1.9}').replace('{@.1.7}', '{@.1.8}')
            });
        }
        var legacyManagedForm = accountKinds.Form?.['1/2>0/3>12/5'];
        if (legacyManagedForm?.props.ExtendedPresentation) {
            legacyManagedForm.props.ExtendedPresentation = Object.assign({}, legacyManagedForm.props.ExtendedPresentation, {
                path: '.1.1.1.4', conv: 'loc'
            });
        }
        var documentAttributes = accountKinds['Document/Attribute'];
        var legacyDocumentAttribute = documentAttributes?.['3/4>25/21>2/3']?.props;
        if (legacyDocumentAttribute) {
            var currentDocumentAttribute = documentAttributes['3/4>27/23>2/3'].props;
            legacyDocumentAttribute.FillValue.path = '.0.1.19';
            legacyDocumentAttribute.FillFromFillingValue = currentDocumentAttribute.FillFromFillingValue;
            legacyDocumentAttribute.FillChecking = currentDocumentAttribute.FillChecking;
        }
        var legacyDocumentColumn = documentAttributes?.['6/4>25/21>2/3']?.props;
        if (legacyDocumentColumn) {
            var currentDocumentColumn = documentAttributes['6/4>27/23>2/3'].props;
            legacyDocumentColumn.ChoiceParameterLinks = currentDocumentColumn.ChoiceParameterLinks;
            legacyDocumentColumn.ChoiceParameters = currentDocumentColumn.ChoiceParameters;
        }
        var informationRegisters = accountKinds.InformationRegister;
        var currentInformationRegister = informationRegisters?.['33/39>0/2']?.props;
        if (currentInformationRegister) {
            var register29 = informationRegisters['29/36>0/2']?.props;
            if (register29) ['AuxiliaryRecordForm', 'AuxiliaryListForm', 'StandardAttributes'].forEach(function (tag) {
                register29[tag] = Object.assign({}, currentInformationRegister[tag], { presence: register29[tag]?.presence });
            });
            var register30 = informationRegisters['30/37>0/2']?.props;
            if (register30) register30.FullTextSearch = currentInformationRegister.FullTextSearch;
            var register32 = informationRegisters['32/37>0/2']?.props;
            if (register32) register32.ListPresentation = currentInformationRegister.ListPresentation;
        }
        // A borrowed object's explicit values use their own property states.
        [
            [informationRegisters, 'WriteMode', '09c412e0-0f30-11d6-a3c7-0050bae0a776'],
            [informationRegisters, 'Synonym', 'cf4abea3-37b2-11d4-940f-008048da11f9', '3'],
            [accountKinds.DocumentJournal, 'RegisteredDocuments', 'ed852bb0-0b24-11d6-b9b8-0050bae0a95d']
        ].forEach(function (entry) {
            Object.values(entry[0] || {}).forEach(function (shape) {
                var rule = shape.props[entry[1]];
                if (!rule) return;
                shape.props[entry[1]] = Object.assign({}, rule, {
                    presence: Object.assign({ path: '@belong', present: ['0', 'undef'] }, rule.presence, {
                        adopted: { path: '@ps:' + entry[2], present: [entry[3] || '2'] }
                    })
                });
            });
        });
        var informationDimensions = accountKinds['InformationRegister/Dimension'];
        var informationDimension9 = informationDimensions?.['9/8>27/23>2/3']?.props;
        var informationDimensionHistory = informationDimensions?.['10/9>27/23>2/3']?.props.ChoiceHistoryOnInput;
        if (informationDimension9?.ChoiceHistoryOnInput && informationDimensionHistory) {
            informationDimension9.ChoiceHistoryOnInput = Object.assign({}, informationDimensionHistory, {
                presence: informationDimension9.ChoiceHistoryOnInput.presence
            });
        }
        var informationDimension25 = informationDimensions?.['6/7>25/21>2/3']?.props;
        if (informationDimension25) {
            var informationDimension27 = informationDimensions['6/7>27/23>2/3'].props;
            informationDimension25.ChoiceParameterLinks = informationDimension27.ChoiceParameterLinks;
            informationDimension25.ChoiceParameters = informationDimension27.ChoiceParameters;
        }
        var informationAttributes = accountKinds['InformationRegister/Attribute'];
        var informationAttribute = informationAttributes?.['3/5>27/23>2/3']?.props;
        if (informationAttribute) informationAttribute.FullTextSearch.path = '.0.3';
        var informationResources = accountKinds['InformationRegister/Resource'];
        var informationAttribute27 = informationAttributes?.['5/7>27/23>2/3']?.props;
        if (informationAttribute27) ['PasswordMode', 'MarkNegatives'].forEach(function (tag) {
            informationAttribute27[tag] = Object.assign({}, informationResources['7/5>27/23>2/3'].props[tag],
                { presence: informationAttribute27[tag].presence });
        });
        var legacyInformationResource = informationResources?.['5/4>27/23>2/3']?.props;
        if (legacyInformationResource) legacyInformationResource.MarkNegatives = Object.assign({}, informationResources['8/7>27/23>2/3'].props.MarkNegatives, { presence: undefined });
        var characteristicKinds = accountKinds.ChartOfCharacteristicTypes || {};
        var characteristic32 = characteristicKinds['32/56>0/2'];
        var characteristic34 = characteristicKinds['34/59>0/2'];
        ['27/51>0/2', '32/56>0/2', '34/59>0/2'].forEach(function (signature) {
            var shape = characteristicKinds[signature];
            if (!shape) return;
            var props = shape.props;
            props.BasedOn = { path: '.1.15', conv: 'mdrefs', presence: props.BasedOn?.presence };
            // Version 27 ends before the data lock field list, which exports as an empty list.
            var lock = signature === '27/51>0/2' ? { conv: 'const', value: '<DataLockFields/>' } : { path: '.1.52.1', conv: 'fields' };
            props.DataLockFields = Object.assign(lock, { presence: props.DataLockFields?.presence });
        });
        if (characteristic32 && characteristic34) {
            characteristic32.children = characteristic34.children;
            characteristic32.props.ChoiceHistoryOnInput = Object.assign({}, characteristic34.props.ChoiceHistoryOnInput, {
                presence: characteristic32.props.ChoiceHistoryOnInput.presence
            });
        }
        // A checked property has its own state, even when its value equals the
        // default. Native single-property extensions distinguish these masks.
        [
            ['CommandGroup', '3/7', { Category: 'a6284a90-aa5c-4d44-80e6-b7d30b01ae78' }],
            ['AccountingRegister/Dimension', '6/7>27/23>2/3', { Balance: '3ea6b350-4e3e-431e-a01b-42c34ee6d55c' }],
            ['AccountingRegister/Resource', '2/6>27/23>2/3', { Balance: '3ea6b350-4e3e-431e-a01b-42c34ee6d55c' }],
            ['AccountingRegister', '22/31>0/2', {
                ChartOfAccounts: '49a60f90-8cea-4f00-b542-d284509e6eee',
                Correspondence: '48a45237-e4f6-4b7a-91d7-c63bc5d023d5',
                PeriodAdjustmentLength: 'f232967b-c621-455e-a842-8a1c3e91f797'
            }],
            ['ChartOfCalculationTypes', '35/63>0/2', {
                CodeLength: '37f2fa9d-b276-11d4-9435-004095e12fc7',
                DescriptionLength: '37f2fa9f-b276-11d4-9435-004095e12fc7',
                DependenceOnCalculationTypes: '62e9b78b-2fa1-4984-bab6-1a90a69d2dee',
                ActionPeriodUse: 'd029903f-b2ae-4120-ae74-097811c24fc6'
            }],
            ['ChartOfCharacteristicTypes', '34/59>0/2', {
                CodeAllowedLength: 'bf9cc511-eb2a-48b6-a666-7afb78b83f36',
                DescriptionLength: '37f2fa9f-b276-11d4-9435-004095e12fc7',
                Type: 'b1053250-abe6-11d4-9434-004095e12fc7'
            }],
            ['ExchangePlan', '37/51', {
                CodeLength: '10a89e58-99bd-4f95-9a1f-5cf708839f4e',
                CodeAllowedLength: 'bf9cc511-eb2a-48b6-a666-7afb78b83f36',
                DescriptionLength: '0312e6ae-6614-4843-8724-a1becd1110d1'
            }],
            ['Document', '40/53>0/2', { NumberLength: '490eb6bd-24c4-4943-82aa-d0c4b666861b' }],
            ['ChartOfAccounts', '32/57>0/2', {
                ExtDimensionTypes: '9f661c27-0d81-4c62-8cd7-244ddc08bbcb',
                MaxExtDimensionCount: '0ed584f0-f683-4c88-a705-9542c1297359',
                CodeLength: '37f2fa9d-b276-11d4-9435-004095e12fc7',
                DescriptionLength: '37f2fa9f-b276-11d4-9435-004095e12fc7',
                OrderLength: 'a68050bb-abb0-4f4a-93b0-7512211e20e1'
            }],
            ['Task', '33/52', {
                DescriptionLength: '37f2fa9f-b276-11d4-9435-004095e12fc7',
                NumberType: '069171dd-c9aa-4c92-99a0-dd54e2ab3df7',
                NumberAllowedLength: 'c6c9689d-2978-42e8-863f-0280c6a85b56'
            }],
            ['BusinessProcess', '30/49', {
                NumberLength: '490eb6bd-24c4-4943-82aa-d0c4b666861b',
                NumberType: '6bf0e946-bc0a-4c14-ae2a-ef91a97130e6',
                NumberAllowedLength: 'c6c9689d-2978-42e8-863f-0280c6a85b56'
            }]
        ].forEach(function (entry) {
            var shape = accountKinds[entry[0]] && accountKinds[entry[0]][entry[1]];
            if (!shape) return;
            Object.keys(entry[2]).forEach(function (tag) {
                shape.props[tag] = Object.assign({}, shape.props[tag], {
                    presence: { path: '@ps:' + entry[2][tag], present: ['2'], belong: ['0'] }
                });
            });
        });
        var autoUse = accountKinds.CommonAttribute?.['5/15>27/23>2/3']?.props.AutoUse;
        if (autoUse) autoUse.presence = Object.assign({}, autoUse.presence, {
            adopted: { path: '@ps:e481e723-7547-4017-9589-f208239231ff', present: ['2'] }
        });
        var checkedExchange = accountKinds.ExchangePlan && accountKinds.ExchangePlan['37/51'];
        if (f === '83' && checkedExchange && R.kinds['85']?.ExchangePlan?.['37/51']) {
            checkedExchange.props.IncludeConfigurationExtensions = R.kinds['85'].ExchangePlan['37/51'].props.IncludeConfigurationExtensions;
        }
        if (checkedExchange && checkedExchange.order.indexOf('ExtendedConfigurationObject') >= 0) {
            checkedExchange.order = checkedExchange.order.filter(function (tag) { return tag !== 'ExtendedConfigurationObject'; });
            checkedExchange.order.splice(checkedExchange.order.indexOf('Comment') + 1, 0, 'ExtendedConfigurationObject');
        }
        var checkedTask = accountKinds.Task && accountKinds.Task['33/52'];
        if (checkedTask) {
            checkedTask.props.ExtendedConfigurationObject = {
                path: '@eco', conv: 'ref',
                presence: { path: '@ps:9595ddd6-e72c-47ad-a156-672db811628c', present: ['2'] }
            };
            checkedTask.order = checkedTask.order.filter(function (tag) { return tag !== 'ExtendedConfigurationObject'; });
            checkedTask.order.splice(checkedTask.order.indexOf('Comment') + 1, 0, 'ExtendedConfigurationObject');
        }
        // Native independent-form extensions use distinct Extended states for
        // each default/auxiliary slot and for the two editable presentations.
        // Their XML values imply the state; no explicit PropertyState is emitted.
        var extendedForms = {
            DefaultObjectForm: 'b69601f3-4cf6-11d4-9415-008048da11f9',
            DefaultFolderForm: 'b69601f4-4cf6-11d4-9415-008048da11f9',
            DefaultListForm: 'b69601f5-4cf6-11d4-9415-008048da11f9',
            DefaultChoiceForm: 'b69601f6-4cf6-11d4-9415-008048da11f9',
            DefaultFolderChoiceForm: '2b191b80-4ada-11d6-a3c9-0050bae0a776',
            AuxiliaryObjectForm: '98388ad1-7b6f-4049-bfdb-02b3e3789cdc',
            AuxiliaryFolderForm: '53c0f725-cc2e-4a43-a19b-3740401a996b',
            AuxiliaryListForm: '367b60f5-2ad5-4399-a6b0-3dd8e4ac3650',
            AuxiliaryChoiceForm: '4f0c02fe-c9da-4f51-ae93-e69119d4eb2c',
            AuxiliaryFolderChoiceForm: '8c626437-9d8e-44dc-b70d-fc827b097643',
            ObjectPresentation: 'd79e10d1-ebb6-46c3-a053-55c3b7248b7e',
            ListPresentation: 'b894dce6-9f10-45d6-958f-45993525a044'
        };
        [['Catalog', '57/61>0/2'], ['ChartOfCharacteristicTypes', '34/59>0/2'],
            ['ChartOfAccounts', '32/57>0/2'], ['Document', '40/53>0/2'], ['Task', '33/52'],
            ['InformationRegister', '33/39>0/2', ['DefaultListForm']]].forEach(function (entry) {
            var shape = accountKinds[entry[0]] && accountKinds[entry[0]][entry[1]];
            if (!shape) return;
            (entry[2] || Object.keys(extendedForms)).forEach(function (tag) {
                if (!shape.props[tag]) return;
                var id = extendedForms[tag];
                shape.props[tag] = Object.assign({}, shape.props[tag], {
                    presence: { path: '@ps:' + id, present: ['3'], belong: ['0'] }
                });
            });
        });
        // Adopted objects can retain populated standard-attribute data without
        // exporting it. The stored-data marker does not make it an extension.
        [['Catalog', '57/61>0/2'], ['ChartOfCharacteristicTypes', '34/59>0/2'],
            ['Document', '40/53>0/2'], ['ChartOfAccounts', '32/57>0/2'], ['Task', '33/52']].forEach(function (entry) {
            var shape = accountKinds[entry[0]] && accountKinds[entry[0]][entry[1]];
            if (shape && shape.props.StandardAttributes) shape.props.StandardAttributes = Object.assign({}, shape.props.StandardAttributes, {
                presence: {
                    path: shape.props.StandardAttributes.path.replace(/\.1$/, '.0'), present: ['1'],
                    adopted: { path: '@belong', present: ['0'] }
                }
            });
        });
        var accounts = accountKinds.ChartOfAccounts && accountKinds.ChartOfAccounts['32/57>0/2'];
        if (accounts && accounts.order.indexOf('ExtendedConfigurationObject') > accounts.order.indexOf('ExtDimensionTypes')) {
            accounts.order = accounts.order.filter(function (tag) { return tag !== 'ExtendedConfigurationObject'; });
            accounts.order.splice(accounts.order.indexOf('Comment') + 1, 0, 'ExtendedConfigurationObject');
        }
        if (accounts) [
            ['AuxiliaryObjectForm', '.1.40', 'ref'], ['AuxiliaryListForm', '.1.41', 'ref'],
            ['AuxiliaryChoiceForm', '.1.42', 'ref'], ['BasedOn', '.1.18', 'mdrefs'], ['DataLockFields', '.1.50.1', 'fields']
        ].forEach(function (entry) {
            var tag = entry[0];
            accounts.props[tag] = Object.assign({}, accounts.props[tag], { path: entry[1], conv: entry[2] });
        });
        ['13/5', '14/6', '0/2>13/5', '0/2>14/6'].forEach(function (signature) {
            var form = accountKinds.Form && accountKinds.Form[signature];
            if (!form) return;
            var prefix = signature.indexOf('>') >= 0 ? '.1.1' : '.1';
            form.props.ObjectBelonging = { conv: 'const', value: '<ObjectBelonging>Adopted</ObjectBelonging>',
                presence: { path: '@belong', present: ['1'] } };
            if (form.order.indexOf('ObjectBelonging') < 0) form.order.unshift('ObjectBelonging');
            form.props.ExtendedConfigurationObject = { path: '@eco', conv: 'ref',
                presence: { path: '@ps:9595ddd6-e72c-47ad-a156-672db811628c', present: ['2'] } };
            if (form.order.indexOf('ExtendedConfigurationObject') < 0) form.order.splice(form.order.indexOf('Comment') + 1, 0, 'ExtendedConfigurationObject');
            form.props.Synonym = { path: prefix + '.1.3', conv: 'loc',
                presence: { path: '@ps:cf4abea3-37b2-11d4-940f-008048da11f9', present: ['2', '3'], belong: ['0'] } };
            // Adopted ordinary forms inherit their type; managed forms name it.
            form.props.FormType = { path: prefix + '.3', conv: 'map',
                map: { '0': '<FormType>Ordinary</FormType>', '1': '<FormType>Managed</FormType>' },
                presence: { path: '@ps:e3331ed0-3854-478d-b6b5-4f14acdd6edb', present: ['2'], belong: ['0'] } };
            if (form.props.UsePurposes) form.props.UsePurposes = Object.assign({}, form.props.UsePurposes, {
                presence: { path: '@belong', present: ['0'] }
            });
        });
        var forms = accountKinds.Form || {}, commonForms = accountKinds.CommonForm || {};
        var wrappedForm = forms['1/2>0/3>13/5'];
        if (wrappedForm) {
            var wrappedProps = wrappedForm.props;
            wrappedProps.Synonym.presence.adopted = { path: '@ps:cf4abea3-37b2-11d4-940f-008048da11f9', present: ['2', '3'] };
            wrappedProps.FormType.presence = forms['0/2>13/5'].props.FormType.presence;
            wrappedProps.ExtendedPresentation.presence.adopted = { path: '@ps:c9ba86bf-a1e7-440f-9450-adb61f886f88', present: ['3'] };
        }
        var ordinaryWrapped = forms['0/2>9/4'], directForm = forms['13/5'], nestedOrdinary = forms['1/2>0/3>9/4'];
        if (ordinaryWrapped && directForm) {
            ordinaryWrapped.props.FormType = { path: '.1.1.3', conv: 'map',
                map: { '0': '<FormType>Ordinary</FormType>', '1': '<FormType>Managed</FormType>' } };
            ordinaryWrapped.props.IncludeHelpInContents = Object.assign({}, directForm.props.IncludeHelpInContents, {
                path: '.1.1.2', presence: ordinaryWrapped.props.IncludeHelpInContents.presence
            });
            forms['9/4'] = Object.assign({}, directForm, { props: Object.assign({}, directForm.props, {
                UsePurposes: ordinaryWrapped.props.UsePurposes
            }) });
        }
        if (nestedOrdinary && directForm) {
            nestedOrdinary.props.IncludeHelpInContents = Object.assign({}, directForm.props.IncludeHelpInContents, {
                path: '.1.1.1.2', presence: nestedOrdinary.props.IncludeHelpInContents.presence
            });
        }
        var commonManaged = commonForms['4/5>14/6'];
        var commonManagedFlag = R.kinds['85']?.CommonForm?.['4/5>14/6']?.props.UseStandardCommands;
        if (f === '83' && commonManaged?.props.UseStandardCommands && commonManagedFlag) {
            commonManaged.props.UseStandardCommands = Object.assign({}, commonManagedFlag, {
                presence: commonManaged.props.UseStandardCommands.presence
            });
        }
        var commonOrdinary = commonForms['4/5>9/4'];
        if (commonOrdinary) {
            var oldCommonProps = Object.assign({}, commonOrdinary.props, {
                IncludeHelpInContents: Object.assign({}, commonOrdinary.props.IncludeHelpInContents, { path: '.1.2.2' }),
                UseStandardCommands: { conv: 'const', value: '<UseStandardCommands>true</UseStandardCommands>' }
            });
            ['Name', 'Synonym', 'Comment'].forEach(function (tag, index) {
                oldCommonProps[tag] = Object.assign({}, commonOrdinary.props[tag], { path: '.1.2.1.' + (index + 2) });
            });
            // The 1/3 wrapper carries the form after a list of document references.
            commonForms['1/3>7/3'] = Object.assign({}, commonOrdinary, { props: oldCommonProps });
        }
        var constants = accountKinds.Constant || {};
        var constant14 = constants['14/12>27/23>2/3'], constant25 = constants['14/12>25/21>2/3'];
        if (constant25 && constant25.props.Comment) constant25.props.Comment.path = '.1.1.1.1.4';
        if (constant14 && constant25?.props.DataLockControlMode) {
            constant14.props.DataLockControlMode = Object.assign({}, constant25.props.DataLockControlMode, {
                presence: { path: '@belong', present: ['0'] }
            });
        }
        if (constant14 && constants['16/17>27/23>2/3']) constant14.props.FillChecking = constants['16/17>27/23>2/3'].props.FillChecking;
        var constantShape = '15/15>27/23>2/3';
        var constant15 = constants[constantShape], fullConstant = R.kinds['85']?.Constant?.[constantShape];
        if (f === '83' && constant15 && fullConstant) {
            // The short rule was learned from a borrowed constant of the same record version.
            var constantProps = Object.assign({}, constant15.props);
            fullConstant.order.forEach(function (tag) {
                if (!constantProps[tag]) constantProps[tag] = Object.assign({}, fullConstant.props[tag], {
                    presence: { path: '@belong', present: ['0'] }
                });
            });
            constants[constantShape] = Object.assign({}, constant15, { order: fullConstant.order.slice(), props: constantProps });
            constant15 = constants[constantShape];
        }
        if (constant15 && constants['16/17>27/23>2/3']) {
            ['DefaultForm', 'DataLockControlMode'].forEach(function (tag) {
                var rule = constants['16/17>27/23>2/3'].props[tag];
                constant15.props[tag] = Object.assign({}, rule, { presence: constant15.props[tag]?.presence });
            });
        }
        ['56/61>0/2', '57/61>0/2'].forEach(function (signature) {
            var catalog = (accountKinds.Catalog || {})[signature];
            var choiceMode = catalog && catalog.props.ChoiceDataGetModeOnInputByString;
            if (!choiceMode) return;
            catalog.props.ChoiceDataGetModeOnInputByString = {
                path: '.1.56.2', conv: 'map', older: '<ChoiceDataGetModeOnInputByString>Directly</ChoiceDataGetModeOnInputByString>',
                presence: choiceMode.presence, map: {
                    '0': '<ChoiceDataGetModeOnInputByString>Directly</ChoiceDataGetModeOnInputByString>',
                    '1': '<ChoiceDataGetModeOnInputByString>Background</ChoiceDataGetModeOnInputByString>'
                }
            };
        });
        var functionalOption = (accountKinds.FunctionalOption || {})['2/5'];
        if (functionalOption) {
            functionalOption.props.Location.presence = {
                path: '@ps:98eafc16-765b-49e5-95c7-1f2a20625a01', present: ['2'], belong: ['0']
            };
            functionalOption.props.Content.presence = {
                path: '@ps:93a0e223-71ec-4c9d-8020-a62842ce0560', present: ['3'], belong: ['0']
            };
            functionalOption.props.PrivilegedGetMode = {
                path: '.1.4', conv: 'map', older: '<PrivilegedGetMode>true</PrivilegedGetMode>',
                presence: functionalOption.props.PrivilegedGetMode.presence, map: {
                    '0': '<PrivilegedGetMode>false</PrivilegedGetMode>', '1': '<PrivilegedGetMode>true</PrivilegedGetMode>'
                }
            };
        }
        var catalog55 = catalogShapes['55/59>0/2'];
        if (catalog55 && catalogShapes['57/61>0/2']) {
            var catalog57 = catalogShapes['57/61>0/2'];
            ['HierarchyType', 'IncludeHelpInContents', 'DefaultFolderChoiceForm'].forEach(function (tag) {
                catalog55.props[tag] = Object.assign({}, catalog57.props[tag], { presence: catalog55.props[tag]?.presence });
            });
            if (!catalog55.order.includes('DescriptionLength')) {
                catalog55.props.DescriptionLength = { path: '.1.19', conv: 'lit', presence: { path: '@belong', present: ['0'] } };
                catalog55.order.splice(catalog55.order.indexOf('CodeLength') + 1, 0, 'DescriptionLength');
            }
        }
        var taskAttributes = accountKinds['Task/Attribute'] || {};
        var taskAttribute2 = taskAttributes['2/5>27/23>2/3'], taskAttribute3 = taskAttributes['3/7>27/23>2/3'];
        if (taskAttribute2 && taskAttribute3) {
            // The shorter record retains the attribute body and three flags. Adopted attributes keep their compact XML.
            taskAttribute3.order.forEach(function (tag) {
                if (taskAttribute2.props[tag]) return;
                taskAttribute2.props[tag] = Object.assign({}, taskAttribute3.props[tag], {
                    presence: { path: '@belong', present: ['0'] }
                });
            });
            taskAttribute2.order = taskAttribute3.order.slice();
            taskAttribute2.order.splice(taskAttribute2.order.indexOf('Type'), 0, 'ExtendedConfigurationObject');
        }
        var sectionSignature = '1/3>11/9>0/2', attributeSignature = '8/5>27/23>2/3';
        var legacyTaskSectionSignature = '0/2>11/9>0/2';
        var legacyTaskSection = R.kinds['85']?.['Task/TabularSection']?.[legacyTaskSectionSignature];
        if (f === '83' && legacyTaskSection && accountKinds['Task/TabularSection']) {
            accountKinds['Task/TabularSection'][legacyTaskSectionSignature] ||= legacyTaskSection;
        }
        var taskSections = accountKinds['Task/TabularSection'];
        var shortTaskSection = taskSections?.[legacyTaskSectionSignature];
        var taskToolTip = taskSections?.[sectionSignature]?.props.ToolTip;
        if (shortTaskSection && taskToolTip) {
            taskSections[legacyTaskSectionSignature] = Object.assign({}, shortTaskSection, {
                props: Object.assign({}, shortTaskSection.props, { ToolTip: taskToolTip })
            });
        }
        var section = accountKinds['Catalog/TabularSection'] && accountKinds['Catalog/TabularSection'][sectionSignature];
        var attribute = accountKinds['Catalog/Attribute'] && accountKinds['Catalog/Attribute'][attributeSignature];
        var characteristicSections = accountKinds['ChartOfCharacteristicTypes/TabularSection'] || {};
        Object.keys(characteristicSections).forEach(function (sig) {
            var props = characteristicSections[sig].props;
            if (props.Use && section && section.props.Use) props.Use = Object.assign({}, section.props.Use);
        });
        if (accounts && section && attribute) {
            var sectionProps = Object.assign({}, section.props);
            delete sectionProps.Use;
            sectionProps.LineNumberLength = Object.assign({}, sectionProps.LineNumberLength, { path: '.0.2', conv: 'lit' });
            (accountKinds['ChartOfAccounts/TabularSection'] ||= {})[sectionSignature] = Object.assign({}, section, {
                props: sectionProps, order: section.order.filter(function (tag) { return tag !== 'Use'; }),
                internal: section.internal.replace(/CatalogTabularSection/g, 'ChartOfAccountsTabularSection')
            });
            (accountKinds['ChartOfAccounts/Attribute'] ||= {})[attributeSignature] = attribute;
            if (accounts.children.indexOf('TabularSection') < 0) accounts.children = ['Attribute', 'TabularSection'].concat(accounts.children.slice(1));
        }
        if (accounts && accounts.props.OrderLength.path === accounts.props.CodeLength.path) {
            accounts.props.OrderLength = Object.assign({}, accounts.props.OrderLength, { path: '.1.25' });
        }
        var flag = (accountKinds['ChartOfAccounts/AccountingFlag'] || {})['6/3>27/23>2/3'];
        if (flag) {
            flag.props.Comment = Object.assign({}, flag.props.Comment, { path: '.0.1.1.1.4' });
            flag.props.FillValue = Object.assign({}, flag.props.FillValue, { path: '.0.1.19' });
            // The flag of an extra dimension has the same record; the learned rules know no adopted one.
            var dimensionFlags = accountKinds['ChartOfAccounts/ExtDimensionAccountingFlag'];
            if (dimensionFlags?.['6/3>27/23>2/3']) dimensionFlags['6/3>27/23>2/3'] = flag;
        }
        /* an adopted accounting register leaves its correspondence and period adjustment to the base (Клиента: Международный, 2 of 2) */
        Object.keys(R.kinds[f].AccountingRegister || {}).forEach(function (sh) {
            var p = R.kinds[f].AccountingRegister[sh].props;
            /* as its chart of accounts in that shape (the older one: own only; the newer: always, Клиента Хозрасчетный) */
            var cp = p && p.ChartOfAccounts && p.ChartOfAccounts.presence;
            if (cp) ['Correspondence', 'PeriodAdjustmentLength'].forEach(function (n) { if (p[n] && !p[n].presence) p[n].presence = cp; });
        });
        /* the standard attributes of an extension's own object are always listed, as every other shape says; a shape learned only
         * from adopted ones knew no own one (ИсправлениеОшибок: 2 own documents of 2) */
        Object.keys(R.kinds[f]).forEach(function (k) {
            Object.keys(R.kinds[f][k]).forEach(function (sh) {
                var p = R.kinds[f][k][sh] && R.kinds[f][k][sh].props, pr = p && p.StandardAttributes && p.StandardAttributes.presence;
                if (pr && pr.path === '@belong' && pr.present && pr.present.indexOf('0') < 0) pr.present = pr.present.concat('0');
            });
        });
        // Empty calculation-register properties in the generated rules pointed to the comment.
        var crR = ((R.kinds[f].CalculationRegister || {})['21/33>0/2'] || {}).props;
        if (crR && crR.Comment) [
            ['DefaultListForm', '.1.23', 'ref'],
            ['AuxiliaryListForm', '.1.29', 'ref'],
            ['ListPresentation', '.1.30', 'loc'],
            ['ExtendedListPresentation', '.1.31', 'loc'],
            ['Explanation', '.1.32', 'loc']
        ].forEach(function (entry) {
            var p = crR[entry[0]];
            if (p && p.path === crR.Comment.path && p.conv === 'str') {
                crR[entry[0]] = Object.assign({}, p, { path: entry[1], conv: entry[2] });
            }
        });
        var calculationFields = [
            ['BasedOn', '.1.36', 'mdrefs'],
            ['AuxiliaryObjectForm', '.1.45', 'ref'],
            ['AuxiliaryListForm', '.1.46', 'ref'],
            ['AuxiliaryChoiceForm', '.1.47', 'ref'],
            ['ObjectPresentation', '.1.48', 'loc'],
            ['ExtendedObjectPresentation', '.1.49', 'loc'],
            ['ListPresentation', '.1.50', 'loc'],
            ['ExtendedListPresentation', '.1.51', 'loc'],
            ['Explanation', '.1.52', 'loc'],
            ['DataLockFields', '.1.56.1', 'fields']
        ];
        ['33/60>0/2', '35/63>0/2'].forEach(function (signature) {
            var props = accountKinds.ChartOfCalculationTypes?.[signature]?.props;
            if (!props?.Comment) return;
            calculationFields.forEach(function (entry) {
                var p = props[entry[0]];
                if (p && p.path === props.Comment.path && p.conv === 'str') {
                    props[entry[0]] = Object.assign({}, p, { path: entry[1], conv: entry[2] });
                }
            });
        });
        ['CalculationRegister/Resource', 'CalculationRegister/Dimension'].forEach(function (mk) {
            Object.keys(R.kinds[f][mk] || {}).forEach(function (s) {
                var mp = R.kinds[f][mk][s].props;
                if (mp.ToolTip && mp.ToolTip.path === '.0.1.6' && mp.ToolTip.conv === 'str') mp.ToolTip = { path: '.0.1.4', conv: 'loc' };
                if (mk === 'CalculationRegister/Resource' && s === '4/3>27/23>2/3' && mp.FullTextSearch && mp.FullTextSearch.conv === 'const')
                    mp.FullTextSearch = { path: '.0.2', conv: 'map', map: { '0': '<FullTextSearch>DontUse</FullTextSearch>', '1': '<FullTextSearch>Use</FullTextSearch>' } };
            });
        });
        /* a filter criterion learned from empty ones: its auxiliary form and three presentations follow the default form in cells 9…12
         * of its record (УНФ 8.5: ДокументыПоЗаказуПокупателя, Explanation in cell 12) */
        var fcR = ((R.kinds[f].FilterCriterion || {})['14/13>2/3'] || {}).props;
        if (fcR) [['AuxiliaryForm', '.1.9', 'ref'], ['ListPresentation', '.1.10', 'loc'], ['ExtendedListPresentation', '.1.11', 'loc'], ['Explanation', '.1.12', 'loc']].forEach(function (e) {
            var p = fcR[e[0]];
            if (p && p.path === '.1.5.1.4' && p.conv === 'str') fcR[e[0]] = Object.assign({}, p, { path: e[1], conv: e[2] });
        });
        // Version-54 catalog rules learned from empty values aliased these properties to the comment.
        var cat54 = ((R.kinds[f].Catalog || {})['54/59>0/2'] || {}).props;
        if (cat54 && cat54.Comment) [
            ['AuxiliaryObjectForm', '.1.26', 'ref'],
            ['AuxiliaryFolderForm', '.1.27', 'ref'],
            ['AuxiliaryListForm', '.1.28', 'ref'],
            ['AuxiliaryChoiceForm', '.1.29', 'ref'],
            ['AuxiliaryFolderChoiceForm', '.1.30', 'ref'],
            ['BasedOn', '.1.32', 'mdrefs'],
            ['DataLockFields', '.1.54.1', 'fields']
        ].forEach(function (entry) {
            var p = cat54[entry[0]];
            if (p && p.path === cat54.Comment.path && p.conv === 'str') {
                cat54[entry[0]] = Object.assign({}, p, { path: entry[1], conv: entry[2] });
            }
        });
        var catalog47 = ((R.kinds[f].Catalog || {})['47/53>0/2'] || {}).props;
        if (catalog47) ['AuxiliaryObjectForm', 'AuxiliaryFolderForm', 'AuxiliaryListForm',
            'AuxiliaryChoiceForm', 'AuxiliaryFolderChoiceForm'].forEach(function (tag, i) {
            if (catalog47[tag]) catalog47[tag] = Object.assign({}, catalog47[tag], { path: '.1.' + (26 + i), conv: 'ref' });
        });
        var cat53Shape = (R.kinds[f].Catalog || {})['53/58>0/2'];
        var cat53 = cat53Shape && cat53Shape.props;
        if (f === '83' && cat53Shape) cat53Shape.children = ['Attribute', 'TabularSection', 'Form', 'Template'];
        if (cat53 && cat53.StandardAttributes?.conv === 'unknown') {
            // The zero marker in this earlier descriptor also omits the whole block.
            cat53.StandardAttributes = { path: '.1.45.1', conv: 'stdattrs', presence: { path: '.1.45.0', present: ['1'] } };
        }
        var catalogLatest = catalogShapes['57/61>0/2'];
        if (catalogLatest) {
            var latestProps = catalogLatest.props, catalog46 = catalogShapes['46/53>0/2'];
            latestProps.Synonym = Object.assign({}, latestProps.Synonym, {
                presence: Object.assign({}, latestProps.Synonym.presence, {
                    adopted: { path: '@ps:cf4abea3-37b2-11d4-940f-008048da11f9', present: ['3'] }
                })
            });
            var auxiliaryForms = ['AuxiliaryObjectForm', 'AuxiliaryFolderForm', 'AuxiliaryListForm', 'AuxiliaryChoiceForm', 'AuxiliaryFolderChoiceForm'];
            if (catalog46) {
                // These properties occupy the same cells in the older record before adoption flags were added.
                auxiliaryForms.concat(['FoldersOnTop', 'UseStandardCommands', 'FullTextSearch', 'ObjectPresentation',
                    'ExtendedObjectPresentation', 'ListPresentation', 'ExtendedListPresentation', 'Explanation']).forEach(function (tag) {
                    catalog46.props[tag] = Object.assign({}, latestProps[tag], { presence: undefined });
                    if (auxiliaryForms.includes(tag)) catalog46.props[tag].requireKnownRef = true;
                });
                catalog46.props.StandardAttributes = { path: '.1.45.1', conv: 'stdattrs', presence: { path: '.1.45.0', present: ['1'] } };
            }
            if (cat53) {
                auxiliaryForms.forEach(function (tag) { cat53[tag] = latestProps[tag]; });
                // Versions 52 and 53 store their descriptor properties in the same positions.
                if (catalogShapes['52/58>0/2']) catalogShapes['52/58>0/2'] = Object.assign({}, cat53Shape, { props: Object.assign({}, cat53) });
            }
            if (cat54) cat54.FoldersOnTop = latestProps.FoldersOnTop;
            var catalog56 = catalogShapes['56/61>0/2'];
            if (catalog56) {
                catalog56.props.AuxiliaryFolderChoiceForm = latestProps.AuxiliaryFolderChoiceForm;
                catalog56.props.DataHistory = latestProps.DataHistory;
            }
        }
        var catalogAttributes = accountKinds['Catalog/Attribute'];
        var legacyUse = catalogAttributes?.['4/6>27/23>2/3']?.props;
        if (legacyUse) legacyUse.Use = Object.assign({}, catalogAttributes['6/8>27/23>2/3'].props.Use, { presence: legacyUse.Use?.presence });
        var catalogCommands = accountKinds['Catalog/Command'];
        var accountCommand = accountKinds['ChartOfAccounts/Command']?.['0/2>0/4>1/3>9/13']?.props;
        if (accountCommand) accountCommand.ToolTip = catalogCommands['0/2>0/4>1/3>9/13'].props.ToolTip;
        var legacyParameter = catalogCommands?.['0/2>0/4>1/3>8/12']?.props;
        if (legacyParameter) legacyParameter.ParameterUseMode = catalogCommands['0/2>0/4>1/3>9/13'].props.ParameterUseMode;
        var processorAttributes = accountKinds['DataProcessor/Attribute'];
        var legacyProcessorAttribute = processorAttributes?.['0/2>25/21>2/3']?.props;
        if (legacyProcessorAttribute) legacyProcessorAttribute.FillChecking = processorAttributes['0/2>27/23>2/3'].props.FillChecking;
        var reportAttributes = accountKinds['Report/Attribute'];
        var legacyReportAttribute = reportAttributes?.['0/2>25/21>2/3']?.props;
        if (legacyReportAttribute) {
            var currentReportAttribute = reportAttributes['0/2>27/23>2/3'].props;
            legacyReportAttribute.Type = currentReportAttribute.Type;
            legacyReportAttribute.MaxValue = currentReportAttribute.MaxValue;
            legacyReportAttribute.FillValue = currentReportAttribute.FillValue;
        }
        var cat54Attrs = cat54 && cat54.StandardAttributes;
        if (cat54Attrs && cat54Attrs.path === '.1.45.1' && cat54Attrs.presence && cat54Attrs.presence.path === '@belong') {
            // Like the later catalog records, {0} omits the whole block.
            cat54Attrs.presence = { path: '.1.45.0', present: ['1'], adopted: cat54Attrs.presence };
        }
        // Each checked catalog property has its own state; checking the code length does not check its type or allowed length.
        Object.keys(accountKinds.Catalog || {}).forEach(function (sig) {
            var props = accountKinds.Catalog[sig].props;
            [
                ['CodeLength', '37f2fa9d-b276-11d4-9435-004095e12fc7'],
                ['CodeType', '37f2fa9e-b276-11d4-9435-004095e12fc7'],
                ['DescriptionLength', '37f2fa9f-b276-11d4-9435-004095e12fc7'],
                ['CodeAllowedLength', 'bf9cc511-eb2a-48b6-a666-7afb78b83f36']
            ].forEach(function (entry) {
                var property = props[entry[0]];
                if (property && property.presence && /^@ps:/.test(property.presence.path)) {
                    var states = property.presence.present;
                    if (entry[0] !== 'CodeAllowedLength' && !states.includes('3')) states = states.concat('3');
                    props[entry[0]] = Object.assign({}, property, {
                        presence: Object.assign({}, property.presence, { path: '@ps:' + entry[1], present: states })
                    });
                }
            });
        });
        [['21/30>0/2', '.1.25', '.1.28'], ['22/31>0/2', '.1.26', '.1.29']].forEach(function (shape) {
            var accounting = ((R.kinds[f].AccountingRegister || {})[shape[0]] || {}).props;
            if (!accounting || !accounting.Comment) return;
            [['AuxiliaryListForm', shape[1], 'ref'], ['Explanation', shape[2], 'loc']].forEach(function (entry) {
                var p = accounting[entry[0]];
                if (p && p.path === accounting.Comment.path && p.conv === 'str') {
                    accounting[entry[0]] = Object.assign({}, p, { path: entry[1], conv: entry[2] });
                }
            });
        });
        var addressingComment = accountKinds['Task/AddressingAttribute']?.['4/6>27/23>2/3']?.props.Comment;
        if (addressingComment) addressingComment.path = '.0.1.1.1.4';
        var taskAttribute = accountKinds['Task/Attribute']?.['3/7>27/23>2/3'];
        var taskParentReference = accountKinds['Task/AddressingAttribute']?.['4/6>27/23>2/3']?.props.ExtendedConfigurationObject;
        if (taskAttribute && taskParentReference && !taskAttribute.order.includes('ExtendedConfigurationObject')) {
            taskAttribute.props.ExtendedConfigurationObject = taskParentReference;
            taskAttribute.order.splice(taskAttribute.order.indexOf('Comment') + 1, 0, 'ExtendedConfigurationObject');
        }
        var taskShape = R.kinds[f].Task?.['33/52'];
        if (taskShape && !taskShape.children.includes('Template')) {
            taskShape.children.splice(taskShape.children.indexOf('Form') + 1, 0, 'Template');
        }
        var task33 = taskShape?.props;
        if (task33 && task33.Comment) [
            ['BasedOn', '.1.30', 'mdrefs'],
            ['AuxiliaryObjectForm', '.1.35', 'ref'], ['AuxiliaryListForm', '.1.36', 'ref'],
            ['AuxiliaryChoiceForm', '.1.37', 'ref'], ['ObjectPresentation', '.1.38', 'loc'],
            ['ExtendedObjectPresentation', '.1.39', 'loc'], ['ExtendedListPresentation', '.1.41', 'loc'],
            ['Explanation', '.1.42', 'loc']
        ].forEach(function (entry) {
            var p = task33[entry[0]];
            if (p && p.path === task33.Comment.path && p.conv === 'str') {
                task33[entry[0]] = Object.assign({}, p, { path: entry[1], conv: entry[2] });
            }
        });
        // The version-2 storage record keeps load/save references in separate cells.
        var storage2 = ((R.kinds[f].SettingsStorage || {})['2/8>0/2'] || {}).props;
        if (storage2 && storage2.Comment) [['AuxiliaryLoadForm', '.1.6'], ['AuxiliarySaveForm', '.1.7']].forEach(function (entry) {
            var p = storage2[entry[0]];
            if (p && p.path === storage2.Comment.path && p.conv === 'str') {
                storage2[entry[0]] = Object.assign({}, p, { path: entry[1], conv: 'ref' });
            }
        });
        // A version-12 common form stores its localized descriptions outside the name block.
        var common12 = ((R.kinds[f].CommonForm || {})['4/5>12/5'] || {}).props;
        if (common12) [['ExtendedPresentation', '.1.2'], ['Explanation', '.1.3']].forEach(function (entry) {
            var p = common12[entry[0]];
            if (p && (p.conv === 'const' || common12.Comment && p.path === common12.Comment.path && p.conv === 'str')) {
                common12[entry[0]] = { path: entry[1], conv: 'loc' };
            }
        });
        var process30 = ((R.kinds[f].BusinessProcess || {})['30/49'] || {}).props;
        if (process30) [
            ['DefaultChoiceForm', '.1.24'], ['AuxiliaryObjectForm', '.1.32'],
            ['AuxiliaryListForm', '.1.33'], ['AuxiliaryChoiceForm', '.1.34']
        ].forEach(function (entry) {
            var property = process30[entry[0]];
            if (property?.conv === 'const') {
                process30[entry[0]] = { path: entry[1], conv: 'ref', presence: property.presence };
            }
        });
        /* a subsystem of version 20 keeps its picture and explanation where version 21 does; learned from subsystems without them,
         * the shape wrote them as constants (Бух3: Интерфейс77Журналы lost its common picture) */
        var sub20 = ((R.kinds[f].Subsystem || {})['20/8'] || {}).props, sub21 = ((R.kinds[f].Subsystem || {})['21/8'] || {}).props;
        if (sub20 && sub21) ['Picture', 'Explanation'].forEach(function (n) {
            if (sub20[n] && sub21[n] && sub21[n].path && (sub20[n].conv === 'const' || sub20[n].conv === 'map'))
                sub20[n] = Object.assign({}, sub21[n], sub20[n].presence ? { presence: sub20[n].presence } : {});
        });
        Object.keys(R.kinds[f]).forEach(function (k) {
            Object.keys(R.kinds[f][k] || {}).forEach(function (s) {
                var P = R.kinds[f][k][s] && R.kinds[f][k][s].props, sig = s.split('>');
                /* a command learned with ParameterUseMode and ModifiesData in one cell takes a catalog command's of the same record
                 * (БСП ЗадачаИсполнителя.Выполнено: Multiple and true packed as Single and false) */
                var cat = /\/Command$/.test(k) && k !== 'Catalog/Command' && ((R.kinds[f]['Catalog/Command'] || {})[s] || {}).props;
                if (P && cat && P.ParameterUseMode && P.ModifiesData && P.ParameterUseMode.path && P.ParameterUseMode.path === P.ModifiesData.path &&
                    cat.ParameterUseMode && cat.ModifiesData && cat.ParameterUseMode.path !== cat.ModifiesData.path) {
                    P.ParameterUseMode = cat.ParameterUseMode;
                    P.ModifiesData = cat.ModifiesData;
                }
                if (!P || !P.EditFormat || !P.Format || sig[1] !== '27/23' || P.EditFormat.path !== P.Format.path) return;
                var m = /^(\.\d+\.1\.)(3|6)$/.exec(P.Format.path || '');
                if (!m) return;
                P.Format = Object.assign({}, P.Format, { path: m[1] + '3', conv: 'loc' });
                P.EditFormat = Object.assign({}, P.EditFormat, { path: m[1] + '18', conv: 'loc' });
            });
        });
        var constantKinds = R.kinds[f].Constant || {};
        var legacyConstant = constantKinds['13/11>25/21>2/3'];
        if (legacyConstant) constantKinds['11/11>24/22>2/3'] = legacyConstant;
        if (legacyConstant) {
            // The first constants hold their type and four ids (УТ 10.3, ibcmd 8.5.4).
            var firstProps = Object.assign({}, legacyConstant.props);
            propertyDefaults(firstProps, {
                UseStandardCommands: 'true', DefaultForm: '', ExtendedPresentation: '', Explanation: '', PasswordMode: 'false', Format: '', EditFormat: '', ToolTip: '',
                MarkNegatives: 'false', Mask: '', MultiLine: 'false', ExtendedEdit: 'false', FillChecking: 'DontCheck', ChoiceFoldersAndItems: 'Items',
                ChoiceParameterLinks: '', ChoiceParameters: '', QuickChoice: 'Auto', ChoiceForm: '', LinkByType: '', ChoiceHistoryOnInput: 'Auto',
                DataLockControlMode: 'Automatic', DataHistory: 'DontUse', UpdateDataHistoryImmediatelyAfterWrite: 'false',
                ExecuteAfterWriteDataHistoryVersionProcessing: 'false'
            });
            ['MinValue', 'MaxValue'].forEach(function (tag) { firstProps[tag] = { conv: 'const', value: '<' + tag + ' xsi:nil="true"/>' }; });
            constantKinds['6/8>10/2>2/3'] = Object.assign({}, legacyConstant, { props: firstProps,
                internal: legacyConstant.internal.replace(/\{@\.1\.(\d)\}/g, function (all, cell) { return '{@.1.' + (+cell + 1) + '}'; }) });
        }
        var historyConstant = constantKinds['14/12>27/23>2/3'];
        if (historyConstant) {
            // Version 26 ends before the history cell. The platform exports the default.
            var preHistoryProps = Object.assign({}, historyConstant.props);
            propertyDefaults(preHistoryProps, { ChoiceHistoryOnInput: 'Auto' });
            preHistoryProps.ChoiceHistoryOnInput.presence = historyConstant.props.ChoiceHistoryOnInput.presence;
            constantKinds['14/12>26/22>2/3'] = Object.assign({}, historyConstant, { props: preHistoryProps });
        }
    });
    var commandStates = {
        Group: [COMMAND_GROUP_STATE, '2'], CommandParameterType: ['@ps:' + COMMAND_PARAMETER_TYPE_PROPERTY, '2'],
        Synonym: ['@ps:cf4abea3-37b2-11d4-940f-008048da11f9', '3'],
        ToolTip: ['@ps:4c3288f7-2704-4f31-9bf3-4b8e8e080682', '3'], Picture: ['@ps:58e51e5d-aee0-41ea-89c0-b0962a74d237', '3']
    };
    var serverPolicy = 'OnMainServerUnavalableBehavior', serverPolicies = ['Auto', 'MakeDisable', 'DontChangeBehavior'];
    var serverPolicyMap = Object.fromEntries(serverPolicies.map(function (value, index) {
        return [index, '<' + serverPolicy + '>' + value + '</' + serverPolicy + '>'];
    }));
    Object.values(R.kinds).forEach(function (kinds) {
        Object.entries(kinds).forEach(function (entry) {
            if (!entry[0].endsWith('/Command')) return;
            Object.entries(entry[1]).forEach(function (shape) {
                var record = shape[1], props = record.props, groupPath = props.Group?.path;
                if (!shape[0].endsWith('>9/13') || !groupPath?.endsWith('.7.1')) return;
                var body = groupPath.slice(0, -4);
                props.ObjectBelonging = { conv: 'const', value: '<ObjectBelonging>Adopted</ObjectBelonging>',
                    presence: { path: '@belong', present: ['1'] } };
                props.ExtendedConfigurationObject = { path: '@eco', conv: 'ref',
                    presence: { path: '@ps:9595ddd6-e72c-47ad-a156-672db811628c', present: ['2'] } };
                if (!record.order.includes('ObjectBelonging')) record.order = ['ObjectBelonging'].concat(record.order);
                if (!record.order.includes('ExtendedConfigurationObject')) {
                    var comment = record.order.indexOf('Comment') + 1;
                    record.order = record.order.slice(0, comment).concat('ExtendedConfigurationObject', record.order.slice(comment));
                }
                props.ToolTip = { path: body + '.3', conv: 'loc' };
                props.Shortcut = { path: body + '.5', conv: 'shortcut' };
                props[serverPolicy] = { path: body + '.12', conv: 'map', map: serverPolicyMap };
                Object.entries(commandStates).forEach(function (property) {
                    var tag = property[0], state = property[1];
                    if (props[tag]) props[tag] = Object.assign({}, props[tag], {
                        presence: { path: state[0], present: [state[1]], belong: ['0'] }
                    });
                });
                // These values are stored on import but the platform omits them from adopted command XML.
                ['ParameterUseMode', 'ModifiesData', 'Representation', 'Shortcut', serverPolicy].forEach(function (tag) {
                    if (props[tag]) props[tag] = Object.assign({}, props[tag], {
                        presence: { path: '@belong', present: ['0'] }, omittedOnAdoptedImport: true
                    });
                });
            });
        });
    });
    var configuration85 = R.kinds['85']?.Configuration;
    var configuration76 = configuration85?.[CONFIG_PROPS + '/2>1/29>76/77>0/2'];
    if (configuration76) {
        var order854 = configuration76.order.slice();
        order854.splice(order854.indexOf('CompatibilityMode'), 0, 'DynamicDataRestructuringUseMode');
        order854.splice(order854.indexOf('NamePrefix'), 0, 'DefaultExtensionPropertyCheckAction',
            'TypeReductionByConfigurationExtensionMode', 'ActionOnExtendedConfigurationObjectsMissing');
        configuration85[CONFIG_PROPS + '/2>1/30>79/81>0/2'] = Object.assign({}, configuration76, {
            order: order854,
            props: Object.assign({}, configuration76.props, {
                DefaultExtensionPropertyCheckAction: extensionEnumRule('.3.1.1.77', 'DefaultExtensionPropertyCheckAction', EXTENSION_ACTIONS),
                TypeReductionByConfigurationExtensionMode: extensionEnumRule('.3.1.1.79', 'TypeReductionByConfigurationExtensionMode', ['TransformValues', 'DeleteData', 'Deny']),
                ActionOnExtendedConfigurationObjectsMissing: { path: '.3.1.1.78', conv: 'extensionMissingActions', extensionOnly: true },
                DynamicDataRestructuringUseMode: { path: '.3.1.1.80', conv: 'map', map: {
                    0: '<DynamicDataRestructuringUseMode>Use</DynamicDataRestructuringUseMode>',
                    1: '<DynamicDataRestructuringUseMode>DontUse</DynamicDataRestructuringUseMode>'
                } }
            })
        });
    }
    ['83', '85'].forEach(function (format) {
        var kinds = R.kinds[format];
        var businessPeriod = kinds?.BusinessProcess?.['30/49']?.props?.NumberPeriodicity;
        if (businessPeriod?.path === '.1.17' && businessPeriod.map) {
            businessPeriod.map['2'] = '<NumberPeriodicity>Quarter</NumberPeriodicity>';
        }
        var props = kinds?.CommonAttribute?.['5/15>27/23>2/3']?.props;
        if (!props) return;
        [
            ['ChoiceFoldersAndItems', '.1.1.10', ['Items', 'Folders', 'FoldersAndItems']],
            ['QuickChoice', '.1.1.12', ['DontUse', 'Use', 'Auto']]
        ].forEach(function ([tag, path, values]) {
            var rule = Object.assign({}, props[tag], { path: path, conv: 'map', map: values.map(function (value) {
                return '<' + tag + '>' + value + '</' + tag + '>';
            }) });
            delete rule.value;
            props[tag] = rule;
        });
    });
    // These descriptor versions store the enum even when most exports use one value.
    [
        ['Task', '33/52', 'DefaultPresentation', '.1.27', ['AsNumber', 'AsDescription']],
        ['ExchangePlan', '37/51', 'DefaultPresentation', '.1.25', ['AsCode', 'AsDescription']],
        ['ChartOfCharacteristicTypes', '34/59>0/2', 'DefaultPresentation', '.1.24', ['AsCode', 'AsDescription']],
        ['ChartOfCalculationTypes', '33/60>0/2', 'DefaultPresentation', '.1.31', ['AsCode', 'AsDescription']],
        ['ChartOfCalculationTypes', '33/60>0/2', 'CodeType', '.1.26', ['Number', 'String']],
        ['ChartOfCalculationTypes', '35/63>0/2', 'DefaultPresentation', '.1.31', ['AsCode', 'AsDescription']],
        ['ChartOfCalculationTypes', '35/63>0/2', 'CodeType', '.1.26', ['Number', 'String']],
        ['CommonAttribute', '5/15>27/23>2/3', 'DataHistory', '.1.14', ['DontUse', 'Use']],
        ['CalculationRegister', '21/33>0/2', 'Periodicity', '.1.16', ['Year', 'Quarter', 'Month', 'Day']]
    ].forEach(function ([kind, signature, tag, path, values]) {
        var map = values.map(function (value) { return '<' + tag + '>' + value + '</' + tag + '>'; });
        ['83', '85'].forEach(function (format) {
            var props = R.kinds?.[format]?.[kind]?.[signature]?.props;
            if (props?.[tag]?.conv !== 'const') return;
            var rule = Object.assign({}, props[tag], { path: path, conv: 'map', map: map });
            delete rule.value;
            props[tag] = rule;
        });
    });
    // The short task record already has these cells. Copy the finalized rules,
    // including paths and maps that were corrected above.
    ['83', '85'].forEach(function (format) {
        var task = R.kinds[format]?.Task;
        var legacy = task?.['28/45']?.props, current = task?.['33/52']?.props;
        if (!legacy || !current) return;
        [
            'UseStandardCommands', 'NumberLength', 'NumberType', 'NumberAllowedLength', 'CheckUnique',
            'Autonumbering', 'TaskNumberAutoPrefix', 'Addressing', 'BasedOn', 'DefaultPresentation', 'EditType',
            'AuxiliaryObjectForm', 'AuxiliaryListForm', 'AuxiliaryChoiceForm', 'IncludeHelpInContents',
            'DataLockControlMode', 'FullTextSearch', 'ObjectPresentation', 'ExtendedObjectPresentation',
            'ListPresentation', 'ExtendedListPresentation', 'Explanation'
        ].forEach(function (tag) {
            legacy[tag] = Object.assign({}, current[tag], { presence: legacy[tag]?.presence });
        });
    });
    // Their commands are the records of the commands of other owners.
    ['83', '85'].forEach(function (format) {
        var kinds = R.kinds[format] || {};
        [['Enum/Command', 'Catalog/Command', '0/2>0/4>1/3>9/13'], ['ChartOfCalculationTypes/Command', 'Catalog/Command', '0/2>0/4>1/3>9/13'],
            ['CalculationRegister/Command', 'AccumulationRegister/Command', '0/2>1/3>9/13']].forEach(function ([kind, source, sig]) {
            if (kinds[source]?.[sig] && !kinds[kind]?.[sig]) (kinds[kind] ||= {})[sig] = kinds[source][sig];
        });
    });
    recordBodyRules(R);
    return R;
}
/* The fixed bodies inside the records of the descriptors. A rule learned from files that all hold one value is a constant,
 * one learned from empty texts points at another empty text; the body says the cell for every kind that has it.
 * Checked value by value against ibcmd: tools/v8-md-xdto-oracle.mjs. */
var BODY_ENUMS = {
    PasswordMode: ['false', 'true'], MarkNegatives: ['false', 'true'], MultiLine: ['false', 'true'], ExtendedEdit: ['false', 'true'],
    ChoiceFoldersAndItems: ['Items', 'Folders', 'FoldersAndItems'], QuickChoice: ['DontUse', 'Use', 'Auto'],
    FillChecking: ['DontCheck', 'ShowError'], FillFromFillingValue: ['false', 'true'], CreateOnInput: ['Auto', 'DontUse', 'Use'],
    ChoiceHistoryOnInput: ['Auto', 'DontUse'], Use: ['ForItem', 'ForFolder', 'ForFolderAndItem'],
    FullTextSearch: ['DontUse', 'Use'], DataHistory: ['DontUse', 'Use'], Indexing: ['DontIndex', 'Index', 'IndexWithAdditionalOrder'],
    ModifiesData: ['false', 'true'], ParameterUseMode: ['Single', 'Multiple'], Representation: ['Text', 'Picture', 'PictureAndText', 'Auto'],
    OnMainServerUnavalableBehavior: ['Auto', 'MakeDisable', 'DontChangeBehavior']
};
/* property: [cell, converter]; no converter is an enumeration of BODY_ENUMS */
var FIELD_BODY = {
    PasswordMode: [2], Format: [3, 'loc'], ToolTip: [4, 'loc'], MarkNegatives: [5], Mask: [6, 'str'], MultiLine: [7],
    MinValue: [8, 'fill'], MaxValue: [9, 'fill'], ChoiceFoldersAndItems: [10], ChoiceForm: [11, 'ref'], QuickChoice: [12], FillChecking: [13],
    ChoiceParameterLinks: [14, 'links'], LinkByType: [15, 'linkType'], ChoiceParameters: [16, 'params'], ExtendedEdit: [17],
    EditFormat: [18, 'loc'], FillValue: [19, 'fill'], FillFromFillingValue: [20], CreateOnInput: [21], ChoiceHistoryOnInput: [22]
};
var COMMAND_BODY = { Picture: [1, 'picture'], Representation: [2], ToolTip: [3, 'loc'], CommandParameterType: [8, 'type'], ModifiesData: [10], ParameterUseMode: [11], OnMainServerUnavalableBehavior: [12] };
/* cells of the member's own record, around the body: record version/length → property: cell */
var MEMBER_CELLS = {
    'ChartOfCharacteristicTypes/Attribute 3/8': { Use: 3, DataHistory: 5 },
    'ChartOfAccounts/AccountingFlag 6/3': { DataHistory: 2 }, 'ChartOfAccounts/ExtDimensionAccountingFlag 6/3': { DataHistory: 2 },
    'AccountingRegister/Attribute 3/6': { FullTextSearch: 3 }, 'AccountingRegister/Attribute 2/4': { FullTextSearch: 3 },
    /* the older records end with the full-text search, then with the data history (УИ in the mode of 8.3.12) */
    'Catalog/Attribute 4/6': { DataHistory: 5 }, 'ChartOfCharacteristicTypes/Attribute 2/6': { DataHistory: 5 },
    'ChartOfCharacteristicTypes/Attribute 1/5': { Use: 3 },
    'InformationRegister/Attribute 2/4': { FullTextSearch: 3 }, 'InformationRegister/Attribute 3/5': { DataHistory: 4 },
    'ChartOfCalculationTypes/Attribute 2/4': { FullTextSearch: 3 }, 'ChartOfCalculationTypes/Attribute 3/5': { FullTextSearch: 3, DataHistory: 4 },
    'ExchangePlan/Attribute 1/4': { Indexing: 2 }, 'ExchangePlan/Attribute 6/4': { FullTextSearch: 3 }, 'Document/Attribute 6/4': { FullTextSearch: 3 },
    'AccumulationRegister/Dimension 6/6': { FullTextSearch: 4 }, 'AccumulationRegister/Resource 4/3': { FullTextSearch: 2 },
    'Task/AddressingAttribute 4/6': { FullTextSearch: 4, DataHistory: 5 }
};
var ENUM_MAPS = {};
function enumRule(tag, path) {
    var map = ENUM_MAPS[tag] ||= Object.fromEntries(BODY_ENUMS[tag].map(function (value, code) { return [code, '<' + tag + '>' + value + '</' + tag + '>']; }));
    return { path: path, conv: 'map', map: map };
}
/* Each kind is completed at its first use: a reader of the tables of a DT needs a few of them and has a small heap. */
function recordBodyRules(R) {
    Object.keys(R.kinds).forEach(function (format) {
        var kinds = R.kinds[format];
        Object.keys(kinds).forEach(function (kind) {
            var shapes = kinds[kind], keep = function (value) { Object.defineProperty(kinds, kind, { value: value, writable: true, enumerable: true, configurable: true }); };
            Object.defineProperty(kinds, kind, { enumerable: true, configurable: true, set: keep,
                get: function () { keep(shapes); bodyRulesOf(kind, shapes); return shapes; } });
        });
    });
}
/* A field body of 21 cells has no creation cell: the platform takes it from the quick choice (DontUse, Use, Auto). */
var CREATE_BY_QUICK_CHOICE = { '0': 'Use', '1': 'DontUse', '2': 'Auto' };
function createOnInputOfShortBody(R, rec) {
    var choice = R.props.QuickChoice;
    if (!/>25\/21>2\/3$/.test(rec.sig) || !choice || !/\.12$/.test(choice.path || '')) return null;
    var value = CREATE_BY_QUICK_CHOICE[S(at(rec, choice.path))];
    return value ? '<CreateOnInput>' + value + '</CreateOnInput>' : null;
}
function bodyRulesOf(kind, shapes) {
    Object.keys(shapes).forEach(function (sig) {
        var shape = shapes[sig], old = shape && shape.props;
        if (!old) return;
        var field = />(?:25\/21|26\/22|27\/23)>2\/3$/.test(sig), command = /(?:^|>)(?:[78]\/12|9\/13)$/.test(sig) && /Command$/.test(kind);
        var size = field ? +/(\d+)>2\/3$/.exec(sig)[1] : command ? +/(\d+)$/.exec(sig)[1] : 0;
        var head = field && old.Comment && /^(.*)\.1\.1\.4$/.exec(old.Comment.path || '') ||
            command && old.Group && /^(.*)\.7\.1$/.exec(old.Group.path || '');
        var props = null, put = function (tag, rule) {
            /* the rule as learned already says every value */
            if (rule.map && old[tag].path === rule.path && old[tag].conv === 'map' &&
                Object.keys(rule.map).every(function (code) { return old[tag].map[code] === rule.map[code]; })) return;
            props ||= Object.assign({}, old);
            /* a shorter record of the same shape has no such cell: what the corpus always had */
            if (old[tag].conv === 'const') rule.older = old[tag].value;
            if (old[tag].presence) rule.presence = old[tag].presence;
            if (old[tag].omittedOnAdoptedImport) rule.omittedOnAdoptedImport = true;
            props[tag] = rule;
        };
        var body = field ? FIELD_BODY : COMMAND_BODY;
        if (head) Object.keys(body).forEach(function (tag) {
            var cell = body[tag][0], conv = body[tag][1], path = head[1] + '.' + cell;
            if (!old[tag] || cell >= size || old[tag].conv === 'unknown') return;
            if (!conv) put(tag, enumRule(tag, path));
            else if (old[tag].path !== path) put(tag, { path: path, conv: conv });
        });
        /* a tabular section: version 11, its tooltip is cell 8 of the body */
        var section = />11\/9>0\/2$/.test(sig) && old.ToolTip && /^(.*)\.5\.1\.4$/.exec(old.Comment && old.Comment.path || '');
        if (section && old.ToolTip.path !== section[1] + '.8') put('ToolTip', { path: section[1] + '.8', conv: 'loc' });
        var cells = MEMBER_CELLS[kind + ' ' + sig.split('>')[0]] || {};
        Object.keys(cells).forEach(function (tag) { if (old[tag]) put(tag, enumRule(tag, '.0.' + cells[tag])); });
        if (kind === 'CalculationRegister/Dimension' && sig.indexOf('5/7>') === 0 && old.ScheduleLink) put('ScheduleLink', { path: '.0.4', conv: 'ref' });
        /* the use of a hierarchical object's member: the corpus had no member of the folders alone */
        if (old.Use && old.Use.conv === 'map' && old.Use.map['0'] === '<Use>ForItem</Use>') put('Use', enumRule('Use', old.Use.path));
        if (props) shapes[sig] = Object.assign({}, shape, { props: props });
    });
    ownCellRules(shapes);
}
/* A property the corpus met with one value in an older record is learned as that value, and another one would be lost.
 * Records only grow at the end, so the cell the newer records keep it in holds it in the older one as well
 * (ibcmd 8.5.4 on 46 configurations: the cell was right in all 183 places where the fixed value was not).
 * Taken only where every other property of the older record lies where the newer one has it; the fixed value stays for a record without the cell. */
function ownCellRules(shapes) {
    var plain = function (rule) { return rule && rule.path && /^\.[\d.]+$/.test(rule.path) && rule.conv !== 'const' && rule.conv !== 'unknown'; };
    var version = function (sig) { return sig.split('>').reduce(function (sum, part) { return sum * 1000 + (+part.split('/')[0] || 0); }, 0); };
    var sigs = Object.keys(shapes).filter(function (sig) { return /^\d+\/\d/.test(sig) && shapes[sig].props; }).sort(function (a, b) { return version(b) - version(a); });
    sigs.forEach(function (sig, at) {
        var old = shapes[sig].props, tail = sig.split('>').slice(1).join('>'), size = +/^\d+\/(\d+)/.exec(sig)[1];
        var times = {}, props = null;
        Object.keys(old).forEach(function (tag) { if (plain(old[tag])) times[old[tag].path] = (times[old[tag].path] || 0) + 1; });
        /* one cell of several properties: all but one were empty wherever the corpus met the record, and the cell says nothing of them */
        var borrowed = function (tag, next) { return plain(old[tag]) && times[old[tag].path] > 1 && plain(next[tag]) && next[tag].path !== old[tag].path; };
        sigs.slice(0, at).forEach(function (newer) {
            if (newer.split('>').slice(1).join('>') !== tail) return;
            var next = shapes[newer].props, same = 0, moved = false;
            Object.keys(old).forEach(function (tag) {
                if (!plain(old[tag]) || !plain(next[tag]) || borrowed(tag, next)) return;
                if (old[tag].path === next[tag].path) same++; else moved = true;
            });
            if (moved || same < 5) return;
            var taken = new Set(Object.keys(old).filter(function (tag) { return plain((props || old)[tag]) && !borrowed(tag, next); }).map(function (tag) { return (props || old)[tag].path; }));
            Object.keys(old).forEach(function (tag) {
                var rule = next[tag], cell = plain(rule) && /^\.[01]\.(\d+)/.exec(rule.path);
                var foreign = borrowed(tag, next);
                if (old[tag].conv !== 'const' && !foreign || props && props[tag] !== old[tag] || !cell) return;
                if (+cell[1] >= size) {
                    if (!foreign || !old.Comment || old[tag].path !== old.Comment.path) return;
                    props ||= Object.assign({}, old);
                    props[tag] = Object.assign({}, old[tag], { conv: 'const', value: '<' + tag + '/>' });
                    return;
                }
                if (taken.has(rule.path)) return;
                props ||= Object.assign({}, old);
                props[tag] = Object.assign({}, rule);
                delete props[tag].presence;
                if (old[tag].conv === 'const') props[tag].older = old[tag].value;
                if (old[tag].presence) props[tag].presence = old[tag].presence;
                taken.add(rule.path);
            });
        });
        if (props) shapes[sig] = Object.assign({}, shapes[sig], { props: props });
    });
}
var EXTENSION_ACTIONS = ['Error', 'Warning', 'Ignore', 'Auto'];
/* templates stored as {1,{#base64:...}} around Template.bin */
var BINARY_TEMPLATE_TYPES = ['BinaryData', 'AddIn', 'AnalyticsSystemSchema'];
var EXTENSION_CHANGE_ACTION = 'ActionOnConfigurationExtensionChangeError';
var FORM_TYPE_PROPERTY = 'e3331ed0-3854-478d-b6b5-4f14acdd6edb';
var EXTENSION_CHANGE_RECORDS = { Form: ['14', '15', 6], CommonForm: ['14', '15', 6],
    Template: ['2', '3', 3], CommonTemplate: ['4', '5', 3] };
var EXTENSION_OBJECT_ACTIONS = ['AdoptedObject', 'NotifiedObject', 'CheckedObject', 'ExtendedObject'];
var EXTENSION_ACTION_TYPE = '6a4b6382-60b7-4dee-8a24-9c72c8bf7b98';
var EXTENSION_ACTION_DEFAULTS = ['Warning', 'Warning', 'Error', 'Error'];
var LEGACY_EXTENSION_POLICY_XML = [
    '<DefaultExtensionPropertyCheckAction>Error</DefaultExtensionPropertyCheckAction>',
    '<TypeReductionByConfigurationExtensionMode>TransformValues</TypeReductionByConfigurationExtensionMode>',
    '<ActionOnExtendedConfigurationObjectsMissing>',
    '<xr:ExtendedObject>Error</xr:ExtendedObject>',
    '<xr:CheckedObject>Error</xr:CheckedObject>',
    '<xr:NotifiedObject>Error</xr:NotifiedObject>',
    '<xr:AdoptedObject>Error</xr:AdoptedObject>',
    '</ActionOnExtendedConfigurationObjectsMissing>'
].join('\n');

function extensionCheckCountIndex(block) {
    // Version 4 follows the extended values with the manually checked property IDs, then the object policy.
    var countIndex = 8 + 2 * Number(block[6]);
    var count = Number(block[countIndex]);
    return Number.isSafeInteger(count) && count >= 0 ? countIndex + 1 + 3 * count : -1;
}

function extensionObjectActionIndex(block) {
    var start = extensionCheckCountIndex(block);
    if (start < 0) return -1;
    var count = Number(block[start] ?? '0');
    return Number.isSafeInteger(count) && count >= 0 ? start + 1 + count : -1;
}

function extensionEnumRule(path, tag, values) {
    return { path: path, conv: 'map', extensionOnly: true, map: values.map(function (value) {
        return '<' + tag + '>' + value + '</' + tag + '>';
    }) };
}

function extensionMissingActionsRecord(values) {
    var rows = [];
    // The platform exports this map in reverse of the order stored in the record.
    for (var name of Object.keys(values).reverse()) {
        var i = EXTENSION_OBJECT_ACTIONS.indexOf(name);
        var code = EXTENSION_ACTIONS.indexOf(values[name]);
        if (i < 0 || code < 0) return undefined;
        rows.push([[{ s: 'N' }, String(100 + i)], [{ s: '#' }, EXTENSION_ACTION_TYPE, [EXTENSION_ACTION_TYPE, String(code)]]]);
    }
    return [String(rows.length)].concat(rows);
}

function defaultExtensionMissingActionsRecord(legacy) {
    return extensionMissingActionsRecord(Object.fromEntries(EXTENSION_OBJECT_ACTIONS.map(function (name, index) {
        return [name, legacy ? 'Error' : EXTENSION_ACTION_DEFAULTS[index]];
    })));
}

var P = X._;
var NIL = '00000000-0000-0000-0000-000000000000';
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
var NL = '\n';
var MD_REF = '157fa490-4ce9-11d4-9415-008048da11f9';
var FIXED_ARRAY = '4500381b-db30-4a10-9db4-990038032acf';
var ANY_REF = '280f5f0e-9c8a-49cc-bf6d-4d296cc17a63';
var CONFIG_PROPS = '9cd510cd-abfc-11d4-9434-004095e12fc7';
/* The platform exports these catalog property states in InternalInfo. */
(function () {
    var ps = rules() && rules().pstate, cat = ps && ps.names && ps.names.Catalog;
    var task = ps?.names?.Task;
    if (cat) {
        cat['37f2fa9d-b276-11d4-9435-004095e12fc7'] = cat['37f2fa9d-b276-11d4-9435-004095e12fc7'] || 'CodeLength';
        cat['37f2fa9e-b276-11d4-9435-004095e12fc7'] = cat['37f2fa9e-b276-11d4-9435-004095e12fc7'] || 'CodeType';
        cat['37f2fa9f-b276-11d4-9435-004095e12fc7'] = cat['37f2fa9f-b276-11d4-9435-004095e12fc7'] || 'DescriptionLength';
    }
    if (task) task['a637f77f-3840-441d-a1c3-699c8c5cb7e0'] = 'ObjectModule';
})();

/* the brace format's pieces */
function isStr(v) { return v && typeof v === 'object' && !Array.isArray(v) && v.s !== undefined; }
function isGroup(v) { return Array.isArray(v) && typeof v[0] === 'string' && UUID.test(v[0]) && /^\d+$/.test(v[1]) && +v[1] === v.length - 2; }
function S(y) { return Array.isArray(y) ? '{' + y.map(S).join(',') + '}' : isStr(y) ? JSON.stringify(y.s) : y && y.b64 !== undefined ? '#b64' : String(y); }
/* [ancestors…, name block] of the name block {n, {1,0,id}, "Name", …} of `id` */
function headPath(tree, id) {
    var path = [];
    function walk(v) {
        if (!Array.isArray(v)) return false;
        path.push(v);
        /* {1|0, 0, uuid}; a file of 8.2 keeps a number in the middle cell and may write the id in capitals (УТ 10.3: 3, 4, 36) */
        if (Array.isArray(v[1]) && v[1].length === 3 && (v[1][0] === '1' || v[1][0] === '0') && /^\d+$/.test(v[1][1]) &&
            isStr(v[2]) && (id ? String(v[1][2]).toLowerCase() === id : UUID.test(String(v[1][2]).toLowerCase()))) return true;
        for (var i = 0; i < v.length; i++) if (walk(v[i])) return true;
        path.pop();
        return false;
    }
    return walk(tree) ? path : null;
}
/* the value at ".1.2" of `rootv`; virtual "@belong", "@eco" of the name block */
/* the mobile functionalities of a configuration: name, code in its record */
/* the permissions with their own messages: name, code in the record; found in the platform (flip-perm.mjs) */
var MOBILE_PERMISSIONS = [['Biometrics', '29'], ['Location', '1'], ['BackgroundLocation', '10'], ['BluetoothPrinters', '30'], ['Contacts', '2'], ['Calendars', '3'], ['Camera', '22'], ['Microphone', '23'], ['MusicLibrary', '24'], ['PictureAndVideoLibraries', '25'], ['AudioPlaybackAndVibration', '26'], ['PermissionGroupPhone', '13'], ['PermissionGroupCallLog', '14'], ['PermissionGroupSMS', '15'], ['PostNotifications', '35']];
/* A permission's code in the messages following the mobile functionalities. */
var MESSAGE_PERMISSION_CODES = [['Biometrics', '0'], ['Location', '1'], ['Contacts', '4'], ['Camera', '12'], ['Microphone', '13'], ['MusicLibrary', '14'], ['PictureAndVideoLibraries', '15'], ['AudioPlaybackAndVibration', '16'], ['PostNotifications', '20']];
var MOBILE_FUNCTIONS = [['Biometrics', '0'], ['Location', '1'], ['BackgroundLocation', '2'], ['BluetoothPrinters', '3'], ['WiFiPrinters', '4'], ['Contacts', '5'], ['Calendars', '6'], ['PushNotifications', '7'], ['LocalNotifications', '8'], ['InAppPurchases', '9'], ['PersonalComputerFileExchange', '10'], ['Ads', '11'], ['NumberDialing', '12'], ['CallProcessing', '13'], ['CallLog', '14'], ['AutoSendSMS', '15'], ['ReceiveSMS', '16'], ['SMSLog', '17'], ['Camera', '18'], ['Microphone', '19'], ['MusicLibrary', '20'], ['PictureAndVideoLibraries', '21'], ['AudioPlaybackAndVibration', '22'], ['BackgroundAudioPlaybackAndVibration', '23'], ['InstallPackages', '24'], ['OSBackup', '25'], ['ApplicationUsageStatistics', '26'], ['BarcodeScanning', '27'], ['BackgroundAudioRecording', '32'], ['AllFilesAccess', '33'], ['Videoconferences', '34'], ['NFC', '35'], ['DocumentScanning', '36'], ['SpeechToText', '37'], ['Geofences', '38'], ['IncomingShareRequests', '39'], ['AllIncomingShareRequestsTypesProcessing', '40'], ['TextToSpeech', '41']];
function at(rec, path) {
    if (path.slice(0, 4) === '@ps:') {
        var b = rec.nb;
        if (!b || !/^\d+$/.test(b[6])) return undefined;
        for (var q = 0; q < +b[6]; q++) if (b[7 + 2 * q] === path.slice(4)) return b[8 + 2 * q];
        return undefined;
    }
    if (path === '@belong' || path === '@eco') {
        var nb = rec.nb;
        if (!nb || !/^\d+$/.test(nb[5]) || !/^\d+$/.test(nb[6])) return undefined;
        if (path === '@belong') return nb[5];
        var k = 7 + 2 * +nb[6];
        return nb.length > k ? nb[k] : undefined;
    }
    var v = rec.root, parts = path.split('.');
    for (var i = 1; i < parts.length; i++) {
        if (!Array.isArray(v)) return undefined;
        v = v[+parts[i]];
        if (v === undefined) return undefined;
    }
    return v;
}

// ---------------------------------------------------------------- values as XML

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
/* a text's line breaks as the export writes them: CRLF in the record is LF in the file, CR CRLF is CRLF (ERP 8.5 after the platform's
 * own round: 203 descriptors differed only there; checks that compare text by lines do not see it) */
function text(s) { return esc(String(s).replace(/\r\r\n/g, TEXT_CRLF).replace(/\r\n/g, TEXT_LF)); }
/* a text's own breaks stay apart from the lines of the file (NL) until the file goes out */
var TEXT_LF = '\u0001', TEXT_CRLF = '\u0002';
function textBreaks(d) { return typeof d === 'string' && /[\u0001\u0002]/.test(d) ? d.replace(/\u0001/g, '\n').replace(/\u0002/g, '\r\n') : d; }
function nameOr(ctx, id) { return ctx.names[id] || id; }
/* The platform names values of constants and members of the current object.
 * A path through a different object's members uses its numeric cells. */
function ownPath(ctx, path, ids) {
    if (!ctx.me || path.indexOf(ctx.me + '.') === 0 || /^-/.test(path)) return path;
    if (ids.length === 1 && ids[0]?.[0] === '0' && /^Constant\.[^.]+$/.test(path)) return path;
    return ids.every(function (x) { return Array.isArray(x) && x.length === 2; }) ? ids.map(function (x) { return x[0] + ':' + x[1]; }).join('/') : path;
}
function refOwner(t) { return t && /Ref\./.test(t) ? t.replace(/Ref\./, '.') : null; }
function closedReferenceTargets(typeXml) {
    if (!typeXml || /<v8:TypeSet[ >]/.test(typeXml)) return null;
    var types = Array.from(typeXml.matchAll(/<v8:Type>([^<]+)<\/v8:Type>/g), function (match) { return match[1]; });
    var reference = /^cfg:\w+Ref\.[^.]+$/;
    var scalar = /^xs:(?:string|decimal|boolean|dateTime)$/;
    if (!types.every(function (type) { return reference.test(type) || scalar.test(type); })) return null;
    var targets = types.filter(function (type) { return reference.test(type); });
    return targets.length ? targets.map(function (type) { return refOwner(type.slice(4)).toLowerCase(); }) : null;
}
function loc(tag, v) {
    if (!Array.isArray(v) || !/^\d+$/.test(v[0])) return null;
    var n = +v[0];
    if (v.length !== 1 + 2 * n) return null;
    if (!n) return '<' + tag + '/>';
    var out = ['<' + tag + '>'];
    for (var k = 1; k < v.length; k += 2) {
        if (!isStr(v[k]) || !isStr(v[k + 1])) return null;
        out.push('<v8:item>', v[k].s === '' ? '<v8:lang/>' : '<v8:lang>' + esc(v[k].s) + '</v8:lang>', '<v8:content>' + text(v[k + 1].s) + '</v8:content>', '</v8:item>');
    }
    out.push('</' + tag + '>');
    return out.join(NL);
}
function valueXml(tag, v, ctx) {
    if (!Array.isArray(v) || !isStr(v[0])) return null;
    var t = v[0].s;
    if (t === 'U') return v.length === 1 ? '<' + tag + ' xsi:nil="true"/>' : null;
    if (t === 'S') return isStr(v[1]) ? (v[1].s === '' ? '<' + tag + ' xsi:type="xs:string"/>' : '<' + tag + ' xsi:type="xs:string">' + text(v[1].s) + '</' + tag + '>') : null;
    if (t === 'B') return '<' + tag + ' xsi:type="xs:boolean">' + (v[1] === '1' ? 'true' : 'false') + '</' + tag + '>';
    if (t === 'N') return '<' + tag + ' xsi:type="xs:decimal">' + v[1] + '</' + tag + '>';
    if (t === 'D') {
        var d = String(v[1]);
        if (!/^\d{14}$/.test(d)) return null;
        return '<' + tag + ' xsi:type="xs:dateTime">' + d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8) + 'T' + d.slice(8, 10) + ':' + d.slice(10, 12) + ':' + d.slice(12, 14) + '</' + tag + '>';
    }
    if (t === '#') {
        var inner = v[2];
        if (v[1] === TYPE_DESCRIPTION && v.length === 3) {
            var types = CONV.type(tag, inner, ctx);
            return types === null ? null : types.replace('<' + tag, '<' + tag + ' xsi:type="v8:TypeDescription"');
        }
        if (v[1] === ACCOUNT_TYPE_ID && Object.hasOwn(ACCOUNT_TYPE, inner)) {
            return '<' + tag + ' xsi:type="ent:AccountType">' + ACCOUNT_TYPE[inner] + '</' + tag + '>';
        }
        if (v[1] === FIXED_ARRAY && Array.isArray(inner) && /^\d+$/.test(inner[0])) {
            if (inner[0] === '0') return '<' + tag + ' xsi:type="v8:FixedArray"/>';
            var out = ['<' + tag + ' xsi:type="v8:FixedArray">'];
            for (var i = 1; i < inner.length; i++) { var r = valueXml('v8:Value', inner[i], ctx); if (r === null) return null; out.push(r); }
            out.push('</' + tag + '>');
            return out.join(NL);
        }
        if (Array.isArray(inner) && inner[0] === '0' && inner.length === 3 && UUID.test(inner[1]) && UUID.test(inner[2])) {
            var rawRef = inner[1] + '.' + inner[2];
            var shadowed = ctx.shadowedDesignReferenceIds?.[inner[1]] || ctx.shadowedDesignReferenceIds?.[inner[2]];
            if (ctx.rawDesignReferences?.has(rawRef) || shadowed && !ctx.projectDesignReference) {
                return '<' + tag + ' xsi:type="xr:DesignTimeRef">' + rawRef + '</' + tag + '>';
            }
            if (inner[1] === NIL && inner[2] === NIL) return '<' + tag + ' xsi:type="xr:DesignTimeRef"/>';
            var o = ctx.names[inner[1]] || refOwner(ctx.types[inner[1]]);
            var val = ctx.names[inner[2]] || (ctx.predefined && ctx.predefined[inner[2]]);
            /* a predefined item's id repeats in an object copied from another (ERP: the international chart of the accountancy's):
             * the value's own type names the object */
            /* an item the value's own object does not have, or a type no object has: the platform finds none and writes the ids
             * (ERP 8.5: МатериальнаяПомощь keeps a type id of no catalog with an item of БР_ВидыМатериальнойПомощи) */
            if (!o) val = null;
            if (val && o &&!ctx.names[inner[2]] && val.indexOf(o + '.') !== 0) { var by = ctx.predefinedBy && ctx.predefinedBy[inner[2]]; val = by ? by[o] || null : o + '.' + val.split('.').pop(); }
            if (o && inner[2] === NIL) o = o.replace(/^BusinessProcessRoutePoint\./, 'BusinessProcess.');
            var s = inner[2] === NIL ? (o ? o + '.EmptyRef' : rawRef) : val || rawRef;
            if (shadowed && s !== rawRef) {
                if (o && s.startsWith(o + '.')) ctx.projectDesignReference(rawRef);
                else s = rawRef;
            }
            return '<' + tag + ' xsi:type="xr:DesignTimeRef">' + s + '</' + tag + '>';
        }
    }
    return null;
}
/* a type holds a string by itself or through its defined type */
function stringFillIsIncompatible(tag, v, ctx, rec) {
    if (!Array.isArray(v) || !isStr(v[0]) || v[0].s !== 'S' || !isStr(v[1]) || rec?.typeXml === undefined) return false;
    if (holdsString(ctx, rec.typeXml)) return false;
    // A resolved list of named types can rule out a string. An unknown TypeId or a TypeSet may still include it.
    return v[1].s === '' || tag === 'FillValue' && /<v8:Type[ >]/.test(rec.typeXml) && !/<v8:Type(?:Id|Set)[ >]/.test(rec.typeXml);
}
function holdsString(ctx, typeXml) {
    if (typeXml.indexOf('xs:string') >= 0) return true;
    var m = typeXml.match(/cfg:(DefinedType\.[^<]+)</);
    return !!(m && ctx.stringSets && ctx.stringSets[m[1]]);
}
/* the types a template of an extension names: those declared only by its parent stay as their ids (ЦА_Взаимодействие:
 * БР_ДвиженияПоАдресномуСкладу.ДанныеДляОтбораТолькоНаСкладе keeps the parent's CatalogRef.Склады as a TypeId beside the borrowed one) */
var TEMPLATE_TYPES = new WeakMap();
function templateTypes(ctx) {
    if (!ctx.ext || !ctx.parentTypes || !ctx.types) return ctx.types;
    var own = TEMPLATE_TYPES.get(ctx.types);
    if (!own) {
        own = {};
        Object.keys(ctx.types).forEach(function (id) { if (!ctx.parentTypes[id]) own[id] = ctx.types[id]; });
        TEMPLATE_TYPES.set(ctx.types, own);
    }
    return own;
}
function typeEntry(ctx, id) {
    // An extension exports types declared only by its parent by UUID.
    if (ctx.ext && ctx.parentTypes && ctx.parentTypes[id]) return ['v8:TypeId', id];
    var n = ctx.types[id];
    if (n) return /^(DefinedType|Characteristic)\./.test(n) ? ['v8:TypeSet', 'cfg:' + n] : ['v8:Type', 'cfg:' + n];
    if (id === ANY_REF) return ['v8:TypeSet', ctx.anyIB ? 'cfg:AnyIBRef' : 'cfg:AnyRef'];
    var t = rules().platformTypes[id];
    return t || null;
}
function mdrefIds(v) {
    if (!Array.isArray(v) || v[0] !== '0' || !/^\d+$/.test(v[1]) || v.length !== 2 + +v[1]) return null;
    var ids = [];
    for (var i = 2; i < v.length; i++) {
        var it = v[i];
        if (!Array.isArray(it) || it[1] !== MD_REF || !Array.isArray(it[2])) return null;
        ids.push(it[2][1]);
    }
    return ids;
}
function mdrefs(tag, v, ctx, sorted) {
    var ids = mdrefIds(v);
    if (!ids) return null;
    var items = [];
    ids.forEach(function (id) {
        /* an object outside the file goes by its uuid; one of the file the export does not name is dropped */
        if (ctx.names[id]) items.push([id, ctx.names[id]]);
        else if (!(ctx.has && ctx.has(id))) items.push([id, id]);
    });
    if (!items.length) return '<' + tag + '/>';
    if (sorted) items.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    return ['<' + tag + '>'].concat(items.map(function (x) { return '<xr:Item xsi:type="xr:MDObjectRef">' + x[1] + '</xr:Item>'; }), ['</' + tag + '>']).join(NL);
}
/* the named keys of a shortcut by their codes, as the platform writes them */
var SHORTCUT_KEYS = { 3: 'Break', 8: 'BackSpace', 9: 'Tab', 13: 'Enter', 19: 'Pause', 27: 'Esc', 32: 'Space', 35: 'End', 36: 'Home', 37: 'Left', 38: 'Up', 39: 'Right', 40: 'Down',
    45: 'Ins', 46: 'Del', 188: ',', 189: '-', 190: '.', 192: '`' };
var CONV = {
    lit: function (tag, v) { return typeof v === 'string' && v !== '' ? '<' + tag + '>' + v + '</' + tag + '>' : null; },
    str: function (tag, v) { return isStr(v) ? (v.s === '' ? '<' + tag + '/>' : '<' + tag + '>' + text(v.s) + '</' + tag + '>') : null; },
    webSocketHeaders: function (tag, v) {
        if (!Array.isArray(v) || !/^\d+$/.test(v[0]) || v.length !== 1 + 2 * +v[0] || !v.slice(1).every(isStr)) return null;
        var start = '<' + tag + ' xsi:type="xr:ValueList"';
        if (v[0] === '0') return start + '/>';
        var lines = [start + '>'];
        for (var i = 1; i < v.length; i += 2) {
            lines.push('<xr:Item>', '<xr:Presentation/>', '<xr:CheckState>0</xr:CheckState>', '<xr:Value xsi:type="v8:KeyAndValue">',
                '<v8:Key xsi:type="xs:string">' + text(v[i].s) + '</v8:Key>',
                '<v8:Value xsi:type="xs:string">' + text(v[i + 1].s) + '</v8:Value>', '</xr:Value>', '</xr:Item>');
        }
        lines.push('</' + tag + '>');
        return lines.join(NL);
    },
    loc: loc,
    type: function (tag, v, ctx) {
        if (!Array.isArray(v) || !isStr(v[0]) || v[0].s !== 'Pattern') return null;
        var l = FX.typeLines(v, function () { return null; }, 0, tag, function (id) { return typeEntry(ctx, id); });
        /* the sources of a subscription: the platform's sets in one order of its own (2408 subscriptions without a conflict) */
        if (l && l.length > 1 && tag === 'Source') {
            var setRank = function (x) { if (/<v8:Type>/.test(x)) return -1; var m = /<v8:TypeSet>cfg:([A-Z][A-Za-z]+)</.exec(x), r = m ? SOURCE_SETS.indexOf(m[1]) : -1; return r < 0 ? SOURCE_SETS.length : r; };
            var inner = l.slice(1, -1).map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return setRank(a.x) - setRank(b.x) || a.i - b.i; }).map(function (e) { return e.x; });
            l = [l[0]].concat(inner, [l[l.length - 1]]);
        }
        /* the root of an object's description does not declare the composition's prefix, a form's does */
        return l ? l.map(function (x) { return x.replace(/^\t+/, '').replace('<v8:Type>dcsset:', '<v8:Type xmlns:dcsset="http://v8.1c.ru/8.1/data-composition-system/settings">dcsset:'); }).join(NL) : null;
    },
    /* a picture: a picture record (the platform's or a configuration's by its id), or a common picture's id */
    picture: function (tag, v, ctx) {
        if (typeof v === 'string' && UUID.test(v)) {
            if (v === NIL) return '<' + tag + '/>';
            var n = ctx.names[v];
            return n && /^CommonPicture\./.test(n) ? ['<' + tag + '>', '<xr:Ref>' + n + '</xr:Ref>', '<xr:LoadTransparent>false</xr:LoadTransparent>', '</' + tag + '>'].join(NL) : null;
        }
        /* a picture record of version 3 is version 4 without its last cell (a command group's, Бух3 8.3) */
        if (Array.isArray(v) && v[0] === '3' && v.length === 8) v = ['4'].concat(v.slice(1), [{ s: '' }]);
        if (!FX.isPicture || !FX.isPicture(v)) return null;
        if (v[1] === '0') return '<' + tag + '/>';
        /* a platform's picture of number 0 is written as that number (a common command of Бух3 8.3) */
        var pv = v[1] === '1' && v[2].length === 1 && v[2][0] === '0' ? { ref: '0', transparent: v[6] === '1', pixel: /^\d+$/.test(v[4]) && /^\d+$/.test(v[5]) ? { x: v[4], y: v[5] } : null } : FX.pictureValue(v, tag, FX.b64bytes);
        if (!pv || !pv.ref) return null;
        var ref = pv.ref.replace(/^0:([0-9a-f-]{36})$/, function (all, id) { return ctx.names[id] && /^CommonPicture\./.test(ctx.names[id]) ? ctx.names[id] : all; });
        // The platform names a picture the file does not hold by its uuid (БЛМ: a common command).
        if (/^0:/.test(ref) && !(ctx.platformExport && ctx.hasElement && UUID.test(ref.slice(2)) && !ctx.hasElement(ref.slice(2)))) return null;
        return ['<' + tag + '>', '<xr:Ref>' + ref + '</xr:Ref>', '<xr:LoadTransparent>' + (pv.transparent ? 'true' : 'false') + '</xr:LoadTransparent>'].concat(pv.pixel ? ['<xr:TransparentPixel x="' + pv.pixel.x + '" y="' + pv.pixel.y + '"/>'] : [], ['</' + tag + '>']).join(NL);
    },
    /* a command's shortcut {0, key code, modifiers}: Shift 4, Ctrl 8, Alt 16, written Ctrl+Alt+Shift+key (a scratch configuration
     * of the platform: artifacts/own-cf/shortcut-synth.mjs); a key without a known name gives no answer */
    shortcut: function (tag, v) {
        if (!Array.isArray(v) || v.length !== 3 || v[0] !== '0' || !/^\d+$/.test(v[1]) || !/^\d+$/.test(v[2])) return null;
        var k = +v[1], m = +v[2];
        if (k === 0) return m === 0 ? '<' + tag + '/>' : null;
        if (m & ~28) return null;
        var name = k >= 65 && k <= 90 || k >= 48 && k <= 57 ? String.fromCharCode(k) : k >= 112 && k <= 123 ? 'F' + (k - 111) : SHORTCUT_KEYS[k];
        if (!name) return null;
        return '<' + tag + '>' + (m & 8 ? 'Ctrl+' : '') + (m & 16 ? 'Alt+' : '') + (m & 4 ? 'Shift+' : '') + esc(name) + '</' + tag + '>';
    },
    /* a handler in a record: a common module's uuid and the method's name after it */
    handler: function (tag, v, ctx) {
        if (!Array.isArray(v)) return null;
        for (var i = 0; i + 1 < v.length; i++) {
            var n = typeof v[i] === 'string' && UUID.test(v[i]) ? ctx.names[v[i]] : null;
            if (n && /^CommonModule\./.test(n) && isStr(v[i + 1]) && v[i + 1].s) return '<' + tag + '>' + esc(n + '.' + v[i + 1].s) + '</' + tag + '>';
        }
        return null;
    },
    /* an event as "Name_Имя": the English name */
    event: function (tag, v) {
        if (!isStr(v) || !/^[A-Za-z]+_/.test(v.s)) return null;
        return '<' + tag + '>' + v.s.split('_')[0] + '</' + tag + '>';
    },
    /* a compatibility mode as the platform's version number: 80316 → Version8_3_16 */
    compat: function (tag, v) {
        /* the lowest mode a configuration can have is kept as 0 */
        if (v === '0' && tag === 'CompatibilityMode') return '<' + tag + '>Version8_2_16</' + tag + '>';
        if (v === '2' && tag === 'CompatibilityMode') return '<' + tag + '>Version8_2_13</' + tag + '>';
        if (typeof v !== 'string' || !/^80[1-9]\d\d$/.test(v)) return null;
        var d = +v;
        return '<' + tag + '>Version' + Math.floor(d / 10000) + '_' + (Math.floor(d / 100) % 100) + '_' + (d % 100) + '</' + tag + '>';
    },
    color: function (tag, v, ctx) {
        var T = root.V8TemplateXml || (typeof require === 'function' ? require('./v8-template-xml.js') : null);
        var value = T && T.colorText(v, function (id) { return ctx.names[id]; });
        if (!value && S(v) === '{4,4,{0},4}') value = 'auto';
        return value ? '<' + tag + '>' + esc(value) + '</' + tag + '>' : null;
    },
    /* {2, n, {code, use}×n, 0}: the export names them all, in this order, whatever the record lists */
    functionalities: function (tag, v, ctx, rec) {
        var use = {};
        /* a record of 8.2 has no such cell: the platform's defaults, biometrics and the backup of the OS (УТ 10.3) */
        if (v === undefined) MOBILE_FUNCTIONS.forEach(function (f) { if (f[0] === 'Biometrics' || f[0] === 'OSBackup') use[f[1]] = true; });
        else if (!Array.isArray(v) || !/^\d+$/.test(v[1])) return null;
        else for (var i = 0; i < +v[1]; i++) { var c = v[2 + i]; if (!Array.isArray(c)) return null; use[c[0]] = c[1] === '1'; }
        var out = ['<' + tag + '>'];
        MOBILE_FUNCTIONS.forEach(function (f) { out.push('<app:functionality>', '<app:functionality>' + f[0] + '</app:functionality>', '<app:use>' + !!use[f[1]] + '</app:use>', '</app:functionality>'); });
        /* the messages of permissions: after the functionalities n, {code, text}×n by codes of their own (MESSAGE_PERMISSION_CODES);
           else in cell 51 {2, n, {code, _, 1, text}×n}; in the export's order */
        var said = {}, mn = Array.isArray(v) ? v[2 + +v[1]] : undefined, byMessage = {};
        MESSAGE_PERMISSION_CODES.forEach(function (m) { byMessage[m[1]] = m[0]; });
        var permissionOf = {}; MOBILE_PERMISSIONS.forEach(function (f) { permissionOf[f[0]] = f[1]; });
        if (/^[1-9]\d*$/.test(String(mn))) {
            for (var mi = 0; mi < +mn; mi++) { var me = v[3 + +v[1] + mi], pn = Array.isArray(me) && byMessage[me[0]]; if (!pn) return null; said[permissionOf[pn]] = me[1]; }
        } else {
            var pm = rec && at(rec, '.3.1.1.51');
            if (Array.isArray(pm)) pm.slice(2).forEach(function (e) { if (Array.isArray(e) && e[2] === '1') said[e[0]] = e[3]; });
        }
        MOBILE_PERMISSIONS.forEach(function (f) { if (said[f[1]]) out.push('<app:permissionMessage>', '<app:permission>' + f[0] + '</app:permission>', loc('app:description', said[f[1]]), '</app:permissionMessage>'); });
        return out.concat(['</' + tag + '>']).join(NL);
    },
    /* {n, {"#", 1708fdaa…, 1 | 2}×n}: the platform's application, the mobile one; else nil */
    purposes: function (tag, v) {
        if (!Array.isArray(v) || !/^\d+$/.test(v[0]) || v.length !== 1 + +v[0]) return null;
        if (v[0] === '0') return '<' + tag + '/>';
        var out = ['<' + tag + '>'];
        for (var i = 1; i < v.length; i++) {
            var x = v[i];
            if (!Array.isArray(x) || !isStr(x[0])) return null;
            if (x.length === 1 && x[0].s === 'U' || x[0].s === '#' && x[1] === '1708fdaa-cbce-4289-b373-07a5a74bee92') {
                out.push('<v8:Value xsi:nil="true"/>');
                continue;
            }
            if (x[0].s !== '#' || x[1] !== '1708fdaa-cbce-4289-b373-07a5a74bee91') return null;
            out.push(x[2] === '1' ? '<v8:Value xsi:type="app:ApplicationUsePurpose">PlatformApplication</v8:Value>'
                : x[2] === '2' ? '<v8:Value xsi:type="app:ApplicationUsePurpose">MobilePlatformApplication</v8:Value>' : '<v8:Value xsi:nil="true"/>');
        }
        return out.concat(['</' + tag + '>']).join(NL);
    },
    /* {n, {"#", f251d17e…, {0, mime, uti, ext, variant, custom}}×n}: the share requests a mobile application takes */
    shareTypes: function (tag, v) {
        /* of that property only: an empty list {0} fits any other (Comment, forms, presentations…) */
        if (!/AllowedIncomingShareRequestTypes$/.test(tag)) return null;
        if (!Array.isArray(v) || !/^\d+$/.test(v[0]) || v.length !== 1 + +v[0]) return null;
        if (v[0] === '0') return '<' + tag + '/>';
        var out = ['<' + tag + '>'];
        var el = function (t, x) { return x === '' ? '<app:' + t + '/>' : '<app:' + t + '>' + esc(x) + '</app:' + t + '>'; };
        for (var i = 1; i < v.length; i++) {
            var x = v[i], d = Array.isArray(x) && x[2];
            if (!Array.isArray(x) || !isStr(x[0]) || x[0].s !== '#' || x[1] !== 'f251d17e-94e0-4f9b-974e-d642cf9cb6e4' || !Array.isArray(d) || d.length < 6) return null;
            if (!isStr(d[1]) || !isStr(d[2]) || !isStr(d[3]) || !/^-?\d+$/.test(d[4]) || !/^[01]$/.test(d[5])) return null;
            out.push('<v8:Value xsi:type="app:AllowedIncomingShareRequestType">', el('mime', d[1].s), el('uti', d[2].s), el('ext', d[3].s),
                '<app:processingVariant xsi:type="xs:decimal">' + d[4] + '</app:processingVariant>', '<app:isCustom>' + (d[5] === '1') + '</app:isCustom>', '</v8:Value>');
        }
        return out.concat(['</' + tag + '>']).join(NL);
    },
    mdrefs: function (tag, v, ctx) { return mdrefs(tag, v, ctx, false); },
    /* one object where the newer records keep a list */
    mdrefSingle: function (tag, v, ctx) { return !UUID.test(v) ? null : v === NIL ? '<' + tag + '/>' : mdrefs(tag, ['0', '1', [{ s: '#' }, MD_REF, ['1', v]]], ctx, false); },
    mdrefsSorted: function (tag, v, ctx) { return mdrefs(tag, v, ctx, true); },
    links: function (tag, v, ctx) {
        if (!Array.isArray(v) || !/^\d+$/.test(v[1]) || !/^50\d\d$/.test(v[0])) return null;
        var out = ['<' + tag + '>'], i = 2;
        for (var n = 0; n < +v[1]; n++) {
            var name = v[i], k = +v[i + 1];
            if (!isStr(name)) return null;
            var ids = v.slice(i + 2, i + 2 + k), ch = v[i + 2 + k];
            i += 3 + k;
            if (!k) continue;
            var last = ids[ids.length - 1], path = !Array.isArray(last) ? null
                : ids.every(function (id) { return Array.isArray(id) && id.length === 1 && id[0] === '0'; }) ? ids.map(function () { return '0'; }).join('/')
                : last.length === 1 && /^-\d+$/.test(last[0]) ? standardPath(ctx, last) || last[0] : nameOr(ctx, last[1]);
            if (!path) return null;
            path = ownPath(ctx, path, ids);
            out.push('<xr:Link>', '<xr:Name>' + esc(name.s) + '</xr:Name>', '<xr:DataPath xsi:type="xs:string">' + path + '</xr:DataPath>',
                '<xr:ValueChange>' + (ch === '0' ? 'Clear' : ch === '1' ? 'DontChange' : '?' + ch) + '</xr:ValueChange>', '</xr:Link>');
        }
        if (out.length === 1) return '<' + tag + '/>';
        out.push('</' + tag + '>');
        return out.join(NL);
    },
    value: function (tag, v, ctx, rec) { return tag === 'FillValue' ? CONV.fill(tag, v, ctx, rec) : valueXml(tag, v, ctx); },
    fill: function (tag, v, ctx, rec) {
        return stringFillIsIncompatible(tag, v, ctx, rec) ? '<' + tag + ' xsi:nil="true"/>' : valueXml(tag, v, ctx);
    },
    params: function (tag, v, ctx) {
        if (!Array.isArray(v) || v[0] !== '0' || !/^\d+$/.test(v[1]) || v.length !== 2 + 2 * +v[1]) return null;
        if (v[1] === '0') return '<' + tag + '/>';
        var out = ['<' + tag + '>'];
        for (var i = 2; i < v.length; i += 2) {
            if (!isStr(v[i])) return null;
            var x = valueXml('app:value', v[i + 1], ctx);
            if (x === null) return null;
            out.push('<app:item name="' + esc(v[i].s).replace(/"/g, '&quot;') + '">', x, '</app:item>');
        }
        out.push('</' + tag + '>');
        return out.join(NL);
    },
    privilegedOfConstant: function (tag, v, ctx) { return '<' + tag + '>' + /^Constant\./.test(ctx.names[v] || '') + '</' + tag + '>'; },
    ref: function (tag, v, ctx) {
        /* the extended object stays an id even beside the parent (ibcmd with the parent loaded) */
        var parentOnly = tag === 'ExtendedConfigurationObject' && ctx.parentNames && ctx.parentNames[v];
        if (typeof v !== 'string' || !UUID.test(v)) return null;
        if (tag === 'ExtendedConfigurationObject' && (parentOnly || v === NIL)) return '<' + tag + '>' + v + '</' + tag + '>';
        return v === NIL ? '<' + tag + '/>' : '<' + tag + '>' + nameOr(ctx, v) + '</' + tag + '>';
    }
};

/* the learner's name for links with standard attributes */
CONV.linksStd = CONV.links;
/* link by type: {3, k, {0, id}×k, item}; the last id is the attribute */
CONV.linkType = function (tag, v, ctx) {
    if (!Array.isArray(v) || v[0] !== '3' || !/^\d+$/.test(v[1])) return null;
    var k = +v[1];
    if (!k) return '<' + tag + '/>';
    var last = v[1 + k], path = !Array.isArray(last) ? null
        : k === 1 && last.length === 1 && last[0] === '0' ? '0'
        : last.length === 1 && /^-\d+$/.test(last[0]) ? standardPath(ctx, last) : nameOr(ctx, last[1]);
    if (!path) return null;
    path = ownPath(ctx, path, v.slice(2, 2 + k));
    return ['<' + tag + '>', '<xr:DataPath>' + path + '</xr:DataPath>', '<xr:LinkItem>' + v[2 + k] + '</xr:LinkItem>', '</' + tag + '>'].join(NL);
};

/* a property by its rule: the normalized lines, or null (then a note) */
function present(rule, rec) {
    var pr = rule.presence;
    if (!pr || !pr.path) return true;
    /* an adopted object goes by what the corpus saw: ERP has none */
    if (pr.adopted) { var own = at(rec, '@belong'); if (own !== undefined && S(own) !== '0') return present({ presence: pr.adopted }, rec); }
    /* always for that belonging (a configuration's own object) */
    var b = pr.belong && pr.path !== '@belong' ? at(rec, '@belong') : undefined;
    if (b !== undefined && pr.belong.indexOf(S(b)) >= 0) return true;
    /* a name block too old to say whose: the configuration's own (ЗУП's functional options) */
    if (pr.belong && b === undefined && rec.nb && rec.nb.length <= 5 && pr.belong.indexOf('0') >= 0) return true;
    var v = at(rec, pr.path);
    if (S(v) === '4' && pr.path.indexOf('@ps:') === 0 && (pr.present.indexOf('2') >= 0 || pr.present.indexOf('3') >= 0)) return true;
    /* a record too old to say whose it is: its own (Accounting's enumeration values) */
    if (v === undefined && pr.path === '@belong' && pr.present.indexOf('0') >= 0) return true;
    if (pr.present.indexOf(v === undefined ? 'undef' : S(v)) >= 0) return true;
    /* or one of a group's values is not the default */
    return !!pr.any && pr.any.some(function (x) { var w = at(rec, x[0]); return w !== undefined && S(w) !== x[1]; });
}
/* the characteristics of an object: {n, {"#", fe839d42…, {4, {1, types}, {1, values}, object, type, value,
 * filter field, filter value, key, data path, use, multiple key, multiple order}}×n}; a field is
 * {1, {0, id}, 0}, by a code {1, {-k}, 0} or none {1, {-1}, 0} and {1, {0}, 0} */
var CHARACTERISTIC = 'fe839d42-d094-40ba-b903-75bccc21ba30';
function characteristicsNode(v, depth) {
    if (!Array.isArray(v) || depth > 3) return null;
    for (var i = 0; i < v.length; i++) {
        var c = v[i];
        if (!Array.isArray(c)) continue;
        if (/^\d+$/.test(c[0]) && Array.isArray(c[1]) && isStr(c[1][0]) && c[1][0].s === '#' && c[1][1] === CHARACTERISTIC) return c;
        var r = characteristicsNode(c, depth + 1);
        if (r) return r;
    }
    return null;
}
function characteristicField(ctx, cell, ownerFull) {
    /* a characteristic stored before the data path and multiple-value fields has none of them: -1 (ERP) */
    if (cell === undefined) return '-1';
    var r = Array.isArray(cell) ? cell[1] : null;
    if (!Array.isArray(r)) return null;
    if (r.length === 2 && typeof r[1] === 'string' && UUID.test(r[1])) {
        if (ownerFull === '') return '0:' + r[1];
        return ctx.names[r[1]] || (UUID.test(ownerFull) ? '0:' + r[1] : null);
    }
    if (r[0] === '-1' || r[0] === '0') return r[0];
    if ((ownerFull === '' || UUID.test(ownerFull)) && /^-\d+$/.test(r[0])) return r[0];
    var codes = ((rules().bag || {}).codes || {})[kindOfName(ownerFull).replace(/\./g, '/')] || {}, n = codes[S(r)];
    /* a tabular section whose line number has a code of its own: -2 is its object's reference (ERP 8.5: three charts' additional attributes) */
    if (!n && r[0] === '-2' && /\.TabularSection\.[^.]+$/.test(ownerFull) && Object.keys(codes).some(function (c) { return codes[c] === 'LineNumber' && c !== '{-2}'; })) n = 'Ref';
    n = n || STD_ROW_ATTRIBUTES[r[0]];
    return n ? ownerFull + '.StandardAttribute.' + n : null;
}
/* a tabular section's reference is -5 or, as an object's, -8 (ERP's characteristics' data path fields) */
/* the standard tabular sections in roles' rights by their codes, ordered by them as the export orders them */
var STD_TS = '28db313d-dbc2-4b83-8c4a-d2aeee708062';
var STD_TABULAR = {
    ChartOfAccounts: { '-12': 'ExtDimensionTypes', attributes: { '-15': 'TurnoversOnly', '-14': 'Predefined', '-13': 'ExtDimensionType', '-12': 'LineNumber' } },
    ChartOfCalculationTypes: { '-30': 'LeadingCalculationTypes', '-20': 'DisplacingCalculationTypes', '-10': 'BaseCalculationTypes', attributes: { '-102': 'Predefined', '-101': 'CalculationType', '-100': 'LineNumber' } }
};
var SOURCE_SETS = ['BusinessProcessObject', 'InformationRegisterRecordSet', 'AccountingRegisterRecordSet', 'AccumulationRegisterRecordSet', 'CalculationRegisterRecordSet', 'ChartOfCalculationTypesObject', 'ChartOfAccountsObject', 'ChartOfCharacteristicTypesObject', 'ExchangePlanObject', 'SequenceRecordSet', 'RecalculationRecordSet', 'ConstantValueManager', 'CatalogObject', 'TaskObject', 'DocumentObject'];
var STD_ROW_ATTRIBUTES = { '-2': 'LineNumber', '-5': 'Ref', '-8': 'Ref' };
var DATA_VERSION_CODE = { Document: '-6', Catalog: '-9' };
/* rights later platforms added, as Designer reads them from a role that lacks them (8.2): the right they came from */
var DERIVED_RIGHTS = { InteractiveDeletePredefinedData: 'InteractiveDelete', InteractiveSetDeletionMarkPredefinedData: 'InteractiveSetDeletionMark', InteractiveClearDeletionMarkPredefinedData: 'InteractiveClearDeletionMark', InteractiveDeleteMarkedPredefinedData: 'InteractiveDeleteMarked', ViewDataHistory: 'View', EditDataHistoryVersionComment: 'View', SwitchToDataHistoryVersion: 'View' };
function characteristicsXml(rec, ctx) {
    var node = characteristicsNode(rec.root, 0);
    if (!node) return '<Characteristics/>';
    var out = ['<Characteristics>'];
    for (var i = 1; i < node.length; i++) {
        /* objects outside the extension (not adopted) by their ids, their fields as 0:id and codes (конфигурация В's конфигурация В) */
        var c = node[i][2], source = function (id) {
            /* no source object (the null id): from="" and the fields by their raw ids (acs: three catalogs' additional attributes, ibcmd 8.5.4) */
            if (id === NIL) return '';
            return ctx.names[id] || (UUID.test(id) ? id : null);
        };
        var types = source(c[1][1]), vals = source(c[2][1]);
        if (types === null || vals === null) return null;
        var f = function (name, k, owner) {
            var step = c[k] && c[k][1];
            // The catalog table's -2 data path is serialized as a code.
            var raw = ctx.fmt === '85' && name === 'DataPathField' && kindOfName(owner) === 'Catalog.TabularSection' &&
                Array.isArray(step) && step.length === 1 && step[0] === '-2';
            var t = raw ? step[0] : characteristicField(ctx, c[k], owner);
            /* the object field of values kept in a tabular section is the section's reference to its object, whatever its code
             * (ERP 8.5: the charts of calculation types' additional attributes, -6) */
            if (t === null && k === 3 && /\.TabularSection\.[^.]+$/.test(owner) && Array.isArray(c[k]) && Array.isArray(c[k][1]) && /^-\d+$/.test(c[k][1][0])) t = owner + '.StandardAttribute.Ref';
            return t === null ? null : '<xr:' + name + '>' + t + '</xr:' + name + '>';
        };
        var lines = ['<xr:Characteristic>', '<xr:CharacteristicTypes from="' + types + '">', f('KeyField', 8, types), f('TypesFilterField', 6, types), valueXml('xr:TypesFilterValue', c[7], ctx), f('DataPathField', 9, types), f('MultipleValuesUseField', 10, types), '</xr:CharacteristicTypes>',
            '<xr:CharacteristicValues from="' + vals + '">', f('ObjectField', 3, vals), f('TypeField', 4, vals), f('ValueField', 5, vals), f('MultipleValuesKeyField', 11, vals), f('MultipleValuesOrderField', 12, vals), '</xr:CharacteristicValues>', '</xr:Characteristic>'];
        if (lines.indexOf(null) >= 0) return null;
        out.push(lines.join(NL));
    }
    out.push('</Characteristics>');
    return out.join(NL);
}
/* a functional option's content: {0, n, {"#", 3ea29ea5…, {0, {"#", 157fa490…, {1, id}}}}×n} */
function optionContent(rec, ctx) {
    var v = Array.isArray(rec.root[1]) ? rec.root[1][3] : null;
    if (!Array.isArray(v) || v[0] !== '0' || !/^\d+$/.test(v[1])) return undefined;
    if (v[1] === '0') return '<Content/>';
    var out = ['<Content>'];
    for (var i = 2; i < v.length; i++) {
        var ref = v[i] && v[i][2] && v[i][2][1] && v[i][2][1][2], n = Array.isArray(ref) ? ctx.names[ref[1]] : null;
        if (!Array.isArray(ref)) return null;
        /* an object no longer in the configuration: the export leaves it out (ЗУП 8.5: 5 references, 4 objects) */
        if (n) out.push('<xr:Object>' + n + '</xr:Object>');
    }
    if (out.length === 1) return '<Content/>';
    out.push('</Content>');
    return out.join(NL);
}
/* the objects a common attribute goes to: {3, n, (id, {2, use, separation})×n} */
var COMMON_ATTRIBUTE_USE = ['Auto', 'Use', 'DontUse'];
var COMMON_ATTRIBUTE_TABLE = /^(?:Catalog|Document|ExchangePlan|ChartOfCharacteristicTypes|ChartOfAccounts|ChartOfCalculationTypes|InformationRegister|AccumulationRegister|AccountingRegister|CalculationRegister|BusinessProcess|Task)\.[^.]+$/;
function commonAttributeAvailable(attribute, table, allowAutomatic) {
    if (attribute.separated && !attribute.simultaneous && !/^ExchangePlan\.[^.]+$/.test(table)) return false;
    var use = attribute.objects[table];
    return use === '1' || (use !== '2' && allowAutomatic && attribute.automatic && COMMON_ATTRIBUTE_TABLE.test(table));
}
function indexCommonAttribute(ctx, rec, rules) {
    var content = Array.isArray(rec.root[1]) ? rec.root[1][2] : null;
    if (!Array.isArray(content) || !/^\d+$/.test(content[1])) return;
    var use = rules && rules.props.AutoUse;
    var automatic = use && property('AutoUse', use, rec, ctx) === '<AutoUse>Use</AutoUse>';
    var separation = rules && rules.props.DataSeparation;
    var separated = separation && property('DataSeparation', separation, rec, ctx) === '<DataSeparation>Separate</DataSeparation>';
    var separatedUse = rules && rules.props.SeparatedDataUse;
    var simultaneous = separated && separatedUse &&
        property('SeparatedDataUse', separatedUse, rec, ctx) === '<SeparatedDataUse>IndependentlyAndSimultaneously</SeparatedDataUse>';
    var objects = Object.create(null);
    for (var i = 2; i + 1 < content.length; i += 2) {
        if (Array.isArray(content[i + 1])) objects[content[i]] = content[i + 1][1];
    }
    (ctx.commonAttributes ||= Object.create(null))[rec.name] = { automatic: !!automatic, separated: !!separated, simultaneous: !!simultaneous, objects: objects };
}
function attributeContent(rec, ctx) {
    var v = Array.isArray(rec.root[1]) ? rec.root[1][2] : null;
    if (!Array.isArray(v) || !/^\d+$/.test(v[1])) return undefined;
    if (v[1] === '0') return '<Content/>';
    var out = ['<Content>'];
    for (var i = 2; i + 1 < v.length; i += 2) {
        var n = ctx.names[v[i]], c = v[i + 1], use = COMMON_ATTRIBUTE_USE[+c[1]], cond = c[2] && !/^0+-/.test(c[2]) ? ctx.names[c[2]] : '';
        // An object the file does not hold is left out, as ibcmd does (УХ: 2 of 127).
        if (!n && ctx.platformExport && !ctx.ext && use && UUID.test(v[i]) && ctx.hasElement && !ctx.hasElement(v[i])) continue;
        if (!n || !use || cond === undefined) return null;
        out.push('<xr:Item>', '<xr:Metadata>' + n + '</xr:Metadata>', '<xr:Use>' + use + '</xr:Use>', cond ? '<xr:ConditionalSeparation>' + cond + '</xr:ConditionalSeparation>' : '<xr:ConditionalSeparation/>', '</xr:Item>');
    }
    out.push('</Content>');
    return out.join(NL);
}
/* the packages of a web service: {0, n, {"#", 157fa490…, {1, id}}×n}, then past the file's name the namespaces of the platform's {n, "uri"…} */
/* the XDTO type of an operation or its parameter: {0, namespace, name}; the namespaces of the file's root by their prefixes,
   any other declared on the element with the prefix by its depth (d6p1 for an operation, d8p1 for a parameter) */
var XDTO_PREFIX = { 'http://www.w3.org/2001/XMLSchema': 'xs', 'http://v8.1c.ru/8.1/data/core': 'v8' };
function xdtoType(tag, rule, rec) {
    var v = at(rec, rule.path);
    if (!Array.isArray(v) || v[0] !== '0' || !isStr(v[1]) || !isStr(v[2]) || !v[2].s) return undefined;
    var ns = v[1].s, name = v[2].s, pfx = XDTO_PREFIX[ns];
    if (pfx) return '<' + tag + '>' + pfx + ':' + esc(name) + '</' + tag + '>';
    var d = ns === 'http://v8.1c.ru/8.2/data/spreadsheet' ? 'mxl' : 'd' + (tag === 'XDTOReturningValueType' ? 6 : 8) + 'p1';
    return '<' + tag + ' xmlns:' + d + '="' + esc(ns).replace(/"/g, '&quot;') + '">' + d + ':' + esc(name) + '</' + tag + '>';
}
function servicePackages(rec, ctx) {
    var v = Array.isArray(rec.root[1]) ? rec.root[1][3] : null, uris = Array.isArray(rec.root[1]) ? rec.root[1][5] : null;
    if (!Array.isArray(v) || !/^\d+$/.test(v[1]) || !Array.isArray(uris)) return undefined;
    if (v[1] === '0' && uris[0] === '0') return '<XDTOPackages/>';
    var out = ['<XDTOPackages>'];
    var item = function (type, value) { out.push('<xr:Item>', '<xr:Presentation/>', '<xr:CheckState>0</xr:CheckState>', '<xr:Value xsi:type="' + type + '">' + value + '</xr:Value>', '</xr:Item>'); };
    for (var i = 2; i < v.length; i++) {
        var id = v[i] && v[i][2] && v[i][2][1], n = ctx.names[id];
        if (!n) return null;
        item('xr:MDObjectRef', n);
    }
    for (var k = 1; k < uris.length; k++) item('xs:string', esc(uris[k].s));
    out.push('</XDTOPackages>');
    return out.join(NL);
}
var BORDER_STYLES = { 0: 'WithoutBorder', 1: 'Single', 2: 'Embossed', 3: 'Indented', 4: 'Underline' };
function legacyMembership(rec, slot) {
    var t = rec.root, nb = rec.nb;
    if (t.length !== 3 || t[0] !== '1' || t[2] !== '0' || !Array.isArray(t[1]) ||
        nb[0] !== '0' || nb.length !== 5 || nb[1][0] !== '0' || nb[1][1] !== '0') return null;
    var list = t[1][slot];
    if (!Array.isArray(list) || list[0] !== '0' || list[1] !== String(list.length - 2)) return null;
    var refs = list.slice(2);
    if (!refs.every(function (ref) {
        return Array.isArray(ref) && ref.length === 3 && isStr(ref[0]) && ref[0].s === '#' && ref[1] === MD_REF &&
            Array.isArray(ref[2]) && ref[2].length === 2 && ref[2][0] === '1' &&
            typeof ref[2][1] === 'string' && UUID.test(ref[2][1]);
    })) return null;
    return refs.map(function (ref) { return ref[2][1]; });
}

function legacyStyleMembership(rec) {
    return rec.sig === '1/4' && Array.isArray(rec.root[1]) &&
        /^(0|1|2)$/.test(rec.root[1][1]) ? legacyMembership(rec, 2) : null;
}

var CF_STYLE_VALUE_DEFAULTS = {
    Color: '<Value xsi:type="v8ui:Color">#000000</Value>',
    Font: '<Value xsi:type="v8ui:Font" ref="style:TextFont" kind="StyleItem"/>',
    Border: ['<Value xsi:type="v8ui:Border" width="0">',
        '<v8ui:style xsi:type="v8ui:ControlBorderType">WithoutBorder</v8ui:style>', '</Value>'].join(NL)
};

/* a style item's value: {"#", 9cd510c7…, 2, colour} or {"#", 9cd510c8…, 1, font, 0} */
function styleValue(rec, ctx) {
    if (!ctx.ext && legacyStyleMembership(rec)) return CF_STYLE_VALUE_DEFAULTS[['Color', 'Font', 'Border'][rec.root[1][1]]];
    var v = Array.isArray(rec.root[1]) ? rec.root[1][2] : null, T = root.V8TemplateXml || (typeof require === 'function' ? require('./v8-template-xml.js') : null);
    /* a value never set is a string: {"S", ""} (ОФР: without it the platform takes black) */
    if (Array.isArray(v) && isStr(v[0]) && v[0].s === 'S' && isStr(v[1])) return v[1].s ? '<Value xsi:type="xs:string">' + esc(v[1].s) + '</Value>' : '<Value xsi:type="xs:string"/>';
    if (!Array.isArray(v) || !isStr(v[0]) || v[0].s !== '#' || !T) return undefined;
    var byId = function (id) { return ctx.names[id]; }, t;
    if (v[1] === '9cd510c7-abfc-11d4-9434-004095e12fc7') {
        var color = v[3];
        t = T.colorText(color, byId);
        if (!t && Array.isArray(color) && color[1] === '4' && Array.isArray(color[2]) &&
            color[2].length === 1 && color[2][0] === '0' &&
            (color.length === 3 && color[0] === '3' || color.length === 4 && color[0] === '4' && color[3] === '4')) t = 'auto';
        return t ? '<Value xsi:type="v8ui:Color">' + t + '</Value>' : null;
    }
    if (v[1] === '9cd510c8-abfc-11d4-9434-004095e12fc7') { t = T.fontText(v[3], byId, false, ctx.ext ? undefined : ctx.compat); return t === null ? null : '<Value xsi:type="v8ui:Font"' + t + '/>'; }
    /* {3, kind, {colour}, style, width, 0, line} */
    if (v[1] === '4d10ca00-111a-4d43-9c96-92cd773716de' && Array.isArray(v[3]) && BORDER_STYLES[v[3][3]]) return ['<Value xsi:type="v8ui:Border" width="' + v[3][4] + '">', '<v8ui:style xsi:type="v8ui:ControlBorderType">' + BORDER_STYLES[v[3][3]] + '</v8ui:style>', '</Value>'].join(NL);
    return null;
}
/* Standard sections of a chart of accounts or calculation types are a named list inside the descriptor. */
function standardTabularRows(rec) {
    var T = STD_TABULAR[rec.kind];
    if (!T || !rec.root) return;
    var found = null;
    (function seek(n, d) {
        if (found || !Array.isArray(n) || d > 4) return;
        var l = n[1];
        if (n[0] === '1' && n.length === 2 && Array.isArray(l) && l[0] === '0' && /^\d+$/.test(l[1]) && +l[1] > 0 && T[l[2]]) { found = l; return; }
        for (var i = 0; i < n.length; i++) seek(n[i], d + 1);
    })(rec.root, 0);
    if (found && found.length === 2 + 2 * +found[1]) return found;
}

function standardTabularAttributeKind(kind) {
    var key = kind + '/StandardTabularSection', bag = rules().bag, names = STD_TABULAR[kind].attributes;
    (bag.codes ||= {})[key] ||= Object.fromEntries(Object.entries(names).map(function (entry) {
        return ['{' + entry[0] + '}', entry[1]];
    }));
    return key;
}

function standardTabular(rec, ctx) {
    var found = standardTabularRows(rec);
    if (!found) return;
    var T = STD_TABULAR[rec.kind], key = standardTabularAttributeKind(rec.kind);
    var out = ['<StandardTabularSections>'];
    for (var k = 0; k < +found[1]; k++) {
        var name = T[found[2 + 2 * k]], b = found[3 + 2 * k];
        if (!name || !Array.isArray(b) || b[0] !== '3' || b.length < 6 || b.length > 7 || !isStr(b[2]) ||
            !/^[01]$/.test(b[3]) || b[4] !== '0') return;
        var syn = loc('xr:Synonym', b[1]), tooltip = loc('xr:ToolTip', b.length === 7 ? b[6] : ['0']);
        var attrs = CONV.stdattrs('xr:StandardAttributes', b[5], ctx, { kind: key });
        if (!syn || !tooltip || !attrs) return;
        var checking = b[3] === '1' ? 'ShowError' : 'DontCheck';
        out.push('<xr:StandardTabularSection name="' + name + '">', syn, CONV.str('xr:Comment', b[2]), tooltip,
            '<xr:FillChecking>' + checking + '</xr:FillChecking>', attrs, '</xr:StandardTabularSection>');
    }
    out.push('</StandardTabularSections>');
    return out.join(NL);
}
var STANDARD_TABULAR_SLOT = {
    ChartOfAccounts: { '24/48>0/2': '.1.39', '25/49>0/2': '.1.39', '30/54>0/2': '.1.39', '32/57>0/2': '.1.39' },
    ChartOfCalculationTypes: { '33/60>0/2': '.1.44', '35/63>0/2': '.1.44' }
};
var NUMERATOR_FIELDS = {
    NumberType: ['.1.2', { '0': 'Number', '1': 'String' }],
    NumberLength: ['.1.3'],
    NumberPeriodicity: ['.1.4', { '0': 'Nonperiodical', '1': 'Year', '2': 'Quarter', '3': 'Month', '4': 'Day' }],
    CheckUnique: ['.1.5', { '0': 'false', '1': 'true' }],
    NumberAllowedLength: ['.1.6', { '0': 'Fixed', '1': 'Variable' }]
};
var LEGACY_DOCUMENT_FIELDS = {
    '34/46>0/2': ['CheckUnique', 'Autonumbering', 'ObjectPresentation', 'ExtendedObjectPresentation', 'ListPresentation'],
    '37/50>0/2': ['SequenceFilling'],
    '38/51>0/2': ['BasedOn', 'DefaultChoiceForm', 'RealTimePosting', 'CheckUnique', 'Autonumbering']
};
function formDescriptorBody(rec) {
    var chain = headPath(rec.root, rec.id);
    var body = chain && chain[chain.length - 2];
    return body && /^(12|13|14|15)$/.test(body[0]) && /^[01]$/.test(body[3]) ? body : null;
}

function extensionChangeBody(kind, rec) {
    if (kind === 'Form' || kind === 'CommonForm') return formDescriptorBody(rec);
    if (kind === 'Template' || kind === 'CommonTemplate') return rec.root[1];
    return null;
}

var EXTENDED_TYPE_PROPERTY = 'b1053250-abe6-11d4-9434-004095e12fc7';
var STYLE_ITEM_TYPE_PROPERTY = '1ab4ba03-e4e6-4bf0-93e9-fcc28cc67567';
var TYPE_DESCRIPTION = 'f5c65050-3bbb-11d5-b988-0050bae0a95d';
function extendedTypeProperty(kind, tag) {
    if (tag === 'Type') return EXTENDED_TYPE_PROPERTY;
    if (tag === 'CommandParameterType' && typeTagOf(kind) === tag) return COMMAND_PARAMETER_TYPE_PROPERTY;
    if (tag === 'Source' && typeTagOf(kind) === tag) return SUBSCRIPTION_SOURCE_PROPERTY;
}
/* the property of a kind whose value is a type an extension can widen */
function typeTagOf(kind) {
    return /(^Common|\/)Command$/.test(kind) ? 'CommandParameterType' : kind === 'EventSubscription' ? 'Source' : 'Type';
}

function extendedType(nb, id, state) {
    if (!nb || !/^[34]$/.test(nb[0]) || nb[5] !== '1' || !/^\d+$/.test(nb[6])) return null;
    // After the property states and the adopted object's UUID are the extended values.
    var start = 8 + 2 * +nb[6], count = nb[start];
    if (!/^\d+$/.test(count) || start + 3 * +count >= nb.length) return null;
    for (var i = start + 1; i <= start + 3 * +count; i += 3) {
        var value = nb[i + 2];
        if (nb[i] === (id || EXTENDED_TYPE_PROPERTY) && nb[i + 1] === (state || '3') && Array.isArray(value) &&
            isStr(value[0]) && value[0].s === '#' && value[1] === TYPE_DESCRIPTION &&
            Array.isArray(value[2]) && isStr(value[2][0]) && value[2][0].s === 'Pattern') return value[2];
    }
    return null;
}

function typePropertyState(nb, id) {
    for (var i = 0; i < +nb[6]; i++) if (nb[7 + 2 * i] === id) return nb[8 + 2 * i];
}
function typeChecked(nb, id) {
    var state = typePropertyState(nb, id);
    // 3: the extension adds types and checks none.
    return state === '2' || id === EXTENDED_TYPE_PROPERTY && state !== undefined && state !== '4' && state !== '3';
}
function typeCheckedManually(nb, id) {
    if (nb[0] !== '4') return false;
    var start = extensionCheckCountIndex(nb), end = extensionObjectActionIndex(nb);
    return start >= 0 && end > start && nb.slice(start + 1, end).includes(id);
}
function adoptedTypeNeedsState(kind) {
    return kind === 'Constant' || kind === 'SessionParameter' || kind === 'CommonAttribute' ||
        kind === 'ChartOfAccounts/AccountingFlag' || kind === 'ChartOfAccounts/ExtDimensionAccountingFlag' ||
        /\/(Attribute|Dimension|Resource|AddressingAttribute)$/.test(kind);
}
function memberTypeVisible(ext, kind, rec) {
    if (!ext || !adoptedTypeNeedsState(kind) || !rec.nb || S(at(rec, '@belong')) !== '1') return true;
    return !!extendedType(rec.nb) || at(rec, '@ps:' + EXTENDED_TYPE_PROPERTY) !== undefined;
}
function extendedTypeXml(tag, xml) {
    return xml ? ['<xr:' + tag + ' xsi:type="v8:TypeDescription">']
        .concat(xml.split(NL).slice(1, -1), ['</xr:' + tag + '>']) : [];
}
function property(tag, rule, rec, ctx) {
    if (!ctx.ext && rec.kind === 'Document' && LEGACY_DOCUMENT_FIELDS[rec.sig]?.includes(tag)) {
        rule = rules().kinds[ctx.fmt].Document['40/53>0/2'].props[tag];
    }
    var typeProperty = extendedTypeProperty(rec.kind, tag);
    if (ctx.ext && !ctx.__ownType && typeProperty && rec.nb) {
        var addedType = extendedType(rec.nb, typeProperty);
        var notifiedType = extendedType(rec.nb, typeProperty, '4');
        if (addedType || notifiedType) {
            var checked = typeChecked(rec.nb, typeProperty);
            var ownNotification = !notifiedType && typePropertyState(rec.nb, typeProperty) === '4';
            var own = null;
            // The record's own type holds the check value, or the notification when no check is present.
            if (checked || ownNotification) {
                ctx.__ownType = true;
                try { own = property(tag, rule, rec, ctx); } finally { ctx.__ownType = false; }
                if (!own) return null;
            }
            var manual = checked && ctx.profile === '854' && typeCheckedManually(rec.nb, typeProperty);
            var notify = notifiedType ? CONV.type('Type', notifiedType, ctx) : ownNotification ? own : null;
            return ['<' + tag + ' xsi:type="xr:ExtendedProperty">'].concat(
                extendedTypeXml('CheckValue', checked && !manual && own),
                extendedTypeXml('ExtendValue', addedType && CONV.type('Type', addedType, ctx)),
                extendedTypeXml('NotifyValue', notify), extendedTypeXml('ManualCheckValue', manual && own),
                ['</' + tag + '>']).join(NL);
        }
    }
    if (!ctx.ext && (tag === 'FormType' || tag === 'Comment' || tag === 'IncludeHelpInContents') &&
        (rec.kind === 'Form' || rec.kind === 'CommonForm')) {
        var formBody = formDescriptorBody(rec);
        if (formBody) {
            if (tag === 'FormType') return '<FormType>' + (formBody[3] === '0' ? 'Ordinary' : 'Managed') + '</FormType>';
            if (tag === 'Comment' && isStr(rec.nb[4])) return CONV.str(tag, rec.nb[4]);
            if (tag === 'IncludeHelpInContents' && /^[01]$/.test(formBody[2])) {
                return '<IncludeHelpInContents>' + (formBody[2] === '1' ? 'true' : 'false') + '</IncludeHelpInContents>';
            }
        }
    }
    // The descriptor of an early common form has no presentations: their cells hold its body (utp: 1/3>7/3).
    if (!ctx.ext && rec.kind === 'CommonForm' && /^(?:ExtendedPresentation|Explanation)$/.test(tag) && !/^4\/5>/.test(rec.sig)) return '<' + tag + '/>';
    if (rec.kind === 'DocumentNumerator' && rec.sig === '3/7' && Object.hasOwn(NUMERATOR_FIELDS, tag)) {
        var field = NUMERATOR_FIELDS[tag], code = at(rec, field[0]);
        var value = field[1] ? field[1][code] : /^\d+$/.test(code) ? code : undefined;
        return value === undefined ? null : '<' + tag + '>' + value + '</' + tag + '>';
    }
    /* Versions 20 and 21 do not enable period correction. The platform
     * exports zero independently of any trailing legacy cell. */
    if (!ctx.ext && rec.kind === 'AccountingRegister' && /^(?:20\/29|21\/30)>0\/2$/.test(rec.sig) &&
        tag === 'PeriodAdjustmentLength') {
        return '<PeriodAdjustmentLength>0</PeriodAdjustmentLength>';
    }
    if (tag === 'Characteristics') return characteristicsXml(rec, ctx);
    if (tag === 'StandardTabularSections') { var st = standardTabular(rec, ctx); if (st !== undefined) return st; }
    var special = tag === 'Content' && rec.kind === 'FunctionalOption' ? optionContent(rec, ctx) : tag === 'Content' && rec.kind === 'CommonAttribute' ? attributeContent(rec, ctx) : tag === 'XDTOPackages' && rec.kind === 'WebService' ? servicePackages(rec, ctx) : tag === 'Value' && rec.kind === 'StyleItem' ? styleValue(rec, ctx) : (tag === 'XDTOReturningValueType' || tag === 'XDTOValueType') && rule.path ? xdtoType(tag, rule, rec) : undefined;
    if (special !== undefined) return special;
    if (rule.conv === 'const') return rule.value;
    if (rule.conv === 'unknown') return null;
    if (rule.recordSignature && rec.sig !== rule.recordSignature) return rule.signatureDefault ?? null;
    var v = at(rec, rule.path);
    if (rule.requireKnownRef && !ctx.names[v]) return '<' + tag + '/>';
    /* a record too old to hold it: what the export says of such a record */
    if (v === undefined) return rule.older !== undefined ? rule.older : rule.conv === 'functionalities' ? convert(rule.conv, tag, v, ctx, rec) : null;
    /* a later cell that says more: the 8.5 modes of the interface */
    if (rule.over && rule.over.map[S(at(rec, rule.over.path))] !== undefined) return rule.over.map[S(at(rec, rule.over.path))];
    if (rule.conv === 'map') {
        if (typeof v === 'string' && UUID.test(v) && ctx.names[v] && rule.map['@ref']) return '<' + tag + '>' + ctx.names[v] + '</' + tag + '>';
        var key = S(v);
        if (key === NIL && rule.map['@ref'] && rule.map[key] === undefined) return '<' + tag + '/>';
        return rule.map[key] !== undefined ? rule.map[key] : rule.older !== undefined ? rule.older : null;
    }
    return convert(rule.conv, tag, v, ctx, rec);
}
/* a converter by name; "<name>@2" takes the value out of {"#", type, value} */
function convert(name, tag, v, ctx, rec) {
    if (/@2$/.test(name)) {
        if (!(Array.isArray(v) && isStr(v[0]) && v[0].s === '#')) return null;
        v = v[2];
        name = name.slice(0, -2);
    }
    var f = CONV[name];
    return f ? f(tag, v, ctx, rec) : null;
}
/* fields of the object (input by string, …): {0, n, {"#", field type, {code} | {…, id}}×n} */
CONV.extensionMissingActions = function (tag, value) {
    if (!Array.isArray(value) || value[0] !== String(value.length - 1)) return null;
    var actions = Object.create(null);
    for (var i = 1; i < value.length; i++) {
        var row = value[i], key = row?.[0], action = row?.[1];
        var name = key?.[0]?.s === 'N' && EXTENSION_OBJECT_ACTIONS[Number(key[1]) - 100];
        var code = action?.[0]?.s === '#' && action[1] === EXTENSION_ACTION_TYPE &&
            action[2]?.[0] === EXTENSION_ACTION_TYPE && EXTENSION_ACTIONS[action[2][1]];
        if (!name || !code || actions[name]) return null;
        actions[name] = code;
    }
    if (value[0] === '0') return '<' + tag + '/>';
    return ['<' + tag + '>'].concat(Object.keys(actions).reverse().map(function (name) {
        return '<xr:' + name + '>' + actions[name] + '</xr:' + name + '>';
    }), ['</' + tag + '>']).join(NL);
};

CONV.fields = function (tag, v, ctx) {
    if (!Array.isArray(v) || v[0] !== '0' || !/^\d+$/.test(v[1]) || v.length !== 2 + +v[1]) return null;
    if (v[1] === '0') return '<' + tag + '/>';
    var out = ['<' + tag + '>'];
    for (var i = 2; i < v.length; i++) {
        var it = v[i];
        if (!Array.isArray(it) || !isStr(it[0]) || it[0].s !== '#' || !Array.isArray(it[2])) return null;
        var r = it[2], p = r.length === 1 && /^-\d+$/.test(r[0]) ? standardPath(ctx, r) : ctx.names[r[r.length - 1]];
        if (!p) return null;
        out.push('<xr:Field>' + p + '</xr:Field>');
    }
    out.push('</' + tag + '>');
    return out.join(NL);
};
/* a standard attribute of the object being written, by its code {-k} */
function standardPath(ctx, code) {
    var B = rules().bag, n = B && ctx.cur && ((B.codes || {})[ctx.cur.kind] || {})[S(code)];
    return n ? ctx.cur.full + '.StandardAttribute.' + n : null;
}
/* the standard attributes: {1, n, ({code}, class, {14, k, (property, value)×k})×n},
 * the items in the record's order, their properties in the export's order */
/* the defaults of standard attributes' properties a version-13 bag does not hold (seen in ERP) */
/* the owner's: Deny (1229 of 1229 catalogs of ERP 8.3) */
/* what an older version of the record has not yet: the export writes the default (Accounting 3.0: versions 8, 9, 11, 12, 13, none otherwise) */
var STDATTR_OLD_DEFAULTS = { 'xr:TypeReductionMode': 'TransformValues', 'xr:CreateOnInput': 'Auto', 'xr:ChoiceHistoryOnInput': 'Auto', 'xr:DataHistory': 'Use' };
/* values the corpus' samples have not shown (ERP 8.3): an undefined reduction mode is TransformValues (10 658 of 10 658),
 * the data history's 0 is DontUse */
var STDATTR_FALLBACK = { 'xr:TypeReductionMode {"U"}': '<xr:TypeReductionMode>TransformValues</xr:TypeReductionMode>',
    /* the choice history never set (ЗУП 8.5: six standard attributes of an exchange plan) */
    'xr:ChoiceHistoryOnInput {"U"}': '<xr:ChoiceHistoryOnInput>Auto</xr:ChoiceHistoryOnInput>',
    /* creating on input never set (БП 2.0: the order of 14 enumerations, the activity of 6 registers, the record type of 2) */
    'xr:CreateOnInput {"U"}': '<xr:CreateOnInput>Auto</xr:CreateOnInput>',
    /* older standard-attribute bags can leave data history undefined */
    'xr:DataHistory {"U"}': '<xr:DataHistory>Use</xr:DataHistory>',
    'xr:DataHistory {"#",d46ea122-3201-4e5e-bed4-e669c6e463c8,{d46ea122-3201-4e5e-bed4-e669c6e463c8,0}}': '<xr:DataHistory>DontUse</xr:DataHistory>' };
/* a value the samples of a property have not shown: {"S", text} of a comment or a mask, {"#", …, link} of a link by type */
function stdValue(tag, v, ctx) {
    if (!Array.isArray(v) || !isStr(v[0])) return null;
    if (v[0].s === 'S' && isStr(v[1])) return v[1].s ? '<' + tag + '>' + esc(v[1].s) + '</' + tag + '>' : '<' + tag + '/>';
    if (v[0].s === '#' && tag === 'xr:LinkByType') return CONV.linkType(tag, v[2], ctx);
    /* a form chosen by its id {1, form} (ERP 8.5: ГруппыСотрудников' Parent) */
    if (v[0].s === '#' && tag === 'xr:ChoiceForm' && Array.isArray(v[2]) && v[2].length === 2 && v[2][0] === '1' && ctx.names[v[2][1]]) return '<' + tag + '>' + esc(ctx.names[v[2][1]]) + '</' + tag + '>';
    return null;
}
/* a standard attribute whose properties are all their defaults */
var STDATTR_DEFAULT_LINES = ['<xr:LinkByType/>', '<xr:FillChecking>DontCheck</xr:FillChecking>', '<xr:MultiLine>false</xr:MultiLine>', '<xr:FillFromFillingValue>false</xr:FillFromFillingValue>',
    '<xr:CreateOnInput>Auto</xr:CreateOnInput>', '<xr:TypeReductionMode>TransformValues</xr:TypeReductionMode>', '<xr:MaxValue xsi:nil="true"/>', '<xr:ToolTip/>',
    '<xr:ExtendedEdit>false</xr:ExtendedEdit>', '<xr:Format/>', '<xr:ChoiceForm/>', '<xr:QuickChoice>Auto</xr:QuickChoice>', '<xr:ChoiceHistoryOnInput>Auto</xr:ChoiceHistoryOnInput>',
    '<xr:EditFormat/>', '<xr:PasswordMode>false</xr:PasswordMode>', '<xr:DataHistory>Use</xr:DataHistory>', '<xr:MarkNegatives>false</xr:MarkNegatives>', '<xr:MinValue xsi:nil="true"/>',
    '<xr:Synonym/>', '<xr:Comment/>', '<xr:FullTextSearch>Use</xr:FullTextSearch>', '<xr:ChoiceParameterLinks/>', '<xr:FillValue xsi:nil="true"/>', '<xr:Mask/>', '<xr:ChoiceParameters/>'];
var JOURNAL_STANDARD_ATTRIBUTES = ['Type', 'Ref', 'Date', 'Posted', 'DeletionMark', 'Number'];
function journalStandardAttributeRank(name) {
    var index = JOURNAL_STANDARD_ATTRIBUTES.indexOf(name);
    return index < 0 ? JOURNAL_STANDARD_ATTRIBUTES.length : index;
}
CONV.stdattrs = function (tag, v, ctx, rec) {
    var B = rules().bag;
    if (!B || !Array.isArray(v) || v[0] !== '1' || !/^\d+$/.test(v[1])) return null;
    var n = +v[1];
    if (!n) return '<' + tag + '/>';
    var kind = rec && rec.kind, codes = (B.codes || {})[kind] || {};
    var byTag = {};
    Object.keys(B.props).forEach(function (u) { byTag[B.props[u].tag] = u; });
    var out = ['<' + tag + '>'];
    var items = [];
    for (var k0 = 0; k0 < n; k0++) {
        var slot = v[2 + 3 * k0];
        items.push({ code: S(slot), slot: slot, bag: v[4 + 3 * k0] });
    }
    // Configuration exports order journal attributes by their standard names.
    if (kind === 'DocumentJournal' && !ctx.ext) items.sort(function (a, b) {
        return journalStandardAttributeRank(codes[a.code]) - journalStandardAttributeRank(codes[b.code]);
    });
    /* a list of 8.2 (properties of version 8) has no name of predefined data (an exchange plan: this node): the export puts its defaults first */
    var newCode = Object.keys(codes).filter(function (c) { return /^(PredefinedDataName|ThisNode)$/.test(codes[c]); })[0];
    var firstVersion = Array.isArray(items[0].bag) && items[0].bag[0];
    var legacyCatalog = kind === 'Catalog' && rec.sig === '52/58>0/2' && firstVersion === '9';
    var legacyPlan = kind === 'ExchangePlan' && /^(?:2[78]|3[123])\//.test(rec.sig || '');
    if (newCode && (firstVersion === '8' || legacyCatalog || legacyPlan) && !items.some(function (it) { return it.code === newCode; })) items.unshift({ code: newCode, lines: STDATTR_DEFAULT_LINES });
    for (var k = 0; k < items.length; k++) {
        if (items[k].lines) { out.push('<xr:StandardAttribute name="' + codes[items[k].code] + '">'); out.push.apply(out, items[k].lines); out.push('</xr:StandardAttribute>'); continue; }
        var code = items[k].code, bag = items[k].bag, name = codes[code] ||
            (kind === 'AccountingRegister' && accountingDimensionName(items[k].slot));
        /* version 14, or an older one: the same {v, n, (uuid, value)×n} with fewer properties */
        if (!name || !Array.isArray(bag) || !/^\d+$/.test(bag[0]) || +bag[0] < 8 || +bag[0] > 14 || bag.length !== 2 + 2 * +bag[1]) return null;
        var vals = {};
        for (var q = 0; q < +bag[1]; q++) vals[bag[2 + 2 * q]] = bag[3 + 2 * q];
        out.push('<xr:StandardAttribute name="' + name + '">');
        for (var t = 0; t < B.tagOrder.length; t++) {
            var tg = B.tagOrder[t], u = byTag[tg];
            /* a property an older version lacks: the export writes its default */
            if (u && vals[u] === undefined && +bag[0] < 14 && STDATTR_OLD_DEFAULTS[tg]) { out.push('<' + tg + '>' + (name === 'Owner' && tg === 'xr:TypeReductionMode' ? 'Deny' : STDATTR_OLD_DEFAULTS[tg]) + '</' + tg + '>'); continue; }
            if (!u || vals[u] === undefined) continue;
            var r = B.props[u], x;
            /* a converter with exceptions (the platform's enumerations) in its map */
            if (r.map && r.map[S(vals[u])] !== undefined) x = r.map[S(vals[u])];
            else if (r.conv === 'map') x = stdValue(tg, vals[u], ctx);
            else x = convert(r.conv, tg, vals[u], ctx, rec);
            /* the owner's undefined reduction mode is Deny (ЗУП 8.5: 7 catalogs whose attributes all held {"U"}) */
            if ((x === undefined || x === null) && name === 'Owner' && tg === 'xr:TypeReductionMode' && S(vals[u]) === '{"U"}') x = '<xr:TypeReductionMode>Deny</xr:TypeReductionMode>';
            if (x === undefined || x === null) x = STDATTR_FALLBACK[tg + ' ' + S(vals[u])];
            if (x === undefined || x === null) return null;
            out.push(x);
        }
        out.push('</xr:StandardAttribute>');
    }
    out.push('</' + tag + '>');
    return out.join(NL);
};

/* normalized lines (no indent) → lines at `depth` tabs; a text spanning
 * lines keeps its own line breaks */
function indent(block, depth) {
    var out = [], lines = block.split(NL), d = depth, open = null;
    for (var i = 0; i < lines.length; i++) {
        var l = lines[i];
        if (open) { out.push(l); if (l.indexOf('</' + open + '>') >= 0) open = null; continue; }
        var closing = /^<\//.test(l);
        if (closing) d--;
        /* a namespace declared on the element itself is named by the element's depth: d<tabs + 1>p1 */
        if (/^<[^>]* xmlns:d\d+p1="/.test(l) && !/xmlns:d\d+p1="[^"]*"[^>]*xmlns:d\d+p1="/.test(l)) l = l.replace(/\bd\d+p1\b/g, 'd' + (d + 1) + 'p1');
        out.push(tabs(d) + l);
        var m = l.match(/^<([\w:]+)(?:\s[^>]*)?>(.*)$/);
        if (m && !/\/>$/.test(l)) {
            if (m[2] === '') d++;
            else if (m[2].indexOf('</' + m[1] + '>') < 0) open = m[1];
        }
    }
    return out;
}
function tabs(n) { var s = ''; for (var i = 0; i < n; i++) s += '\t'; return s; }

// ---------------------------------------------------------------- the source

/* a source of streams over a V8Container (whole or by a reader) */
function sourceOf(box, inflateRaw) {
    return {
        names: function () { return box.names(); },
        has: function (n) { return box.has(n); },
        load: function (n) { return box.load(n, { compression: 'auto', inflateRaw: inflateRaw }).then(function (r) { return r.data; }); }
    };
}

// ---------------------------------------------------------------- the configuration

var NS = {
    '83': 'xmlns="http://v8.1c.ru/8.3/MDClasses" xmlns:app="http://v8.1c.ru/8.2/managed-application/core" xmlns:cfg="http://v8.1c.ru/8.1/data/enterprise/current-config" xmlns:cmi="http://v8.1c.ru/8.2/managed-application/cmi" xmlns:ent="http://v8.1c.ru/8.1/data/enterprise" xmlns:lf="http://v8.1c.ru/8.2/managed-application/logform" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xen="http://v8.1c.ru/8.3/xcf/enums" xmlns:xpr="http://v8.1c.ru/8.3/xcf/predef" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="2.20"',
    '85': 'xmlns="http://v8.1c.ru/8.3/MDClasses" xmlns:app="http://v8.1c.ru/8.2/managed-application/core" xmlns:cfg="http://v8.1c.ru/8.1/data/enterprise/current-config" xmlns:cmi="http://v8.1c.ru/8.2/managed-application/cmi" xmlns:ent="http://v8.1c.ru/8.1/data/enterprise" xmlns:lf="http://v8.1c.ru/8.2/managed-application/logform" xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette" xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xen="http://v8.1c.ru/8.3/xcf/enums" xmlns:xpr="http://v8.1c.ru/8.3/xcf/predef" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="2.21"'
};
NS['854'] = NS['85'].replace('version="2.21"', 'version="2.22"');
function documentOf(lines) { return P.BOM + '<?xml version="1.0" encoding="UTF-8"?>\r\n' + lines.join('\r\n'); }

/* The key of a record's rules: its chain from the item root to the name block */
function signature(chain, start) { return chain.slice(start + 1, -1).map(function (a) { return a[0] + '/' + a.length; }).join('>'); }

/* A record: an object's (its stream) or a member's (inside a group, or in
 * its own stream): { root, nb, sig, id, name } */
function recordOf(tree, id, inGroup) {
    var chain = headPath(tree, id);
    if (!chain) return null;
    var rootv = tree, start = 0;
    if (inGroup) for (var k = chain.length - 2; k >= 0; k--) if (isGroup(chain[k])) { rootv = chain[k + 1]; start = k + 1; break; }
    var nb = chain[chain.length - 1];
    return { root: rootv, nb: nb, sig: signature(chain, start), id: id || nb[1][2], name: isStr(nb[2]) ? nb[2].s : '' };
}
function propertyDefaults(properties, defaults) {
    Object.keys(defaults).forEach(function (tag) {
        var value = defaults[tag];
        properties[tag] = { conv: 'const', value: value ? '<' + tag + '>' + value + '</' + tag + '>' : '<' + tag + '/>' };
    });
}

function propertyDefaultsOf(properties, defaults) {
    var own = Object.assign({}, properties);
    propertyDefaults(own, defaults);
    return own;
}
function legacyAttributeEditingDefaults(properties) {
    propertyDefaults(properties, {
        PasswordMode: 'false', Format: '', EditFormat: '', ToolTip: '', MarkNegatives: 'false', Mask: '', MultiLine: 'false',
        ExtendedEdit: 'false', FillChecking: 'DontCheck', ChoiceFoldersAndItems: 'Items', ChoiceParameterLinks: '',
        ChoiceParameters: '', QuickChoice: 'Auto', CreateOnInput: 'Auto', ChoiceForm: '', LinkByType: '', ChoiceHistoryOnInput: 'Auto'
    });
    properties.MinValue = { conv: 'const', value: '<MinValue xsi:nil="true"/>' };
    properties.MaxValue = { conv: 'const', value: '<MaxValue xsi:nil="true"/>' };
}

var LEGACY_REGISTER_MEMBER_LAYOUTS = new Set([
    'InformationRegister/Resource 5/4>10/2>2/3',
    'InformationRegister/Attribute 2/4>10/2>2/3',
    'InformationRegister/Dimension 8/7>10/2>2/3',
    'AccumulationRegister/Resource 4/3>10/2>2/3',
    'AccumulationRegister/Attribute 2/4>10/2>2/3',
    'AccumulationRegister/Dimension 6/6>10/2>2/3'
]);

var INPUT_AND_HISTORY_DEFAULTS = {
    SearchStringModeOnInputByString: 'Begin', FullTextSearchOnInputByString: 'DontUse', ChoiceDataGetModeOnInputByString: 'Directly',
    ChoiceHistoryOnInput: 'Auto', DataLockFields: '', DataHistory: 'DontUse', UpdateDataHistoryImmediatelyAfterWrite: 'false',
    ExecuteAfterWriteDataHistoryVersionProcessing: 'false'
};
var LEGACY_METADATA_DEFAULTS = {
    'InformationRegister 15/26>0/2': {
        UseStandardCommands: 'true', AuxiliaryRecordForm: '', AuxiliaryListForm: '',
        EnableTotalsSliceFirst: 'false', EnableTotalsSliceLast: 'false', RecordPresentation: '',
        ExtendedRecordPresentation: '', ListPresentation: '', ExtendedListPresentation: '', Explanation: '',
        DataHistory: 'DontUse', UpdateDataHistoryImmediatelyAfterWrite: 'false'
    },
    'AccumulationRegister 14/21>0/2': {
        UseStandardCommands: 'true', AuxiliaryListForm: '', ListPresentation: '', ExtendedListPresentation: '', Explanation: ''
    },
    'Catalog/TabularSection 1/3>2/6>0/2': { ToolTip: '', FillChecking: 'DontCheck' },
    'ChartOfCharacteristicTypes 11/37>0/2': { ChoiceDataGetModeOnInputByString: 'Directly' },
    'ChartOfAccounts 30/54>0/2': {
        DataHistory: 'DontUse', UpdateDataHistoryImmediatelyAfterWrite: 'false',
        ExecuteAfterWriteDataHistoryVersionProcessing: 'false'
    },
    'ChartOfAccounts/Attribute 1/4>27/23>2/3': { DataHistory: 'Use' },
    'Task 32/50': { UpdateDataHistoryImmediatelyAfterWrite: 'false' },
    'Task/Attribute 6/4>27/23>2/3': { DataHistory: 'Use' },
    'Task 31/49': { DataHistory: 'DontUse', UpdateDataHistoryImmediatelyAfterWrite: 'false' },
    'Task/Attribute 1/4>27/23>2/3': { DataHistory: 'Use' },
    'BusinessProcess 28/46': { DataHistory: 'DontUse', UpdateDataHistoryImmediatelyAfterWrite: 'false' },
    // Records of 8.2.13 (ibcmd 8.3.27 of УПП): they end before input by string, the history of choice and the history of data.
    'Catalog 45/52>0/2': Object.assign({ PredefinedDataUpdate: 'Auto' }, INPUT_AND_HISTORY_DEFAULTS),
    'Document 33/45>0/2': Object.assign({ CreateOnInput: 'Use' }, INPUT_AND_HISTORY_DEFAULTS),
    'ExchangePlan 26/40': Object.assign({ CreateOnInput: 'DontUse', IncludeConfigurationExtensions: 'false' }, INPUT_AND_HISTORY_DEFAULTS),
    'BusinessProcess 24/41': Object.assign({ CreateOnInput: 'DontUse' }, INPUT_AND_HISTORY_DEFAULTS),
    'ChartOfCharacteristicTypes 26/50>0/2': Object.assign({ CreateOnInput: 'DontUse', PredefinedDataUpdate: 'Auto' }, INPUT_AND_HISTORY_DEFAULTS),
    'ChartOfAccounts 24/48>0/2': Object.assign({ CreateOnInput: 'DontUse', PredefinedDataUpdate: 'Auto' }, INPUT_AND_HISTORY_DEFAULTS),
    'ChartOfAccounts 25/49>0/2': Object.assign({ CreateOnInput: 'DontUse', PredefinedDataUpdate: 'Auto' }, INPUT_AND_HISTORY_DEFAULTS),
    'ChartOfAccounts/Attribute 1/4>25/21>2/3': { DataHistory: 'Use' },
    'DocumentJournal/Command 0/2>0/3>7/12': { OnMainServerUnavalableBehavior: 'Auto' },
    'BusinessProcess/Attribute 1/4>27/23>2/3': { DataHistory: 'Use' },
    'BusinessProcess/Attribute 6/4>27/23>2/3': { DataHistory: 'Use' },
    'AccumulationRegister/Command 0/2>0/3>7/12': { OnMainServerUnavalableBehavior: 'Auto' },
    'AccountingRegister 21/29>0/2': { PeriodAdjustmentLength: '0' },
    'AccountingRegister/Dimension 6/7>25/21>2/3': { CreateOnInput: 'Auto' },
    'AccountingRegister/Resource 2/6>25/21>2/3': { CreateOnInput: 'Auto' },
    'AccountingRegister/Attribute 2/4>25/21>2/3': { CreateOnInput: 'Auto' }
};

function legacyMissingPropertyRules(kind, signature) {
    var layout = kind + ' ' + signature, defaults = LEGACY_METADATA_DEFAULTS[layout];
    if (defaults) {
        var props = {};
        propertyDefaults(props, defaults);
        return props;
    }
    if (!LEGACY_REGISTER_MEMBER_LAYOUTS.has(layout)) return null;
    var memberProps = {};
    legacyAttributeEditingDefaults(memberProps);
    if (kind.startsWith('InformationRegister/')) {
        propertyDefaults(memberProps, { FillFromFillingValue: 'false' });
        memberProps.FillValue = { conv: 'const', value: '<FillValue xsi:nil="true"/>' };
    }
    return memberProps;
}

/* the rules of a kind and record shape, or the nearest shape of the kind */
function rulesOf(fmt, kind, sig, own, profile) {
    var R = rules().kinds[fmt] || {};
    if (own && kind === 'Document' && (sig === '34/46>0/2' || sig === '39/51>0/2')) return ownLegacyDocumentRules(fmt, sig);
    if (own && kind === 'CommonModule' && sig === '6/8' && R.CommonModule?.['12/10']) {
        // The old server flag also makes the module callable from the client.
        var moduleRule = R.CommonModule['12/10'], moduleProps = Object.assign({}, moduleRule.props);
        var slots = { ClientOrdinaryApplication: 3, Server: 4, ServerCall: 4, ExternalConnection: 5, Privileged: 6, Global: 7 };
        Object.keys(slots).forEach(function (tag) {
            moduleProps[tag] = Object.assign({}, moduleProps[tag], { path: '.1.' + slots[tag] });
        });
        propertyDefaults(moduleProps, { ClientManagedApplication: 'false', ReturnValuesReuse: 'DontUse' });
        return Object.assign({}, moduleRule, { props: moduleProps });
    }
    // These older records carry the same metadata cells when opened by either platform.
    if (fmt === '85') {
        if (kind === 'Configuration' && (sig === CONFIG_PROPS + '/2>1/27>62/55>0/2' || own && sig === CONFIG_PROPS + '/2>1/26>59/53>0/2' ||
            sig === CONFIG_PROPS + '/2>1/24>36/33>0/2')) {
            return legacyConfiguration85Rules(rulesOf('83', kind, sig, own), R.Configuration[CONFIG_PROPS + '/2>1/29>76/77>0/2']);
        }
        if (kind === 'Catalog' && /^(46|47)\/53>0\/2$/.test(sig)) {
            return Object.assign({}, rulesOf('83', kind, sig), { children: R.Catalog['57/61>0/2'].children });
        }
        if (kind === 'Task' && sig === '28/45' ||
            kind === 'BusinessProcess' && sig === '25/42' ||
            /^(Task|BusinessProcess)\/Attribute$/.test(kind) && sig === '1/4>25/21>2/3' ||
            kind === 'Task/AddressingAttribute' && sig === '3/5>25/21>2/3' ||
            kind === 'Constant' && (sig === '11/11>24/22>2/3' || sig === '13/11>25/21>2/3' || sig === '14/12>25/21>2/3' || sig === '6/8>10/2>2/3') ||
            kind === 'Document' && sig === '34/46>0/2' ||
            kind === 'ExchangePlan' && /^(27|28)\/41$/.test(sig) ||
            kind === 'AccumulationRegister/Resource' && sig === '4/3>25/21>2/3' ||
            kind === 'AccumulationRegister/Dimension' && sig === '6/6>25/21>2/3' ||
            kind === 'AccumulationRegister/Attribute' && sig === '2/4>25/21>2/3' ||
            /^(DataProcessor|Report)\/Attribute$/.test(kind) && sig === '0/2>25/21>2/3' ||
            kind === 'ChartOfAccounts/Attribute' && sig === '2/5>27/23>2/3' ||
            kind === 'ChartOfCharacteristicTypes/Attribute' && sig === '6/4>25/21>2/3') return rulesOf('83', kind, sig);
    }
    var k = R[kind];
    if (!k) return null;
    var legacyCommand = kind.endsWith('/Command') && /^0\/2>(?:0\/4>)?1\/3>[78]\/12$/.test(sig)
        ? k[sig] || k[sig.replace(/[78]\/12$/, '9/13')] : null;
    if (legacyCommand?.props.OnMainServerUnavalableBehavior?.map) {
        // This version of the command ends before the server policy cell.
        var commandProps = Object.assign({}, legacyCommand.props);
        var policy = commandProps.OnMainServerUnavalableBehavior;
        commandProps.OnMainServerUnavalableBehavior = { conv: 'const', value: policy.map['0'], presence: policy.presence };
        return Object.assign({}, legacyCommand, { props: commandProps });
    }
    if (fmt === '85' && kind === 'DocumentJournal' && sig === '24/17>0/2' && !k[sig]) return rulesOf('83', kind, sig);
    if (fmt === '85' && (kind === 'Form' || kind === 'CommonForm') && !k[sig]) {
        var legacyForm = rules().kinds['83'][kind]?.[sig];
        // Forms saved before the purpose list use both application types and any interface mode.
        if (legacyForm && legacyForm.props.UsePurposes?.conv === 'const') {
            var legacyOrder = legacyForm.order.slice();
            legacyOrder.splice(legacyOrder.indexOf('UsePurposes') + 1, 0, 'UseInInterfaceCompatibilityMode');
            return Object.assign({}, legacyForm, {
                order: legacyOrder, props: Object.assign({}, legacyForm.props, {
                    UseInInterfaceCompatibilityMode: { conv: 'const', value: '<UseInInterfaceCompatibilityMode>Any</UseInInterfaceCompatibilityMode>' }
                })
            });
        }
    }
    if (fmt === '83' && kind === 'ChartOfCharacteristicTypes/Attribute' && sig === '1/5>27/23>2/3') {
        return rulesOf('85', kind, sig);
    }
    if (kind === 'AccumulationRegister/Resource' && sig === '4/3>25/21>2/3' && k[sig]) {
        var legacyResource = k[sig];
        // The older value record stores both input behaviors in a single choice mode.
        return Object.assign({}, legacyResource, { props: Object.assign({}, legacyResource.props, {
            CreateOnInput: { path: '.0.1.12', conv: 'map', map: {
                '0': '<CreateOnInput>Use</CreateOnInput>',
                '1': '<CreateOnInput>DontUse</CreateOnInput>',
                '2': '<CreateOnInput>Auto</CreateOnInput>'
            } }
        }) });
    }
    if (kind === 'AccumulationRegister/Dimension' && sig === '6/6>10/2>2/3') {
        var dimension = k['6/6>27/23>2/3'];
        // Version 10 predates FillChecking. DenyIncompleteValues is a separate flag.
        return Object.assign({}, dimension, { props: Object.assign({}, dimension.props, {
            FillChecking: { conv: 'const', value: '<FillChecking>DontCheck</FillChecking>' }
        }) });
    }
    if (kind === 'InformationRegister/Dimension' && sig === '8/7>10/2>2/3') {
        var informationDimension = k['6/7>27/23>2/3'];
        return Object.assign({}, informationDimension, { props: Object.assign({}, informationDimension.props, {
            FillFromFillingValue: { conv: 'const', value: '<FillFromFillingValue>true</FillFromFillingValue>' }
        }) });
    }
    if (kind === 'InformationRegister/Resource' && sig === '5/4>10/2>2/3') {
        var informationResource = k['5/4>27/23>2/3'];
        return Object.assign({}, informationResource, { props: Object.assign({}, informationResource.props, {
            MultiLine: { conv: 'const', value: '<MultiLine>false</MultiLine>' }
        }) });
    }
    if (kind === 'CommonAttribute' && sig === '3/13>27/23>2/3' && k['5/15>27/23>2/3']) {
        var commonAttribute = k['5/15>27/23>2/3'], commonProperties = Object.assign({}, commonAttribute.props);
        // In this record, data separation also separates configuration extensions.
        propertyDefaults(commonProperties, { ConfigurationExtensionsSeparation: 'Separate', DataHistory: 'Use' });
        return Object.assign({}, commonAttribute, { props: commonProperties });
    }
    var currentService = kind === 'WebService' && sig === '3/6' ? k['4/8']
        : kind === 'HTTPService' && sig === '1/3' ? k['2/5'] : null;
    if (currentService && !k[sig]) {
        var serviceProperties = Object.assign({}, currentService.props);
        propertyDefaults(serviceProperties, { ReuseSessions: 'DontUse', SessionMaxAge: '20' });
        return Object.assign({}, currentService, { props: serviceProperties });
    }
    if (kind === 'Configuration' && own && sig === CONFIG_PROPS + '/2>1/27>63/56>0/2') {
        var fullConfiguration = configurationRules(k[CONFIG_PROPS + '/2>1/28>68/61>0/2'], sig);
        var configProps = Object.assign({}, fullConfiguration.props);
        propertyDefaults(configProps, { DefaultReportAppearanceTemplate: '', AllowedIncomingShareRequestTypes: '' });
        if (fmt === '85') propertyDefaults(configProps, {
            MainClientApplicationWindowInterfaceVariant: 'NavigationLeft', ClientApplicationTheme: 'Auto',
            ClientApplicationWindowsOpenVariant: 'OpenDataInDialogs', Version85InterfaceMigrationMode: 'DontUse'
        });
        return Object.assign({}, fullConfiguration, { props: configProps });
    }
    /* The records 52/46, 56/52 and 66/59 are learned from extensions, which keep a part of the properties:
     * a configuration with one has them all (УИ in the mode of 8.3.12, ИР in that of 8.2.13). */
    if (kind === 'Configuration' && (/^9cd510cd-abfc-11d4-9434-004095e12fc7\/2>1\/(?:26>50\/44|27>(?:64\/57|67\/60))>0\/2$/.test(sig) ||
        own && /^9cd510cd-abfc-11d4-9434-004095e12fc7\/2>1\/(?:26>(?:52\/46|56\/52)|27>66\/59)>0\/2$/.test(sig))) {
        var configuration = k['9cd510cd-abfc-11d4-9434-004095e12fc7/2>1/28>68/61>0/2'];
        var legacyConfiguration = configurationRules(configuration, sig, own);
        if (fmt === '85' && own && />(?:64\/57|66\/59)>/.test(sig)) {
            // The 8.5 XML includes an empty list for this older body.
            propertyDefaults(legacyConfiguration.props, { AllowedIncomingShareRequestTypes: '' });
        }
        if (fmt === '85' && own && />(?:50\/44|52\/46|56\/52)>/.test(sig)) {
            propertyDefaults(legacyConfiguration.props, {
                AdditionalFullTextSearchDictionaries: '', AuxiliaryReportForm: '', AuxiliaryReportVariantForm: '',
                AuxiliaryReportSettingsForm: '', AuxiliaryDynamicListSettingsForm: '', AuxiliaryDataHistoryChangeHistoryForm: '',
                AuxiliaryDataHistoryVersionDataForm: '', AuxiliaryDataHistoryVersionDifferencesForm: '',
                AuxiliaryCollaborationSystemUsersChoiceForm: '', RequiredMobileApplicationPermissions: '', MobileApplicationURLs: ''
            });
        }
        return legacyConfiguration;
    }
    if (kind === 'ChartOfCalculationTypes' && sig === '28/55>0/2') {
        var calculation = k['35/63>0/2'], earlierCalculation = k['33/60>0/2'];
        // This version ends before the list that newer records use for data lock fields.
        var calculationProps = Object.assign({}, calculation.props, {
            DataLockFields: { conv: 'const', value: '<DataLockFields/>', presence: calculation.props.DataLockFields.presence }
        });
        ['SearchStringModeOnInputByString', 'FullTextSearchOnInputByString', 'ChoiceDataGetModeOnInputByString',
            'CreateOnInput', 'ChoiceHistoryOnInput', 'PredefinedDataUpdate', 'DataHistory',
            'UpdateDataHistoryImmediatelyAfterWrite'].forEach(function (tag) {
            calculationProps[tag] = earlierCalculation.props[tag];
        });
        return Object.assign({}, calculation, { props: calculationProps, order: calculation.order.filter(function (tag) { return tag !== 'StandardTabularSections'; }) });
    }
    if (kind === 'ChartOfCalculationTypes/Attribute' && sig === '2/4>25/21>2/3') {
        var calculationAttribute = k['2/4>27/23>2/3'];
        return Object.assign({}, calculationAttribute, { props: Object.assign({}, calculationAttribute.props, {
            CreateOnInput: { conv: 'const', value: '<CreateOnInput>Auto</CreateOnInput>' }
        }) });
    }
    if (kind === 'Catalog' && sig === '30/39>0/2' && k['57/61>0/2']) {
        var catalog = k['57/61>0/2'];
        var properties = Object.assign({}, catalog.props, {
            Hierarchical: Object.assign({}, catalog.props.Hierarchical, { path: '.1.32' }),
            HierarchyType: Object.assign({}, catalog.props.HierarchyType, { path: '.1.31' }),
            LimitLevelCount: Object.assign({}, catalog.props.LimitLevelCount, { path: '.1.33' }),
            InputByString: { path: '.1.36.1', conv: 'fields' }
        });
        // Designer exports defaults for the properties added after this record.
        propertyDefaults(properties, {
            UseStandardCommands: 'true', SubordinationUse: 'ToItems', CodeAllowedLength: 'Fixed',
            PredefinedDataUpdate: 'Auto', QuickChoice: 'false', ChoiceMode: 'BothWays',
            SearchStringModeOnInputByString: 'Begin', FullTextSearchOnInputByString: 'DontUse',
            ChoiceDataGetModeOnInputByString: 'Directly', AuxiliaryObjectForm: '', AuxiliaryFolderForm: '',
            AuxiliaryListForm: '', AuxiliaryChoiceForm: '', AuxiliaryFolderChoiceForm: '',
            IncludeHelpInContents: 'true', BasedOn: '', DataLockFields: '', DataLockControlMode: 'Automatic', FullTextSearch: 'Use',
            ObjectPresentation: '', ExtendedObjectPresentation: '', ListPresentation: '', ExtendedListPresentation: '',
            Explanation: '', CreateOnInput: 'Use', ChoiceHistoryOnInput: 'Auto', DataHistory: 'DontUse',
            UpdateDataHistoryImmediatelyAfterWrite: 'false', ExecuteAfterWriteDataHistoryVersionProcessing: 'false'
        });
        // The manager's generated type follows the subsystem membership.
        return Object.assign({}, catalog, {
            internal: catalog.internal.replace('{@.1.34}', '{@.1.29}').replace('{@.1.35}', '{@.1.30}'),
            props: properties
        });
    }
    if (kind === 'Catalog/Attribute' && /^(?:3\/5|6\/4)>10\/2>2\/3$/.test(sig)) {
        var tabular = sig.indexOf('6/') === 0;
        var attribute = k[tabular ? '8/5>27/23>2/3' : '6/8>27/23>2/3'];
        if (attribute) {
            var attributeProperties = Object.assign({}, attribute.props, {
                FullTextSearch: Object.assign({}, attribute.props.FullTextSearch, { path: tabular ? '.0.3' : '.0.4' })
            });
            legacyAttributeEditingDefaults(attributeProperties);
            propertyDefaults(attributeProperties, { DataHistory: 'Use' });
            if (!tabular) {
                propertyDefaults(attributeProperties, { FillFromFillingValue: 'false' });
                attributeProperties.FillValue = { conv: 'const', value: '<FillValue xsi:nil="true"/>' };
            }
            return Object.assign({}, attribute, { props: attributeProperties });
        }
    }
    if (kind === 'DataProcessor' && sig === '8/9>0/2' && k['17/12>0/2']) {
        var processor = k['17/12>0/2'], processorProps = Object.assign({}, processor.props);
        propertyDefaults(processorProps, { UseStandardCommands: 'true', AuxiliaryForm: '', ExtendedPresentation: '', Explanation: '' });
        return Object.assign({}, processor, { props: processorProps });
    }
    if (kind === 'DataProcessor/Attribute' && sig === '0/2>10/2>2/3' && k['0/2>27/23>2/3']) {
        var processorAttribute = k['0/2>27/23>2/3'], processorAttributeProps = Object.assign({}, processorAttribute.props);
        legacyAttributeEditingDefaults(processorAttributeProps);
        return Object.assign({}, processorAttribute, { props: processorAttributeProps });
    }
    if (own && kind === 'ChartOfCharacteristicTypes' && sig === '33/57>0/2') {
        // The rules of this record come from adopted objects; its cells are those of the later one without its last two.
        return Object.assign({}, k['34/59>0/2'], { props: propertyDefaultsOf(k['34/59>0/2'].props, { UpdateDataHistoryImmediatelyAfterWrite: 'false' }) });
    }
    if (kind === 'ChartOfCharacteristicTypes' && sig === '11/37>0/2' && k['34/59>0/2']) {
        var characteristic = k['34/59>0/2'], characteristicProps = Object.assign({}, characteristic.props, {
            CheckUnique: Object.assign({}, k['34/59>0/2'].props.CheckUnique, { path: '.1.24' }),
            InputByString: { path: '.1.32.1', conv: 'fields' }
        });
        propertyDefaults(characteristicProps, {
            UseStandardCommands: 'true', CodeAllowedLength: 'Fixed', PredefinedDataUpdate: 'Auto', QuickChoice: 'false',
            CreateOnInput: 'DontUse', SearchStringModeOnInputByString: 'Begin', FullTextSearchOnInputByString: 'DontUse',
            ChoiceHistoryOnInput: 'Auto', AuxiliaryObjectForm: '', AuxiliaryFolderForm: '', AuxiliaryListForm: '',
            AuxiliaryChoiceForm: '', AuxiliaryFolderChoiceForm: '', DataLockFields: '', DataLockControlMode: 'Automatic', FullTextSearch: 'Use',
            ObjectPresentation: '', ExtendedObjectPresentation: '', ListPresentation: '', ExtendedListPresentation: '',
            Explanation: '', DataHistory: 'DontUse', UpdateDataHistoryImmediatelyAfterWrite: 'false'
        });
        return Object.assign({}, characteristic, { props: characteristicProps });
    }
    if (kind === 'Enum' && /^(16\/18|18\/19)>0\/2$/.test(sig) && k['20/21>0/2'] && k['19/20>0/2']) {
        // These records precede the choice-history cell and export its default.
        var enumWithHistory = k['20/21>0/2'];
        return Object.assign({}, enumWithHistory, { props: Object.assign({}, enumWithHistory.props, {
            ChoiceHistoryOnInput: k['19/20>0/2'].props.ChoiceHistoryOnInput
        }) });
    }
    if (kind === 'Enum' && sig === '15/19>0/2' && k['19/20>0/2']) {
        var enumeration = k['19/20>0/2'];
        var enumProps = Object.assign({}, enumeration.props);
        var enumSlots = { UseStandardCommands: 7, DefaultListForm: 10, DefaultChoiceForm: 11, ChoiceMode: 12,
            QuickChoice: 13, ListPresentation: 16, ExtendedListPresentation: 17, Explanation: 18 };
        Object.keys(enumSlots).forEach(function (tag) {
            enumProps[tag] = Object.assign({}, enumProps[tag], { path: '.1.' + enumSlots[tag] });
        });
        enumProps.AuxiliaryListForm = { path: '.1.14', conv: 'ref' };
        enumProps.AuxiliaryChoiceForm = { path: '.1.15', conv: 'ref' };
        delete enumProps.StandardAttributes;
        return Object.assign({}, enumeration, { props: enumProps,
            internal: enumeration.internal.replace('{@.1.8}', '{@.1.9}').replace('{@.1.7}', '{@.1.8}')
        });
    }
    if (kind === 'Sequence' && sig === '4/13>0/2' && k['6/12>0/2']) {
        var sequence = k['6/12>0/2'];
        // Version 4 stores a subsystem list before the documents.
        return Object.assign({}, sequence, { props: Object.assign({}, sequence.props, {
            Documents: Object.assign({}, sequence.props.Documents, { path: '.1.9' }),
            RegisterRecords: Object.assign({}, sequence.props.RegisterRecords, { path: '.1.10' }),
            MoveBoundaryOnPosting: Object.assign({}, sequence.props.MoveBoundaryOnPosting, { path: '.1.11' }),
            DataLockControlMode: Object.assign({}, sequence.props.DataLockControlMode, { path: '.1.12' })
        }) });
    }
    if (profile === '854' && (kind === 'Form' || kind === 'CommonForm') && /15\/7$/.test(sig)) {
        var priorForm = sig.replace(/15\/7$/, '14/6');
        return formDescriptorRules(fmt, k[priorForm], priorForm, kind);
    }
    // An exchange plan's attribute of version 2 has the layout of version 3, not of the tabular 8/5 (БЛМ: filling values).
    if (kind === 'ExchangePlan/Attribute' && sig === '2/5>27/23>2/3' && k['3/5>27/23>2/3']) return k['3/5>27/23>2/3'];
    // A task's tabular attribute without the history of data: no filling value, as in the later 8/5 (БЛМ).
    if (/^(?:Task|BusinessProcess|ChartOfCalculationTypes)\/Attribute$/.test(kind) && sig === '6/4>27/23>2/3' && k['8/5>27/23>2/3']) return k['8/5>27/23>2/3'];
    // The help flag of an earlier command is in its sixth cell too (УК: one of 525 commands has it).
    if (kind === 'CommonCommand' && /^2\/2>[01]\/3>[78]\/12$/.test(sig) && k[sig]?.props.IncludeHelpInContents?.conv === 'const') {
        var help = k[sig].props.IncludeHelpInContents;
        return Object.assign({}, k[sig], { props: Object.assign({}, k[sig].props, { IncludeHelpInContents: { path: '.1.1.2.6', conv: 'map',
            map: { '0': help.value, '1': help.value.replace('false', 'true') }, presence: help.presence } }) });
    }
    // The configurations between the two records read by the rules of the later one, as far as their cells go (Альфа: 59/53).
    if (kind === 'Configuration' && own && sig === CONFIG_PROPS + '/2>1/26>59/53>0/2' && k[CONFIG_PROPS + '/2>1/27>62/55>0/2'])
        return configurationRules(k[CONFIG_PROPS + '/2>1/27>62/55>0/2'], sig, own);
    if (k[sig]) {
        if (own && kind === 'Document' && sig === '38/51>0/2') {
            return Object.assign({}, k[sig], { props: Object.assign({}, k[sig].props, {
                RegisterRecords: Object.assign({}, k[sig].props.RegisterRecords, { conv: 'mdrefsSorted' })
            }) });
        }
        if (kind === 'Configuration') return configurationRules(k[sig], sig, own);
        if (kind === 'Language') return languageRules(k[sig]);
        if (kind === 'Constant') return constantRules(k[sig], sig);
        if (kind === 'Report') return reportRules(fmt, k[sig], sig, profile);
        if (kind === 'DocumentJournal') return documentJournalRules(k[sig], sig);
        if (kind === 'Form' || kind === 'CommonForm') {
            var descriptor = formDescriptorRules(fmt, k[sig], sig, kind);
            if (fmt === '83' && kind === 'Form' && sig === '1/2>0/3>14/6' && k['1/2>0/3>13/5']) {
                // The newer body adds an interface mode. The presentation stays in the wrapper.
                var presentation = k['1/2>0/3>13/5'].props.ExtendedPresentation;
                return Object.assign({}, descriptor, { props: Object.assign({}, descriptor.props, { ExtendedPresentation: presentation }) });
            }
            return descriptor;
        }
        return k[sig];
    }
    var best = null, bestScore = -1;
    Object.keys(k).forEach(function (s) {
        var a = s.split('>'), b = sig.split('>'), score = 0;
        if (a.length !== b.length) return;
        for (var i = 0; i < a.length; i++) if (a[i].split('/')[1] === b[i].split('/')[1]) score++;
        if (score > bestScore) { bestScore = score; best = s; }
    });
    if (!best) return null;
    return Object.assign({}, k[best], { nearest: NEAREST_PROVED.indexOf(kind + ' ' + sig) < 0 });
}
/* Records without rules of their own that the rules of the nearest one read as the platform does (ibcmd 8.5.4, whole configurations). */
var NEAREST_PROVED = ['InformationRegister/Command 0/2>0/3>7/12', 'DataProcessor/Command 0/2>0/3>7/12', 'Report/Command 0/2>0/3>7/12', 'Form 14/6', 'AccumulationRegister/Command 0/2>0/3>7/12', 'AccountingRegister 21/29>0/2', 'CommonPicture 2/3', 'StyleItem 1/4', 'Task 31/49', 'Task 32/50',
    'Task/Attribute 1/4>27/23>2/3', 'Task/Attribute 6/4>27/23>2/3', 'Task/AddressingAttribute 3/5>27/23>2/3', 'BusinessProcess 28/46',
    'BusinessProcess/Attribute 1/4>27/23>2/3', 'ChartOfCharacteristicTypes/Attribute 6/4>27/23>2/3', 'ExchangePlan 34/47',
    'ExchangePlan/Attribute 2/5>27/23>2/3', 'Catalog/Command 0/2>0/4>0/3>7/12', 'CommonTemplate 3/4', 'SessionParameter 0/3>2/3', 'Interface 5/4',
    'InformationRegister 15/26>0/2', 'InformationRegister/Attribute 2/4>10/2>2/3', 'AccumulationRegister 14/21>0/2',
    'AccumulationRegister/Resource 4/3>10/2>2/3', 'AccumulationRegister/Attribute 2/4>10/2>2/3', 'Catalog/TabularSection 1/3>2/6>0/2',
    'ChartOfAccounts 30/54>0/2', 'ChartOfAccounts/Attribute 1/4>27/23>2/3', 'ChartOfAccounts/AccountingFlag 5/2>27/23>2/3',
    'ChartOfAccounts/ExtDimensionAccountingFlag 5/2>27/23>2/3', 'AccountingRegister 20/29>0/2', 'AccountingRegister/Dimension 6/7>25/21>2/3',
    'AccountingRegister/Resource 2/6>25/21>2/3', 'AccountingRegister/Attribute 2/4>25/21>2/3', 'ChartOfCalculationTypes/Attribute 7/5>27/23>2/3',
    'Configuration ' + CONFIG_PROPS + '/2>1/26>52/46>0/2',
    // УПП 1.3 in the mode of 8.2.13
    'Constant 11/11>25/21>2/3', 'Catalog 45/52>0/2', 'Document 33/45>0/2', 'Document/Command 0/2>0/4>0/3>7/12', 'DocumentJournal/Command 0/2>0/3>7/12',
    'BusinessProcess 24/41', 'ExchangePlan 26/40', 'ChartOfCharacteristicTypes 26/50>0/2', 'ChartOfAccounts 24/48>0/2', 'ChartOfAccounts 25/49>0/2',
    'ChartOfAccounts/Attribute 1/4>25/21>2/3', 'ChartOfAccounts/AccountingFlag 5/2>25/21>2/3', 'ChartOfAccounts/ExtDimensionAccountingFlag 5/2>25/21>2/3',
    'CalculationRegister/Resource 4/3>25/21>2/3', 'CalculationRegister/Attribute 2/5>25/21>2/3', 'CalculationRegister/Dimension 5/7>25/21>2/3',
    'Recalculation 3/9>0/2'];

function ownLegacyDocumentRules(fmt, signature) {
    var early = signature === '34/46>0/2';
    var modern = rules().kinds[early ? '83' : fmt].Document['40/53>0/2'];
    var props = Object.assign({}, modern.props);
    if (!early) props.ChoiceDataGetModeOnInputByString = rules().kinds['85'].Document['40/53>0/2'].props.ChoiceDataGetModeOnInputByString;
    // Both records have the same initial property cells and end before the newer document options.
    propertyDefaults(props, { UpdateDataHistoryImmediatelyAfterWrite: 'false' });
    if (early) propertyDefaults(props, {
        CreateOnInput: 'Use', SearchStringModeOnInputByString: 'Begin', FullTextSearchOnInputByString: 'DontUse',
        ChoiceDataGetModeOnInputByString: 'Directly', DataLockFields: '', ChoiceHistoryOnInput: 'Auto', DataHistory: 'DontUse'
    });
    return Object.assign({}, modern, { props: props });
}

function formDescriptorRules(fmt, record, signature, kind) {
    if (!record) return record;
    var previous = /14\/6$/.test(signature) && (rules().kinds[fmt][kind || 'Form'] || {})[signature.replace(/14\/6$/, '13/5')];
    var common = kind === 'CommonForm' && /^4\/5>(?:13\/5|14\/6)$/.test(signature);
    if (!previous && !common) return record;
    // The added interface-mode cell does not change name-block property states.
    var props = Object.assign({}, record.props);
    (previous ? previous.order : []).forEach(function (name) {
        var old = previous.props[name];
        if (props[name] && old.presence) props[name] = Object.assign({}, props[name], { presence: old.presence });
        else if (!props[name] && /^(ObjectBelonging|ExtendedConfigurationObject)$/.test(name)) props[name] = old;
    });
    if (common) props.FormType = {
        path: '.1.1.3', conv: 'map',
        map: { '0': '<FormType>Ordinary</FormType>', '1': '<FormType>Managed</FormType>' },
        presence: { path: '@ps:' + FORM_TYPE_PROPERTY, present: ['2', '3'], belong: ['0'] }
    };
    var interfaceMode = props.UseInInterfaceCompatibilityMode;
    if (fmt === '85' && interfaceMode && interfaceMode.path && kind !== 'CommonForm') {
        props.UseInInterfaceCompatibilityMode = Object.assign({}, interfaceMode, {
            presence: { path: '@ps:c137bf33-c377-41a9-a131-f0c6ef763891', present: ['3', '2', '4'], belong: ['0'] }
        });
    }
    return Object.assign({}, record, {
        order: previous ? previous.order.filter(function (name) { return !!props[name]; }).concat(record.order.filter(function (name) { return previous.order.indexOf(name) < 0; })) : record.order,
        props: props
    });
}

function constantRules(record, signature) {
    var extendedValue = signature.endsWith('>27/23>2/3');
    var earlyQuickChoice = signature === '14/12>25/21>2/3' || signature === '11/11>24/22>2/3';
    if (!extendedValue && !earlyQuickChoice) return record;
    // The value record stores the editing mask and the choice settings in separate cells.
    var fields = {
        Mask: ['.1.1.6', 'str'],
        ChoiceForm: ['.1.1.11', 'ref'],
        ChoiceParameterLinks: ['.1.1.14', 'links'],
        LinkByType: ['.1.1.15', 'linkType'],
        ChoiceParameters: ['.1.1.16', 'params']
    };
    var props = Object.assign({}, record.props);
    if (signature === '14/12>27/23>2/3') {
        props.MultiLine = rules().kinds['83'].Constant['16/17>27/23>2/3'].props.MultiLine;
    }
    if (earlyQuickChoice && props.FillChecking) {
        props.FillChecking = { path: '.1.1.13', conv: 'map', presence: props.FillChecking.presence, map: {
            '0': '<FillChecking>DontCheck</FillChecking>', '1': '<FillChecking>ShowError</FillChecking>'
        } };
    }
    if (extendedValue && props.ChoiceFoldersAndItems) {
        var folders = rules().kinds['83'].Constant['16/17>27/23>2/3'].props.ChoiceFoldersAndItems;
        props.ChoiceFoldersAndItems = Object.assign({}, folders, { presence: props.ChoiceFoldersAndItems.presence });
    }
    if ((earlyQuickChoice || signature === '16/17>27/23>2/3') && props.QuickChoice) {
        props.QuickChoice = { path: '.1.1.12', conv: 'map', presence: props.QuickChoice.presence, map: {
            '0': '<QuickChoice>DontUse</QuickChoice>',
            '1': '<QuickChoice>Use</QuickChoice>',
            '2': '<QuickChoice>Auto</QuickChoice>'
        } };
    }
    if (extendedValue) Object.keys(fields).forEach(function (tag) {
        if (!props[tag]) return;
        var rule = { path: fields[tag][0], conv: fields[tag][1] };
        if (props[tag].presence) rule.presence = props[tag].presence;
        props[tag] = rule;
    });
    return Object.assign({}, record, { props: props });
}

function documentJournalRules(record, signature) {
    if (!['24/17>0/2', '25/17>0/2', '26/17>0/2'].includes(signature)) return record;
    var props = Object.assign({}, record.props, {
        AuxiliaryForm: Object.assign({}, record.props.AuxiliaryForm, { path: '.1.13', conv: 'ref' })
    });
    if (signature === '26/17>0/2') return Object.assign({}, record, { props: props });
    Object.assign(props, {
        UseStandardCommands: { path: '.1.5', conv: 'map', map: {
            '0': '<UseStandardCommands>false</UseStandardCommands>',
            '1': '<UseStandardCommands>true</UseStandardCommands>'
        } },
        IncludeHelpInContents: { path: '.1.7', conv: 'map', map: {
            '0': '<IncludeHelpInContents>false</IncludeHelpInContents>',
            '1': '<IncludeHelpInContents>true</IncludeHelpInContents>'
        } },
        StandardAttributes: { path: '.1.12.1', conv: 'stdattrs', presence: { path: '.1.12.0', present: ['1'] } },
        ListPresentation: { path: '.1.14', conv: 'loc' },
        ExtendedListPresentation: { path: '.1.15', conv: 'loc' },
        Explanation: { path: '.1.16', conv: 'loc' }
    });
    var order = record.order.slice();
    if (!order.includes('StandardAttributes')) order.splice(order.indexOf('ListPresentation'), 0, 'StandardAttributes');
    return Object.assign({}, record, { order: order, props: props });
}

function reportRules(fmt, record, signature, profile) {
    var analytics = signature === '21/20>0/2', variant = signature === '20/19>0/2' || analytics;
    var regular = signature === '19/18>0/2' || variant;
    if (profile === '854' && regular) {
        var analyticsOrder = record.order.slice();
        analyticsOrder.splice(analyticsOrder.indexOf('MainDataCompositionSchema') + 1, 0, 'MainAnalyticsSystemSchema');
        record = Object.assign({}, record, { order: analyticsOrder, props: Object.assign({}, record.props, {
            MainAnalyticsSystemSchema: analytics ? { path: '.1.19', conv: 'ref' }
                : { conv: 'const', value: '<MainAnalyticsSystemSchema/>', presence: { path: '@belong', present: ['0'] } }
        }) });
    }
    if (profile === '854' && analytics) {
        // The appended analytics cell does not change which properties an adopted report inherits.
        var olderProps = rules().kinds[fmt].Report['19/18>0/2'].props;
        Object.keys(record.props).forEach(function (tag) {
            var olderTag = tag === 'MainAnalyticsSystemSchema' ? 'MainDataCompositionSchema' : tag;
            var presence = olderProps[olderTag]?.presence;
            if (presence) record.props[tag] = Object.assign({}, record.props[tag], { presence: presence });
        });
        record.order.unshift('ObjectBelonging');
        record.order.push('ExtendedConfigurationObject');
        record.props.ObjectBelonging = olderProps.ObjectBelonging;
        record.props.ExtendedConfigurationObject = olderProps.ExtendedConfigurationObject;
    }
    if (regular) {
        record = Object.assign({}, record, { props: Object.assign({}, record.props, {
            AuxiliaryForm: Object.assign({}, record.props.AuxiliaryForm, { path: '.1.14', conv: 'ref' }),
            AuxiliarySettingsForm: Object.assign({}, record.props.AuxiliarySettingsForm, { path: '.1.17', conv: 'ref' }),
            SettingsStorage: Object.assign({}, record.props.SettingsStorage, { path: '.1.9', conv: 'ref' })
        }) });
    }
    if (!variant) return record;
    if (fmt === '85') return Object.assign({}, record, { props: Object.assign({}, record.props, {
        AuxiliaryVariantForm: { path: '.1.18', conv: 'ref', presence: record.props.AuxiliaryVariantForm?.presence }
    }) });
    /* Version 20 appends a cell. The shared properties retain their version-19 offsets. */
    var common = rules().kinds[fmt].Report['19/18>0/2'], props = Object.assign({}, record.props);
    ['MainDataCompositionSchema', 'DefaultSettingsForm', 'DefaultVariantForm', 'VariantsStorage', 'ExtendedPresentation'].forEach(function (tag) {
        props[tag] = { path: common.props[tag].path, conv: common.props[tag].conv };
    });
    return Object.assign({}, record, { props: props, children: common.children });
}

function legacyConfiguration85Rules(record, modern) {
    var props = Object.assign({}, record.props);
    // The 8.5 export includes defaults for properties added after this configuration record.
    propertyDefaults(props, {
        AuxiliaryReportForm: '', AuxiliaryReportVariantForm: '', AuxiliaryReportSettingsForm: '',
        AuxiliaryDynamicListSettingsForm: '', AuxiliaryDataHistoryChangeHistoryForm: '',
        AuxiliaryDataHistoryVersionDataForm: '', AuxiliaryDataHistoryVersionDifferencesForm: '',
        AuxiliaryCollaborationSystemUsersChoiceForm: '', MainClientApplicationWindowInterfaceVariant: 'NavigationLeft',
        ClientApplicationTheme: 'Auto', ClientApplicationWindowsOpenVariant: 'OpenDataInDialogs',
        Caption: '', ShortCaption: '', Version85InterfaceMigrationMode: 'DontUse'
    });
    return Object.assign({}, record, { props: props, order: modern.order.filter(function (tag) { return Object.hasOwn(props, tag); }) });
}

function configurationRules(record, signature, own) {
    var mode = record.props.DefaultRunMode, purposes = record.props.UsePurposes;
    var modeState = '@ps:c6c6cdec-9de1-431f-b17a-e442eebf86c1', purposesState = '@ps:da648ef9-2f12-418f-8e2f-8956bc10a66f';
    if (mode && mode.presence && mode.presence.path === purposesState &&
        purposes && purposes.presence && purposes.presence.path === modeState) {
        // The properties share the usual defaults, but each has its own state. XML import uses state 2.
        record = Object.assign({}, record, { props: Object.assign({}, record.props, {
            DefaultRunMode: Object.assign({}, mode, { presence: { path: modeState, present: ['2', '1', '3'] } }),
            UsePurposes: Object.assign({}, purposes, { presence: { path: purposesState, present: ['2', '1', '3'] } })
        }) });
    }
    /* the first roots keep one role of the new objects (УТ 10.3) */
    if (signature.indexOf('>36/33>') >= 0 && record.props.DefaultRoles?.conv === 'unknown') {
        record = Object.assign({}, record, { props: Object.assign({}, record.props, {
            DefaultRoles: Object.assign({}, record.props.DefaultRoles, { path: '.3.1.1.12', conv: 'mdrefSingle' }),
            // the compact code of 8.2.13, as the later roots have it beside the numbers of the versions
            CompatibilityMode: Object.assign({}, record.props.CompatibilityMode, {
                over: { path: '.3.1.1.26', map: { '2': '<CompatibilityMode>Version8_2_13</CompatibilityMode>' } }
            })
        }) });
    }
    // These roots keep the mode in the cell of the later ones (РИТ, 62/55: 80318 read as 8.2.16 before).
    // So do their other properties: a root only grows at the end (the default report form, the brief information).
    var early = own && />(36\/33|59\/53|62\/55)>/.exec(signature), later = early && rules().kinds['83']?.Configuration?.[CONFIG_PROPS + '/2>1/28>68/61>0/2'];
    if (later) {
        later = configurationRules(later, CONFIG_PROPS + '/2>1/28>68/61>0/2', true);
        var length = Number(early[1].split('/')[1]), cells = Object.assign({}, record.props);
        Object.keys(cells).forEach(function (name) {
            var cell = /^\.3\.1\.1\.(\d+)(?:\.|$)/.exec(later.props[name]?.path || '');
            if (!cell || +cell[1] >= length || cells[name].path === later.props[name].path || name === 'ConfigurationExtensionCompatibilityMode') return;
            if (early[1] === '36/33' && name === 'DefaultRoles') return;
            cells[name] = Object.assign({}, later.props[name], cells[name].over ? { over: cells[name].over } : null);
        });
        record = Object.assign({}, record, { props: cells });
    }
    // Their learned cell is the signature of the file, empty in an unsigned one (PayDesk is signed). The dictionaries are in cell 18;
    // the platform has no place for the other two and drops them on import (ibcmd 8.5.4).
    if (record.props.AdditionalFullTextSearchDictionaries?.path === '.10.0.1') {
        var unsigned = {};
        ['AdditionalFullTextSearchDictionaries', 'RequiredMobileApplicationPermissions', 'MobileApplicationURLs'].forEach(function (name) {
            var rule = record.props[name];
            if (rule?.path !== '.10.0.1') return;
            unsigned[name] = name === 'AdditionalFullTextSearchDictionaries' ? { path: '.3.1.1.18', conv: 'mdrefs', presence: rule.presence }
                : { conv: 'const', value: '<' + name + '/>', presence: rule.presence };
        });
        record = Object.assign({}, record, { props: Object.assign({}, record.props, unsigned) });
    }
    var extensionProperties = {};
    var mapping = 'KeepMappingToExtendedConfigurationObjectsByIDs';
    if (record.props[mapping] && />(63\/56|68\/61|76\/77|79\/81)>/.test(signature)) {
        extensionProperties[mapping] = {
            path: '.3.1.1.49', conv: 'map', presence: record.props[mapping].presence,
            map: { '0': '<' + mapping + '>false</' + mapping + '>', '1': '<' + mapping + '>true</' + mapping + '>' }
        };
    }
    [
        ['DefaultStyle', 'ac8f7099-e6c4-4a11-aa97-26105d03cfbc', '3'],
        ['ModalityUseMode', '3a5cca5c-0675-43df-80ca-2cf5163335f2', '2']
    ].forEach(function (entry) {
        var rule = record.props[entry[0]];
        if (rule?.presence?.path === '@belong' && !rule.presence.present.length) {
            extensionProperties[entry[0]] = Object.assign({}, rule, {
                presence: { path: '@ps:' + entry[1], present: [entry[2]] }
            });
        }
    });
    if (Object.keys(extensionProperties).length) {
        record = Object.assign({}, record, { props: Object.assign({}, record.props, extensionProperties) });
    }
    if (own && />(66\/59|67\/60|68\/61|76\/77|79\/81)>/.test(signature)) {
        var storage = [['BinaryDataStorageMode', '.3.1.1.57', '1', '0']];
        if (/>(68\/61|76\/77|79\/81)>/.test(signature)) {
            storage.push(['BinaryDataBlockStorageUseMode', '.3.1.1.60', '0', '1']);
        }
        var storageProps = Object.assign({}, record.props), storageOrder = record.order.slice();
        storage.forEach(function ([tag, path, enabled, disabled]) {
            storageProps[tag] = { path: path, conv: 'map', omitCell: disabled, map: {
                [enabled]: '<' + tag + '>Use</' + tag + '>',
                [disabled]: '<' + tag + '>DontUse</' + tag + '>'
            } };
        });
        storageOrder.splice(storageOrder.indexOf('DataLockControlMode') + 1, 0, ...storage.map(function (entry) { return entry[0]; }));
        record = Object.assign({}, record, { props: storageProps, order: storageOrder });
    }
    var version63 = signature.indexOf('>63/56>') >= 0;
    var version66 = signature.indexOf('>66/59>') >= 0;
    if (version63 || version66) {
        var legacyProps = Object.assign({}, record.props, {
            Comment: { path: '.3.1.1.1.1.4', conv: 'str' },
            Vendor: { path: '.3.1.1.14', conv: 'str' }
        });
        var legacyOrder = record.order;
        if (version63 && !legacyProps.DefaultRoles) {
            legacyProps.DefaultRoles = { path: '.3.1.1.39', conv: 'mdrefs',
                presence: { path: '@ps:6a447e3f-d9d7-4c97-a239-87e3fe6d8055', present: ['1', '2', '3'] } };
            legacyOrder = record.order.slice();
            legacyOrder.splice(legacyOrder.indexOf('Vendor'), 0, 'DefaultRoles');
        }
        record = Object.assign({}, record, { props: legacyProps, order: legacyOrder });
    }
    if (version66) {
        // This record keeps the release version in cell 15 and the purpose in cell 44.
        var purpose = record.props.ConfigurationExtensionPurpose;
        return Object.assign({}, record, { props: Object.assign({}, record.props, {
            ConfigurationExtensionPurpose: { path: '.3.1.1.44', conv: 'map', map: {
                '0': purpose.map['0'], '1': purpose.map['1'], '2': purpose.map['2']
            } }
        }) });
    }
    var version50 = />(?:50\/44|52\/46|56\/52)>/.test(signature);
    var version64 = signature.indexOf('>64/57>') >= 0;
    var version67 = signature.indexOf('>67/60>') >= 0;
    var version76 = />((76\/77)|(79\/81))>/.test(signature);
    var fullVersion63 = version63 && !!record.props.CompatibilityMode;
    if (!version50 && !fullVersion63 && !version64 && !version67 && !version76 && signature.indexOf('>68/61>') < 0) return record;
    var props = Object.assign({}, record.props);
    if (version67 || signature.indexOf('>68/61>') >= 0) {
        // The legacy root uses a compact code for 8.2.13 alongside full platform version numbers (УПП: 68/61).
        var compatibility = props.CompatibilityMode;
        props.CompatibilityMode = Object.assign({}, compatibility, {
            over: { path: compatibility.path, map: { '2': '<CompatibilityMode>Version8_2_13</CompatibilityMode>' } }
        });
    }
    // These versions share the style, interface, storage, and default form cells.
    var references = [
        ['DefaultStyle', 9], ['DefaultInterface', 11],
        ['CommonSettingsStorage', 22], ['ReportsUserSettingsStorage', 23], ['ReportsVariantsStorage', 24],
        ['FormDataSettingsStorage', 25], ['DynamicListsUserSettingsStorage', 34], ['URLExternalDataStorage', 55],
        ['DefaultDynamicListSettingsForm', 35], ['DefaultSearchForm', 37],
        ['DefaultDataHistoryChangeHistoryForm', 46], ['DefaultDataHistoryVersionDataForm', 47],
        ['DefaultDataHistoryVersionDifferencesForm', 48], ['DefaultCollaborationSystemUsersChoiceForm', 50]
    ];
    if (version76) {
        references.push(
            ['AuxiliaryReportForm', 69], ['AuxiliaryReportVariantForm', 70], ['AuxiliaryReportSettingsForm', 71],
            ['AuxiliaryDynamicListSettingsForm', 72], ['AuxiliaryDataHistoryChangeHistoryForm', 73],
            ['AuxiliaryDataHistoryVersionDataForm', 74], ['AuxiliaryDataHistoryVersionDifferencesForm', 75],
            ['AuxiliaryCollaborationSystemUsersChoiceForm', 76]
        );
        // The comment is in the name block. BriefInformation follows DetailedInformation.
        props.Comment = { path: '.3.1.1.1.1.4', conv: 'str' };
        props.Caption = Object.assign({}, props.Caption, { path: '.3.1.1.64', conv: 'loc' });
        props.BriefInformation = Object.assign({}, props.BriefInformation, { path: '.3.1.1.5' });
        props.ConfigurationExtensionCompatibilityMode = { path: '.3.1.1.43', conv: 'compat' };
    }
    references.forEach(function (entry) {
        props[entry[0]] = Object.assign({}, props[entry[0]], { path: '.3.1.1.' + entry[1], conv: 'ref' });
    });
    // The appearance template is stored as a qualified name.
    props.DefaultReportAppearanceTemplate = Object.assign({}, props.DefaultReportAppearanceTemplate, {
        path: '.3.1.1.56', conv: 'str'
    });
    props.Content = Object.assign({}, props.Content, { path: '.3.1.1.27', conv: 'mdrefs' });
    props.StandaloneConfigurationRestrictionRoles = Object.assign({}, props.StandaloneConfigurationRestrictionRoles, {
        path: '.3.1.1.52', conv: 'mdrefs'
    });
    props.DefaultConstantsForm = Object.assign({}, props.DefaultConstantsForm, { path: '.4.1.1.1.1', conv: 'ref' });
    if (version50) {
        // The version-50 configuration keeps compatibility in cell 26.
        // Settings added after its 44-cell body export with platform defaults.
        propertyDefaults(props, {
            URLExternalDataStorage: '', DefaultReportAppearanceTemplate: '', DefaultDataHistoryChangeHistoryForm: '',
            DefaultDataHistoryVersionDataForm: '', DefaultDataHistoryVersionDifferencesForm: '',
            DefaultCollaborationSystemUsersChoiceForm: '', StandaloneConfigurationRestrictionRoles: '',
            AllowedIncomingShareRequestTypes: '', MainClientApplicationWindowMode: 'Normal'
        });
        // The old root has no seventh contained object. Give the object added on export a stable ID.
        var internal = record.internal.replace('{@.9.0}', '{?fb282519-d103-4dd3-bc12-cb271d631dfc}')
            .replace('{@.9.1.1.0.2}', '{?objectId}');
        return Object.assign({}, record, { props: props, internal: internal });
    }
    return Object.assign({}, record, { props: props });
}

function languageRules(record) {
    var synonym = record.props.Synonym;
    if (!synonym || !synonym.presence) return record;
    var presence = Object.assign({}, synonym.presence, {
        adopted: { path: '@ps:cf4abea3-37b2-11d4-940f-008048da11f9', present: ['3'] }
    });
    return Object.assign({}, record, { props: Object.assign({}, record.props, {
        Synonym: Object.assign({}, synonym, { presence: presence })
    }) });
}

/* the InternalInfo of a record by its template */
function internalLines(tpl, rec, owner, kind) {
    if (!tpl || tpl === '-') return null;
    var ok = true;
    var t = tpl.replace(/\{@([^}]*)\}/g, function (all, p) {
        if (p === 'id') return rec.id;
        var v = at(rec, p);
        if (typeof v !== 'string' || !UUID.test(v)) { ok = false; return all; }
        return v;
    }).replace(/\{name\}/g, rec.name).replace(/\{owner\}/g, owner || '');
    if (kind === 'Constant') {
        t = t.replace(/<xr:(TypeId|ValueId)>\{\?[^}]*\}<\/xr:\1>/g, function (_, tag) {
            var suffix = tag === 'TypeId' ? 'typeId' : 'valueId';
            return '<xr:' + tag + '>' + constantValueKeyId(rec.id, suffix) + '</xr:' + tag + '>';
        });
    }
    /* A class id not found in the record is the class's constant (the extension's 7th contained object: the same in every sample). */
    t = t.replace(/<xr:ClassId>\{\?([0-9a-f-]{36})\}<\/xr:ClassId>/g, '<xr:ClassId>$1</xr:ClassId>');
    /* Other generated ids whose inputs are still unknown. */
    var n = 0;
    t = t.replace(/\{\?[^}]*\}/g, function () { return derivedId(rec.id + ':' + (n++)); });
    return ok ? t : null;
}
/* Legacy constants derive their ValueKey UUIDs from the metadata UUID's
 * network-order bytes and the ASCII name. This input fits one SHA-1 block. */
function constantValueKeyId(id, suffix) {
    var block = new Uint8Array(64), hex = id.replace(/-/g, '');
    for (var i = 0; i < 16; i++) block[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    for (var j = 0; j < suffix.length; j++) block[16 + j] = suffix.charCodeAt(j);
    var length = 16 + suffix.length;
    block[length] = 0x80;
    var view = new DataView(block.buffer), words = new Uint32Array(80);
    view.setUint32(60, length * 8);
    function rotate(value, bits) { return (value << bits) | (value >>> (32 - bits)); }
    for (var w = 0; w < 16; w++) words[w] = view.getUint32(w * 4);
    for (; w < 80; w++) words[w] = rotate(words[w - 3] ^ words[w - 8] ^ words[w - 14] ^ words[w - 16], 1);
    var h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
    var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4];
    for (var round = 0; round < 80; round++) {
        var f, k;
        if (round < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
        else if (round < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (round < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; k = 0xca62c1d6; }
        var next = (rotate(a, 5) + f + e + k + words[round]) >>> 0;
        e = d;
        d = c;
        c = rotate(b, 30);
        b = a;
        a = next;
    }
    [a, b, c, d].forEach(function (value, index) { view.setUint32(index * 4, value + h[index]); });
    block[6] = (block[6] & 0x0f) | 0x50;
    block[8] = (block[8] & 0x3f) | 0x80;
    var key = Array.from(block.subarray(0, 16), function (byte) { return byte.toString(16).padStart(2, '0'); }).join('');
    return key.replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5');
}
function derivedId(seed) {
    var hex = '';
    for (var round = 0; round < 4; round++) {
        var h = (0x811c9dc5 ^ round) >>> 0;
        for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
        hex += ('00000000' + h.toString(16)).slice(-8);
    }
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-5' + hex.slice(13, 16) + '-' + '89ab'[parseInt(hex[16], 16) & 3] + hex.slice(17, 20) + '-' + hex.slice(20, 32);
}

/* The properties of adopted objects as ibcmd 8.3.27, 8.5.1 and 8.5.4 treats them (tools/v8-ext-xdto-oracle.mjs, --stage=table):
 * name -> 'flags id' for every kind, or [that of most kinds, { kind: 'flags id' }]. The flags: the state of a value given
 * without one (3 extended, 2 checked, 0 the property has no value here), v the value is exported when the name block holds a state
 * of the property (a: always), e the state Extended is exported with it (x: whatever state is stored), V and E the same by 8.5.4 only.
 * Notify is exported for every one. */
var ADOPTED_PROPERTIES = {
    AccountingFlag: '0 2f25653c-d863-4f59-8030-e94a5edba14e',
    ActionPeriod: '2v cab8b8ca-b4ad-476e-aaaf-097b3426002e',
    ActionPeriodUse: '2v d029903f-b2ae-4120-ae74-097811c24fc6',
    AdditionalIndexes: '0e 2af6a0c6-f230-48e7-abac-cbe3c956b3a2',
    Addressing: '2ve ecd25ed0-49f3-4efc-accc-aef0ad1da2fe',
    AddressingDimension: '2ve 5448b2cc-2952-4876-878f-5c418068bc31',
    Aggregates: '0e 04e7c33a-87b9-429a-a8d7-49d2e7d7c298',
    AllowNull: '2ve 32ed47af-caf6-46db-b4a1-f2654a02bf52',
    AuthenticationSeparation: '0 a34bf27e-5104-46ca-b390-152693c0aabd',
    AutoConnect: '0 88f198f5-2bbe-4383-a95b-77e0ea2c1920',
    AutoOrderByCode: '0 5d4adc0c-c59d-4ce5-aa4b-87db885f5d51',
    AutoUse: '2v e481e723-7547-4017-9589-f208239231ff',
    Autonumbering: ['0 05720713-cc30-4c4e-a417-87b1676d8d85', { 'Catalog': '0 b1053251-abe6-11d4-9434-004095e12fc7',
        'ChartOfCharacteristicTypes': '0 b1053251-abe6-11d4-9434-004095e12fc7' }],
    AuxiliaryChoiceForm: '3v 4f0c02fe-c9da-4f51-ae93-e69119d4eb2c',
    AuxiliaryFolderChoiceForm: '3v 8c626437-9d8e-44dc-b70d-fc827b097643',
    AuxiliaryFolderForm: '3v 53c0f725-cc2e-4a43-a19b-3740401a996b',
    AuxiliaryForm: '3v 2b017861-cb7f-449d-812a-3bd6a81b0177',
    AuxiliaryListForm: '3v 367b60f5-2ad5-4399-a6b0-3dd8e4ac3650',
    AuxiliaryLoadForm: '3v 8993266c-719b-4ad0-ae5f-b86bd62a09c6',
    AuxiliaryObjectForm: '3v 98388ad1-7b6f-4049-bfdb-02b3e3789cdc',
    AuxiliaryRecordForm: '3v 5b0405ec-b187-4828-a005-f15921422b2b',
    AuxiliarySaveForm: '3v 7cb99c54-28fe-422e-9c07-1262b43e3bf4',
    AuxiliarySettingsForm: '3v 4f4cf10a-99fa-4139-9a31-731e409d3a9e',
    AuxiliaryVariantForm: '3v 1831ac47-f9ec-4720-919a-480f5a5c874d',
    AvailabilityForAppearance: '0 d44b8a1c-43c9-408d-a415-861b6f9005f5',
    AvailabilityForChoice: '0 475defa1-3251-4561-b313-24639a93ed63',
    Balance: '2v 3ea6b350-4e3e-431e-a01b-42c34ee6d55c',
    BaseCalculationTypes: '2v 6de17c14-70b9-4da1-966c-d0c61f5b81a5',
    BaseDimension: '0 f644328f-a0f3-4e3f-bd12-f9a7ce004cb4',
    BasePeriod: '2v 3d2ad396-87e5-4c1a-a3c1-66d613ff19af',
    BasedOn: '0 a1f564fd-c8e2-4aea-9e6e-2ee5fd5c2ed4',
    BinaryDataStorageLocationUse: '0 43ac5d7b-7d0e-41fc-b62b-2f9e1294cce0',
    BinaryDataStorageLocationUseField: '0 5a78d87a-1b1d-4145-ad00-62891d1eadb1',
    Category: '2v a6284a90-aa5c-4d44-80e6-b7d30b01ae78',
    CharacteristicExtValues: '0 c4815c10-b9a1-4144-81d3-51cb99120a8d',
    Characteristics: '0 97fc573f-64e4-46df-b464-077a96d76122',
    ChartOfAccounts: '2v 49a60f90-8cea-4f00-b542-d284509e6eee',
    ChartOfCalculationTypes: '2v c62fbafa-5e5d-47e7-a2a4-a90eb55bcdfd',
    CheckUnique: ['3v 8336a121-59b3-427d-8e49-1c813662a550', { 'Catalog': '0 b69601f1-4cf6-11d4-9415-008048da11f9',
        'ChartOfAccounts': '0 b69601f1-4cf6-11d4-9415-008048da11f9', 'ChartOfCharacteristicTypes': '0 b69601f1-4cf6-11d4-9415-008048da11f9' }],
    ChoiceDataGetModeOnInputByString: '0 d80df833-0fcb-49e6-91c9-dda7ea01c2a5',
    ChoiceFoldersAndItems: '0 c421d5c6-dcd9-4e28-9a35-0b2f4d66bef0',
    ChoiceForm: '3v 6c4f7074-e7d4-48eb-b31b-132873666262',
    ChoiceHistoryOnInput: '0 7ba608f2-e654-42a3-8885-334fe88ca910',
    ChoiceMode: '0 cab319ad-716c-4d9e-9240-639aab7e9a0c',
    ChoiceParameterLinks: '0 e3da683b-c54a-457a-a243-b9b4f9bf76dd',
    ChoiceParameters: '0 fcf503b8-1c06-454a-970c-06413e64aee5',
    ClientOrdinaryApplication: '2v 436af77a-e846-4084-818b-740a3378518e',
    ClientManagedApplication: '2v 74ce8a02-abd2-46a6-8544-8cfbb4e8c6e0',
    CodeAllowedLength: ['2ve bf9cc511-eb2a-48b6-a666-7afb78b83f36', { 'Catalog': '2v bf9cc511-eb2a-48b6-a666-7afb78b83f36' }],
    CodeLength: ['2ve 37f2fa9d-b276-11d4-9435-004095e12fc7', { 'ExchangePlan': '2ve 10a89e58-99bd-4f95-9a1f-5cf708839f4e' }],
    CodeMask: '0 1233a6f9-2930-4655-a070-09f3d2142c47',
    CodeSeries: ['0 ea6cbf20-3c58-4040-bd90-4ee8c5efa474', { 'ChartOfAccounts': '0 269d93bb-9157-4c18-919e-0c21b649596a',
        'ChartOfCharacteristicTypes': '0 ee20ef76-a524-4429-a738-450075908322' }],
    CodeType: ['2ve 37f2fa9e-b276-11d4-9435-004095e12fc7', { 'ChartOfCalculationTypes': '2ve 0040f024-6db7-460b-baba-bf38860f8a6b' }],
    Color: ['0 6961f891-c24e-414a-b297-3df444f0b29a', { 'PaletteColor': '0 5b5f30c1-e15a-4dc1-a417-396952425286' }],
    CommandInterface: '3ex 7f676314-716a-4d54-8335-a71a3857b21c',
    CommandModule: '0e 078a6af8-d22c-4248-9c33-7e90075a3d2c',
    CommandParameterType: ['2ve 7d14f63a-87e8-4188-a28b-02da93f6bcbd', { 'CommonCommand': '2v 7d14f63a-87e8-4188-a28b-02da93f6bcbd' }],
    ConditionalSeparation: '0 5dcc98dd-b3eb-4aa3-a856-4132c98c2ae3',
    ConfigurationExtensionsSeparation: '0 5d8103d9-e769-4c28-8b0a-03710201b262',
    Content: ['3v 964e62d0-81d1-45c8-a45c-41c7923e0ef5', { 'ExchangePlan': '0e ee705b5d-dd16-46e4-b613-3a7edba5ba84',
        'FilterCriterion': '3v e1e8ea40-0906-11d6-a3c7-0050bae0a776', 'FunctionalOption': '3v 93a0e223-71ec-4c9d-8020-a62842ce0560',
        'Subsystem': '3va c6690627-40cf-4741-8719-4e7feb832b84' }],
    Correspondence: '2v 48a45237-e4f6-4b7a-91d7-c63bc5d023d5',
    CreateOnInput: '0 33c74a4d-561f-4bc0-9eaa-8d21c893c0a9',
    CreateTaskInPrivilegedMode: '0 02d45043-49d5-4de9-bc4e-9dce8415e464',
    CurrentPerformer: '2ve d7bee74f-4650-4970-a96a-e11b9adfaa7d',
    DataHistory: '0 9288a8ed-b259-46d0-a8e3-70d87956ff2d',
    DataLockControlMode: ['0 09c14dad-bd23-4d30-9c09-20ca3e5cd9f0', { 'ExternalDataSource': '0 e62bec13-4f7e-45ab-adba-b1348364bb48' }],
    DataLockFields: '0 130bff15-88ce-4f99-8610-abb4a300ebb0',
    DataSeparation: '2v 07d2661d-9884-4100-b9ac-f09cdebc1424',
    DataSeparationUse: '0 f43c643b-d769-4d4a-95cb-aac43a185205',
    DataSeparationValue: '0 bbcc543c-59d7-4351-b352-089c023e133e',
    DataVersionField: '0 68f69f70-8d34-4ec7-a0d2-c02daaae6e83',
    DefaultChoiceForm: '3v b69601f6-4cf6-11d4-9415-008048da11f9',
    DefaultFolderChoiceForm: '3v 2b191b80-4ada-11d6-a3c9-0050bae0a776',
    DefaultFolderForm: '3v b69601f4-4cf6-11d4-9415-008048da11f9',
    DefaultForm: '3v 3e8c558e-64b4-405d-8ad3-7faf63b866ba',
    DefaultListForm: '3v b69601f5-4cf6-11d4-9415-008048da11f9',
    DefaultLoadForm: '3v 48fe5600-73bd-42d1-9c4f-de6647049f4a',
    DefaultObjectForm: '3v b69601f3-4cf6-11d4-9415-008048da11f9',
    DefaultPresentation: ['0 9cd510cf-abfc-11d4-9434-004095e12fc7', { 'ChartOfAccounts': '0 ca303338-c5be-449c-9936-7f80a2ce2544',
        'ChartOfCalculationTypes': '0 231ac367-0abd-4874-a1c2-b96b314eca21', 'ChartOfCharacteristicTypes': '0 b316e935-1b20-4857-b29e-9b70684f9e83',
        'ExchangePlan': '0 c88bacb0-b8a0-49cc-a0bd-459b2b3eff98', 'Task': '0 24b70491-8b78-43ad-a6bb-5b33cc0fe5f0' }],
    DefaultRecordForm: ['3v eb69bd85-1628-4846-8279-fade997cbcde', { 'InformationRegister': '3v 353c5ce0-0b3c-11d6-a3c7-0050bae0a776' }],
    DefaultSaveForm: '3v f5094eee-42ee-4e29-8536-a6f06f20b66a',
    DefaultSettingsForm: '3v 60b51f1c-0ba8-4004-bfe3-430bd20b68a8',
    DefaultVariantForm: '3v 1021f579-255c-47c6-a880-01bfd163449e',
    DenyIncompleteValues: '0 3b7bfe00-0b71-11d6-a3c7-0050bae0a776',
    DependenceOnCalculationTypes: '2v 62e9b78b-2fa1-4984-bab6-1a90a69d2dee',
    Description: '0 e37fc39f-6a18-4f1e-a3cc-8fb26fb80bd0',
    DescriptionLength: ['2ve 37f2fa9f-b276-11d4-9435-004095e12fc7', { 'ExchangePlan': '2ve 0312e6ae-6614-4843-8724-a1becd1110d1' }],
    DescriptorFileName: '0 2d15f3d3-9c28-4a47-8d76-2ca859b04f54',
    DistributedInfoBase: '0 df7a9d73-67e5-4d7b-900a-3e7fb9fab533',
    DocumentMap: '0 c74a4ec0-35ef-11d6-a3c7-0050bae0a776',
    Documents: '0 ab36f2a0-35eb-11d6-a3c7-0050bae0a776',
    EditFormat: '3v 88149a78-9448-4767-867b-0e650d165d2e',
    EditType: '0 267add9b-837b-42d9-992d-374a808fd94d',
    EnableTotalsSliceFirst: '0 d200da23-b24d-4d2d-8601-d5fdfa61e245',
    EnableTotalsSliceLast: '0 382758de-f473-4894-b7a6-1a9418d8646e',
    EnableTotalsSplitting: '0 9c703426-16bd-4e3f-8dd5-0591a614e6de',
    Event: '0 51207ec7-9107-453a-a578-18f72ab0ca73',
    ExecuteAfterWriteDataHistoryVersionProcessing: '0 c4986a1c-1315-4f86-9587-f1d116329b58',
    Explanation: '3v 719346a1-02d5-4311-a141-4d22470a7ac3',
    ExpressionInDataSource: ['2ve e02e90ab-b2ad-45c6-9025-907785e83212', { 'Table': '2ve e17188af-805e-4eb5-8a77-b5b296a79007' }],
    ExtDimensionAccountingFlag: '0 d7229e32-fef1-414b-a772-4bb4969c20d6',
    ExtDimensionTypes: '2v 9f661c27-0d81-4c62-8cd7-244ddc08bbcb',
    ExtendedEdit: '0 4de03908-56f4-4396-a61e-17253afca9ac',
    ExtendedListPresentation: '3v 97f5ad64-29e4-410f-8ead-ec0dd5c5e58d',
    ExtendedObjectPresentation: '3v 3613fe2b-442b-4723-a0dd-4bad030dcfa5',
    ExtendedPresentation: '3v c9ba86bf-a1e7-440f-9450-adb61f886f88',
    ExtendedRecordPresentation: '3v efb47759-ee9f-4a50-b774-e4722073df6e',
    ExternalConnection: '2v d12660a6-7298-4ae2-a332-b95a6459a280',
    ExternalIntegrationServiceAddress: '0 e900510e-70d1-4b2f-85ef-e8fe1e37f497',
    ExternalIntegrationServiceChannelName: '0 41046bf7-ae10-490c-9f4a-5c1ffe33f40a',
    FillChecking: '0 2723eb98-b4c1-498a-a6f3-70444757902f',
    FillFromFillingValue: '0 2c8143d5-4248-4c43-8bfb-307c0be2e415',
    FillValue: '0 e6b3f5f3-bdf3-4ad0-bc60-7323b3feb208',
    Flowchart: '0e db3ee9cf-18c2-46b9-baed-8774629bae57',
    FoldersOnTop: '0 b69601f2-4cf6-11d4-9415-008048da11f9',
    Form: '3ex 32e087ab-1491-49b6-aba7-43571b41ac2b',
    FormType: '2v e3331ed0-3854-478d-b6b5-4f14acdd6edb',
    Format: '3v 580c29e2-8af4-4258-882a-7cf8073e61c8',
    FullTextSearch: '0 d4232326-022b-421e-b6d3-88e418f74327',
    FullTextSearchOnInputByString: '0 9221cdfb-8935-49e7-9b1a-0b24d205297c',
    Global: '2v 7dbb2bc7-6bae-4b81-91cb-681317272a0b',
    Group: ['2v 482411f7-457f-4889-a7c9-9adbfb1c7bd4', { 'CommonCommand': '2ve 482411f7-457f-4889-a7c9-9adbfb1c7bd4' }],
    HTTPMethod: '0 45489a64-d58a-4697-b850-8ad18b9bf83a',
    Handler: ['0 b80eafc1-8ceb-4613-9bf0-5a5ae1cf10d8', { 'HTTPService/Method': '0 550dafce-92ea-4a3f-9cf9-2382a8c5fc55' }],
    Headers: '0 2d94a662-470e-4390-a402-cf93371267df',
    Help: '0e 038b5c85-fb1c-4082-9c4c-e69f8928bf3a',
    Hierarchical: ['2v b0ec341d-eede-4bb4-b303-ed50020b4c7f', { 'DimensionTable': '0 c5e68bcb-2df3-45fd-8b55-65dbe3f6b054' }],
    HierarchyNameInDataSource: '0 d3a4b6ee-f394-4fbd-87d9-2b7635d83edf',
    HierarchyType: '2v a865d4e5-8584-4894-8e49-4b4206f98f5a',
    IncludeConfigurationExtensions: '0 ab86f950-e041-41ac-bef6-037d15829b51',
    IncludeHelpInContents: '0 1f2b167a-25fe-4f47-8710-933567dfa7d9',
    IncludeInCommandInterface: '0 5e3f7fa0-5dd7-4f18-aca7-7132bab274ed',
    Indexing: '0 a93a67a0-1955-11d6-a3c7-0050bae0a776',
    InformationRegisterPeriodicity: '2v 13134205-f60b-11d5-a3c7-0050bae0a776',
    InputByString: '0 b28cb2f0-9b2a-4784-bd09-2cb60497027f',
    Key: '0 5397f83c-1502-4b85-8737-0c4824fb8884',
    KeyFields: '2ve 9a526d8b-ceb4-41b6-89cd-83ae835d870b',
    LevelCount: '0 cf4abea5-37b2-11d4-940f-008048da11f9',
    LevelNumber: '0 147b7839-a578-4721-8679-9e3a66518461',
    LimitLevelCount: '0 c7e7487f-9a48-4be3-9252-d80619dd4dab',
    LineNumberLength: '2VE 8a4aa669-77ae-4d4f-a799-d6b496c38a26',
    LinkByType: '0 1183c14f-f814-49c6-9233-a3c26b3f64cf',
    ListPresentation: '3v b894dce6-9f10-45d6-958f-45993525a044',
    Location: '2v 98eafc16-765b-49e5-95c7-1f2a20625a01',
    LocationURL: '0 ee439090-8334-44a0-8269-28a0d1f02071',
    MainAddressingAttribute: '2ve 6ac2b7da-1ae1-4c98-9cc9-45415e84ac92',
    MainAnalyticsSystemSchema: '3V 83edfc84-b4d0-40ec-bd11-677844ff0059',
    MainDataCompositionSchema: '3v 43678597-7217-4072-81e0-568f44ff6f3d',
    MainFilter: '0 4125495d-294b-4cf7-85d3-0809d578fe07',
    MainFilterOnPeriod: '0 6e4cd931-ddd4-4f35-86d7-88c59f3e26e7',
    ManagerModule: ['0e d1b64a2c-8078-4982-8190-8f81aefda192', { 'SettingsStorage': '0e 0c8cad23-bf8c-468e-b49e-12f1927c048b' }],
    MarkNegatives: '0 b02800e9-a8d1-42ab-9a12-f673e92be968',
    Mask: '0 f49e4ced-4033-4e6c-8755-9fbaaccd6078',
    Master: '2v 25160ea0-0ab1-11d6-a3c7-0050bae0a776',
    MaxExtDimensionCount: '2v 0ed584f0-f683-4c88-a705-9542c1297359',
    MaxValue: '0 3eaf5a8b-06d6-47b0-ac7d-a9698247f499',
    MessageDirection: '0 9356cb0f-d2e1-4a45-b438-37c76de00e23',
    MethodName: '0 84fe0d1a-994d-45ba-9285-cf45eb673132',
    MinValue: '0 c65a541f-0b91-4f33-bc88-fbaaa57f9992',
    ModifiesData: '0 39588d76-1919-4761-a171-771b67b44ee8',
    Module: '0e d5963243-262e-4398-b4d7-fb16d06484f6',
    MoveBoundaryOnPosting: '0 02f5a809-5b35-456d-a0cd-2e51c5673962',
    MultiLine: '0 2bbba66b-fabf-4863-8ba3-54b3c64c896e',
    NameInDataSource: ['2ve 11490fb7-6ac9-4045-bb2f-0d32ba506d9e', { 'Cube': '2ve 9f862ca1-da81-44f0-bd9e-b945fb90349d',
        'Cube/Resource': '2ve 8e4b201d-2411-4536-b40d-62d7d4028cde', 'DimensionTable': '2ve 8d13725e-bf6f-4cee-9add-cc60ed338079',
        'Table': '2ve 80d8c15a-41c3-4ce7-bfb3-4f1aede2649b' }],
    Namespace: ['0 c8a6c337-57d5-479f-84c5-76c73e6761ee', { 'XDTOPackage': '2ve c8a6c337-57d5-479f-84c5-76c73e6761ee' }],
    Nillable: '0 924dfdc9-b8da-4b1f-a631-57a8a6c05e65',
    NumberAllowedLength: '2ve c6c9689d-2978-42e8-863f-0280c6a85b56',
    NumberLength: '2ve 490eb6bd-24c4-4943-82aa-d0c4b666861b',
    NumberPeriodicity: ['3v 67ebd6e9-d0ad-4b29-8d2b-3bfec03ff2cb', { 'BusinessProcess': '0 52fd6c27-ff2f-4fc9-88c4-706b1788d3c2' }],
    NumberType: ['2ve 60643a07-120a-4a63-9dba-67369c0f0145', { 'BusinessProcess': '2ve 6bf0e946-bc0a-4c14-ae2a-ef91a97130e6',
        'Task': '2ve 069171dd-c9aa-4c92-99a0-dd54e2ab3df7' }],
    Numerator: '2ve 216e0434-4ec5-4d1b-8e60-643d982d5fd9',
    ObjectModule: '0e a637f77f-3840-441d-a1c3-699c8c5cb7e0',
    ObjectPresentation: '3v d79e10d1-ebb6-46c3-a053-55c3b7248b7e',
    OnMainServerUnavalableBehavior: '0 4994a976-b6d8-4efa-9484-2891e0d31f80',
    OrderLength: '2v a68050bb-abb0-4f4a-93b0-7512211e20e1',
    Owners: '2v b69601f0-4cf6-11d4-9415-008048da11f9',
    Package: '0e 2153da00-9515-40fd-b57e-39adf28c839f',
    ParameterUseMode: '0 5aa63d14-f91f-4329-9cc2-03d9dfd84146',
    ParentField: '0 74ec4e99-d43b-4889-b56e-dc3397d39714',
    Password: '0 a55d20a7-521a-4809-9aaa-e6af353e746e',
    PasswordMode: '0 90ae4b5d-e0fd-49ef-a008-d67c1e75038c',
    PeriodAdjustmentLength: '2v f232967b-c621-455e-a842-8a1c3e91f797',
    Periodicity: '2v a49c7a4a-8cb5-4f8b-a034-4e8f257ada40',
    Picture: ['3v 58e51e5d-aee0-41ea-89c0-b0962a74d237', { 'CommonPicture': '0e 02f3f4dd-36ab-4fd0-a714-1f48d478e678' }],
    PostInPrivilegedMode: '0 99d272f6-0aeb-4743-9295-3aa0b2c27356',
    Posting: '0 68548ca0-1f29-11d6-a3c7-0050bae0a776',
    Predefined: ['0e f440939a-f130-413b-9c9a-2b18c4af69c6', { 'Bot': '0 9b7906a8-cb30-45b1-9fc7-426833c2f3ce',
        'ScheduledJob': '0 07ea7a90-663a-48cc-a132-b2cd62dec212', 'WebSocketClient': '0 936dde56-19be-4920-b47c-365b19e54500' }],
    PredefinedDataUpdate: '0 e0f7a40c-d85a-468b-a598-d816bef1bb6c',
    PresentationField: ['2ve 489424a7-3c35-4603-b7ab-db2f0d94b108', { 'Table': '2ve b5937463-8629-4b26-b4ee-7914d9ac1d82' }],
    Privileged: '0 334033a1-6bda-4dba-bc6d-0095d1b66f0b',
    PrivilegedGetMode: '0 2cb2a601-2817-4d6a-838c-a9caf79e4f47',
    ProcedureName: '0 35c0830c-c0cc-462a-ab18-9ddc77f18703',
    QuickChoice: ['0 6e3a1131-37a3-4da5-8895-572d9d0c9db6', { 'Catalog': '0 1b3ecd33-43d7-45e4-a012-776d95785465',
        'ChartOfAccounts': '0 1b3ecd33-43d7-45e4-a012-776d95785465', 'ChartOfCalculationTypes': '0 1b3ecd33-43d7-45e4-a012-776d95785465',
        'ChartOfCharacteristicTypes': '0 1b3ecd33-43d7-45e4-a012-776d95785465', 'DimensionTable': '0 1b3ecd33-43d7-45e4-a012-776d95785465',
        'Enum': '0 1b3ecd33-43d7-45e4-a012-776d95785465', 'ExchangePlan': '0 1b3ecd33-43d7-45e4-a012-776d95785465', 'Table': '0 1b3ecd33-43d7-45e4-a012-776d95785465' }],
    ReadOnly: ['2ve 9ca892ac-d677-4705-b723-51e8fc422545', { 'Table': '2ve a57d5e9c-3d4d-4824-a8e0-168f2137385f' }],
    RealTimePosting: '0 6c363173-16b4-4fe9-93d9-c2c4193e4065',
    ReceiveMessageProcessing: '0 8a054f40-1922-4331-9c14-8dfc07f2e860',
    RecordPresentation: '3v b2f35c4e-8ffd-4e78-bb87-f7a7f14916e3',
    RecordSetModule: '0e 9f36fd70-4bf4-47f6-b235-935f73aab43f',
    References: '2v 0f1aacc0-7817-41c0-8f6f-609b13fdb337',
    RegisterRecords: '0 c4b08de0-35eb-11d6-a3c7-0050bae0a776',
    RegisterRecordsDeletion: '0 cb89c6e0-1f2a-11d6-a3c7-0050bae0a776',
    RegisterRecordsMap: '0 d9e30cc0-35ef-11d6-a3c7-0050bae0a776',
    RegisterRecordsWritingOnPost: '0 ffb10f15-34c5-4e17-846c-aa3415eb0f96',
    RegisterType: '2v bd533460-4001-11d6-a3c7-0050bae0a776',
    RegisteredDocuments: '2v ed852bb0-0b24-11d6-b9b8-0050bae0a95d',
    Representation: '0 a5085b15-9218-4da8-b2e1-3c5d357b9f82',
    RestartCountOnFailure: '0 b33f19f8-5fe5-4559-89c6-31a873a3fd38',
    RestartIntervalOnFailure: '0 dba7697a-4f98-4bf6-a8d6-c985a9004004',
    ReturnValue: '2ve 1a732a15-aa56-46ed-a102-352eb30cd90c',
    ReturnValuesReuse: '2v 07ddee68-6fc0-4b88-9616-7792446d12b8',
    ReuseSessions: '0 e1d1cc9f-5e20-4065-9205-c502efb5f8ec',
    Rights: '3e 3245b9fe-57f9-43dc-9c11-030f0617ce16',
    RootURL: '0 4ffaf6d7-3efc-4211-aa30-f0a301ce1032',
    Schedule: ['2v d35dfaf3-843a-4745-b0fe-d47d325573a8', { 'ScheduledJob': '0e ae7c9d76-384b-4ad8-ae2e-9335eac74f26' }],
    ScheduleDate: '2v c2cf06ca-3429-48c0-a02d-0df4330f6e1e',
    ScheduleLink: '0 66a5007c-20ab-414d-8b80-85633984c81c',
    ScheduleValue: '2v 942f4471-e1cd-4bcf-8206-ff65bd4737cb',
    SearchStringModeOnInputByString: '0 5bd5743d-bf9a-43bc-b7a9-c1a0b5984f78',
    SeparatedDataUse: '2v 6afd32d1-6c03-4ca8-ba49-a6df3d70c22b',
    SequenceFilling: '0 78019747-bba9-4901-9e02-3646ae7a0424',
    Server: '2v 6275a02e-96f0-4347-975a-2d661e6a0675',
    ServerCall: '2v c474bab9-d13a-4fbd-bfb0-9214d6dc2fde',
    ServerURL: '0 4cdd958b-bdd6-4499-a349-674a5a514c5c',
    SessionMaxAge: '0 d58dbde9-0ae8-406f-a288-13c7a5670dd6',
    SettingsStorage: '0 df9755ae-d8fb-48b6-80fa-ec97cb875921',
    Shortcut: '0 7f647b00-8821-4452-b29c-0e953d757fde',
    Source: '3v 41721fe8-6dcb-4585-9ec2-5577d430cf6b',
    StandardAttributes: '0 03f171e8-326f-41c6-9fa5-932a0b12cddf',
    StandardTabularSections: '0 28db313d-dbc2-4b83-8c4a-d2aeee708062',
    Style: '0e 78205e58-fa2b-4ba4-a423-2f91348e2c52',
    SubordinationUse: '0 d88cdc71-8447-43bf-b566-0b7a55472238',
    Synonym: '3v cf4abea3-37b2-11d4-940f-008048da11f9',
    TableDataType: '2ve 14c0a585-f30b-428b-8ed3-9c6563826997',
    TableType: '2v 4b8645b1-82ab-4b77-bdd2-47705b455eca',
    Task: '2ve e0084c38-04d3-4089-a4f0-40735edd1528',
    TaskNumberAutoPrefix: '0 4299d32f-a415-498a-85bf-a20c8b1200d1',
    Template: ['0e 8eb4fad1-1fa6-403e-970f-2c12dbb43e23', { 'HTTPService/URLTemplate': '0 f6d1e9d1-96c6-400e-8d19-1f291c7c0d2f' }],
    TemplateType: '3va 84bb2ea5-9bcf-47e8-9d48-1b72249944a9',
    Timeout: '0 854859fa-91f9-4b12-805b-6caaf7111a93',
    ToolTip: ['3v 4690ff70-e3fa-4914-9127-6a9acc5fc949', { 'AccountingRegister/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682',
        'AccumulationRegister/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682', 'BusinessProcess/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682',
        'CalculationRegister/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682', 'Catalog/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682',
        'ChartOfAccounts/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682', 'ChartOfCalculationTypes/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682',
        'ChartOfCharacteristicTypes/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682', 'CommandGroup': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682',
        'CommonCommand': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682', 'DataProcessor/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682',
        'Document/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682', 'DocumentJournal/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682',
        'Enum/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682', 'ExchangePlan/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682',
        'FilterCriterion/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682', 'InformationRegister/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682',
        'Report/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682', 'Table/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682',
        'Task/Command': '3v 4c3288f7-2704-4f31-9bf3-4b8e8e080682' }],
    Transactioned: '0 b9460636-d17c-437e-b82a-e56c91a302bc',
    TransactionsIsolationLevel: '0 13b847d2-79e2-43cf-aa06-0c04e47c1ea9',
    TransferDirection: '0 be1baeb7-4753-4fb7-94eb-f18117735764',
    Type: ['2v b1053250-abe6-11d4-9434-004095e12fc7', { 'ExternalDataSource/Function': '3v b1053250-abe6-11d4-9434-004095e12fc7',
        'StyleItem': '2v 1ab4ba03-e4e6-4bf0-93e9-fcc28cc67567' }],
    TypeReductionMode: '2VE 3b10624f-1e3d-495d-8093-25225efc5313',
    UnfilledParentValue: '0 f2b51318-20cc-4aa2-8193-0aad9c6efe27',
    UnpostInPrivilegedMode: '0 14076db5-1fdc-4ba4-b9f1-9714c8363c89',
    UpdateDataHistoryImmediatelyAfterWrite: '0 0912c390-3c7e-4de9-abd0-f9c9cb19f0e6',
    Use: ['0 37f2fa99-b276-11d4-9435-004095e12fc7', { 'FunctionalOptionsParameter': '0 326fef5e-7e6d-4604-98ae-da47cc22d546',
        'ScheduledJob': '0 84add6a6-0384-4af6-8094-f5ec355d5cee' }],
    UseInInterfaceCompatibilityMode: '2v c137bf33-c377-41a9-a131-f0c6ef763891',
    UseInTotals: '0 3af11bfd-c4f3-43b9-9ef1-6f4c1310e6dd',
    UseOSAuthentication: '0 fddabaf4-ac47-4492-be60-0410b7580b3b',
    UseOSProxy: '0 6b25825a-792a-4378-bbdd-02db80db9bbf',
    UseOneCommand: '0 0e30a46e-01c4-4fb7-876d-41c1ddf36b66',
    UsePurposes: '0 da648ef9-2f12-418f-8e2f-8956bc10a66f',
    UseStandardCommands: ['0 d7be18bc-9899-48dd-8100-92dafc4dedea', { 'FilterCriterion': '3v d7be18bc-9899-48dd-8100-92dafc4dedea' }],
    User: '0 2fa51bc5-fbd1-4294-baf0-7f5c3ba7ce2f',
    UsersSeparation: '0 2c53666f-7e17-4191-a01c-e2bc04859960',
    Value: '3v 36e0f718-e0ba-4369-af8b-aff9a4ad7a35',
    ValueManagerModule: '0e 3e58c91f-9aaa-4f42-8999-4baf33907b75',
    VariantsStorage: '0 70b23efb-6bc8-4d80-b36f-466417e36014',
    WSDefinition: '0e c33c1fd7-071a-442d-af52-f4bb13eff423',
    WriteMode: '2v 09c412e0-0f30-11d6-a3c7-0050bae0a776',
    XDTOPackages: '3v 804f486d-b754-4e21-8afa-0b0bf51098f5',
    XDTOReturningValueType: '0 4f239ce7-e38f-4ee4-95bc-8a48f81eae85',
    XDTOValueType: '0 2690bd62-1aef-4aed-ae0f-6b399f4a119c'
};
/* the same for the root of an extension, in the order its states are written */
var ADOPTED_ROOT = {
    DefaultRunMode: '2v c6c6cdec-9de1-431f-b17a-e442eebf86c1',
    UsePurposes: '2v da648ef9-2f12-418f-8e2f-8956bc10a66f',
    DefaultRoles: '3v 6a447e3f-d9d7-4c97-a239-87e3fe6d8055',
    UpdateCatalogAddress: '0 b95a55fd-5334-45a9-8189-fdcbb6d71ade',
    ParentConfigurations: '0e 75c3042f-989a-47e4-a142-37a2e1b93f12',
    ManagedApplicationModule: '0e d22e852a-cf8a-4f77-8ccb-3548e7792bea',
    SessionModule: '0e 9b7bbbae-9771-46f2-9e4d-2489e0ffc702',
    ExternalConnectionModule: '0e a4a9c1e2-1e54-4c7f-af06-4ca341198fac',
    OrdinaryApplicationModule: '0e a78d9ce3-4e0c-48d5-9863-ae7342eedf94',
    IncludeHelpInContents: '0 1f2b167a-25fe-4f47-8710-933567dfa7d9',
    Help: '0e 038b5c85-fb1c-4082-9c4c-e69f8928bf3a',
    UseManagedFormInOrdinaryApplication: '0 da451f2d-2b84-4c22-a1b4-f3ff02bc87a7',
    UseOrdinaryFormInManagedApplication: '0 fe4e2ec0-716b-42ab-a1c4-dfa8dd242b3d',
    AdditionalFullTextSearchDictionaries: '0 24ff84da-3683-4c92-8bcd-03f6eb5a208b',
    CommonSettingsStorage: '0 982ff47a-aba8-41b2-aedb-cde5e10291a2',
    ReportsUserSettingsStorage: '0 932a87cf-144c-449f-970f-19835d547068',
    ReportsVariantsStorage: '0 ce176ad6-af25-4ec7-a660-750772e493ff',
    FormDataSettingsStorage: '0 7afdfce2-d83a-4762-b863-06f720de2d86',
    DynamicListsUserSettingsStorage: '0 ce445614-63e1-43ba-910d-72105140e94f',
    URLExternalDataStorage: '0 43a0ac9c-210e-4571-af7e-6ebab49a4dce',
    Content: '0 c6690627-40cf-4741-8719-4e7feb832b84',
    DefaultReportForm: '3v 3858755b-07b8-4c0b-a7b1-b013192a5863',
    DefaultReportVariantForm: '3v 700a5dda-3341-45c2-974e-3c8bfb318228',
    DefaultReportSettingsForm: '3v a78774fa-ae3b-4450-a0d1-22d5654af1bb',
    DefaultReportAppearanceTemplate: '0 b73fb5ab-f9e5-4855-8b20-8c1b12f0d41b',
    DefaultDynamicListSettingsForm: '3v f71e5124-a281-4192-bc51-3be41a230a11',
    DefaultSearchForm: '3v 5e3c8a23-7453-4785-a338-2c0d78700e74',
    DefaultDataHistoryChangeHistoryForm: '3v 0770647c-f103-4c3a-a834-144df18a2938',
    DefaultDataHistoryVersionDataForm: '3v 5e815a7a-f20f-4a57-a5d0-01c2ceba0dbe',
    DefaultDataHistoryVersionDifferencesForm: '3v 6c487f40-583b-4100-ac4b-7f9ab2678557',
    DefaultCollaborationSystemUsersChoiceForm: '3v 2e69c9c8-7383-438f-a424-29ebaa7dc015',
    AuxiliaryReportForm: '3v e0fc09aa-cccb-45ec-b0b2-9467af5d05de',
    AuxiliaryReportVariantForm: '3v ebff9bec-13bb-49de-934b-e9e0a0f859da',
    AuxiliaryReportSettingsForm: '3v 1a0ae3f2-3f27-410b-acba-d9ee82e32c10',
    AuxiliaryDynamicListSettingsForm: '3v 93303a02-5bd8-4864-bf74-abda2fd24d62',
    AuxiliaryDataHistoryChangeHistoryForm: '3v 7e674d01-addd-41dc-a2a8-527ef98a8dcb',
    AuxiliaryDataHistoryVersionDataForm: '3v f68f24d0-dfa6-4ee9-b4d0-de64ddabf0e4',
    AuxiliaryDataHistoryVersionDifferencesForm: '3v f52f3599-b4f1-47be-831c-f10be5b069b2',
    AuxiliaryCollaborationSystemUsersChoiceForm: '3v 3397beb5-1107-4def-9183-c867cab2d4c0',
    RequiredMobileApplicationPermissions: '0 3431bd92-4a73-4ace-aace-191f9fdeaea2',
    UsedMobileApplicationFunctionalities: '0 cca11de4-1e73-4988-8c35-2ae49b6c616c',
    MobileClientSignature: '0e 00cfc4d0-27ff-4b1d-b96c-0c579bb28916',
    StandaloneConfigurationRestrictionRoles: '0 39bfa4e0-334f-428c-803b-9227445f1788',
    MobileApplicationURLs: '0 4c65c2ac-e8ea-46b9-873d-81660cc4c5c0',
    AllowedIncomingShareRequestTypes: '0 61504080-8acd-43f6-b42c-1a3412b2ded4',
    CommandInterface: '0e 7f676314-716a-4d54-8335-a71a3857b21c',
    HomePageWorkArea: '0e 740eb5f6-e214-4e30-aefa-f15bab91c688',
    MainSectionCommandInterface: '0e 9dfcabbf-6a7a-48aa-8721-df5e78b367c6',
    MainSectionPicture: '0e 6dece861-bb9b-4acd-a35e-5b514531abe1',
    ClientApplicationInterface: '0e e90d4b34-b805-46bb-8468-3e247df53c38',
    MainClientApplicationWindowInterfaceVariant: '0 2fa2e50c-2840-4073-8b50-e6b78d8a5112',
    ClientApplicationTheme: '0 ac932464-aba3-4ec5-5d5e-ea639daa8649',
    MainClientApplicationWindowMode: '0 648d83d8-0468-49a5-a50f-070e7846a231',
    ClientApplicationWindowsOpenVariant: '0 bf88448f-704c-4fcd-ad70-9321aa09723a',
    DefaultInterface: '0 4c4a88c2-ce59-4124-9369-ddcaccc05740',
    DefaultStyle: '3v ac8f7099-e6c4-4a11-aa97-26105d03cfbc',
    DefaultLanguage: '2v 15e3462b-bc9b-40cd-9d9f-dc0922f84560',
    Logo: '0e 3035a9db-d6b2-450e-8b22-4430577f8dab',
    Splash: '0e d98a8e01-7219-41ce-9f23-dada0860b9bf',
    DataLockControlMode: '0 eb610a9d-686b-4e90-8629-8713c914aa2d',
    BinaryDataStorageMode: '0 e20689a6-b18e-43af-8490-49476b8f216e',
    BinaryDataBlockStorageUseMode: '0 26af5caf-772e-478e-9fe5-156642df6d53',
    ObjectAutonumerationMode: '0 74fc3305-e7f0-4389-918e-f74a105d316c',
    ModalityUseMode: '2v 3a5cca5c-0675-43df-80ca-2cf5163335f2',
    SynchronousPlatformExtensionAndAddInCallUseMode: '2v 94f2cd02-0fa8-4468-9bba-69e6ef9c4245',
    InterfaceCompatibilityMode: '2v cbd1f1ed-72d3-4da3-bd02-c643d9595b7d',
    Version85InterfaceMigrationMode: '2v 5c46b26c-d9b5-4d77-bf05-cdbb7178af13',
    DatabaseTablespacesUseMode: '2v 9497ea6f-b3d2-433d-ab38-7c562e2932ab',
    DynamicDataRestructuringUseMode: '0 43c14fff-321b-468e-8269-2c2c39cd91b2',
    CompatibilityMode: '2v 161bc4c0-4cc0-4382-a045-f58f25e24783'
};
/* kinds the tables were not learned on (a language, an interface) have rules of their own */
function adoptedProperty(kind, name, profile) {
    // A document lists its register records whatever its states say.
    if (kind === 'Document' && name === 'RegisterRecords') return null;
    var table = kind === 'Configuration' ? ADOPTED_ROOT : ADOPTED_PROPERTIES;
    var row = Object.hasOwn(table, name) && kind !== 'Language' && kind !== 'Interface' && table[name];
    if (!row) return null;
    if (Array.isArray(row)) row = row[1][kind] || row[0];
    var at = row.indexOf(' '), flags = row.slice(0, at), latest = profile === '854';
    return { id: row.slice(at + 1), given: flags[0], shown: flags.includes('v') || latest && flags.includes('V'), extended: flags.includes('e') || latest && flags.includes('E'),
        always: flags.includes('a'), anyState: flags.includes('x') };
}
/* the place of a state whose property is a file: after this property, in the order of this list among several at one place */
var MODULES_AFTER = { AccountingRegister: 'AuxiliaryListForm', AccumulationRegister: 'IncludeHelpInContents', InformationRegister: 'IncludeHelpInContents',
    DocumentJournal: 'IncludeHelpInContents', Recalculation: 'Synonym', CalculationRegister: 'ChartOfCalculationTypes', Cube: 'Explanation', Table: 'Explanation',
    DimensionTable: 'Explanation', Sequence: 'RegisterRecords', BusinessProcess: 'UseStandardCommands', Task: 'UseStandardCommands', Catalog: 'AuxiliaryFolderChoiceForm',
    ChartOfCharacteristicTypes: 'AuxiliaryFolderChoiceForm', ChartOfAccounts: 'AuxiliaryChoiceForm', ChartOfCalculationTypes: 'AuxiliaryChoiceForm', Document: 'AuxiliaryChoiceForm',
    ExchangePlan: 'AuxiliaryChoiceForm', Constant: 'ChoiceHistoryOnInput', DataProcessor: 'AuxiliaryForm', Enum: 'ListPresentation', FilterCriterion: 'ListPresentation',
    Report: 'SettingsStorage', SettingsStorage: 'AuxiliaryLoadForm' };
var FILE_STATE_AFTER = {
    Help: 'IncludeHelpInContents', Form: 'Synonym', Template: { Template: 'TemplateType', CommonTemplate: 'TemplateType' }, Picture: { CommonPicture: 'Synonym' }, Style: 'Synonym', Rights: 'Synonym', Package: 'Namespace',
    WSDefinition: 'LocationURL', Schedule: { ScheduledJob: 'Key' }, CommandInterface: 'UseOneCommand', CommandModule: 'Shortcut', MainAnalyticsSystemSchema: 'MainDataCompositionSchema',
    Module: { Bot: 'Picture', CommonModule: 'Synonym', HTTPService: 'RootURL', IntegrationService: 'ExternalIntegrationServiceAddress', WebService: 'Namespace', WebSocketClient: 'AutoConnect' },
    Content: { ExchangePlan: 'DescriptionLength' },
    Predefined: { Catalog: 'Characteristics', ChartOfCharacteristicTypes: 'Characteristics', ChartOfAccounts: 'StandardTabularSections', ChartOfCalculationTypes: 'StandardTabularSections' },
    ObjectModule: MODULES_AFTER, ValueManagerModule: MODULES_AFTER, RecordSetModule: MODULES_AFTER, ManagerModule: MODULES_AFTER, Flowchart: 'UseStandardCommands',
    Aggregates: 'EnableTotalsSplitting',
    AdditionalIndexes: { AccountingRegister: 'FullTextSearch', CalculationRegister: 'FullTextSearch', AccumulationRegister: 'EnableTotalsSplitting', DocumentJournal: 'StandardAttributes',
        Sequence: 'DataLockControlMode', Task: 'Characteristics', '': 'ExecuteAfterWriteDataHistoryVersionProcessing' },
    BinaryDataStorageLocationUse: { AccountingRegister: 'FullTextSearch', AccumulationRegister: 'FullTextSearch', CalculationRegister: 'FullTextSearch', '': 'DataHistory' },
    BinaryDataStorageLocationUseField: { AccountingRegister: 'FullTextSearch', AccumulationRegister: 'FullTextSearch', CalculationRegister: 'FullTextSearch', '': 'DataHistory' }
};
var FILE_STATES = Object.keys(FILE_STATE_AFTER);
/* the members of an object: forms, templates and commands last in this order, whatever the learned shape saw (no exception in
 * 140 000 descriptors of 239 exports); only a document's forms come before its tabular sections, a task's forms and templates
 * before its addressing attributes */
function childOrder(kind, learned, found) {
    var order = learned.concat(found.filter(function (tag) { return learned.indexOf(tag) < 0; }))
        .filter(function (tag) { return tag !== 'Form' && tag !== 'Template' && tag !== 'Command'; });
    var addressing = kind === 'Task' ? order.indexOf('AddressingAttribute') : -1;
    if (addressing >= 0) order.splice(addressing, 0, 'Form', 'Template');
    else if (kind === 'Document' && order.indexOf('TabularSection') >= 0) order.splice(order.indexOf('TabularSection'), 0, 'Form');
    ['Form', 'Template', 'Command'].forEach(function (tag) { if (order.indexOf(tag) < 0) order.push(tag); });
    return order;
}
function fileStatePlace(kind, name, order) {
    var after = Object.hasOwn(FILE_STATE_AFTER, name) && FILE_STATE_AFTER[name];
    if (after && typeof after === 'object') after = after[kind.split('/')[0]] || after[''];
    var at = after ? order.indexOf(after) : -1;
    return at < 0 ? -1 : at + (1 + FILE_STATES.indexOf(name)) / 100;
}
var adoptedRulesCache = new WeakMap(), NEVER_PRESENT = { path: '@belong', present: [] };
/* the root of an extension by an older build: the cells only ever grew at the end, so the current body's rules read what the older one holds
 * (the shapes learned apart knew twenty properties; version 59 was none of them) */
function extensionRootRules(fmt, sig) {
    var m = /^(9cd510cd-abfc-11d4-9434-004095e12fc7\/2>1\/\d+)>(\d+)\/(\d+)>0\/2$/.exec(sig || '');
    if (!m || +m[2] < 56 || +m[2] >= 68) return null;
    var key = '9cd510cd-abfc-11d4-9434-004095e12fc7/2>1/28>68/61>0/2', current = rules().kinds[fmt].Configuration[key];
    if (!current) return null;
    var root = configurationRules(current, key, false), props = Object.assign({}, root.props), missing = {};
    Object.keys(props).forEach(function (tag) {
        var cell = /^\.3\.1\.1\.(\d+)$/.exec(props[tag].path || '');
        if (cell && +cell[1] >= +m[3]) missing[tag] = tag === 'KeepMappingToExtendedConfigurationObjectsByIDs' ? 'true' : '';
    });
    propertyDefaults(props, missing);
    // Versions 67 and 68 use a compact code for 8.2.13 alongside full platform version numbers.
    if (m[2] === '67' || m[2] === '68') props.CompatibilityMode = Object.assign({}, props.CompatibilityMode, {
        over: { path: props.CompatibilityMode.path, map: { '2': '<CompatibilityMode>Version8_2_13</CompatibilityMode>' } }
    });
    // Its contained objects are laid out as the build had them.
    var learned = rules().kinds[fmt].Configuration[sig];
    return Object.assign({}, root, { props: props }, learned && { internal: learned.internal, internalGen: learned.internalGen });
}
/* the rules of a record in an extension: an adopted object's property is there by its own state, whatever the corpora implied */
function adoptedRules(kind, R, profile) {
    if (!R || !R.props) return R;
    var byProfile = adoptedRulesCache.get(R), key = kind + (profile === '854' ? ':854' : '');
    if (!byProfile) adoptedRulesCache.set(R, byProfile = {});
    if (byProfile[key]) return byProfile[key];
    var props = Object.assign({}, R.props), order = R.order;
    if (kind !== 'Configuration' && kind !== 'Language' && kind !== 'Interface') {
        props.ObjectBelonging = { conv: 'const', value: '<ObjectBelonging>Adopted</ObjectBelonging>', presence: { path: '@belong', present: ['1'] } };
        props.ExtendedConfigurationObject = { path: '@eco', conv: 'ref', presence: { path: '@ps:9595ddd6-e72c-47ad-a156-672db811628c', present: ['2'] } };
        order = ['ObjectBelonging'].concat(order.filter(function (tag) { return tag !== 'ObjectBelonging' && tag !== 'ExtendedConfigurationObject'; }));
        order.splice(Math.max(order.indexOf('Name'), order.indexOf('Synonym'), order.indexOf('Comment')) + 1, 0, 'ExtendedConfigurationObject');
    }
    Object.keys(props).forEach(function (tag) {
        var known = props[tag] && adoptedProperty(kind, tag, profile);
        if (!known) return;
        // 102: a check 8.5.4 stores for the state Checked of an older export.
        // 1: the root's value as an older build left it.
        var states = [known.given === '2' ? '2' : '3', '2', '3', '4', '102'].concat(kind === 'Configuration' ? ['1'] : []).filter(function (x, i, all) { return all.indexOf(x) === i; });
        // An object of the extension's own has no states to go by.
        var own = props[tag].presence;
        if (own && !own.belong && String(own.path).indexOf('@ps:') === 0) own = null;
        props[tag] = Object.assign({}, props[tag], { presence: Object.assign({ path: '@belong', present: ['0', 'undef'] }, own,
            { adopted: known.always ? { path: '@belong', present: ['1'] } : known.shown ? { path: '@ps:' + known.id, present: states } : NEVER_PRESENT }) });
    });
    // What a borrowed dimension of a recalculation stands for is the configuration's: the dump does not name it.
    if (kind === 'Recalculation/Dimension') ['RegisterDimension', 'LeadingRegisterData'].forEach(function (tag) {
        if (props[tag]) props[tag] = Object.assign({}, props[tag], { presence: { path: '@belong', present: ['0', 'undef'] } });
    });
    return (byProfile[key] = Object.assign({}, R, { props: props, order: order }));
}

/* InternalInfo: the generated types by the kind's template, then the states
 * of properties an extension changes (the name block's pairs: 3 extended,
 * 4 notify; 2 and 0 are not written), in the kind's order; when both are
 * empty, <InternalInfo/> or nothing as the kind and belonging say */
function statePropertyNames(kind, recordRules, state, profile) {
    var PS = rules().pstate || {}, names = (PS.names || {})[kind] || {}, result = {};
    // The learned names serve what the table does not know: the root's own properties.
    Object.keys(names).forEach(function (id) { if (state !== '2' && !adoptedProperty(kind, names[id], profile)) result[id] = names[id]; });
    var key = kind + ':' + state + ':' + (profile === '854' ? '854' : ''), known = adoptedStateNames[key];
    if (!known) {
        known = adoptedStateNames[key] = {};
        var table = kind === 'Configuration' ? ADOPTED_ROOT : ADOPTED_PROPERTIES;
        Object.keys(table).forEach(function (name) {
            var row = table[name], property = adoptedProperty(kind, name, profile);
            if (!property) return;
            // An id of two names belongs to the one this kind has.
            if (state === '4' ? !property.anyState : property.extended && (state === '3' || property.anyState)) (known[property.id] ||= []).push([name, Array.isArray(row) && !!row[1][kind]]);
        });
    }
    var has = recordRules && recordRules.props || {};
    Object.keys(known).forEach(function (id) {
        var named = known[id].find(function (x) { return x[1]; }) || known[id].find(function (x) { return has[x[0]]; }) || known[id][0];
        result[id] = named[0];
    });
    if (state !== '4') return result;
    // Kinds outside the table: checked-property UUIDs also name notifications.
    Object.keys(has).forEach(function (tag) {
        function visit(pr) {
            if (!pr) return;
            if (typeof pr.path === 'string' && pr.path.indexOf('@ps:') === 0 && !result[pr.path.slice(4)]) result[pr.path.slice(4)] = tag;
            visit(pr.adopted);
        }
        visit(has[tag].presence);
    });
    return result;
}
var adoptedStateNames = Object.create(null);
/* name -> the id its state is stored under, for a kind's records of these rules */
function adoptedPropertyIds(kind, recordRules, profile) {
    var names = statePropertyNames(kind, recordRules, '4', profile), ids = Object.create(null);
    var fixed = statePropertyNames(kind, recordRules, '2', profile);
    Object.keys(fixed).forEach(function (id) { ids[fixed[id]] = id; });
    Object.keys(names).forEach(function (id) { ids[names[id]] = id; });
    Object.keys(recordRules && recordRules.props || {}).forEach(function (tag) {
        var known = adoptedProperty(kind, tag, profile);
        if (known) ids[tag] = known.id;
    });
    // The former name of the same state.
    if (kind === 'CommonModule' && ids.ClientOrdinaryApplication) ids.Client = ids.ClientOrdinaryApplication;
    var own = kindProperties(kind);
    Object.keys(ids).forEach(function (name) {
        if (kind !== 'Configuration' && !own[name] && FILE_STATES.indexOf(name) < 0 && name !== 'ExtendedConfigurationObject' && name !== 'Client') delete ids[name];
    });
    return ids;
}
/* the properties any record shape of a kind holds, of either format */
var kindPropertiesCache = Object.create(null);
function kindProperties(kind) {
    if (kindPropertiesCache[kind]) return kindPropertiesCache[kind];
    var all = Object.create(null), kinds = rules().kinds;
    Object.keys(kinds).forEach(function (fmt) {
        var shapes = kinds[fmt][kind] || {};
        Object.keys(shapes).forEach(function (sig) { Object.keys(shapes[sig].props || {}).forEach(function (tag) { all[tag] = true; }); });
    });
    return (kindPropertiesCache[kind] = all);
}
/* Since the mode of 8.3.3 the record and the record set of an external source's table are the table's (ibcmd 8.5.4, modes 8.2.16 to 8.3.27). */
function externalRecordType(ctx, line) {
    return ctx.compat > 0 && ctx.compat < 80303 ? line : line.replace(/name="ExternalDataSourceRecord(?=(?:Set)?\.)/, 'name="ExternalDataSourceTableRecord');
}
function internalBlock(ctx, kind, R, rec, owner, notes, where) {
    var tpl = R.internal || '-', gen = [];
    /* most samples of the kind have no generated types, some do: they are there when their ids are */
    var tg = R.internalGen && internalLines(R.internalGen, rec, owner, kind);
    if (tg) gen = tg.split(NL).slice(1, -1);
    else if (tpl !== '-' && tpl !== '<InternalInfo/>') {
        var t = internalLines(tpl, rec, owner, kind);
        if (t === null) notes.push(where + ': InternalInfo не переведён');
        else gen = t.split(NL).slice(1, -1).map(function (line) { return externalRecordType(ctx, line); });
    }
    var PS = rules().pstate || {}, order = (PS.order || {})[kind] || [], nb = rec.nb, ps = [];
    /* an object of the extension's own writes no states: only an adopted one extends properties
     * (seen on forms: 60 own forms with state 3 have none in the export, 2282 adopted have it) */
    var seenStates = Object.create(null), notifyNames, extendedNames, checkedNames;
    if (nb && /^\d+$/.test(nb[6]) && S(nb[5]) !== '0') for (var q = 0; q < +nb[6]; q++) {
        var id = nb[7 + 2 * q], code = nb[8 + 2 * q];
        // The native exporter uses the first state for a repeated property UUID.
        if (seenStates[id]) continue;
        seenStates[id] = true;
        var st = (PS.states || {})[code], name;
        if (code === '4') name = (notifyNames || (notifyNames = statePropertyNames(kind, R, code, ctx.profile)))[id];
        if (code === '4' && !name && (name = statePropertyNames(kind, R, '2', ctx.profile)[id])) st = 'Extended';
        else if (code === '2') {
            name = (checkedNames || (checkedNames = statePropertyNames(kind, R, code, ctx.profile)))[id];
            if (name) st = 'Extended';
            else if (ctx.profile === '854' && nb[5] === '1' && typeCheckedManually(nb, id)) {
                name = statePropertyNames(kind, R, '4', ctx.profile)[id];
                st = 'CheckedManual';
            }
        } else if (code === '102') {
            name = statePropertyNames(kind, R, '2', ctx.profile)[id];
            if (name) st = 'Extended';
        } else if (code === '3') name = (extendedNames || (extendedNames = statePropertyNames(kind, R, code, ctx.profile)))[id];
        if (st && name) ps.push([name, st]);
    }
    /* an adopted subsystem extends its command interface even when the record names only another state (конфигурация В: ВнутреннееТовародвижение, 9595ddd6 alone) */
    if (kind === 'Subsystem' && nb && /^\d+$/.test(nb[6]) && S(nb[5]) !== '0' && !ps.some(function (x) { return x[0] === 'CommandInterface'; })) ps.push(['CommandInterface', 'Extended']);
    var typeTag = typeTagOf(kind);
    var typeId = extendedTypeProperty(kind, typeTag);
    if (ctx.ext && (extendedType(nb, typeId) || extendedType(nb, typeId, '4'))) {
        ps = ps.filter(function (state) { return state[0] !== typeTag; });
        ps.push([typeTag, 'MultiState']);
    } else if (ctx.ext && ctx.profile === '854' && nb?.[5] === '1' && R.props[typeTag]?.conv === 'type' &&
        typeChecked(nb, typeId) && typeCheckedManually(nb, typeId)) {
        ps = ps.filter(function (state) { return state[0] !== typeTag; });
        ps.push([typeTag, 'CheckedManual']);
    }
    var propertyOrder = kind === 'Configuration' ? Object.keys(ADOPTED_ROOT) : R.order || [];
    function stateOrder(name) {
        // Native property states follow the descriptor's property order, a file property after its neighbour.
        var position = kind === 'Configuration' ? -1 : fileStatePlace(kind, name, propertyOrder);
        if (position < 0) position = propertyOrder.indexOf(name);
        if (position >= 0) return position;
        return propertyOrder.length + 1 + (order.indexOf(name) >= 0 ? order.indexOf(name) : FILE_STATES.indexOf(name) / 100);
    }
    ps.sort(function (a, b) { return stateOrder(a[0]) - stateOrder(b[0]); });
    ps.forEach(function (x) { gen.push('<xr:PropertyState>', '<xr:Property>' + x[0] + '</xr:Property>', '<xr:State>' + x[1] + '</xr:State>', '</xr:PropertyState>'); });
    if (gen.length) return ['<InternalInfo>'].concat(gen, ['</InternalInfo>']).join(NL);
    var fr = (PS.frames || {})[ctx.fmt + ':' + (ctx.ext ? 'cfe' : 'cf') + ':' + kind] || {};
    if (ctx.ext && nb?.[5] === '0') return null;
    var key = 'b' + (nb ? S(nb[5]) : 'undefined') + (nb && /^\d+$/.test(nb[6]) && +nb[6] > 0);
    // ibcmd writes the element for every adopted object, empty when it has nothing to say.
    if (ctx.ext && nb?.[5] === '1' && kind !== 'Configuration' && kind !== 'Language') return '<InternalInfo/>';
    if (ctx.ext && (kind === 'WebService' || kind === 'WebService/Operation' || kind === 'XDTOPackage') && nb?.[5] !== '1') return null;
    if (ctx.ext && ctx.profile === '854' && kind === 'CommonTemplate' && nb?.[5] === '1') return '<InternalInfo/>';
    var f = fr[key] || (tpl === '-' || !ctx.ext ? 'absent' : 'empty');
    if (ctx.ext && nb?.[5] === '1' &&
        (kind === 'EventSubscription' || kind === 'ScheduledJob' ||
            kind.endsWith('/Command') && rec.sig.endsWith('>9/13'))) return '<InternalInfo/>';
    return f === 'empty' ? '<InternalInfo/>' : null;
}

/* the descriptor of a record: its element (with InternalInfo, Properties,
 * ChildObjects) as normalized lines; members through `memberLines` */
/* a value of a class the platform never writes for the property fails the whole import (XDTO): a rule's position that only followed the value
 * in the corpora it was learned on gives "false" in a list. Empty is what most such properties hold. */
function possibleValue(tag, v) {
    var allowed = v && (rules().valueClasses || {})[tag];
    if (!allowed) return v;
    var m = /^<([^>\s]+)>([^<\n]*)<\/\1>$/.exec(v);
    if (!m) return v;
    var c = m[2] === 'true' || m[2] === 'false' ? 'bool' : /^-?\d+(\.\d+)?$/.test(m[2]) ? 'num' : 'text';
    /* a form is named in full (Catalog.X.Form.Y): a word there is a slot that merely held a string */
    if (/Form$/.test(tag) && m[2].indexOf('.') < 0 && m[2].charAt(0) !== '?' && !UUID.test(m[2])) return '<' + tag + '/>';
    if (allowed.indexOf(c) >= 0 || c === 'num' && allowed.indexOf('text') >= 0) return v;
    return '<' + tag + '/>';
}
/* a shape that could not say a property (never seen filled, or filled otherwise): the record's cell by another shape of the kind, the nearest first;
   a converter refuses a cell of another meaning */
function fromOtherShapes(ctx, kind, rec, p) {
    var k = (rules().kinds[ctx.fmt] || {})[kind];
    if (!k) return null;
    var mine = String(rec.sig).split('>');
    var near = Object.keys(k).filter(function (s) { return s !== rec.sig; }).map(function (s) {
        var a = s.split('>'), score = 0;
        for (var i = 0; i < Math.min(a.length, mine.length); i++) if (a[i] === mine[i]) score++;
        return [score, s];
    }).sort(function (x, y) { return y[0] - x[0]; });
    for (var i = 0; i < near.length; i++) {
        var q = k[near[i][1]].props && k[near[i][1]].props[p];
        if (!q || q.conv === 'const' || q.conv === 'unknown') continue;
        var x = property(p, q, rec, ctx);
        if (x !== null && x !== undefined) return x;
    }
    return null;
}
function elementLines(ctx, kind, rec, owner, notes, where, children, ownerKind) {
    // A configuration can keep an object still borrowed from its former parent (БЛМ, РИТ): the platform writes it as an extension does.
    if (ctx.platformExport && !ctx.ext && isStr(rec.nb?.[2]) && rec.nb[2].s === rec.name && rec.nb[5] === '1') ctx = Object.assign(Object.create(ctx), { ext: true });
    var R = kind === 'Configuration' && ctx.ext && extensionRootRules(ctx.fmt, rec.sig) || rulesOf(ctx.fmt, kind, rec.sig, !ctx.ext, ctx.profile);
    if (ctx.ext) R = adoptedRules(kind, R, ctx.profile);
    var tag = kind.split('/').pop();
    var out = ['<' + tag + ' uuid="' + rec.id + '">'];
    rec.kind = kind;
    if (ctx.platformExport && COVERAGE.observer && R) COVERAGE.observer.record(kind, rec, where, function (copy) {
        var left = [], text = elementLines(ctx, kind, copy, owner, left, where, children, ownerKind);
        return text + left.join(NL);
    });
    else if (ctx.platformExport && R) {
        var unusual = COVERAGE.recordNote(kind, rec);
        if (unusual) notes.push(where + ': ' + unusual);
    }
    if (!R) {
        notes.push(where + ': нет правил для ' + kind + ' ' + rec.sig);
        if (ctx.typeDescriptorsOnly) return typeDescriptorLines(tag, out[0], [], children);
        out.push('<Properties>', '<Name>' + esc(rec.name) + '</Name>', '</Properties>', '</' + tag + '>');
        return out.join(NL);
    }
    if (R.nearest && ctx.platformExport) notes.push(where + ': запись ' + rec.sig + ' не проверена, правила взяты от похожей');
    if (ctx.requireComplete && ctx.profile !== '854') {
        var templateType = R.props.TemplateType;
        var analytics = kind === 'Report' && rec.sig === '21/20>0/2' && at(rec, '.1.19');
        if ((templateType && present(templateType, rec) && at(rec, templateType.path) === '10') ||
            (UUID.test(analytics) && analytics !== NIL)) {
            notes.push(where + ': AnalyticsSystemSchema требует формат выгрузки 854');
        }
    }
    var nameBlock = rec.nb;
    if (ctx.ext && nameBlock?.[0] === '4' && nameBlock[5] === '1') {
        var checkCountIndex = extensionCheckCountIndex(nameBlock);
        var actionIndex = extensionObjectActionIndex(nameBlock);
        var checkCount = nameBlock[checkCountIndex];
        var actionWritten = nameBlock[actionIndex];
        if (checkCount !== undefined && (actionIndex < 0 || !Object.hasOwn(EXTENSION_ACTIONS, actionWritten))) {
            notes.push(where + ': повреждён блок ручных проверок свойств');
        } else if (ctx.profile !== '854' && (Number(checkCount) > 0 || actionWritten !== undefined && actionWritten !== '3')) {
            notes.push(where + ': ручные проверки свойств или политика отсутствующего объекта требуют формат XML 2.22');
        } else if (actionIndex > checkCountIndex + 1) {
            var typeTag = typeTagOf(kind);
            var typeId = extendedTypeProperty(kind, typeTag);
            var canExportType = R.props[typeTag]?.conv === 'type' && typeChecked(nameBlock, typeId);
            var unknownCheck = nameBlock.slice(checkCountIndex + 1, actionIndex).find(function (id) {
                return !(canExportType && id === typeId) && !statePropertyNames(kind, R, '4', ctx.profile)[id];
            });
            if (unknownCheck) notes.push(where + ': не переведена ручная проверка свойства ' + unknownCheck);
        }
    }
    var ii = internalBlock(ctx, kind, R, rec, owner, notes, where);
    if (ii) out.push(ii);
    out.push('<Properties>');
    /* the type first: a fill value depends on it */
    if (R.props.Type) { var tx = property('Type', R.props.Type, rec, ctx); rec.typeXml = tx || ''; }
    var header = !ctx.ext && rec.nb && isStr(rec.nb[2]) && rec.nb[2].s === rec.name ? rec.nb : null;
    var legacyPicture = !ctx.ext && kind === 'CommonPicture' && rec.sig === '2/3';
    var legacyDefaults = !ctx.ext && legacyMissingPropertyRules(kind, rec.sig);
    var characteristicTabularAttribute = kind === 'ChartOfCharacteristicTypes/Attribute' &&
        ownerKind === 'ChartOfCharacteristicTypes/TabularSection';
    var missing = [], done = {};
    R.order.forEach(function (p) {
        var rule = R.props[p];
        if (rule?.extensionOnly && !ctx.ext) return;
        if (legacyPicture && (p === 'AvailabilityForChoice' || p === 'AvailabilityForAppearance')) {
            out.push('<' + p + '>false</' + p + '>');
            return;
        }
        /* an ordinary form (a record of no form type) has an extended presentation only in a processor or a report:
         * 429 of 429 there, none of 896 in other objects (УТ 10.3) */
        if (p === 'ExtendedPresentation' && kind === 'Form' && R.props.FormType && R.props.FormType.conv === 'const' && /Ordinary/.test(R.props.FormType.value) &&
            !/^(DataProcessors|Reports)\//.test(String(where))) return;
        /* adoption is of extensions */
        if (!ctx.ext && (p === 'ObjectBelonging' || p === 'ExtendedConfigurationObject' || p === 'ConfigurationExtensionPurpose' || p === 'KeepMappingToExtendedConfigurationObjectsByIDs')) return;
        /* of a processor's or report's attributes only a tabular section's have a fill value (5433 attributes of ERP, no exception) */
        /* an adopted one leaves them to its object (310 adopted tabular-section attributes of extensions, none lists them) */
        /* an adopted attribute of a task or a business process has no fill value (10 of 10 in the extensions) */
        if (p === 'FillValue' && ctx.ext && /^(Task|BusinessProcess)\/Attribute$/.test(kind) && S(at(rec, '@belong')) === '1') return;
        // Only the tabular section itself has a usage mode, and its attributes have no fill settings.
        if (characteristicTabularAttribute && (p === 'Use' || p === 'FillFromFillingValue' || p === 'FillValue')) return;
        if (p === 'FillFromFillingValue' || p === 'FillValue') {
            var tabular = where.indexOf('TabularSection') >= 0;
            if (/^(DataProcessor|Report)\//.test(kind) && (!tabular || ctx.ext && S(at(rec, '@belong')) === '1')) return;
        }
        /* an adopted member writes its type only with the type's state in its name block (34 of 34 without it write none, 38 609 with it do) */
        var typeProperty = extendedTypeProperty(kind, p);
        var multiType = typeProperty && ctx.ext && extendedType(rec.nb, typeProperty);
        if (p === 'Type' && !memberTypeVisible(ctx.ext, kind, rec)) return;
        if (rule?.omitCell !== undefined && at(rec, rule.path) === rule.omitCell) return;
        if (p === 'BinaryDataStorageLocationUse' && rule && /^(?:0|undefined)$/.test(S(at(rec, rule.path)))) return;
        /* The explicit {0} wrapper disables the whole standard-attribute
         * block, even when a learned rule implies presence for own objects. */
        if (p === 'StandardAttributes' && !ctx.ext &&
            (kind === 'InformationRegister' && rec.sig === '15/26>0/2' ||
             kind === 'Catalog/TabularSection' && rec.sig === '1/3>2/6>0/2')) return;
        if (p === 'StandardAttributes' && rule && rule.conv === 'stdattrs' && /\.1$/.test(rule.path || '')) {
            var attributeSlot = at(rec, rule.path.slice(0, -2));
            if (Array.isArray(attributeSlot) && attributeSlot.length === 1 && attributeSlot[0] === '0') return;
        }
        if (p === 'StandardTabularSections' && (!ctx.ext || S(at(rec, '@belong')) === '0') && (STANDARD_TABULAR_SLOT[kind] || {})[rec.sig]) {
            var sectionsSlot = at(rec, STANDARD_TABULAR_SLOT[kind][rec.sig]);
            if (Array.isArray(sectionsSlot) && sectionsSlot.length === 1 && sectionsSlot[0] === '0') return;
        }
        /* a configuration's objects list them unless their record says otherwise (an enumeration without its flag: 137 of 1197 in Accounting);
         * only an extension leaves them to the adopted object */
        var byRecord = rule && rule.presence && /^\./.test(String(rule.presence.path));
        /* a configuration's root lists every property (55 of 55 in 8.3, 68 of 68 in 8.5, 11 configurations); an extension's those its property states name */
        if (!rule || !multiType && !(kind === 'Configuration' && !ctx.ext) && (ctx.ext || (p !== 'StandardAttributes' || byRecord) && !(rule.presence && /^@ps:/.test(String(rule.presence.path)))) && !present(rule, rec)) return;
        /* a value fixed by another property's (a non-periodic register's filter by period: false) */
        var v = rule.unless && done[rule.unless.tag] === rule.unless.value ? rule.unless.then : property(p, rule, rec, ctx);
        /* The platform disables the main period filter for recorder-subordinate registers. */
        if (p === 'MainFilterOnPeriod' && !ctx.ext && done.WriteMode === '<WriteMode>RecorderSubordinate</WriteMode>') v = '<MainFilterOnPeriod>false</MainFilterOnPeriod>';
        // Legacy records can use a shorter path to the same name block.
        if (v === null && header) {
            if (p === 'Name') v = CONV.str(p, header[2]);
            else if (p === 'Synonym') v = CONV.loc(p, header[3]);
            else if (p === 'Comment') v = CONV.str(p, header[4]);
        }
        if (p === 'CreateOnInput') v = createOnInputOfShortBody(R, rec) || v;
        if (v === null) v = fromOtherShapes(ctx, kind, rec, p);
        if (v === null && legacyDefaults?.[p]) v = legacyDefaults[p].value;
        /* of every shape: a non-periodic register filters by period never (380 of 380) */
        if (p === 'MainFilterOnPeriod' && done.InformationRegisterPeriodicity === '<InformationRegisterPeriodicity>Nonperiodical</InformationRegisterPeriodicity>') v = '<MainFilterOnPeriod>false</MainFilterOnPeriod>';
        /* A register of balances has every dimension in its totals, whatever the cell says (ibcmd 8.3.27). */
        if (p === 'UseInTotals' && v && (!ctx.ext || rec.nb?.[5] === '0' && rec.ownerRecord?.nb?.[5] !== '1') && kind === 'AccumulationRegister/Dimension' && rec.ownerRecord && S(at(rec.ownerRecord, '.1.15')) === '0') v = '<UseInTotals>true</UseInTotals>';
        /* A configuration uses the exporter platform's numbered extension compatibility mode.
         * An extension keeps its stored mode. */
        if (p === 'ConfigurationExtensionCompatibilityMode' && !ctx.ext && v) {
            if (/Version\d+_\d+_\d+/.test(v)) v = '<' + p + '>Version' + (ctx.profile === '854' ? '8_5_4' : ctx.fmt === '85' ? '8_5_1' : '8_3_27') + '</' + p + '>';
        }
        // 8.5.4 omits the disabled mode. The builder restores its cell from that omission.
        if (p === 'DynamicDataRestructuringUseMode' && ctx.profile === '854' && (ctx.ext || S(at(rec, rule.path)) === '1')) return;
        if (p === 'Color' && kind === 'Enum/EnumValue' && ctx.profile === '854' && ctx.ext &&
            header?.[5] === '1' && v === '<Color>auto</Color>') return;
        v = possibleValue(p, v);
        done[p] = v;
        if (v === null) { if (!rule.presence || rule.presence.path) missing.push(p); return; }
        out.push(v);
    });
    if (missing.length) notes.push(where + ': не переведены свойства ' + missing.join(', '));
    if (ctx.typeDescriptorsOnly) return typeDescriptorLines(tag, out[0], out, children);
    /* a shape whose rule was seen on adopted objects only knows no synonym: every own object's name block holds it,
     * {ref, "name", synonym, "comment"…} whatever the shape (Accounting 3.0: pictures, commands, enums) */
    var nbk = rec.nb, ownObj = !ctx.ext || S(at(rec, '@belong')) === '0';
    if (nbk && ownObj && isStr(nbk[2]) && nbk[2].s === rec.name) {
        var nameAt = out.indexOf('<Name>' + esc(rec.name) + '</Name>');
        if (nameAt >= 0 && Array.isArray(nbk[3]) && !out.some(function (l) { return /^<Synonym[ />]/.test(l); })) {
            var synx = CONV.loc('Synonym', nbk[3], ctx);
            if (synx) out.splice(nameAt + 1, 0, synx);
        }
        var cmAt = out.indexOf('<Comment/>');
        if (cmAt >= 0 && isStr(nbk[4]) && nbk[4].s !== '' && !(R.props.Comment && R.props.Comment.path)) out[cmAt] = '<Comment>' + text(nbk[4].s) + '</Comment>';
    }
    if (ctx.ext && ctx.profile === '854' && kind === 'Configuration' && !R.props.DefaultExtensionPropertyCheckAction) {
        // An extension saved before these policies were stored exports the legacy error behavior.
        var namePrefix = out.findIndex(function (line) { return /^<NamePrefix[/>]/.test(line); });
        out.splice(namePrefix < 0 ? out.length : namePrefix, 0, LEGACY_EXTENSION_POLICY_XML);
    }
    if (ctx.ext && ctx.profile === '854' && nameBlock?.[5] === '1') {
        var action = nameBlock[0] === '4' ? EXTENSION_ACTIONS[nameBlock[extensionObjectActionIndex(nameBlock)]]
            : /^[0-3]$/.test(nameBlock[0]) ? 'Auto' : undefined;
        var changeLayout = EXTENSION_CHANGE_RECORDS[kind];
        var changeBody = changeLayout && extensionChangeBody(kind, rec);
        var changeAction = changeLayout && (changeBody?.[0] === changeLayout[1] && changeBody.length === changeLayout[2] + 1
            ? EXTENSION_ACTIONS[changeBody[changeLayout[2]]] : 'Warning');
        if (action || changeAction) {
            var anchors = kind === 'Configuration' ? ['ConfigurationExtensionPurpose'] : ['ExtendedConfigurationObject', 'Comment', 'Name'];
            var position = -1;
            anchors.some(function (anchor) {
                position = out.findIndex(function (line) { return line.startsWith('<' + anchor + '>') || line === '<' + anchor + '/>'; });
                return position >= 0;
            });
            var insertion = position < 0 ? out.length : position + 1;
            if (action) out.splice(insertion++, 0, '<ActionOnConfigurationObjectMissing>' + action + '</ActionOnConfigurationObjectMissing>');
            if (changeAction) {
                if (kind === 'Template' || kind === 'CommonTemplate') {
                    var templateType = out.findIndex(function (line) { return line.startsWith('<TemplateType>'); });
                    if (templateType >= 0) insertion = templateType + 1;
                }
                out.splice(insertion, 0, '<' + EXTENSION_CHANGE_ACTION + '>' + changeAction + '</' + EXTENSION_CHANGE_ACTION + '>');
            }
        }
    }
    out.push('</Properties>');
    if (R.childFrame === 'empty' && !children.length) out.push('<ChildObjects/>');
    else if (R.childFrame !== 'none' || children.length) {
        if (!children.length) out.push('<ChildObjects/>');
        else { out.push('<ChildObjects>'); children.forEach(function (c) { out.push(c); }); out.push('</ChildObjects>'); }
    }
    out.push('</' + tag + '>');
    return out.join(NL);
}

/* Keep the same property fragments and parent/child order consumed by the DT
 * type index. A requested object still gets the full descriptor. */
function typeDescriptorLines(tag, start, properties, children) {
    var type = properties.find(function (line) {
        return /^<Type[\s/>]/.test(line) || tag === 'ChartOfCharacteristicTypes' && /^<TypeDescription[\s/>]/.test(line);
    });
    var nested = children.filter(Boolean);
    if (!type && !nested.length) return '';
    var out = [start];
    if (type) {
        out.push('<Properties>');
        if (tag === 'DefinedType' || tag === 'ChartOfCharacteristicTypes') {
            var name = properties.find(function (line) { return line.startsWith('<Name>'); });
            if (name) out.push(name);
        }
        out.push(type, '</Properties>');
    }
    if (nested.length) out.push('<ChildObjects>', ...nested, '</ChildObjects>');
    out.push('</' + tag + '>');
    return out.join(NL);
}

/* the root's own files but Configuration.xml, as one object of the queue behind an open tree */
var ROOT_EXT = 'Ext';
/* what pass 1 leaves for pass 2 */
var PREPARED = ['names', 'duplicateMemberNames', 'types', 'parentTypes', 'stringSets', 'predefined', 'predefinedBy', 'refKinds', 'refTypes', 'recordSetTypes', 'metadataMemberTypes', 'definedRefs', 'queryReferenceMembers', 'composers', 'basedOn', 'owners', 'masters', 'recorderOnly', 'recorderPosition', 'noStdCommands', 'noProcessorOpenCommand', 'tableLacks', 'commonAttributes', 'untypedColumns', 'untypedMembers', 'constantsUseAlways', 'constantsValueStorage', 'externalObjectTables', 'shadowedDesignReferenceIds'];
PREPARED.push('formTableSources', 'parentFormTables', 'formMainTypes', 'parentFormMainTypes', 'parentDocumentPosting', 'cachedDocumentPosting', 'formCommands', 'parentFormCommands', 'parentNames');
PREPARED.push('formMainNames', 'parentFormMainNames');
PREPARED.push('formAttributeNames', 'parentFormAttributeNames');
PREPARED.push('formAttributeTypes', 'parentFormAttributeTypes', 'formAttributeMembers', 'parentFormAttributeMembers');
PREPARED.push('parentUsesModernGroupBehavior');
PREPARED.push('formCommandRecords', 'parentFormCommandRecords');
PREPARED.push('formParameterRecords', 'parentFormParameterRecords');
PREPARED.push('journalDocuments', 'maskedListFields', 'taskAddressing', 'periodic', 'ownHierarchical');

var DUMP_STREAM_NAMES = {
    Configuration: { 1: 'Logo', 2: 'Splash', 3: 'Help', 4: 'ParentConfigurations', 8: 'HomePageWorkArea',
        9: 'MainSectionCommandInterface', a: 'CommandInterface', b: 'ClientApplicationInterface',
        c: 'MainSectionPicture', f: 'StandaloneConfigurationContent', 10: 'MobileClientSignature' },
    Form: { 0: 'Form', 1: 'Help' },
    CommonForm: { 0: 'Form', 1: 'Help' },
    Template: { 0: 'Template' },
    CommonTemplate: { 0: 'Template' },
    Command: { 2: 'CommandModule' },
    CommonCommand: { 1: 'Help' },
    CommonPicture: { 0: 'Picture' },
    DocumentJournal: { 0: 'Help' },
    Table: { 0: 'Help' },
    Cube: { 0: 'Help' },
    DimensionTable: { 0: 'Help' },
    Subsystem: { 0: 'Help', 1: 'CommandInterface' },
    AccountingRegister: { 5: 'Help' },
    AccumulationRegister: { 0: 'Help', 3: 'Aggregates' },
    CalculationRegister: { 0: 'Help' },
    InformationRegister: { 0: 'Help' },
    BusinessProcess: { 5: 'Help', 7: 'Flowchart' },
    Task: { 5: 'Help' },
    ExchangePlan: { 0: 'Help', 1: 'Content' },
    Catalog: { '1c': 'Predefined' },
    ChartOfAccounts: { 5: 'Help', 9: 'Predefined' },
    ChartOfCharacteristicTypes: { 5: 'Help', 7: 'Predefined' },
    ChartOfCalculationTypes: { 2: 'Predefined' },
    Role: { 0: 'Rights' },
    Interface: { 0: 'Interface' },
    Style: { 0: 'Style' },
    ScheduledJob: { 0: 'Schedule' },
    WSReference: { 0: 'WSDefinition' },
    XDTOPackage: { 0: 'Package' }
};

function configVersion(id) {
    var parts = id.split('-');
    return parts.slice(0, 3).map(function (part) { return part.match(/../g).reverse().join(''); })
        .join('') + parts[3] + parts[4] + '00000000';
}

function emptyModuleContainer(bytes) {
    var C = root.V8Container || (typeof require === 'function' ? require('./v8-container.js') : null);
    if (!bytes || !C || C.formatAt(bytes, 0) !== 32) return false;
    try {
        var module = C.open(bytes);
        if (module.entries.length !== 2 || !module.has('info') || !module.has('text')) return false;
        var text = module.read('text');
        return text.length === 3 && text[0] === 0xef && text[1] === 0xbb && text[2] === 0xbf &&
            P.utf8(module.read('info')).replace(/^\uFEFF/, '') === '{3,1,0,"",0}';
    } catch (err) { return false; }
}

/* A CF records version UUIDs in versions. A CFE records SHA-1 digests in configinfo.
 * Inline objects have names and IDs but no version of their own. */
async function dumpInfo(ctx, versions, notes, objects, load) {
    var start = ctx.ext ? 1 : 2;
    if (!Array.isArray(versions) || (!ctx.ext && versions[0] !== '1') ||
        !/^\d+$/.test(versions[start - 1]) || versions.length !== start + 2 * +versions[start - 1]) return null;
    var rows = [], byName = new Map(), ids = new Set(), unknown = new Set(), expected = 0;
    var zeroVersions = 0, firstZeroVersion, firstUnmatchedStream;
    var registered = new Map(objects.map(function (o) { return [o.id, o]; }));
    for (var i = start; i < versions.length; i += 2) {
        var id = isStr(versions[i]) ? versions[i].s : versions[i], stamp = versions[i + 1];
        if (id === '' || id === 'root' || id === 'version' || id === 'versions') continue;
        expected++;
        if (typeof id !== 'string') { unknown.add('?'); continue; }
        var name = ctx.names[id];
        /* a file of 8.2 versions the configuration's properties stream and a stream of the root named by a uuid:
         * the dump lists neither (УТ 10.3) */
        /* Deleted property streams can retain their versions after the data is removed. */
        if (!name && !ctx.ext && (id === ctx.configPropertiesId || id.indexOf(ctx.rootId + '.') === 0 && UUID.test(id.slice(ctx.rootId.length + 1)) ||
            (id.indexOf('.') > 0 || UUID.test(id) && !registered.has(id)) && ctx.has && !ctx.has(id))) {
            if (ctx.onVendorVersion && id.indexOf(ctx.rootId + '.') === 0 &&
                UUID.test(id.slice(ctx.rootId.length + 1)) && UUID.test(stamp)) ctx.onVendorVersion(id, stamp);
            expected--;
            continue;
        }
        if (!name && id.indexOf('.') > 0) {
            var parts = id.split('.'), owner = parts[0], suffix = parts[1];
            /* The configuration signature has a version in the CF, but ibcmd omits it from the dump. */
            if (!ctx.ext && parts.length === 2 && owner === ctx.configPropertiesId && suffix === 'd') {
                expected--;
                continue;
            }
            var full = owner === ctx.configPropertiesId ? ctx.names[ctx.rootId] : ctx.names[owner];
            /* The platform omits retained command-module streams whose command is absent. */
            if (!full && parts.length === 2 && suffix === '2' && UUID.test(owner) && !ctx.has(owner)) {
                expected--;
                continue;
            }
            // The platform omits a retained empty module whose owner has been removed.
            if (!ctx.ext && !full && parts.length === 2 && suffix === '1' && UUID.test(owner) &&
                UUID.test(stamp) && !ctx.has(owner) && emptyModuleContainer(await load(id))) {
                expected--;
                continue;
            }
            var kind = full && full.split('.').filter(function (_, j) { return j % 2 === 0; }).pop();
            // The platform omits an empty language stream from an extension's XML and index.
            if (ctx.ext && kind === 'Language' && parts.length === 2 && suffix === '0') {
                var languageData = await load(id);
                if (languageData && languageData.byteLength === 0) {
                    expected--;
                    continue;
                }
            }
            var module = (rules().modules[kind] || []).find(function (m) { return m[0] === '.' + suffix; });
            var propertyName = module ? module[1].replace(/\.bsl$/, '') : (DUMP_STREAM_NAMES[kind] || {})[suffix];
            if (!propertyName && INDEX_STREAMS[kind] === '.' + suffix) propertyName = 'AdditionalIndexes';
            if (!propertyName && suffix === '1' && /^(Catalog|DataProcessor|Document|Report|SettingsStorage|ChartOfCalculationTypes)$/.test(kind)) propertyName = 'Help';
            if (full && propertyName) name = full + '.' + propertyName;
            else unknown.add((kind || '?') + '.' + suffix);
        } else if (!name) unknown.add('?');
        if (!name && !ctx.ext && stamp === NIL) {
            // A deleted object can leave its descriptor and resources in the CF with a zero version.
            var detached = id.split('.')[0];
            if (UUID.test(detached) && !ctx.names[detached] && !registered.has(detached)) {
                expected--;
                continue;
            }
        }
        var version = null;
        if (typeof stamp === 'string') {
            if (ctx.ext && /^[A-Za-z0-9+/]{27}=$/.test(stamp)) {
                version = Array.from(atob(stamp), function (byte) { return byte.charCodeAt(0).toString(16).padStart(2, '0'); }).join('');
            } else if (!ctx.ext && UUID.test(stamp)) version = configVersion(stamp);
        }
        if (!name || !version || byName.has(name)) {
            firstUnmatchedStream ||= id;
            if (name) unknown.add(name);
            continue;
        }
        if (!ctx.ext && stamp === NIL) {
            // Older exports omit the attribute. 8.5.4 computes a version when it loads the CF.
            if (ctx.profile === '854') {
                var object = registered.get(id);
                var preserved = object?.kind === 'CommandGroup' && ctx.onZeroCommandGroupVersion &&
                    ctx.onZeroCommandGroupVersion((object.base || rules().dirs.CommandGroup + '/' + object.name) + '.xml', id, await load(id));
                if (!preserved && id.includes('.') && name.endsWith('.Help') && ctx.onZeroHelpVersion) {
                    var help = Object.create(null), helpNotes = [], helpBytes = await load(id);
                    var separator = id.indexOf('.');
                    await helpFiles(ctx, id.slice(0, separator), '', function () { return Promise.resolve(helpBytes); },
                        help, helpNotes, [id.slice(separator)]);
                    if (!helpNotes.length && help['Ext/Help.xml']) {
                        preserved = ctx.onZeroHelpVersion(id, helpBytes, help, ctx.compat > 0 && ctx.compat < 80300);
                    }
                }
                if (!preserved) {
                    zeroVersions++;
                    firstZeroVersion ||= name;
                }
            } else {
                version = null;
            }
        }
        var row = { id: id, name: name, version: version, children: [] };
        rows.push(row);
        byName.set(name, row);
        ids.add(id);
    }
    if (rows.length !== expected) {
        var detail = firstUnmatchedStream ? '. Первый поток ' + JSON.stringify(firstUnmatchedStream.slice(0, 128)) : '';
        notes.push('ConfigDumpInfo.xml: не сопоставлены потоки (' + Array.from(unknown).join(', ') + ')' + detail);
        return null;
    }
    /* With the platform's own XML asked for, a zero version stays as it is stored: the next incremental export takes the object
     * for a changed one and writes it again. */
    if (zeroVersions && !ctx.platformExport) {
        notes.push('ConfigDumpInfo.xml: в CF нулевые версии действующих потоков (' + zeroVersions + ', первый: ' + firstZeroVersion +
            '). Штатная выгрузка вычисляет их при загрузке CF.');
    }
    function addMember(name, id) {
        if (!UUID.test(id) || ids.has(id) || ctx.parentNames && ctx.parentNames[id]) return;
        var parentName = name.slice(0, name.lastIndexOf('.'));
        while (parentName && !byName.has(parentName)) parentName = parentName.slice(0, parentName.lastIndexOf('.'));
        var parent = byName.get(parentName);
        if (parent) parent.children.push({ id: id, name: name });
    }
    Object.keys(ctx.names).forEach(function (id) { addMember(ctx.names[id], id); });
    if (ctx.duplicateMemberNames) ctx.duplicateMemberNames.forEach(function (id, name) {
        if (ctx.names[id] !== name) addMember(name, id);
    });
    var out = ['<ConfigDumpInfo xmlns="http://v8.1c.ru/8.3/xcf/dumpinfo" xmlns:xen="http://v8.1c.ru/8.3/xcf/enums" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" format="Hierarchical" version="' + extVersion(ctx) + '">', '\t<ConfigVersions>'];
    function attrs(row) { return '<Metadata name="' + esc(row.name) + '" id="' + row.id + '"'; }
    rows.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; }).forEach(function (row) {
        var header = '\t\t' + attrs(row) + (row.version === null ? '' : ' configVersion="' + row.version + '"');
        if (!row.children.length) { out.push(header + '/>'); return; }
        out.push(header + '>');
        row.children.sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; }).forEach(function (child) {
            out.push('\t\t\t' + attrs(child) + '/>');
        });
        out.push('\t\t</Metadata>');
    });
    return documentOf(out.concat(['\t</ConfigVersions>', '</ConfigDumpInfo>']));
}

function configurationVersionRecord(record, stamp, profile) {
    if (typeof record !== 'string' || record.length > 256 || typeof stamp !== 'string' || !UUID.test(stamp)) return false;
    var body = /^\s*\{\s*\{\s*([\s\S]*?)\s*\}\s*\}\s*$/.exec(record)?.[1];
    if (body === undefined) return false;
    if (/^216\s*,\s*0(?:\s*,\s*\{\s*8\d{4}\s*,\s*0\s*\})?$/.test(body) ||
        profile === '83' && /^216\s*,\s*0\s*,\s*\{\s*1\s*,\s*0\s*\}$/.test(body)) return true;
    var modern = /^217\s*,\s*0\s*,\s*\{\s*8\d{4}\s*,\s*([1-9]\d*)\s*,\s*(\{[^{}]+\}(?:\s*,\s*\{[^{}]+\})*)\s*\}$/.exec(body);
    if (!modern) return false;
    var markers = modern[2].split(',');
    return markers.length === +modern[1] && markers.every(function (marker) {
        return /^\s*\{\s*[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\s*\}\s*$/.test(marker);
    });
}

function deletedObjectsRecord(text) {
    if (text === '0') return true;
    var header = /^[1-9]\d*/.exec(text);
    if (!header) return false;
    var tail = text.slice(header[0].length);
    var items = tail.match(/,"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?:\.[0-9a-f]+)?",[01]/g) || [];
    return +header[0] === items.length && items.join('') === tail;
}

function formAttributeMemberIndex(attributeTypes, names, tableLacks) {
    var kinds = (rules().bag || {}).codes || {}, members = {}, typesByOwner = new Map();
    var formTypes = new Set(Object.values(attributeTypes).flatMap(function (types) { return Object.values(types); }));
    function add(type, cell, name) {
        var index = members[type], previous = index.byName[name];
        index.byName[name] = previous === undefined || previous === cell ? cell : null;
        index.byCell[cell] = name;
    }
    for (var type of formTypes) {
        members[type] = { byName: Object.create(null), byCell: Object.create(null) };
        if (type === 'v8:ValueListType') {
            Object.entries(FX._.tables.VALUE_LIST_COLUMNS).forEach(function (entry) { add(type, entry[0], entry[1]); });
            continue;
        }
        var match = /^cfg:(\w+?)(?:Ref|Object|RecordSet|RecordManager)\.(.+)$/.exec(type);
        if (!match) continue;
        var owner = match[1] + '.' + match[2];
        if (!typesByOwner.has(owner)) typesByOwner.set(owner, []);
        typesByOwner.get(owner).push(type);
        for (var [code, name] of Object.entries(kinds[match[1]] || {})) {
            if (/^\{-\d+\}$/.test(code) && !tableLacks?.[owner]?.[name]) add(type, code.slice(1, -1), name);
        }
    }
    for (var [id, qualified] of Object.entries(names)) {
        if (!UUID.test(id)) continue;
        var member = /^([^.]+\.[^.]+)\.(?:Attribute|Dimension|Resource|AddressingAttribute|AccountingFlag|Field|TabularSection)\.([^.]+)$/.exec(qualified);
        for (var type of member && typesByOwner.get(member[1]) || []) add(type, '0:' + id, member[2]);
    }
    for (var index of Object.values(members)) {
        for (var [cell, name] of Object.entries(index.byCell)) {
            if (index.byName[name] !== cell) delete index.byCell[cell];
        }
        for (var [name, cell] of Object.entries(index.byName)) {
            if (index.byCell[cell] !== name) delete index.byName[name];
        }
    }
    return members;
}

function isConfigurationFormName(name) {
    return /^(?:CommonForm\.[^.]+|.+\.Form\.[^.]+)$/.test(name);
}

async function configurationFormIndex(source, names, types, parallel = 1, tableLacks, includeProjectionRecords, selectedNames) {
    var index = {};
    var forms = Object.keys(names).filter(function (id) {
        var name = names[id];
        return (selectedNames === undefined || selectedNames.has(name)) && isConfigurationFormName(name) && source.has(id + '.0');
    });
    var pending = forms.values();
    async function readForms() {
        for (var id of pending) {
            var bytes = await source.load(id + '.0');
            if (!bytes || !P.managedContent(bytes)) continue;
            var form = P.formContent(P.utf8(bytes));
            var name = names[id];
            (index.formTableSources ||= {})[name] = FX._.tableDataSources(form.tree);
            (index.formMainTypes ||= {})[name] = FX._.mainAttributeTypes(form.tree, { typeName: function (type) { return types[type] ? 'cfg:' + types[type] : null; } });
            (index.formMainNames ||= {})[name] = FX._.mainAttributeName(form.tree);
            var commandRecords = includeProjectionRecords ? [] : undefined;
            var commands = FX._.indexFormCommands(form.tree, commandRecords);
            if (Object.keys(commands).length) (index.formCommands ||= {})[name] = commands;
            if (commandRecords?.length) (index.formCommandRecords ||= {})[name] = commandRecords;
            var parameters = form.tree[4];
            if (includeProjectionRecords && Array.isArray(parameters) && +parameters[1] > 0) {
                (index.formParameterRecords ||= {})[name] = parameters.slice(2, 2 + +parameters[1]);
            }
            var attributeTypes = {};
            var attributeNames = FX._.indexFormAttributeNames(form.tree, function (id) { return types[id] ? 'cfg:' + types[id] : null; }, attributeTypes);
            if (Object.keys(attributeNames).length) (index.formAttributeNames ||= {})[name] = attributeNames;
            if (Object.keys(attributeTypes).length) (index.formAttributeTypes ||= {})[name] = attributeTypes;
        }
    }
    await Promise.all(Array.from({ length: Math.min(parallel, forms.length) }, readForms));
    if (index.formAttributeTypes) index.formAttributeMembers = formAttributeMemberIndex(index.formAttributeTypes, names, tableLacks);
    return index;
}

function xmlCompatibilityMode(xml, extension) {
    var match = (extension ? /<ConfigurationExtensionCompatibilityMode>Version(\d+)_(\d+)_(\d+)</ :
        /<CompatibilityMode>Version(\d+)_(\d+)_(\d+)</).exec(xml);
    return match ? +match[1] * 10000 + +match[2] * 100 + +match[3] : null;
}

/* The platform finds a stream by its uuid in any case: an old file keeps <UUID>.0 of a picture in capitals beside the small letters of its object. */
function sourceOfAnyCase(source) {
    var names = typeof source.names === 'function' && source.names();
    if (!Array.isArray(names)) return source;
    var capital = names.filter(function (name) { return /^[0-9A-F]{8}-[0-9A-F]{4}-/.test(name) && name !== name.toLowerCase(); });
    if (!capital.length) return source;
    var known = new Set(names), stored = new Map();
    capital.forEach(function (name) {
        var small = name.toLowerCase();
        if (!known.has(small)) stored.set(small, name);
    });
    if (!stored.size) return source;
    return Object.assign({}, source, {
        names: function () { return names.map(function (name) { return stored.get(name.toLowerCase()) === name ? name.toLowerCase() : name; }); },
        has: function (name) { return stored.has(name) || known.has(name); },
        load: function (name) { return source.load(stored.get(name) || name); }
    });
}
function unpackConfiguration(source, opts) {
    opts = opts || {};
    source = sourceOfAnyCase(source);
    var notes = [], files = {}, R = rules(), written = 0;
    /* with opts.onFile(path, data) → Promise the files go out object by object
     * and are not kept: a configuration's export can be gigabytes */
    function flush() {
        if (!opts.onFile) return;
        /* taken at once: objects in flight flush the same map */
        var out = Object.keys(files).map(function (path) { var d = files[path]; delete files[path]; return [path, d]; });
        return out.reduce(function (p, f) {
            return p.then(function () { written++; return opts.onFile(f[0], textBreaks(f[1])); });
        }, Promise.resolve());
    }
    /* opts.parallel objects in flight: a page's reads cost a round trip each, and
     * the reads of objects in flight go to the host together */
    var width = Math.max(1, opts.parallel || 1);
    /* the tree opens from Configuration.xml written after the heads alone */
    var split = !!(opts.claim && opts.onRoot && !opts.noRoot);
    /* the configuration by its name and the mode the forms are written for */
    function rootProps(ctx) {
        ctx.rootId = rootId;
        /* the configuration by its name: roles and command interfaces refer to it */
        var sec = null;
        cfg.forEach(function (s) { if (Array.isArray(s) && s[0] === CONFIG_PROPS) sec = s; });
        var hp = sec && headPath(sec, null);
        if (hp && !ctx.names[rootId]) ctx.names[rootId] = 'Configuration.' + hp[hp.length - 1][2].s;
        /* the mode the forms are written for: the configuration's, else the extension's */
        if (hp) {
            var nb = hp[hp.length - 1];
            ctx.configPropertiesId = nb[1][2];
            var crec = { root: cfg, nb: nb, sig: signature(headPath(cfg, nb[1][2]), 0), id: rootId, name: nb[2].s };
            var ctext = elementLines(ctx, 'Configuration', crec, null, [], 'Configuration', []);
            var script = /<ScriptVariant>(Russian|English)<\//.exec(ctext);
            if (script) ctx.scriptVariant = script[1];
            var mode = xmlCompatibilityMode(ctext);
            ctx.mainCompatibilityMode = mode;
            var compatibility = mode ?? xmlCompatibilityMode(ctext, true);
            if (compatibility !== null) {
                ctx.compat = compatibility;
                /* a configuration in the mode of 8.2 has no references of the infobase alone, whatever file it came in (БП 2.0: 19 files AnyRef, none AnyIBRef) */
                ctx.anyIB = anyInfobaseReference(ctx.ext, ctx.compat, ctx.anyIB);
            }
        }
    }
    function lanes(step, n) {
        var all = [];
        for (var i = 0; i < (n || width); i++) all.push(step());
        return Promise.all(all);
    }
    function each(list, fn, n) {
        var at = 0;
        return lanes(function step() {
            if (at >= list.length) return Promise.resolve();
            var i = at++;
            return Promise.resolve(fn(list[i], i)).then(step);
        }, n);
    }
    var KIND = R.classes, DIRS = R.dirs;
    /* an object as a path of its export: the folder of its files, its descriptor beside it */
    function keyOf(o) { return (DIRS[o.kind] || o.kind) + '/' + o.name; }
    function load(n) { return source.has(n) ? source.load(n) : Promise.resolve(null); }
    function tree(n) { return load(n).then(function (b) { return b ? X.parse(P.utf8(b)) : null; }); }
    var rootId, cfg, profile, extensionVersions, storedVersionRecord, isExt = false, version = 0, html82 = false;

    function unsupportedObject(o, profile) {
        if (!o.kind) return 'Неизвестный вид объекта ' + o.cls + ' (' + o.id + ')';
        if (o.kind === 'Queue' && profile !== '854') return 'Queue.' + (o.name || o.id) + ': требуется формат XML 2.22';
        return null;
    }
    function unpacked(ctx) {
        Object.keys(files).forEach(function (f) { files[f] = textBreaks(files[f]); });
        return { name: ctx.configName || '', kind: isExt ? 'ConfigurationExtension' : 'Configuration', format: profile, files: files, written: written, notes: notes };
    }
    async function versionIndex(st) {
        if (opts.metadataOnly || opts.only || opts.noRoot || (!isExt && !source.has('versions'))) return null;
        var versions;
        try {
            versions = isExt ? (extensionVersions ? X.parse(extensionVersions) : null) : await tree('versions');
        } catch (err) {
            notes.push('ConfigDumpInfo.xml: ' + err.message);
            return null;
        }
        if (!isExt && opts.onConfigurationVersion && versions?.[0] === '1' && versions.length === 2 + 2 * +versions[1]) {
            var index = versions.findIndex(function (entry, i) { return i >= 2 && i % 2 === 0 && entry?.s === 'version'; });
            if (index >= 0 && configurationVersionRecord(storedVersionRecord, versions[index + 1], st.ctx.profile)) {
                opts.onConfigurationVersion(storedVersionRecord, versions[index + 1]);
            }
        }
        if (!isExt && opts.onCfVersionStamps && versions?.[0] === '1' && versions.length === 2 + 2 * +versions[1]) {
            var stamps = ['', 'root', 'versions'].map(function (name) {
                var index = versions.findIndex(function (entry, i) { return i >= 2 && i % 2 === 0 && entry?.s === name; });
                return index >= 0 ? versions[index + 1] : undefined;
            });
            if (stamps.every(function (stamp) { return typeof stamp === 'string' && UUID.test(stamp); })) {
                opts.onCfVersionStamps(stamps);
            }
        }
        return dumpInfo(st.ctx, versions, notes, st.objects, load);
    }
    /* root: {2, id, signature…}; a supplied configuration's signature is
     * base64 with line breaks, not a value of the brace format */
    return (source.has('root') ? load('root').then(function (b) { var m = /^\s*\{2,([0-9a-f-]{36})[,}]/.exec(P.utf8(b)); return m && m[1]; })
        : load('configinfo').then(function (b) {
            var t = P.utf8(b), m = /\{2,([0-9a-f-]{36}),/.exec(t), v = /\{21[67],0,\s*\{(\d+)/.exec(t);
            /* The preceding pointer may contain a line-wrapped Base64 signature. */
            var end = m ? t.indexOf('}', m.index + m[0].length) : -1;
            var list = end >= 0 && /^\s*,\s*(\{[\s\S]*)$/.exec(t.slice(end + 1));
            extensionVersions = list && list[1];
            isExt = true;
            if (v) version = +v[1];
            return m && m[1];
        })).then(function (id) {
        rootId = id;
        if (!rootId) throw new Error('Не найден корневой объект');
        return Promise.all([tree(rootId), source.has('version') ? load('version') : Promise.resolve(null),
            !isExt && opts.onDeletedObjects && source.has('deleted') && load('deleted').then(function (bytes) {
                if (bytes) opts.onDeletedObjects(P.utf8(bytes));
            })]);
    }).then(function (r) {
        cfg = r[0];
        if (r[1]) {
            storedVersionRecord = P.utf8(r[1]);
            var v = /\{21[67],0,\s*\{(\d+)/.exec(storedVersionRecord);
            if (v) version = +v[1];
        }
        /* a file the platform of 8.2 wrote: {{216,0}} without the platform's version; its HTML pages are the editor's */
        html82 = !!r[1] && /^\s*\{\s*\{216,0\s*\}\s*\}\s*$/.test(P.utf8(r[1]).replace(/^﻿/, ''));
        var properties = cfg.find(function (entry) { return Array.isArray(entry) && entry[0] === CONFIG_PROPS; });
        var propertiesBody = properties?.[1]?.[1];
        // CF and CFE saved by 8.5.4 can carry an older compatibility number in the header.
        var modernProperties = propertiesBody?.[0] === '79' && propertiesBody.length === 81;
        // The 76/77 record also appears on 8.3. Its CompatibilityMode is a lower bound on the platform for this CF.
        var storedCompatibility = !isExt && propertiesBody?.[0] === '76' && propertiesBody.length === 77 &&
            /^80[1-9]\d\d$/.test(propertiesBody[26]) ? Number(propertiesBody[26]) : 0;
        var platformVersion = Math.max(version, storedCompatibility);
        var sourceProfile = platformVersion >= 80504 || modernProperties ? '854' : platformVersion >= 80500 ? '85' : '83';
        profile = opts.format || sourceProfile;
        if (!isExt) opts.onCfRoot?.(rootId, cfg, sourceProfile);
        if (!['83', '85', '854'].includes(profile)) throw new Error('Неподдерживаемый профиль выгрузки: ' + profile);
        var fmt = profile === '854' ? '85' : profile;
        /* the objects by group: [class, ids] in the sections' order */
        var groups = [];
        cfg.slice(3).forEach(function (sec) {
            if (!Array.isArray(sec) || !UUID.test(sec[0])) return;
            (function walk(x, d) {
                if (!Array.isArray(x) || d > 4) return;
                if (isGroup(x)) { groups.push({ cls: x[0], section: sec[0], ids: x.slice(2) }); return; }
                x.forEach(function (y) { walk(y, d + 1); });
            })(sec[1], 0);
        });
        var ctx = { fmt: fmt, profile: profile, ext: isExt, withParent: !!opts.withParent, names: {}, types: {}, anyIB: version >= 80324, html82: html82, has: function (n) { return source.has(n); }, parentInfo: !!opts.parentInfo, preserveFormColumnGroups: !!opts.preserveFormColumnGroups, saveLarge: opts.saveLarge, onSpreadsheetRows: opts.onSpreadsheetRows, onSpreadsheetObjects: opts.onSpreadsheetObjects, onSpreadsheetGroupLevels: opts.onSpreadsheetGroupLevels, onSpreadsheetChartIds: opts.onSpreadsheetChartIds, onSpreadsheetViewFlags: opts.onSpreadsheetViewFlags, onMobileCompanionSignature: opts.onMobileCompanionSignature };
        var objects = [], styleItemOrder = new Map();
        ctx.requireComplete = opts.requireComplete;
        /* The caller wants the platform's own XML, not everything the binary holds: what ibcmd was seen to leave out of its
         * export without a word is left out the same way instead of being reported as untranslated. */
        ctx.platformExport = !isExt && !!opts.platformExport;
        ctx.onVendorVersion = opts.onVendorVersion;
        ctx.onOmittedVendorArchive = opts.onOmittedVendorArchive;
        groups.forEach(function (g) {
            var kind = KIND[g.cls];
            g.ids.forEach(function (id) {
                if (typeof id !== 'string') return;
                objects.push({ id: id, cls: g.cls, kind: kind });
                if (kind === 'StyleItem') styleItemOrder.set(id, styleItemOrder.size);
            });
        });
        ctx.styleItemOrder = styleItemOrder;
        /* opts.objectIds(objects) → Set: a reader of a few objects asks for them alone; what they say of the others stays unnamed */
        if (opts.objectIds) {
            var asked = opts.objectIds(objects);
            objects = objects.filter(function (o) { return asked.has(o.id); });
        }
        return { ctx: ctx, objects: objects, groups: groups };
    }).then(function (st) {
        var ctx = st.ctx;
        if (opts.requireComplete && !opts.only && !opts.noRoot) {
            var rootRecord = recordOf(cfg, null, false);
            var roles = rootRecord && rulesOf(ctx.fmt, 'Configuration', rootRecord.sig, !ctx.ext, ctx.profile)?.props.DefaultRoles;
            if ((roles?.conv === 'unknown' || roles?.conv === 'mdrefSingle' && !UUID.test(at(rootRecord, roles.path))) && (!ctx.ext || present(roles, rootRecord))) {
                notes.push('Configuration: не переведены свойства DefaultRoles');
                return st;
            }
            // The configuration root names every metadata class before any member stream is needed.
            for (var o of st.objects) {
                var reason = unsupportedObject(o, ctx.profile);
                if (reason) { notes.push(reason); return st; }
            }
        }
        /* the names of a sibling worker: workers of a page share one memory, and
         * the trees of pass 1 are a gigabyte */
        if (opts.prepared) {
            PREPARED.forEach(function (k) { if (opts.prepared[k]) ctx[k] = opts.prepared[k]; });
            ctx.parentCompatibilityMode = opts.prepared.parentCompatibilityMode;
            st.objects = opts.prepared.objects;
            return st;
        }
        function members(o, t, full) {
            // Configuration.xml alone names the objects and nothing of them
            if (opts.headsOnly) return;
            var PDk = (R.predef || {})[o.kind];
            return indexMembers(ctx, o.kind, t, full, load, tree).then(function () {
                if (PDk) return tree(o.id + PDk.suffix).then(function (pt) { if (pt) indexPredefined(ctx, o.kind, full, pt); });
            });
        }
        /* pass 1: names and generated types of everything; for a tree that opens at
         * once the heads alone first, Configuration.xml, then the members */
        return each(st.objects, function (o) {
            return tree(o.id).then(function (t) {
                if (!t || !o.kind) return;
                o.tree = null;
                var rec = recordOf(t, o.id, false);
                if (!rec) return;
                rec.kind = o.kind;
                o.name = rec.name;
                o.belong = rec.nb ? rec.nb[5] : undefined;
                var full = o.kind + '.' + rec.name;
                ctx.names[o.id] = full;
                // A constants set reads flagged constants unless the form overrides them.
                if (o.kind === 'Constant' && Array.isArray(t[1])) {
                    var body = t[1];
                    var pattern = body[1]?.[1]?.[2];
                    var storage = Array.isArray(pattern) && pattern.slice(1).some(function (value) {
                        return Array.isArray(value) && value[1] === 'e199ca70-93cf-46ce-a54b-6edc88c3a296';
                    });
                    if (storage && pattern.length === 2) (ctx.constantsValueStorage ||= {})[o.id] = true;
                    // The earliest value layout uses the platform's implicit default.
                    var legacyDefault = body[0] === '11' && body.length === 11 &&
                        (body[7] === '1' || /^11\/11>2[45]\//.test(rec.sig));
                    var currentDefault = (body[0] === '14' || body[0] === '16') && body[11] === '1';
                    if ((legacyDefault || currentDefault) && UUID.test(String(body[10]))) {
                        (ctx.constantsUseAlways ||= {})[o.id] = storage ? 'storage' : 'value';
                    }
                }
                index(ctx, o.kind, rec, full, null);
                /* an object without standard commands: a command interface can only name such a command by its cells */
                var RS = rulesOf(ctx.fmt, o.kind, rec.sig, !ctx.ext, ctx.profile), us = RS && RS.props.UseStandardCommands;
                if (o.kind === 'CommonAttribute') indexCommonAttribute(ctx, rec, RS);
                if (us && property('UseStandardCommands', us, rec, ctx) === '<UseStandardCommands>false</UseStandardCommands>') (ctx.noStdCommands ||= {})[o.id] = 1;
                if (!ctx.ext && o.kind === 'DataProcessor' && RS?.props.DefaultForm?.path && RS.props.AuxiliaryForm?.path &&
                    at(rec, RS.props.DefaultForm.path) === NIL && at(rec, RS.props.AuxiliaryForm.path) === NIL) {
                    // Both form references are explicitly empty, so the command interface keeps the binary reference.
                    (ctx.noProcessorOpenCommand ||= {})[o.id] = true;
                }
                var wm = RS && o.kind === 'InformationRegister' && RS.props.WriteMode;
                if (wm && property('WriteMode', wm, rec, ctx) === '<WriteMode>RecorderSubordinate</WriteMode>') (ctx.recorderOnly ||= {})[o.id] = 1;
                /* a register of information: periodic or not (a non-periodic one has no Period), and without a recorder no Recorder, LineNumber, Active */
                var ip = RS && o.kind === 'InformationRegister' && RS.props.InformationRegisterPeriodicity;
                if (ip && (!ctx.ext || S(at(rec, '@belong')) === '0')) {
                    var pd = property('InformationRegisterPeriodicity', ip, rec, ctx), pm = pd && />([^<]+)</.exec(pd);
                    if (pm) {
                        (ctx.periodic ||= {})[o.id] = pm[1] !== 'Nonperiodical';
                        if (pm[1] === 'Nonperiodical') ((ctx.tableLacks ||= {})[full] ||= {}).Period = 1;
                        if (pm[1] === 'RecorderPosition' && ctx.recorderOnly?.[o.id]) (ctx.recorderPosition ||= Object.create(null))[full] = true;
                    }
                    if (wm && !(ctx.recorderOnly || {})[o.id]) { var lk = ((ctx.tableLacks ||= {})[full] ||= {}); lk.Recorder = lk.LineNumber = lk.Active = 1; }
                }
                var rt = RS && o.kind === 'AccumulationRegister' && RS.props.RegisterType;
                if (rt && (!ctx.ext || S(at(rec, '@belong')) === '0') &&
                    property('RegisterType', rt, rec, ctx) === '<RegisterType>Turnovers</RegisterType>') {
                    ((ctx.tableLacks ||= {})[full] ||= {}).RecordType = 1;
                }
                /* what it is based on and whose it is: named by other objects' heads, read once all are known (a form's commands CreateBasedOn, OpenByValue) */
                if (RS && (RS.props.BasedOn || RS.props.Owners)) (ctx.refChecks ||= []).push([o.id, RS, rec]);
                /* the standard attributes its properties switch off: the descriptor lists them all the same */
                if (RS && (o.kind === 'Catalog' || o.kind === 'ChartOfCharacteristicTypes') && (!ctx.ext || S(at(rec, '@belong')) === '0')) {
                    var pv = function (tag) { var q = RS.props[tag], s = q && property(tag, q, rec, ctx), m = s && />([^<]*)</.exec(s); return m ? m[1] : undefined; };
                    var lacks = {}, hier = pv('Hierarchical'), ht = pv('HierarchyType');
                    if (hier === 'false') lacks.Parent = lacks.IsFolder = 1;
                    /* an extension's own hierarchical table: its hierarchy is known to the extension's forms */
                    else if (ctx.ext && hier === 'true') (ctx.ownHierarchical ||= {})[o.id] = 1;
                    if (ht === 'HierarchyOfItems') lacks.IsFolder = 1;
                    if (pv('CodeLength') === '0') lacks.Code = 1;
                    if (pv('DescriptionLength') === '0') lacks.Description = 1;
                    /* owners are named by other objects' heads: checked once all are read */
                    if (o.kind === 'Catalog' && RS.props.Owners) (ctx.ownerChecks ||= []).push([full, RS.props.Owners, rec]);
                    (ctx.tableLacks ||= {})[full] = lacks;
                }
                if (RS && o.kind === 'Document' && RS.props.Posting) {
                    var posting = property('Posting', RS.props.Posting, rec, ctx);
                    // A supplied main attribute uses this type cache, even for a borrowed object.
                    if (posting === '<Posting>Allow</Posting>' || posting === '<Posting>Deny</Posting>') (ctx.cachedDocumentPosting ||= {})[full] = posting === '<Posting>Allow</Posting>';
                    // The cache does not grant fields to the extension's metadata namespace.
                    if (RS.props.Posting.conv !== 'const' && (!ctx.ext || S(at(rec, '@belong')) === '0') && posting === '<Posting>Deny</Posting>') ((ctx.tableLacks ||= {})[full] ||= {}).Posted = 1;
                }
                var numberLength = o.kind === 'Document' && RS?.props.NumberLength;
                if (numberLength && (!ctx.ext || S(at(rec, '@belong')) === '0') &&
                    property('NumberLength', numberLength, rec, ctx) === '<NumberLength>0</NumberLength>') {
                    ((ctx.tableLacks ||= {})[full] ||= {}).Number = 1;
                }
                if (o.kind === 'DocumentJournal' && RS?.props.RegisteredDocuments && (!ctx.ext || o.belong === '0')) {
                    var documents = mdrefIds(at(rec, RS.props.RegisteredDocuments.path));
                    if (documents?.length) (ctx.journalDocuments ||= {})[o.id] = documents;
                }
                if (!split) return members(o, t, full);
            });
        /* heads are small: many at once make few requests */
        }, width > 1 ? width * 32 : 1).then(function () {
            (ctx.ownerChecks || []).forEach(function (c) { if (!/<xr:Item/.test(property('Owners', c[1], c[2], ctx) || '')) ((ctx.tableLacks ||= {})[c[0]] ||= {}).Owner = 1; });
            delete ctx.ownerChecks;
            (ctx.refChecks || []).forEach(function (c) {
                var items = function (tag) { var x = c[1].props[tag] ? property(tag, c[1].props[tag], c[2], ctx) : null; return x == null ? null : (String(x).match(/<xr:Item[^>]*>[^<]+</g) || []).map(function (i) { return i.replace(/^.*>/, '').replace(/<$/, ''); }); };
                var b = items('BasedOn'), w = items('Owners');
                if (b) (ctx.basedOn ||= {})[c[0]] = b.length > 0;
                /* an adopted catalog leaves its owners to the base: unknown, not none (Клиента: БанковскиеСчетаКонтрагентов.OpenByValue) */
                if (w && !(ctx.ext && !w.length && S(at(c[2], '@belong')) === '1')) (ctx.owners ||= {})[c[0]] = w;
            });
            delete ctx.refChecks;
            Object.keys(ctx.commonAttributes || {}).forEach(function (field) {
                var attr = ctx.commonAttributes[field], uses = Object.create(null);
                Object.keys(attr.objects).forEach(function (id) {
                    if (ctx.names[id]) uses[ctx.names[id]] = attr.objects[id];
                });
                attr.objects = uses;
            });
            if (!split) return;
            rootProps(ctx);
            return configurationFiles(ctx, st, cfg, rootId, isExt, tree, load, files, notes, 'head').then(flush).then(function () {
                return opts.onRoot(st.objects.filter(function (o) { return o.name; }).map(keyOf).concat([ROOT_EXT]));
            }).then(function () {
                var memberKinds = new Set(Object.keys(R.predef || {}));
                Object.keys(R.memberTags || {}).forEach(function (kind) {
                    if (Object.keys(R.memberTags[kind]).length) memberKinds.add(kind);
                });
                return each(st.objects.filter(function (o) { return o.name && memberKinds.has(o.kind); }), function (o) {
                    return tree(o.id).then(function (t) { if (t) return members(o, t, ctx.names[o.id]); });
                }, width * 32);
            });
        }).then(function () {
            /* what the forms ask of a member, and the members' trees go */
            ctx.refKinds = {}; ctx.refTypes = {};
            var definedTargets = {}, queryReferences = new Map();
            Object.keys(ctx.memberRecs || {}).forEach(function (id) {
                var mr = ctx.memberRecs[id], Rk = rulesOf(ctx.fmt, mr.kind, mr.sig);
                var tx = Rk && Rk.props.Type ? property('Type', Rk.props.Type, mr, ctx) : null;
                // These member kinds omit password-mode fields from dynamic lists.
                var mask = Rk?.props.PasswordMode;
                if (mask && /^(?:Catalog\/Attribute|InformationRegister\/(?:Attribute|Resource))$/.test(mr.kind) &&
                    property('PasswordMode', mask, mr, ctx) === '<PasswordMode>true</PasswordMode>') {
                    var name = ctx.names[id]?.split('.');
                    if (name?.length === 4) {
                        var field = (name[0] + '.' + name[1] + '.' + name[3]).toLowerCase();
                        (ctx.maskedListFields ||= Object.create(null))[field] = true;
                    }
                }
                // An extension knows the reference targets of its members only beside its parent.
                var targets = (!ctx.ext || ctx.withParent) && closedReferenceTargets(tx);
                if (targets) queryReferences.set(id, targets);
                var ts = tx ? tx.match(/cfg:(\w+)Ref\.[^<]+/g) : null;
                if (ts && ts.length === 1) { ctx.refKinds[id] = ts[0].replace(/^cfg:(\w+)Ref\..*$/, '$1'); ctx.refTypes[id] = ts[0].slice(4); }
                /* a member of one defined type: its reference, once the defined types are read (АТ: Товары.Номенклатура of НоменклатураБЭД) */
                else if (!ts && tx && (tx.match(/<v8:TypeSet>/g) || []).length === 1 && !/<v8:Type>/.test(tx)) {
                    var dm = /<v8:TypeSet>cfg:(DefinedType\.[^<]+)<\/v8:TypeSet>/.exec(tx);
                    if (dm) (ctx.memberDefined ||= {})[id] = dm[1];
                }
                var recordSet = tx && /^<Type>\s*<v8:Type>(cfg:(?:Accounting|Accumulation|Calculation|Information)RegisterRecordSet\.[^<]+)<\/v8:Type>\s*<\/Type>$/.exec(tx);
                if (recordSet) (ctx.recordSetTypes ||= {})[id] = recordSet[1];
                var metadataType = tx && /^<Type>\s*<v8:Type>(v8:(?:StandardBeginningDate|StandardPeriod|ValueListType))<\/v8:Type>\s*<\/Type>$/.exec(tx);
                if (metadataType) (ctx.metadataMemberTypes ||= {})[id] = metadataType[1];
                /* of the one type of a settings composer: a form's path goes on through the composer's own steps */
                if (tx && (tx.match(/<v8:Type[ >]/g) || []).length === 1 && /dcsset:SettingsComposer</.test(tx)) (ctx.composers ||= {})[id] = 1;
                /* a register's leading dimension */
                if (/\/Dimension$/.test(mr.kind) && Rk && Rk.props.Master && property('Master', Rk.props.Master, mr, ctx) === '<Master>true</Master>') (ctx.masters ||= {})[id] = 1;
                /* a journal's column whose references {0, 0} name no document's attribute: no type here (an extension's adopted column) */
                var colRec = mr.kind === 'DocumentJournal/Column' && Array.isArray(mr.root) && mr.root[0];
                if (Array.isArray(colRec) && Array.isArray(colRec[2]) && colRec[2][0] === '0') (ctx.untypedColumns ||= {})[id] = 1;
            });
            delete ctx.memberRecs;
            ctx.definedRefs = {};
            Object.keys(ctx.definedRecs || {}).forEach(function (full) {
                var dr = ctx.definedRecs[full], Rd = rulesOf(ctx.fmt, 'DefinedType', dr.sig);
                var tx = Rd ? property('Type', Rd.props.Type, dr, ctx) : null, ts = tx ? tx.match(/cfg:\w+Ref\.[^<]+/g) : null;
                if (ts) ctx.definedRefs[full] = ts.map(function (x) { return x.slice(4); });
                var targets = (!ctx.ext || ctx.withParent) && closedReferenceTargets(tx);
                if (targets) definedTargets[full] = targets;
                /* a defined type borrowed without its type: its members have none here (Клиента: ОснованиеСчетФактураВыданный) */
                if (Rd && !/<v8:Type(?:Set)?>/.test(tx || '')) (ctx.untypedDefined ||= {})[full] = 1;
            });
            delete ctx.definedRecs;
            Object.keys(ctx.memberDefined || {}).forEach(function (id) {
                if ((ctx.untypedDefined || {})[ctx.memberDefined[id]]) (ctx.untypedMembers ||= {})[id] = 1;
                var dr = ctx.definedRefs[ctx.memberDefined[id]];
                if (dr && dr.length === 1) { ctx.refKinds[id] = dr[0].replace(/^(\w+)Ref\..*$/, '$1'); ctx.refTypes[id] = dr[0]; }
                var targets = definedTargets[ctx.memberDefined[id]];
                if (targets) queryReferences.set(id, targets);
            });
            ctx.queryReferenceMembers = Object.create(null);
            queryReferences.forEach(function (targets, id) {
                var name = /^([^.]+\.[^.]+(?:\.TabularSection\.[^.]+)?)\.(?:Attribute|Dimension|Resource)\.([^.]+)$/.exec(ctx.names[id] || '');
                if (name) ctx.queryReferenceMembers[(name[1] + '.' + name[2]).toLowerCase()] = targets;
            });
            delete ctx.memberDefined; delete ctx.untypedDefined;
            if (opts.parentPrepared || !opts.prepareParent) return opts.parentPrepared;
            var formNames = new Set();
            for (var id of Object.keys(ctx.names)) {
                if (isConfigurationFormName(ctx.names[id]) && source.has(id + '.0')) formNames.add(ctx.names[id]);
            }
            return opts.prepareParent(ctx.profile, formNames);
        }).then(function (parentPrepared) {
            if (parentPrepared) {
                var mode = parentPrepared.compatibilityMode;
                ctx.parentCompatibilityMode = mode;
                ctx.parentUsesModernGroupBehavior = mode === null || mode >= 80320;
            }
            /* an extension unpacked beside its parent configuration: the parent's names, predefined items and reference types where
             * the extension has none of its own (the export from a base that holds the parent names them so: конфигурация Б's common pictures) */
            if (parentPrepared) ['names', 'predefined', 'types', 'refKinds', 'refTypes', 'recordSetTypes', 'metadataMemberTypes', 'definedRefs'].forEach(function (k) {
                var from = parentPrepared[k]; if (!from) return;
                var to = ctx[k] || (ctx[k] = {});
                // A parent name shared by the extension would bind to its local ID when rebuilt.
                var ownNames = ctx.ext && (k === 'names' || k === 'predefined' || k === 'types') ? new Set(Object.values(to)) : null;
                Object.keys(from).forEach(function (id) {
                    if (to[id] !== undefined) return;
                    to[id] = from[id];
                    if (ownNames?.has(from[id])) (ctx.shadowedDesignReferenceIds ||= Object.create(null))[id] = true;
                    if (k === 'names') (ctx.parentNames ||= {})[id] = true;
                    if (k === 'types') (ctx.parentTypes ||= {})[id] = true;
                });
            });
            if (parentPrepared && parentPrepared.predefinedBy) Object.keys(parentPrepared.predefinedBy).forEach(function (id) {
                var owners = ctx.predefinedBy || (ctx.predefinedBy = {});
                owners[id] = Object.assign({}, parentPrepared.predefinedBy[id], owners[id]);
            });
            if (parentPrepared && parentPrepared.formTableSources) ctx.parentFormTables = parentPrepared.formTableSources;
            if (parentPrepared && parentPrepared.formMainTypes) ctx.parentFormMainTypes = parentPrepared.formMainTypes;
            if (parentPrepared && parentPrepared.formMainNames) ctx.parentFormMainNames = parentPrepared.formMainNames;
            if (parentPrepared && parentPrepared.formCommands) ctx.parentFormCommands = parentPrepared.formCommands;
            if (parentPrepared && parentPrepared.formCommandRecords) ctx.parentFormCommandRecords = parentPrepared.formCommandRecords;
            if (parentPrepared && parentPrepared.formParameterRecords) ctx.parentFormParameterRecords = parentPrepared.formParameterRecords;
            if (parentPrepared && parentPrepared.formAttributeNames) ctx.parentFormAttributeNames = parentPrepared.formAttributeNames;
            if (parentPrepared && parentPrepared.formAttributeTypes) ctx.parentFormAttributeTypes = parentPrepared.formAttributeTypes;
            if (parentPrepared && parentPrepared.formAttributeMembers) ctx.parentFormAttributeMembers = parentPrepared.formAttributeMembers;
            if (parentPrepared && parentPrepared.objects) {
                ctx.parentDocumentPosting = {};
                parentPrepared.objects.forEach(function (object) {
                    if (object.kind !== 'Document') return;
                    var name = 'Document.' + object.name;
                    ctx.parentDocumentPosting[name] = !(parentPrepared.tableLacks && parentPrepared.tableLacks[name] && parentPrepared.tableLacks[name].Posted);
                });
            }
            // A compact parent index, read one form at a time while its source is open; only an
            // extension's export asks for it (opts.formIndex false: the index shared by workers).
            var formSources = opts.onPrepared && !isExt && opts.formIndex !== false
                ? configurationFormIndex(source, ctx.names, ctx.types, width, ctx.tableLacks, opts.formProjectionRecords, opts.formNames)
                    .then(function (index) { Object.assign(ctx, index); })
                : Promise.resolve();
            return formSources.then(function () {
                if (opts.onPrepared) {
                    if (!isExt && !ctx.rootId) rootProps(ctx);
                    var out = { objects: st.objects.map(function (o) { return { id: o.id, cls: o.cls, kind: o.kind, name: o.name, belong: o.belong, key: keyOf(o) }; }) };
                    if (isExt) out.parentCompatibilityMode = ctx.parentCompatibilityMode;
                    else {
                        out.compatibilityMode = ctx.mainCompatibilityMode ?? null;
                        if (ctx.configPropertiesId) out.configuration = { propertiesId: ctx.configPropertiesId, name: ctx.names[ctx.rootId] };
                        if (ctx.scriptVariant) out.scriptVariant = ctx.scriptVariant;
                    }
                    PREPARED.forEach(function (k) { out[k] = ctx[k]; });
                    opts.onPrepared(out);
                }
                return st;
            });
        });
    }).then(function (st) {
        var ctx = st.ctx;
        if (opts.requireComplete && notes.length) return unpacked(ctx);
        /* opts.onUnnamed(id): an id asked of the index and not found there, which a reader of a few objects needs to know */
        if (opts.onUnnamed) PREPARED.forEach(function (k) {
            if (!ctx[k] || typeof ctx[k] !== 'object' || ctx[k] instanceof Map) return;
            ctx[k] = new Proxy(ctx[k], { get: function (map, id) {
                var value = map[id];
                if (value === undefined && typeof id === 'string') opts.onUnnamed(id, k);
                return value;
            } });
        });
        ctx.metadataOnly = opts.metadataOnly;
        ctx.headsOnly = opts.headsOnly;
        ctx.onProjectedFormValue = isExt ? opts.onProjectedFormValue : undefined;
        ctx.onProjectedDesignReference = isExt ? opts.onProjectedDesignReference : undefined;
        ctx.onLegacyCommonModule = !isExt && opts.onLegacyCommonModule;
        ctx.onCfLegacyReport = isExt ? undefined : opts.onCfLegacyReport;
        ctx.onCfLegacyForm = isExt ? undefined : opts.onCfLegacyForm;
        ctx.onCfFormSettings = isExt ? undefined : opts.onCfFormSettings;
        ctx.onCfFormLayout = isExt ? undefined : opts.onCfFormLayout;
        ctx.onCfObjectLayout = isExt ? undefined : opts.onCfObjectLayout;
        ctx.onCfTemplateLayout = isExt ? undefined : opts.onCfTemplateLayout;
        ctx.onCfHelpLayout = isExt ? undefined : opts.onCfHelpLayout;
        ctx.onCfAggregateLayout = isExt ? undefined : opts.onCfAggregateLayout;
        ctx.onCfReferenceOrder = isExt ? undefined : opts.onCfReferenceOrder;
        ctx.onCfCatalogPredefinedLayout = isExt ? undefined : opts.onCfCatalogPredefinedLayout;
        ctx.onCfCharacteristicPredefinedLayout = isExt ? undefined : opts.onCfCharacteristicPredefinedLayout;
        ctx.onCfRegisterResource = isExt ? undefined : opts.onCfRegisterResource;
        ctx.onCfRoleLayout = isExt ? undefined : opts.onCfRoleLayout;
        ctx.onCfLegacyStyleLayout = isExt ? undefined : opts.onCfLegacyStyleLayout;
        ctx.onCfModuleLayout = isExt ? undefined : opts.onModuleLayout;
        ctx.onLegacyCommonPicture = !isExt && opts.onLegacyCommonPicture;
        ctx.onLegacyCommandGroup = !isExt && opts.onLegacyCommandGroup;
        ctx.onZeroCommandGroupVersion = !isExt && opts.onZeroCommandGroupVersion;
        ctx.onZeroHelpVersion = !isExt && opts.onZeroHelpVersion;
        ctx.onLegacyStyleItem = !isExt && opts.onLegacyStyleItem;
        ctx.detachShadowedColumns = isExt && opts.detachShadowedColumns;
        ctx.preserveOwnedRoleDenials = isExt && opts.requireComplete && !opts.platformRoleXml;
        ctx.materializeSpreadsheetCharts = !isExt && (opts.requireComplete || opts.materializeSpreadsheetCharts);
        ctx.platformLanguage = !isExt && opts.platformLanguage;
        ctx.hasElement = source.has && function (name) { return source.has(name); };
        ctx.onLineNumberRights = !isExt && opts.onLineNumberRights;
        ctx.onUnresolvedRoleRights = (!isExt || ctx.parentNames) && opts.onUnresolvedRoleRights;
        ctx.onUnresolvedExchangeContent = !isExt && opts.onUnresolvedExchangeContent;
        ctx.onExtensionExchangeChanges = isExt && opts.onExtensionExchangeChanges;
        ctx.onDetachedFormFields = !isExt && opts.onDetachedFormFields;
        ctx.onWsdlNamespaceLayout = opts.onWsdlNamespaceLayout;
        ctx.onDcsPictureCollisions = opts.onDcsPictureCollisions;
        ctx.onPredefinedCodeLength = !isExt && opts.onPredefinedCodeLength;
        rootProps(ctx);
        if (opts.onMaterializer) {
            var byKey = new Map();
            st.objects.filter(function (o) { return o.kind && o.name; }).forEach(function (o) {
                var key = keyOf(o).toLowerCase();
                byKey.set(key, byKey.has(key) ? null : o);
            });
            opts.onMaterializer(async function (key, write, metadataOnly) {
                var output = {}, warnings = [], scope = Object.create(ctx);
                scope.metadataOnly = metadataOnly;
                if (key === ROOT_EXT.toLowerCase()) {
                    await configurationFiles(scope, st, cfg, rootId, isExt, tree, load, output, warnings, 'rest');
                } else {
                    var object = byKey.get(key);
                    if (!object) return null;
                    await objectFiles(scope, object, tree, load, output, warnings);
                }
                for (var name of Object.keys(output)) await write(name, textBreaks(output[name]));
                return warnings;
            });
        }
        var done = 0;
        function failed() { return opts.requireComplete && notes.length > 0; }
        /* pass 2: the files */
        function one(o) {
            if (failed()) return;
            if (opts.onProgress) opts.onProgress(++done, st.objects.length);
            var reason = unsupportedObject(o, ctx.profile);
            if (reason) { notes.push(reason); return; }
            if (!o.name) { notes.push('Не найден блок имени объекта ' + o.kind + ' (' + o.id + ')'); return; }
            /* a check of one kind: the names of all, the files of some */
            if (opts.only && !opts.only(o.kind, o.name, o)) return;
            /* the current object is its own: others are in flight */
            var scope = Object.create(ctx);
            scope.typeDescriptorsOnly = opts.metadataOnly && opts.typeDescriptorsOnly;
            return objectFiles(scope, o, tree, load, files, notes).then(function () {
                if (failed()) return;
                return Promise.resolve(flush()).then(function () { if (opts.onObject) opts.onObject(keyOf(o)); });
            });
        }
        /* opts.claim() → the index of the next object, negative at the end: several
         * workers share the objects, each with all the names of pass 1 */
        var claimed = function step() {
            if (failed()) return Promise.resolve();
            return opts.claim(st.objects.length).then(function (i) {
                if (i < 0 || i >= st.objects.length) return;
                return Promise.resolve(one(st.objects[i])).then(step);
            });
        };
        var rootFiles = function (part) {
            if (opts.noRoot) return;
            return configurationFiles(ctx, st, cfg, rootId, isExt, tree, load, files, notes, part).then(flush);
        };
        /* with workers the rest of the configuration's own files go first, from the
         * one that wrote Configuration.xml, the objects follow behind the open tree */
        var preflight = opts.requireComplete && !opts.only && !opts.noRoot;
        function serialFiles() {
            if (!opts.requireComplete) return each(st.objects, one).then(rootFiles);
            // Check rights before exporting larger metadata objects.
            var roles = st.objects.filter(function (o) { return o.kind === 'Role'; });
            var others = st.objects.filter(function (o) { return o.kind !== 'Role'; });
            return each(roles, one).then(function () {
                if (!failed()) return each(others, one);
            }).then(function () {
                if (!failed()) return rootFiles();
            });
        }
        return (preflight ? versionIndex(st) : Promise.resolve()).then(function (indexXml) {
            if (preflight) {
                if (!indexXml && !notes.length) notes.push('ConfigDumpInfo.xml: не удалось восстановить индекс версий.');
                if (notes.length) return;
            }
            return (opts.claim ? (opts.noRoot ? Promise.resolve() : rootFiles(split ? 'rest' : null).then(function () {
                if (!split) return opts.onRoot && opts.onRoot();
                if (opts.onObject) opts.onObject(ROOT_EXT);
            })).then(function () { return lanes(claimed); })
                : serialFiles()).then(function () {
                if (failed()) return;
                return preflight ? indexXml : versionIndex(st);
            }).then(function (xml) {
                if (failed()) return;
                if (xml) files['ConfigDumpInfo.xml'] = xml;
                return flush();
            });
        }).then(function () { return unpacked(ctx); });
    });
}

/* names and types of a record by its InternalInfo template */
function index(ctx, kind, rec, full, owner) {
    var Rk = rulesOf(ctx.fmt, kind, rec.sig);
    if (!ctx.ext && kind === 'Table' && Rk?.props.TableDataType &&
        property('TableDataType', Rk.props.TableDataType, rec, ctx) === '<TableDataType>ObjectData</TableDataType>') {
        (ctx.externalObjectTables ||= {})[full] = true;
    }
    if (Rk && kind === 'DefinedType' && Rk.props && Rk.props.Type && String(property('Type', Rk.props.Type, rec, ctx)).indexOf('xs:string') >= 0) (ctx.stringSets = ctx.stringSets || {})[full] = 1;
    /* its types are read once all names are known (with the members' types): what a path after it means */
    if (Rk && kind === 'DefinedType' && Rk.props && Rk.props.Type) (ctx.definedRecs = ctx.definedRecs || {})[full] = rec;
    if (!Rk || !Rk.internal || Rk.internal === '-') return;
    var t = internalLines(Rk.internal, rec, owner, kind);
    if (!t) return;
    var lines = t.split(NL);
    for (var i = 0; i < lines.length; i++) {
        var m = externalRecordType(ctx, lines[i]).match(/<xr:GeneratedType name="([^"]+)" category="([^"]+)">/);
        if (!m) continue;
        var tid = (lines[i + 1].match(/<xr:TypeId>([^<]+)/) || [])[1];
        if (tid) ctx.types[tid] = m[1];
    }
}

/* the members of an object: inline records in its groups and members in
 * streams of their own, by the learned group classes of the kind's tags */
function memberGroups(ctx, kind, sig) {
    var Rk = rulesOf(ctx.fmt, kind, sig);
    return (Rk && Rk.children) || [];
}
function indexMembers(ctx, kind, t, full, load, tree) {
    function indexName(id, name, tag) {
        var previous = ctx.names[id];
        // Inlined members of distinct objects can share a UUID. The dump index includes each qualified name.
        if (previous && previous !== name) (ctx.duplicateMemberNames ||= new Map()).set(previous, id);
        ctx.names[id] = name;
        if (kind === 'Task' && tag === 'AddressingAttribute') {
            var addressing = (ctx.taskAddressing ||= new Map());
            if (!addressing.has(full)) addressing.set(full, []);
            addressing.get(full).push(name);
        }
    }
    var list = [];
    (function walk(v, d) {
        if (!Array.isArray(v) || d > 6) return;
        v.forEach(function (y) { if (isGroup(y)) list.push(y); else walk(y, d + 1); });
    })(t, 0);
    var tags = rules().memberTags[kind] || {};
    return list.reduce(function (p, g) {
        var tag = tags[g[0]];
        if (!tag) return p;
        return g.slice(2).reduce(function (q, item) {
            return q.then(function () {
                if (typeof item === 'string') return tree(item).then(function (mt) {
                    if (!mt) return;
                    var mr = recordOf(mt, item, false);
                    if (mr) indexName(item, full + '.' + tag + '.' + mr.name, tag);
                    if (mr && kind === 'Subsystem') return indexMembers(ctx, kind, mt, ctx.names[item], load, tree);
                    if (mr && (tag === 'Recalculation' || tag === 'Table' || tag === 'Cube' || tag === 'DimensionTable')) {
                        var owner = tag === 'DimensionTable' ? full.split('.').filter(function (_, i) { return i === 1 || i === 3; }).join('.') : full.split('.').pop();
                        index(ctx, tag, mr, ctx.names[item], owner);
                        return indexMembers(ctx, tag, mt, ctx.names[item], load, tree);
                    }
                });
                var hp = headPath(item, null);
                if (!hp) return;
                var mid = hp[hp.length - 1][1][2], mname = hp[hp.length - 1][2].s, mfull = full + '.' + tag + '.' + mname;
                indexName(mid, mfull, tag);
                var mrec = recordOf(item, mid, false);
                if (mrec) { mrec.root = item; mrec.kind = kind + '/' + tag; (ctx.memberRecs ||= {})[mid] = mrec; index(ctx, kind + '/' + tag, mrec, mfull, full.split('.').pop()); }
                /* members of a member: a tabular section's attributes */
                (function walk(v, d) {
                    if (!Array.isArray(v) || d > 6) return;
                    v.forEach(function (y) {
                        if (isGroup(y)) {
                            var sub = (rules().memberTags[kind + '/' + tag] || {})[y[0]];
                            if (sub) y.slice(2).forEach(function (z) {
                                var h = Array.isArray(z) && headPath(z, null);
                                if (!h) return;
                                var sid = h[h.length - 1][1][2];
                                indexName(sid, mfull + '.' + sub + '.' + h[h.length - 1][2].s);
                                /* its type for the forms: a tabular section's attribute of a reference type */
                                var srec = recordOf(z, sid, false);
                                if (srec) { srec.kind = kind + '/' + sub; (ctx.memberRecs ||= {})[sid] = srec; }
                            });
                        } else walk(y, d + 1);
                    });
                })(item, 0);
            });
        }, p);
    }, Promise.resolve());
}

/* every file of an object */
/* The older command-group descriptor uses a five-cell name block. The
 * platform regenerates a zero version stamp from the serialized descriptor. */
function legacyCommandGroupRecord(rec, id) {
    var header = ['3', '0', ['0'], { s: '' }, '-1', '-1', '1', '0'];
    var name = ['0', ['0', '0', id]].concat(rec.nb.slice(2, 5));
    return ['1', ['3', header].concat(rec.root[1].slice(2, 6), [name]), '0'];
}

function recordLegacyForm(ctx, rec, id) {
    var body = formDescriptorBody(rec);
    if (body?.[0] === '13' && body.length === 5) ctx.onCfLegacyForm(id);
}

function descriptorScope(ctx, id) {
    if (!ctx.onProjectedDesignReference) return ctx;
    return Object.assign(Object.create(ctx), { projectDesignReference: function (ref) {
        ctx.onProjectedDesignReference(id, ref);
    } });
}

function objectFiles(ctx, o, tree, load, files, notes) {
    var R = rules();
    var dir = R.dirs[o.kind];
    if (!dir && !o.base) { notes.push('Нет каталога для вида ' + o.kind); return Promise.resolve(); }
    var base = o.base || dir + '/' + o.name;
    ctx.me = ctx.names[o.id];
    return tree(o.id).then(function (t) {
        var rec = recordOf(t, o.id, false);
        ctx.onCfObjectLayout?.(o.id, o.kind, t, ctx.profile);
        if (o.kind === 'Report' && rec.sig === '19/18>0/2') ctx.onCfLegacyReport?.(o.id);
        if (o.kind === 'CommonForm' && ctx.onCfLegacyForm) recordLegacyForm(ctx, rec, o.id);
        var Rk = rulesOf(ctx.fmt, o.kind, rec.sig);
        var tags = R.memberTags[o.kind] || {};
        ctx.cur = { kind: o.kind, full: ctx.names[o.id] };
        var descCtx = descriptorScope(ctx, o.id);
        var children = [], fileMembers = [];
        var byTag = {};
        /* the members of the object's groups, by tag */
        (function walk(v, d) {
            if (!Array.isArray(v) || d > 6) return;
            v.forEach(function (y) {
                if (isGroup(y)) { var tag = tags[y[0]]; if (tag) y.slice(2).forEach(function (it) { (byTag[tag] ||= []).push(it); }); }
                else walk(y, d + 1);
            });
        })(t, 0);
        var order = childOrder(o.kind, (Rk && Rk.children) || [], Object.keys(byTag));
        var jobs = [];
        order.forEach(function (tag) {
            (byTag[tag] || []).forEach(function (it) {
                if (typeof it === 'string') {
                    /* a member in its own stream: its name in ChildObjects, its files apart */
                    jobs.push(tree(it).then(function (mt) {
                        if (!mt) return null;
                        var mr = recordOf(mt, it, false);
                        if (!mr) return null;
                        ctx.onCfObjectLayout?.(it, tag, mt, ctx.profile);
                        if (tag === 'Form' && ctx.onCfLegacyForm) recordLegacyForm(ctx, mr, it);
                        fileMembers.push({ tag: tag, id: it, rec: mr });
                        if (!ctx.typeDescriptorsOnly) return { tag: tag, line: '<' + tag + '>' + esc(mr.name) + '</' + tag + '>' };
                    }));
                } else {
                    var hp = headPath(it, null);
                    if (!hp) return;
                    var mid = hp[hp.length - 1][1][2];
                    var mrec = recordOf(it, mid, false);
                    mrec.root = it;
                    mrec.ownerRecord = rec;
                    if (ctx.onCfRegisterResource && o.kind === 'InformationRegister' && tag === 'Resource' &&
                        mrec.sig === '8/7>27/23>2/3' && mrec.nb[0] === '3' && mrec.nb.length === 9 && mrec.nb[8] === '0' &&
                        JSON.stringify(it[0].slice(5)) === JSON.stringify(['0', ['1', NIL]]) &&
                        Array.isArray(it[0][1][14]) && it[0][1][14][0] === '5006') ctx.onCfRegisterResource(o.id, mid);
                    jobs.push(Promise.resolve({ tag: tag, line: memberLines(descCtx, o.kind + '/' + tag, mrec, o.name, notes, base + ':' + tag + '.' + mrec.name) }));
                    /* a command's module is a stream of its own */
                    if (tag === 'Command' && !ctx.metadataOnly) jobs.push(load(mid + '.2').then(function (b) {
                        var t = b && b.length ? cfModuleText(ctx, mid + '.2', b) : null;
                        if (t != null) files[base + '/Commands/' + mrec.name + '/Ext/CommandModule.bsl'] = t;
                        return null;
                    }));
                }
            });
        });
        return Promise.all(jobs).then(function (lines) {
            lines.forEach(function (l) { if (l) children.push(l.line); });
            var el = elementLines(descCtx, o.kind, rec, o.owner || null, notes, base, children);
            if (ctx.typeDescriptorsOnly) {
                if (el) files[base + '.xml'] = '<MetaDataObject ' + NS[ctx.profile || ctx.fmt] + '>' + el + '</MetaDataObject>';
                return;
            }
            var descriptor = base + '.xml', membership;
            if (o.kind === 'CommonModule' && rec.sig === '6/8' && ctx.onLegacyCommonModule && (membership = legacyMembership(rec, 2))) {
                ctx.onLegacyCommonModule(descriptor, membership);
            }
            if (o.kind === 'CommonPicture' && rec.sig === '2/3' && ctx.onLegacyCommonPicture && (membership = legacyMembership(rec, 1))) {
                ctx.onLegacyCommonPicture(descriptor, membership);
            }
            if (o.kind === 'CommandGroup' && rec.sig === '3/7' && ctx.onLegacyCommandGroup &&
                JSON.stringify(t) === JSON.stringify(legacyCommandGroupRecord(rec, o.id))) {
                ctx.onLegacyCommandGroup(descriptor);
            }
            if (o.kind === 'StyleItem' && ctx.onLegacyStyleItem && (membership = legacyStyleMembership(rec))) {
                ctx.onLegacyStyleItem(descriptor, membership);
            }
            files[base + '.xml'] = documentOf(['<MetaDataObject ' + NS[ctx.profile || ctx.fmt] + '>'].concat(indent(el, 1), ['</MetaDataObject>']));
            if (ctx.metadataOnly) return;
            /* a common form is a form itself: its content in <id>.0 */
            var own = o.kind === 'CommonForm' ? formFiles(ctx, o, { id: o.id, rec: rec }, base, load, files, notes)
                : o.kind === 'CommonTemplate' ? templateFiles(ctx, { id: o.id, rec: { name: o.name }, type: ((files[base + '.xml'] || '').match(/<TemplateType>([^<]+)</) || [])[1] }, base, load, files, notes)
                : o.kind === 'ScheduledJob' ? tree(o.id + '.0').then(function (t) { var x = t && scheduleXml(ctx, t, notes, base); if (x) files[base + '/Ext/Schedule.xml'] = x; })
                : o.kind === 'ExchangePlan' ? tree(o.id + '.1').then(function (t) {
                    var x = t && exchangeContent(ctx, t, notes, base, o.id + '.1');
                    if (x) {
                        files[base + '/Ext/Content.xml'] = x;
                        ctx.onCfReferenceOrder?.(o.id + '.1', t, true);
                    }
                })
                : o.kind === 'AccumulationRegister' ? aggregateFiles(ctx, o, base, load, files, notes)
                : o.kind === 'BusinessProcess' ? flowchartFiles(ctx, o, base, tree, files, notes)
                /* an interface of the ordinary application: its stream as it is (10 of 10, УТ 10.3) */
                : o.kind === 'Interface' ? load(o.id + '.0').then(function (b) { if (b && b.length) files[base + '/Ext/Interface.bin'] = b; })
                : o.kind === 'XDTOPackage' ? load(o.id + '.0').then(function (b) { if (b && b.length) files[base + '/Ext/Package.bin'] = b[0] === 0xef && b[1] === 0xbb ? b : concatBytes(UTF8_BOM, b); })
                : o.kind === 'WSReference' ? wsReferenceFiles(o, base, load, files, notes, ctx)
                : o.kind === 'Style' ? tree(o.id + '.0').then(function (t) {
                    var x = t && styleXml(ctx, t, notes, base);
                    if (x) {
                        files[base + '/Ext/Style.xml'] = x;
                        ctx.onCfLegacyStyleLayout?.(o.id + '.0', t);
                    }
                })
                : roleFiles(ctx, o, base, tree, files, notes, { record: rec, rules: Rk, members: byTag });
            return own.then(function () { return additionalIndexes(ctx, o, base, load, files, notes); }).then(function () { return moduleFiles(ctx, o, base, load, files, notes); }).then(function () {
                return fileMembers.reduce(function (p, m) { return p.then(function () { return memberFiles(ctx, o, m, base, tree, load, files, notes); }); }, Promise.resolve());
            });
        });
    });
}
/* what an exchange plan carries: {2, n, (id, auto record)×n, m, (id, state)×m}; the tail is an extension's change of the borrowed
 * plan's content (2 = Modify) */
var EXCHANGE_STATES = { '2': 'Modify' };
function validExchangeContentOrder(items, states = ['0', '1']) {
    if (!Array.isArray(items) || !items.length) return false;
    var seen = new Set();
    return items.every(function (item) {
        if (!Array.isArray(item) || item.length !== 2 || typeof item[0] !== 'string' ||
            !UUID.test(item[0]) || item[0] === NIL || seen.has(item[0]) ||
            !states.includes(item[1])) return false;
        seen.add(item[0]);
        return true;
    });
}

function exchangeContent(ctx, t, notes, base, stream) {
    var head = '<ExchangePlanContent xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="' + (extVersion(ctx)) + '"';
    var n = +t[1], out = [], m = +t[2 + 2 * n] || 0;
    if (!n && !m) return documentOf([head + '/>']);
    var items = [];
    for (var i = 0; i < n; i++) items.push([t[2 + 2 * i], t[3 + 2 * i]]);
    var capture = ctx.onUnresolvedExchangeContent && t[0] === '2' && t[2 + 2 * n] === '0' &&
        t.length === 3 + 2 * n && validExchangeContentOrder(items);
    var detached = false;
    items.slice().sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }).forEach(function (item) {
        var id = item[0], name = ctx.names[id];
        if (!name) {
            var absent = !ctx.types[id] && !ctx.has(id) && !ctx.has(id + '.0');
            // The platform leaves an object the file does not hold out of the content (ЗУПКОРП: МиграцияПриложений).
            if (absent && ctx.platformExport) return;
            if (capture && absent) detached = true;
            else notes.push(base + ': состав плана обмена, неизвестный объект ' + id);
            return;
        }
        out.push('\t<Item>', '\t\t<Metadata>' + name + '</Metadata>', '\t\t<AutoRecord>' + (item[1] === '1' ? 'Allow' : 'Deny') + '</AutoRecord>', '\t</Item>');
    });
    if (detached) {
        ctx.onUnresolvedExchangeContent(base + '/Ext/Content.xml', items);
        if (!out.length) return documentOf([head + '/>']);
    }
    if (m) {
        var changes = [], lines = [];
        for (var j = 0; j < m; j++) changes.push(t.slice(3 + 2 * n + 2 * j, 5 + 2 * n + 2 * j));
        var saved = ctx.onExtensionExchangeChanges && t[0] === '2' && t.length === 3 + 2 * (n + m) &&
            validExchangeContentOrder(changes, ['1', '2']) && changes.some(function (pair) { return pair[1] === '1'; });
        if (saved) {
            var members = new Set(items.map(function (item) { return item[0]; }));
            saved = changes.every(function ([id, state]) {
                return !!ctx.names[id] && (state === '2' || members.has(id) && ctx.has(id));
            });
        }
        changes.forEach(function ([pid, state]) {
            if (saved && state === '1') return;
            var st = EXCHANGE_STATES[state];
            if (!ctx.names[pid] || !st) { notes.push(base + ': состав плана обмена, изменение ' + pid + ' ' + state); return; }
            lines.push('\t\t<Item>', '\t\t\t<Metadata>' + ctx.names[pid] + '</Metadata>', '\t\t\t<State>' + st + '</State>', '\t\t</Item>');
        });
        if (saved) ctx.onExtensionExchangeChanges(base + '/Ext/Content.xml', changes, stream);
        if (lines.length) out = out.concat(['\t<ExtensionProperty>'], lines, ['\t</ExtensionProperty>']);
    }
    return documentOf([head + '>'].concat(out, ['</ExchangePlanContent>']));
}

var AGGREGATE_REF = 'ae135932-4f94-44df-92c1-c91f15a92848';
var AGGREGATE_USE = ['Auto', 'Always'];
var AGGREGATE_PERIOD = ['Nonperiodical', 'Auto', 'Day', 'Month', 'Quarter', 'HalfYear', 'Year'];

function aggregateFiles(ctx, object, base, load, files, notes) {
    return load(object.id + '.3').then(function (bytes) {
        if (!bytes || !bytes.length) return;
        var t;
        try { t = X.parse(P.utf8(bytes)); } catch (err) {
            notes.push(base + ': ошибка чтения агрегатов (' + err.message + ')');
            return;
        }
        var xml = aggregateXml(ctx, t, ctx.names[object.id]);
        if (xml) files[base + '/Ext/Aggregates.xml'] = xml;
        else if (xml === null) notes.push(base + ': структура агрегатов не распознана');
        if (xml !== null) ctx.onCfAggregateLayout?.(object.id + '.3', t);
    });
}

/* A value table: the first three columns describe the aggregate, the
 * remaining Boolean columns describe the dimensions by their typed ids. */
function aggregateXml(ctx, t, register) {
    function ref(v) {
        return Array.isArray(v) && isStr(v[0]) && v[0].s === '#' && v[1] === AGGREGATE_REF &&
            Array.isArray(v[2]) && v[2][0] === '1' && UUID.test(v[2][1]) ? v[2][1] : null;
    }
    function value(v, type) { return Array.isArray(v) && isStr(v[0]) && v[0].s === type ? v[1] : null; }
    var table = t[1], columns = table && table[1], data = table && table[2];
    if (t[0] !== '0' || !table || !['8', '9'].includes(table[0]) || !Array.isArray(columns) || !Array.isArray(data) || data[0] !== '2') return null;
    var count = +data[1], list = data[2 + 2 * count], positions = new Map(), slots = new Set(), dimensions = [];
    if (!Number.isInteger(count) || count < 3 || columns.length !== count + 1 || +columns[0] !== count ||
        !Array.isArray(list) || list[0] !== '1' || !/^\d+$/.test(list[1]) || list.length !== 2 + +list[1]) return null;
    for (var c = 0; c < count; c++) {
        var slot = +data[2 + c * 2], columnId = data[3 + c * 2];
        if (!Number.isInteger(slot) || slot < 0 || slot >= count || positions.has(columnId) || slots.has(slot)) return null;
        positions.set(columnId, slot);
        slots.add(slot);
    }
    if (!positions.has('0') || !positions.has('1') || !positions.has('2')) return null;
    // The dump keeps the version of an empty table but omits its XML.
    if (!+list[1]) return '';
    for (var d = 4; d < columns.length; d++) {
        var column = columns[d];
        if (!Array.isArray(column) || !isStr(column[1]) || !positions.has(column[0])) return null;
        var id;
        try { id = ref(X.parse(column[1].s)); } catch (err) { return null; }
        var name = id && ctx.names[id];
        if (!name) return null;
        dimensions.push({ name: name, slot: positions.get(column[0]) });
    }
    /* the dimensions go in the register's order; one added after the aggregates has no column and is written as false */
    if (register) {
        var listed = new Map(dimensions.map(function (dimension) { return [dimension.name, dimension]; }));
        var own = Object.values(ctx.names).filter(function (name) {
            return String(name).startsWith(register + '.Dimension.') && name.split('.').length === 4;
        });
        if (dimensions.every(function (dimension) { return own.includes(dimension.name); })) {
            dimensions = own.map(function (name) { return listed.get(name) || { name: name, slot: null }; });
        }
    }
    var head = '<AccumulationRegisterAggregates xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="' + extVersion(ctx) + '"';
    var out = [head + '>'];
    for (var i = 2; i < list.length; i++) {
        var row = list[i];
        if (!Array.isArray(row) || row[0] !== '2' || +row[2] !== count || row.length !== count + 4) return null;
        var aggregateId = ref(row[3 + positions.get('0')]);
        var use = AGGREGATE_USE[value(row[3 + positions.get('1')], 'N')];
        var period = AGGREGATE_PERIOD[value(row[3 + positions.get('2')], 'N')];
        if (!aggregateId || !use || !period) return null;
        out.push('\t<Aggregate id="' + aggregateId + '">', '\t\t<Use>' + use + '</Use>', '\t\t<Periodicity>' + period + '</Periodicity>');
        if (dimensions.length) {
            out.push('\t\t<Dimensions>');
            for (var j = 0; j < dimensions.length; j++) {
                var dimension = dimensions[j], enabled = dimension.slot === null ? '0' : value(row[3 + dimension.slot], 'B');
                if (enabled !== '1' && enabled !== '0') return null;
                out.push('\t\t\t<Dimension ref="' + esc(dimension.name) + '">' + (enabled === '1' ? 'true' : 'false') + '</Dimension>');
            }
            out.push('\t\t</Dimensions>');
        } else out.push('\t\t<Dimensions/>');
        out.push('\t</Aggregate>');
    }
    out.push('</AccumulationRegisterAggregates>');
    return documentOf(out);
}
/* a business process's map: <id>.7 */
function flowchartFiles(ctx, o, base, tree, files, notes) {
    var FC = root.V8FlowchartXml || (typeof require === 'function' ? require('./v8-flowchart-xml.js') : null);
    /* the task's addressing attributes, read from the descriptor before another object's flush writes it away */
    var task = ((files[base + '.xml'] || '').match(/<Task>([^<]+)<\/Task>/) || [])[1];
    var taskAddressing = ctx.taskAddressing?.get(task);
    return tree(o.id + '.7').then(function (t) {
        if (!t || !FC) return;
        try {
            var pics = [];
            files[base + '/Ext/Flowchart.xml'] = FC.flowchartXml(t, {
                format: ctx.fmt, version: extVersion(ctx),
                names: function (id) { return (ctx.predefined && ctx.predefined[id]) || ctx.names[id]; },
                referenceOwner: function (id) { return refOwner(ctx.types[id]) || ctx.names[id]; },
                pictures: pics,
                taskAddressing: taskAddressing
            });
            pics.forEach(function (p) { files[base + '/Ext/Flowchart/' + p.file] = p.data; });
        }
        catch (e) { notes.push(base + ': карта маршрута не разобрана (' + e.message + ')'); }
    });
}
/* an inline member with its own members (a tabular section's attributes) */
function memberLines(ctx, kind, rec, owner, notes, where, ownerKind) {
    var tags = rules().memberTags[kind] || {}, children = [];
    var Rk = rulesOf(ctx.fmt, kind, rec.sig);
    /* an adopted member of an extension saved by 8.5 keeps the record of the configuration's own one (an enum value {1, name block 3, colour}):
     * the rules of that record know no adoption, the ones of the extension's record do (the same paths) */
    if (ctx.ext && Rk && Rk.order && Rk.order.indexOf('ObjectBelonging') < 0 && S(at(rec, '@belong')) === '1') {
        var Rall = (rules().kinds[ctx.fmt] || {})[kind] || {};
        var adopting = Object.keys(Rall).filter(function (s) { return Rall[s].order && Rall[s].order.indexOf('ObjectBelonging') >= 0; })[0];
        if (adopting) { Rk = Rall[adopting]; rec.sig = adopting; }
    }
    var byTag = {};
    (function walk(v, d) {
        if (!Array.isArray(v) || d > 6) return;
        v.forEach(function (y) {
            if (isGroup(y)) { var tag = tags[y[0]]; if (tag) y.slice(2).forEach(function (it) { (byTag[tag] ||= []).push(it); }); }
            else walk(y, d + 1);
        });
    })(rec.root, 0);
    ((Rk && Rk.children) || Object.keys(byTag)).forEach(function (tag) {
        (byTag[tag] || []).forEach(function (it) {
            var hp = Array.isArray(it) && headPath(it, null);
            if (!hp) return;
            var mid = hp[hp.length - 1][1][2], mr = recordOf(it, mid, false);
            mr.root = it;
            /* members of members are kinds of the object: Document/Attribute in a tabular section too */
            children.push(memberLines(ctx, kind.split('/')[0] + '/' + tag, mr, rec.name, notes, where + '.' + tag + '.' + mr.name, kind));
        });
    });
    return elementLines(ctx, kind, rec, owner, notes, where, children, ownerKind);
}

function cfModuleText(ctx, stream, bytes) {
    var text = P.moduleText(bytes);
    if (text == null || !bytes.length || !ctx.onCfModuleLayout) return text;
    var container = root.V8Container || require('./v8-container.js');
    if (container.formatAt(bytes, 0)) return text;
    var hasBom = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
    ctx.onCfModuleLayout(stream, { encoding: hasBom ? 'utf8-with-bom' : 'utf8-no-bom' });
    return text;
}
function objectModuleFile(kind, suffix) {
    return (rules().modules[kind] || []).find(function (entry) { return entry[0] === suffix; })?.[1];
}

function configurationModuleText(bytes) {
    return bytes.length ? textBreaks(P.moduleText(bytes)) : null;
}

function configurationFormModuleText(bytes) {
    if (!P.managedContent(bytes)) return null;
    var form = P.formContent(P.utf8(bytes));
    return Array.isArray(form.tree[1]) && form.module ? textBreaks(P.BOM + form.module) : null;
}

/* the modules of an object by its kind's streams */
function moduleFiles(ctx, o, base, load, files, notes) {
    var mods = rules().modules[o.kind] || [];
    return mods.reduce(function (p, m) {
        return p.then(function () { return load(o.id + m[0]); }).then(function (b) {
            if (!b || !b.length && !ctx.ext) return;
            var t = cfModuleText(ctx, o.id + m[0], b);
            /* a module without its text (kept compiled) goes as it is stored */
            if (t != null) files[base + '/Ext/' + m[1]] = t;
            else files[base + '/Ext/' + m[1].replace(/\.bsl$/, '.bin')] = b;
        });
    /* a common form's help went with the form: written again, another object's flush in
     * between sends the same file twice and the host's writers collide on it */
    }, Promise.resolve()).then(function () {
        if (o.kind === 'CommonForm' || o.kind === 'Recalculation') return null;
        var suffixes = o.kind === 'Table' || o.kind === 'Cube' || o.kind === 'DimensionTable' ? ['.0'] : undefined;
        return helpFiles(ctx, o.id, base, load, files, notes, suffixes);
    });
}
/* the platform's pictures of help pages by their codes (artifacts/own-cf/learn-help-pics.mjs on ERP; -6 from templates) */
var HELP_STD_PICTURES = { '-1': 'InputFieldSelect', '-2': 'InputFieldClear', '-3': 'MoveUp', '-4': 'MoveDown', '-5': 'InputFieldCalendar', '-6': 'InputFieldCalculator', '-7': 'InputFieldOpen', '-8': 'MoveLeft', '-9': 'MoveRight', '-10': 'CheckAll', '-11': 'UncheckAll', '-13': 'Print' };
/* Help is {n, k, "lang", {#base64 page}…}. The configuration uses .3;
 * object and form streams can also hold modules, distinguished by content. */
function helpFiles(ctx, id, base, load, files, notes, suffixes) {
    /* a common template's streams are its content: it has no help (an HTML template's pages look like help) */
    if (!P.addHelp || /^CommonTemplates\//.test(base)) return Promise.resolve();
    var isHelp = function (b) { return b && b.length && /^﻿?\{\d+,\d+,"/.test(P.utf8(b.subarray(0, 64))); };
    return (suffixes || ['.1', '.0', '.5']).reduce(function (pending, suffix) {
        return pending.then(function (entry) {
            var stream = id + suffix;
            return entry || load(stream).then(function (data) { return isHelp(data) ? { stream: stream, data: data } : null; });
        });
    }, Promise.resolve(null)).then(function (entry) {
        if (!entry) return;
        var ext = (base ? base + '/' : '') + 'Ext/';
        P.addHelp(files, ext, entry.data, notes, extVersion(ctx), {
            html82: ctx.html82, legacyHelpLineBreaks: ctx.compat > 0 && ctx.compat < 80300
        });
        htmlLinks(ctx, files, ext + 'Help/');
        ctx.onCfHelpLayout?.(entry.stream, entry.data, ext, files, ctx);
    });
}
/* the links of the pages under pre: another object's help "../id<object>/<form or 038b5c85…>" → "Catalog.X[.Form.Y]/Help",
 * an HTML template "../id<template>/8eb4fad1…" → "DataProcessor.X.Template.Y/Template" (УТ 10.3), pictures by name */
function htmlLinks(ctx, files, pre) {
    Object.keys(files).forEach(function (f) {
        if (f.slice(0, pre.length) !== pre || !/\.html$/.test(f) || typeof files[f] !== 'string') return;
        files[f] = P.rewriteHtmlReferences(files[f], function (value) {
            // HTML belongs to this export; parent-only metadata does not resolve its links.
            return P.metadataHelpReference(value, ctx.names, ctx.parentNames);
        }, function (value) {
            var match = /^\.\.\/\.\.\/mdpicture\/id(?:n(-\d+)|([0-9a-f-]{36})\/0{8}-0{4}-0{4}-0{4}-0{11}(0?))$/.exec(value);
            if (!match) return value;
            var code = match[1], id = match[2];
            if (match[3] === '') {
                // Older help pages can omit the final zero of a common picture's empty member ID.
                var picture = ctx.names[id];
                return picture && picture.indexOf('CommonPicture.') === 0 ? picture : value;
            }
            /* a picture: the platform's by its code, the configuration's by its name */
            var hp = rules().helpPictures || {};
            var std = code ? hp[code] || HELP_STD_PICTURES[code] : hp[id] || (FX && FX._.tables.STD_PICTURE_UUID[id]);
            var n = std ? 'StdPicture.' + std : id ? ctx.names[id] : null;
            return n || value;
        });
    });
}

/* a form, a template or a command in a stream of its own */
function memberFiles(ctx, o, m, base, tree, load, files, notes) {
    var R = rules();
    var dir = R.memberDirs[m.tag];
    if (!dir) return Promise.resolve();
    var mbase = base + '/' + dir + '/' + m.rec.name;
    /* a subsystem has all an object has: its own subsystems, help, command interface */
    if (m.tag === 'Subsystem') return objectFiles(ctx, { kind: 'Subsystem', id: m.id, name: m.rec.name, base: mbase }, tree, load, files, notes);
    if (m.tag === 'Table' || m.tag === 'Cube' || m.tag === 'DimensionTable') {
        return objectFiles(ctx, { kind: m.tag, id: m.id, name: m.rec.name,
            owner: m.tag === 'DimensionTable' ? o.owner + '.' + o.name : o.name, base: mbase }, tree, load, files, notes);
    }
    var descCtx = descriptorScope(ctx, m.id);
    var el = m.tag === 'Recalculation'
        ? memberLines(descCtx, m.tag, m.rec, o.name, notes, mbase)
        : elementLines(descCtx, m.tag, m.rec, o.name, notes, mbase, []);
    files[mbase + '.xml'] = documentOf(['<MetaDataObject ' + NS[ctx.profile || ctx.fmt] + '>'].concat(indent(el, 1), ['</MetaDataObject>']));
    if (m.tag === 'Form') return formFiles(ctx, o, m, mbase, load, files, notes);
    if (m.tag === 'Template') return templateFiles(ctx, m, mbase, load, files, notes);
    if (m.tag === 'Recalculation') return moduleFiles(ctx, { kind: m.tag, id: m.id }, mbase, load, files, notes);
    return Promise.resolve();
}
function formFiles(ctx, o, m, mbase, load, files, notes) {
    /* the descriptor waits for the form's kind: another object's flush would write it away meanwhile */
    var desc = files[mbase + '.xml'];
    delete files[mbase + '.xml'];
    return helpFiles(ctx, m.id, mbase, load, files, notes).then(function () { return load(m.id + '.0'); }).then(function (b) {
        /* the descriptor's form kind is its content's (the flag of an 8.2 record says something else) */
        var adopted = ctx.ext && m.rec && m.rec.nb && m.rec.nb[5] === '1';
        if (desc != null) files[mbase + '.xml'] = b && !adopted ? P.withFormType(desc, P.managedContent(b)) : desc;
        if (!b) return;
        var s = P.utf8(b);
        if (s.charAt(0) !== '{') { files[mbase + '/Ext/Form.bin'] = b; return; }
        try {
            var form = P.formContent(s);
            if (ctx.onCfFormSettings && Array.isArray(form.tree[3])) ctx.onCfFormSettings(m.id + '.0', form.tree[3].at(-1));
            /* a form of the extension's own (or of a configuration) has no adopted form's marks */
            var fb = m.rec && m.rec.nb ? m.rec.nb[5] : o.belong;
            var fo = formOptions(ctx, o);
            if (!ctx.ext || fb === '0') fo.plain = true;
            /* the 8.5 export: its header and the defaults it writes */
            if (ctx.fmt === '85') fo.v85 = true;
            fo.version = extVersion(ctx);
            /* an extension's form or a configuration's: the 8.5 defaults are the extension's */
            fo.ext = !!ctx.ext;
            fo.compat = ctx.compat;
            fo.platformExport = ctx.platformExport;
            fo.withParent = !!ctx.withParent;
            fo.parentUsesModernGroupBehavior = ctx.parentUsesModernGroupBehavior;
            fo.preserveFormColumnGroups = ctx.preserveFormColumnGroups;
            if (ctx.detachShadowedColumns) fo.detachShadowedColumns = function (group) { return ctx.detachShadowedColumns(form.tree, group); };
            fo.parentTableSources = ctx.parentFormTables && ctx.parentFormTables[ctx.names[m.id]];
            fo.parentMainTypes = ctx.parentFormMainTypes && ctx.parentFormMainTypes[ctx.names[m.id]];
            fo.parentMainName = ctx.parentFormMainNames?.[ctx.names[m.id]];
            fo.parentCommands = adopted && ctx.parentFormCommands?.[ctx.names[m.id]];
            fo.parentCommandRecords = adopted && ctx.parentFormCommandRecords?.[ctx.names[m.id]];
            fo.parentParameterRecords = adopted && ctx.parentFormParameterRecords?.[ctx.names[m.id]];
            fo.parentAttributeNames = adopted && ctx.parentFormAttributeNames?.[ctx.names[m.id]];
            fo.parentAttributeTypes = adopted && ctx.parentFormAttributeTypes?.[ctx.names[m.id]];
            fo.parentAttributeMembers = ctx.parentFormAttributeMembers;
            if (adopted && ctx.onProjectedFormValue) {
                fo.onProjectedFormValue = function () { ctx.onProjectedFormValue(m.id + '.0'); };
            }
            fo.localRefName = function (id) { return ctx.parentNames?.[id] ? null : ctx.names[id]; };
            // The form declares the composition schema namespace starting with 8.3.19 compatibility.
            if (ctx.compat && ctx.compat < 80319) fo.noDcssch = true;
            var detached = [];
            if (ctx.onDetachedFormFields) fo.onDetachedFormField = function (row) { detached.push(row); };
            if (ctx.platformExport && COVERAGE.observer) COVERAGE.observer.form(form.tree, mbase + '/Ext/Form.xml', function (copy) {
                var x = FX.formXml(copy, fo);
                return x.text + x.notes.join(NL);
            });
            else if (ctx.platformExport) {
                var unusualCell = COVERAGE.formNote(form.tree, FX);
                if (unusualCell) notes.push(mbase + ': ' + unusualCell);
            }
            var fx = FX.formXml(form.tree, fo);
            if (detached.length) {
                if (!FX._.validDetachedFormFields(detached)) notes.push(mbase + ': некорректные неразрешённые поля формы');
                else ctx.onDetachedFormFields(mbase + '/Ext/Form.xml', detached);
            }
            /* a common picture of the configuration by its name (the form's writer knows only the platform's) */
            files[mbase + '/Ext/Form.xml'] = fx.text.replace(/<xr:Ref>0:([0-9a-f-]{36})<\/xr:Ref>/g, function (all, id) {
                var n = ctx.names[id];
                return n && /^CommonPicture\./.test(n) ? '<xr:Ref>' + n + '</xr:Ref>' : all;
            });
            /* the export writes no module for a form without one */
            if (form.module) files[mbase + '/Ext/Form/Module.bsl'] = P.BOM + form.module;
            /* the pictures of its items and commands */
            (fx.files || []).forEach(function (pf) { files[mbase + '/Ext/Form/' + pf.path] = pf.data; });
            fx.notes.forEach(function (n) { notes.push(mbase + ': ' + n); });
            if (!fx.notes.length) ctx.onCfFormLayout?.(m.id, b, mbase + '/Ext/', files, ctx);
        } catch (e) { files[mbase + '/Ext/Form.bin'] = b; notes.push(mbase + ': обычная или нераспознанная форма (' + e.message + ')'); }
    });
}
var TABLE_FIELDS = new WeakMap(), TABLE_MEMBERS = new WeakMap(), MEMBER_KINDS = new WeakMap(), TABLE_FIELDS_CI = new WeakMap();
var QUERY_FIELDS = new WeakMap(), QUERY_PREDEFINED = new WeakMap();
/* indexes of the configuration's names: each object works on its own child of the context, a cache on it would be rebuilt per object */
var TOP_OBJECTS = new WeakMap(), ENUM_VALUES = new WeakMap(), STYLE_ITEMS = new WeakMap(), TABLE_SECTIONS = new WeakMap(), MASTER_DIMENSIONS = new WeakMap();
function queryTableFields(ctx, table, standardFields, sourceClass) {
    var tables = QUERY_FIELDS.get(ctx.names);
    if (!tables) {
        tables = new Map();
        // Member identifiers can be reused under distinct owners. Query scope follows the qualified names.
        var names = Object.values(ctx.names);
        if (ctx.duplicateMemberNames) ctx.duplicateMemberNames.forEach(function (id, name) { names.push(name); });
        names.forEach(function (name) {
            if (/^(?:Catalog|Document|DocumentJournal|ExchangePlan|InformationRegister|AccumulationRegister|ChartOfCharacteristicTypes)\.[^.]+(?:\.TabularSection\.[^.]+)?$/.test(name)) {
                var scope = { name: name, fields: new Map(), types: new Map() };
                if (name.includes('.TabularSection.')) scope.listColumns = new Set(['ref', 'linenumber']);
                tables.set(name.replace('.TabularSection.', '.').toLowerCase(), scope);
            }
        });
        names.forEach(function (name) {
            var member = /^(.+)\.(Attribute|Dimension|Resource|TabularSection|Column)\.([^.]+)$/.exec(name);
            if (!member) return;
            var scope = tables.get(member[1].replace('.TabularSection.', '.').toLowerCase());
            if (!scope) return;
            var key = member[3].toLowerCase();
            scope.fields.set(key, member[3]);
            if (member[2] === 'Attribute' || member[2] === 'Column') scope.listColumns?.add(key);
            if (scope.name.startsWith('AccumulationRegister.') && (member[2] === 'Dimension' || member[2] === 'Resource')) {
                (scope.balanceMembers ||= []).push([member[2], member[3]]);
            }
            if (member[2] === 'TabularSection') (scope.tabular ||= new Map()).set(key, [name.replace('.TabularSection.', '.')]);
            var targets = ctx.queryReferenceMembers?.[(member[1] + '.' + member[3]).toLowerCase()];
            if (targets?.length) {
                var types = targets.map(function (target) { return tables.get(target)?.name; });
                if (types.every(Boolean)) scope.types.set(key, types.map(function (target) { return 'cfg:' + target.replace('.', 'Ref.'); }));
            }
        });
        // The reference of a document journal can point to any of its registered documents.
        Object.entries(ctx.journalDocuments || {}).forEach(function ([id, documents]) {
            var scope = tables.get(ctx.names[id]?.toLowerCase());
            if (!scope) return;
            var names = documents.map(function (document) { return ctx.names[document]; });
            if (!names.every(function (name) { return /^Document\.[^.]+$/.test(name || ''); })) return;
            var types = names.map(function (name) { return 'cfg:DocumentRef.' + name.slice('Document.'.length); });
            for (var key of ['ref', 'ссылка']) if (!scope.types.has(key)) scope.types.set(key, types);
        });
        QUERY_FIELDS.set(ctx.names, tables);
    }
    var key = table.toLowerCase();
    var slice = /^(informationregister\.[^.]+)\.(?:slicefirst|slicelast|срезпервых|срезпоследних)$/.exec(key);
    var virtual = /^(accumulationregister\.[^.]+)\.(balance|balanceandturnovers|turnovers|остатки|остаткииобороты|обороты)$/.exec(key);
    if (virtual) {
        var registerScope = tables.get(virtual[1]), virtualName = virtual[2];
        if (!registerScope) return null;
        var isTurnovers = /^(?:turnovers|обороты)$/.test(virtualName);
        var russian = /^[а-я]/.test(virtualName);
        if ((sourceClass && russian !== /^регистрнакопления$/i.test(sourceClass)) ||
            (!isTurnovers && ctx.tableLacks?.[registerScope.name]?.RecordType)) return { unavailable: true };
        if (!/^(?:balance|остатки)$/.test(virtualName)) return null;
        if (!registerScope.balanceFields) {
            var fields = new Map(), types = new Map();
            for (var [memberKind, name] of registerScope.balanceMembers || []) {
                if (memberKind === 'Dimension') {
                    var dimension = name.toLowerCase();
                    fields.set(dimension, name);
                    if (registerScope.types.has(dimension)) types.set(dimension, registerScope.types.get(dimension));
                } else {
                    fields.set((name + 'Balance').toLowerCase(), name + 'Balance');
                    fields.set((name + 'Остаток').toLowerCase(), name + 'Остаток');
                }
            }
            registerScope.balanceFields = { fields: fields, types: types };
        }
        return registerScope.balanceFields;
    }
    var scope = tables.get(slice ? slice[1] : key);
    if (slice && scope && ctx.tableLacks?.[scope.name]?.Period) return { unavailable: true };
    if (!scope) return null;
    if (scope.ready) return slice ? scope : scope.physicalTable || scope;
    var kind = scope.name.split('.')[0], std = FX._.tables.STD_FIELD_NAMES;
    var standardNames = Object.values(((rules().bag || {}).codes || {})[kind] || {});
    var register = kind === 'InformationRegister' || kind === 'AccumulationRegister';
    var characteristic = kind === 'ChartOfCharacteristicTypes';
    var unavailable = (kind === 'Catalog' || register || characteristic) && ctx.tableLacks?.[scope.name];
    function addStandard(name) {
        var canonical = std[name] || name;
        // The query exposes a characteristic's data version without a standard-attribute record.
        var characteristicVersion = characteristic && (name === 'DataVersion' || name === 'ВерсияДанных');
        if (((register || characteristic) && !characteristicVersion && !standardNames.includes(canonical)) || unavailable?.[canonical]) return;
        var key = name.toLowerCase();
        if (!scope.fields.has(key)) scope.fields.set(key, name);
    }
    Object.entries(std).forEach(function (entry) {
        entry.forEach(addStandard);
    });
    standardNames.forEach(addStandard);
    standardFields.forEach(addStandard);
    Object.entries(ctx.commonAttributes || {}).forEach(function (entry) {
        var name = entry[0];
        if (commonAttributeAvailable(entry[1], scope.name, true)) {
            scope.fields.set(name.toLowerCase(), name);
        }
    });
    var referenceOwner = /^(Catalog|Document|ChartOfCharacteristicTypes)\.([^.]+)(\.TabularSection\.[^.]+)?$/.exec(scope.name);
    if (referenceOwner) {
        var type = 'cfg:' + referenceOwner[1] + 'Ref.' + referenceOwner[2];
        ['ref', 'ссылка'].forEach(function (key) { if (!scope.types.has(key)) scope.types.set(key, [type]); });
        if (kind === 'Catalog' && !referenceOwner[3] && !unavailable?.Parent) {
            ['parent', 'родитель'].forEach(function (key) { if (!scope.types.has(key)) scope.types.set(key, [type]); });
        }
    }
    scope.ready = true;
    if (kind === 'AccumulationRegister' || ctx.recorderPosition?.[scope.name]) {
        var physicalFields = new Map(scope.fields);
        for (var name of ['PointInTime', 'МоментВремени']) {
            if (!physicalFields.has(name.toLowerCase())) physicalFields.set(name.toLowerCase(), name);
        }
        scope.physicalTable = { ...scope, fields: physicalFields };
    }
    return slice ? scope : scope.physicalTable || scope;
}
function formRecordSetType(types, names, id, registerObject) {
    if (!registerObject) return types?.[id];
    var name = /^(AccountingRegister)\.([^.]+)$/.exec(names[id] || '');
    return name ? 'cfg:' + name[1] + 'RecordSet.' + name[2] : undefined;
}
function formOptions(ctx, o) {
    var prefix = ctx.names[o.id] + '.';
    var codes = ((rules().bag || {}).codes || {})[o.kind] || {};
    /* the kind an attribute refers to (one reference type: CatalogRef.X → Catalog) */
    var recordSetType = function (id, registerObject) { return formRecordSetType(ctx.recordSetTypes, ctx.names, id, registerObject); };
    var refKind = function (id) { return ctx.refKinds[id] || /^cfg:(\w+)RecordSet\./.exec(recordSetType(id) || '')?.[1]; };
    var isTabular = function (q) { return Array.isArray(q) && q.length === 2 && q[0] === '0' && /\.TabularSection\.[^.]+$/.test(ctx.names[q[1]] || ''); };
    return {
        /* the object the form belongs to; a common form has none */
        ownerId: o.kind === 'CommonForm' ? undefined : o.id,
        ownerKind: o.kind,
        recordSetType: recordSetType,
        metadataMemberType: function (id) { return ctx.metadataMemberTypes?.[id]; },
        documentCanPost: function (type, scope) {
            var match = /^cfg:DocumentObject\.(.+)$/.exec(type || '');
            if (!match) return undefined;
            var source = scope === 'self' ? ctx.cachedDocumentPosting : ctx.withParent && ctx.parentDocumentPosting;
            return source ? source['Document.' + match[1]] : undefined;
        },
        journalCannotPost: function (id) {
            var documents = ctx.journalDocuments?.[id];
            return !!documents && documents.every(function (document) {
                return ctx.cachedDocumentPosting?.[ctx.names[document]] === false;
            });
        },
        /* a register of information (uuid or full name) is periodic: true, false, or undefined when not known here */
        periodic: function (id) {
            if (ctx.periodic && ctx.periodic[id] !== undefined) return ctx.periodic[id];
            var hit = Object.keys(ctx.periodic || {}).filter(function (u) { return ctx.names[u] === id; })[0];
            return hit ? ctx.periodic[hit] : undefined;
        },
        /* a table (uuid or full name) has the field: its own member by name, or a standard attribute of its kind */
        /* a journal's column with no documents' attributes in its references {0, 0}: the extension knows no type of it */
        memberUntyped: function (table, name) {
            if (!/^DocumentJournal\./.test(table)) {
                if (!ctx.untypedMembers) return false;
                var low = String(table).toLowerCase() + '.', nm = String(name).toLowerCase();
                return Object.keys(ctx.untypedMembers).some(function (k) {
                    var n = String(ctx.names[k] || '').toLowerCase();
                    return n.indexOf(low) === 0 && /^(?:attribute|dimension|resource)\.[^.]+$/.test(n.slice(low.length)) && n.slice(n.lastIndexOf('.') + 1) === nm;
                });
            }
            if (!ctx.untypedColumns) return false;
            var want = (table + '.Column.' + name).toLowerCase();
            return Object.keys(ctx.untypedColumns).some(function (k) { return String(ctx.names[k] || '').toLowerCase() === want; });
        },
        /* a table (uuid or full name) has a tabular section of that name */
        tableHasSection: function (table, name) {
            var full = ctx.names[table] || table;
            if (!full) return false;
            var sections = TABLE_SECTIONS.get(ctx.names);
            if (!sections) {
                sections = new Set();
                Object.keys(ctx.names).forEach(function (id) { if (/\.TabularSection\.[^.]+$/.test(ctx.names[id] || '')) sections.add(ctx.names[id]); });
                TABLE_SECTIONS.set(ctx.names, sections);
            }
            return sections.has(full + '.TabularSection.' + name);
        },
        /* a member's present name when the given one differs from it in case alone (null when none or the same) */
        listFieldMasked: !ctx.ext && ctx.maskedListFields && function (table, field) {
            var full = ctx.names[table] || table;
            return !!(full && ctx.maskedListFields?.[(full + '.' + field).toLowerCase()]);
        },
        tableFieldCase: function (table, field) {
            var full = ctx.names[table] || table;
            if (!full) return null;
            var index = TABLE_FIELDS_CI.get(ctx.names);
            if (!index) {
                index = {};
                Object.keys(ctx.names).forEach(function (id) {
                    var m = /^(.+)\.(?:Attribute|Dimension|Resource|Field)\.([^.]+)$/.exec(ctx.names[id] || '');
                    if (m) index[(m[1] + '.' + m[2]).toLowerCase()] = m[2];
                });
                TABLE_FIELDS_CI.set(ctx.names, index);
            }
            var hit = index[(full + '.' + field).toLowerCase()];
            return hit && hit !== field ? hit : null;
        },
        /* the extension's own catalog with owners; a borrowed one declares none */
        extensionDeclaresOwners: ctx.ext && function (full) { return !!(ctx.tableLacks && ctx.tableLacks[full] && !ctx.tableLacks[full].Owner); },
        ownHierarchical: ctx.ext && function (table) { return !!(ctx.ownHierarchical && ctx.ownHierarchical[table]); },
        tableHasField: function (table, field) {
            var full = ctx.names[table] || table;
            if (!full) return false;
            /* once per configuration: each object works on its own child of the context, the names are shared */
            var fields = TABLE_FIELDS.get(ctx.names);
            if (!fields) {
                fields = {};
                Object.keys(ctx.names).forEach(function (id) {
                    var m = /^(.+)\.(Attribute|Dimension|Resource|AddressingAttribute|AccountingFlag|ExtDimensionAccountingFlag|Column|Field)\.([^.]+)$/.exec(ctx.names[id] || '');
                    if (m && (m[2] !== 'Column' || /^DocumentJournal\.[^.]+$/.test(m[1]))) (fields[m[1]] ||= {})[m[3]] = 1;
                });
                TABLE_FIELDS.set(ctx.names, fields);
            }
            if ((fields[full] || {})[field] || field === 'Ref' && ctx.externalObjectTables?.[full]) return true;
            var common = ctx.commonAttributes && ctx.commonAttributes[field];
            if (common && commonAttributeAvailable(common, full, !ctx.ext)) return true;
            if (ctx.tableLacks && ctx.tableLacks[full] && ctx.tableLacks[full][field]) return false;
            var std = ((rules().bag || {}).codes || {})[kindOfName(full).replace(/\./g, '/')] || {};
            return Object.keys(std).some(function (c) { return std[c] === field; });
        },
        /* what a query can read of a table present in this configuration or extension: its members' names in lower case
         * (the query language ignores case), standard attributes not included; null: no such table here */
        tableMembers: function (full) {
            var tables = TABLE_MEMBERS.get(ctx.names);
            if (!tables) {
                tables = {};
                Object.keys(ctx.names).forEach(function (id) {
                    // A parent type cache does not add tables or columns to
                    // the metadata against which an extension checks a query.
                    if (ctx.ext && ctx.parentNames && ctx.parentNames[id]) return;
                    var n = ctx.names[id] || '';
                    var m = /^(.+)\.(?:Attribute|Dimension|Resource|AddressingAttribute|AccountingFlag|ExtDimensionAccountingFlag|TabularSection|Column)\.([^.]+)$/.exec(n);
                    if (m && m[1].split('.').length === 2) (tables[m[1].toLowerCase()] ||= {})[m[2].toLowerCase()] = 1;
                    else if (n.split('.').length === 2) tables[n.toLowerCase()] ||= {};
                });
                TABLE_MEMBERS.set(ctx.names, tables);
            }
            return tables[String(full).toLowerCase()] || null;
        },
        queryReferenceTargets: function (table, field) {
            if (/^(?:Ref|Ссылка)$/i.test(field) && /^(?:Catalog|Document|Enum|ExchangePlan|Task|BusinessProcess|ChartOf\w+)\./.test(table)) {
                return [table.toLowerCase()];
            }
            return ctx.queryReferenceMembers?.[(table + '.' + field).toLowerCase()] || null;
        },
        queryTableFields: !ctx.ext && function (table, standardFields, sourceClass) { return queryTableFields(ctx, table, standardFields, sourceClass); },
        /* an extension beside its parent knows every member of its objects, borrowed ones too: a list path through a reference
         * can be checked against the referenced object (КонтурЛогистика: Титул1 of another document has no ОрганизацияОдометр) */
        listReferenceFields: ctx.ext && ctx.withParent && function (table, standardFields) { return queryTableFields(ctx, table, standardFields); },
        /* a member of a path by its ref; prev: the part before it */
        member: function (p, prev) {
            if (p.length === 1) {
                /* a negative code: a tabular section's line number, else the object's standard attribute */
                if (isTabular(prev)) return p[0] === '-2' ? 'LineNumber' : null;
                if (!/^-\d+$/.test(p[0])) return null;
                /* after an attribute of a reference type: the standard attribute of the referred kind */
                if (Array.isArray(prev) && prev.length === 2 && prev[0] === '0') {
                    var rk = refKind(prev[1]);
                    var rc = rk && ((rules().bag || {}).codes || {})[rk];
                    if (rc) return rc['{' + p[0] + '}'] || null;
                    /* a register of the object's records (Объект.RegisterRecords.<register>): the register's standard fields (БСП: Period -2, LineNumber -4, RecordType -9) */
                    var rn = /^(\w+Register)\.[^.]+$/.exec(ctx.names[prev[1]] || '');
                    var regCodes = rn && ((rules().bag || {}).codes || {})[rn[1]];
                    if (regCodes) return regCodes['{' + p[0] + '}'] || null;
                    return p[0] === '-2' ? 'LineNumber' : null;
                }
                return codes['{' + p[0] + '}'] || (p[0] === '-2' && !codes['{-2}'] ? 'LineNumber' : null);
            }
            if (p[0] !== '0') return null;
            var n = ctx.names[p[1]];
            return n ? n.split('.').pop() : null;
        },
        typeName: function (id) { return ctx.types[id] ? 'cfg:' + ctx.types[id] : null; },
        scriptVariant: ctx.scriptVariant,
        typeEntry: function (id) {
            return id === ANY_REF || ctx.ext && ctx.parentTypes && ctx.parentTypes[id] ? typeEntry(ctx, id) : null;
        },
        /* what a member of a table (uuid or full name) is: Dimension, Resource, Attribute… by its name; null: none such */
        memberKind: function (table, field) {
            var full = ctx.names[table] || table;
            if (!full) return null;
            var kinds = MEMBER_KINDS.get(ctx.names);
            if (!kinds) {
                kinds = {};
                Object.keys(ctx.names).forEach(function (id) {
                    var m = /^(.+)\.(Attribute|Dimension|Resource|AddressingAttribute|AccountingFlag|ExtDimensionAccountingFlag)\.([^.]+)$/.exec(ctx.names[id] || '');
                    if (m) (kinds[m[1]] ||= {})[m[3]] = m[2];
                });
                MEMBER_KINDS.set(ctx.names, kinds);
            }
            return (kinds[full] || {})[field] || null;
        },
        /* the object has something to be based on: true, false; undefined when its record does not say */
        hasBasedOn: function (id) { return ctx.basedOn ? ctx.basedOn[id] : undefined; },
        /* a catalog's owners by full name; null: none read */
        ownersOf: function (id) { return (ctx.owners && ctx.owners[id]) || null; },
        /* the register's first leading (Master) dimension: the export's OpenByValue.<dimension> */
        masterDimension: function (registerId, k) {
            var reg = ctx.names[registerId], ms = ctx.masters;
            if (!reg || !ms) return null;
            /* the k-th of them (from 0) in the register's order: a form's command cell {3 + k, register} */
            var byRegister = MASTER_DIMENSIONS.get(ms);
            if (!byRegister || byRegister.names !== ctx.names) {
                byRegister = { names: ctx.names, of: {} };
                Object.keys(ctx.names).forEach(function (id) {
                    var m = ms[id] && /^(.+)\.Dimension\.(.+)$/.exec(ctx.names[id] || '');
                    if (m) (byRegister.of[m[1]] ||= []).push(m[2]);
                });
                MASTER_DIMENSIONS.set(ms, byRegister);
            }
            return (byRegister.of[reg] || [])[+k || 0] || null;
        },
        /* the member's one type is DataCompositionSettingsComposer */
        isComposer: function (id) { return !!(ctx.composers && ctx.composers[id]); },
        /* an object's standard commands exist: otherwise the export names them by cells */
        hasStdCommands: function (id) { return !(ctx.noStdCommands && ctx.noStdCommands[id]); },
        /* the standard attribute of a reference type by its negative code: a form table's column of that type */
        memberOfType: function (typeId, code) {
            /* a reference or the object itself (a form's main attribute: DocumentObject.X, TaskObject.X) */
            var bag = (rules().bag || {}).codes || {}, tn = ctx.types[typeId] || '';
            if (code === '-60001' && /^(?:Information|Accounting)RegisterRecordSet\./.test(tn)) return 'Filter';
            /* a document object's -8 is its record sets (УТ 11: UseAlways ПервичныйДокументОбъект.RegisterRecords); the reference has none */
            if (code === '-8' && /^DocumentObject\./.test(tn)) return 'RegisterRecords';
            var of = function (t) {
                var m = /^(\w+?)(?:Ref|Object|RecordSet|RecordManager)\.(.+)$/.exec(t);
                var member = m && bag[m[1]]?.['{' + code + '}'];
                if (!member) return null;
                // An unavailable standard attribute keeps its numeric form data path.
                var checkAvailability = m[1] === 'Catalog' ||
                    member === 'Period' && t.startsWith('InformationRegisterRecordManager.');
                if (checkAvailability && ctx.tableLacks?.[m[1] + '.' + m[2]]?.[member]) return false;
                return member;
            };
            /* a defined type: the first of its types that has such a member */
            if (/^DefinedType\./.test(tn)) { var ds = (ctx.definedRefs || {})[tn] || []; for (var i = 0; i < ds.length; i++) { var r = of(ds[i]); if (r) return r; } return null; }
            return of(tn);
        },
        /* the register's dimension of the object's reference type: a form's command OpenByValue.<dimension>, which the record names by the register alone */
        dimensionOf: function (registerId, objectId) {
            var reg = ctx.names[registerId], obj = ctx.names[objectId], refs = ctx.refTypes || {};
            if (!reg || !obj) return null;
            var want = obj.replace(/^(\w+)\./, '$1Ref.'), pre = reg + '.Dimension.';
            var hit = Object.keys(refs).filter(function (id) { return refs[id] === want && (ctx.names[id] || '').indexOf(pre) === 0; });
            return hit.length ? ctx.names[hit[0]].slice(pre.length) : null;
        },
        /* ChoiceForm names descriptors belonging to this export, including
         * borrowed forms; a target known only from the parent stays a UUID. */
        choiceFormName: function (id) {
            return ctx.parentNames && ctx.parentNames[id] ? null : ctx.names[id] || null;
        },
        parentOnlyReference: function (id) {
            return !!(ctx.parentNames && ctx.parentNames[id]);
        },
        /* an object's full name (Catalog.X, Catalog.X.Attribute.Y) or a predefined item's (Kind.Obj.Name) */
        refName: function (id, typeId) {
            var owners = typeId && ctx.predefinedBy && ctx.predefinedBy[id];
            if (owners) {
                var owner = ctx.names[typeId] || refOwner(ctx.types[typeId]);
                return ctx.names[id] || owners[owner] || null;
            }
            return (ctx.predefined && ctx.predefined[id]) || ctx.names[id] || null;
        },
        /* a style item of the platform or of the configuration (the extension with its parent); a style name in kept
         * settings XML that names neither is lost on load. Without the platform table every name is kept. */
        styleItemExists: function (name) {
            var platform = root.XmlUtil && root.XmlUtil.terms && root.XmlUtil.terms.colorNames;
            if (!platform || Object.hasOwn(platform.style, name)) return true;
            var items = STYLE_ITEMS.get(ctx.names);
            if (!items) {
                items = new Set();
                Object.keys(ctx.names).forEach(function (id) {
                    var n = ctx.names[id];
                    if (/^StyleItem.[^.]+$/.test(n || '')) items.add(n.slice(10).toLowerCase());
                });
                STYLE_ITEMS.set(ctx.names, items);
            }
            return items.has(String(name).toLowerCase());
        },
        tabular: function (p) { return p.length === 2 && p[0] === '0' && /\.TabularSection\.[^.]+$/.test(ctx.names[p[1]] || ''); },
        /* the constants a set of constants reads always by default (names) */
        constantValueIsStorage: function (id) { return ctx.constantsValueStorage?.[id]; },
        constantsUseAlways: function (v85) {
            return Object.keys(ctx.constantsUseAlways || {}).filter(function (id) { return v85 || ctx.constantsUseAlways[id] !== 'storage'; })
                .map(function (id) { return String(ctx.names[id] || '').replace(/^Constant\./, ''); }).filter(Boolean);
        },
        /* an enumeration's value is in the configuration or extension (an extension borrows only some) */
        enumValueExists: function (en, value) {
            var values = ENUM_VALUES.get(ctx.names);
            if (!values) {
                values = new Set();
                Object.keys(ctx.names).forEach(function (id) {
                    if (ctx.ext && ctx.parentNames && ctx.parentNames[id]) return;
                    var name = ctx.names[id];
                    if (/^Enum\.[^.]+\.EnumValue\.[^.]+$/.test(name || '')) values.add(name.toLowerCase());
                });
                ENUM_VALUES.set(ctx.names, values);
            }
            return values.has(('Enum.' + en + '.EnumValue.' + value).toLowerCase());
        },
        predefinedValueExists: function (kind, object, item) {
            if (!Object.hasOwn(rules().predef || {}, kind)) return undefined;
            var owners = ctx.predefinedBy;
            if (!owners) return false;
            var values = QUERY_PREDEFINED.get(owners);
            if (!values) {
                values = new Set();
                Object.values(owners).forEach(function (names) {
                    Object.values(names).forEach(function (name) { values.add(name.toLowerCase()); });
                });
                QUERY_PREDEFINED.set(owners, values);
            }
            return values.has((kind + '.' + object + '.' + item).toLowerCase());
        },
        /* a top-level object (Catalog.X) is in the configuration */
        objectExists: function (full) { return topObjectExists(ctx, full); }
    };
}
function topObjectExists(ctx, full) {
    var objects = TOP_OBJECTS.get(ctx.names);
    if (!objects) {
        objects = new Set();
        Object.keys(ctx.names).forEach(function (k) { var n = ctx.names[k]; if (/^\w+\.[^.]+$/.test(n || '')) objects.add(n.toLowerCase()); });
        TOP_OBJECTS.set(ctx.names, objects);
    }
    return objects.has(String(full).toLowerCase());
}
/* A role's rights: <id>.0 = {10, {n, object×n}, {templates}, new objects, for attributes, independent, …};
 * an object {{1, id | {code, owner}, x, mask}, {v, (right, 1 | -1 | 2)×k, …}}.
 * A right is written when set (1 true, -1 false; 2 not set) and, unless the
 * mask says it is set explicitly, unlike the role's default: for an object's
 * parts the "for attributes" flag, else the "for new objects" one. The
 * objects go by their uuid. */
var accountingDimensionSlot = FX._.accountingDimensionSlot, accountingDimensionName = FX._.accountingDimensionName;
var RIGHT_PARTS = /\.(Attribute|TabularSection|Dimension|Resource|StandardAttribute|StandardTabularSection|AccountingFlag|ExtDimensionAccountingFlag|AddressingAttribute|Table\.Field)$/;
function kindOfName(full) { return full.split('.').filter(function (x, i) { return i % 2 === 0; }).join('.'); }
/* uuid → right, over the kinds; a uuid known under several names in them stays out */
var anyRights = null;
function anyRight(RR) {
    if (anyRights && anyRights.of === RR) return anyRights.map;
    var map = {}, many = {};
    Object.keys(RR.names).forEach(function (kind) {
        var m = RR.names[kind];
        Object.keys(m).forEach(function (u) { if (map[u] && map[u] !== m[u]) many[u] = true; else map[u] = m[u]; });
    });
    Object.keys(many).forEach(function (u) { delete map[u]; });
    anyRights = { of: RR, map: map };
    return map;
}
var LINE_NUMBER_RIGHT_CODES = {
    Catalog: '-10', Document: '-10', ExchangePlan: '-10', ChartOfCharacteristicTypes: '-10', BusinessProcess: '-10', Task: '-10',
    DataProcessor: '-3', Report: '-3', ChartOfCalculationTypes: '-100'
};
function hiddenLineNumberRight(entry, names) {
    if (!Array.isArray(entry) || entry.length !== 2) return false;
    var h = entry[0], b = entry[1], field = h && h[3];
    if (!Array.isArray(h) || h.length !== 5 || h[0] !== '1' || typeof h[1] !== 'string' || !UUID.test(h[1]) || h[2] !== '1' ||
        !Array.isArray(field) || field.length !== 2 || !Object.values(LINE_NUMBER_RIGHT_CODES).includes(field[0]) ||
        field[1] !== '03f171e8-326f-41c6-9fa5-932a0b12cddf' || typeof h[4] !== 'string' || !/^[0-3]$/.test(h[4]) ||
        !Array.isArray(b) || b[0] !== '0' || (b.length !== 3 && b.length !== 5)) return false;
    if (names) {
        var section = /^([^.]+)\.[^.]+\.TabularSection\.[^.]+$/.exec(names[h[1]] || '');
        if (!section || LINE_NUMBER_RIGHT_CODES[section[1]] !== field[0]) return false;
    }
    var rights = rules().rights.names['Catalog.TabularSection.Attribute'];
    var seen = new Set();
    for (var i = 1; i < b.length; i += 2) {
        if (typeof b[i] !== 'string' || !/^(View|Edit)$/.test(rights[b[i]] || '') ||
            seen.has(b[i]) || (b[i + 1] !== '1' && b[i + 1] !== '-1')) return false;
        seen.add(b[i]);
    }
    return true;
}
function hiddenRoleRight(entry, names, defaultAttributes) {
    if (hiddenLineNumberRight(entry, names)) return true;
    // Older registers and catalogs can keep a redundant Read and an unsupported Insert denial on a standard attribute.
    if (defaultAttributes === false || !Array.isArray(entry) || entry.length !== 2) return false;
    var h = entry[0], b = entry[1], field = h && h[3];
    if (!Array.isArray(h) || h.length !== 5 || h[0] !== '1' || typeof h[1] !== 'string' || !UUID.test(h[1]) ||
        h[2] !== '1' || h[4] !== '1' || !Array.isArray(field) || field.length !== 2 || typeof field[0] !== 'string' ||
        field[1] !== '03f171e8-326f-41c6-9fa5-932a0b12cddf' || !Array.isArray(b) || b.length !== 5 || b[0] !== '0' ||
        b[1] !== '1c87578f-9e09-4ec0-a991-5629c87b1588' || b[2] !== '1' ||
        b[3] !== '33200740-82b0-4de7-8556-d3fb25ca4328' || b[4] !== '-1') return false;
    var owner = names && names[h[1]] || '';
    return (!names || /^InformationRegister\.[^.]+$/.test(owner)) && /^-[2-5]$/.test(field[0]) ||
        (!names || /^Catalog\.[^.]+$/.test(owner)) && /^(?:-[2-8]|-10|-13)$/.test(field[0]);
}
/* ownRole: a role of the extension's own, whose explicit falses the export does not write
 * (294 of 294 in the corpus' extensions; an adopted role writes them, 1568 of 1568) */
var CONFIGURATION_854_ADMIN_RIGHTS = {
    '51ba8628-5990-4de9-8604-de8d39eb9ee3': 'MainConfigurationChange',
    'dda4cf6e-2683-4236-aa92-4f5cbcca27a1': 'MainConfigurationRead',
    'c5e68b78-9f70-4e1e-b125-2a438b18fa65': 'ConfigurationExtensionsRead',
    'f2c94373-c301-4ac6-b5ac-15b3393f0e8a': 'UsersRead',
    '978ef320-d570-419e-bb4b-216150a956b3': 'Debug'
};
function configurationRoleDefaultRight(name, id, profile) {
    return /^(MainWindowMode\w+|AnalyticsSystemClient)$/.test(name) ||
        profile === '854' && Object.hasOwn(CONFIGURATION_854_ADMIN_RIGHTS, id);
}
function configuration854RightsOrder(base) {
    var order = base.slice();
    order.splice(order.indexOf('ExclusiveModeTerminationAtSessionStart') + 1, 0, ...Object.values(CONFIGURATION_854_ADMIN_RIGHTS));
    return order;
}
function staleConfigurationRoleRight(entry, names) {
    if (!Array.isArray(entry) || entry.length !== 2) return false;
    var h = entry[0], b = entry[1];
    if (!Array.isArray(h) || h.length !== 4 || h[0] !== '1' || h[2] !== '0' || h[3] !== '0' ||
        typeof h[1] !== 'string' || !UUID.test(h[1]) || h[1] === NIL ||
        names && !/^Configuration\.[^.]+$/.test(names[h[1]] || '') ||
        !Array.isArray(b) || b[0] !== '0' || b.length % 2 !== 1) return false;
    var rights = rules().rights.names, stale = false;
    for (var i = 1; i < b.length; i += 2) {
        var code = b[i];
        if (typeof code !== 'string' || b[i + 1] !== '1' && b[i + 1] !== '-1') return false;
        if (Object.hasOwn(rights.Configuration, code) || Object.hasOwn(CONFIGURATION_854_ADMIN_RIGHTS, code)) continue;
        if (!Object.hasOwn(rights.Catalog, code) && code !== 'c6de80da-a4f7-4ce9-bbeb-0b00ea564ec1') return false;
        stale = true;
    }
    return stale;
}
function unresolvedDataHistoryRights(b) {
    if (b.length !== 23 && b.length !== 29) return false;
    var names = rules().rights.names.InformationRegister, long = b.length === 29;
    var shortFlags = b[4] === '1' && b[8] === '1' ? ['1', '1', '1', '1'] : ['1', '-1', b[6], '-1'];
    if (!long && shortFlags[2] !== '1' && shortFlags[2] !== '-1') return false;
    var head = long ? ['Read', 'Update', 'View', 'Edit', 'TotalsControl'] : ['Read', 'Update', 'View', 'Edit'];
    var seen = new Set();
    for (var i = 1; i < b.length; i += 2) {
        var right = names[b[i]], index = (i - 1) / 2;
        if (!right || seen.has(right)) return false;
        if (index < head.length ? right !== head[index] || (long ? !/^(?:-1|1)$/.test(b[i + 1]) : b[i + 1] !== shortFlags[index])
            : !/DataHistory/.test(right) || b[i + 1] !== '-1') return false;
        seen.add(right);
    }
    return true;
}

function detachedRegisterRights(b, extension) {
    var change = extension && b[4] === '1' ? '1' : '-1';
    return b.length === 11 && b[1] === '1c87578f-9e09-4ec0-a991-5629c87b1588' && b[2] === '1' &&
        b[3] === '287b74b8-3a66-4a76-ba27-4f1f6a93770e' && b[4] === change &&
        b[5] === 'aa6448f2-be0f-42ea-ba26-1af7f52b5b65' && (b[6] === '1' || !extension && b[6] === '-1') &&
        b[7] === 'b7bab52d-c1b1-4bd8-8276-02db08d42352' && b[8] === change &&
        b[9] === '24abfe06-289a-48c5-8bb4-032c733e45c5' && b[10] === change;
}

// The platform keeps these role rows in the binary after the target is gone.
function unresolvedRoleRight(entry, extension) {
    if (!Array.isArray(entry) || entry.length !== 2) return false;
    var h = entry[0], b = entry[1];
    if (!Array.isArray(h) || h[0] !== '1' || typeof h[1] !== 'string' ||
        !UUID.test(h[1]) || !Array.isArray(b) || b[0] !== '0') return false;
    if (extension) {
        return h.length === 4 && h[1] !== NIL && h[2] === '0' && h[3] === '3' && detachedRegisterRights(b, true);
    }
    var field = h[3];
    if (h.length === 5 && h[2] === '1' && h[4] === '1' && Array.isArray(field) && field.length === 2 &&
        typeof field[0] === 'string' && /^-[1-9]\d*$/.test(field[0]) && field[1] === '03f171e8-326f-41c6-9fa5-932a0b12cddf') {
        if (b.length !== 5) return false;
        if (h[1] !== NIL && b[1] === '1c87578f-9e09-4ec0-a991-5629c87b1588' && b[2] === '-1' &&
            b[3] === '33200740-82b0-4de7-8556-d3fb25ca4328' && b[4] === '-1') return true;
        if (b[1] !== 'aa6448f2-be0f-42ea-ba26-1af7f52b5b65' ||
            b[3] !== 'b7bab52d-c1b1-4bd8-8276-02db08d42352') return false;
        if (b[2] === '1' && b[4] === '1') return h[1] !== NIL || field[0] === '-3' || field[0] === '-10';
        return b[2] === '-1' && b[4] === '-1';
    }
    if (h.length !== 4 || h[1] === NIL || h[2] !== '0') return false;
    if (h[3] === '1') {
        // The detached object's View and Edit entries keep their checked values.
        return b.length === 5 && b[1] === 'aa6448f2-be0f-42ea-ba26-1af7f52b5b65' &&
            b[3] === 'b7bab52d-c1b1-4bd8-8276-02db08d42352' &&
            (b[2] === '1' && /^(?:-1|1)$/.test(b[4]) || b[2] === '-1' && b[4] === '-1');
    }
    if (h[3] !== '0') return false;
    if (unresolvedDataHistoryRights(b)) return true;
    if (b.length === 3) return (b[1] === 'aa6448f2-be0f-42ea-ba26-1af7f52b5b65' ||
        b[1] === 'c6de80da-a4f7-4ce9-bbeb-0b00ea564ec1') && b[2] === '1';
    if (b.length === 5 && b[1] === '1c87578f-9e09-4ec0-a991-5629c87b1588') {
        return b[2] === '1' && b[3] === 'aa6448f2-be0f-42ea-ba26-1af7f52b5b65' && b[4] === '1';
    }
    if (b.length === 5) {
        var parameterRights = rules().rights.names.SessionParameter;
        if (parameterRights[b[1]] === 'Get' && parameterRights[b[3]] === 'Set') {
            return b[2] === '1' && (b[4] === '1' || b[4] === '-1');
        }
    }
    if (b.length === 9) {
        // Older register records put the editable rights before their read counterparts.
        var names = rules().rights.names.InformationRegister;
        return names[b[1]] === 'Edit' && names[b[3]] === 'Update' && names[b[5]] === 'View' && names[b[7]] === 'Read' &&
            b[2] === b[4] && (b[2] === '1' || b[2] === '-1') && b[6] === '1' && b[8] === '1';
    }
    if (b.length === 11) {
        // A register's stored Read, Update, View, Edit and TotalsControl rights.
        return detachedRegisterRights(b);
    }
    if (b.length === 25) {
        var catalog = rules().rights.names.Catalog;
        var order = ['Edit', 'Insert', 'Read', 'InteractiveDeleteMarked', 'Update', 'Delete', 'View', 'InputByString',
            'InteractiveInsert', 'InteractiveSetDeletionMark', 'InteractiveClearDeletionMark', 'InteractiveDelete'];
        return order.every(function (name, i) {
            return catalog[b[2 * i + 1]] === name && b[2 * i + 2] === (name === 'InteractiveDelete' ? '-1' : '1');
        });
    }
    if (b.length === 33) {
        var catalogRights = rules().rights.names.Catalog;
        var fullCatalogOrder = ['Read', 'Insert', 'Update', 'Delete', 'View', 'InteractiveInsert', 'Edit', 'InteractiveDelete',
            'InteractiveSetDeletionMark', 'InteractiveClearDeletionMark', 'InteractiveDeleteMarked', 'InputByString',
            'InteractiveDeletePredefinedData', 'InteractiveSetDeletionMarkPredefinedData',
            'InteractiveClearDeletionMarkPredefinedData', 'InteractiveDeleteMarkedPredefinedData'];
        return fullCatalogOrder.every(function (name, i) {
            return catalogRights[b[2 * i + 1]] === name && b[2 * i + 2] === '1';
        });
    }
    return b.length === 5 && b[1] === 'c6de80da-a4f7-4ce9-bbeb-0b00ea564ec1' &&
        b[3] === 'aa6448f2-be0f-42ea-ba26-1af7f52b5b65' && b[2] === b[4] && (b[2] === '-1' || b[2] === '1');
}
/* Two rights of older roles no standard attribute has any more: not in the platform's export (ИР, ТОИР: ibcmd 8.5.4). */
var EXTERNAL_SOURCE_RIGHTS = {
    ExternalDataSource: { 'c6de80da-a4f7-4ce9-bbeb-0b00ea564ec1': 'Use', '900e3c92-6e18-4874-846a-b28780b5b54c': 'Administration',
        'aad14f33-8a70-48dd-acd1-a661fe5b4263': 'StandardAuthenticationChange', '669fef9d-9d4c-4333-8237-66351429d935': 'SessionStandardAuthenticationChange',
        '963624dc-9b02-4c20-a3f0-015ac64c6d81': 'SessionOSAuthenticationChange' },
    'ExternalDataSource.Table': { '1c87578f-9e09-4ec0-a991-5629c87b1588': 'Read', '33200740-82b0-4de7-8556-d3fb25ca4328': 'Insert',
        '287b74b8-3a66-4a76-ba27-4f1f6a93770e': 'Update', 'c0028105-4cc1-41ca-aef1-bfbd8fc8f8c4': 'Delete',
        'aa6448f2-be0f-42ea-ba26-1af7f52b5b65': 'View', 'fb88c756-91c9-4351-9cdf-e027879886c6': 'InteractiveInsert',
        'b7bab52d-c1b1-4bd8-8276-02db08d42352': 'Edit', 'b53db6ed-6e5b-4035-8d24-f10083d646ed': 'InteractiveDelete',
        'b5f861d3-d9c5-45ec-98bf-0ed4d489a351': 'InputByString' }
};
var STALE_ATTRIBUTE_RIGHTS = { '1c87578f-9e09-4ec0-a991-5629c87b1588': true, '33200740-82b0-4de7-8556-d3fb25ca4328': true };
function rightsXml(ctx, t, notes, where, ownRole, onHiddenRight, onUnresolvedRight, onProjectedRights) {
    if (ctx.platformExport && COVERAGE.observer) COVERAGE.observer.role(t, where + '/Ext/Rights.xml', function (copy) { var left = []; return rightsXml(ctx, copy, left, where, ownRole) + left.join(NL); });
    else if (ctx.platformExport) {
        var unusual = COVERAGE.roleNote(t);
        if (unusual) notes.push(where + ': права: ' + unusual);
    }
    var RR = rules().rights;
    if (!RR || !Array.isArray(t) || !Array.isArray(t[1])) { notes.push(where + ': права не распознаны'); return null; }
    var fNew = t[3] === '1', fAttr = t[4] === '0' || t[4] === '1', fInd = t[5] === '1';
    var legacyHistory = !ctx.ext && ctx.compat > 0 && ctx.compat <= 80310 && /^(?:8|9|10)$/.test(t[0]);
    var objs = [];
    t[1].slice(1).forEach(function (it, index) {
        if (!Array.isArray(it) || !Array.isArray(it[0]) || !Array.isArray(it[1])) return;
        if (!ctx.ext && hiddenRoleRight(it, ctx.names, fAttr)) {
            if (onHiddenRight) onHiddenRight(it);
            return;
        }
        var h = it[0], ref = h[1], full = null, key = '';
        if (onUnresolvedRight && unresolvedRoleRight(it, ctx.ext) &&
            !ctx.names[ref] && !ctx.types[ref] && !ctx.has(ref) && !ctx.has(ref + '.0')) {
            onUnresolvedRight([index, it]);
            return;
        }
        /* a standard attribute also as {1, owner, 1, {code, 03f171e8…}, mask} */
        /* a standard tabular section {1, owner, 1, {code, 28db313d…}, mask} and its standard attribute
         * {1, owner, 2, {code, 28db313d…}, {code, 03f171e8…}, mask} (конфигурация А's and ERP's roles) */
        if (typeof ref === 'string' && Array.isArray(h[3]) && h[3][1] === STD_TS && ctx.names[ref]) {
            var tsOwner = ctx.names[ref], tsk = STD_TABULAR[kindOfName(tsOwner)] || {}, tsn = tsk[h[3][0]];
            var tsa = h[2] === '2' && Array.isArray(h[4]) ? (tsk.attributes || {})[h[4][0]] : null;
            if (tsn && (h[2] === '1' || tsa)) {
                full = tsOwner + '.StandardTabularSection.' + tsn + (tsa ? '.StandardAttribute.' + tsa : '');
                key = ref + ':' + (1000 + +h[3][0]) + (tsa ? ':' + (1000 + +h[4][0]) : '');
                ref = null;
            }
        }
        /* an extra dimension of an accounting register {1, owner, 2, {i, 03f171e8…}, {i, family}, mask}: after the register's other standard attributes */
        if (typeof ref === 'string' && h[2] === '2' && Array.isArray(h[3]) && Array.isArray(h[4]) &&
            h[3][0] === h[4][0] && h[3][1] === '03f171e8-326f-41c6-9fa5-932a0b12cddf' && /^AccountingRegister\.[^.]+$/.test(ctx.names[ref] || '')) {
            var dimension = accountingDimensionName(h[4].slice(0, 2));
            if (dimension) {
                full = ctx.names[ref] + '.StandardAttribute.' + dimension;
                key = ref + ':999:' + String(h[4][0]).padStart(16, '0') + (dimension.startsWith('ExtDimensionType') ? '1' : '0');
                ref = null;
            }
        }
        if (typeof ref === 'string' && Array.isArray(h[3]) && /^-\d+$/.test(h[3][0])) ref = [h[3][0], ref];
        if (full) { /* named above */ }
        else if (typeof ref === 'string') { full = ctx.names[ref]; key = ref; }
        else if (Array.isArray(ref) && ctx.names[ref[1]]) {
            var ownerFull = ctx.names[ref[1]], sn = ((rules().bag || {}).codes || {})[kindOfName(ownerFull).replace(/\./g, '/')];
            var n = sn && sn['{' + ref[0] + '}'];
            /* a role in the mode of 8.2.13 names the registration period as the period, in 8.2.16 no longer */
            if (n === 'RegistrationPeriod' && ctx.compat > 0 && ctx.compat < 80216) n = 'Period';
            if (n) { full = ownerFull + '.StandardAttribute.' + n; key = ref[1] + ':' + (1000 + +ref[0]); }
        }
        // The platform leaves the rights of an object out when the file does not hold it (БЛМ: one uuid in three roles).
        if (!full && ctx.platformExport && typeof ref === 'string' && h[1] === ref && ctx.hasElement && !ctx.hasElement(ref)) return;
        if (!full) { notes.push(where + ': объект прав не найден ' + S(h)); return; }
        var kind = kindOfName(full);
        // Retain the binary row but emit only applicable rights when old object cells occur on the configuration itself.
        var staleConfiguration = kind === 'Configuration' && !ctx.ext && staleConfigurationRoleRight(it, ctx.names);
        if (staleConfiguration && onHiddenRight) onHiddenRight(it);
        // A platform export sorts them in every mode (13 configurations with field lists, none unsorted).
        var legacyFields = ctx.platformExport || ctx.html82 || ctx.compat > 0 && ctx.compat < 80300;
        /* a subsystem three and more levels deep has the rights of a nested one */
        if (!RR.names[kind] && /^Subsystem(\.Subsystem){2,}$/.test(kind)) kind = 'Subsystem.Subsystem';
        var names = RR.names[kind] || {}, order = RR.order[kind] || [];
        var configuration854 = kind === 'Configuration' && ctx.profile === '854';
        if (configuration854) {
            names = Object.assign({}, names, CONFIGURATION_854_ADMIN_RIGHTS);
            order = configuration854RightsOrder(order);
        }
        // The rights of an external source and its tables (БЛМ; the ids of the source's own ones probed with ibcmd 8.5.4).
        if (EXTERNAL_SOURCE_RIGHTS[kind] && !RR.names[kind]) { names = EXTERNAL_SOURCE_RIGHTS[kind]; order = Object.values(names); }
        /* an interface of the ordinary application has one right (roles of 8.2: {0, c6de80da…, 1}) */
        if (kind === 'Interface' && !RR.names[kind]) { names = { 'c6de80da-a4f7-4ce9-bbeb-0b00ea564ec1': 'Use' }; order = ['Use']; }
        /* Tabular sections and their attributes share the View and Edit right IDs. */
        if (/\.(?:TabularSection(\.Attribute)?|StandardTabularSection(\.StandardAttribute)?)$/.test(kind) && !RR.names[kind]) {
            var tk = /Attribute$/.test(kind) ? 'Catalog.TabularSection.Attribute' : 'Catalog.TabularSection';
            names = RR.names[tk] || {}; order = RR.order[tk] || [];
        }
        /* a field of an external table has the rights of an attribute */
        if (/^ExternalDataSource\.(?:Table|Cube\.DimensionTable)\.Field$/.test(kind) && !RR.names[kind]) {
            names = RR.names['Catalog.Attribute'] || {}; order = RR.order['Catalog.Attribute'] || [];
        }
        /* a standard attribute has the rights of an attribute (View, Edit) */
        if (/\.StandardAttribute$/.test(kind) && !RR.names[kind]) {
            var ak = kind.replace(/StandardAttribute$/, 'Attribute');
            names = RR.names[ak] || RR.names['Catalog.Attribute'] || {}; order = RR.order[ak] || RR.order['Catalog.Attribute'] || [];
        }
        /* the configuration goes by the uuid of its descriptor */
        if (kind === 'Configuration' && ctx.rootId) key = ctx.rootId;
        var mask = +h[h.length - 1] || 0, def = RIGHT_PARTS.test(kind) ? fAttr : fNew;
        // The platform projects stored grants in an owned 8.5.4 configuration role regardless of the override bit.
        if (configuration854 && ownRole) mask |= 2;
        var b = it[1], rights = [], conds = {};
        var k = 1;
        if (b[0] === '1' && /^\d+$/.test(b[1])) k = 2;
        /* under the mask a true is written; a false only beside a true, when the default is false,
         * and never for the configuration (≈99.3 % of the corpus' rights) */
        var anyTrue = false, kEnd = k, restricted = {};
        while (kEnd + 1 < b.length && typeof b[kEnd] === 'string' && UUID.test(b[kEnd])) kEnd += 2;
        /* a right the record lacks (roles of 8.2) is the role's value for new objects,
         * false where the right it came from is false */
        var given = {}, extra = [];
        for (var q4 = k; q4 < kEnd; q4 += 2) given[names[b[q4]] || b[q4]] = b[q4 + 1];
        var adoptedConfigurationRights = kind === 'Configuration' && ctx.ext && !ownRole && mask === 3 &&
            order.every(function (name) { return Object.hasOwn(given, name); });
        Object.keys(names).forEach(function (u) {
            var name = names[u], base = DERIVED_RIGHTS[name];
            if (Object.hasOwn(given, name)) return;
            // The legacy record predates programmatic history rights. An explicit denial of both operations covers their history too.
            if (legacyHistory && given.Read === '-1' && given.Update === '-1' &&
                /^(ReadDataHistory(?:OfMissingData)?|UpdateDataHistory(?:OfMissingData|VersionComment)?)$/.test(name)) extra.push(u, '-1');
            else if (base && given[base] !== undefined) extra.push(u, given[base] === '1' && fNew ? '1' : '-1');
        });
        if (extra.length) { b = b.slice(0, kEnd).concat(extra, b.slice(kEnd)); kEnd += extra.length; }
        /* a right with a restriction is written whatever its value; a list without conditions
         * {right, {0}} (roles of 8.2) restricts nothing */
        if (/^\d+$/.test(b[kEnd])) for (var q2 = 0; q2 < +b[kEnd]; q2++) {
            var r2 = b[kEnd + 1 + q2];
            if (Array.isArray(r2) && !(Array.isArray(r2[1]) && r2[1][0] === '0')) restricted[r2[0]] = 1;
        }
        for (var q0 = k; q0 + 1 < b.length && typeof b[q0] === 'string' && UUID.test(b[q0]); q0 += 2) if (b[q0 + 1] === '1') anyTrue = true;
        for (; k + 1 < b.length && typeof b[k] === 'string' && UUID.test(b[k]); k += 2) {
            var v = b[k + 1];
            if (v !== '1' && v !== '-1') continue;
            if (!restricted[b[k]] && !(mask & 2) && (v === '1') === def) continue;
            /* an object with every right false is written too (34 of 34 with mask 3 and
             * setForNewObjects false in the corpus: reports of an adopted subsystem's role) */
            var preserveDenial = ctx.preserveOwnedRoleDenials && ownRole && kind === 'Configuration' && mask === 3 &&
                (def || !anyTrue || !configurationRoleDefaultRight(names[b[k]], b[k], ctx.profile));
            if (!restricted[b[k]] && (mask & 2) && v === '-1' && !adoptedConfigurationRights && !preserveDenial &&
                (kind === 'Configuration' || def || ownRole)) continue;
            var rn = names[b[k]];
            /* the rights of a kind are learned from the roles of a corpus, which may never
             * grant one of them (Update of a document, Edit of a catalog): a uuid that names
             * one right in every kind it is known in, and a right this kind has */
            if (!rn) { var other = anyRight(RR)[b[k]]; if (other && order.indexOf(other) >= 0) rn = other; }
            if (!rn) {
                if (!staleConfiguration && !(ctx.platformExport && /\.StandardAttribute$/.test(kind) && STALE_ATTRIBUTE_RIGHTS[b[k]]) &&
                    // A right of other kinds that this one does not have is left out (УПП: the insertion of a calculation register).
                    !(ctx.platformExport && order.length && anyRight(RR)[b[k]])) notes.push(where + ': неизвестное право ' + b[k] + ' у ' + kind);
                continue;
            }
            rights.push({ name: rn, value: v === '1', id: b[k] });
        }
        /* restrictions: m, {right, {1, {1, "condition", 0}}}×m */
        if (/^\d+$/.test(b[k])) for (var q = 0; q < +b[k]; q++) {
            var rr = b[k + 1 + q];
            /* the right's name as the rights' own: a uuid the kind's learned names miss goes by every kind's */
            var cn = Array.isArray(rr) ? names[rr[0]] || (function (o2) { return o2 && order.indexOf(o2) >= 0 ? o2 : null; })(anyRight(RR)[rr[0]]) : null;
            /* {n, {1, "condition", 0 | 1, {fields}}×n}: the empty general one is written alone only */
            if (!cn && ctx.platformExport && Array.isArray(rr) && Array.isArray(rr[1]) && rr[1][0] !== '0' && !anyRight(RR)[rr[0]]) notes.push(where + ': ограничение неизвестного права ' + rr[0] + ' у ' + full);
            if (cn && Array.isArray(rr[1])) {
                var cl = [];
                for (var q3 = 1; q3 <= +rr[1][0]; q3++) {
                    var c1 = rr[1][q3];
                    if (!Array.isArray(c1) || !isStr(c1[1])) { if (ctx.platformExport) notes.push(where + ': ограничение ' + cn + ' у ' + full + ' не распознано'); continue; }
                    var fl = [], unnamed = function (field) { if (ctx.platformExport) notes.push(where + ': поле ограничения ' + cn + ' у ' + full + ' не найдено ' + JSON.stringify(field)); };
                    /* a field: {{0}, {0, id} | {code}}, a standard one by its code */
                    c1.slice(3).forEach(function (f0) {
                        var cell = Array.isArray(f0) && f0[f0.length - 1];
                        if (!Array.isArray(cell)) return;
                        /* {{0, section}, {0}} a tabular section, {{0, section}, {0, attribute} | {-10}} its attribute or line number */
                        var section = f0.length === 2 && Array.isArray(f0[0]) && f0[0].length === 2 && ctx.names[f0[0][1]];
                        if (section && /\.TabularSection\.[^.]+$/.test(section)) {
                            var column = cell.length > 1 ? (ctx.names[cell[1]] || '').split('.').pop() : cell[0] === '0' ? '' :
                                ((((rules().bag || {}).codes || {})[kind + '/TabularSection'] || {})['{' + cell[0] + '}'] || (cell[0] === LINE_NUMBER_RIGHT_CODES[kind] ? 'LineNumber' : null));
                            if (column !== null && (column || cell[0] === '0' && cell.length === 1)) fl.push(section.split('.').pop() + (column ? '.' + column : ''));
                            else unnamed(f0);
                            return;
                        }
                        var fn = cell.length > 1 ? ctx.names[cell[1]] : null;
                        if (fn) fl.push(fn.split('.').pop());
                        else if (cell.length > 1) unnamed(f0);
                        else if (cell.length === 1) {
                            var sf = (((rules().bag || {}).codes || {})[kind] || {})['{' + cell[0] + '}'] || STD_ROW_ATTRIBUTES[cell[0]];
                            // Legacy RLS stores DataVersion even when the container was written by 8.3.
                            if (!sf && (ctx.html82 || legacyFields && DATA_VERSION_CODE[kind] === cell[0])) sf = 'DataVersion';
                            if (sf) fl.push(sf);
                            else unnamed(f0);
                        }
                    });
                    if (legacyFields) fl = Array.from(new Set(fl)).sort();
                    cl.push({ fields: fl, text: c1[1].s });
                }
                if (cl.length > 1) cl = cl.filter(function (c2) { return c2.text || c2.fields.length; });
                if (cl.length) conds[cn] = cl;
            }
        }
        /* a role stored before the main window modes and the analytics client has them true
         * (60 of 60 where the configuration's rights are written) */
        if (kind === 'Configuration' && (rights.length || !ctx.ext && anyTrue) && !((ctx.html82 || legacyHistory) && fNew)) {
            var seen = {}; for (var q1 = 1; q1 < b.length; q1++) if (typeof b[q1] === 'string') seen[b[q1]] = 1;
            Object.keys(names).forEach(function (u) {
                if (!seen[u] && /^(MainWindowMode\w+|AnalyticsSystemClient)$/.test(names[u])) rights.push({ name: names[u], value: true });
            });
        }
        if (kind === 'Configuration' && ctx.compat > 0 && ctx.compat < 80300 && !ctx.ext && t[0] === '6'
            && rights.length && given.Administration !== undefined) {
            // The 8.2 role record predates these configuration rights.
            var defaults = ['TechnicalSpecialistMode', 'SaveUserData'];
            if (given.Administration === '1') defaults.push('DataAdministration', 'ExclusiveModeTerminationAtSessionStart');
            defaults.forEach(function (name) {
                if (!Object.hasOwn(given, name)) rights.push({ name: name, value: true });
            });
        }
        if (configuration854 && (!ctx.ext || ownRole)) {
            // Legacy configuration rows in owned extension roles also inherit omitted rights from Administration.
            var administration = rights.find(function (right) { return right.name === 'Administration'; });
            if (administration) {
                Object.values(CONFIGURATION_854_ADMIN_RIGHTS).forEach(function (name) {
                    if (!Object.hasOwn(given, name)) rights.push({ name: name, value: administration.value });
                });
            }
        }
        rights.sort(function (a, c) { return order.indexOf(a.name) - order.indexOf(c.name); });
        if (onProjectedRights) onProjectedRights(index, rights.map(function (right) { return right.id; }).filter(Boolean));
        if (!rights.length) return;
        objs.push({ key: key, full: full, rights: rights, conds: conds });
    });
    objs.sort(function (a, c) { return a.key < c.key ? -1 : a.key > c.key ? 1 : 0; });
    var ver = extVersion(ctx);
    var out = ['<Rights xmlns="http://v8.1c.ru/8.2/roles" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="Rights" version="' + ver + '">',
        '\t<setForNewObjects>' + fNew + '</setForNewObjects>', '\t<setForAttributesByDefault>' + fAttr + '</setForAttributesByDefault>',
        '\t<independentRightsOfChildObjects>' + fInd + '</independentRightsOfChildObjects>'];
    objs.forEach(function (o) {
        out.push('\t<object>', '\t\t<name>' + esc(o.full) + '</name>');
        o.rights.forEach(function (r) {
            out.push('\t\t<right>', '\t\t\t<name>' + r.name + '</name>', '\t\t\t<value>' + r.value + '</value>');
            (o.conds[r.name] || []).forEach(function (c2) {
                out.push('\t\t\t<restrictionByCondition>');
                c2.fields.forEach(function (f2) { out.push('\t\t\t\t<field>' + esc(f2) + '</field>'); });
                /* an empty condition is an empty element (none of the corpus' rights writes <condition></condition>) */
                out.push(!c2.text ? '\t\t\t\t<condition/>' : '\t\t\t\t<condition>' + text(c2.text) + '</condition>', '\t\t\t</restrictionByCondition>');
            });
            out.push('\t\t</right>');
        });
        out.push('\t</object>');
    });
    /* the role's templates: {n, {"name", "condition"}×n} */
    var tp = t[2];
    if (Array.isArray(tp) && /^\d+$/.test(tp[0])) for (var i = 1; i <= +tp[0]; i++) {
        var x = tp[i];
        if (Array.isArray(x) && isStr(x[0]) && isStr(x[1])) out.push('\t<restrictionTemplate>', '\t\t<name>' + esc(x[0].s) + '</name>', x[1].s ? '\t\t<condition>' + text(x[1].s) + '</condition>' : '\t\t<condition/>', '\t</restrictionTemplate>');
        else notes.push(where + ': шаблон ограничения не распознан');
    }
    out.push('</Rights>');
    return documentOf(out);
}
/* A command interface (a subsystem's <id>.1): {5 or 7, visibility, placement, order, subsystems, groups, …},
 * each section "0" or "1, n, item×n": visibility ({ref}, {0, {0, {"B", common}, k, (role, {"B", v})×k}}),
 * placement ({ref}, group, place), order (group, {ref}), subsystems (id), groups (group).
 * A ref {0, id}: a command, or an object's main standard command. */
function ciParse(t) {
    if (!Array.isArray(t) || (t[0] !== '5' && t[0] !== '7')) return null;
    var i = 1, out = {};
    function section(size) {
        var f = t[i++], list = [];
        if (f === '0') return list;
        if (f !== '1') throw new Error('раздел ' + f);
        var count = t[i++], n = +count;
        if (!/^\d+$/.test(count) || n > Math.floor((t.length - i) / size)) throw new Error('размер раздела');
        for (var k = 0; k < n; k++) { list.push(t.slice(i, i + size)); i += size; }
        return list;
    }
    try {
        out.visibility = section(2); out.placement = section(3); out.order = section(2); out.subsystems = section(1); out.groups = section(1);
        out.subsystemVisibility = i < t.length ? section(2) : [];
    } catch (e) { return null; }
    return out;
}
function ciRef(ctx, ref, CI) {
    if (!Array.isArray(ref) || !UUID.test(ref[1])) return null;
    var full = ctx.names[ref[1]];
    if (!full) return null;
    if (/\.(Command)\.[^.]+$/.test(full) || /^CommonCommand\./.test(full)) return ref[0] === '0' ? full : null;
    var s = (CI.std || {})[kindOfName(full) + ' ' + ref[0]];
    /* the export writes those, and refuses the name on loading ("Неизвестная команда") */
    if (s && ctx.noStdCommands && ctx.noStdCommands[ref[1]]) return ref[0] + ':' + ref[1];
    if (s === 'CreateFolder' && ctx.tableLacks?.[full]?.IsFolder) return ref[0] + ':' + ref[1];
    if (s === 'Open' && ctx.noProcessorOpenCommand?.[ref[1]]) return ref[0] + ':' + ref[1];
    /* a register written by its recorder has no Create (конфигурация А: the export writes the cells) */
    if (s === 'Create' && ctx.recorderOnly && ctx.recorderOnly[ref[1]]) return ref[0] + ':' + ref[1];
    return s ? full + '.StandardCommand.' + s : null;
}
function ciGroup(ctx, g, CI) { return ctx.names[g] || (CI.groups || {})[g] || null; }
function ciXml(ctx, t, notes, where) {
    var CI = rules().ci || {}, c = ciParse(t);
    if (!c) { notes.push(where + ': командный интерфейс не распознан'); return null; }
    var ver = extVersion(ctx), bad = 0;
    var out = ['<CommandInterface xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="' + ver + '">'];
    function name(ref) {
        // The platform writes a single numeric cell as the command name.
        if (Array.isArray(ref) && ref.length === 1 && /^-?\d+$/.test(ref[0])) return ref[0];
        // A well-formed reference without a symbolic name has a reversible native XML representation.
        if (Array.isArray(ref) && ref.length === 2 && /^-?\d+$/.test(ref[0]) && UUID.test(ref[1])) {
            return ciRef(ctx, ref, CI) || ref[0] + ':' + ref[1];
        }
        bad++;
        return Array.isArray(ref) ? (ref.length > 1 ? ref[0] + ':' + ref[1] : String(ref[0])) : '?';
    }
    function group(g) {
        var n = ciGroup(ctx, g, CI);
        if (n) return n;
        if (UUID.test(g)) return g;
        bad++;
        return '?' + g;
    }
    function bool(b) { return Array.isArray(b) && b[1] === '1' ? 'true' : 'false'; }
    function visibility(section, row, entries, resolve) {
        if (!entries.length) return;
        out.push('\t<' + section + '>');
        entries.forEach(function (x) {
            var v = x[1] && x[1][1], common = v && v[1], k = v ? +v[2] : 0;
            if (v && (!Array.isArray(v) || !/^\d+$/.test(v[2]) || k > Math.floor((v.length - 3) / 2))) {
                notes.push(where + ': не распознана видимость командного интерфейса');
                return;
            }
            out.push('\t\t<' + row + ' name="' + esc(resolve(x[0])) + '">', '\t\t\t<Visibility>', '\t\t\t\t<xr:Common>' + bool(common) + '</xr:Common>');
            /* a role the extension does not hold: the export names it by its uuid (ESD's subsystem) */
            for (var q = 0; q < k; q++) out.push('\t\t\t\t<xr:Value name="' + esc(ctx.names[v[3 + 2 * q]] || v[3 + 2 * q]) + '">' + bool(v[4 + 2 * q]) + '</xr:Value>');
            out.push('\t\t\t</Visibility>', '\t\t</' + row + '>');
        });
        out.push('\t</' + section + '>');
    }
    visibility('CommandsVisibility', 'Command', c.visibility, name);
    if (c.placement.length) {
        out.push('\t<CommandsPlacement>');
        c.placement.forEach(function (x) { out.push('\t\t<Command name="' + esc(name(x[0])) + '">', '\t\t\t<CommandGroup>' + esc(group(x[1])) + '</CommandGroup>', '\t\t\t<Placement>' + ((CI.place || {})[x[2]] || '?' + x[2]) + '</Placement>', '\t\t</Command>'); });
        out.push('\t</CommandsPlacement>');
    }
    if (c.order.length) {
        out.push('\t<CommandsOrder>');
        c.order.forEach(function (x) { out.push('\t\t<Command name="' + esc(name(x[1])) + '">', '\t\t\t<CommandGroup>' + esc(group(x[0])) + '</CommandGroup>', '\t\t</Command>'); });
        out.push('\t</CommandsOrder>');
    }
    visibility('SubsystemsVisibility', 'Subsystem', c.subsystemVisibility, function (id) { return ctx.names[id] || id; });
    if (c.subsystems.length) {
        out.push('\t<SubsystemsOrder>');
        c.subsystems.forEach(function (x) { out.push(x[0] === NIL ? '\t\t<Subsystem/>' : '\t\t<Subsystem>' + esc(ctx.names[x[0]] || x[0]) + '</Subsystem>'); });
        out.push('\t</SubsystemsOrder>');
    }
    if (c.groups.length) {
        out.push('\t<GroupsOrder>');
        c.groups.forEach(function (x) { out.push('\t\t<Group>' + esc(group(x[0])) + '</Group>'); });
        out.push('\t</GroupsOrder>');
    }
    /* nothing set: the export writes no file */
    if (out.length === 1) return null;
    out.push('</CommandInterface>');
    if (bad) notes.push(where + ': в командном интерфейсе не опознано ссылок: ' + bad);
    return documentOf(out);
}
var UTF8_BOM = new Uint8Array([0xef, 0xbb, 0xbf]);
function concatBytes(a, b) { var o = new Uint8Array(a.length + b.length); o.set(a, 0); o.set(b, a.length); return o; }
/* A scheduled job's schedule (<id>.0): {begin date, end date, begin time, end time, completion time,
 * completion interval, repeat period in day, repeat pause, n, week day×n, week day in month,
 * day in month, m, month×m, weeks period, days repeat period, k, {detailed schedule}×k} */
function decodeSchedule(v, depth) {
    depth = depth || 0;
    if (!Array.isArray(v) || v.length < 15 || depth >= 32) return null;
    var dates = v.slice(0, 5);
    if (!dates.every(function (s) { return typeof s === 'string' && /^\d{14}$/.test(s); })) return null;
    function date(s) { return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8); }
    function time(s) { return s.slice(8, 10) + ':' + s.slice(10, 12) + ':' + s.slice(12, 14); }
    function integer(s) {
        if (typeof s !== 'string' || !/^-?\d+$/.test(s) || !Number.isSafeInteger(+s)) return null;
        return +s;
    }
    var i = 8;
    function list() {
        var count = integer(v[i++]);
        if (count === null || count < 0 || count > v.length - i) return null;
        var items = v.slice(i, i + count);
        i += count;
        return items;
    }
    var weekDays = list();
    if (!weekDays) return null;
    var weekDayInMonth = integer(v[i++]), dayInMonth = integer(v[i++]);
    var months = list();
    if (!months) return null;
    var weeksPeriod = integer(v[i++]), daysRepeatPeriod = integer(v[i++]);
    var children = list();
    if (!children || i !== v.length) return null;
    var completionInterval = integer(v[5]), repeatPeriodInDay = integer(v[6]), repeatPause = integer(v[7]);
    var detailedDailySchedules = children.map(function (item) { return decodeSchedule(item, depth + 1); });
    weekDays = weekDays.map(integer);
    months = months.map(integer);
    if ([completionInterval, repeatPeriodInDay, repeatPause, weekDayInMonth, dayInMonth, weeksPeriod, daysRepeatPeriod]
        .concat(weekDays, months, detailedDailySchedules).includes(null)) return null;
    return {
        beginDate: date(dates[0]), endDate: date(dates[1]), beginTime: time(dates[2]), endTime: time(dates[3]),
        completionTime: time(dates[4]), completionInterval: completionInterval, repeatPeriodInDay: repeatPeriodInDay,
        repeatPause: repeatPause, weekDays: weekDays, weekDayInMonth: weekDayInMonth, dayInMonth: dayInMonth,
        months: months, weeksPeriod: weeksPeriod, daysRepeatPeriod: daysRepeatPeriod, detailedDailySchedules: detailedDailySchedules
    };
}

function scheduleXml(ctx, t, notes, where) {
    function one(v, tag, tabs) {
        var wd = v.weekDays, mo = v.months, det = v.detailedDailySchedules;
        var attrs = 'BeginDate="' + v.beginDate + '" EndDate="' + v.endDate + '" BeginTime="' + v.beginTime + '" EndTime="' + v.endTime + '" CompletionTime="' + v.completionTime
            + '" CompletionInterval="' + v.completionInterval + '" RepeatPeriodInDay="' + v.repeatPeriodInDay + '" RepeatPause="' + v.repeatPause + '" WeekDayInMonth="' + v.weekDayInMonth + '" DayInMonth="' + v.dayInMonth + '" WeeksPeriod="' + v.weeksPeriod + '" DaysRepeatPeriod="' + v.daysRepeatPeriod + '"';
        var out = [tabs + '<' + tag + ' ' + attrs + '>', tabs + '\t' + (wd.length ? '<ent:WeekDays>' + wd.join(' ') + '</ent:WeekDays>' : '<ent:WeekDays/>'), tabs + '\t' + (mo.length ? '<ent:Months>' + mo.join(' ') + '</ent:Months>' : '<ent:Months/>')];
        for (var q = 0; q < det.length; q++) out = out.concat(one(det[q], 'ent:DetailedDailySchedules', tabs + '\t'));
        return out.concat([tabs + '</' + tag + '>']);
    }
    var schedule = decodeSchedule(t);
    if (!schedule) { notes.push(where + ': расписание не распознано'); return null; }
    var lines = one(schedule, 'Schedule', '\t');
    var ver = extVersion(ctx);
    return documentOf(['<JobSchedule xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:ent="http://v8.1c.ru/8.1/data/enterprise" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="' + ver + '">'].concat(lines, ['</JobSchedule>']));
}
/* Predefined items (<id> + the kind's suffix): the columns {k, ({col, "", {"Pattern", t}, "", 0})×k},
 * then {2, k, (col, field)×k, {1, n, row×n}}; a row {2, level, k, value×k, has children, [{1, n, row×n}]}.
 * The first row is the root: its children are the items. */
var PREDEF_REF = 'ae135932-4f94-44df-92c1-c91f15a92848';
function predefTable(t) {
    var cols = null, data = null;
    (function find(v) {
        if (cols || !Array.isArray(v)) return;
        for (var i = 0; i + 1 < v.length; i++) {
            var c = v[i], d = v[i + 1];
            if (Array.isArray(c) && /^\d+$/.test(c[0]) && +c[0] === c.length - 1 && c.length > 1 && Array.isArray(d) && d[0] === '2'
                && c.slice(1).every(function (x) { return Array.isArray(x) && Array.isArray(x[2]) && isStr(x[2][0]) && x[2][0].s === 'Pattern'; })) { cols = c; data = d; return; }
        }
        v.forEach(find);
    })(t);
    if (!cols) return null;
    /* {2, k, (value index, column)×k, rows}: which value of a row is which column */
    var k = +data[1], at = {};
    for (var q = 0; q < k; q++) at[data[3 + 2 * q]] = +data[2 + 2 * q];
    var list = function (l) {
        var out = [];
        if (!Array.isArray(l)) return out;
        for (var i = 2; i < 2 + +l[1]; i++) {
            var r = l[i], n = +r[2], vals = r.slice(3, 3 + n), by = {};
            Object.keys(at).forEach(function (c) { by[c] = vals[at[c]]; });
            out.push({ vals: vals, by: by, kids: r[3 + n] === '1' ? list(r[4 + n]) : [] });
        }
        return out;
    };
    return { columns: cols.slice(1), cols: cols.slice(1).map(function (x) { return x[0]; }), named: cols.slice(1).reduce(function (o, x) { if (isStr(x[1]) && UUID.test(x[1].s)) o[x[0]] = x[1].s; return o; }, {}), rows: list(data[2 + 2 * k]) };
}
/* a chart of accounts: its columns by number (the flags' columns are named by the flag's id) */
var ACCOUNT_COLS = { 0: '@ref', 1: 'Name', 2: 'Code', 3: 'Description', 4: 'AccountType', 5: 'OffBalance', 6: 'ExtDimensionTypes', 10000: 'Order' };
/* the state of an item in an extension, its last number column */
var PREDEFINED_STATES = { 0: 'Native', 1: 'AdoptedNotify', 2: 'AdoptedCheck' };
var ACCOUNT_TYPE_ID = '872f7198-7083-4e3e-b57e-a2a9802c769e';
var ACCOUNT_TYPE = { 0: 'Active', 1: 'Passive', 2: 'ActivePassive' };
function predefCols(kind, PD, tb) {
    if (kind === 'ChartOfAccounts') { var o = {}; tb.cols.forEach(function (c) { o[c] = tb.named[c] ? '@flag' : ACCOUNT_COLS[c]; }); return o; }
    return PD.cols;
}
/* the predefined items of every object by id → "Kind.Object.Name": values refer to them */
function indexPredefined(ctx, kind, full, t) {
    var PD = ((rules().predef || {})[kind]) || null, tb = PD && predefTable(t);
    if (!tb) return;
    var cols = predefCols(kind, PD, tb), refCol = null, nameCol = null;
    Object.keys(cols).forEach(function (c) { if (cols[c] === '@ref') refCol = c; if (cols[c] === 'Name') nameCol = c; });
    (function walk(rows) {
        rows.forEach(function (r) {
            var v = r.by[refCol], n = r.by[nameCol];
            var id = Array.isArray(v) && Array.isArray(v[2]) ? v[2][1] : null;
            if (id && id !== NIL && Array.isArray(n) && isStr(n[1]) && n[1].s) {
                (ctx.predefined || (ctx.predefined = {}))[id] = full + '.' + n[1].s;
                /* the same id in several objects (one copied from another): each owner's item */
                ((ctx.predefinedBy || (ctx.predefinedBy = {}))[id] || (ctx.predefinedBy[id] = {}))[full] = full + '.' + n[1].s;
            }
            walk(r.kids);
        });
    })(tb.rows);
}
function predefinedRows(kind, table) {
    return kind !== 'ChartOfCalculationTypes' && table.rows.length === 1 ? table.rows[0].kids : table.rows;
}
function emptyPredefined(kind, record) {
    var table = predefTable(record);
    return !!table && predefinedRows(kind, table).length === 0;
}
function predefXml(ctx, kind, t, notes, where, belong, options) {
    var PD = ((rules().predef || {})[kind]) || null, tb = predefTable(t);
    if (!PD || !tb) { notes.push(where + ': предопределённые не распознаны'); return null; }
    var items = predefinedRows(kind, tb);
    if (!items.length) return null;
    var ver = extVersion(ctx), bad = 0;
    var out = ['<PredefinedData xmlns="http://v8.1c.ru/8.3/xcf/predef" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="' + PD.head + '" version="' + ver + '">'];
    function value(tag, v) {
        if (tag === 'Type') {
            var tl = CONV.type('Type', v && v[2], ctx);
            if (Array.isArray(v) && Array.isArray(v[2]) && v[2].length === 1) return ['<Type/>'];
            if (!tl) { bad++; return ['<Type/>']; }
            /* the prefix counts the depth of the element: d4p1 at the top, two more per nested item */
            var tls = tl.split(NL), pfx = 'd' + (3 + itemDepth) + 'p1', lv = 0;
            return tls.map(function (l) {
                if (/^<\//.test(l)) lv--;
                var line = new Array(lv + 1).join('\t') + l.replace('<v8:Type>cfg:', '<v8:Type xmlns:' + pfx + '="http://v8.1c.ru/8.1/data/enterprise/current-config">' + pfx + ':');
                if (/^<[^\/?!][^>]*[^\/]>$/.test(l) && !/<\//.test(l)) lv++;
                return line;
            });
        }
        if (!Array.isArray(v) || !isStr(v[0])) { bad++; return []; }
        if (v[0].s === 'S') {
            var stringValue = isStr(v[1]) ? v[1].s : '';
            if (tag === 'Code' && options?.codeLength) {
                stringValue = stringValue.slice(0, options.codeLength);
                if (options.fixedCode) stringValue = stringValue.padEnd(options.codeLength);
            }
            return [stringValue ? '<' + tag + '>' + text(stringValue) + '</' + tag + '>' : '<' + tag + '/>'];
        }
        if (v[0].s === 'B') return ['<' + tag + '>' + (v[1] === '1' ? 'true' : 'false') + '</' + tag + '>'];
        /* a number's code is typed (its column holds a string or a number) */
        // A catalog whose codes became strings keeps numbers in the value table (Альфа: Качество).
        if (v[0].s === 'N' && tag === 'Code' && options?.codeLength) return value(tag, [{ s: 'S' }, { s: String(v[1]) }]);
        if (v[0].s === 'N') return [tag === 'Code' ? '<Code xsi:type="xs:decimal">' + v[1] + '</Code>' : '<' + tag + '>' + v[1] + '</' + tag + '>'];
        bad++; return [];
    }
    var COLS = predefCols(kind, PD, tb);
    if (kind === 'ChartOfCharacteristicTypes' && ctx.onPredefinedCodeLength) {
        var column = tb.columns.find(function (c) { return COLS[c[0]] === 'Code'; });
        var type = column && column[2][1];
        // The value table can retain a fixed width that differs from the descriptor's current code length.
        if (Array.isArray(type) && isStr(type[0]) && type[0].s === 'S' && type[2] === '0' && /^[1-9]\d*$/.test(type[1])) {
            ctx.onPredefinedCodeLength(where + '/Ext/Predefined.xml', type[1]);
        }
    }
    function flagLines(tabs, row, named, declaredFlags) {
        var fl = [], values = new Map();
        Object.keys(named).forEach(function (c) { values.set(named[c], row[c]); });
        // A value table written before a flag was declared has no column for it.
        (declaredFlags || []).forEach(function (id) {
            if (!values.has(id)) values.set(id, undefined);
        });
        var order = options?.flagOrder, unknown = order?.size || 0;
        Array.from(values.keys()).sort(function (a, b) {
            return (order?.get(a) ?? unknown) - (order?.get(b) ?? unknown);
        }).forEach(function (id) {
            var v = values.get(id), n = ctx.names[id];
            if (!n) { bad++; return; }
            fl.push(tabs + '\t<Flag ref="' + esc(n) + '">' + (Array.isArray(v) && v[1] === '1' ? 'true' : 'false') + '</Flag>');
        });
        return fl.length ? [tabs + '<AccountingFlags>'].concat(fl, [tabs + '</AccountingFlags>']) : [tabs + '<AccountingFlags/>'];
    }
    /* the account's ext dimensions: a table of its own {9, {columns}, {2, k, map, rows}, …} */
    function extDims(tabs, v) {
        var sub = Array.isArray(v) && Array.isArray(v[2]) ? predefTable(v[2]) : null;
        if (!sub || !sub.rows.length) return [tabs + '<ExtDimensionTypes/>'];
        var lines = [tabs + '<ExtDimensionTypes>'];
        sub.rows.forEach(function (r) {
            var ref = r.by[0], id = Array.isArray(ref) && Array.isArray(ref[2]) ? ref[2][1] : null, n = id && ctx.predefined && ctx.predefined[id];
            if (!n && UUID.test(id || '')) n = id;
            if (!n) bad++;
            lines.push(tabs + '\t<ExtDimensionType name="' + esc(n || id) + '">', tabs + '\t\t<Turnover>' + (Array.isArray(r.by[1]) && r.by[1][1] === '1' ? 'true' : 'false') + '</Turnover>');
            lines.push.apply(lines, flagLines(tabs + '\t\t', r.by, sub.named));
            lines.push(tabs + '\t</ExtDimensionType>');
        });
        return lines.concat([tabs + '</ExtDimensionTypes>']);
    }
    var itemDepth = 1;
    // Only an item of an adopted object names its state in the extension.
    var adopted = ctx.ext && belong !== undefined && String(belong) !== '0';
    function item(r, depth) {
        var tabs = new Array(depth + 1).join('\t'), by = {}, id = null, ext;
        itemDepth = depth;
        tb.cols.forEach(function (c) {
            var tag = COLS[c], v = r.by[c];
            if (tag === '@ref') id = Array.isArray(v) && Array.isArray(v[2]) ? v[2][1] : null;
            else if (tag === '@flag') return;
            else if (tag) by[tag] = v;
            else if (Array.isArray(v) && isStr(v[0]) && v[0].s === 'N') {
                if (adopted && !(ext = PREDEFINED_STATES[v[1]] || null)) bad++;
            }
        });
        /* an item of an adopted object in a record without the state column is checked as adopted (Ремонты: УчетныеЗаписиЭлектроннойПочты) */
        if (ext === undefined && adopted) ext = 'AdoptedCheck';
        out.push(tabs + '<Item id="' + id + '">');
        PD.order.forEach(function (tag) {
            if (tag === 'ExtensionState') { if (ext) out.push(tabs + '\t<ExtensionState>' + ext + '</ExtensionState>'); return; }
            if (tag === 'AccountType') { var at = by.AccountType; out.push(tabs + '\t<AccountType>' + (ACCOUNT_TYPE[Array.isArray(at) ? at[1] : ''] || '?') + '</AccountType>'); return; }
            if (tag === 'AccountingFlags') { out.push.apply(out, flagLines(tabs + '\t', r.by, tb.named, !ctx.ext && options?.accountingFlags)); return; }
            if (tag === 'ExtDimensionTypes') {
                var dimensions = by.ExtDimensionTypes;
                if (Array.isArray(dimensions) && dimensions.length === 1 && isStr(dimensions[0]) && dimensions[0].s === 'U') return;
                out.push.apply(out, extDims(tabs + '\t', dimensions));
                return;
            }
            if (tag === 'ChildItems') {
                if (!r.kids.length) return;
                out.push(tabs + '\t<ChildItems>');
                r.kids.forEach(function (k) { item(k, depth + 2); });
                itemDepth = depth;
                out.push(tabs + '\t</ChildItems>');
                return;
            }
            if (!(tag in by)) return;
            value(tag, by[tag]).forEach(function (l) { out.push(tabs + '\t' + l); });
            /* a calculation type's lists after its flag: columns 6, 7, 8 are tables of the types it is displaced by, based on, led by
             * (the build's order); only a list with rows is written (БСП: ОкладПоДням displaced by ОплатаКомандировки) */
            if (tag === 'ActionPeriodIsBase' && kind === 'ChartOfCalculationTypes') ['Displaced', 'Base', 'Leading'].forEach(function (list, li) {
                var lv = r.by[String(6 + li)], sub = Array.isArray(lv) && Array.isArray(lv[2]) ? predefTable(lv[2]) : null;
                if (!sub || !sub.rows.length) return;
                out.push(tabs + '\t<' + list + '>');
                sub.rows.forEach(function (sr) {
                    var ref = sr.by[sub.cols[0]], rid = Array.isArray(ref) && Array.isArray(ref[2]) ? ref[2][1] : null, rn = rid && ctx.predefined && ctx.predefined[rid];
                    if (!rn) bad++;
                    out.push(tabs + '\t\t<CalculationType>' + esc(rn || rid) + '</CalculationType>');
                });
                out.push(tabs + '\t</' + list + '>');
            });
        });
        out.push(tabs + '</Item>');
    }
    items.forEach(function (r) { item(r, 1); });
    out.push('</PredefinedData>');
    if (bad) notes.push(where + ': в предопределённых не переведено значений: ' + bad);
    return documentOf(out);
}
function predefinedOptions(ctx, o, metadata) {
    var options = {}, rec = metadata.record, props = metadata.rules?.props;
    if (o.kind === 'Catalog' && (!ctx.ext || o.belong === '0') && props?.CodeType && props.CodeLength &&
        property('CodeType', props.CodeType, rec, ctx) === '<CodeType>String</CodeType>') {
        // The metadata width can differ from the older width retained in the value table.
        var length = /^<CodeLength>(\d{1,4})<\/CodeLength>$/.exec(property('CodeLength', props.CodeLength, rec, ctx));
        if (length) options.codeLength = Number(length[1]);
        options.fixedCode = props.CodeAllowedLength &&
            property('CodeAllowedLength', props.CodeAllowedLength, rec, ctx) === '<CodeAllowedLength>Fixed</CodeAllowedLength>';
    }
    if (o.kind === 'ChartOfAccounts') {
        options.flagOrder = new Map();
        options.accountingFlags = [];
        ['AccountingFlag', 'ExtDimensionAccountingFlag'].forEach(function (kind) {
            (metadata.members[kind] || []).forEach(function (member) {
                var head = Array.isArray(member) ? headPath(member, null) : null;
                var id = typeof member === 'string' ? member : head?.at(-1)[1][2];
                if (id && !options.flagOrder.has(id)) {
                    options.flagOrder.set(id, options.flagOrder.size);
                    if (kind === 'AccountingFlag') options.accountingFlags.push(id);
                }
            });
        });
    }
    return options;
}
function roleFiles(ctx, o, base, tree, files, notes, metadata) {
    var PD = (rules().predef || {})[o.kind];
    if (PD) return tree(o.id + PD.suffix).then(function (t) {
        if (!t) return;
        var x = predefXml(ctx, o.kind, t, notes, base, o.belong, predefinedOptions(ctx, o, metadata));
        if (x) files[base + '/Ext/Predefined.xml'] = x;
        if (o.kind === 'Catalog' && ctx.onCfCatalogPredefinedLayout && (x || emptyPredefined(o.kind, t))) {
            ctx.onCfCatalogPredefinedLayout(o.id + PD.suffix, t);
        }
        if (o.kind === 'ChartOfCharacteristicTypes' && x) ctx.onCfCharacteristicPredefinedLayout?.(o.id + PD.suffix, t);
    });
    if (o.kind === 'Subsystem') return tree(o.id + '.1').then(function (t) {
        if (!t) return;
        var x = ciXml(ctx, t, notes, base);
        if (x) files[base + '/Ext/CommandInterface.xml'] = x;
    });
    /* a common picture: <id>.0 {1, {load transparent, 0, x, y}, picture}; a pixel when x ≥ 0 */
    if (o.kind === 'CommonPicture') return tree(o.id + '.0').then(function (t) {
        if (!t || !P.pictureContent) return;
        var f = Array.isArray(t) && Array.isArray(t[1]) ? t[1] : [], x = +f[2], y = +f[3];
        var pc = P.pictureContent(t, { loadTransparent: f[0] === '1', transparentPixel: x >= 0 && y >= 0 ? { x: x, y: y } : null });
        if (!pc) return;
        var ver = extVersion(ctx);
        files[base + '/Ext/Picture.xml'] = documentOf(['<ExtPicture xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="' + ver + '">', '\t<Picture>'].concat(pc.xml.map(function (l) { return '\t\t' + l; }), ['\t</Picture>', '</ExtPicture>']));
        if (pc.file) files[base + '/Ext/Picture/' + pc.file.name] = pc.file.data;
    });
    if (o.kind !== 'Role') return Promise.resolve();
    return tree(o.id + '.0').then(function (t) {
        if (!t) return;
        var file = base + '/Ext/Rights.xml', rows, unresolved;
        var projectedRights = ctx.onCfRoleLayout && [];
        var x = rightsXml(ctx, t, notes, base, ctx.ext && String(o.belong) === '0',
            ctx.onLineNumberRights && function (right) { (rows ||= []).push(right); },
            ctx.onUnresolvedRoleRights && function (right) { (unresolved ||= []).push(right); },
            projectedRights && function (index, ids) { projectedRights[index] = ids; });
        if (x) {
            files[file] = x;
            ctx.onCfRoleLayout?.(o.id + '.0', t, projectedRights, ctx.rootId);
            if (rows) ctx.onLineNumberRights(file, rows);
            if (unresolved) ctx.onUnresolvedRoleRights(file, unresolved);
        }
    });
}

function templateFiles(ctx, m, mbase, load, files, notes) {
    /* the type of the template from its descriptor */
    /* given by the caller: another object's flush may have written the descriptor away already */
    var x = files[mbase + '.xml'], tt = m.type || (x && (x.match(/<TemplateType>([^<]+)</) || [])[1]) || '';
    return load(m.id + '.0').then(function (b) {
        if (!b) return;
        /* the format and the configuration's names: a spreadsheet's style items and pictures */
        var captureRows = ctx.onSpreadsheetRows ?
            function (rows) { ctx.onSpreadsheetRows(mbase + '/Ext/Template.xml', rows); } : undefined;
        var captureObjects = ctx.onSpreadsheetObjects ?
            function (objects) { ctx.onSpreadsheetObjects(mbase + '/Ext/Template.xml', objects); } : undefined;
        var captureGroupLevels = ctx.onSpreadsheetGroupLevels ?
            function (levels) { ctx.onSpreadsheetGroupLevels(mbase + '/Ext/Template.xml', levels); } : undefined;
        var captureViewFlags = ctx.onSpreadsheetViewFlags ?
            function (flags) { ctx.onSpreadsheetViewFlags(mbase + '/Ext/Template.xml', flags); } : undefined;
        var captureChartIds = ctx.onSpreadsheetChartIds ?
            function (ids) { ctx.onSpreadsheetChartIds(mbase + '/Ext/Template.xml', ids); } : undefined;
        var capturePictureCollisions = ctx.onDcsPictureCollisions ?
            function (collisions) { ctx.onDcsPictureCollisions(mbase + '/Ext/Template.xml', collisions); } : undefined;
        // Spreadsheet XML uses the main configuration's compatibility mode. Without the parent an extension
        // is exported from a base with an empty main configuration, which has the current mode.
        var compatibility = ctx.ext ? (ctx.parentCompatibilityMode !== undefined ? ctx.parentCompatibilityMode : null) : ctx.compat;
        var outs = P.templateContent({ name: m.rec.name, type: tt }, b, notes, { format: ctx.fmt, v85: ctx.fmt === '85', version: extVersion(ctx), names: ctx.names, parentNames: ctx.ext ? ctx.parentNames : undefined, types: templateTypes(ctx), anyIB: ctx.anyIB, html82: ctx.html82, compatibility: compatibility, scriptVariant: ctx.scriptVariant, onSpreadsheetRows: captureRows, onSpreadsheetObjects: captureObjects, onSpreadsheetGroupLevels: captureGroupLevels, nativeSpreadsheetCharts: !ctx.ext && ctx.profile === '854',
            strict: ctx.platformExport, where: mbase + '/Ext/Template.xml',
            materializeSpreadsheetCharts: ctx.materializeSpreadsheetCharts,
            platformLanguage: ctx.platformLanguage,
            onSpreadsheetChartIds: captureChartIds, onSpreadsheetViewFlags: captureViewFlags, onDcsPictureCollisions: capturePictureCollisions,
            /* a schema keeps the reference type of an object removed since; the export of a configuration drops it (АТ: СтруктураЗатратНаКапитализацию) */
            refExists: ctx.ext ? undefined : function (kind, name) { return topObjectExists(ctx, kind + '.' + name); } });
        [].concat(outs || []).forEach(function (o) { files[mbase + '/Ext/' + o.file] = o.data; });
        if (ctx.platformExport && /^DataComposition/.test(tt) && outs) {
            var written = [].concat(outs)[0].data, stored = P.utf8(b).replace(/<(?:[\w.-]+:)?Type\b[^<>]*>[\w.-]+:(Catalog|Document|Enum|ChartOfCharacteristicTypes|ChartOfAccounts|ChartOfCalculationTypes|ExchangePlan|BusinessProcess|Task)Ref\.([^<.]+)<\/(?:[\w.-]+:)?Type>/g,
                function (t, kind, name) { return topObjectExists(ctx, kind + '.' + name) ? t : ''; }); // the reference type of a removed object is dropped as the platform drops it
            if (COVERAGE.observer) COVERAGE.observer.schema(tt, stored, written, mbase + '/Ext/Template.xml');
            else { var lost = COVERAGE.schemaNote(tt, stored, written); if (lost) notes.push(mbase + ': ' + lost); }
        }
        if (tt === 'HTMLDocument') htmlLinks(ctx, files, mbase + '/Ext/Template/');
        if (tt === 'DataCompositionSchema' || tt === 'DataCompositionAppearanceTemplate' || tt === 'SpreadsheetDocument' || tt === 'HTMLDocument' ||
            BINARY_TEMPLATE_TYPES.includes(tt)) {
            ctx.onCfTemplateLayout?.(tt, m.id + '.0', b, mbase + '/', m.rec.name, files, ctx);
        }
    });
}

/* Configuration.xml and the configuration's own modules */
/* part: 'head' Configuration.xml alone, 'rest' the rest, else all */
function configurationFiles(ctx, st, cfg, rootId, isExt, tree, load, files, notes, part) {
    var R = rules();
    var sec = null;
    cfg.forEach(function (s) { if (Array.isArray(s) && s[0] === CONFIG_PROPS) sec = s; });
    var hp = sec && headPath(sec, null);
    if (!hp) { notes.push('Не найдены свойства конфигурации'); return Promise.resolve(); }
    var nb = hp[hp.length - 1];
    var rec = { root: cfg, nb: nb, sig: signature(headPath(cfg, nb[1][2]), 0), id: rootId, name: nb[2].s };
    ctx.configName = rec.name;
    if (part !== 'rest') configurationXml(ctx, st, rec, notes, files);
    if (part === 'head' || ctx.metadataOnly || ctx.headsOnly) return Promise.resolve();
    var mods = R.modules.Configuration || [];
    return mods.reduce(function (p, m) {
        /* the modules are streams of the properties' record, not of the root */
        return p.then(function () { return load(nb[1][2] + m[0]); }).then(function (b) {
            if (!b || !b.length) return;
            var t = cfModuleText(ctx, nb[1][2] + m[0], b);
            if (t != null) files['Ext/' + m[1]] = t;
        });
    }, Promise.resolve()).then(function () { return rootExtFiles(ctx, nb[1][2], rootId, tree, load, files, notes); });
}
function configurationXml(ctx, st, rec, notes, files) {
    var R = rules();
    var byTag = {};
    st.groups.forEach(function (g) { var kind = R.classes[g.cls]; if (!kind) return; g.ids.forEach(function (id) { var n = ctx.names[id]; if (n) (byTag[kind] ||= []).push(n.split('.').slice(1).join('.')); }); });
    var Rk = rulesOf(ctx.fmt, 'Configuration', rec.sig);
    var children = [];
    ((Rk && Rk.children) || Object.keys(byTag)).forEach(function (tag) { (byTag[tag] || []).forEach(function (n) { children.push('<' + tag + '>' + esc(n) + '</' + tag + '>'); }); });
    var el = elementLines(ctx, 'Configuration', rec, null, notes, 'Configuration', children);
    files['Configuration.xml'] = documentOf(['<MetaDataObject ' + NS[ctx.profile || ctx.fmt] + '>'].concat(indent(el, 1), ['</MetaDataObject>']));
    /* A .cf saved from an extension: its root lacks most properties of a configuration, the platform fills them in when it
     * loads the file and reads the rest by them. */
    if (ctx.platformExport && !files['Configuration.xml'].includes('<CompatibilityMode>')) notes.push('Configuration.xml: в CF записано расширение, недостающие свойства конфигурации заполняет платформа');
}

var WSDL_NS = 'http://schemas.xmlsoap.org/wsdl/', XSD_NS = 'http://www.w3.org/2001/XMLSchema';
var WSDL_POLICY_NAMESPACES = [
    ['wsp', 'http://schemas.xmlsoap.org/ws/2004/09/policy'],
    ['wsu', 'http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd']
];
var WSDL_QNAME_ATTRIBUTES = { part: ['element', 'type'], input: ['message'], output: ['message'], fault: ['message'],
    binding: ['type'], port: ['binding'] };
var WSDL_ATTRIBUTE = /(\s+)([^\s=<>/'"]+)(\s*=\s*)(["'])([^]*?)\4/g;
function wsdlAttributes(tag) {
    return Array.from(tag.matchAll(WSDL_ATTRIBUTE));
}
function insertNamespaceDeclarations(tag, attrs, bindings) {
    var result = tag;
    Array.from(bindings).sort().reverse().forEach(function (entry) {
        var name = 'xmlns:' + entry[0];
        var attributes = wsdlAttributes(result);
        if (attributes.some(function (a) { return a[2] === name; })) return;
        var next = attributes.find(function (a) { return !/^xmlns(?::|$)/.test(a[2]) || a[2] > name; });
        var offset = next ? next.index : result.search(/\s*\/?>(?![^]*>)/);
        var separator = next?.[1] || attrs.at(-1)?.[1] || ' ';
        result = result.slice(0, offset) + separator + name + '="' + entry[1] + '"' + result.slice(offset);
    });
    return result;
}
/* The WSDL writer allocates xsd1, xsd2, … in namespace URI order. Embedded
 * schemas keep their original namespace scope. Only WSDL's known QName
 * attributes are rewritten outside that scope. */
function canonicalWsdlNamespaces(xml, layout) {
    if (/<!DOCTYPE/i.test(xml)) return xml;
    var markup = /<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|<\?[^]*?\?>|<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
    var ancestors = [], renamed = new Map(), previous = new Map();
    var result = '', last = 0, rootSeen = false, targetNamespace, targetAlias;
    var schemaAliases = [];
    for (var match of xml.matchAll(markup)) {
        var tag = match[0], parent = ancestors.at(-1), gap = xml.slice(last, match.index);
        if (!parent?.schema && /\bxsd\d+:/.test(gap)) return xml;
        result += gap;
        last = match.index + tag.length;
        var element = /^<(\/?)([^\s/>!?]+)(?=[\s/>])/.exec(tag);
        if (!element) {
            if (!parent?.schema && tag.startsWith('<![CDATA[') && /\bxsd\d+:/.test(tag)) return xml;
            result += tag;
            continue;
        }
        var name = element[2];
        if (element[1]) {
            if (ancestors.pop()?.name !== name) return xml;
            result += tag;
            continue;
        }
        var attrs = wsdlAttributes(tag), ns = new Map(attrs.map(function (a) { return [a[2], a[5]]; }));
        var declarations = attrs.filter(function (a) { return /^xmlns(?::|$)/.test(a[2]); });
        var scope = parent?.scope;
        if (!scope || declarations.length) {
            scope = Object.create(scope || null);
            declarations.forEach(function (a) { scope[a[2]] = a[5]; });
        }
        var colon = name.indexOf(':'), localName = name.slice(colon + 1);
        var elementNamespace = scope[colon < 0 ? 'xmlns' : 'xmlns:' + name.slice(0, colon)];
        var wsdl = scope.xmlns === WSDL_NS, tns = scope['xmlns:tns'];
        var schema = parent?.schema || (parent?.name === 'types' && parent.xmlns === WSDL_NS &&
            localName === 'schema' && elementNamespace === XSD_NS);
        if (!parent) {
            if (rootSeen || name !== 'definitions' || !wsdl || scope['xmlns:xsd'] !== XSD_NS) return xml;
            rootSeen = true;
            var aliases = attrs.filter(function (a) { return /^xmlns:xsd[1-9]\d*$/.test(a[2]); })
                .sort(function (a, b) { return +a[2].slice(9) - +b[2].slice(9); });
            if (aliases.some(function (a, i) { return a[2] !== 'xmlns:xsd' + (i + 1) || !/^[^&<>\s"']+$/.test(a[5]); })) return xml;
            var uris = aliases.map(function (a) { return a[5]; });
            if (new Set(uris).size !== uris.length) return xml;
            schemaAliases = aliases.map(function (a) { return a[2].slice(6); });
            var sorted = uris.slice().sort(), byUri = new Map(sorted.map(function (uri, i) { return [uri, 'xsd' + (i + 1)]; }));
            var replacements = new Map();
            aliases.forEach(function (a, i) {
                if (a[5] === sorted[i]) return;
                var oldName = a[2].slice(6);
                previous.set(oldName, a[5]);
                renamed.set(oldName, byUri.get(a[5]));
                replacements.set(a.index, sorted[i]);
            });
            targetNamespace = ns.get('targetNamespace');
            if (targetNamespace === tns && uris.includes(tns)) targetAlias = 'xsd' + (uris.indexOf(tns) + 1);
            var addPolicy = ns.get('xmlns:soapbind') === 'http://schemas.xmlsoap.org/wsdl/soap/';
            if (!schemaAliases.length && !addPolicy) return xml;
            if (attrs.some(function (a) {
                return !/^xmlns(?::|$)/.test(a[2]) && (renamed.has(a[2].split(':')[0]) || /\bxsd\d+:/.test(a[5]));
            })) return xml;
            tag = tag.replace(WSDL_ATTRIBUTE, function (all, space, attr, equals, quote, value, index) {
                return replacements.has(index) ? space + attr + equals + quote + replacements.get(index) + quote : all;
            });
            if (addPolicy) tag = insertNamespaceDeclarations(tag, attrs, WSDL_POLICY_NAMESPACES);
        } else if (schema && !parent.schema) {
            tag = insertNamespaceDeclarations(tag, attrs, previous);
        } else if (schema) {
            if (tns && localName === 'element' && elementNamespace === XSD_NS) {
                var schemaAlias = schemaAliases.find(function (alias) { return scope['xmlns:' + alias] === tns; });
                tag = tag.replace(WSDL_ATTRIBUTE, function (all, space, attr, equals, quote, value) {
                    if (!schemaAlias || attr !== 'type' || !/^tns:[\w.-]+$/.test(value)) return all;
                    return space + attr + equals + quote + schemaAlias + value.slice(3) + quote;
                });
            }
        } else {
            if (targetAlias && ns.has('xmlns:' + targetAlias) && ns.get('xmlns:' + targetAlias) !== targetNamespace) return xml;
            if (renamed.has(name.split(':')[0]) || attrs.some(function (a) {
                return a[2].startsWith('xmlns:') && renamed.has(a[2].slice(6)) || renamed.has(a[2].split(':')[0]);
            })) return xml;
            var unknown = false;
            tag = tag.replace(WSDL_ATTRIBUTE, function (all, space, attr, equals, quote, value) {
                if (!/\bxsd\d+:/.test(value)) return all;
                var qname = /^(xsd\d+):([\w.-]+)$/.exec(value);
                if (qname && wsdl && (WSDL_QNAME_ATTRIBUTES[name] || []).includes(attr)) {
                    var prefix = qname[1] === targetAlias && tns === targetNamespace ? 'tns' : renamed.get(qname[1]);
                    if (prefix) return space + attr + equals + quote + prefix + ':' + qname[2] + quote;
                }
                if (!qname || renamed.has(qname[1])) unknown = true;
                return all;
            });
            if (unknown) return xml;
        }
        if (layout && tag !== match[0]) layout.push([result.length, tag.length, match[0]]);
        result += tag;
        if (!/\/>$/.test(tag)) ancestors.push({ name: name, xmlns: scope.xmlns, scope: scope, schema: schema });
    }
    return rootSeen && !ancestors.length ? result + xml.slice(last) : xml;
}
/* Each edit replaces one opening tag at its UTF-16 offset in the exported WSDL, excluding the BOM. */
function validWsdlNamespaceLayout(layout) {
    var end = 0;
    return Array.isArray(layout) && layout.length > 0 && layout.every(function (edit) {
        if (!Array.isArray(edit) || edit.length !== 3) return false;
        var [offset, length, original] = edit;
        if (!Number.isSafeInteger(offset) || offset < end || !Number.isSafeInteger(length) || length < 1 ||
            !Number.isSafeInteger(offset + length) || typeof original !== 'string' ||
            !/^<[\w:.-]+(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>$/.test(original)) return false;
        end = offset + length;
        return true;
    });
}
function restoreWsdlNamespaces(xml, layout) {
    if (!validWsdlNamespaceLayout(layout)) return null;
    var parts = [], end = 0;
    for (var [offset, length, original] of layout) {
        if (offset + length > xml.length) return null;
        parts.push(xml.slice(end, offset), original);
        end = offset + length;
    }
    var restored = parts.join('') + xml.slice(end);
    return restored !== xml && canonicalWsdlNamespaces(restored) === xml ? restored : null;
}
/* a WS reference: <id>.0 is a container of 0.wsdl and the schemas it imports */
function wsReferenceFiles(o, base, load, files, notes, ctx) {
    var C = root.V8Container || (typeof require === 'function' ? require('./v8-container.js') : null);
    return load(o.id + '.0').then(function (b) {
        if (!b || !b.length || !C) return;
        var box = C.open(b);
        box.entries.forEach(function (e) {
            var d = box.read(e);
            if (e.name === '0.wsdl') {
                var name = base + '/Ext/WSDefinition.xml', layout = ctx.onWsdlNamespaceLayout && [];
                var text = P.utf8(d).replace(/^\uFEFF/, ''), canonical = canonicalWsdlNamespaces(text, layout);
                if (canonical !== text) {
                    d = new TextEncoder().encode(canonical);
                    if (layout?.length) ctx.onWsdlNamespaceLayout(name, layout);
                }
                files[name] = d[0] === 0xef && d[1] === 0xbb ? d : concatBytes(UTF8_BOM, d);
            }
            else files[base + '/Ext/' + e.name] = d;
        });
    }).catch(function (e) { notes.push(base + ': WS-ссылка не разобрана (' + e.message + ')'); });
}
/* additional indexes: {1, {n, ({"#", INDEX, {1, id, {k, field×k}, {m, field×m}, "name", {0, table}, 1, zero}})×n}}; a field {"#", FIELD, {1, {0, id} | {code}}} */
var INDEX_CLASS = '4b3b32e1-14f6-4ce8-b4c4-1bc85a74237e', INDEX_FIELDS = { '-5': 'Ref' };
var INDEX_STREAMS = { Catalog: '.1d', Document: '.3', AccumulationRegister: '.4', InformationRegister: '.3', DocumentJournal: '.2' };
/* the standard fields of an index by their codes, as the platform saves them (a mini export with indexes on each kind) */
var INDEX_STANDARD = {
    Catalog: { '-2': 'Code', '-3': 'Description', '-5': 'Ref' },
    Document: { '-2': 'Number', '-3': 'Date', '-5': 'Ref' },
    DocumentJournal: { '-2': 'Number', '-100': 'Date', '-101': 'Ref' },
    AccumulationRegister: { '-2': 'Period', '-3': 'Recorder', '-4': 'LineNumber' },
    InformationRegister: { '-2': 'Period', '-3': 'Recorder', '-4': 'LineNumber' }
};
function additionalIndexes(ctx, o, base, load, files, notes) {
    var suffix = INDEX_STREAMS[o.kind];
    if (!suffix) return Promise.resolve();
    return load(o.id + suffix).then(function (b) {
        if (!b || !b.length) return;
        var text = P.utf8(b);
        if (text.slice(0, 80).indexOf(INDEX_CLASS) < 0) return;
        var list = X.parse(text)[1], n = +list[0], bad = 0;
        var out = ['<AdditionalIndexes xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:v8="http://v8.1c.ru/8.1/data/core" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="' + extVersion(ctx) + '">'];
        function field(f) {
            /* a standard attribute by the kind's code (a register's Period, Recorder, LineNumber: -2, -3, -4) */
            /* only for registers: an object's codes there are not its forms' (-5 is Ref in an index, Owner in a catalog's form) */
            var std = /Register$/.test(o.kind) ? ((rules().bag || {}).codes || {})[o.kind] || {} : {};
            var r = f[2][1], name = r.length > 1 ? ctx.names[r[1]] : (INDEX_STANDARD[o.kind] || {})[r[0]] || std['{' + r[0] + '}'] || INDEX_FIELDS[r[0]];
            if (!name) { bad++; return '?' + r.join(':'); }
            return esc(name.split('.').pop());
        }
        function fields(tag, l) {
            var k = +l[0];
            if (!k) { out.push('\t\t<' + tag + '/>'); return; }
            out.push('\t\t<' + tag + '>');
            for (var q = 1; q <= k; q++) out.push('\t\t\t<Field>' + field(l[q]) + '</Field>');
            out.push('\t\t</' + tag + '>');
        }
        for (var i = 1; i <= n; i++) {
            var r = list[i][2], table = (ctx.names[r[5][1]] || '?' + r[5][1]).replace('.TabularSection.', '.');
            out.push('\t<AdditionalIndex id="' + r[1] + '">', '\t\t<Name>' + esc(r[4].s) + '</Name>', '\t\t<Table>' + esc(table) + '</Table>');
            fields('IndexedFields', r[2]); fields('AdditionalFields', r[3]);
            out.push('\t</AdditionalIndex>');
        }
        out.push('</AdditionalIndexes>');
        if (bad) notes.push(base + ': в дополнительных индексах не опознано полей: ' + bad);
        files[base + '/Ext/AdditionalIndexes.xml'] = documentOf(out);
    }).catch(function (e) { notes.push(base + ': дополнительные индексы не разобраны (' + e.message + ')'); });
}
/* a style: <id>.0 {1, n, ({ref}, kind, value)×n}, the kind 0 a colour, 1 a font, 2 a border; the stream keeps its own order:
   the export uses platform order for built-in items and declaration order for configuration items */
function styleXml(ctx, t, notes, base) {
    var T = root.V8TemplateXml || (typeof require === 'function' ? require('./v8-template-xml.js') : null);
    if (!T || !Array.isArray(t)) return null;
    var S = rules().styleItems || {}, refs = S.refs || {}, order = S.order || [], bad = 0, byId = function (id) { return ctx.names[id]; };
    var mine = [], platform = {}, unseen = [];
    for (var i = 0; i < +t[1]; i++) {
        var e = t[2 + i], line, name;
        if (e[1] === '0') line = '<Color>' + (T.colorText(e[2], byId) || '') + '</Color>';
        else if (e[1] === '1') line = '<Font' + (T.fontText(e[2], byId) || '') + '/>';
        else if (e[1] === '2' && Array.isArray(e[2]) && Array.isArray(e[2][2]) && refs[e[2][2][0]]) line = '<Border ref="style:' + refs[e[2][2][0]] + '"/>';
        else if (e[1] === '2' && Array.isArray(e[2]) && e[2][1] === '0' && BORDER_STYLES[e[2][3]] && /^\d+$/.test(e[2][4])) {
            line = '<Border width="' + e[2][4] + '">\r\n\t\t\t<v8ui:style xsi:type="v8ui:ControlBorderType">' +
                BORDER_STYLES[e[2][3]] + '</v8ui:style>\r\n\t\t</Border>';
        }
        else { bad++; continue; }
        if (e[0].length === 1) {
            /* a platform item the corpus has no sample of: by the platform's codes of style colours and fonts,
             * after the learned ones in the stream's order */
            name = refs[e[0][0]] || (e[1] === '0' ? (T.STYLE_COLORS || {})[e[0][0]] : e[1] === '1' ? (T.STYLE_FONTS || {})[e[0][0]] : null);
            if (!name) { bad++; continue; }
            if (order.indexOf(name) < 0) unseen.push(name);
            platform[name] = line; continue;
        }
        name = ctx.names[e[0][1]];
        // An item the configuration no longer has is not in the platform's export.
        if (!name && ctx.platformExport) continue;
        if (!name) { bad++; continue; }
        mine.push({ name: name, line: line, index: ctx.styleItemOrder.get(e[0][1]) ?? Number.MAX_SAFE_INTEGER });
    }
    mine.sort(function (a, b) { return a.index - b.index; });
    /* The platform of 8.5 gives an older style its brand colours from the important and the accent one
     * (the performance monitoring configuration: ibcmd 8.5.1 and 8.5.4, not 8.3.27). */
    var brands = [];
    if (ctx.platformExport && ctx.fmt === '85' && t[0] === '1') [['FirstBrand', 'ImportantColor'], ['SecondBrand', 'AccentColor']].forEach(function (brand) {
        if (platform[brand[0]] || !platform[brand[1]]) return;
        brands.push({ name: brand[0], line: platform[brand[1]] });
    });
    // The newer colours have their own order too, whatever the stream's (БЛМ).
    var late = ['ActivityColor', 'AccentColor', 'NavigationColor', 'AuxiliaryNavigationColor', 'ImportantColor'];
    if (ctx.platformExport) unseen.sort(function (a, b) { return late.indexOf(a) < 0 || late.indexOf(b) < 0 ? 0 : late.indexOf(a) - late.indexOf(b); });
    /* the 8.5 export declares the palette namespace too */
    var out = ['<Style xmlns="http://v8.1c.ru/8.3/xcf/extrnprops"' + (ctx.fmt === '85' ? ' xmlns:pal="http://v8.1c.ru/8.1/data/ui/colors/palette"' : '') + ' xmlns:style="http://v8.1c.ru/8.1/data/ui/style" xmlns:sys="http://v8.1c.ru/8.1/data/ui/fonts/system" xmlns:v8ui="http://v8.1c.ru/8.1/data/ui" xmlns:web="http://v8.1c.ru/8.1/data/ui/colors/web" xmlns:win="http://v8.1c.ru/8.1/data/ui/colors/windows" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="' + extVersion(ctx) + '">'];
    function item(n, l) { out.push('\t<Item name="' + esc(n) + '">', '\t\t' + l, '\t</Item>'); }
    order.concat(unseen).forEach(function (n) { if (platform[n]) item(n, platform[n]); });
    mine.concat(brands).forEach(function (m) { item(m.name, m.line); });
    // The platform closes the element of a style without items at once.
    if (out.length === 1) out[0] = out[0].replace(/>$/, '/>');
    else out.push('</Style>');
    if (bad) notes.push(base + ': в стиле не опознано элементов: ' + bad);
    return documentOf(out);
}
/* the other streams of the properties' record, as the export has them under Ext:
   .2 splash, .c section picture, .4 parents, .8 home page, .9 section commands, .a commands, .b interface, .f standalone content, .10 signature */
var EXT_NS = 'xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:xr="http://v8.1c.ru/8.3/xcf/readable" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
function extVersion(ctx) { return ctx.profile === '854' ? '2.22' : ctx.fmt === '85' ? '2.21' : '2.20'; }
function rootPicture(ctx, t, name, files) {
    if (!t || !P.pictureContent) return;
    var f = Array.isArray(t) && Array.isArray(t[1]) ? t[1] : [], x = +f[2], y = +f[3];
    var pc = P.pictureContent(t, { loadTransparent: f[0] === '1', transparentPixel: x >= 0 && y >= 0 ? { x: x, y: y } : null });
    if (!pc) return;
    files['Ext/' + name + '.xml'] = documentOf(['<ExtPicture ' + EXT_NS + ' version="' + extVersion(ctx) + '">', '\t<Picture>'].concat(pc.xml.map(function (l) { return '\t\t' + l; }), ['\t</Picture>', '</ExtPicture>']));
    if (pc.file) files['Ext/' + name + '/' + pc.file.name] = pc.file.data;
}
/* The template precedes the column lists. Version 1 appends another field after the lists. */
var HOME_TEMPLATES = { 0: 'OneColumn', 1: 'TwoColumnsEqualWidth', 2: 'TwoColumnsVariableWidth' };
function homePageXml(ctx, t, notes) {
    var i = 2, cols = [];
    function column() { var n = +t[i++], list = t.slice(i, i + n); i += n; return list; }
    cols.push(column()); cols.push(column());
    // a page without forms keeps its template (PayDesk); the stream is absent when nothing was set
    var code = t[1], tpl = HOME_TEMPLATES[code];
    if (!tpl) { notes.push('Начальная страница: неизвестный вид рабочей области ' + code); tpl = '?' + code; }
    var out = ['<HomePageWorkArea ' + EXT_NS + ' version="' + extVersion(ctx) + '">', '\t<WorkingAreaTemplate>' + tpl + '</WorkingAreaTemplate>'];
    function bool(b) { return Array.isArray(b) && b[1] === '1' ? 'true' : 'false'; }
    var columns = ['LeftColumn', 'RightColumn'];
    if (code === '0') {
        cols = [cols[0].concat(cols[1])];
        columns = ['Column'];
    }
    columns.forEach(function (tag, c) {
        if (!cols[c].length) { out.push('\t<' + tag + '/>'); return; }
        out.push('\t<' + tag + '>');
        cols[c].forEach(function (it) {
            var v = it[3] && it[3][1], k = v ? +v[2] : 0;
            out.push('\t\t<Item>', '\t\t\t<Form>' + esc(ctx.names[it[1][1]] || it[1][1]) + '</Form>', '\t\t\t<Height>' + it[2] + '</Height>', '\t\t\t<Visibility>', '\t\t\t\t<xr:Common>' + bool(v && v[1]) + '</xr:Common>');
            for (var q = 0; q < k; q++) out.push('\t\t\t\t<xr:Value name="' + esc(ctx.names[v[3 + 2 * q]] || v[3 + 2 * q]) + '">' + bool(v[4 + 2 * q]) + '</xr:Value>');
            out.push('\t\t\t</Visibility>', '\t\t</Item>');
        });
        out.push('\t</' + tag + '>');
    });
    out.push('</HomePageWorkArea>');
    return documentOf(out);
}
/* Client layout stores side lists of panels or panel groups, then panel definitions. */
var CLIENT_INTERFACE = {
    sides: [['1', 'top'], ['3', 'left'], ['4', 'right'], ['2', 'bottom']],
    panel: '8b252cb5-d895-4c40-8ccb-581ce795fb80',
    group: 'f1d2a809-46ac-46ab-8b37-b2135ac5b323',
    specialPanel: '8e10648b-f52d-4ec2-b4dd-87de33778d95',
    defaultPanels: ['b553047f-c9aa-4157-978d-448ecad24248', '13322b22-3960-4d68-93a6-fe2dd7f28ca3',
        'c933ac92-92cd-459d-81cc-e0c8a83ced99', 'cbab57f2-a0f3-4f0a-89ea-4cb19570ab75', 'b2735bd3-d822-4430-ba59-c9e869693b24']
};
function interfaceXml(t, notes) {
    if (!Array.isArray(t) || t[0] !== '1' && t[0] !== '0') return null;
    var out = ['<ClientApplicationInterface xmlns="http://v8.1c.ru/8.2/managed-application/core" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="InterfaceLayouter">'];
    var shape = CLIENT_INTERFACE, sides = new Map(), ok = true;
    function panel(p, pad) {
        if (!Array.isArray(p) || p.length !== 5 || p[0] !== '0' || !UUID.test(p[1]) || !UUID.test(p[2]) || p[3] !== '2' || !/^\d+$/.test(p[4])) { ok = false; return; }
        out.push(pad + '<panel id="' + p[1] + '">', pad + '\t<uuid>' + p[2] + '</uuid>');
        if (p[4] !== '0') out.push(pad + '\t<height>' + p[4] + '</height>');
        out.push(pad + '</panel>');
    }
    function group(g, pad) {
        var entries = g && g[3];
        if (!Array.isArray(g) || g[0] !== '0' || !UUID.test(g[1]) || g[2] !== '0' || !validList(entries)) { ok = false; return; }
        out.push(pad + '<group id="' + g[1] + '">');
        for (var i = 2; i < entries.length; i += 2) {
            if (entries[i] !== shape.panel) { ok = false; break; }
            out.push(pad + '\t<group>');
            panel(entries[i + 1], pad + '\t\t');
            out.push(pad + '\t</group>');
        }
        out.push(pad + '</group>');
    }
    function validList(list) {
        return Array.isArray(list) && list[0] === '0' && /^\d+$/.test(list[1]) && list.length === 2 + 2 * +list[1];
    }
    var i = 1;
    for (; Array.isArray(t[i]); i++) {
        var side = t[i];
        if (side[0] !== '0' || !validList(side[2]) || !shape.sides.some(function (s) { return s[0] === side[1]; }) || sides.has(side[1])) { ok = false; break; }
        sides.set(side[1], side[2]);
    }
    shape.sides.forEach(function (side) {
        var list = sides.get(side[0]);
        if (!list) return;
        for (var k = 2; k < list.length; k += 2) {
            out.push('\t<' + side[1] + '>');
            if (list[k] === shape.panel) panel(list[k + 1], '\t\t');
            else if (list[k] === shape.group) group(list[k + 1], '\t\t');
            else ok = false;
            out.push('\t</' + side[1] + '>');
        }
    });
    for (; t[0] === '1' && i + 1 < t.length && ok; i += 2) {
        var def = t[i + 1];
        if (!Array.isArray(def) || !UUID.test(def[0])) { ok = false; break; }
        var spr = t[i] === '2' && def.length === 3 && def[1] === '2' && { 2: 'Text', 4: 'PictureOnLeftAndText' }[def[2]];
        if (spr) {
            out.push('\t<panelDef id="' + def[0] + '">', '\t\t<spr>' + spr + '</spr>', '\t</panelDef>');
        } else if (t[i] === '2' && def.length === 2 && def[1] === '0' ||
            t[i] === '1' && def[1] === '1' && isStr(def[2]) && def[2].s === '') {
            // Only the default record of the built-in panel is omitted.
            if (t[i] === '1' || def[0] !== shape.specialPanel) out.push('\t<panelDef id="' + def[0] + '"/>');
        }
        else ok = false;
    }
    if (t[0] === '0') {
        ok = ok && i === t.length;
        shape.defaultPanels.forEach(function (id) { out.push('\t<panelDef id="' + id + '"/>'); });
    } else ok = ok && i === t.length - 1 && t[i] === '0';
    if (!ok) { notes.push('Интерфейс клиентского приложения: неизвестный формат панели'); return null; }
    out.push('</ClientApplicationInterface>');
    return documentOf(out);
}
/* {2, n, used×n, m, unused×m, k, (item, priority)×k, zero id, on change, period, transactions, 0, cleanup} */
var STANDALONE_PRIORITY = { 2: 'LocalServer' };
function standaloneXml(ctx, t, notes) {
    var i = 1, bad = 0;
    function name(id) { var n = ctx.names[id]; if (!n) bad++; return esc(n || '?' + id); }
    var out = ['<StandaloneContent xmlns="http://v8.1c.ru/8.3/xcf/extrnprops" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="' + extVersion(ctx) + '">'];
    ['UsedItem', 'UnusedItem'].forEach(function (tag) {
        var n = +t[i++];
        t.slice(i, i + n).sort().forEach(function (id) {
            out.push('\t<' + tag + '>', '\t\t<Metadata>' + name(id) + '</Metadata>', '\t</' + tag + '>');
        });
        i += n;
    });
    var k = +t[i++], priorities = [];
    for (var q = 0; q < k; q++) {
        priorities.push({ id: t[i], priority: t[i + 1] });
        i += 2;
    }
    priorities.sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; }).forEach(function (item) {
        var pr = STANDALONE_PRIORITY[item.priority];
        if (!pr) notes.push('Автономная работа: неизвестный приоритет ' + item.priority);
        out.push('\t<PriorityItem>', '\t\t<Metadata>' + name(item.id) + '</Metadata>', '\t\t<Priority>' + (pr || '?' + item.priority) + '</Priority>', '\t</PriorityItem>');
    });
    var planId = t[i++];
    out.push('\t<DataExchangeSettings>');
    if (planId !== NIL) {
        var plan = ctx.names[planId];
        if (/^ExchangePlan\.[^.]+$/.test(plan || '')) out.push('\t\t<ExchangePlanUUID>' + esc(plan) + '</ExchangePlanUUID>');
        else notes.push('Автономный обмен: неизвестный план обмена ' + planId);
    }
    out.push('\t\t<ExchangeOnChangeData>' + (t[i] === '1' ? 'true' : 'false') + '</ExchangeOnChangeData>', '\t\t<ExchangePeriod>' + t[i + 1] + '</ExchangePeriod>', '\t\t<TransactionCount>' + t[i + 2] + '</TransactionCount>', '\t\t<InactiveNodesCleanupTimeout>' + t[i + 4] + '</InactiveNodesCleanupTimeout>', '\t</DataExchangeSettings>', '</StandaloneContent>');
    if (bad) notes.push('Автономная работа: не опознано объектов: ' + bad);
    return documentOf(out);
}
/* the supported configurations: a stream of the root per vendor, named by the vendor's id in .4 (V8Container.parentVendors) */
/* infoOnly: gigabytes as a rule, of no use in the tree: what it is goes to the notes, the file stays in the container */
function unindexedVendorArchive(versions, stream) {
    if (!Array.isArray(versions) || versions[0] !== '1' || !/^\d+$/.test(versions[1]) ||
        versions.length !== 2 + 2 * Number(versions[1])) return false;
    var streams = new Set();
    for (var i = 2; i < versions.length; i += 2) {
        var id = isStr(versions[i]) ? versions[i].s : versions[i];
        if (typeof id !== 'string' || streams.has(id) || !UUID.test(versions[i + 1])) return false;
        streams.add(id);
    }
    return streams.has('root') && streams.has('version') && streams.has('versions') && !streams.has(stream);
}
function parentConfiguration(rootId, head, load, files, notes, infoOnly, saveLarge, has, checkOmitted) {
    if (!head) return Promise.resolve();
    var VC = root.V8Container || (typeof require === 'function' ? require('./v8-container.js') : null);
    /* {6,…} of 8.3, {4,…} of a file of 8.2 (УТ 10.3): the same cells; one .cf per vendor, a stream of the root named by its id */
    var vendors = VC.parentVendors(head);
    if (!vendors) { notes.push('Родительские конфигурации: файлы .cf не выгружены, заголовок не распознан'); return Promise.resolve(); }
    if (infoOnly) {
        vendors.forEach(function (v) {
            notes.push('Родительская конфигурация: ' + v.name + ', версия ' + v.version + ', поставщик ' + v.vendor + '. Файл .cf не выгружается.');
        });
        return Promise.resolve();
    }
    var plan;
    try { plan = VC.extractionPlan(vendors.map(function (v) { return v.name + '.cf'; })); }
    catch (e) { notes.push('Родительская конфигурация: ' + e.message); return Promise.resolve(); }
    return vendors.reduce(function (chain, v, k) {
        return chain.then(function () { return vendorConfiguration(VC, rootId + '.' + v.id, v.name, 'Ext/ParentConfigurations/' + plan[k].file); });
    }, Promise.resolve());
    function vendorConfiguration(VC, stream, name, file) {
        if (!has(stream)) {
            return checkOmitted(stream).catch(function () { return false; }).then(function (omitted) {
                if (!omitted) notes.push('Родительская конфигурация ' + name + '.cf не выгружена: отсутствует поток ' + stream);
            });
        }
        if (saveLarge) return Promise.resolve().then(function () { return saveLarge(stream, file); }).catch(function (e) { notes.push('Родительская конфигурация ' + name + '.cf не выгружена: ' + e.message); });
        /* a reader may refuse at once: an element above its limit */
        return Promise.resolve().then(function () { return load(stream); }).then(function (b) {
            if (!b || !b.length) throw new Error('Пустой поток ' + stream);
            /* a file of 8.2 deflates the supplied configuration once more (УТ 10.3: inflated twice it is the export's .cf byte for byte) */
            /* 8.3 and 8.5 too (UNF85.cf, конфигурация Б.cf of the platform): inflated until the container's signature ff ff ff 7f */
            var save = function (bytes) {
                VC.checkConfigurationContainer({ size: bytes.length, read: function (at, count) { return bytes.subarray(at, at + count); } });
                files[file] = bytes;
            };
            if (VC.formatAt(b, 0)) return save(b);
            return VC.inflate(b).then(save);
        }).catch(function (e) { notes.push('Родительская конфигурация ' + name + '.cf не выгружена: ' + e.message); });
    }
}
function rootExtFiles(ctx, id, rootId, tree, load, files, notes) {
    function guarded(where, fn) { return Promise.resolve().then(fn).catch(function (e) { notes.push(where + ': ' + e.message); }); }
    function raw(suffix, file) { return guarded(file, function () { return load(id + suffix).then(function (b) { if (b && b.length) files['Ext/' + file] = b; }); }); }
    function xml(suffix, file, fn) { return guarded(file, function () { return tree(id + suffix).then(function (t) { if (!t) return; var x = fn(t); if (x) files['Ext/' + file] = x; }); }); }
    return raw('.10', 'MobileClientSignature.bin')
        .then(function () {
            var mobile = files['Ext/MobileClientSignature.bin'];
            if (!ctx.onMobileCompanionSignature || ctx.ext || !mobile || !ctx.has(id + '.d')) return;
            return guarded('Дополнение к подписи мобильного клиента', function () {
                return load(id + '.d').then(function (record) { if (record) ctx.onMobileCompanionSignature(record, mobile); });
            });
        })
        .then(function () { return guarded('Справка конфигурации', function () { return helpFiles(ctx, id, '', load, files, notes, ['.3']); }); })
        .then(function () { return raw('.4', 'ParentConfigurations.bin'); })
        .then(function () {
            return parentConfiguration(rootId, files['Ext/ParentConfigurations.bin'], load, files, notes,
                ctx.parentInfo, ctx.saveLarge, ctx.has, async function (stream) {
                    if (ctx.ext || !unindexedVendorArchive(await tree('versions'), stream)) return false;
                    if (ctx.onOmittedVendorArchive) ctx.onOmittedVendorArchive(stream);
                    return true;
                });
        })
        /* the logo of 8.5 (УНФ 8.5): a picture of the same record as the splash */
        .then(function () { return guarded('Логотип', function () { return tree(id + '.1').then(function (t) { rootPicture(ctx, t, 'Logo', files); }); }); })
        .then(function () { return guarded('Заставка', function () { return tree(id + '.2').then(function (t) { rootPicture(ctx, t, 'Splash', files); }); }); })
        .then(function () { return guarded('Картинка раздела', function () { return tree(id + '.c').then(function (t) { rootPicture(ctx, t, 'MainSectionPicture', files); }); }); })
        .then(function () { return xml('.8', 'HomePageWorkArea.xml', function (t) { return homePageXml(ctx, t, notes); }); })
        .then(function () { return xml('.9', 'MainSectionCommandInterface.xml', function (t) { return ciXml(ctx, t, notes, 'Основной раздел'); }); })
        .then(function () { return xml('.a', 'CommandInterface.xml', function (t) { return ciXml(ctx, t, notes, 'Конфигурация'); }); })
        .then(function () { return xml('.b', 'ClientApplicationInterface.xml', function (t) { return interfaceXml(t, notes); }); })
        .then(function () {
            return xml('.f', 'StandaloneConfigurationContent.bin', function (t) {
                var content = standaloneXml(ctx, t, notes);
                ctx.onCfReferenceOrder?.(id + '.f', t, false);
                return content;
            });
        });
}

function anyInfobaseReference(extension, compatibility, fileUsesAnyIB) {
    if (!compatibility) return fileUsesAnyIB;
    return compatibility >= 80324 || (!extension && fileUsesAnyIB && compatibility > 80308);
}

var api = { unpackConfiguration: unpackConfiguration, sourceOf: sourceOf, _: { createOnInputOfShortBody: createOnInputOfShortBody, fixFormatRules: fixFormatRules, ACCOUNT_TYPE_ID: ACCOUNT_TYPE_ID, ACCOUNT_TYPE: ACCOUNT_TYPE, EXTENDED_TYPE_PROPERTY: EXTENDED_TYPE_PROPERTY, TYPE_DESCRIPTION: TYPE_DESCRIPTION, constantValueKeyId: constantValueKeyId, constantRules: constantRules, documentJournalRules: documentJournalRules, configurationRules: configurationRules, languageRules: languageRules, reportRules: reportRules, formDescriptorBody: formDescriptorBody, parentConfiguration: parentConfiguration, headPath: headPath, recordOf: recordOf, indent: indent, CONV: CONV, property: property, NUMERATOR_FIELDS: NUMERATOR_FIELDS, HELP_STD_PICTURES: HELP_STD_PICTURES, CLIENT_INTERFACE: CLIENT_INTERFACE, STANDARD_TABULAR: STD_TABULAR, mobileFunctions: MOBILE_FUNCTIONS, mobilePermissions: MOBILE_PERMISSIONS, messagePermissionCodes: MESSAGE_PERMISSION_CODES, scheduleXml: scheduleXml, predefXml: predefXml, emptyPredefined: emptyPredefined, indexPredefined: indexPredefined, rightsXml: rightsXml, accountingDimensionSlot: accountingDimensionSlot, templateTypes: templateTypes } };
root.V8CfExport = api;
api._.anyInfobaseReference = anyInfobaseReference;
api._.decodeSchedule = decodeSchedule;
api._.legacyStyleMembership = legacyStyleMembership;
api._.styleValueDefaults = CF_STYLE_VALUE_DEFAULTS;
api._.legacyCommandGroupRecord = legacyCommandGroupRecord;
api._.BORDER_STYLES = BORDER_STYLES;
api._.statePropertyNames = statePropertyNames;
api._.adoptedTypeNeedsState = adoptedTypeNeedsState;
api._.PREDEFINED_STATES = PREDEFINED_STATES;
api._.memberTypeVisible = memberTypeVisible;
api._.adoptedRules = adoptedRules;
api._.adoptedPropertyIds = adoptedPropertyIds;
api._.adoptedProperty = adoptedProperty;
api._.extendedTypeProperty = extendedTypeProperty;
api._.typeTagOf = typeTagOf;
api._.formDescriptorRules = formDescriptorRules;
api._.formRecordSetType = formRecordSetType;
api._.queryTableFields = queryTableFields;
api._.hiddenRoleRight = hiddenRoleRight;
api._.staleConfigurationRoleRight = staleConfigurationRoleRight;
api._.unresolvedRoleRight = unresolvedRoleRight;
api._.validExchangeContentOrder = validExchangeContentOrder;
api._.validWsdlNamespaceLayout = validWsdlNamespaceLayout;
api._.restoreWsdlNamespaces = restoreWsdlNamespaces;
api._.journalStandardAttributeRank = journalStandardAttributeRank;
api._.defaultStandardAttribute = function (name) {
    return '<xr:StandardAttribute name="' + esc(name) + '">\n' + STDATTR_DEFAULT_LINES.join('\n') + '\n</xr:StandardAttribute>';
};
api._.rewriteHtmlReferences = P.rewriteHtmlReferences;
api._.STANDARD_TABULAR_SLOT = STANDARD_TABULAR_SLOT;
api._.standardTabularRows = standardTabularRows;
api._.standardTabularAttributeKind = standardTabularAttributeKind;
api._.CONFIGURATION_854_ADMIN_RIGHTS = CONFIGURATION_854_ADMIN_RIGHTS;
api._.configuration854RightsOrder = configuration854RightsOrder;
api._.xmlCompatibilityMode = xmlCompatibilityMode;
api._.configurationRoleDefaultRight = configurationRoleDefaultRight;
api._.STD_TS = STD_TS;
api._.DATA_VERSION_CODE = DATA_VERSION_CODE;
api._.LINE_NUMBER_RIGHT_CODES = LINE_NUMBER_RIGHT_CODES;
api._.extensionMissingActionsRecord = extensionMissingActionsRecord;
api._.defaultExtensionMissingActionsRecord = defaultExtensionMissingActionsRecord;
api._.extensionObjectActionIndex = extensionObjectActionIndex;
api._.extensionCheckCountIndex = extensionCheckCountIndex;
api.configurationFormIndex = configurationFormIndex;
api._.EXTENSION_ACTIONS = EXTENSION_ACTIONS;
api._.EXTENSION_CHANGE_ACTION = EXTENSION_CHANGE_ACTION;
api._.FORM_TYPE_PROPERTY = FORM_TYPE_PROPERTY;
api._.STYLE_ITEM_TYPE_PROPERTY = STYLE_ITEM_TYPE_PROPERTY;
api._.EXTENSION_CHANGE_RECORDS = EXTENSION_CHANGE_RECORDS;
api._.extensionChangeBody = extensionChangeBody;
api._.deletedObjectsRecord = deletedObjectsRecord;
api._.configurationVersionRecord = configurationVersionRecord;
api.objectModuleFile = objectModuleFile;
api.configurationModuleText = configurationModuleText;
api.configurationFormModuleText = configurationFormModuleText;
if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
