/* Template chart XML -> native chart stream, version 74 (desktop 8.3.24+).
 * The chart stays editable: series, points, values, axes and appearance are
 * serialized as chart data, never as a screenshot. No platform runtime. */
(function(root){
'use strict';
function create(chart,h,preserveSettings,compatibility,v854) {
    var schema=root.TemplateChartSchema;
    if(!schema)throw new Error('Не загружена схема экспорта диаграмм.');
    var A=h.atom,zero=A('00000000-0000-0000-0000-000000000000');
    function kids(n,k){return n?n.kids.filter(function(c){return c.name===k;}):[];}
    function child(n,k){return kids(n,k)[0];}
    /* A palette is one core:Array of v8:Value colors; earlier exports repeated the element per color. */
    function paletteColors(n,k){var out=[];kids(n,k).forEach(function(c){var v=c.kids.filter(function(x){return x.name==='Value';});if(v.length)out.push.apply(out,v);else out.push(c);});return out;}
    function attrs(n){return n?Object.fromEntries(n.attrs):{};}
    function raw(n,k,def){var c=child(n,k);return c?c.text:def;}
    function number(n,k,def){var v=Number(raw(n,k,def==null?0:def));if(!isFinite(v))throw new Error('Диаграмма: некорректное '+k);return v;}
    function bool(n,k,def){return raw(n,k,def?'true':'false')==='true'?1:0;}
    function enumeration(type,value){var e=schema.enums[type];if(value==null||value==='')return e[Object.keys(e)[0]];if(!Object.prototype.hasOwnProperty.call(e,value))throw new Error('Диаграмма: неизвестное '+type+' = '+value);return e[value];}
    var aliases={expand:'isExpand',indicator:'isIndicator',dataValue:'valData',infoValue:'valInfo',tooltip:'toolTip'};
    function read(n,cls,key,defaultValue){
        var prop=schema.classes[cls][key];if(!prop)throw new Error('Диаграмма: свойство '+cls+'.'+key);
        var k=aliases[key]||key,c=child(n,k)||child(n,key),v=c?c.text:attrs(n)[k],t=prop.type;
        if(v==null)v=defaultValue==null?prop.default:defaultValue;
        if(schema.enums[t])return enumeration(t,v);
        if(t==='EBoolean')return v==='true'?1:0;
        if(t==='EString')return v==null?'':v;
        if(/^E(?:Int|Long|Float|Double|BigDecimal)$/.test(t)){var d=Number(v||0);if(!isFinite(d))throw new Error('Диаграмма: число '+key);if(/^funnel(?:NeckHeight|NeckWidth|GapSum)Percent$/.test(key))d/=100;return d;}
        if(t==='Color')return h.color(v||'auto',c);
        if(t==='Font')return h.font(c?attrs(c):{kind:'AutoFont'});
        if(t==='LocalStringMapEntry')return h.localized(c);
        if(t==='Value')return c?h.value(c):['U'];
        if(t==='ChartLine')return line(c);
        if(t==='Border')return border(c,defaultValue);
        if(t==='ChartAxis')return axis(c);
        if(t==='ChartScale')return scale(c);
        if(t==='LabelArea')return label(c);
        throw new Error('Диаграмма: не обработан тип '+t+' ('+key+').');
    }
    function fields(n,cls,list,defaults){return list.split(' ').filter(Boolean).map(function(k){return read(n,cls,k,defaults&&defaults[k]);});}
    function line(n, defaultWidth, defaultStyle){
        var a=attrs(n), style=raw(n,'style');
        if (style===undefined && a.width==='0' && a.gap!=='true') return [4,0,[0],0,0,0,zero,0];
        return [4,0,[0],enumeration('ChartLineType',style===undefined?(!n&&defaultStyle||'Solid'):style),Number(a.width||(!n&&defaultWidth)||1),0,A('e5cabe59-d992-4d31-8086-3116931aff81'),a.gap==='true'?1:0];
    }
    function border(n, defaultWidth) {
        var a = attrs(n), styles = { WithoutBorder: 0, Single: 1, Embossed: 2, Underline: 4, Overline: 7, Double: 200 };
        var style = raw(n, 'style', 'WithoutBorder');
        if (!Object.hasOwn(styles, style)) throw new Error('Диаграмма: вид рамки ' + style);
        return [3, 0, [0], styles[style], Number(a.width || defaultWidth || 0), 0, A('48312c09-257f-4b29-b280-284dd89efc1e')];
    }
    function rect(n){return ['left','top','right','bottom'].map(function(k){return A(raw(n,k,'0'));});}
    function label(n){
        return [1].concat(fields(n,'LabelArea','location left top font textColor backColor transparent border borderColor marker orientation angle',
            preserveSettings?{location:'Auto',transparent:'true',border:1,marker:'Auto',orientation:'Auto'}:null));
    }
    function scale(n){
        var a=[2].concat(fields(n,'ChartScale','showTitle titleTextSource titlePlacement titleText titleArea gridLinesShowMode scaleLabelLocation',
            preserveSettings?{titlePlacement:'SpecialArea'}:null));
        a.push(child(n,'gridLine')?1:0);if(child(n,'gridLine'))a.push(line(child(n,'gridLine')));
        a.push.apply(a,fields(n,'ChartScale','gridLineColor labelFont labelColor labelOrientation labelFormat',preserveSettings?{labelOrientation:'Auto'}:null));
        a.push(child(n,'scaleLine')?1:0);if(child(n,'scaleLine'))a.push(line(child(n,'scaleLine')));
        return a.concat(fields(n,'ChartScale','scaleLineColor scaleStep labelAngle scaleLocation maxLabelRows scaleMarkLocation showInChart'));
    }
    function interval(n){
        var a=[0];['left','right'].forEach(function(k){var d=raw(n,k+'Date');if(!bool(n,k+'IsNum')&&d){a.push(0,A(d.replace(/[-:T]/g,'')));}else a.push(1,number(n,k+'Num'));});return a;
    }
    function axis(n){
        var limits=child(n,'interval'), record=interval(limits);
        if(!limits){
            ['minValue','maxValue'].forEach(function(k,i){
                var boundary=child(n,k);
                if(!boundary)return;
                var value=h.value(boundary);
                if(value[0]!=='N'&&value[0]!=='D')throw new Error('Диаграмма: неверная граница оси '+k);
                record[1+i*2]=value[0]==='N'?1:0;
                record[2+i*2]=value[1];
            });
        }
        return [0,number(n,'baseValue'),record].concat(fields(n,'ChartAxis','maxValueDetectionMethod minValueDetectionMethod'));
    }
    function series(n){return fields(n,'SeriesProperties','color line marker text strIsChanged expand indicator id valInfo key colorPriority');}
    function point(n){return fields(n,'PointProperties','text strIsChanged id color line marker expand indicator valInfo key colorPriority');}
    function trend(n){
        var details=child(n,'details');
        return [0].concat(fields(n,'Trendline','approximationType approximationDegree line factor color text showInLegend showEquation showDeterminationFactor marker',
            {factor:'Auto',marker:'Auto'}),
            [details?h.value(details):['U']],fields(n,'Trendline','stockChartUsedPointValue equationArea',{stockChartUsedPointValue:'OpenCloseAverage'}));
    }
    function bands(n){
        var items=kids(n,'item');
        return [1,items.length].concat(items.map(function(b){
            var data=fields(b,'GaugeChartQualityBand','begin end backColor text tooltip textString useTextString tooltipString useToolTipString');
            return preserveSettings?[3].concat(data,data.slice(0,2)):[0].concat(data);
        }),[attrs(n).useTextStr==='true'?1:0,attrs(n).useTooltipStr==='true'?1:0]);
    }
    function transparency(n,k){
        var value=child(n,k);
        return value&&attrs(value)['xsi:nil']!=='true'?[1,number(n,k)]:[0];
    }
    function reference(n,band){
        var cls=band?'ChartReferenceBand':'ChartReferenceLine';
        var a=[0].concat(fields(n,cls,band?'begin beginIsPointNumber end endIsPointNumber':'value valueIsPointNumber'),fields(n,cls,'labelText tooltip labelArea color'));
        a.push.apply(a,transparency(n,'semitransparencyPercent'));
        if(band){a.push(line(child(n,'border'),1,'None'),read(n,cls,'borderColor'));a.push.apply(a,transparency(n,'borderSemitransparencyPercent'));}
        else a.push(line(child(n,'line'),2));
        return a.concat(fields(n,cls,band?'details position displayAreaBegin displayAreaEnd':'details position',band?{displayAreaEnd:1}:null));
    }
    function references(n,band){
        var name=band?'referenceBand':'referenceLine', former=band?'chartReferenceBand':'chartReferenceLine';
        var items=n?n.kids.filter(function(r){return r.name===name||r.name===former;}):[];
        return [0,items.length].concat(items.map(function(r){return reference(r,band);}));
    }
    function palette(n, defaultKind) {
        var colors = paletteColors(n, 'customPalette');
        return [0].concat(fields(n, 'ChartColorPaletteDescription', 'colorPalette gradientPaletteStartColor gradientPaletteEndColor gradientPaletteMaxColors',
            preserveSettings ? { colorPalette: defaultKind || 'Auto' } : null), [colors.length], colors.map(function (c) { return h.color(c.text); }));
    }
    function ganttRecord(n) {
        var units={Minute:10,Hour:20,Day:30,Week:40,Month:50,Year:70};
        function gEnum(node,k,values) {
            var value=raw(node,k);
            if(!Object.hasOwn(values,value))throw new Error('Диаграмма Ганта: неизвестное '+k+' = '+value);
            return values[value];
        }
        function only(node,names) {
            if(!node)return;
            node.kids.forEach(function(k){if(names.indexOf(k.name)<0)throw new Error('Диаграмма Ганта: не поддерживается '+node.name+'/'+k.name);});
        }
        function date(k) {
            var value=raw(n,k);
            if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(value||''))throw new Error('Диаграмма Ганта: некорректная дата '+k);
            return A(value.replace(/[-:T]/g,''));
        }
        function color(node,k){return h.color(raw(node,k,'auto'));}
        function emptyTicks(node) {
            only(node,['ticks']);
            if(number(node,'ticks')!==0)throw new Error('Диаграмма Ганта: заполненная коллекция '+node.name);
        }
        function item(node,points) {
            only(node,['testMode','value','contentCacheItem','autoText','useValuesReverseBehavior']);
            var val=child(node,'value'), cache=child(node,'contentCacheItem'), pic=child(val,'picture');
            only(val,['itemKey','key','parentKey','leftKey','rightKey','extKey','title','cacheKey','baseData','font','picture']);
            only(cache,points?['mainColor','secondColor','backColor','textColor']:['mainColor','secondColor','hatchBetweenIntervalsColor']);
            if(!val||bool(node,'testMode')||number(val,'extKey')!==0||(pic&&(pic.kids.length||pic.text.trim())))throw new Error('Диаграмма Ганта: неподдерживаемые данные элемента');
            var rec=[8].concat(['itemKey','key','parentKey','leftKey','rightKey'].map(function(k){return number(val,k);}),
                [['U'],h.localized(child(val,'title')),['U'],number(val,'cacheKey'),number(val,'baseData')]);
            var v=[points?2:3,rec];
            if(points)v.push([4,0,[0],'',-1,-1,1,0,''],h.font(child(val,'font')?attrs(child(val,'font')):{kind:'AutoFont'}));
            var colors=[0,[0,color(cache,'mainColor'),color(cache,'secondColor')]];
            if(points)colors.push(color(cache,'backColor'),color(cache,'textColor'));
            else colors.push(color(cache,'hatchBetweenIntervalsColor'));
            return [points?1:0,[3,0,1,0,v,[0,1,colors],bool(node,'autoText'),bool(node,'useValuesReverseBehavior')]];
        }
        only(n,['chart','points','series','drawEmpty','timeScale','keepScaleVariant','fixedVariantMeasure','fixedVariantInterval','autoFullInterval',
            'fullIntervalBegin','fullIntervalEnd','visualBegin','intervalDrawType','noneVariantChars','noneVariantMeasure','verticalStretch',
            'verticalScrollEnable','showValueText','extTitle','outboundColor','backIntervals','linksColor','linksLine','showPointsText','showData',
            'textPlacement','intervalTextRepresentation','intervalEditBeginBorder','intervalEditEndBorder','intervalEditStep']);
        var scale=child(n,'timeScale'), levels=kids(scale,'level');
        only(scale,['placement','level','transparent','backColor','textColor','currentLevel']);
        var ts=[3,gEnum(scale,'placement',{Top:0}),levels.length];
        levels.forEach(function(level){
            only(level,['measure','interval','show','line','scaleColor','dayFormatRule','format','labels','backColor','textColor','showPereodicalLabels']);
            emptyTicks(child(level,'labels'));
            ts.push([8,gEnum(level,'measure',units),number(level,'interval'),bool(level,'show'),line(child(level,'line')),color(level,'scaleColor'),
                gEnum(level,'dayFormatRule',{MonthDay:1,WeekDay:2,MonthDayWeekDay:3}),h.localized(child(level,'format')),[0,[1,0,0]],
                color(level,'backColor'),color(level,'textColor'),bool(level,'showPereodicalLabels')]);
        });
        ts.push(bool(scale,'transparent'),color(scale,'backColor'),color(scale,'textColor'),number(scale,'currentLevel'));
        var back=child(n,'backIntervals');
        only(back,['collection','ticks']);
        emptyTicks(child(back,'collection'));
        var backgroundTicks=raw(back,'ticks','0');
        if(!/^\d+$/.test(backgroundTicks))throw new Error('Диаграмма Ганта: некорректная длительность фонового интервала.');
        var chart=child(n,'chart');
        if(!chart)throw new Error('Диаграмма Ганта: отсутствуют настройки диаграммы.');
        var record=create(chart,h,true,compatibility,v854);
        var gantt = [19,[0,record[0],record[1]],item(child(n,'points'),true),item(child(n,'series'),false),0,0,bool(n,'drawEmpty'),ts,
            gEnum(n,'keepScaleVariant',{Period:1,AllData:2,Auto:3}),gEnum(n,'fixedVariantMeasure',units),number(n,'fixedVariantInterval'),bool(n,'autoFullInterval'),
            date('fullIntervalBegin'),date('fullIntervalEnd'),date('visualBegin'),gEnum(n,'intervalDrawType',{Flat:0,Gradient:3}),number(n,'noneVariantChars'),
            gEnum(n,'noneVariantMeasure',units),gEnum(n,'verticalStretch',{None:0,StretchRowsAndData:2}),bool(n,'verticalScrollEnable'),gEnum(n,'showValueText',{None:0,Right:1}),
            h.localized(child(n,'extTitle')),color(n,'outboundColor'),[3,[0,[1,0,0],A(backgroundTicks)],[0,0]],0,color(n,'linksColor'),line(child(n,'linksLine')),
            [0,0,0],gEnum(n,'showPointsText',{Auto:0,Show:1}),gEnum(n,'showData',{Auto:0}),1,gEnum(n,'textPlacement',{Auto:0,Cut:1}),
            gEnum(n,'intervalTextRepresentation',{Auto:0})];
        var begin = child(n,'intervalEditBeginBorder'), end = child(n,'intervalEditEndBorder');
        if (v854 || child(n,'intervalEditStep') || begin || end) {
            var steps = ['Auto','Second','Minute','Hour','Day','Week','Month','Quarter','Year'];
            var step = raw(n,'intervalEditStep','Auto'), index = steps.indexOf(step);
            if (index < 0) throw new Error('Диаграмма Ганта: неизвестное intervalEditStep = ' + step);
            gantt[0] = 20;
            gantt.push(begin ? 1 : 0);
            if (begin) gantt.push(date('intervalEditBeginBorder'));
            gantt.push(end ? 1 : 0);
            if (end) gantt.push(date('intervalEditEndBorder'));
            gantt.push(index);
        }
        return gantt;
    }
    function dendrogramRecord(node) {
        function only(n, names) {
            if (!n) throw new Error('Дендрограмма: отсутствует обязательная запись.');
            n.kids.forEach(function (k) {
                if (!names.includes(k.name)) throw new Error('Дендрограмма: не поддерживается ' + n.name + '/' + k.name);
            });
        }
        function items(n, links) {
            var keys = ['itemKey', 'key', 'parentKey', 'leftKey', 'rightKey'];
            var linkKeys = links ? ['firstElementKey', 'secondElementKey', 'distance'] : [];
            only(n, ['testMode', 'value', 'contentCacheItem', 'autoText', 'useValuesReverseBehavior']);
            var value = child(n, 'value'), cache = child(n, 'contentCacheItem');
            only(value, keys.concat(['extKey', 'title', 'cacheKey', 'baseData'], linkKeys));
            only(cache, ['mainColor', 'secondColor']);
            if (bool(n, 'testMode') || number(value, 'extKey') !== 0) throw new Error('Дендрограмма: неподдерживаемые данные элемента.');
            var rec = [8].concat(keys.map(function (k) { return number(value, k); }),
                [['U'], h.localized(child(value, 'title')), ['U'], number(value, 'cacheKey'), number(value, 'baseData')]);
            var entry = [0, rec].concat(linkKeys.map(function (k) { return number(value, k); }));
            var colors = [0, h.color(raw(cache, 'mainColor')), h.color(raw(cache, 'secondColor'))];
            return [0, [3, 0, 1, 0, entry, [0, 1, colors], bool(n, 'autoText'), bool(n, 'useValuesReverseBehavior')]];
        }
        only(node, ['chart', 'elements', 'links', 'orientation', 'scaleType', 'countElements', 'fixedMinWidthElement', 'lineColor', 'line', 'verticalLabels']);
        var orientation = ['Top', 'Bottom', 'Right', 'Left'].indexOf(raw(node, 'orientation'));
        var scale = ['AllItems', 'ItemCount', 'MinimumWidth'].indexOf(raw(node, 'scaleType'));
        if (orientation < 0 || scale < 0) throw new Error('Дендрограмма: неизвестные ориентация или масштаб.');
        var record = create(child(node, 'chart'), h, true, compatibility, v854);
        return [0, [0, record[0], record[1]], items(child(node, 'elements'), false), items(child(node, 'links'), true), orientation, scale,
            number(node, 'countElements'), number(node, 'fixedMinWidthElement'), h.color(raw(node, 'lineColor')),
            line(child(node, 'line')), bool(node, 'verticalLabels')];
    }
    if(!chart)throw new Error('Диаграмма: отсутствуют настройки объекта.');
    if(/(?:^|:)GanttChart$/.test(attrs(chart)['xsi:type']||''))return [ganttRecord(chart)];
    if(/(?:^|:)Dendrogram$/.test(attrs(chart)['xsi:type']||''))return [dendrogramRecord(chart)];
    childrenChecked(chart);
    var seriesNodes=kids(chart,'realSeriesData'),extra=child(chart,'realExSeriesData'),points=kids(chart,'realPointData');
    var ns=number(chart,'realSeriesCount',seriesNodes.length),np=number(chart,'realPointCount',points.length);
    if(ns<0||np<0||ns*np>1000000||ns>100000||np>100000)throw new Error('Диаграмма слишком велика.');
    var sDesign=bool(chart,'isSeriesDesign'),pDesign=bool(chart,'isPointsDesign');
    var legacy = compatibility > 0 && compatibility < 80300;
    var mainPalette = child(chart, 'colorPaletteDescription'), bandsPalette = child(chart, 'referenceBandsColorPaletteDescription');
    var paletteKind = raw(chart, 'paletteKind');
    var data = kids(child(chart, 'realDataItems'), 'item');
    /* Version 64 keeps coordinates and a built-in palette, with no separate bands palette. */
    var classicPalette = legacy && paletteKind === 'Palette8' && mainPalette && !bandsPalette
        && mainPalette.kids.length === 1 && raw(mainPalette, 'colorPalette') === paletteKind
        && !data.some(function (item) { return child(item, 'editMode') || child(item, 'isToolTipFormatted'); })
        && raw(chart, 'legendPlacement') === (bool(chart, 'isShowLegend') ? 'UseCoordinates' : 'None')
        && raw(chart, 'titleAreaPlacement') === (bool(chart, 'isShowTitle') ? 'UseCoordinates' : 'None')
        && raw(chart, 'plotAreaPlacement') === 'UseCoordinates'
        && !('valuesReferenceLines valuesReferenceBands pointsReferenceLines pointsReferenceBands nonnumericValuesUse '
            + 'pointConnectionAcrossSkippedValues valuesToolTipShowMode valuesToolTipFillType pointsDropLinesShowMode '
            + 'valuesDropLinesShowMode selectionMode distributedKey innerRadiusDonutChart additionalValuesScale additionalValuesAxis '
            + 'valuesEditMode startAnglePieChart finishAnglePieChart isometricDepth').split(' ').some(function (key) { return child(chart, key); });
    var a=[74,number(chart,'seriesCurId'),number(chart,'pointsCurId'),sDesign,ns];
    if(sDesign){if(seriesNodes.length!==ns)throw new Error('Диаграмма: число серий не совпадает с данными.');seriesNodes.forEach(function(s){a.push.apply(a,series(s));});a.push.apply(a,series(extra));}
    a.push(pDesign,np);if(pDesign){if(points.length!==np)throw new Error('Диаграмма: число точек не совпадает с данными.');points.forEach(function(p){a.push.apply(a,point(p));});}
    a.push(sDesign||preserveSettings?number(chart,'curSeries'):0,pDesign||preserveSettings?number(chart,'curPoint'):0);
    a.push.apply(a,fields(chart,'Chart','chartType circleLabelType labelsDelimiter labelsLocation lbFormat lbpFormat labelsColor circleExpandMode chart3Dcrd title isShowTitle isShowLegend ttlBorder ttlBorderColor lgBorder lgBorderColor chBorder chBorderColor transparent bkgColor isTrnspTtl ttlColor isTrnspLeg legColor isTrnspCh chColor ttlTxtColor legTxtColor chTxtColor ttlFont legFont chFont isShowScale'));
    var vs=child(chart,'valuesScale'),ps=child(chart,'pointsScale'),ss=child(chart,'seriesScale');
    var scaleFlags=['isShowScaleVL','isShowSeriesScale','isShowPointsScale','isShowValuesScale'];
    var scaleDefaults=[raw(vs,'gridLinesShowMode')!=='DontShow',raw(ss,'scaleLabelLocation')!=='None',raw(ps,'scaleLabelLocation')!=='None',raw(vs,'scaleLabelLocation')!=='None'];
    a.push.apply(a,scaleDefaults.map(function(value,i){return bool(preserveSettings?chart:null,scaleFlags[i],value);}));
    a.push(h.localized((preserveSettings&&child(chart,'vsFormat'))||child(vs,'labelFormat')),raw(ps,'labelOrientation')==='Vertical'?1:0);
    a.push.apply(a,fields(chart,'Chart','scaleLine scaleColor isAutoSeriesName isAutoPointName maxMode maxSeries maxSeriesPrc spaceMode baseVal isOutline realPiePoint realStockSeries isLight isGradient isTransposition hideBaseVal dataTable dtVerLines dtHorLines dtHAlign dtFormat dtKeys isTransposed autoTransposition legendScrollEnable surfaceColor radarScaleType gaugeValuesPresentation'));
    a.push(bands(child(chart,'gaugeQualityBands')));
    a.push.apply(a,fields(chart,'Chart','beginGaugeAngle endGaugeAngle gaugeThickness gaugeLabelsLocation gaugeLabelsArcDirection gaugeBushThickness gaugeBushColor autoMaxValue userMaxValue autoMinValue userMinValue elementsIsInit'));
    ['elementsChart','elementsLegend','elementsTitle'].forEach(function(k){a.push.apply(a,rect(child(chart,k)));});
    a.push(0);
    a.push.apply(a,fields(chart,'Chart','borderColor border dataSourceDescription isDataSourceMode'));
    if(!bool(chart,'isDataSourceMode')){a.push(bool(chart,'isRandomizedNewValues',true));for(var i=0;i<ns*np;i++)a.push.apply(a,fields(data[i],'RealDataItem','dataValue infoValue tooltip'));}
    a.push(read(chart,'Chart','paletteKind'),preserveSettings?read(chart,'Chart','xLabelsOrientation','Auto'):read(ps,'ChartScale','labelOrientation'));
    a.push.apply(a,fields(chart,'Chart','labelsFont transparentLabelsBkg labelsBkgColor labelsBorder labelsBorderColor'));
    a.push.apply(a,preserveSettings?fields(chart,'Chart','titleIsInit legendIsInit chartIsInit'):[0,0,0]);
    a.push.apply(a,fields(chart,'Chart','splineMode multiStageLinkMode splineStrain funnelNeckHeightPercent funnelNeckWidthPercent funnelGapSumPercent multiStageLinkLine multiStageLinkColor translucenceMode',preserveSettings?{translucenceMode:'Auto'}:null));
    var opacity=number(chart,'translucencePercent');a.push(opacity>100?opacity:255-Math.floor(opacity*255/100),enumeration('ChartAnimation',preserveSettings?raw(chart,'animation','Auto'):'DontUse'),number(chart,'rebuildTime'),zero);
    var trends=[];seriesNodes.concat(extra?[extra]:[]).forEach(function(s){var ls=kids(s,'trendline');if(ls.length)trends.push([0,number(s,'id'),ls.length].concat(ls.map(trend)));});a.push(trends.length);a.push.apply(a,trends);
    if(sDesign)seriesNodes.concat([extra]).forEach(function(s){a.push(fields(s,'SeriesProperties','showGraphicalRepresentationOfDataInChartLegend showGraphicalRepresentationOfDataOnChart'));});
    a.push.apply(a,fields(chart,'Chart','seriesOrderInLegend valuesAxis pointsAxis pointsAxisValuesSource pointsAxisSeries bubbleSizeValueSource bubbleSizeCommonSeries bubbleSizing defaultBubbleSize minBubbleSize maxBubbleSize bubbleChartNegativeValuesShowMode pointsConnection pointsScale valuesScale seriesScale barChartPointsOrder gradientPaletteMaxColors gradientPaletteStartColor gradientPaletteEndColor',
        preserveSettings?{bubbleSizeValueSource:'NextSeries',bubbleSizeCommonSeries:-2,bubbleSizing:'IncreaseArea'}:null));
    var custom=paletteColors(chart,'customPalette');a.push(custom.length);custom.forEach(function(c){a.push(h.color(c.text));});
    if(pDesign)points.forEach(function(p){a.push([read(p,'PointProperties','color')]);});
    if(sDesign)seriesNodes.concat([extra]).forEach(function(s){a.push(fields(s,'SeriesProperties','color marker addType visualType valuesAxisUsage stackGroup valueLabelFormat percentLabelFormat dataTableLabelFormat valuesEditMode'));});
    if (classicPalette) {
        a[0] = 64;
        return [[11], a];
    }
    ['elementsChart','elementsLegend','elementsTitle'].forEach(function(k){a.push.apply(a,rect(child(chart,k)));});
    a.push.apply(a,fields(chart,'Chart','plotAreaPlacement legendPlacement titleAreaPlacement'));
    ['elementsChart','elementsLegend','elementsTitle'].forEach(function(k){var r=rect(child(chart,k));if(!preserveSettings&&k==='elementsChart'&&read(chart,'Chart','plotAreaPlacement')===1&&Number(r[3].atom)===0)r[3]=0.001;a.push.apply(a,r);});
    ['valuesReferenceLines','valuesReferenceBands','pointsReferenceLines','pointsReferenceBands'].forEach(function(k){a.push(references(child(chart,k),/Bands$/.test(k)));});
    /* Through 8.3.8 an omitted main description inherits Palette32. */
    var implicitPalette = compatibility > 0 && compatibility <= 80308 && paletteKind === 'Palette32' &&
        !mainPalette ? paletteKind : undefined;
    var implicitBands = !bandsPalette ? implicitPalette || (legacy ? 'Palette32' : undefined) : undefined;
    a.push(palette(mainPalette, implicitPalette), palette(bandsPalette, implicitBands));
    a.push.apply(a,fields(chart,'Chart','nonnumericValuesUse pointConnectionAcrossSkippedValues'));
    a.push([0].concat(fields(chart,'Chart','valuesToolTipShowMode valuesToolTipFillType pointsDropLinesShowMode valuesDropLinesShowMode')),[0,0,0,0],read(chart,'Chart','selectionMode'));
    if(!bool(chart,'isDataSourceMode'))for(var j=0;j<ns*np;j++)a.push([[1,h.localized(child(data[j],'tooltip')),bool(data[j],'isToolTipFormatted')],read(data[j],'RealDataItem','editMode')]);
    var distributed=read(chart,'Chart','distributedKey');a.push(distributed?A(distributed):{atom:''});
    a.push(read(chart,'Chart','innerRadiusDonutChart'),scale(child(chart,'additionalValuesScale')),axis(child(chart,'additionalValuesAxis')),read(chart,'Chart','valuesEditMode'));
    ['startAnglePieChart','finishAnglePieChart','isometricDepth'].forEach(function(k,i){var has=!!child(chart,k);a.push(has?1:0,has?number(chart,k):i===0?0:i===1?360:[13,46].indexOf(read(chart,'Chart','chartType'))>=0?20:50);});
    return [[11],a];
    function childrenChecked(n){
        n.kids.forEach(function(k){if(!schema.classes.Chart[k.name])throw new Error('Диаграмма: неизвестное свойство '+k.name);});return true;
    }
}
root.TemplateChartExport={create:create};
})(typeof window!=='undefined'?window:globalThis);
