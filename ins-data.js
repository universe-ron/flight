// Independent ground-study notes, paraphrased from Garmin 190-00592-03 Rev A (2007).
export const sourceURL='https://static.garmin.com/pumac/G1000%3ADiamondPhase6_PilotsGuide.pdf';
const page=(name,zh,ref,purpose,fields,steps,options=[])=>({name,zh,ref,purpose,fields,steps,options});
export const groups=[
{name:'MAP',pages:[
page('Navigation Map','導航地圖','1-25–1-26; 5-2–5-27','View your route and surrounding geographic / navigation information. 檢視航路與周遭導航資訊。',['Aircraft position','Active flight plan','Map range','Map layers'],'MAP softkey → choose a layer. Rotate the range control to change scale.',['TRAFFIC','TOPO','TERRAIN','AIRWAYS','DCLTR']),
page('Traffic Map','交通地圖','6-47–6-52','Displays available traffic information; not a substitute for visual separation. 顯示可用的交通資訊。',['Traffic symbols','Range','Traffic system status'],'Select MAP using large FMS, then Traffic Map using small FMS.'),
page('Stormscope','雷風暴資訊（選配）','6-25–6-29','Shows detected electrical discharge information; optional. 顯示雷電放電資訊。',['Strikes','Range','System status'],'Only if equipped; consult the applicable installation.'),
page('Weather Data Link','資料鏈氣象（選配）','6-1–6-24','View supported weather products with data age limitations.',['Weather products','Data age','Coverage'],'Only if equipped; consult applicable guide.'),
page('Terrain Proximity / TAWS','地形接近／警示','6-30–6-46','Shows terrain awareness information. TAWS availability depends on installation.',['Terrain relative elevation','Range','Alerts where equipped'],'Select MAP group, then terrain page. Advisory only.')
]},
{name:'WPT',pages:[
page('Airport Information','機場資訊','5-43–5-47','Review airport identity, runways, frequencies and available procedures.',['Airport identifier','Runways','Frequencies','Location'],'Select WPT → Airport Information; use FMS to select the airport.',['INFO','DP','STAR','APR','WX (optional)']),
page('Intersection Information','交會點資訊','5-48','Review a named intersection.',['Identifier','Location','Reference VOR'],'Select WPT then Intersection; enter identifier with FMS.'),
page('NDB Information','NDB 資訊','5-49–5-50','Review the non-directional beacon.',['Identifier','Frequency','Location'],'Select WPT then NDB; enter identifier with FMS.'),
page('VOR Information','VOR 資訊','5-51–5-52','Review VOR station information.',['Identifier','Frequency','Location'],'Select WPT then VOR; enter identifier with FMS.'),
page('User Waypoint Information','自訂航點','5-53–5-56','Review and create custom waypoints.',['Identifier','Position','Reference'],'Select WPT then User Waypoint; use cursor and ENT.')
]},
{name:'AUX',pages:[
page('Trip Planning','行程規劃','5-86–5-89','Estimate trip and fuel statistics using flight data or planning inputs.',['Trip Stats','Fuel Stats','Other Stats'],'Select AUX → Trip Planning; use FMS to select and edit applicable planning inputs.'),
page('Utility','工具／計時器','1-38–1-41; 5-90–5-92','Timers, departure time, trip statistics and scheduler. 設定計時模式、出發時間及提醒。',['Generic Timer','Flight Timer','Departure Time','Trip Statistics','Scheduler'],'Press FMS to activate cursor; large FMS selects field, small FMS changes setting; ENT confirms.',['Generic Timer direction','Flight Timer','Departure Time']),
page('GPS Status','GPS 狀態','1-14–1-17','Inspect receiver status and satellite reception. 檢查導航接收器與衛星訊號。',['Satellite sky plot','Signal strength','GPS receiver status','Position/time/GPS accuracy information'],'Select AUX then GPS Status. Review indicated reception; not a control for navigation accuracy.'),
page('System Setup','系統設定','1-33–1-37','Configure supported display and system preferences.',['Pilot Profile','Date/Time','Display Units','Navigation Status Box','Other settings'],'Select AUX → System Setup; press FMS, highlight a field with large FMS, select with small FMS, ENT to accept.',['Time Format']),
page('XM','XM 資訊（選配）','8-47–8-53','Optional XM services and radio information.',['Information','Radio'],'Available only with compatible equipment.'),
page('System Status','系統狀態','1-11–1-12','Review installed avionics components, versions and status.',['LRU status','Software information','Database information'],'Select AUX → System Status; inspect installed equipment and software.')
]},
{name:'NRST',pages:[
page('Nearest Airports','鄰近機場','5-57–5-59','Review nearby airport options.',['Identifier','Bearing','Distance','Runway / frequency information'],'Select NRST → Nearest Airports and use the cursor to highlight a station.'),
page('Nearest Intersections','鄰近交會點','5-60','Review nearby intersections.',['Identifier','Bearing','Distance'],'Select NRST then Nearest Intersections.'),
page('Nearest NDB','鄰近 NDB','5-61','Review nearby beacons.',['Identifier','Bearing','Distance','Frequency'],'Select NRST then Nearest NDB.'),
page('Nearest VOR','鄰近 VOR','5-62–5-63','Review nearby VOR stations.',['Identifier','Bearing','Distance','Frequency'],'Select NRST then Nearest VOR.'),
page('Nearest User Waypoints','鄰近自訂航點','5-64–5-65','Review nearby user-defined points.',['Identifier','Bearing','Distance'],'Select NRST then Nearest User Waypoints.'),
page('Nearest Frequencies','鄰近頻率','5-66–5-68','Review nearby communication facilities and their frequencies.',['Facility','Frequency'],'Select NRST then Nearest Frequencies.'),
page('Nearest Airspaces','鄰近空域','5-69–5-73','Review nearby airspace information and warnings.',['Airspace type','Controlling agency','Frequency'],'Select NRST then Nearest Airspaces.')
]}];
const entry=(name,zh,purpose,ref,sub=null,values=null)=>({name,zh,purpose,ref,sub,values});
export const menus={
TOP:[entry('INSET','內嵌地圖','Show a small map on the PFD.','1-21','INSET'),entry('PFD','PFD 設定','Configure display, wind, bearing pointers and units.','1-22','PFD'),entry('OBS','OBS 模式','Select OBS mode when eligible GPS navigation is active.','1-22'),entry('CDI','導航來源','Cycle between GPS and NAV receivers.','1-22',null,['GPS','VOR1','VOR2']),entry('ADF/DME','ADF／DME 調頻','Open applicable radio tuning window; optional.','1-22'),entry('XPDR','電晶體詢答機','Access transponder modes and code controls.','1-24','XPDR'),entry('IDENT','識別','Special position identification; use only as appropriate.','1-24'),entry('TMR/REF','計時／參考速度','Open timer and reference window.','1-24'),entry('NRST','鄰近機場','Open nearest airports window.','1-24'),entry('ALERTS','警示','Open alert window.','1-24')],
PFD:[entry('DFLTS','預設設定','Restore default PFD configuration.','1-22'),entry('WIND','風資訊','Choose the format for wind data.','1-22','WIND'),entry('DME','距離資訊','Toggle the optional DME information window.','1-22',null,['OFF','ON']),entry('BRG1','方位指針 1','Select bearing 1 navigation source.','1-22',null,['OFF','NAV1','GPS','ADF (optional)']),entry('HSI FMT','HSI 格式','Choose a compass rose or arc display.','1-22','HSI FMT'),entry('BRG2','方位指針 2','Select bearing 2 navigation source.','1-22',null,['OFF','NAV2','GPS','ADF (optional)']),entry('ALT UNIT','高度／氣壓單位','Configure altitude and barometric units.','1-22','ALT UNIT'),entry('STD BARO','標準氣壓','Set standard pressure: 29.92 inHg / 1013 hPa.','1-22')],
WIND:[entry('OPTN1','縱橫風分量','Shows longitudinal and lateral wind components.','1-22'),entry('OPTN2','風向／風速','Shows total wind direction and speed.','1-22'),entry('OPTN3','風向及分量','Shows overall wind direction plus head/crosswind components.','1-22'),entry('OFF','關閉','Hide wind information.','1-22')],
'HSI FMT':[entry('360 HSI','完整羅盤','Display a full compass rose.','1-22'),entry('ARC HSI','弧形羅盤','Display a 140° arc; bearing windows are unavailable.','1-22')],
'ALT UNIT':[entry('METERS','公尺附加顯示','Show meter values in addition to feet.','1-22',null,['OFF','ON']),entry('IN','英吋汞柱','Select inHg barometric units.','1-22'),entry('HPA','百帕','Select hPa barometric units.','1-22')],
INSET:[entry('OFF','關閉內嵌地圖','Remove the inset map.','1-21'),entry('DCLTR','簡化地圖','Cycle decreasing levels of map detail.','1-21',null,['DCLTR','DCLTR-1','DCLTR-2','DCLTR-3']),...['TRAFFIC','TOPO','TERRAIN'].map(n=>entry(n,'地圖圖層','Toggle this layer on the inset map.','1-21',null,['OFF','ON'])),...['STRMSCP','NEXRAD','XM LTNG'].map(n=>entry(n,'選配圖層','Optional weather data layer.','1-21'))],
XPDR:[entry('STBY','待命','No interrogation replies in standby.','1-24'),entry('ON','Mode A','Identification replies.','1-24'),entry('ALT','高度回報','Identification and altitude replies.','1-24'),entry('GND','地面模式','Ground mode where applicable.','1-24'),entry('VFR','VFR 代碼','US VFR code preset for this guide.','1-24'),entry('CODE','代碼設定','Open code entry; use digits 0–7.','1-24','CODE'),entry('IDENT','識別','Special position identification.','1-24')],
CODE:[...Array.from({length:8},(_,i)=>entry(String(i),'代碼數字','Enter one octal digit in the training code.','1-24')),entry('BKSP','退格','Remove the last entered digit.','1-24')]
};
export const practice=[
{q:'Display wind components using WIND Option 1.',zh:'設定風資訊為 Option 1。',key:'wind',value:'OPTN1'},
{q:'Select the ARC HSI format.',zh:'設定弧形 HSI。',key:'hsi',value:'ARC HSI'},
{q:'Set barometric units to hPa.',zh:'將氣壓單位設定為 hPa。',key:'baroUnit',value:'HPA'},
{q:'Set CDI source to VOR2.',zh:'將 CDI 導航來源設定為 VOR2。',key:'CDI',value:'VOR2'},
{q:'Open the MFD GPS Status page.',zh:'開啟 MFD GPS Status。',key:'page',value:'GPS Status'},
{q:'Select UTC as the system time format.',zh:'將 System Setup 的時間格式設為 UTC。',key:'Time Format',value:'UTC'},
{q:'Select DOWN for Generic Timer direction.',zh:'將 Utility 的 Generic Timer 方向設為 DOWN。',key:'Generic Timer direction',value:'DOWN'}];
export const initialState=()=>({wind:'OFF',hsi:'360 HSI',baroUnit:'IN',CDI:'GPS',xpdr:'STBY',code:'1200',baro:'30.12', 'Time Format':'Local 24hr','Generic Timer direction':'UP','Flight Timer':'PWR-ON','Departure Time':'PWR-ON',inset:'OFF'});
export const auxOptions={'Time Format':['Local 12hr','Local 24hr','UTC'],'Generic Timer direction':['UP','DOWN'],'Flight Timer':['PWR-ON','IN-AIR'],'Departure Time':['PWR-ON','IN-AIR']};

// Fixed index is the physical softkey number (1–12), based on figures 1-16–1-20.
export const pfdSlots={
 TOP:['','INSET','','PFD','OBS','CDI','ADF/DME','XPDR','IDENT','TMR/REF','NRST','ALERTS'],
 PFD:['','DFLTS','WIND','DME','BRG1','HSI FMT','ARC HSI','BRG2','ALT UNIT','STD BARO','BACK','ALERTS'],
 WIND:['','','OPTN1','OPTN2','OPTN3','','OFF','','','','BACK','ALERTS'],
 'HSI FMT':['','','','','','360 HSI','ARC HSI','','','','BACK','ALERTS'],
 'ALT UNIT':['','','','','','METERS','','IN','HPA','','BACK','ALERTS'],
 INSET:['OFF','DCLTR','','TRAFFIC','TOPO','TERRAIN','STRMSCP','NEXRAD','XM LTNG','','BACK','ALERTS'],
 XPDR:['','','STBY','ON','ALT','GND','VFR','CODE','IDENT','','BACK','ALERTS'],
 CODE:['0','1','2','3','4','5','6','7','IDENT','BKSP','BACK','ALERTS']
};
export const mfdSlots={
 TOP:['ENGINE','','MAP','','','','','','','DCLTR','SHW CHRT','CHKLIST'],
 MAP:['TRAFFIC','','TOPO','TERRAIN','AIRWAYS','STRMSCP','NEXRAD','XM LTNG','','','BACK',''],
 ENGINE:['ENGINE','','','','','LEAN','','','','DEC FUEL','INC FUEL','RST FUEL'],
 CHKLIST:['ENGINE','','','','','DONE','','','','','EXIT','EMERGCY']
};
