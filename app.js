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
function inStk(c){if(isStock(c))return true;return S.mat.some(function(m){return T(m.code)===T(c)&&+m.open;});}
function pl(t,c){return '<span class="pill '+c+'">'+esc(t)+'</span>';}
function pill(c){var t=typeOf(c);return t?pl(t.k,t.cls):'';}
function kk(po,code){var p=T(po),c=T(code);return p&&c?p+'|'+c:'';}
function nextNo(prefix,date){var d=date||today();var ym=d.slice(0,4)+d.slice(5,7);var k=prefix+ym;S.seq[k]=(S.seq[k]||0)+1;return prefix+'/'+ym+'/'+String(S.seq[k]).padStart(4,'0');}
function uniq(a){return a.filter(function(x,i){return x&&a.indexOf(x)===i;});}
function field(l,h){return '<div><label>'+l+'</label>'+h+'</div>';}
function waNum(v){var s=String(v==null?'':v).replace(/\D/g,'');if(!s)return '';if(s.indexOf('0')===0)s='62'+s.slice(1);return s;}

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
  var p=Date.parse(s);if(!isNaN(p)){var d2=new Date(p+43200000);return ymd(d2.getUTCFullYear(),d2.getUTCMonth()+1,d2.getUTCDate());}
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
  if(f==='code'){if(typeof v==='number')return String(Math.round(v));return T(v).replace(/\s+/g,'').replace(/\.0+$/,'');}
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
/* stok awal dari Excel (stok-awal.js). Dijalankan sekali per versi data (STOK_AWAL_VER).
   - material yang sudah ada (kode sama) tidak ditimpa; Stok Awal hanya diisi bila masih kosong
   - baris sementara dari impor lama (kode berawalan 1TMP/2TMP/3TMP) dibuang bila belum dipakai transaksi apa pun */
var _stokAwalChanged=false;
function applyStokAwal(s){
  var ver=window.STOK_AWAL_VER||'';
  if(!s||!window.STOK_AWAL||!window.STOK_AWAL.length||s.stokAwalVer===ver)return false;
  s.mat=s.mat||[];
  var byOn={},byNB={};
  function lc(x){return T(x).toLowerCase();}
  s.mat.forEach(function(m){if(!byOn[lc(m.name)])byOn[lc(m.name)]=m;var k=lc(m.name)+'|'+lc(m.bin);if(!byNB[k])byNB[k]=m;});
  window.STOK_AWAL.forEach(function(x){
    var ex=byOn[lc(x.on)]||byNB[lc(x.n)+'|'+lc(x.b)];
    if(ex){
      if(lc(ex.name)===lc(x.on))ex.name=x.n;
      if(!T(ex.code)||/^[123]TMP\d/.test(T(ex.code)))ex.code=x.c;
      if(!T(ex.acc))ex.acc=x.a;
      if(T(ex.open)==='')ex.open=String(x.o);
      [['unit','u'],['cat','k'],['grp','g'],['use','f'],['store','s'],['bin','b']].forEach(function(p){if(!T(ex[p[0]]))ex[p[0]]=x[p[1]];});
      if(T(ex.min)==='')ex.min=String(x.m);
      return;}
    var m=blankMat({code:x.c,acc:x.a,name:x.n,unit:x.u,cat:x.k,grp:x.g,use:x.f,min:String(x.m),open:String(x.o),store:x.s,bin:x.b});
    s.mat.push(m);byOn[lc(x.on)]=m;byNB[lc(x.n)+'|'+lc(x.b)]=m;});
  s.stokAwalLoaded=true;s.stokAwalVer=ver;_stokAwalChanged=true;return true;}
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
  if(!_fbRef||_fbApplying||RO())return;
  try{
    _fbRef.set(JSON.parse(JSON.stringify(S))).catch(function(e){
      console.error('Gagal simpan ke cloud:', e);
      try{ui.msg={t:'err',x:'Perubahan belum tersimpan ke cloud. Pastikan akun Anda terdaftar sebagai editor dan email sudah diverifikasi.'};render();}catch(_){}
    });
  }catch(e){ console.error('Gagal menyiapkan data:', e); }
}
function fbPush(){
  if(!_fbRef||_fbApplying||RO())return;
  clearTimeout(_fbTimer);
  _fbTimer=setTimeout(fbSaveNow,250);
}
function applyRemoteSnapshot(val){
  if(!val||typeof val!=='object')return false;
  var nextState=normalizeState(JSON.parse(JSON.stringify(val)));
  var incoming=JSON.stringify(nextState);
  var needPush=!!window.STOK_AWAL_VER&&val.stokAwalVer!==window.STOK_AWAL_VER;
  if(incoming===JSON.stringify(S)){if(needPush)fbPush();return false;}
  _fbApplying=true;
  S=nextState;
  try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
  render();
  _fbApplying=false;
  if(_stokAwalChanged||needPush){_stokAwalChanged=false;fbPush();}
  return true;
}
var _syncOn=false;
function fbStopSync(){if(_fbRef){try{_fbRef.off();}catch(e){}}_fbRef=null;_syncOn=false;}
function fbStartSync(){
  if(_syncOn)return;
  _fbRef=fbInit();
  if(!_fbRef)return;
  _syncOn=true;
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
  S.mat.forEach(function(x){var c=T(x.code);if(!c)return;var o=m[c]||(m[c]={in:0,out:0,open:0});o.open+=(+x.open||0);});
  S.rows.forEach(function(r){if(!isStock(r.code)||!T(r.gr))return;var c=T(r.code),o=m[c]||(m[c]={in:0,out:0,open:0}),q=+r.qty||0;o.in+=q;if(r.bppbId)o.out+=q;});
  S.bppbs.forEach(function(b){if(b.status!=='Dikeluarkan')return;b.lines.forEach(function(l){var c=T(l.code);if(!(isStock(c)||(m[c]&&m[c].open)))return;
    var o=m[c]||(m[c]={in:0,out:0,open:0});o.out+=(+l.qty||0);});});
  return m;}
/* nama tanpa kode bin di belakang, mis. "HELM SAFETY WHITE (A1.1)" -> "HELM SAFETY WHITE" */
function cleanName(n,bin){var t=T(n).replace(/\s+/g,' '),m=t.match(/\s*\(([A-Za-z]{1,2}\d{1,2}(?:\.\d{1,2})?)\)\s*$/);return m&&T(bin).toUpperCase()===m[1].toUpperCase()?t.slice(0,m.index).trim():t;}
/* satu baris per material (kode + bin); mutasi masuk/keluar per kode dibebankan ke baris pertama dengan kode itu */
function stockList(){var sm=stockMap(),first={},hasMat={},names={},out=[];
  S.mat.forEach(function(m){var c=T(m.code);if(!c)return;(names[c]=names[c]||{})[cleanName(m.name,m.bin).toUpperCase()]=1;});
  S.mat.forEach(function(m){var c=T(m.code),s=(c&&sm[c])||{in:0,out:0},op=+m.open||0,i=0,o=0;
    if(c){hasMat[c]=1;if(!first[c]){first[c]=1;i=s.in;o=s.out;}}
    var st=op+i-o;
    out.push({id:m.id,code:c,m:m,name:T(m.name)||nameFor(c),open:op,in:i,out:o,stock:st,need:T(m.min)!==''&&st<=(+m.min||0),dup:!!(c&&Object.keys(names[c]).length>1)});});
  Object.keys(sm).forEach(function(c){if(hasMat[c]||!inStk(c))return;var s=sm[c],st=s.open+s.in-s.out;
    out.push({id:'',code:c,m:null,name:nameFor(c),open:0,in:s.in,out:s.out,stock:st,need:false,dup:false});});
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
  if(T(r.code)||T(r.name)){if(!T(r.name))e.push('Nama kosong');}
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
 datang:{key:'rows',blank:blank,alias:ALIAS_DTG,info:infoDtg,
  fix:function(r,o){postFix(r,o);},
  cols:[['gr','No. GR','text','w1 mono'],['code','Material Code','text','w2 mono'],['name','Item Name','text','w3'],['TYPE','Item Type'],['po','No. PO','text','w4 mono'],['qtyPo','Qty PO','number','w5'],['qty','Qty Datang','number','w5'],['date','Tgl Datang','date','w6'],['do','No DO','text','w7 mono'],['taken','Sudah Diambil','sel'],['by','Diambil Oleh','text','w8'],['takenDate','Tgl Pengambilan','date','w6'],['sjk','No SJK','text','w9 mono'],['mt','No MT','text','w4 mono'],['gt','No GT','text','w4 mono'],['to','No TO','text','w4 mono'],['ti','No TI','text','w4 mono'],['gi','No GI','text','w4 mono'],['note','Keterangan','text','w11'],['div','Divisi PR','text','w8'],['SISA','Sisa PO','','r'],['STATUS','Status']],
  filters:[['all','Semua baris'],['belumgr','Belum GR'],['notaken','Belum diambil'],['taken','Sudah diambil'],['stok','Di stok (sudah GR, belum diambil)'],['parsial','PO parsial'],['bad','Perlu dicek']],
  tiles:[['Baris kedatangan','all'],['Belum GR','belumgr'],['Belum diambil','notaken'],['Sudah diambil','taken'],['Perlu dicek','bad']]},
 po:{key:'po',blank:blankPo,info:infoPo,
  alias:{pr:['nopr','pr','purchaserequest'],prDate:['prdate','tglpr','tanggalpr'],po:['nopo','po','purchaseorder'],date:['podate','tglpo','tanggalpo','tgl','tanggal'],
    supplier:['supplier','vendor','pemasok'],div:['divisi','div','dept','departemen','pt'],code:['materialcode','kode','kodebarang','itemcode'],
    name:['itemname','namabarang','deskripsi','uraian','item'],unit:['satuan','uom','unit'],qtyPr:['qtypr','jmlpr'],qty:['qtypo','qty','jumlah','jml'],note:['keterangan','catatan','status']},
  cols:[['pr','No. PR','text','w4 mono'],['prDate','PR Date','date','w6'],['po','No. PO','text','w4 mono'],['date','PO Date','date','w6'],['supplier','Supplier','text','w7'],['div','Divisi / PT','text','w8'],['code','Material Code','text','w2 mono'],['name','Item Name','text','w3'],['unit','Satuan','text','w10'],['qtyPr','Qty PR','number','w5'],['qty','Qty PO','number','w5'],['note','Keterangan','text','w11']],
  filters:[['all','Semua PR/PO'],['gtpr','Qty PO > Qty PR'],['bad','Perlu dicek']],
  tiles:[['Baris PR/PO','all'],['Qty PO > Qty PR','gtpr'],['Perlu dicek','bad']]},
 mat:{key:'mat',blank:blankMat,info:infoMat,
  fix:function(r){if(T(r.code)&&!T(r.name))r.name=nameFor(r.code);},
  alias:{code:['materialcodeyonyou','materialcode','kodeyonyou','kode','kodebarang'],acc:['materialcodeaccurate','kodeaccurate','acc'],
    name:['itemname','namabarang','deskripsi','uraian','item'],unit:['satuan','uom','unit'],cat:['category','kategori','cat'],
    use:['kegunaan','fungsi','use'],grp:['group','grup','grp'],min:['minstock','min','minimum'],open:['stokawal','opening','awal','open'],
    store:['store','gudang'],bin:['binlock','bin','rak','lokasi']},
  cols:[['code','Material Code Yonyou','text','w2 mono'],['acc','Material Code Accurate','text','w4 mono'],['name','Item Name','text','w3'],['unit','Satuan','text','w10'],['cat','Category','text','w8'],['use','Kegunaan','text','w7'],['grp','Group','text','w8'],['min','Min Stock','number','w5'],['open','Stok Awal','number','w5'],['store','Store','text','w8'],['bin','Bin Lock','text','w10']],
  filters:[['all','Semua material'],['need','Need Order'],['bad','Perlu dicek']],
  tiles:[['Total material','all'],['Need Order','need'],['Perlu dicek','bad']]},
 div:{key:'div',blank:blankDiv,info:infoDiv,
  alias:{div:['divisi','div','dept','departemen'],name:['nama','pic','user'],wa:['nowa','wa','whatsapp','nohp','hp','telepon','notelp'],note:['keterangan','catatan']},
  cols:[['div','Divisi','text','w7'],['name','Nama PIC','text','w7'],['wa','No. WA','text','w4 mono'],['note','Keterangan','text','w11']],
  filters:[['all','Semua user'],['bad','Perlu dicek']],
  tiles:[['Total user','all'],['Perlu dicek','bad']]}
};
function computeAll(){var cfg=CFG[ui.view],g=ui.view==='datang'?groups():null,cnt={};
  cfg.filters.forEach(function(f){cnt[f[0]]=0;});cnt.all=S[cfg.key].length;
  var infos=S[cfg.key].map(function(r){var inf=cfg.info(r,g);
    inf.fl.forEach(function(k){if(k in cnt)cnt[k]++;});return inf;});
  return {cfg:cfg,cnt:cnt,infos:infos};}
function paintTiles(A){var el=document.getElementById('tiles');if(!el)return;
  el.innerHTML=A.cfg.tiles.map(function(t){return '<div class="tile"><b>'+fmt(A.cnt[t[1]]||0)+'</b><span>'+t[0]+'</span></div>';}).join('');}
function cellHTML(r,c){var v=r[c[0]]==null?'':r[c[0]],a='data-id="'+r.id+'" data-f="'+c[0]+'"';
  if(c[2]==='sel')return '<select '+a+'><option value="TIDAK"'+(v!=='YA'?' selected':'')+'>TIDAK</option><option value="YA"'+(v==='YA'?' selected':'')+'>YA</option></select>';
  var dl=c[0]==='code'?' list="dlCodes"':c[0]==='po'?' list="dlPo"':c[0]==='gr'?' list="dlGr"':c[0]==='do'?' list="dlDo"':c[0]==='cat'?' list="dlCat"':c[0]==='use'?' list="dlUse"':c[0]==='grp'?' list="dlGrp"':c[0]==='store'?' list="dlStore"':c[0]==='div'?' list="dlDiv"':'';
  return '<input class="'+c[3]+'" type="'+(c[2]||'text')+'"'+(c[2]==='number'?' step="any"':'')+' value="'+esc(v)+'"'+dl+' '+a+'>';}
function rowHTML(cfg,r,inf){
  return '<tr id="tr-'+r.id+'" class="'+(inf.e.length?'hasbad':'')+'">'+cfg.cols.map(function(c){
    return c[2]?'<td>'+cellHTML(r,c)+'</td>':'<td class="c'+(c[3]?' '+c[3]:'')+'" data-c="'+c[0]+'">'+(inf.cells[c[0]]||'')+'</td>';
  }).join('')+'<td class="act"><button class="btn sm sec" data-act="dup" data-id="'+r.id+'" title="Gandakan baris">Salin</button> <button class="btn sm danger" data-act="del" data-id="'+r.id+'">Hapus</button></td></tr>';}
function paintLists(){function opt(v,lbl){return '<option value="'+esc(v)+'">'+(lbl?esc(lbl):'')+'</option>';}
  var h1='',h2='',h3='',h4='',h5='',h6='',h7='',h8='',h11='',codes={},pos={},grs={},dos={},cat={},use={},grp={},store={},tgls={},n=0;
  S.mat.concat(S.po,S.rows).forEach(function(r){var c=T(r.code),nm=T(r.name)||nameFor(c);
    if(c&&!codes[c]&&n<4000){codes[c]=1;n++;h1+=opt(c,nm?c+' - '+nm:c);}
    if(nm&&n<4000){h1+=opt(nm,c?nm+' ('+c+')':nm);}
    if(r.po&&!pos[r.po]){pos[r.po]=1;h2+=opt(r.po);}});
  S.rows.forEach(function(r){if(r.gr&&!grs[r.gr]){grs[r.gr]=1;h3+=opt(r.gr);}if(r.do&&!dos[r.do]){dos[r.do]=1;h4+=opt(r.do);}if(r.sub&&r.date&&!tgls[r.date]){tgls[r.date]=1;h11+=opt(r.date);}});
  var h9='',h10='',dv={},ds={};S.div.forEach(function(x){if(T(x.div)&&!dv[x.div]){dv[x.div]=1;h9+=opt(x.div);}});S.rows.forEach(function(r){if(r.sub&&r.do&&!ds[r.do]){ds[r.do]=1;h10+=opt(r.do);}});
  S.mat.forEach(function(m){if(T(m.cat)&&!cat[m.cat]){cat[m.cat]=1;h5+=opt(m.cat);}if(T(m.use)&&!use[m.use]){use[m.use]=1;h6+=opt(m.use);}if(T(m.grp)&&!grp[m.grp]){grp[m.grp]=1;h7+=opt(m.grp);}if(T(m.store)&&!store[m.store]){store[m.store]=1;h8+=opt(m.store);}});
  [['dlCodes',h1],['dlPo',h2],['dlGr',h3],['dlDo',h4],['dlCat',h5],['dlUse',h6],['dlGrp',h7],['dlStore',h8],['dlDiv',h9],['dlDoSub',h10],['dlTglSub',h11]].forEach(function(x){var el=document.getElementById(x[0]);if(el)el.innerHTML=x[1];});}
var DLS='<datalist id="dlCodes"></datalist><datalist id="dlPo"></datalist><datalist id="dlGr"></datalist><datalist id="dlDo"></datalist><datalist id="dlCat"></datalist><datalist id="dlUse"></datalist><datalist id="dlGrp"></datalist><datalist id="dlStore"></datalist><datalist id="dlDiv"></datalist><datalist id="dlDoSub"></datalist><datalist id="dlTglSub"></datalist>';
function renderBody(){
  var A=computeAll(),cfg=A.cfg,q=T(ui.q[ui.view]).toLowerCase(),f=ui.f[ui.view],list=[];
  S[cfg.key].forEach(function(r,i){var inf=A.infos[i];var ptOk=(ui.view!=='po'||ui.ptPo==='all'||inf.fl.indexOf(ui.ptPo)>=0);if(ptOk&&(f==='all'||inf.fl.indexOf(f)>=0)&&(!q||inf.txt.indexOf(q)>=0))list.push([r,inf]);});
  var shown=ui.all[ui.view]||list.length<=CAP?list:list.slice(-CAP);
  document.getElementById('tb').innerHTML=shown.map(function(x){return rowHTML(cfg,x[0],x[1]);}).join('');
  var cnt=document.getElementById('cnt');
  cnt.innerHTML=(list.length?'Menampilkan '+fmt(shown.length)+' dari '+fmt(list.length)+' baris'+(shown.length<list.length?' (yang terbaru). <button class="btn sm sec" data-act="showall">Tampilkan semua</button>':'.'):'<span class="empty" style="display:block">Tidak ada baris'+(S[cfg.key].length?' yang cocok dengan filter.':'. Klik "+ Baris baru", tempel dari Excel, atau upload file Excel.')+'</span>');
  paintTiles(A);paintLists();}
function updateRow(id){var A=computeAll(),cfg=A.cfg,idx=S[cfg.key].findIndex(function(r){return r.id===id;});if(idx<0)return;
  var inf=A.infos[idx],tr=document.getElementById('tr-'+id);if(tr){tr.className=inf.e.length?'hasbad':'';tr.querySelectorAll('td[data-c]').forEach(function(td){td.innerHTML=inf.cells[td.dataset.c]||'';});}
  paintTiles(A);}
function syncRow(r){var tr=document.getElementById('tr-'+r.id);if(!tr)return;tr.querySelectorAll('[data-f]').forEach(function(el){if(el!==document.activeElement&&el.value!==String(r[el.dataset.f]))el.value=r[el.dataset.f];});}

function msgHTML(){return ui.msg?'<div class="msg '+ui.msg.t+'">'+esc(ui.msg.x)+(ui.msg.acts?'<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">'+ui.msg.acts.map(function(a){return '<button class="btn sm" data-act="'+a.act+'" data-v="'+esc(a.v)+'">'+a.l+'</button>';}).join('')+'</div>':'')+'</div>':'';}
var HINT={
 datang:'Tempel dari Excel: klik sel awal, lalu Ctrl+V. Banyak baris dan kolom masuk ke selnya masing-masing, urutan kolom sama dengan Excel Monitoring Kedatangan, ditambah Divisi PR di kolom terakhir. Tempel dengan judul kolom atau upload Excel akan memperbarui baris yang sudah ada. Input per nomor DO pakai tombol + Data Kedatangan. GRRN hanya untuk DO yang sudah disubmit lewat form.',
 po:'Upload Excel PR/PO: kolom dikenali dari judulnya (No. PR, PR Date, No. PO, PO Date, Supplier, Material Code, Item Name, Satuan, Qty PR, Qty PO, Keterangan), urutan bebas. Baris lama diperbarui, baris baru ditambahkan. Bisa juga tempel dari Excel langsung ke tabel.',
 mat:'Database material untuk Stock Material. Upload atau tempel dari Excel dengan judul kolom: Material Code Yonyou, Material Code Accurate, Item Name, Satuan, Category, Kegunaan, Group, Min Stock, Stok Awal, Store, Bin Lock. Kode yang masih sementara (berawalan 1TMP/2TMP/3TMP) bisa langsung diganti dengan kode Yonyou di kolom pertama, stoknya ikut. Status Need Order muncul saat stok sama dengan atau di bawah Min Stock.',
 div:'Database user per divisi untuk kirim informasi barang datang dan reminder lewat WhatsApp. Judul kolom untuk upload: Divisi, Nama, No. WA. Satu divisi boleh punya beberapa user. Nomor boleh diawali 08, 628, atau +62.'};
function vGrid(){var cfg=CFG[ui.view],v=ui.view;
  var up='<label class="btn sec" for="up-'+v+'">Upload Excel</label><input id="up-'+v+'" type="file" hidden accept=".xlsx,.xls,.csv">';
  return '<div class="tiles noprint" id="tiles"></div>'+msgHTML()+
  '<div class="bar"><div class="l">'+(v==='datang'?'<button class="btn" data-act="newdtg">+ Data Kedatangan</button><button class="btn sec" data-act="add">+ Baris baru</button>':'<button class="btn" data-act="add">+ Baris baru</button>')+up+'<input id="q" style="width:220px" placeholder="Cari" value="'+esc(ui.q[v])+'">'+
  '<select id="flt" style="width:auto">'+cfg.filters.map(function(o){return '<option value="'+o[0]+'"'+(ui.f[v]===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select>'+
  (v==='po'?'<select id="ptflt" style="width:auto"><option value="all"'+(ui.ptPo==='all'?' selected':'')+'>Semua PT</option><option value="ptmnm"'+(ui.ptPo==='ptmnm'?' selected':'')+'>PT MNM</option><option value="ptgpa"'+(ui.ptPo==='ptgpa'?' selected':'')+'>PT GPA</option></select>':'')+'</div>'+
  (v==='datang'?'<div class="l"><input id="grsel" list="dlDoSub" style="width:185px" placeholder="No. DO disubmit"><button class="btn sec" data-act="grdo">Cetak GRRN</button><input id="grtgl" type="date" list="dlTglSub" style="width:155px" value="'+esc(ui.grDate)+'" title="Tanggal penerimaan"><button class="btn sec" data-act="grbatch">Batch GRRN (Tgl)</button><button class="btn sec" data-act="wainfo">Info WA DO</button><button class="btn sec" data-act="watgl">Info WA Tgl</button></div>':'')+'</div>'+
  '<p class="hint" style="margin:0 0 8px">'+HINT[v]+'</p>'+
  '<div class="gridwrap"><table class="sheetgrid"><thead><tr>'+cfg.cols.map(function(c){return '<th>'+c[1]+'</th>';}).join('')+'<th></th></tr></thead><tbody id="tb"></tbody></table></div>'+
  '<div class="hint" id="cnt" style="margin-top:8px"></div>'+DLS;}

/* ---------- edit sel ---------- */
function gridInput(el){var cfg=CFG[ui.view],id=el.dataset.id,f=el.dataset.f;var r=S[cfg.key].find(function(x){return x.id===id;});if(!r)return;
  var val=f==='code'?resolveCode(el.value):el.value;
  r[f]=val;
  if(f==='code'&&val!==el.value)el.value=val;
  if(ui.view==='datang'){
    if(f==='code'&&!T(r.name))r.name=nameFor(val);
    if(f==='po'||f==='code')postFix(r,{q:true,s:true});
    if(f==='taken'){if(el.value==='YA'&&!r.takenDate)r.takenDate=today();if(el.value==='TIDAK'){r.by='';r.takenDate='';}}
  }else if(f==='code')cfg.fix(r,{});
  syncRow(r);save();updateRow(id);}

/* ---------- paste ke grid ---------- */
function parseTSV(t){var rows=[],row=[],cur='',q=false,DQ=String.fromCharCode(34),TB=String.fromCharCode(9),LF=String.fromCharCode(10),CR=String.fromCharCode(13);
  for(var i=0;i<t.length;i++){var c=t[i];
    if(q){if(c===DQ){if(t[i+1]===DQ){cur+=DQ;i++;}else q=false;}else cur+=c;}
    else if(c===DQ&&cur===''){q=true;}
    else if(c===TB){row.push(cur);cur='';}
    else if(c===LF||c===CR){if(c===CR&&t[i+1]===LF)i++;row.push(cur);rows.push(row);row=[];cur='';}
    else cur+=c;}
  if(cur!==''||row.length){row.push(cur);rows.push(row);}
  while(rows.length&&rows[rows.length-1].every(function(x){return x==='';}))rows.pop();
  return rows;}
function matchHeader(row,alias){var map=[];
  row.forEach(function(h,j){var k=T(h).toLowerCase().replace(/[^a-z0-9]/g,'');
    if(!k)return;for(var f in alias)if(alias[f].indexOf(k)>=0){map[j]=f;break;}});
  return map.filter(Boolean).length>=2?map:null;}
function upsertRows(cfg,incoming,mode){var key=cfg.key,added=0,upd=0;
  incoming.forEach(function(o){
    var ex=null;
    if(key==='po'){if(T(o.po)&&T(o.code))ex=S.po.find(function(x){return T(x.po)===T(o.po)&&T(x.code)===T(o.code);});}
    else if(key==='mat'){if(T(o.code))ex=S.mat.find(function(x){return T(x.code)===T(o.code);});}
    else if(key==='div'){if(T(o.div)&&T(o.name))ex=S.div.find(function(x){return T(x.div).toLowerCase()===T(o.div).toLowerCase()&&T(x.name).toLowerCase()===T(o.name).toLowerCase();});}
    else if(key==='rows'){if(T(o.gr)&&T(o.code))ex=S.rows.find(function(x){return T(x.gr)===T(o.gr)&&T(x.code)===T(o.code);});}
    if(ex){for(var f in o)if(T(o[f])!=='')ex[f]=o[f];if(cfg.fix)cfg.fix(ex,{q:true,s:true,div:true});upd++;}
    else{var r=cfg.blank(o);if(cfg.fix)cfg.fix(r,{q:true,s:true,div:true});if(mode==='paste'&&key==='rows')S.rows.push(r);else S[key].push(r);added++;}
  });
  return {added:added,upd:upd};}
function doPaste(el,txt){var cfg=CFG[ui.view],grid=parseTSV(txt);if(!grid.length)return;
  var map=matchHeader(grid[0],cfg.alias),start=0;
  if(map){start=1;}else{
    var c0=cfg.cols.findIndex(function(c){return c[0]===el.dataset.f;});
    var fcols=cfg.cols.filter(function(c){return c[2];});map=[];
    for(var j=0;j<grid[0].length;j++){var fc=fcols[c0+j];if(fc)map[j]=fc[0];}}
  var r0=S[cfg.key].findIndex(function(x){return x.id===el.dataset.id;});if(r0<0)r0=0;
  var batch=[];
  for(var i=start;i<grid.length;i++){var o={};
    grid[i].forEach(function(v,j){var f=map[j];if(f)o[f]=normField(f,v);});
    if(Object.keys(o).some(function(k){return T(o[k])!=='';}))batch.push(o);}
  if(!batch.length)return;
  if(map===matchHeader(grid[0],cfg.alias)){var res=upsertRows(cfg,batch,'paste');save();renderBody();
    ui.msg={t:'ok',x:'Tempel judul kolom: '+res.added+' baris ditambah, '+res.upd+' baris diperbarui.'};
    var m=document.querySelector('.msg');if(m)m.outerHTML=msgHTML();return;}
  batch.forEach(function(o,k){var r=S[cfg.key][r0+k];
    if(!r){r=cfg.blank(ui.view==='datang'?{date:today()}:{});S[cfg.key].push(r);}
    for(var f in o)r[f]=o[f];if(cfg.fix)cfg.fix(r,{q:true,s:true,div:true});});
  save();renderBody();}

/* ---------- upload Excel / CSV ---------- */
function readFile(view,file){var cfg=CFG[view],reader=new FileReader();
  reader.onload=function(e){try{
    var wb=XLSX.read(new Uint8Array(e.target.result),{type:'array',cellDates:true});
    var ws=wb.Sheets[wb.SheetNames[0]];
    var rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:''});
    var hIdx=-1,map=null;
    for(var i=0;i<Math.min(rows.length,15);i++){map=matchHeader(rows[i],cfg.alias);if(map){hIdx=i;break;}}
    if(!map){ui.msg={t:'err',x:'Judul kolom tidak dikenali pada file "'+file.name+'".'};render();return;}
    var batch=[];
    for(var r=hIdx+1;r<rows.length;r++){var o={};
      rows[r].forEach(function(v,j){var f=map[j];if(f)o[f]=normField(f,v);});
      if(Object.keys(o).some(function(k){return T(o[k])!=='';}))batch.push(o);}
    var res=upsertRows(cfg,batch,'upload');
    save();ui.msg={t:'ok',x:'Upload "'+file.name+'": '+res.added+' baris ditambah, '+res.upd+' baris diperbarui.'};render();
  }catch(err){ui.msg={t:'err',x:'Gagal membaca file: '+err.message};render();}};
  reader.readAsArrayBuffer(file);}

/* ---------- form kedatangan per DO ---------- */
var DTG_ORDER=['code','name','po','div','qty','note'];
function emptyDtg(){return {code:'',name:'',po:'',div:'',qty:'',note:''};}
function newDtg(){ui.form={t:'dtg',h:{do:'',date:today()},lines:[emptyDtg(),emptyDtg(),emptyDtg()],err:[]};render();}
function dtgLineHTML(i,l){
  return '<tr id="fl-'+i+'"><td class="c r">'+(i+1)+'</td>'+
  '<td><input class="w2 mono" data-fl="'+i+'" data-ff="code" list="dlCodes" placeholder="Kode / nama" value="'+esc(l.code)+'"></td>'+
  '<td><input class="w3" data-fl="'+i+'" data-ff="name" value="'+esc(l.name)+'"></td>'+
  '<td class="c" data-x="type">'+pill(l.code)+'</td>'+
  '<td><input class="w4 mono" data-fl="'+i+'" data-ff="po" list="dlPo" value="'+esc(l.po)+'"></td>'+
  '<td class="c r" data-x="po"></td><td class="c r" data-x="sisa"></td>'+
  '<td><input class="w8" data-fl="'+i+'" data-ff="div" list="dlDiv" value="'+esc(l.div)+'"></td>'+
  '<td><input class="w5" type="number" min="0" step="any" data-fl="'+i+'" data-ff="qty" value="'+esc(l.qty)+'"></td>'+
  '<td><input class="w11" data-fl="'+i+'" data-ff="note" value="'+esc(l.note)+'"></td>'+
  '<td class="act"><button class="btn sm danger" data-act="delline" data-i="'+i+'">Hapus</button></td></tr>';}
function vFormDtg(){var f=ui.form,h=f.h;
  return '<div class="panel"><h2>Input Data Kedatangan (per DO)</h2><p class="hint" style="margin-top:0">Satu nomor DO bisa berisi beberapa barang (inventory, servis, atau capex). GRRN dicetak per DO yang sudah disubmit.</p>'+
  '<div class="grid">'+field('No. DO','<input data-fh="do" value="'+esc(h.do)+'" placeholder="mis. DO-2026-001">')+field('Tgl datang','<input type="date" data-fh="date" value="'+esc(h.date)+'">')+'</div>'+
  '<div class="hint" id="doinfo" style="margin:6px 0 12px"></div>'+
  '<h3>Barang dalam DO</h3><div class="gridwrap auto"><table class="sheetgrid"><thead><tr><th>No</th><th>Material Code</th><th>Item Name</th><th>Jenis</th><th>No. PO</th><th>Qty PO</th><th>Sisa PO</th><th>Divisi PR</th><th>Qty Datang</th><th>Keterangan</th><th></th></tr></thead><tbody id="fl">'+f.lines.map(function(l,i){return dtgLineHTML(i,l);}).join('')+'</tbody></table></div>'+
  '<div class="bar" style="margin-top:10px"><div class="l"><button class="btn sec sm" data-act="addline">+ Tambah baris</button><span class="hint">Tempel dari Excel di kolom mana pun: urutan Material Code, Item Name, No. PO, Divisi PR, Qty Datang, Keterangan.</span></div></div>'+
  (f.err.length?'<ul class="errors">'+f.err.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>':'')+
  '<div class="bar"><span></span><div class="l"><button class="btn sec" data-act="cancelform">Batal</button><button class="btn" data-act="submitdtg">Submit penerimaan</button></div></div></div>'+DLS;}
function refreshDtgLine(i,pm,tot){var f=ui.form,l=f.lines[i],tr=document.getElementById('fl-'+i);if(!tr)return;pm=pm||poMap();tot=tot||totMap();
  var t=typeOf(l.code),k=kk(l.po,l.code),q=k?(pm[k]||0):0,o=k&&tot[k];
  tr.querySelector('[data-x=type]').innerHTML=pill(l.code);
  tr.querySelector('[data-x=po]').textContent=q>0?fmt(q):'';
  tr.querySelector('[data-x=sisa]').textContent=q>0?fmt(Math.max(0,q-(o?o.all:0))):'';
}
function refreshDtgAll(){var pm=poMap(),tot=totMap();ui.form.lines.forEach(function(l,i){refreshDtgLine(i,pm,tot);});
  var el=document.getElementById('doinfo');if(el){var d=T(ui.form.h.do),n=d?S.rows.filter(function(r){return T(r.do)===d;}).length:0;el.textContent=n?'DO ini sudah punya '+n+' baris di Kedatangan. Baris baru akan ditambahkan.':'';}}
function submitDtg(){var f=ui.form,h=f.h,e=[],lines=f.lines.filter(function(l){return T(l.code)||T(l.qty)||T(l.name);});
  if(!T(h.do))e.push('No. DO wajib diisi.');if(!h.date)e.push('Tgl datang wajib diisi.');if(!lines.length)e.push('Isi minimal satu baris barang.');
  var pm=poMap(),tot=totMap(),acc={};
  lines.forEach(function(l,i){l.code=resolveCode(l.code);var n='Baris '+(i+1)+': ',t=typeOf(l.code),code=T(l.code);
    if(!code)e.push(n+'Material Code kosong.');else if(!t)e.push(n+'kode harus diawali 1 (inventory), 2 (servis) atau 3 (capex).');
    if(!(+l.qty>0))e.push(n+'Qty datang harus lebih dari 0.');
    var k=kk(l.po,code);if(k&&pm[k]>0&&+l.qty>0){acc[k]=(acc[k]||0)+(+l.qty);var total=(tot[k]?tot[k].all:0)+acc[k];if(total>pm[k])e.push(n+'melebihi Qty PO '+T(l.po)+' ('+fmt(pm[k])+'), total datang jadi '+fmt(total)+'.');}});
  if(e.length){f.err=e;render();return;}
  var stubs=0,inStock=0,svcCount=0;
  lines.forEach(function(l){var code=T(l.code),t=typeOf(code),po=T(l.po),k=kk(po,code),name=T(l.name)||nameFor(code);
    var r=blank({gr:'',code:code,name:name,po:po,qtyPo:k&&pm[k]>0?String(pm[k]):'',qty:String(+l.qty),date:h.date,do:T(h.do),note:T(l.note),div:T(l.div)||poDiv(po,code),sub:true});
    if(t.stock){inStock++;if(!matOf(code)){S.mat.push(blankMat({code:code,name:name}));stubs++;}}
    else{svcCount++;}
    S.rows.push(r);});
  save();ui.form=null;ui.f.datang='all';ui.q.datang='';ui.grDate=h.date;
  ui.msg={t:'ok',x:'Penerimaan DO '+T(h.do)+' disubmit: '+lines.length+' baris dicatat dan siap diambil'+(stubs?'. '+stubs+' item baru ditambahkan ke Database Material, lengkapi datanya di sana.':'.'),
    acts:[{l:'Cetak GRRN',act:'grdo',v:T(h.do)},{l:'Batch GRRN Tgl '+fdate(h.date),act:'grbatch',v:h.date},{l:'Info WA per Tgl',act:'watgl',v:h.date}]};
  render();}

/* ---------- Stock Material ---------- */
var EDITF=[['code','Material Code Yonyou','mono'],['acc','Material Code Accurate','mono'],['name','Item Name / deskripsi',''],['unit','Satuan',''],['cat','Category',''],['use','Kegunaan',''],['grp','Group',''],['min','Min Stock',''],['open','Stok Awal',''],['store','Store',''],['bin','Bin Lock','']];
function editMatHTML(){var m=ui.editMat&&S.mat.find(function(x){return x.id===ui.editMat;});if(!m)return '';
  return '<div class="panel" id="medit"><h2 style="margin:0 0 4px">Ubah material</h2><p class="hint" style="margin:0 0 10px">Kode Yonyou boleh dikosongkan dan diisi nanti. Stok masuk/keluar mengikuti kode Yonyou.</p>'+
   '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px">'+EDITF.map(function(f){return '<div><label style="font-size:12px;color:var(--muted)">'+f[1]+'</label><input data-ef="'+f[0]+'" class="'+f[2]+'" value="'+esc(m[f[0]])+'"'+(f[0]==='min'||f[0]==='open'?' type="number" step="any"':'')+(f[0]==='name'?' style="grid-column:span 2"':'')+'></div>';}).join('')+'</div>'+
   '<div class="l" style="margin-top:12px"><button class="btn" data-act="msave" data-id="'+m.id+'">Simpan perubahan</button><button class="btn sec" data-act="mcancel">Batal</button></div></div>';}
function vStok(){
  var svc=S.rows.filter(function(r){var t=typeOf(r.code);return t&&!t.stock;});
  return '<div class="tiles" id="stiles"></div>'+msgHTML()+editMatHTML()+
  '<div class="panel"><div class="bar"><h2 style="margin:0">Stock Material</h2><div class="l"><input id="sq" style="width:220px" placeholder="Cari kode, nama, group, store" value="'+esc(ui.sq)+'"><select id="sf" style="width:auto"><option value="all">Semua status</option><option value="need"'+(ui.sf==='need'?' selected':'')+'>Need Order</option><option value="aman"'+(ui.sf==='aman'?' selected':'')+'>Aman</option></select></div></div>'+
  '<p class="hint" style="margin-top:0">Satu baris per material dan lokasi bin (item yang sama di dua bin tampil sebagai dua baris). Stok = Stok Awal (dari Database Material) + penerimaan inventory (1xxxxx) dan capex (3xxxxx) yang sudah ber-GR, dikurangi pengeluaran SJK. Data material dari Database Material. Status Need Order saat stok sama dengan atau di bawah Min Stock.</p>'+
  '<div class="scroll"><table><thead><tr><th>Material Code Yonyou</th><th>Material Code Accurate</th><th>Item Name</th><th>Category</th><th>Kegunaan</th><th>Group</th><th class="n">Min Stock</th><th>Store</th><th>Bin Lock</th><th class="n">Stok Awal</th><th class="n">Masuk</th><th class="n">Keluar</th><th class="n">Stok</th><th>Status</th><th></th></tr></thead><tbody id="sb"></tbody></table></div></div>'+
  '<div class="panel"><h2>Servis (distribusi langsung)</h2><div class="scroll"><table><thead><tr><th>Tgl datang</th><th>No. GR</th><th>Item</th><th class="n">Qty</th><th>Diserahkan ke</th><th>Tgl</th><th>No SJK</th></tr></thead><tbody>'+
  (svc.length?svc.slice(-300).map(function(r){return '<tr><td>'+fdate(r.date)+'</td><td class="mono">'+esc(r.gr)+'</td><td>'+esc(r.code)+' '+esc(r.name)+'</td><td class="n">'+fmt(r.qty)+'</td><td>'+esc(r.by)+'</td><td>'+fdate(r.takenDate)+'</td><td class="mono">'+esc(r.sjk)+'</td></tr>';}).join(''):'<tr><td colspan="7" class="empty">Belum ada servis.</td></tr>')+'</tbody></table></div></div>';}
function paintStock(){var all=stockList(),q=T(ui.sq).toLowerCase(),need=0,aman=0;
  all.forEach(function(x){if(x.need)need++;else aman++;});
  var list=all.filter(function(x){var m=x.m||{};var txt=[x.code,m.acc,x.name,m.cat,m.use,m.grp,m.store,m.bin].join(' ').toLowerCase();return (!q||txt.indexOf(q)>=0)&&(ui.sf==='all'||(ui.sf==='need'?x.need:!x.need));});
  list.sort(function(a,b){return (b.need-a.need)||(T(a.name).toUpperCase()<T(b.name).toUpperCase()?-1:T(a.name).toUpperCase()>T(b.name).toUpperCase()?1:(T(a.m&&a.m.bin)<T(b.m&&b.m.bin)?-1:1));});
  document.getElementById('sb').innerHTML=list.length?list.map(function(x){var m=x.m||{};
    return '<tr><td class="mono">'+esc(x.code)+(!x.m?' '+pl('Belum di DB','t2'):!x.code?pl('Belum ada kode','t3'):x.dup?' '+pl('Kode dipakai item lain','t3'):'')+'</td><td class="mono">'+esc(m.acc)+'</td><td>'+esc(x.name)+'</td><td>'+esc(m.cat)+'</td><td>'+esc(m.use)+'</td><td>'+esc(m.grp)+'</td><td class="n">'+(x.m?fmt(x.min):'')+'</td><td>'+esc(m.store)+'</td><td>'+esc(m.bin)+'</td><td class="n">'+fmt(x.open)+'</td><td class="n">'+fmt(x.in)+'</td><td class="n">'+fmt(x.out)+'</td><td class="n"><b>'+fmt(x.stock)+'</b> '+esc(m.unit)+'</td><td>'+(x.need?pl('NEED ORDER','bad'):pl('AMAN','ok'))+'</td><td class="act">'+(x.id?'<button class="btn sm sec" data-act="medit" data-id="'+x.id+'">Ubah</button>':'')+'</td></tr>';}).join(''):'<tr><td colspan="15" class="empty">Belum ada data stok. Submit Data Kedatangan untuk inventory atau capex, atau isi Database Material.</td></tr>';
  document.getElementById('stiles').innerHTML='<div class="tile"><b>'+all.length+'</b><span>Item stok</span></div><div class="tile"><b>'+need+'</b><span>Need Order</span></div><div class="tile"><b>'+aman+'</b><span>Aman</span></div>';}

/* ---------- Data Pengeluaran: SJK (Surat Jalan Keluar) ---------- */
var BPPB_ORDER=['code','qty','note'];
function newBppb(){ui.form={t:'bppb',h:{no:'',date:today(),by:'',dept:'',purpose:'',dest:'',vehicle:'',driver:'',sjk:'',mt:''},lines:[{code:'',qty:'',note:''},{code:'',qty:'',note:''}],err:[]};render();}
function bppbLineHTML(i,l){return '<tr id="fl-'+i+'"><td class="c r">'+(i+1)+'</td><td><input class="w2 mono" data-fl="'+i+'" data-ff="code" list="dlCodes" placeholder="Cari kode / nama" value="'+esc(l.code)+'"></td><td class="c" data-x="name" style="min-width:220px"></td><td class="c" data-x="unit"></td><td class="c" data-x="loc"></td><td class="c r" data-x="avail"></td>'+
  '<td><input class="w5" type="number" min="0" step="any" data-fl="'+i+'" data-ff="qty" value="'+esc(l.qty)+'"></td><td><input class="w11" data-fl="'+i+'" data-ff="note" value="'+esc(l.note)+'"></td><td class="act"><button class="btn sm danger" data-act="delline" data-i="'+i+'">Hapus</button></td></tr>';}
function vFormBppb(){var f=ui.form,h=f.h;
  function hi(k,t){return '<input '+(t?'type="'+t+'" ':'')+(k==='dept'?'list="dlDiv" ':'')+'data-fh="'+k+'" value="'+esc(h[k])+'">';}
  return '<div class="panel"><h2>Data Pengeluaran (SJK)</h2><p class="hint" style="margin-top:0">Satu SJK bisa berisi beberapa material. Stok baru berkurang saat barang dikeluarkan dan SJK terbit.</p>'+
  '<div class="grid">'+field('No. SJK (kosong = otomatis)',hi('sjk'))+field('Tanggal',hi('date','date'))+field('Pemohon / diambil oleh',hi('by'))+field('Departemen / divisi',hi('dept'))+field('Keperluan',hi('purpose'))+field('Tujuan pengiriman (SJK)',hi('dest'))+field('Kendaraan / no. polisi',hi('vehicle'))+field('Pengemudi',hi('driver'))+field('No. Referensi Pengeluaran (opsional)',hi('no'))+'</div>'+
  '<h3 style="margin-top:14px">Referensi dokumen lain (opsional)</h3><div class="grid">'+field('No. MT',hi('mt'))+'</div>'+
  '<h3 style="margin-top:14px">Daftar material</h3><div class="gridwrap auto"><table class="sheetgrid"><thead><tr><th>No</th><th>Material Code / Nama</th><th>Item Name</th><th>Satuan</th><th>Store / Bin</th><th>Stok tersedia</th><th>Qty keluar</th><th>Keterangan</th><th></th></tr></thead><tbody id="fl">'+f.lines.map(function(l,i){return bppbLineHTML(i,l);}).join('')+'</tbody></table></div>'+
  '<div class="bar" style="margin-top:10px"><div class="l"><button class="btn sec sm" data-act="addline">+ Tambah material</button><span class="hint">Bisa ketik/pilih Material Code atau Nama Material. Tempel dari Excel: urutan Material Code, Qty keluar, Keterangan.</span></div></div>'+
  (f.err.length?'<ul class="errors">'+f.err.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>':'')+
  '<div class="bar"><span></span><div class="l"><button class="btn sec" data-act="cancelform">Batal</button><button class="btn" data-act="submitbppb">Simpan SJK</button></div></div></div>'+DLS;}
function refreshBppbLine(i,sm){var f=ui.form,l=f.lines[i],tr=document.getElementById('fl-'+i);if(!tr)return;sm=sm||stockMap();
  var code=T(l.code),m=matOf(code),s=sm[code],st=inStk(code);
  var srvAv=!st&&typeOf(code)?S.rows.filter(function(r){return T(r.code)===code&&r.taken!=='YA';}).reduce(function(a,r){return a+((+r.qty||0)-(+r.outQty||0));},0):0;
  tr.querySelector('[data-x=name]').textContent=code?(nameFor(code)||(typeOf(code)?'Item belum ada di database':'Kode tidak valid')):'';
  tr.querySelector('[data-x=unit]').textContent=code?unitOf(code):'';
  tr.querySelector('[data-x=loc]').textContent=m?[m.store,m.bin].filter(T).join(' / '):'';
  tr.querySelector('[data-x=avail]').textContent=code&&typeOf(code)?fmt(st?(s?(s.open||0)+s.in-s.out:0):srvAv):'';}
function refreshBppbAll(){var sm=stockMap();ui.form.lines.forEach(function(l,i){refreshBppbLine(i,sm);});}
function submitBppb(){var f=ui.form,h=f.h,e=[],lines=f.lines.filter(function(l){return T(l.code)||T(l.qty);}),sm=stockMap(),used={};
  if(!T(h.by))e.push('Pemohon wajib diisi.');if(!T(h.dept))e.push('Departemen / divisi wajib diisi.');if(!h.date)e.push('Tanggal wajib diisi.');if(!lines.length)e.push('Isi minimal satu material.');
  if(T(h.no)&&S.bppbs.some(function(b){return b.no===T(h.no);}))e.push('No. Referensi '+T(h.no)+' sudah ada.');
  lines.forEach(function(l,i){l.code=resolveCode(l.code);var n='Baris '+(i+1)+': ',code=T(l.code);
    if(!code)e.push(n+'Material Code kosong.');
    else if(!typeOf(code))e.push(n+'kode tidak valid.');
    else if(!inStk(code)){var srvAv=S.rows.filter(function(r){return T(r.code)===code&&r.taken!=='YA';}).reduce(function(a,r){return a+((+r.qty||0)-(+r.outQty||0));},0);if((+l.qty||0)>srvAv)e.push(n+'qty servis siap ambil tidak cukup, tersedia '+fmt(srvAv)+'.');}
    if(!(+l.qty>0))e.push(n+'Qty keluar harus lebih dari 0.');
    else if(inStk(code)){used[code]=(used[code]||0)+(+l.qty);var s=sm[code],av=s?(s.open||0)+s.in-s.out:0;if(used[code]>av)e.push(n+'stok tidak cukup, tersedia '+fmt(av)+', diminta '+fmt(used[code])+'.');}
    else{used[code]=(used[code]||0)+(+l.qty);var srvAv=S.rows.filter(function(r){return T(r.code)===code&&r.taken!=='YA';}).reduce(function(a,r){return a+((+r.qty||0)-(+r.outQty||0));},0);if(used[code]>srvAv)e.push(n+'qty servis siap ambil tidak cukup, tersedia '+fmt(srvAv)+', diminta '+fmt(used[code])+'.');}});
  if(e.length){f.err=e;render();return;}
  var b={id:uid(),no:T(h.no)||nextNo('SJK-REQ',h.date),date:h.date,by:T(h.by),dept:T(h.dept),purpose:T(h.purpose),dest:T(h.dest),vehicle:T(h.vehicle),driver:T(h.driver),sjkNo:T(h.sjk),
    refs:{mt:T(h.mt)},status:'Diminta',sjk:null,issued:'',
    lines:lines.map(function(l){return {code:T(l.code),qty:+l.qty,note:T(l.note)};})};
  S.bppbs.unshift(b);save();ui.form=null;
  ui.msg={t:'ok',x:'Pengeluaran '+b.no+' tersimpan dengan '+b.lines.length+' material. Klik "Keluarkan & terbitkan SJK" saat barang diserahkan.'};render();}
function issueBppb(id){var b=S.bppbs.find(function(x){return x.id===id;});if(!b||b.status!=='Diminta')return;
  var sm=stockMap(),e=[],used={};
  b.lines.forEach(function(l){var c=T(l.code);used[c]=(used[c]||0)+(+l.qty);
    if(inStk(c)){var s=sm[c],av=s?(s.open||0)+s.in-s.out:0;if(used[c]>av)e.push(c+' '+nameFor(c)+': stok tersedia '+fmt(av)+', diminta '+fmt(used[c])+'.');}
    else{var srvAv=S.rows.filter(function(r){return T(r.code)===c&&r.taken!=='YA';}).reduce(function(a,r){return a+((+r.qty||0)-(+r.outQty||0));},0);if(used[c]>srvAv)e.push(c+' '+nameFor(c)+': tersedia '+fmt(srvAv)+', diminta '+fmt(used[c])+'.');}});
  if(e.length){ui.msg={t:'err',x:'Stok / barang tidak cukup. '+e.join(' ')};render();return;}
  b.status='Dikeluarkan';b.issued=today();b.sjk={no:b.sjkNo||nextNo('SJK',b.issued),date:b.issued};
  b.lines.forEach(function(l){var rem=+l.qty,c=T(l.code);
    S.rows.map(function(r,i){return {r:r,i:i};}).filter(function(x){return T(x.r.code)===c&&(isStock(c)?T(x.r.gr):true)&&x.r.taken!=='YA';})
      .sort(function(a,b2){var da=a.r.date||'',db=b2.r.date||'';return da<db?-1:da>db?1:a.i-b2.i;})
      .forEach(function(x){var r=x.r;if(rem<=0)return;var av=(+r.qty||0)-(+r.outQty||0);if(av<=0)return;var use=Math.min(av,rem);r.outQty=(+r.outQty||0)+use;rem-=use;
        if(r.outQty>=(+r.qty||0)){r.taken='YA';r.bppbId=b.id;r.by=b.by;r.takenDate=b.issued;r.sjk=b.sjk.no;if(b.refs&&b.refs.mt)r.mt=b.refs.mt;}});});
  save();ui.msg=null;ui.doc={t:'sjk',id:b.id};render();}
function vAmbil(){
  return msgHTML()+'<div class="bar"><h2 style="margin:0">Data Pengeluaran (SJK / Surat Jalan Keluar)</h2><button class="btn" data-act="newbppb">+ Data Pengeluaran (SJK)</button></div>'+
  '<div class="panel">'+(S.bppbs.length?'<div class="scroll"><table><thead><tr><th>No. SJK</th><th>Tanggal</th><th>Pemohon</th><th>Departemen</th><th>Material</th><th>Status</th><th>Tujuan / Ket.</th><th></th></tr></thead><tbody>'+
  S.bppbs.map(function(b){return '<tr><td class="mono">'+esc((b.sjk&&b.sjk.no)||b.sjkNo||b.no)+'</td><td>'+fdate(b.date)+'</td><td>'+esc(b.by)+'</td><td>'+esc(b.dept)+'</td><td>'+b.lines.map(function(l){return '<div>'+esc(nameFor(l.code)||l.code)+' · '+fmt(l.qty)+' '+esc(unitOf(l.code))+'</div>';}).join('')+'</td><td>'+(b.status==='Diminta'?pl('Menunggu pengeluaran','t3'):pl('Dikeluarkan','ok'))+(b.kind==='servis'?' '+pl('Servis, tanpa stok','t2'):'')+'</td><td>'+esc(b.dest||b.no)+'</td>'+
    '<td style="white-space:nowrap"><button class="btn sm sec" data-act="doc" data-t="sjk" data-id="'+b.id+'">Form SJK</button> '+(b.status==='Diminta'?'<button class="btn sm" data-act="issue" data-id="'+b.id+'">Keluarkan &amp; terbitkan SJK</button> <button class="btn sm danger" data-act="cancelbppb" data-id="'+b.id+'">Batalkan</button>':'')+'</td></tr>';}).join('')+'</tbody></table></div>':'<div class="empty">Belum ada pengeluaran. Klik "+ Data Pengeluaran (SJK)" untuk membuat Surat Jalan Keluar.</div>')+'</div>';}

/* ---------- dokumen cetak & batch PDF ---------- */
function sheetHead(t){return '<div class="co"><b>'+esc(S.settings.company)+'</b><br>'+esc(APP)+'</div><h1>'+t+'</h1>';}
function meta(rows){return '<div class="meta">'+rows.map(function(r){return '<div><b>'+r[0]+'</b><span>: '+esc(r[1])+'</span></div>';}).join('')+'</div>';}
function sign(n){return '<div class="sign">'+n.map(function(x){return '<div><span>'+x+'</span></div>';}).join('')+'</div>';}
function buildGrrnSheet(doNo,pageBreak){
  var rows=S.rows.filter(function(r){return r.sub&&T(r.do)===T(doNo);});
  if(!rows.length)return '';
  var g=groups();
  return '<div class="sheet wide'+(pageBreak?' pagebreak':'')+'">'+
    sheetHead('Goods Receipt Report Note (GRRN)')+
    meta([['No. DO',doNo],['Tgl datang',fdate(rows[0]&&rows[0].date)],['No. PO',uniq(rows.map(function(r){return T(r.po);})).join(', ')||'-'],['No. GR',uniq(rows.map(function(r){return T(r.gr);})).join(', ')||'-'],['Divisi PR',uniq(rows.map(function(r){return T(r.div);})).join(', ')||'-']])+
    '<table><thead><tr><th>No</th><th>No. GR</th><th>Kode</th><th>Deskripsi</th><th>Jenis</th><th>No. PO</th><th>Qty PO</th><th>Qty datang</th><th>Sisa PO</th><th>Divisi PR</th><th>Keterangan</th></tr></thead><tbody>'+
    rows.map(function(r,i){var t=typeOf(r.code)||{k:'',stock:true};var k=kk(r.po,r.code),gp=k?g[k]:null;return '<tr><td>'+(i+1)+'</td><td>'+esc(r.gr)+'</td><td>'+esc(r.code)+'</td><td>'+esc(r.name)+'</td><td>'+t.k+'</td><td>'+esc(r.po)+'</td><td align="right">'+(gp&&gp.po?fmt(gp.po):'')+'</td><td align="right"><b>'+fmt(r.qty)+' '+esc(unitOf(r.code))+'</b></td><td align="right">'+(gp&&gp.po?fmt(Math.max(0,gp.po-gp.tot)):'')+'</td><td>'+esc(r.div)+'</td><td>'+(t.stock?'Masuk stok':(r.taken==='YA'&&T(r.by)?'Diserahkan ke '+esc(r.by):'Siap diambil'))+(r.note?'<br>'+esc(r.note):'')+'</td></tr>';}).join('')+'</tbody></table>'+
    sign(['Penerima Gudang','Pengirim / Driver','Diketahui Kepala Gudang'])+
    '</div>';
}
function downloadDocPdf(){
  var target=document.getElementById('pdf-area');
  var d=ui.doc||{};
  var fname=(d.t==='grbatch'?'GRRN-Batch-'+(d.date||'tanggal'):d.t==='gr'?'GRRN-'+(d.do||'DO'):'SJK-'+(d.id||'dokumen'))+'.pdf';
  if(window.html2pdf&&target){
    window.html2pdf().set({
      margin:[8,8,8,8],
      filename:fname,
      image:{type:'jpeg',quality:0.96},
      html2canvas:{scale:2,useCORS:true},
      jsPDF:{unit:'mm',format:'a4',orientation:'landscape'}
    }).from(target).save();
    return;
  }
  window.print();
}
function vDoc(){var d=ui.doc,body='';
  var back='<div class="bar noprint"><div class="l"><button class="btn sec" data-act="closedoc">Kembali</button></div><div class="l">'+(EMBED?'<span class="hint">Untuk mencetak langsung, buka versi file HTML aplikasi ini di browser, lalu pilih Cetak.</span>':'<button class="btn sec" data-act="pdfdoc">Download PDF</button><button class="btn" onclick="window.print()">Cetak</button>')+'</div></div>';
  if(d.t==='gr'){
    return back+'<div id="pdf-area">'+buildGrrnSheet(d.do,false)+'</div>';
  }
  if(d.t==='grbatch'){
    var dos=uniq(S.rows.filter(function(r){return r.sub&&r.date===d.date&&T(r.do);}).map(function(r){return T(r.do);}));
    body=dos.map(function(doNo,idx){return buildGrrnSheet(doNo,idx<dos.length-1);}).join('');
    return back+'<div id="pdf-area">'+body+'</div>';
  }
  var b=S.bppbs.find(function(x){return x.id===d.id;});
  var tb='<table><thead><tr><th>No</th><th>Material Code</th><th>Deskripsi</th><th>Satuan</th><th>Lokasi</th><th>Qty</th><th>Keterangan</th></tr></thead><tbody>'+b.lines.map(function(l,i){var m=matOf(l.code)||{};return '<tr><td>'+(i+1)+'</td><td>'+esc(l.code)+'</td><td>'+esc(nameFor(l.code))+'</td><td>'+esc(unitOf(l.code))+'</td><td>'+esc([m.store,m.bin].filter(T).join(' / '))+'</td><td align="right"><b>'+fmt(l.qty)+'</b></td><td>'+esc(l.note)+'</td></tr>';}).join('')+'</tbody></table>';
  var ref=b.refs&&b.refs.mt?'MT: '+b.refs.mt:'';
  body='<div class="sheet">'+sheetHead('Surat Jalan Keluar (SJK)')+meta([['No. SJK',(b.sjk&&b.sjk.no)||b.sjkNo||b.no],['Tanggal',fdate((b.sjk&&b.sjk.date)||b.date)],['Pemohon',b.by||'-'],['Tujuan',b.dest||b.dept||'-'],['Kendaraan',b.vehicle||'-'],['Pengemudi',b.driver||'-']])+tb+(ref?'<p>'+esc(ref)+'</p>':'')+sign(['Mengetahui (SPV Warehouse)','Dibuat (Gudang)','Pengemudi','Penerima'])+'</div>';
  return back+'<div id="pdf-area">'+body+'</div>';}

/* ---------- WhatsApp: info barang datang per tanggal/DO & reminder ---------- */
function recips(d){var k=T(d).toLowerCase();return k?S.div.filter(function(x){return T(x.div).toLowerCase()===k;}):[];}
function daysSince(s){if(!s)return 0;var a=new Date(s+'T00:00:00'),b=new Date(today()+'T00:00:00');return Math.max(0,Math.round((b-a)/86400000));}
function groupBy(arr,fn){var g={},order=[];arr.forEach(function(x){var k=fn(x);if(!(k in g)){g[k]=[];order.push(k);}g[k].push(x);});return order.map(function(k){return {k:k,items:g[k]};});}
function buildInfo(d,rows,doNo){var L=['*INFO BARANG DATANG*','Divisi: '+(d||'-'),'No. DO: '+doNo,'Tgl datang: '+fdate(rows[0].date),'','Barang yang datang:'];
  rows.forEach(function(r,i){L.push((i+1)+'. '+(r.name||nameFor(r.code)||r.code)+' ('+r.code+') - '+fmt(r.qty)+' '+unitOf(r.code)+(T(r.po)?' | PO '+T(r.po):'')+(T(r.gr)?' | GR '+T(r.gr):'')+' | siap diambil');});
  L.push('','Barang sudah tiba di gudang. Mohon untuk segera diambil dengan SJK. Terima kasih.','_'+APP+'_');return L.join('\n');}
function buildDateList(dateStr,rows){
  var byDo=groupBy(rows,function(r){return T(r.do)||'-';});
  var L=['*LIST PENERIMAAN BARANG*','Tgl penerimaan: '+fdate(dateStr),'Total item: '+rows.length+' baris ('+byDo.length+' DO)',''];
  byDo.forEach(function(dg,di){
    var divs=uniq(dg.items.map(function(x){return T(x.div);})).join(', ')||'-';
    L.push((di+1)+'. *DO: '+dg.k+'* (Divisi: '+divs+')');
    dg.items.forEach(function(r,ii){
      L.push('   '+(ii+1)+') '+(r.name||nameFor(r.code)||r.code)+' ('+r.code+') - '+fmt(r.qty)+' '+unitOf(r.code)+(T(r.po)?' | PO '+T(r.po):'')+(T(r.gr)?' | GR '+T(r.gr):''));
    });
    L.push('');
  });
  L.push('Mohon dikoordinasikan pengambilan barang dengan SJK. Terima kasih.','_'+APP+'_');
  return L.join('\n').trim();}
function buildRemind(d,items){var L=['*REMINDER PENGAMBILAN BARANG*','Divisi: '+(d||'-'),'','Barang berikut sudah datang dan belum diambil:'];
  items.forEach(function(x,i){var r=x.r;L.push((i+1)+'. '+(r.name||nameFor(r.code)||r.code)+' ('+r.code+') - sisa '+fmt(x.rem)+' '+unitOf(r.code)+' | DO '+(T(r.do)||'-')+(T(r.gr)?' | GR '+T(r.gr):'')+' | tiba '+fdate(r.date)+' ('+daysSince(r.date)+' hari)');});
  L.push('','Mohon segera diambil ke gudang dengan SJK. Terima kasih.','_'+APP+'_');return L.join('\n');}
function pendingRows(min){var out=[];S.rows.forEach(function(r){if(!typeOf(r.code)||(isStock(r.code)&&!T(r.gr))||r.taken==='YA')return;var rem=(+r.qty||0)-(+r.outQty||0);if(rem<=0||daysSince(r.date)<min)return;out.push({r:r,rem:rem});});return out;}
function waGroups(){var w=ui.wa;
  if(w.kind==='info'){var rows=S.rows.filter(function(r){return T(r.do)===T(w.do);});if(!rows.length)return [];return groupBy(rows,function(r){return T(r.div);}).map(function(g){return {d:g.k,text:buildInfo(g.k,g.items,w.do)};});}
  if(w.kind==='date'){var rowsD=S.rows.filter(function(r){return r.date===w.date;});if(!rowsD.length)return [];return [{d:'',label:'Group WA · Tgl '+fdate(w.date),text:buildDateList(w.date,rowsD)}];}
  var gs=groupBy(pendingRows(+ui.fu||0),function(x){return T(x.r.div);});if(w.div!==undefined)gs=gs.filter(function(g){return g.k===w.div;});
  return gs.map(function(g){return {d:g.k,text:buildRemind(g.k,g.items)};});}
function vWa(){var w=ui.wa,gs=waGroups();
  var heading=w.kind==='info'?'Kirim info barang datang, DO '+esc(w.do):w.kind==='date'?'List penerimaan per tanggal ('+esc(fdate(w.date))+')':'Kirim reminder pengambilan barang';
  return '<div class="bar noprint"><button class="btn sec" data-act="closewa">Kembali</button></div><div class="panel"><h2>'+heading+'</h2><p class="hint" style="margin:0">Pesan bisa diedit sebelum dikirim. Klik Kirim ke Group WA / Kontak untuk membuka WhatsApp dengan isi pesan siap kirim, atau Salin pesan untuk ditempel langsung ke grup WA.</p></div>'+
  (gs.length?gs.map(function(g,i){var rc=recips(g.d);
    var showNoDivWarn=(w.kind!=='date')&&!rc.length;
    return '<div class="panel"><div class="bar"><b>'+(g.label?esc(g.label):(g.d?esc(g.d):'Tanpa divisi'))+'</b></div>'+(showNoDivWarn?'<div class="msg err">Divisi ini belum ada di Database Divisi. Tambahkan user dan nomor WA di tab Database Divisi, atau pilih group/kontak sendiri di WhatsApp.</div>':'')+
    '<textarea id="wt-'+i+'" data-wt="'+i+'" rows="'+Math.min(18,g.text.split('\n').length+1)+'" style="font-family:var(--mono);font-size:12.5px">'+esc(g.text)+'</textarea>'+
    '<div class="bar" style="margin-top:8px"><div class="l">'+rc.map(function(x){var n=waNum(x.wa);return n?'<a class="btn sm" target="_blank" rel="noopener" data-wa="'+i+'" data-n="'+n+'" href="#">Kirim WA ke '+esc(x.name||x.div)+' (+'+n+')</a>':'<span class="pill bad">'+esc(x.name||x.div)+': nomor WA belum diisi</span>';}).join(' ')+
    '<a class="btn sm'+(w.kind==='date'?'':' sec')+'" target="_blank" rel="noopener" data-wa="'+i+'" data-n="" href="#">'+(w.kind==='date'?'Buka WhatsApp (Pilih Group WA)':'Pilih kontak di WhatsApp')+'</a><button class="btn sm sec" data-act="copywa" data-i="'+i+'">Salin pesan</button></div></div></div>';}).join(''):'<div class="panel empty">Tidak ada data untuk dikirim.</div>');}
function paintWaLinks(){document.querySelectorAll('a[data-wa]').forEach(function(a){var ta=document.getElementById('wt-'+a.dataset.wa);a.href='https://wa.me/'+a.dataset.n+'?text='+encodeURIComponent(ta?ta.value:'');});}
function vFollow(){var min=+ui.fu||0,items=pendingRows(min),gs=groupBy(items,function(x){return T(x.r.div);}),
  noGr=S.rows.filter(function(r){return isStock(r.code)&&!T(r.gr)&&+r.qty>0;}).length,old7=items.filter(function(x){return daysSince(x.r.date)>=7;}).length;
  return '<div class="tiles"><div class="tile"><b>'+items.length+'</b><span>Baris belum diambil</span></div><div class="tile"><b>'+gs.length+'</b><span>Divisi terkait</span></div><div class="tile"><b>'+old7+'</b><span>Menunggu 7 hari atau lebih</span></div></div>'+msgHTML()+
  '<div class="bar"><div class="l"><h2 style="margin:0">Follow up barang belum diambil</h2><select id="fusel" style="width:auto">'+[[0,'Semua'],[3,'Menunggu 3 hari atau lebih'],[7,'Menunggu 7 hari atau lebih'],[14,'Menunggu 14 hari atau lebih']].map(function(o){return '<option value="'+o[0]+'"'+(min===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></div><button class="btn" data-act="wareminder">Kirim reminder semua divisi</button></div>'+
  '<p class="hint" style="margin-top:0">Hanya inventory dan capex yang sudah ber-GR dan belum diambil.'+(noGr?' '+noGr+' baris belum ber-GR tidak ikut.':'')+'</p>'+
  (gs.length?gs.map(function(g){return '<div class="panel"><div class="bar"><b>'+(g.k?esc(g.k):'Tanpa divisi')+' <span class="hint">('+g.items.length+' baris)</span></b><button class="btn sm" data-act="wareminder" data-div="'+esc(g.k)+'">Kirim reminder WA</button></div><div class="scroll"><table><thead><tr><th>Item</th><th class="n">Sisa</th><th>No. DO</th><th>No. GR</th><th>Tgl datang</th><th class="n">Menunggu</th></tr></thead><tbody>'+
    g.items.map(function(x){var r=x.r,dd=daysSince(r.date);return '<tr><td>'+esc(r.code)+' '+esc(r.name)+'</td><td class="n">'+fmt(x.rem)+' '+esc(unitOf(r.code))+'</td><td class="mono">'+esc(r.do)+'</td><td class="mono">'+esc(r.gr)+'</td><td>'+fdate(r.date)+'</td><td class="n">'+(dd>=7?pl(dd+' hari','bad'):dd+' hari')+'</td></tr>';}).join('')+'</tbody></table></div></div>';}).join(''):'<div class="panel empty">Tidak ada barang yang menunggu pengambilan.</div>');}

/* ---------- render & event ---------- */
var NAV=[['datang','Kedatangan'],['po','PR & PO'],['stok','Stock Material'],['mat','Database Material'],['ambil','Data Pengeluaran (SJK)'],['follow','Follow Up'],['div','Database Divisi']];
/* ---------- akun & hak akses ---------- */
var AUTH={on:false,user:null,editor:false,listed:false,ready:false,err:'',busy:false,list:[],users:{}};
/* admin tetap: selalu editor dan bisa mengatur daftar editor (harus sama dengan aturan di database.rules.json) */
var ADMINS=['achmadsafii.gpa@gmail.com'];
function isAdmin(e){return ADMINS.indexOf(T(e).toLowerCase())>=0;}
function authEval(){AUTH.editor=!!(AUTH.user&&AUTH.listed&&AUTH.user.emailVerified);}
function RO(){return AUTH.on&&!AUTH.editor;}
function encMail(e){return T(e).toLowerCase().replace(/\./g,',');}
function authMsg(e){var c=(e&&e.code)||'';
  return ({'auth/invalid-credential':'Email atau password salah.','auth/wrong-password':'Email atau password salah.','auth/user-not-found':'Email belum terdaftar. Klik "Daftar akun baru".','auth/email-already-in-use':'Email ini sudah punya akun. Klik "Masuk".','auth/weak-password':'Password minimal 6 karakter.','auth/invalid-email':'Format email tidak valid.','auth/too-many-requests':'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.','auth/network-request-failed':'Tidak ada koneksi internet.','auth/operation-not-allowed':'Login Email/Password belum diaktifkan di Firebase (Authentication > Sign-in method).'})[c]||('Gagal: '+(c||(e&&e.message)||'tidak diketahui'));}
function vLogin(){
  return '<div style="max-width:380px;margin:12vh auto 0"><div class="panel"><h1 style="margin-bottom:2px">'+APP+'</h1><p class="hint" style="margin:0 0 14px">'+esc(S.settings.company)+'. Masuk dengan email dan password. Hanya email yang didaftarkan sebagai editor yang bisa mengubah data; akun lain hanya bisa melihat.</p>'+
   (AUTH.err?'<div class="msg err">'+esc(AUTH.err)+'</div>':'')+
   '<label style="font-size:12px;color:var(--muted)">Email</label><input id="lg-email" type="email" autocomplete="username" style="width:100%;margin-bottom:10px">'+
   '<label style="font-size:12px;color:var(--muted)">Password</label><input id="lg-pw" type="password" autocomplete="current-password" style="width:100%;margin-bottom:14px">'+
   '<div class="l"><button class="btn" data-act="login"'+(AUTH.busy?' disabled':'')+'>Masuk</button><button class="btn sec" data-act="signup"'+(AUTH.busy?' disabled':'')+'>Daftar akun baru</button></div>'+
   '<p style="margin:12px 0 0"><a href="#" data-act="pwreset" style="font-size:12px">Lupa password</a></p></div></div>';}
function authBar(){if(!AUTH.on||!AUTH.user)return '';
  return '<small>'+esc(AUTH.user.email)+' · '+(AUTH.editor?pl('Editor','ok'):pl('Hanya lihat','t3'))+' <button class="btn sm sec" data-act="logout">Keluar</button></small>';}
var _usersOn=false;
function watchUsers(){
  if(_usersOn)return; _usersOn=true;
  firebase.database().ref('users').on('value',function(snap){
    AUTH.users=snap.val()||{};
    if(ui.view==='akses')render();
  });
}
function emailOfUid(u){return (AUTH.users&&AUTH.users[u]&&AUTH.users[u].email)||u;}
function vAkses(){
  var me=T(AUTH.user&&AUTH.user.uid);
  var users=AUTH.users||{};
  var rows=Object.keys(users).map(function(uid){return {uid:uid,email:users[uid].email||'-'};});
  rows.sort(function(a,b){return a.email<b.email?-1:(a.email>b.email?1:0);});
  var body=rows.length?rows.map(function(r){
    var ed=AUTH.list.indexOf(r.uid)>=0, adm=isAdmin(r.email);
    var act=(adm||r.uid===me)?'':(ed
      ?'<button class="btn sm danger" data-act="eddel" data-v="'+esc(r.uid)+'">Cabut editor</button>'
      :'<button class="btn sm" data-act="edadd" data-v="'+esc(r.uid)+'">Jadikan editor</button>');
    return '<tr><td>'+esc(r.email)+(adm?' '+pl('Admin','t2'):'')+(r.uid===me?' '+pl('Anda','info'):'')+(ed?' '+pl('Editor','ok'):'')+'</td><td class="act">'+act+'</td></tr>';
  }).join(''):'<tr><td colspan="2" class="empty">Belum ada akun yang pernah masuk.</td></tr>';
  return msgHTML()+'<div class="panel"><h2>Akses Editor</h2><p class="hint" style="margin-top:0">Hanya akun berstatus Editor yang bisa menambah, mengubah, dan menghapus data. Akun lain hanya bisa melihat. Akun muncul di daftar ini setelah pertama kali masuk. Editor juga harus sudah memverifikasi email.</p>'+
   '<div class="scroll"><table><thead><tr><th>Akun</th><th></th></tr></thead><tbody>'+body+'</tbody></table></div></div>';
}
function authStart(){
  if(!(window.firebase&&window.FIREBASE_CONFIG&&window.FIREBASE_CONFIG.databaseURL)){AUTH.on=false;AUTH.editor=true;AUTH.ready=true;render();return;}
  AUTH.on=true;render();
  try{if(!firebase.apps.length)firebase.initializeApp(window.FIREBASE_CONFIG);}catch(e){}
  var edRef=null;
  firebase.auth().onAuthStateChanged(function(user){
    if(edRef){try{edRef.off();}catch(e){}edRef=null;}
    AUTH.user=user||null;AUTH.busy=false;
    if(!user){AUTH.editor=false;AUTH.list=[];AUTH.ready=true;fbStopSync();render();return;}
    AUTH.ready=false;
    firebase.database().ref('users/'+user.uid).set({email:T(user.email).toLowerCase()}).catch(function(){});
    watchUsers();
    edRef=firebase.database().ref('editors');
    edRef.on('value',function(snap){
      var v=snap.val()||{},was=AUTH.editor;
      AUTH.list=Object.keys(v).filter(function(k){return v[k]===true;});
      AUTH.listed=v[user.uid]===true||isAdmin(user.email);authEval();
      var first=!AUTH.ready;AUTH.ready=true;fbStartSync();
      if(first||was!==AUTH.editor||ui.view==='akses'){if(!AUTH.editor&&ui.view==='akses')ui.view='datang';render();}
    },function(err){AUTH.editor=false;AUTH.ready=true;fbStartSync();render();});
  });}
function doAuth(kind){
  var em=T((document.getElementById('lg-email')||{}).value),pw=(document.getElementById('lg-pw')||{}).value||'';
  if(!em){AUTH.err='Isi email.';render();return;}
  if(kind!=='reset'&&!pw){AUTH.err='Isi password.';render();return;}
  AUTH.err='';AUTH.busy=true;var a=firebase.auth(),p;
  if(kind==='login')p=a.signInWithEmailAndPassword(em,pw);
  else if(kind==='signup')p=a.createUserWithEmailAndPassword(em,pw).then(function(c){return c.user.sendEmailVerification().catch(function(){});});
  else p=a.sendPasswordResetEmail(em).then(function(){AUTH.err='Link reset password sudah dikirim ke '+em+'.';});
  p.then(function(){AUTH.busy=false;},function(e){AUTH.busy=false;AUTH.err=authMsg(e);render();var x=document.getElementById('lg-email');if(x)x.value=em;});}
function lockUI(){var app=document.getElementById('app'),keep={q:1,sq:1,sf:1,flt:1,ptflt:1,grsel:1,grtgl:1,fusel:1},mut={add:1,dup:1,del:1,newdtg:1,newbppb:1,submitdtg:1,submitbppb:1,issue:1,cancelbppb:1,reset:1,medit:1,msave:1,addline:1,delline:1};
  app.querySelectorAll('input,select,textarea').forEach(function(el){if(!keep[el.id])el.disabled=true;});
  app.querySelectorAll('[data-act]').forEach(function(b){if(mut[b.dataset.act])b.style.display='none';});
  app.querySelectorAll('label.btn[for^="up-"]').forEach(function(l){l.style.display='none';});}
function render(){
  var app=document.getElementById('app');
  if(AUTH.on&&!AUTH.ready){app.innerHTML='<p class="hint" style="margin:20vh 0;text-align:center">Memuat…</p>';return;}
  if(AUTH.on&&!AUTH.user){app.innerHTML=vLogin();return;}
  render0();
  if(RO()&&!ui.doc&&!ui.wa)lockUI();}
function render0(){
  var app=document.getElementById('app'),main;
  if(ui.doc)main=vDoc();
  else if(ui.wa)main=vWa();
  else if(ui.form)main=ui.form.t==='dtg'?vFormDtg():vFormBppb();
  else main=({datang:vGrid,po:vGrid,mat:vGrid,div:vGrid,stok:vStok,ambil:vAmbil,follow:vFollow,akses:vAkses})[ui.view]();
  var head=(ui.doc||ui.wa)?'':'<div class="top noprint"><h1>'+APP+'</h1><small>'+esc(S.settings.company)+'</small>'+authBar()+'</div>'+
   '<nav class="noprint">'+NAV.concat(AUTH.on&&AUTH.editor?[['akses','Akses Editor']]:[]).map(function(n){return '<button data-act="nav" data-v="'+n[0]+'" class="'+(ui.view===n[0]?'on':'')+'">'+n[1]+'</button>';}).join('')+'</nav>'+
   (RO()?'<div class="notice noprint"><span>'+(!AUTH.user.emailVerified?'Email <b>'+esc(AUTH.user.email)+'</b> belum diverifikasi. Buka inbox, klik link verifikasi dari Firebase, lalu tekan "Saya sudah verifikasi". Selama belum, data hanya bisa dilihat.':'Anda masuk sebagai <b>'+esc(AUTH.user.email)+'</b>, email ini belum terdaftar sebagai editor, jadi data hanya bisa dilihat. Hubungi admin untuk didaftarkan.')+'</span>'+(!AUTH.user.emailVerified?'<button class="btn sm" data-act="verchk">Saya sudah verifikasi</button> <button class="btn sm sec" data-act="verresend">Kirim ulang email</button>':'')+'</div>':'')+
   (S.sample&&!ui.form?'<div class="notice noprint"><span>Berisi data awal dari Monitoring Kedatangan dan beberapa contoh material (baris bertanda CONTOH). Kosongkan untuk mulai baru.</span><button class="btn sm sec" data-act="reset">Kosongkan semua data</button></div>':'');
  app.innerHTML=head+main;
  if(ui.doc)return;
  if(ui.wa){paintWaLinks();return;}
  if(ui.form){paintLists();if(ui.form.t==='dtg')refreshDtgAll();else refreshBppbAll();return;}
  if(ui.view==='datang'||ui.view==='po'||ui.view==='mat'||ui.view==='div')renderBody();
  else if(ui.view==='stok')paintStock();}
function arm(b,label,fn){if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='Yakin?';setTimeout(function(){if(b.isConnected){b.dataset.arm='';b.textContent=label;}},3000);return;}fn();}
function formLinePaste(t,txt){var f=ui.form,order=f.t==='dtg'?DTG_ORDER:BPPB_ORDER,m=parseTSV(txt);if(!m.length)return;
  var i0=+t.dataset.fl,c0=order.indexOf(t.dataset.ff);if(c0<0)return;
  m.forEach(function(line,i){var l=f.lines[i0+i];if(!l){l=f.t==='dtg'?emptyDtg():{code:'',qty:'',note:''};f.lines.push(l);}
    line.forEach(function(v,j){var fld=order[c0+j];if(!fld)return;l[fld]=fld==='qty'?numStr(v):(fld==='code'?resolveCode(normField('code',v)):T(v));});
    if(f.t==='dtg'&&l.code){if(!T(l.name))l.name=nameFor(l.code);if(!T(l.div)){var dv=poDiv(l.po,l.code);if(dv)l.div=dv;}}});
  render();}
var app=document.getElementById('app');
app.addEventListener('input',function(e){var t=e.target;
  if(t.id==='q'){ui.q[ui.view]=t.value;clearTimeout(window._qt);window._qt=setTimeout(renderBody,200);return;}
  if(t.id==='grtgl'){ui.grDate=t.value;return;}
  if(t.id==='sq'){ui.sq=t.value;clearTimeout(window._qt);window._qt=setTimeout(paintStock,150);return;}
  if(t.dataset.wt!==undefined){paintWaLinks();return;}
  if(t.dataset.fh!==undefined&&ui.form){ui.form.h[t.dataset.fh]=t.value;if(ui.form.t==='dtg')refreshDtgAll();return;}
  if(t.dataset.fl!==undefined&&ui.form){var i=+t.dataset.fl,l=ui.form.lines[i],fld=t.dataset.ff;
    var val=fld==='code'?resolveCode(t.value):t.value;
    l[fld]=val;
    if(ui.form.t==='dtg'){if(fld==='code'&&!T(l.name)){var nm=nameFor(T(l.code));if(nm){l.name=nm;var ni=document.querySelector('[data-fl="'+i+'"][data-ff="name"]');if(ni)ni.value=nm;}}
      if((fld==='code'||fld==='po')&&!T(l.div)){var dv=poDiv(l.po,l.code);if(dv){l.div=dv;var di=document.querySelector('[data-fl="'+i+'"][data-ff="div"]');if(di)di.value=dv;}}refreshDtgLine(i);}
    else refreshBppbLine(i);return;}
  if(t.dataset&&t.dataset.f&&t.closest('#tb'))gridInput(t);});
app.addEventListener('change',function(e){var t=e.target;
  if(t.id==='grtgl'){ui.grDate=t.value;return;}
  if(t.id==='flt'){ui.f[ui.view]=t.value;renderBody();return;}
  if(t.id==='ptflt'){ui.ptPo=t.value;renderBody();return;}
  if(t.id==='sf'){ui.sf=t.value;paintStock();return;}
  if(t.id==='fusel'){ui.fu=+t.value;render();return;}
  if(t.id&&t.id.indexOf('up-')===0){var file=t.files&&t.files[0];if(file){ui.msg=null;readFile(t.id.slice(3),file);}t.value='';return;}
  if(t.dataset&&t.dataset.fl!==undefined&&ui.form){var i=+t.dataset.fl,l=ui.form.lines[i],fld=t.dataset.ff;
    if(fld==='code'){var rc=resolveCode(t.value);l.code=rc;if(t.value!==rc)t.value=rc;
      if(ui.form.t==='dtg'){var nm=nameFor(rc);if(nm&&!T(l.name)){l.name=nm;var ni=document.querySelector('[data-fl="'+i+'"][data-ff="name"]');if(ni)ni.value=nm;}refreshDtgLine(i);}
      else refreshBppbLine(i);return;}}
  if(t.dataset&&t.dataset.f&&t.closest('#tb'))gridInput(t);});
app.addEventListener('paste',function(e){var t=e.target;if(!t.dataset||RO())return;
  var txt=(e.clipboardData||window.clipboardData).getData('text');if(!txt)return;
  var multi=/[\t\r\n]/.test(txt.replace(/[\r\n]+$/,''));
  if(t.dataset.fl!==undefined&&ui.form){if(!multi)return;e.preventDefault();formLinePaste(t,txt);return;}
  if(!t.dataset.f||!t.closest||!t.closest('#tb'))return;
  if(!multi&&t.type!=='date')return;
  e.preventDefault();doPaste(t,txt);});
app.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.id&&e.target.id.indexOf('lg-')===0){doAuth('login');return;}if(e.key!=='Enter')return;var t=e.target,tr=t.closest&&t.closest('tr');if(!tr)return;
  var sel=t.dataset.f&&t.closest('#tb')?'[data-f="'+t.dataset.f+'"]':(t.dataset.fl!==undefined?'[data-ff="'+t.dataset.ff+'"]':null);if(!sel)return;
  var nx=tr.nextElementSibling;if(nx){var n=nx.querySelector(sel);if(n){e.preventDefault();n.focus();if(n.select)n.select();}}});
app.addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,id=b.dataset.id,cfg=CFG[ui.view];
  if(a==='nav'){ui.msg=null;ui.editMat=null;ui.view=b.dataset.v;ui.doc=null;ui.wa=null;ui.form=null;ui.msg=null;render();window.scrollTo(0,0);}
  else if(a==='medit'){ui.editMat=id;render();var pe=document.getElementById('medit');if(pe)pe.scrollIntoView({block:'center'});}
  else if(a==='mcancel'){ui.editMat=null;render();}
  else if(a==='msave'){var mt=S.mat.find(function(x){return x.id===id;});if(mt){document.querySelectorAll('#medit [data-ef]').forEach(function(el){mt[el.dataset.ef]=el.value.trim();});
    save();ui.editMat=null;ui.msg={t:'ok',x:'Material "'+T(mt.name)+'" diperbarui.'};render();}}
  else if(a==='login'){doAuth('login');}
  else if(a==='signup'){doAuth('signup');}
  else if(a==='pwreset'){e.preventDefault();doAuth('reset');}
  else if(a==='logout'){firebase.auth().signOut();}
  else if(a==='verchk'){var cu=firebase.auth().currentUser;if(cu)cu.reload().then(function(){return cu.getIdToken(true);}).then(function(){AUTH.user=cu;authEval();render();});}
  else if(a==='verresend'){var cu2=firebase.auth().currentUser;if(cu2)cu2.sendEmailVerification().then(function(){ui.msg={t:'ok',x:'Email verifikasi dikirim ulang.'};render();},function(){ui.msg={t:'err',x:'Gagal mengirim. Coba lagi nanti.'};render();});}
  else if(a==='edadd'){var nu=b.dataset.v;firebase.database().ref('editors/'+nu).set(true).then(function(){ui.msg={t:'ok',x:emailOfUid(nu)+' sekarang editor.'};render();},function(){ui.msg={t:'err',x:'Gagal. Hanya admin yang bisa mengubah daftar editor.'};render();});}
  else if(a==='eddel'){var du=b.dataset.v;arm(b,'Cabut',function(){firebase.database().ref('editors/'+du).remove().then(function(){ui.msg={t:'ok',x:emailOfUid(du)+' bukan editor lagi.'};render();},function(){ui.msg={t:'err',x:'Gagal. Hanya admin yang bisa mengubah daftar editor.'};render();});});}
  else if(a==='closedoc'){ui.doc=null;render();}
  else if(a==='pdfdoc'){downloadDocPdf();}
  else if(a==='reset'){arm(b,'Kosongkan semua data',function(){S={sample:false,settings:S.settings,rows:[],po:[],mat:[],div:[],bppbs:[],seq:{}};save();ui.msg=null;render();});}
  else if(a==='newdtg'){ui.msg=null;newDtg();}
  else if(a==='newbppb'){ui.msg=null;newBppb();}
  else if(a==='cancelform'){ui.form=null;render();}
  else if(a==='addline'){ui.form.lines.push(ui.form.t==='dtg'?emptyDtg():{code:'',qty:'',note:''});render();var ins=document.querySelectorAll('#fl tr:last-child input');if(ins[0])ins[0].focus();}
  else if(a==='delline'){var ls=ui.form.lines;ls.splice(+b.dataset.i,1);if(!ls.length)ls.push(ui.form.t==='dtg'?emptyDtg():{code:'',qty:'',note:''});render();}
  else if(a==='submitdtg'){submitDtg();}
  else if(a==='submitbppb'){submitBppb();}
  else if(a==='issue'){issueBppb(id);}
  else if(a==='cancelbppb'){arm(b,'Batalkan',function(){S.bppbs=S.bppbs.filter(function(x){return x.id!==id;});save();render();});}
  else if(a==='add'){var rows=S[cfg.key],last=rows.length?rows[rows.length-1].date:today();var r=cfg.blank(ui.view==='datang'?{date:last||today()}:{});rows.push(r);save();ui.f[ui.view]='all';ui.q[ui.view]='';renderBody();
    var el=document.querySelector('#tr-'+r.id+' input');if(el){el.focus();el.scrollIntoView({block:'nearest'});}}
  else if(a==='dup'){var src=S[cfg.key].find(function(x){return x.id===id;});if(!src)return;var c=cfg.blank(src);c.id=uid();
    if(ui.view==='datang'){c.qty='';c.gr='';c.bppbId='';c.outQty=0;var t=typeOf(src.code);c.taken=(t&&!t.stock)?'YA':'TIDAK';if(c.taken==='TIDAK'){c.by='';c.takenDate='';c.sjk='';c.mt=c.gt=c.to=c.ti=c.gi='';}}
    else if(ui.view==='po'){c.qty='';c.qtyPr='';}
    else if(ui.view==='div'){c.name='';c.wa='';}
    else{c.code='';c.acc='';}
    var rows2=S[cfg.key];rows2.splice(rows2.indexOf(src)+1,0,c);save();ui.f[ui.view]='all';ui.q[ui.view]='';renderBody();var f=document.querySelector('#tr-'+c.id+' input');if(f)f.focus();}
  else if(a==='del'){arm(b,'Hapus',function(){S[cfg.key]=S[cfg.key].filter(function(x){return x.id!==id;});save();var tr=document.getElementById('tr-'+id);if(tr)tr.remove();paintTiles(computeAll());});}
  else if(a==='showall'){ui.all[ui.view]=true;renderBody();}
  else if(a==='grdo'||a==='wainfo'){var gd=T(b.dataset.v)||T((document.getElementById('grsel')||{}).value);
    if(a==='grdo'){if(gd&&S.rows.some(function(r){return r.sub&&T(r.do)===gd;})){ui.doc={t:'gr',do:gd};render();window.scrollTo(0,0);}else{ui.msg={t:'err',x:gd?'No. DO "'+gd+'" belum disubmit lewat + Data Kedatangan, jadi GRRN belum bisa dicetak.':'Isi No. DO yang sudah disubmit.'};render();}}
    else{if(gd&&S.rows.some(function(r){return T(r.do)===gd;})){ui.wa={kind:'info',do:gd};render();window.scrollTo(0,0);}else{ui.msg={t:'err',x:gd?'No. DO "'+gd+'" tidak ditemukan.':'Isi No. DO dulu.'};render();}}}
  else if(a==='grbatch'){var dt=toISO(T(b.dataset.v)||T((document.getElementById('grtgl')||{}).value)||ui.grDate);
    if(dt&&S.rows.some(function(r){return r.sub&&r.date===dt;})){ui.grDate=dt;ui.doc={t:'grbatch',date:dt};render();window.scrollTo(0,0);}
    else{ui.msg={t:'err',x:dt?'Tidak ada DO tersubmit pada tanggal penerimaan '+fdate(dt)+'.':'Pilih tanggal penerimaan terlebih dahulu.'};render();}}
  else if(a==='watgl'){var dt2=toISO(T(b.dataset.v)||T((document.getElementById('grtgl')||{}).value)||ui.grDate);
    if(dt2&&S.rows.some(function(r){return r.date===dt2;})){ui.grDate=dt2;ui.wa={kind:'date',date:dt2};render();window.scrollTo(0,0);}
    else{ui.msg={t:'err',x:dt2?'Tidak ada data penerimaan pada tanggal '+fdate(dt2)+'.':'Pilih tanggal penerimaan terlebih dahulu.'};render();}}
  else if(a==='closewa'){ui.wa=null;render();}
  else if(a==='wareminder'){ui.wa={kind:'remind'};if(b.dataset.div!==undefined)ui.wa.div=b.dataset.div;render();window.scrollTo(0,0);}
  else if(a==='copywa'){var ta=document.getElementById('wt-'+b.dataset.i);if(ta){var done=function(){b.textContent='Tersalin';setTimeout(function(){if(b.isConnected)b.textContent='Salin pesan';},1500);};
    try{navigator.clipboard.writeText(ta.value).then(done,function(){ta.focus();ta.select();});}catch(x){ta.focus();ta.select();}}}
  else if(a==='doc'){ui.doc={t:b.dataset.t,id:id};render();window.scrollTo(0,0);}
});
S=load();
authStart();