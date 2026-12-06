var KEY='penerimaan-gudang-v2',CAP=400,APP='Warehouse Management System Sermayam';
var TYPE={1:{k:'INVENTORY',cls:'t1',stock:true},2:{k:'SERVIS',cls:'t2',stock:false},3:{k:'CAPEX',cls:'t3',stock:true}};
var EMBED=false;try{EMBED=window.self!==window.top;}catch(e){EMBED=true;}
var S,ui={view:'datang',doc:null,form:null,ptPo:'all',f:{datang:'all',po:'all',mat:'all',div:'all'},q:{datang:'',po:'',mat:'',div:''},all:{datang:false,po:false,mat:false,div:false},msg:null,sf:'all',sq:'',wa:null,fu:0,grDate:''};

/* ---------- util ---------- */
function today(){var d=new Date();return ymd(d.getFullYear(),d.getMonth()+1,d.getDate());}
function ymd(y,m,d){if(m<1||m>12||d<1||d>31||y<1900)return '';return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');}
function uid(){return Math.random().toString(36).slice(2,9)+Math.random().toString(36).slice(2,5);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function fmt(n){return Number(n||0).toLocaleString('id-ID');}
function fdate(s){if(!s)return '';var p=String(s).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:s;}
function T(x){return String(x==null?'':x).trim();}
function typeOf(c){return TYPE[T(c).charAt(0)]||null;}
function isStock(c){var t=typeOf(c);return !!(t&&t.stock);}
/* dihitung sebagai stok: kode 1/3, atau material yang punya Stok Awal */
function inStk(c){if(isStock(c))return true;var x=S.mat.find(function(m){return T(m.code)===T(c);});return !!(x&&+x.open);}
function pl(t,c){return '<span class="pill '+c+'">'+esc(t)+'</span>';}
function pill(c){var t=typeOf(c);return t?pl(t.k,t.cls):'';}
function kk(po,code){var p=T(po),c=T(code);return p&&c?p+'|'+c:'';}
function nextNo(prefix,date){var d=date||today();var ym=d.slice(0,4)+d.slice(5,7);var k=prefix+ym;S.seq[k]=(S.seq[k]||0)+1;return prefix+'/'+ym+'/'+String(S.seq[k]).padStart(4,'0');}
function uniq(a){return a.filter(function(x,i){return x&&a.indexOf(x)===i;});}
function field(l,h){return '<div><label>'+l+'</label>'+h+'</div>';}

/* ---------- normalisasi nilai (paste & upload) ---------- */
var NUMF={qtyPo:1,qty:1,qtyPr:1,min:1,open:1},DATEF={date:1,prDate:1,takenDate:1};
var MONTHS={jan:1,feb:2,mar:3,apr:4,mei:5,may:5,jun:6,jul:7,agu:8,agt:8,aug:8,sep:9,sept:9,okt:10,oct:10,nov:11,des:12,dec:12};
function toISO(v){
  if(v instanceof Date){if(isNaN(v))return '';return ymd(v.getUTCFullYear(),v.getUTCMonth()+1,v.getUTCDate());}
  if(typeof v==='number'){if(v>20000&&v<80000){var e=new Date(Date.UTC(1899,11,30)+Math.round(v)*86400000);return ymd(e.getUTCFullYear(),e.getUTCMonth()+1,e.getUTCDate());}return '';}
  var s=T(v);if(!s)return '';
  if(/^\d{5}$/.test(s))return toISO(+s);
  var m=s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);if(m)return ymd(+m[1],+m[2],+m[3]);
  m=s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);if(m){var a=+m[1],b=+m[2],y=+m[3];if(y<100)y+=2000;if(a>12&&b<=12)return ymd(y,b,a);if(b>12&&a<=12)return ymd(y,a,b);return ymd(y,b,a);}
  m=s.match(/^(\d{1,2})[\s\-./]+([A-Za-z]+)[\s\-./]+(\d{2,4})$/);if(m){var mo=MONTHS[m[2].toLowerCase().slice(0,3)];var y2=+m[3];if(y2<100)y2+=2000;if(mo)return ymd(y2,mo,+m[1]);}
  m=s.match(/^([A-Za-z]+)[\s\-./]+(\d{1,2}),?\s*(\d{2,4})$/);if(m){var mo2=MONTHS[m[1].toLowerCase().slice(0,3)];var y3=+m[3];if(y3<100)y3+=2000;if(mo2)return ymd(y3,mo2,+m[2]);}
  var p=Date.parse(s);if(!isNaN(p)){var d2=new Date(p+43200000);return ymd(d2.getFullYear(),d2.getMonth()+1,d2.getDate());}
  return '';}
function numStr(v){
  if(typeof v==='number')return isFinite(v)?String(v):'';
  var s=T(v).replace(/\s/g,'');if(!s)return '';
  var c=s.indexOf(','),d=s.indexOf('.');
  if(c>=0&&d>=0){s=s.lastIndexOf(',')>s.lastIndexOf('.')?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');}
  else if(c>=0){s=s.replace(',','.');}
  else if(d>=0&&/^\d{1,3}(\.\d{3})+$/.test(s)){s=s.replace(/\./g,'');}
  return isNaN(+s)?'':s;}
function normField(f,v){
  if(v==null)return '';
  if(DATEF[f])return toISO(v);
  if(NUMF[f])return numStr(v);
  if(f==='taken'){var s=T(v).toUpperCase();if(!s)return '';return (s==='YA'||s==='Y'||s==='YES'||s==='SUDAH'||s==='TRUE'||s==='1')?'YA':'TIDAK';}
  if(f==='code'){if(typeof v==='number')return String(Math.round(v));return T(v).replace(/\s+/g,'').replace(/\.0+\$/,'');}
  if(f==='acc'&&typeof v==='number')return String(v);
  if(f==='wa'&&typeof v==='number')return String(Math.round(v));
  if(v instanceof Date)return toISO(v);
  return T(v);}

/* ---------- data ---------- */
function blank(o){var r={id:uid(),gr:'',code:'',name:'',po:'',qtyPo:'',qty:'',date:today(),do:'',taken:'TIDAK',by:'',takenDate:'',sjk:'',mt:'',gt:'',to:'',ti:'',gi:'',note:'',bppbId:'',outQty:0,div:'',sub:false};for(var k in o)r[k]=o[k];return r;}
function blankPo(o){var r={id:uid(),pr:'',prDate:'',po:'',date:'',supplier:'',div:'',code:'',name:'',unit:'',qtyPr:'',qty:'',note:''};for(var k in o)r[k]=o[k];return r;}
function blankMat(o){var r={id:uid(),code:'',acc:'',name:'',unit:'',cat:'',use:'',grp:'',min:'',open:'',store:'',bin:''};for(var k in o)r[k]=o[k];return r;}
function blankDiv(o){var r={id:uid(),div:'',name:'',wa:'',note:''};for(var k in o)r[k]=o[k];return r;}
function seed(){
  var d=[['GR-JAGF26120848','232019900160','MINYAK GORENG 1 L - ANY','GPA842611200014',6,'DO842611200014DO12648'],
  ['GR-JAGF26120849','232019900160','MINYAK GORENG 1 L - ANY','GPA842611200010',11,'DO842611200010DO12650'],
  ['GR-JAGF26120850','232019900160','MINYAK GORENG 1 L - ANY','GPA842611200018',12,'DO842611200018DO12649'],
  ['GR-JAGF26120851','232019900064','MIE INSTAN GORENG - SUPERMIE','GPA842611200015',90,'DO842611200015DO12660'],
  ['GR-JAGF26120852','232019900064','MIE INSTAN GORENG - SUPERMIE','GPA842611200011',165,'DO842611200011DO12661'],
  ['GR-JAGF26120853','232019900064','MIE INSTAN GORENG - SUPERMIE','GPA842611200020',180,'DO842611200020DO12662'],
  ['GR-JAGF26120854','232019900047','KALDU AYAM - ROYCO','GPA842611200012',132,'DO842611200012DO12667'],
  ['GR-JAGF26120854','232019900010','IKAN KALENG','GPA842611200012',55,'DO842611200012DO12667']];
  var rows=d.map(function(x){return blank({gr:x[0],code:x[1],name:x[2],po:x[3],qtyPo:String(x[4]),qty:String(x[4]),date:'2026-11-30',do:x[5],taken:'YA',by:'ISRO',takenDate:'2026-11-30',sjk:'SJ/CWH/202611/001937'});});
  rows.push(blank({gr:'GR-CONTOH-001',code:'100101',name:'Filter Oli Mesin HD785',qty:'24',date:'2026-12-01',do:'DO-CONTOH-01',div:'Workshop',sub:true,note:'CONTOH'}));
  rows.push(blank({gr:'GR-CONTOH-002',code:'100118',name:'Hydraulic Oil Tellus 68',qty:'3',date:'2026-12-01',do:'DO-CONTOH-01',div:'Workshop',sub:true,note:'CONTOH'}));
  var mat=[blankMat({code:'100101',acc:'FLT-0101',name:'Filter Oli Mesin HD785',unit:'pcs',cat:'Spare Part',use:'Servis rutin HD785',grp:'Filter',min:'10',store:'Gudang Utama',bin:'A-01-02'}),
    blankMat({code:'100118',acc:'OIL-0118',name:'Hydraulic Oil Tellus 68',unit:'drum',cat:'Oli & Pelumas',use:'Sistem hidrolik',grp:'Pelumas',min:'5',store:'Gudang Utama',bin:'B-03-01'}),
    blankMat({code:'300101',acc:'GEN-0101',name:'Genset 100 kVA',unit:'unit',cat:'Aset',use:'Pembangkit listrik',grp:'Genset',min:'0',store:'Gudang Aset',bin:'C-01'})];
  return {sample:true,settings:{company:'PT. Global Papua Abadi',warehouse:'Gudang'},bppbs:[],seq:{},po:[],mat:mat,div:[blankDiv({div:'Workshop',name:'Contoh PIC Workshop'}),blankDiv({div:'Operasional',name:'Contoh PIC Operasional'})],rows:rows};
}
function normalizeState(s){
  if(!s||typeof s!=='object')return seed();
  s.bppbs=s.bppbs||[];s.seq=s.seq||{};s.rows=s.rows||[];
  if(!s.po){s.po=[];if(s.sample){s.rows.forEach(function(r){if(r.po&&r.code&&!s.po.some(function(p){return p.po===r.po&&p.code===r.code;}))s.po.push(blankPo({po:r.po,code:r.code,name:r.name,qty:String(r.qtyPo),date:r.date}));});}}
  if(!s.mat){s.mat=[];if(s.sample)s.mat=seed().mat;}
  if(!s.div){s.div=[];if(s.sample)s.div=seed().div;}
  s.settings=s.settings||{company:'PT. Global Papua Abadi',warehouse:'Gudang'};
  applyStokAwal(s);
  s.bppbs.forEach(function(b){if(!b.lines){var m={};(b.rowIds||[]).forEach(function(id){var r=s.rows.find(function(x){return x.id===id;});if(r)m[r.code]=(m[r.code]||0)+(+r.qty||0);});
    b.lines=Object.keys(m).map(function(c){return {code:c,qty:m[c],note:''};});b.status=b.status||'Dikeluarkan';b.issued=b.issued||b.date;if(typeof b.sjk==='string')b.sjk={no:b.sjk,date:b.date};b.refs=b.refs||{};}});
  return s;
}
function load(){var s=null;try{var r=localStorage.getItem(KEY);if(r)s=JSON.parse(r);}catch(e){}
  return normalizeState(s||seed());}
/* stok awal dari Excel (stok-awal.js): dimuat sekali, material yang namanya sudah ada tidak ditimpa */
function applyStokAwal(s){
  if(!s||s.stokAwalLoaded||!window.STOK_AWAL||!window.STOK_AWAL.length)return false;
  s.mat=s.mat||[];var names={},codes={};
  s.mat.forEach(function(m){names[T(m.name).toLowerCase()]=m;codes[T(m.code)]=1;});
  window.STOK_AWAL.forEach(function(x){
    var ex=names[T(x.n).toLowerCase()];
    if(ex){if(!T(ex.open))ex.open=String(x.o);return;}
    if(codes[x.c])return;
    s.mat.push(blankMat({code:x.c,name:x.n,unit:x.u,cat:x.k,grp:x.g,use:x.f,min:String(x.m),open:String(x.o),store:x.s,bin:x.b}));});
  s.stokAwalLoaded=true;return true;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}fbPush();}

/* ---------- firebase sync ---------- */
function fbInit(){
  try{
    if(!window.firebase||!window.FIREBASE_CONFIG||!window.FIREBASE_CONFIG.databaseURL)return null;
    if(!firebase.apps.length)firebase.initializeApp(window.FIREBASE_CONFIG);
    return firebase.database().ref(window.FIREBASE_CONFIG.dbPath||'wms_sermayam_v6_5');
  }catch(e){return null;}
}
var _fbRef=null,_fbApplying=false,_fbTimer=null;
function fbSaveNow(){
  if(!_fbRef||_fbApplying)return;
  try{_fbRef.set(JSON.parse(JSON.stringify(S)));}catch(e){}
}
function fbPushLater(){setTimeout(function(){_fbApplying=false;fbSaveNow();},0);}
function fbPush(){
  if(!_fbRef||_fbApplying)return;
  clearTimeout(_fbTimer);
  _fbTimer=setTimeout(fbSaveNow,250);
}
function applyRemoteSnapshot(val){
  if(!val||typeof val!=='object')return false;
  var nextState=normalizeState(JSON.parse(JSON.stringify(val)));
  var incoming=JSON.stringify(nextState);
  if(incoming===JSON.stringify(S))return false;
  _fbApplying=true;
  S=nextState;
  try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
  render();
  _fbApplying=false;
  return true;
}
function fbStartSync(){
  _fbRef=fbInit();
  if(!_fbRef)return;
  _fbRef.once('value',function(snap){
    var val=snap.val();
    if(val&&typeof val==='object'){applyRemoteSnapshot(val);}
    else{fbSaveNow();}
  },function(){});
  _fbRef.on('value',function(snap){
    var val=snap.val();
    if(!val||typeof val!=='object'){fbSaveNow();return;}
    applyRemoteSnapshot(val);
  });
}

/* ---------- turunan & kalkulasi ---------- */
function matOf(code){var c=T(code);return c?S.mat.find(function(m){return T(m.code)===c;}):null;}
function resolveCode(val){
  var v=T(val);if(!v)return '';
  if(matOf(v)||typeOf(v))return v;
  var low=v.toLowerCase();
  var m=S.mat.find(function(x){return T(x.name).toLowerCase()===low||(T(x.code)+' - '+T(x.name)).toLowerCase()===low;});
  if(m)return T(m.code);
  var r=S.rows.find(function(x){return T(x.name).toLowerCase()===low;});
  if(r&&T(r.code))return T(r.code);
  var p=S.po.find(function(x){return T(x.name).toLowerCase()===low;});
  if(p&&T(p.code))return T(p.code);
  return v;
}
function nameFor(code){var m=matOf(code);if(m&&T(m.name))return T(m.name);var r=S.rows.find(function(x){return T(x.code)===T(code)&&T(x.name);});if(r)return T(r.name);var p=S.po.find(function(x){return T(x.code)===T(code)&&T(x.name);});return p?T(p.name):'';}
function unitOf(code){var m=matOf(code);if(m&&T(m.unit))return T(m.unit);var p=S.po.find(function(x){return T(x.code)===T(code)&&T(x.unit);});return p?T(p.unit):'pcs';}
function poMap(){var m={};S.po.forEach(function(p){var k=kk(p.po,p.code);if(k)m[k]=(m[k]||0)+(+p.qty||0);});return m;}
function poDiv(po,code){var p=S.po.find(function(x){return T(x.po)===T(po)&&T(x.code)===T(code)&&T(x.div);});if(p)return T(p.div);var p2=S.po.find(function(x){return T(x.po)===T(po)&&T(x.div);});return p2?T(p2.div):'';}
function totMap(){var g={};S.rows.forEach(function(r){var k=kk(r.po,r.code);if(!k)return;var o=g[k]||(g[k]={all:0,gr:0});var q=+r.qty||0;o.all+=q;if(T(r.gr))o.gr+=q;});return g;}
function groups(){var pm=poMap(),tm=totMap(),g={};
  Object.keys(pm).forEach(function(k){g[k]={po:pm[k],all:0,gr:0,tot:0};});
  Object.keys(tm).forEach(function(k){var o=g[k]||(g[k]={po:0,all:0,gr:0,tot:0});o.all=tm[k].all;o.gr=tm[k].gr;});
  S.rows.forEach(function(r){var k=kk(r.po,r.code);if(!k)return;var o=g[k]||(g[k]={po:0,all:0,gr:0,tot:0});
    if(!T(r.gr)&&(+r.qty||0)>0)o.tot+=(+r.qty||0);});
  Object.keys(g).forEach(function(k){var o=g[k];o.tot+=o.gr;});
  return g;}
function stockMap(){var m={};
  S.mat.forEach(function(x){var c=T(x.code);if(!c)return;m[c]={in:0,out:0,open:+x.open||0};});
  S.rows.forEach(function(r){if(!isStock(r.code)||!T(r.gr))return;var c=T(r.code),o=m[c]||(m[c]={in:0,out:0,open:0}),q=+r.qty||0;o.in+=q;if(r.bppbId)o.out+=q;});
  S.bppbs.forEach(function(b){if(b.status!=='Dikeluarkan')return;b.lines.forEach(function(l){var c=T(l.code);if(!(isStock(c)||(m[c]&&m[c].open)))return;
    var o=m[c]||(m[c]={in:0,out:0,open:0});o.out+=(+l.qty||0);});});
  return m;}
function stockList(){var sm=stockMap(),seen={},out=[];
  function add(code,m){var c=T(code);if(!c||seen[c])return;if(!inStk(c))return;seen[c]=1;
    var s=sm[c]||{in:0,out:0,open:0},st=(s.open||0)+s.in-s.out,min=m?+m.min||0:0;
    out.push({code:c,m:m,name:(m&&T(m.name))||nameFor(c),open:s.open||0,in:s.in,out:s.out,stock:st,need:!!(m&&T(m.min)!==''&&st<=min)});}
  S.mat.forEach(function(m){add(m.code,m);});
  S.rows.forEach(function(r){if(isStock(r.code)&&T(r.gr))add(r.code,matOf(r.code));});
  return out;}
function postFix(r,o){o=o||{};var k=kk(r.po,r.code),pm=poMap();
  if(o.q&&k&&pm[k]>0&&!T(r.qtyPo))r.qtyPo=String(pm[k]);
  if(o.div&&!T(r.div)&&T(r.po)){var dv=poDiv(r.po,r.code);if(dv)r.div=dv;}
  if(o.s&&T(r.code)){var t=typeOf(r.code);if(t&&!t.stock){r.taken='YA';if(!T(r.takenDate))r.takenDate=r.date||today();}}}

/* ---------- validasi & status baris ---------- */
function infoDtg(r,g){var e=[],fl=[],code=T(r.code),t=typeOf(code),q=+r.qty||0,k=kk(r.po,code),gp=k&&g[k];
  var hasAny=T(r.gr)||code||T(r.name)||T(r.po)||q>0||T(r.do);
  if(hasAny){if(!code)e.push('Material Code kosong');else if(!t)e.push('Kode harus diawali 1, 2, atau 3');
    if(!(q>0))e.push('Qty Datang harus > 0');if(!r.date)e.push('Tgl Datang kosong');}
  if(t&&t.stock&&!T(r.gr))fl.push('belumgr');
  if(r.taken!=='YA'&&q>0)fl.push('notaken');
  if(r.taken==='YA')fl.push('taken');
  if(t&&t.stock&&T(r.gr)&&r.taken!=='YA'&&q>0)fl.push('stok');
  var sisa=gp&&gp.po>0?gp.po-gp.tot:null;
  if(sisa!==null){if(sisa<0)e.push('Melebihi Qty PO ('+fmt(gp.po)+')');else if(sisa>0)fl.push('parsial');}
  if(e.length)fl.push('bad');
  var st=!hasAny?'':e.length?pl('Cek ('+e.length+')','bad'):r.taken==='YA'?pl('Diambil'+(r.sjk?' · '+r.sjk:''),'ok'):(t&&!t.stock)?pl('Siap ambil (servis)','info'):!T(r.gr)?pl('Belum GR','t3'):pl('Di stok','ok');
  return {e:e,fl:fl,txt:[r.gr,r.code,r.name,r.po,r.do,r.sjk,r.by,r.div,r.date].join(' ').toLowerCase(),cells:{TYPE:pill(r.code),SISA:gp&&gp.po>0?fmt(sisa):'',STATUS:st}};
}
function infoPo(r){var e=[],fl=[];
  var hasAny=T(r.po)||T(r.pr)||T(r.code)||T(r.name)||(+r.qty>0)||(+r.qtyPr>0);
  if(hasAny&&!T(r.po)&&!T(r.pr))e.push('No. PO / PR kosong');
  if(hasAny&&!T(r.code))e.push('Material Code kosong');
  if((+r.qty>0)&&(+r.qtyPr>0)&&(+r.qty>+r.qtyPr))fl.push('gtpr');
  var pt=(T(r.po)+T(r.pr)+T(r.div)).toLowerCase();
  if(pt.indexOf('mnm')>=0)fl.push('ptmnm');
  if(pt.indexOf('gpa')>=0)fl.push('ptgpa');
  if(e.length)fl.push('bad');
  return {e:e,fl:fl,txt:[r.pr,r.po,r.supplier,r.div,r.code,r.name,r.note].join(' ').toLowerCase(),cells:{}};
}
function infoMat(r){var e=[],fl=[],m=stockMap()[T(r.code)];
  if(T(r.code)||T(r.name)){if(!T(r.code))e.push('Kode kosong');if(!T(r.name))e.push('Nama kosong');}
  if(m&&T(r.min)!==''&&((m.open||0)+m.in-m.out)<=(+r.min||0))fl.push('need');
  if(e.length)fl.push('bad');
  return {e:e,fl:fl,txt:[r.code,r.acc,r.name,r.cat,r.use,r.grp,r.store,r.bin].join(' ').toLowerCase(),cells:{}};
}
function infoDiv(r){var e=[],fl=[];
  if((T(r.div)||T(r.name)||T(r.wa))&&!T(r.div))e.push('Divisi kosong');
  if(e.length)fl.push('bad');
  return {e:e,fl:fl,txt:[r.div,r.name,r.wa,r.note].join(' ').toLowerCase(),cells:{}};
}

/* ---------- definisi tabel ketik ---------- */
var ALIAS_DTG={gr:['nogr','gr','no goods receipt','goods receipt'],code:['materialcode','kode','kodebarang','itemcode','material'],name:['itemname','namabarang','deskripsi','uraian','item'],
  po:['nopo','po','purchaseorder'],qtyPo:['qtypo','orderqty','jmlpo'],qty:['qtydatang','qty','qtyterima','jumlah','jml','qtyreceived'],
  date:['tgldatang','tanggaldatang','tglterima','tanggalterima','tgl','tanggal','date'],do:['nodo','do','deliveryorder','sj'],
  taken:['sudahdiambil','diambil','statusambil','taken'],by:['diambiloleh','pengambil','penerima','by'],
  takenDate:['tglpengambilan','tanggalpengambilan'],sjk:['nosjk','sjk'],mt:['nomt'],gt:['nogt'],to:['noto'],ti:['noti'],gi:['nogi'],note:['keterangan','catatan'],div:['divisipr','divisi','dept','departemen']};
var CFG={
 datang:{key:'rows',blank:blank,alias:ALIAS_DTG,info
