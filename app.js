
var KEY='penerimaan-gudang-v2',CAP=400,APP='Warehouse Management System Sermayam';
var TYPE={1:{k:'INVENTORY',cls:'t1',stock:true},2:{k:'SERVIS',cls:'t2',stock:false},3:{k:'CAPEX',cls:'t3',stock:true}};
var EMBED=false;try{EMBED=window.self!==window.top;}catch(e){EMBED=true;}
var S,ui={view:'datang',doc:null,form:null,ptPo:'all',f:{datang:'all',po:'all',mat:'all',div:'all'},q:{datang:'',po:'',mat:'',div:''},all:{datang:false,po:false,mat:false,div:false},msg:null,sf:'all',sq:'',wa:null,fu:0};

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
function load(){var s=null;try{var r=localStorage.getItem(KEY);if(r)s=JSON.parse(r);}catch(e){}
  if(!s)s=seed();
  s.bppbs=s.bppbs||[];s.seq=s.seq||{};s.rows=s.rows||[];
  if(!s.po){s.po=[];if(s.sample){s.rows.forEach(function(r){if(r.po&&r.code&&!s.po.some(function(p){return p.po===r.po&&p.code===r.code;}))s.po.push(blankPo({po:r.po,code:r.code,name:r.name,qty:String(r.qtyPo),date:r.date}));});}}
  if(!s.mat){s.mat=[];if(s.sample)s.mat=seed().mat;}
  if(!s.div){s.div=[];if(s.sample)s.div=seed().div;}
  applyStokAwal(s);
  s.bppbs.forEach(function(b){if(!b.lines){var m={};(b.rowIds||[]).forEach(function(id){var r=s.rows.find(function(x){return x.id===id;});if(r)m[r.code]=(m[r.code]||0)+(+r.qty||0);});
    b.lines=Object.keys(m).map(function(c){return {code:c,qty:m[c],note:''};});b.status=b.status||'Dikeluarkan';b.issued=b.issued||b.date;if(typeof b.sjk==='string')b.sjk={no:b.sjk,date:b.date};b.refs=b.refs||{};}});
  return s;}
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
function fbStartSync(){
  _fbRef=fbInit();
  if(!_fbRef)return;
  _fbRef.on('value',function(snap){
    var val=snap.val();
    if(!val){fbSaveNow();return;}
    _fbApplying=true;
    try{
      S=val;
      S.bppbs=S.bppbs||[];S.seq=S.seq||{};S.rows=S.rows||[];
      S.po=S.po||[];S.mat=S.mat||[];S.div=S.div||[];
      if(applyStokAwal(S))fbPushLater();
      S.settings=S.settings||{company:'PT. Global Papua Abadi',warehouse:'Gudang'};
      try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
      render();
    }finally{_fbApplying=false;}
  });
}

/* ---------- logika ---------- */
function poMap(){var m={};S.po.forEach(function(x){var k=kk(x.po,x.code);if(k)m[k]=(m[k]||0)+(+x.qty||0);});return m;}
function groups(pm){pm=pm||poMap();var g={};S.rows.forEach(function(r){var k=kk(r.po,r.code);if(!k)return;var o=g[k]||(g[k]={tot:0,po:0});o.tot+=+r.qty||0;o.po=Math.max(o.po,+r.qtyPo||0);});
  Object.keys(g).forEach(function(k){if(pm[k]>0)g[k].po=pm[k];});return g;}
function totMap(){var m={};S.rows.forEach(function(r){var k=kk(r.po,r.code);if(!k)return;var o=m[k]||(m[k]={all:0,gr:0}),q=+r.qty||0;o.all+=q;if(T(r.gr))o.gr+=q;});return m;}
function matMap(){var m={};S.mat.forEach(function(x){var c=T(x.code);if(c)m[c]=(m[c]||0)+1;});return m;}
function ctx(){var pm=poMap(),c={pm:pm,g:groups(pm),tot:totMap(),mm:matMap()};if(ui.view==='mat')c.sm=stockMap();return c;}
/* stok per kode (hanya kode 1 dan 3 yang sudah ber-GR) */
function stockMap(){var m={};
  S.mat.forEach(function(x){var c=T(x.code),q=+x.open||0;if(!c||!q)return;var o=m[c]||(m[c]={in:0,out:0,open:0});o.open+=q;});
  S.rows.forEach(function(r){if(!isStock(r.code)||!T(r.gr))return;var c=T(r.code),o=m[c]||(m[c]={in:0,out:0,open:0}),q=+r.qty||0;o.in+=q;if(r.taken==='YA'&&!T(r.bppbId))o.out+=q;});
  S.bppbs.forEach(function(b){if(b.status!=='Dikeluarkan')return;b.lines.forEach(function(l){var c=T(l.code);if(!(isStock(c)||(m[c]&&m[c].open)))return;var o=m[c]||(m[c]={in:0,out:0,open:0});o.out+=+l.qty||0;});});
  return m;}
function matOf(code){return S.mat.find(function(x){return T(x.code)===T(code);});}
function nameFor(code,self){if(!code)return '';var m=matOf(code);if(m&&T(m.name))return m.name;
  var h=S.rows.find(function(x){return x!==self&&x.code===code&&x.name;});if(h)return h.name;var p=S.po.find(function(x){return x!==self&&x.code===code&&x.name;});return p?p.name:'';}
function unitOf(code){var m=matOf(code);if(m&&T(m.unit))return m.unit;var p=S.po.find(function(x){return x.code===code&&x.unit;});return p?p.unit:'';}
function postFix(r,o){var t=typeOf(r.code);var k=kk(r.po,r.code);
  if(k&&o.q){var q=poMap()[k];if(q>0)r.qtyPo=String(q);}
  if(r.code&&!T(r.name))r.name=nameFor(r.code,r);
  if(!T(r.div)){var dv=poDiv(r.po,r.code);if(dv)r.div=dv;}
  if(o.s&&t&&!t.stock&&r.taken!=='YA'){r.taken='YA';if(!r.takenDate)r.takenDate=r.date||today();}}
function poDiv(po,code){var k=kk(po,code);if(!k)return '';var x=S.po.find(function(y){return kk(y.po,y.code)===k&&T(y.div);});return x?T(x.div):'';}
function fixPo(r){if(r.code&&!T(r.name))r.name=nameFor(r.code,r);}
function fixMat(r){if(r.code&&!T(r.name))r.name=nameFor(r.code,r);}
function prPtOf(pr,po){
  var p=T(pr).toUpperCase(),o=T(po).toUpperCase();
  if(p.indexOf('PRMNM')===0||p.indexOf('MNM')===0||o.indexOf('MNM')===0)return 'MNM';
  if(p.indexOf('PRGPA')===0||p.indexOf('GPA')===0||o.indexOf('GPA')===0)return 'GPA';
  return '';
}
/* daftar stok untuk halaman Stock Material */
function stockList(){var sm=stockMap(),codes={},pm={};
  S.mat.forEach(function(m){var c=T(m.code);if(c&&(isStock(c)||+m.open)){pm[c]=m;codes[c]=1;}});
  Object.keys(sm).forEach(function(c){codes[c]=1;});
  return Object.keys(codes).sort().map(function(c){var m=pm[c]||null,s=sm[c]||{in:0,out:0,open:0},stock=(s.open||0)+s.in-s.out,min=m?(+m.min||0):0;
    return {code:c,m:m,open:s.open||0,in:s.in,out:s.out,stock:stock,min:min,need:stock<=min,name:m&&T(m.name)?m.name:nameFor(c)};});}

/* ---------- info per baris ---------- */
function infoDtg(r,c){var e=[],i=[],fl=[],t=typeOf(r.code),k=kk(r.po,r.code),gp=k?c.g[k]:null,gr=T(r.gr);
  if(!T(r.code))e.push('Kode kosong');else if(!t)e.push('Kode harus diawali 1, 2 atau 3');
  if(!(+r.qty>0))e.push('Qty datang kosong');
  if(gp&&gp.po>0&&gp.tot>gp.po)e.push('Melebihi Qty PO');
  if(t&&!t.stock&&r.taken==='YA'&&!T(r.by))e.push('Isi Diambil Oleh');
  if(t&&t.stock&&r.taken==='YA'&&!gr)e.push('Inventory/capex wajib GR sebelum diambil');
  if(r.taken==='YA'&&!r.takenDate)e.push('Isi Tgl Pengambilan');
  var sisa=gp&&gp.po>0?Math.max(0,gp.po-gp.tot):0,parsial=gp&&gp.po>0&&sisa>0&&gp.tot>0;
  if(!gr)i.push(['Belum GR','t3']);
  if(parsial)i.push(['Parsial, sisa '+fmt(sisa),'t3']);
  if(t&&t.stock&&r.taken!=='YA'&&gr)i.push(['Di stok','info']);
  if(t&&t.stock&&T(r.code)&&!c.mm[T(r.code)])i.push(['Belum di DB material','t2']);
  if(t&&t.stock&&r.taken!=='YA'&&gr&&!T(r.div))i.push(['Divisi PR kosong','t2']);
  if(e.length)fl.push('bad');if(!gr)fl.push('belumgr');if(parsial)fl.push('parsial');
  if(t&&t.stock&&r.taken!=='YA'&&gr)fl.push('stok');
  fl.push(r.taken==='YA'?'taken':'notaken');
  var st=e.length?e.map(function(x){return pl(x,'bad');}).join(' '):(i.length?i.map(function(x){return pl(x[0],x[1]);}).join(' '):pl('OK','ok'));
  return {e:e,fl:fl,txt:[r.gr,r.code,r.name,r.po,r.do,r.sjk,r.by].join(' ').toLowerCase(),cells:{TYPE:pill(r.code),SISA:gp&&gp.po>0?fmt(sisa):'',STATUS:st}};}
function infoPo(r,c){var e=[],fl=[],k=kk(r.po,r.code),o=(k&&c.tot[k])||{all:0,gr:0},q=k?(c.pm[k]||0):(+r.qty||0),po=T(r.po),pt=prPtOf(r.pr,r.po),st='';
  if(!T(r.code))e.push('Kode kosong');else if(!typeOf(r.code))e.push('Kode harus diawali 1, 2 atau 3');
  if(!(+r.qty>0))e.push('Qty PO kosong');
  if(pt==='MNM')fl.push('ptmnm');else if(pt==='GPA')fl.push('ptgpa');
  if(!po){fl.push('nopo');st=pl('PR belum PO','t2');}
  else if(q>0){if(o.gr<=0){st=pl('Belum GR','t3');fl.push('belumgr');}else if(o.gr<q){st=pl('Parsial','info');fl.push('parsial');}else{st=pl('Selesai','ok');fl.push('selesai');}}
  if(e.length){fl.push('bad');st=e.map(function(x){return pl(x,'bad');}).join(' ');}
  return {e:e,fl:fl,txt:[r.pr,pt,r.po,r.supplier,r.code,r.name].join(' ').toLowerCase(),cells:{PR_PT:pt?pl(pt,pt==='MNM'?'t2':'t1'):'',TYPE:pill(r.code),DATANG:k?fmt(o.all):'',GRQ:k?fmt(o.gr):'',SISA:k&&q>0?fmt(Math.max(0,q-o.gr)):'',STATUS:st}};}
function infoMat(r,c){var e=[],fl=[],code=T(r.code),t=typeOf(code),stok='',st='';
  if(!code)e.push('Kode kosong');else if(!t)e.push('Kode harus diawali 1, 2 atau 3');else if(c.mm[code]>1)e.push('Kode dobel');
  if(!T(r.name))e.push('Nama kosong');
  if(t&&(t.stock||+r.open)){var s=c.sm[code]||{in:0,out:0,open:0},stock=(s.open||0)+s.in-s.out,need=stock<=(+r.min||0);stok=fmt(stock);fl.push(need?'need':'aman');st=need?pl('NEED ORDER','bad'):pl('AMAN','ok');}
  else if(t){st=pl('Servis, tanpa stok','t2');}
  if(!T(r.acc))fl.push('noacc');
  if(e.length){fl.push('bad');st=e.map(function(x){return pl(x,'bad');}).join(' ');}
  return {e:e,fl:fl,txt:[r.code,r.acc,r.name,r.cat,r.use,r.grp,r.store,r.bin].join(' ').toLowerCase(),cells:{TYPE:pill(code),STOK:stok,STATUS:st}};}

function waNum(s){var d=String(s==null?'':s).replace(/\D/g,'');if(d.charAt(0)==='0')d='62'+d.slice(1);else if(d.charAt(0)==='8')d='62'+d;return d.length>=9&&d.length<=15?d:'';}
function infoDiv(r){var e=[],fl=[],n=waNum(r.wa),st='';
  if(!T(r.div))e.push('Divisi kosong');
  if(!T(r.wa)){fl.push('nowa');st=pl('Belum ada nomor WA','t3');}
  else if(!n)e.push('Nomor WA tidak valid');
  else st=pl('Siap kirim WA','ok');
  if(e.length){fl.push('bad');st=e.map(function(x){return pl(x,'bad');}).join(' ');}
  return {e:e,fl:fl,txt:[r.div,r.name,r.wa].join(' ').toLowerCase(),cells:{WAN:n?'+'+n:'',STATUS:st}};}
/* ---------- konfigurasi grid ---------- */
var ALIAS_DTG={gr:['nogr','gr','grno'],code:['materialcode','kodeitem','kode','code'],name:['itemname','namaitem','deskripsi','namabarang'],po:['nopo','po','pono'],qtyPo:['qtypo','poqty'],
  qty:['qtydatang','qtyditerima','qtyterima','qtygr','qtyreceived'],date:['tgldatang','tanggaldatang'],do:['nodo','do'],taken:['sudahdiambil','diambil'],by:['diambiloleh','pengambil'],
  takenDate:['tglpengambilan','tanggalpengambilan'],sjk:['nosjk','sjk'],mt:['nomt'],gt:['nogt'],to:['noto'],ti:['noti'],gi:['nogi'],note:['keterangan','catatan','remark'],div:['divisipr','divisi','devisi','departemen','bagian']};
var ALIAS_PO={pr:['nopr','pr','prno','nomorpr'],prDate:['prdate','tglpr','tanggalpr'],po:['nopo','po','pono','nomorpo'],date:['podate','tglpo','tanggalpo','tgl','tanggal','date'],supplier:['supplier','vendor','pemasok'],
  code:['materialcode','kodeitem','kode','code'],name:['itemname','namaitem','deskripsi','namabarang','description'],unit:['satuan','uom','unit'],qtyPr:['qtypr','prqty','qtyrequest'],
  qty:['qtypo','poqty','qty','jumlah','qtyorder'],note:['keterangan','catatan','remark'],div:['divisipr','divisi','devisi','departemen','bagian']};
var ALIAS_MAT={code:['materialcodeyonyou','kodeyonyou','yonyou','materialcode','kodeitem','kode','code'],acc:['materialcodeaccurate','kodeaccurate','accurate'],name:['itemname','namaitem','namabarang','deskripsi','description'],
  unit:['satuan','uom','unit'],cat:['category','kategori'],use:['kegunaan','usage','fungsi'],grp:['group','grup'],min:['minstock','stockmin','minimumstock','min'],open:['stokawal','stockawal','openingstock','stocksaatini','stok'],store:['store','gudang','lokasi'],bin:['binlock','binlocation','bin','rak']};
var ALIAS_DIV={div:['divisi','devisi','departemen','bagian'],name:['nama','namauser','user','pic','namapic'],wa:['nowa','nomorwa','wa','whatsapp','nohp','hp','telepon','notelp'],note:['keterangan','catatan']};
var CFG={
 datang:{key:'rows',blank:blank,alias:ALIAS_DTG,info:infoDtg,
  fix:function(r,o){postFix(r,o);},
  cols:[['gr','No. GR','text','w1 mono'],['code','Material Code','text','w2 mono'],['name','Item Name','text','w3'],['TYPE','Item Type'],['po','No. PO','text','w4 mono'],['qtyPo','Qty PO','number','w5'],['qty','Qty Datang','number','w5'],['date','Tgl Datang','date','w6'],['do','No DO','text','w7 mono'],['taken','Sudah Diambil','sel'],['by','Diambil Oleh','text','w8'],['takenDate','Tgl Pengambilan','date','w6'],['sjk','No SJK','text','w9 mono'],['mt','No MT','text','w4 mono'],['gt','No GT','text','w4 mono'],['to','No TO','text','w4 mono'],['ti','No TI','text','w4 mono'],['gi','No GI','text','w4 mono'],['note','Keterangan','text','w11'],['div','Divisi PR','text','w8'],['SISA','Sisa PO','','r'],['STATUS','Status']],
  filters:[['all','Semua baris'],['belumgr','Belum GR'],['notaken','Belum diambil'],['taken','Sudah diambil'],['stok','Di stok (sudah GR, belum diambil)'],['parsial','PO parsial'],['bad','Perlu dicek']],
  tiles:[['Baris kedatangan','all'],['Belum GR','belumgr'],['Belum diambil','notaken'],['Sudah diambil','taken'],['Perlu dicek','bad']]},
 po:{key:'po',blank:blankPo,alias:ALIAS_PO,info:infoPo,
  fix:function(r){fixPo(r);},
  cols:[['pr','No. PR','text','w4 mono'],['PR_PT','PT'],['prDate','PR Date','date','w6'],['po','No. PO','text','w4 mono'],['date','PO Date','date','w6'],['supplier','Supplier','text','w3'],['div','Divisi PR','text','w8'],['code','Material Code','text','w2 mono'],['name','Item Name','text','w3'],['unit','Satuan','text','w5'],['qtyPr','Qty PR','number','w5'],['qty','Qty PO','number','w5'],['note','Keterangan','text','w11'],['TYPE','Item Type'],['DATANG','Qty Datang','','r'],['GRQ','Sudah GR','','r'],['SISA','Sisa','','r'],['STATUS','Status']],
  filters:[['all','Semua baris'],['ptmnm','PT MNM'],['ptgpa','PT GPA'],['nopo','PR belum jadi PO'],['belumgr','Belum GR'],['parsial','Parsial'],['selesai','Selesai'],['bad','Perlu dicek']],
  tiles:[['Baris PR/PO','all'],['PT MNM','ptmnm'],['PT GPA','ptgpa'],['PR belum jadi PO','nopo'],['Belum GR','belumgr'],['Parsial','parsial'],['Selesai','selesai']]},
 mat:{key:'mat',blank:blankMat,alias:ALIAS_MAT,info:infoMat,
  fix:function(r){fixMat(r);},
  cols:[['code','Material Code Yonyou','text','w2 mono'],['acc','Material Code Accurate','text','w2 mono'],['name','Item Name','text','w3'],['unit','Satuan','text','w5'],['cat','Category','text','w8'],['use','Kegunaan','text','w7'],['grp','Group','text','w8'],['min','Min Stock','number','w5'],['open','Stok Awal','number','w5'],['store','Store','text','w8'],['bin','Bin Lock','text','w10'],['TYPE','Jenis'],['STOK','Stok','','r'],['STATUS','Status']],
  filters:[['all','Semua material'],['need','Need Order'],['aman','Aman'],['noacc','Belum ada kode Accurate'],['bad','Perlu dicek']],
  tiles:[['Total material','all'],['Need Order','need'],['Aman','aman'],['Belum kode Accurate','noacc'],['Perlu dicek','bad']]},
 div:{key:'div',kf:'div',blank:blankDiv,alias:ALIAS_DIV,info:infoDiv,fix:function(){},
  cols:[['div','Divisi','text','w8'],['name','Nama User / PIC','text','w3'],['wa','No. WA','text','w9 mono'],['note','Keterangan','text','w11'],['WAN','Format WA','','r'],['STATUS','Status']],
  filters:[['all','Semua user'],['nowa','Belum ada nomor WA'],['bad','Perlu dicek']],
  tiles:[['Total user','all'],['Belum ada nomor WA','nowa'],['Perlu dicek','bad']]}
};
var LISTS={cat:'dlCat',use:'dlUse',grp:'dlGrp',store:'dlStore'};
function isComp(c){return !c[2];}

/* ---------- render grid ---------- */
function rowHTML(cfg,r,inf){
  var tds=cfg.cols.map(function(c){var f=c[0];
    if(isComp(c))return '<td class="c'+(c[3]==='r'?' r':'')+'" data-c="'+f+'">'+(inf.cells[f]||'')+'</td>';
    if(c[2]==='sel')return '<td><select class="w10" data-id="'+r.id+'" data-f="'+f+'"><option'+(r[f]!=='YA'?' selected':'')+'>TIDAK</option><option'+(r[f]==='YA'?' selected':'')+'>YA</option></select></td>';
    var list=(f==='code'&&ui.view!=='mat')?' list="dlCodes"':(f==='po'?' list="dlPo"':(f==='div'&&ui.view!=='div'?' list="dlDiv"':(ui.view==='mat'&&LISTS[f]?' list="'+LISTS[f]+'"':'')));
    return '<td><input class="'+c[3]+'" type="'+c[2]+'" data-id="'+r.id+'" data-f="'+f+'" value="'+esc(r[f])+'"'+list+(c[2]==='number'?' min="0" step="any"':'')+'></td>';}).join('');
  return '<tr id="tr-'+r.id+'"'+(inf.e.length?' class="hasbad"':'')+'>'+tds+'<td class="act"><button class="btn sm sec" data-act="dup" data-id="'+r.id+'">Duplikat</button> <button class="btn sm danger" data-act="del" data-id="'+r.id+'">Hapus</button></td></tr>';}
function computeAll(){var cfg=CFG[ui.view],c=ctx(),counts={all:0},infos=[];
  S[cfg.key].forEach(function(r){var inf=cfg.info(r,c);counts.all++;inf.fl.forEach(function(f){counts[f]=(counts[f]||0)+1;});infos.push(inf);});
  return {cfg:cfg,counts:counts,infos:infos};}
function paintTiles(A){var el=document.getElementById('tiles');if(!el)return;el.innerHTML=A.cfg.tiles.map(function(t){return '<div class="tile"><b>'+fmt(A.counts[t[1]]||0)+'</b><span>'+t[0]+'</span></div>';}).join('');}
function opt(v){return '<option value="'+esc(v)+'"></option>';}
function paintLists(){
  var codes={},pos={},grs={},dos={},cat={},use={},grp={},store={},h1='',h2='',h3='',h4='',h5='',h6='',h7='',h8='',n=0;
  S.mat.concat(S.po,S.rows).forEach(function(r){var c=T(r.code);if(c&&!codes[c]&&n<4000){codes[c]=1;n++;h1+='<option value="'+esc(c)+'">'+esc(r.name)+'</option>';}});
  S.po.concat(S.rows).forEach(function(r){if(r.po&&!pos[r.po]){pos[r.po]=1;h2+=opt(r.po);}});
  S.rows.forEach(function(r){if(r.gr&&!grs[r.gr]){grs[r.gr]=1;h3+=opt(r.gr);}if(r.do&&!dos[r.do]){dos[r.do]=1;h4+=opt(r.do);}});
  var h9='',h10='',dv={},ds={};S.div.forEach(function(x){if(T(x.div)&&!dv[x.div]){dv[x.div]=1;h9+=opt(x.div);}});S.rows.forEach(function(r){if(r.sub&&r.do&&!ds[r.do]){ds[r.do]=1;h10+=opt(r.do);}});
  S.mat.forEach(function(m){if(T(m.cat)&&!cat[m.cat]){cat[m.cat]=1;h5+=opt(m.cat);}if(T(m.use)&&!use[m.use]){use[m.use]=1;h6+=opt(m.use);}if(T(m.grp)&&!grp[m.grp]){grp[m.grp]=1;h7+=opt(m.grp);}if(T(m.store)&&!store[m.store]){store[m.store]=1;h8+=opt(m.store);}});
  [['dlCodes',h1],['dlPo',h2],['dlGr',h3],['dlDo',h4],['dlCat',h5],['dlUse',h6],['dlGrp',h7],['dlStore',h8],['dlDiv',h9],['dlDoSub',h10]].forEach(function(x){var el=document.getElementById(x[0]);if(el)el.innerHTML=x[1];});}
var DLS='<datalist id="dlCodes"></datalist><datalist id="dlPo"></datalist><datalist id="dlGr"></datalist><datalist id="dlDo"></datalist><datalist id="dlCat"></datalist><datalist id="dlUse"></datalist><datalist id="dlGrp"></datalist><datalist id="dlStore"></datalist><datalist id="dlDiv"></datalist><datalist id="dlDoSub"></datalist>';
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
  (v==='datang'?'<div class="l"><input id="grsel" list="dlDoSub" style="width:220px" placeholder="No. DO yang sudah disubmit"><button class="btn sec" data-act="grdo">Cetak GRRN</button><button class="btn sec" data-act="wainfo">Kirim info WA</button></div>':'')+'</div>'+
  '<p class="hint" style="margin:0 0 8px">'+HINT[v]+'</p>'+
  '<div class="gridwrap"><table class="sheetgrid"><thead><tr>'+cfg.cols.map(function(c){return '<th>'+c[1]+'</th>';}).join('')+'<th></th></tr></thead><tbody id="tb"></tbody></table></div>'+
  '<div class="hint" id="cnt" style="margin-top:8px"></div>'+DLS;}

/* ---------- edit sel ---------- */
function gridInput(el){var cfg=CFG[ui.view],id=el.dataset.id,f=el.dataset.f;var r=S[cfg.key].find(function(x){return x.id===id;});if(!r)return;
  r[f]=el.value;
  if(ui.view==='datang'){
    if(f==='po'||f==='code')postFix(r,{q:true,s:true});
    if(f==='taken'){if(el.value==='YA'&&!r.takenDate)r.takenDate=today();if(el.value==='TIDAK'){r.by='';r.takenDate='';}}
  }else if(f==='code')cfg.fix(r,{});
  syncRow(r);save();updateRow(id);}

/* ---------- paste ke grid ---------- */
function parseTSV(t){var rows=[],row=[],cur='',q=false;
  for(var i=0;i<t.length;i++){var c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
    else if(c==='"'&&cur===''){q=true;}
    else if(c==='\t'){row.push(cur);cur='';}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur='';}
    else cur+=c;}
  if(cur!==''||row.length){row.push(cur);rows.push(row);}
  while(rows.length&&rows[rows.length-1].every(function(x){return x==='';}))rows.pop();
  return rows;}
function doPaste(t,txt){var cfg=CFG[ui.view],m=parseTSV(txt);if(!m.length)return;
  var h=(m.length>1||m[0].length>3)?findHeader(m,cfg.alias):null;
  if(h){var res=importMatrix(ui.view,m,h);ui.msg=res.msg;ui.f[ui.view]='all';ui.q[ui.view]='';render();return;}
  var rows=S[cfg.key],si=rows.findIndex(function(r){return r.id===t.dataset.id;}),sc=cfg.cols.findIndex(function(c){return c[0]===t.dataset.f;});
  if(si<0||sc<0)return;
  var touched=[],hasTaken=false,last=rows.length?rows[rows.length-1].date:today();
  m.forEach(function(line,i){var r=rows[si+i];
    if(!r){r=cfg.blank(ui.view==='datang'?{date:last||today()}:{});rows.push(r);}
    line.forEach(function(v,j){var col=cfg.cols[sc+j];if(!col||isComp(col))return;
      var nv=normField(col[0],v);if(col[0]==='taken'){hasTaken=true;if(nv==='')nv='TIDAK';}
      r[col[0]]=nv;});
    touched.push(r);});
  touched.forEach(function(r){cfg.fix(r,{q:true,s:!hasTaken});});
  ui.f[ui.view]='all';ui.q[ui.view]='';
  ui.msg={t:'ok',x:'Tempel selesai: '+touched.length+' baris, mulai dari kolom '+cfg.cols[sc][1]+'.'};
  save();render();
  var el=document.querySelector('#tr-'+t.dataset.id+' [data-f="'+t.dataset.f+'"]');if(el){el.focus();el.scrollIntoView({block:'nearest',inline:'nearest'});}}

/* ---------- import (upload & tempel dengan judul) ---------- */
function norm(h){return T(h).toLowerCase().replace(/[^a-z0-9]/g,'');}
function findHeader(m,alias){var best=null;
  for(var i=0;i<Math.min(m.length,15);i++){var map={},sc=0;
    (m[i]||[]).forEach(function(h,j){var n=norm(h);if(!n)return;for(var f in alias){if(map[f]===undefined&&alias[f].indexOf(n)>=0){map[f]=j;sc++;break;}}});
    if(sc>=3&&(!best||sc>best.sc))best={row:i,map:map,sc:sc};}
  return best;}
function matchPo(x,o){if(x.code!==o.code)return false;
  if(o.po)return (x.po===o.po&&(!o.pr||!x.pr||x.pr===o.pr))||(!x.po&&!!o.pr&&x.pr===o.pr);
  return !!o.pr&&x.pr===o.pr;}
function matchDtg(x,o){if(x.code!==o.code)return false;if(!(o.gr||o.do||o.po))return false;
  return T(x.do)===T(o.do)&&T(x.po)===T(o.po)&&(!T(x.gr)||!o.gr||T(x.gr)===o.gr);}
function matchMat(x,o){return T(x.code)===o.code;}
function matchDiv(x,o){return T(x.div)===o.div&&T(x.name)===T(o.name);}
function importMatrix(kind,m,h){
  var cfg=CFG[kind],rows=S[cfg.key],add=0,upd=0,same=0,skip=0,touched=[],kf=cfg.kf||'code';
  var mt={po:matchPo,datang:matchDtg,mat:matchMat,div:matchDiv}[kind];
  for(var i=h.row+1;i<m.length;i++){var raw=m[i]||[],o={},any=false;
    for(var f in h.map){var v=normField(f,raw[h.map[f]]);if(v!==''){o[f]=v;any=true;}}
    if(!any)continue;
    if(!o[kf]){skip++;continue;}
    var e=rows.find(function(x){return mt(x,o);});
    if(e){var ch=false;for(var k in o){if(String(e[k])!==o[k]){e[k]=o[k];ch=true;}}if(ch){upd++;touched.push(e);}else same++;}
    else{var nr=cfg.blank(o);rows.push(nr);add++;touched.push(nr);}}
  touched.forEach(function(r){cfg.fix(r,{q:true,s:!h.map.taken});});
  if(kind==='po'){var pm=poMap();S.rows.forEach(function(r){var k=kk(r.po,r.code);if(!k)return;var q=pm[k];if(q>0)r.qtyPo=String(q);if(!T(r.name))r.name=nameFor(r.code,r);if(!T(r.div)){var dv=poDiv(r.po,r.code);if(dv)r.div=dv;}});}
  save();
  return {msg:{t:'ok',x:'Selesai: '+add+' baris baru, '+upd+' diperbarui, '+same+' tidak berubah'+(skip?', '+skip+' dilewati karena '+(kf==='code'?'Material Code':'Divisi')+' kosong':'')+'.'}};}
function readFile(kind,file){
  if(typeof XLSX==='undefined'){ui.msg={t:'err',x:'Pustaka pembaca Excel gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.'};render();return;}
  var fr=new FileReader();
  fr.onload=function(){
    try{var wb=XLSX.read(new Uint8Array(fr.result),{type:'array',cellDates:true}),alias=CFG[kind].alias,best=null;
      wb.SheetNames.forEach(function(n){var m=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}),h=findHeader(m,alias);if(h&&(!best||h.sc>best.h.sc))best={m:m,h:h};});
      if(!best)ui.msg={t:'err',x:'Judul kolom tidak dikenali di file "'+file.name+'". Contoh judul yang dibutuhkan: '+({po:'No. PO, Material Code, Item Name, Qty PO.',datang:'No. GR, Material Code, Item Name, No. PO, Qty Datang.',mat:'Material Code Yonyou, Item Name, Category, Min Stock.',div:'Divisi, Nama, No. WA.'})[kind]};
      else{var res=importMatrix(kind,best.m,best.h);ui.msg=res.msg;ui.msg.x=file.name+'. '+ui.msg.x;ui.f[kind]='all';ui.q[kind]='';}
    }catch(e){ui.msg={t:'err',x:'File tidak bisa dibaca. Pastikan formatnya .xlsx, .xls atau .csv.'};}
    render();};
  fr.readAsArrayBuffer(file);}

/* ---------- form: Data Kedatangan (per nomor DO) ---------- */
var DTG_ORDER=['code','name','po','div','qty','note'];
function emptyDtg(){return {code:'',name:'',po:'',div:'',qty:'',note:''};}
function newDtg(){ui.form={t:'dtg',h:{do:'',date:today()},lines:[emptyDtg(),emptyDtg(),emptyDtg()],err:[]};render();}
function dtgLineHTML(i,l){function inp(f,cls,ex){return '<td><input class="'+cls+'" data-fl="'+i+'" data-ff="'+f+'" value="'+esc(l[f])+'"'+(ex||'')+'></td>';}
  return '<tr id="fl-'+i+'"><td class="c r">'+(i+1)+'</td>'+inp('code','w2 mono',' list="dlCodes"')+inp('name','w3')+'<td class="c" data-x="type"></td>'+inp('po','w4 mono',' list="dlPo"')+'<td class="c r" data-x="po"></td><td class="c r" data-x="sisa"></td>'+inp('div','w8',' list="dlDiv"')+
  '<td><input class="w5" type="number" min="0" step="any" data-fl="'+i+'" data-ff="qty" value="'+esc(l.qty)+'"></td>'+inp('note','w11')+
  '<td class="act"><button class="btn sm danger" data-act="delline" data-i="'+i+'">Hapus</button></td></tr>';}
function vFormDtg(){var f=ui.form,h=f.h;
  return '<div class="panel"><h2>Data Kedatangan</h2><p class="hint" style="margin-top:0">Isi nomor DO, lalu semua baris barang dalam DO tersebut. No. PO diisi per baris karena satu DO bisa berisi beberapa PO. Semua barang yang datang siap diambil dan dicatat saat eksekusi Data Pengeluaran.</p>'+
  '<div class="grid">'+field('No. DO','<input data-fh="do" list="dlDo" value="'+esc(h.do)+'">')+field('Tgl datang','<input type="date" data-fh="date" value="'+esc(h.date)+'">')+'</div>'+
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
  lines.forEach(function(l,i){var n='Baris '+(i+1)+': ',t=typeOf(l.code),code=T(l.code);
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
  save();ui.form=null;ui.f.datang='all';ui.q.datang='';
  ui.msg={t:'ok',x:'Penerimaan DO '+T(h.do)+' disubmit: '+lines.length+' baris dicatat dan siap diambil'+(stubs?'. '+stubs+' item baru ditambahkan ke Database Material, lengkapi datanya di sana.':'.'),
    acts:[{l:'Cetak GRRN',act:'grdo',v:T(h.do)},{l:'Kirim info WA ke divisi',act:'wainfo',v:T(h.do)}]};
  render();}

/* ---------- Stock Material ---------- */
function vStok(){
  var svc=S.rows.filter(function(r){var t=typeOf(r.code);return t&&!t.stock;});
  return '<div class="tiles" id="stiles"></div>'+msgHTML()+
  '<div class="panel"><div class="bar"><h2 style="margin:0">Stock Material</h2><div class="l"><input id="sq" style="width:220px" placeholder="Cari kode, nama, group, store" value="'+esc(ui.sq)+'"><select id="sf" style="width:auto"><option value="all">Semua status</option><option value="need"'+(ui.sf==='need'?' selected':'')+'>Need Order</option><option value="aman"'+(ui.sf==='aman'?' selected':'')+'>Aman</option></select></div></div>'+
  '<p class="hint" style="margin-top:0">Stok = Stok Awal (dari Database Material) + penerimaan inventory (1xxxxx) dan capex (3xxxxx) yang sudah ber-GR, dikurangi pengeluaran BPPB. Data material dari Database Material. Status Need Order saat stok sama dengan atau di bawah Min Stock.</p>'+
  '<div class="scroll"><table><thead><tr><th>Material Code Yonyou</th><th>Material Code Accurate</th><th>Item Name</th><th>Category</th><th>Kegunaan</th><th>Group</th><th class="n">Min Stock</th><th>Store</th><th>Bin Lock</th><th class="n">Stok Awal</th><th class="n">Masuk</th><th class="n">Keluar</th><th class="n">Stok</th><th>Status</th></tr></thead><tbody id="sb"></tbody></table></div></div>'+
  '<div class="panel"><h2>Servis (distribusi langsung)</h2><div class="scroll"><table><thead><tr><th>Tgl datang</th><th>No. GR</th><th>Item</th><th class="n">Qty</th><th>Diserahkan ke</th><th>Tgl</th><th>No SJK</th></tr></thead><tbody>'+
  (svc.length?svc.slice(-300).map(function(r){return '<tr><td>'+fdate(r.date)+'</td><td class="mono">'+esc(r.gr)+'</td><td>'+esc(r.code)+' '+esc(r.name)+'</td><td class="n">'+fmt(r.qty)+'</td><td>'+esc(r.by)+'</td><td>'+fdate(r.takenDate)+'</td><td class="mono">'+esc(r.sjk)+'</td></tr>';}).join(''):'<tr><td colspan="7" class="empty">Belum ada servis.</td></tr>')+'</tbody></table></div></div>';}
function paintStock(){var all=stockList(),q=T(ui.sq).toLowerCase(),need=0,aman=0;
  all.forEach(function(x){if(x.need)need++;else aman++;});
  var list=all.filter(function(x){var m=x.m||{};var txt=[x.code,m.acc,x.name,m.cat,m.use,m.grp,m.store,m.bin].join(' ').toLowerCase();return (!q||txt.indexOf(q)>=0)&&(ui.sf==='all'||(ui.sf==='need'?x.need:!x.need));});
  list.sort(function(a,b){return (b.need-a.need)||(a.code<b.code?-1:1);});
  document.getElementById('sb').innerHTML=list.length?list.map(function(x){var m=x.m||{};
    return '<tr><td class="mono">'+esc(x.code)+(x.m?'':' '+pl('Belum di DB','t2'))+'</td><td class="mono">'+esc(m.acc)+'</td><td>'+esc(x.name)+'</td><td>'+esc(m.cat)+'</td><td>'+esc(m.use)+'</td><td>'+esc(m.grp)+'</td><td class="n">'+(x.m?fmt(x.min):'')+'</td><td>'+esc(m.store)+'</td><td>'+esc(m.bin)+'</td><td class="n">'+fmt(x.open)+'</td><td class="n">'+fmt(x.in)+'</td><td class="n">'+fmt(x.out)+'</td><td class="n"><b>'+fmt(x.stock)+'</b> '+esc(m.unit)+'</td><td>'+(x.need?pl('NEED ORDER','bad'):pl('AMAN','ok'))+'</td></tr>';}).join(''):'<tr><td colspan="14" class="empty">Belum ada data stok. Submit Data Kedatangan untuk inventory atau capex, atau isi Database Material.</td></tr>';
  document.getElementById('stiles').innerHTML='<div class="tile"><b>'+all.length+'</b><span>Item stok</span></div><div class="tile"><b>'+need+'</b><span>Need Order</span></div><div class="tile"><b>'+aman+'</b><span>Aman</span></div>';}

/* ---------- Data Pengeluaran: BPPB dan SJK ---------- */
var BPPB_ORDER=['code','qty','note'];
function newBppb(){ui.form={t:'bppb',h:{no:'',date:today(),by:'',dept:'',purpose:'',dest:'',vehicle:'',driver:'',sjk:'',mt:'',gt:'',to:'',ti:'',gi:''},lines:[{code:'',qty:'',note:''},{code:'',qty:'',note:''}],err:[]};render();}
function bppbLineHTML(i,l){return '<tr id="fl-'+i+'"><td class="c r">'+(i+1)+'</td><td><input class="w2 mono" data-fl="'+i+'" data-ff="code" list="dlCodes" value="'+esc(l.code)+'"></td><td class="c" data-x="name" style="min-width:220px"></td><td class="c" data-x="unit"></td><td class="c" data-x="loc"></td><td class="c r" data-x="avail"></td>'+
  '<td><input class="w5" type="number" min="0" step="any" data-fl="'+i+'" data-ff="qty" value="'+esc(l.qty)+'"></td><td><input class="w11" data-fl="'+i+'" data-ff="note" value="'+esc(l.note)+'"></td><td class="act"><button class="btn sm danger" data-act="delline" data-i="'+i+'">Hapus</button></td></tr>';}
function vFormBppb(){var f=ui.form,h=f.h;
  function hi(k,t){return '<input '+(t?'type="'+t+'" ':'')+(k==='dept'?'list="dlDiv" ':'')+'data-fh="'+k+'" value="'+esc(h[k])+'">';}
  return '<div class="panel"><h2>Data Pengeluaran (BPPB)</h2><p class="hint" style="margin-top:0">Satu nomor BPPB bisa berisi beberapa material. Stok baru berkurang saat barang dikeluarkan dan SJK terbit.</p>'+
  '<div class="grid">'+field('No. BPPB (kosong = otomatis)',hi('no'))+field('Tanggal',hi('date','date'))+field('Pemohon / diambil oleh',hi('by'))+field('Departemen / divisi',hi('dept'))+field('Keperluan',hi('purpose'))+field('Tujuan pengiriman (SJK)',hi('dest'))+field('Kendaraan / no. polisi',hi('vehicle'))+field('Pengemudi',hi('driver'))+field('No. SJK (kosong = otomatis)',hi('sjk'))+'</div>'+
  '<h3 style="margin-top:14px">Referensi dokumen lain (opsional)</h3><div class="grid">'+field('No. MT',hi('mt'))+field('No. GT',hi('gt'))+field('No. TO',hi('to'))+field('No. TI',hi('ti'))+field('No. GI',hi('gi'))+'</div>'+
  '<h3 style="margin-top:14px">Daftar material</h3><div class="gridwrap auto"><table class="sheetgrid"><thead><tr><th>No</th><th>Material Code Yonyou</th><th>Item Name</th><th>Satuan</th><th>Store / Bin</th><th>Stok tersedia</th><th>Qty keluar</th><th>Keterangan</th><th></th></tr></thead><tbody id="fl">'+f.lines.map(function(l,i){return bppbLineHTML(i,l);}).join('')+'</tbody></table></div>'+
  '<div class="bar" style="margin-top:10px"><div class="l"><button class="btn sec sm" data-act="addline">+ Tambah material</button><span class="hint">Tempel dari Excel: urutan Material Code, Qty keluar, Keterangan.</span></div></div>'+
  (f.err.length?'<ul class="errors">'+f.err.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>':'')+
  '<div class="bar"><span></span><div class="l"><button class="btn sec" data-act="cancelform">Batal</button><button class="btn" data-act="submitbppb">Simpan BPPB</button></div></div></div>'+DLS;}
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
  if(T(h.no)&&S.bppbs.some(function(b){return b.no===T(h.no);}))e.push('No. BPPB '+T(h.no)+' sudah ada.');
  lines.forEach(function(l,i){var n='Baris '+(i+1)+': ',code=T(l.code);
    if(!code)e.push(n+'Material Code kosong.');
    else if(!typeOf(code))e.push(n+'kode tidak valid.');
    else if(!inStk(code)){var srvAv=S.rows.filter(function(r){return T(r.code)===code&&r.taken!=='YA';}).reduce(function(a,r){return a+((+r.qty||0)-(+r.outQty||0));},0);if((+l.qty||0)>srvAv)e.push(n+'qty servis siap ambil tidak cukup, tersedia '+fmt(srvAv)+'.');}
    if(!(+l.qty>0))e.push(n+'Qty keluar harus lebih dari 0.');
    else if(inStk(code)){used[code]=(used[code]||0)+(+l.qty);var s=sm[code],av=s?(s.open||0)+s.in-s.out:0;if(used[code]>av)e.push(n+'stok tidak cukup, tersedia '+fmt(av)+', diminta '+fmt(used[code])+'.');}
    else{used[code]=(used[code]||0)+(+l.qty);var srvAv=S.rows.filter(function(r){return T(r.code)===code&&r.taken!=='YA';}).reduce(function(a,r){return a+((+r.qty||0)-(+r.outQty||0));},0);if(used[code]>srvAv)e.push(n+'qty servis siap ambil tidak cukup, tersedia '+fmt(srvAv)+', diminta '+fmt(used[code])+'.');}});
  if(e.length){f.err=e;render();return;}
  var b={id:uid(),no:T(h.no)||nextNo('BPPB US',h.date),date:h.date,by:T(h.by),dept:T(h.dept),purpose:T(h.purpose),dest:T(h.dest),vehicle:T(h.vehicle),driver:T(h.driver),sjkNo:T(h.sjk),
    refs:{mt:T(h.mt),gt:T(h.gt),to:T(h.to),ti:T(h.ti),gi:T(h.gi)},status:'Diminta',sjk:null,issued:'',
    lines:lines.map(function(l){return {code:T(l.code),qty:+l.qty,note:T(l.note)};})};
  S.bppbs.unshift(b);save();ui.form=null;
  ui.msg={t:'ok',x:'BPPB '+b.no+' tersimpan dengan '+b.lines.length+' material. Klik "Keluarkan & terbitkan SJK" saat barang diserahkan.'};render();}
function issueBppb(id){var b=S.bppbs.find(function(x){return x.id===id;});if(!b||b.status!=='Diminta')return;
  var sm=stockMap(),e=[],used={};
  b.lines.forEach(function(l){var c=T(l.code);used[c]=(used[c]||0)+(+l.qty);
    if(inStk(c)){var s=sm[c],av=s?(s.open||0)+s.in-s.out:0;if(used[c]>av)e.push(c+' '+nameFor(c)+': stok tersedia '+fmt(av)+', diminta '+fmt(used[c])+'.');}
    else{var srvAv=S.rows.filter(function(r){return T(r.code)===c&&r.taken!=='YA';}).reduce(function(a,r){return a+((+r.qty||0)-(+r.outQty||0));},0);if(used[c]>srvAv)e.push(c+' '+nameFor(c)+': tersedia '+fmt(srvAv)+', diminta '+fmt(used[c])+'.');}});
  if(e.length){ui.msg={t:'err',x:'Stok / barang tidak cukup. '+e.join(' ')};render();return;}
  b.status='Dikeluarkan';b.issued=today();b.sjk={no:b.sjkNo||nextNo('SJK',b.issued),date:b.issued};
  /* tandai baris kedatangan yang habis diambil (FIFO) */
  b.lines.forEach(function(l){var rem=+l.qty,c=T(l.code);
    S.rows.map(function(r,i){return {r:r,i:i};}).filter(function(x){return T(x.r.code)===c&&(isStock(c)?T(x.r.gr):true)&&x.r.taken!=='YA';})
      .sort(function(a,b2){var da=a.r.date||'',db=b2.r.date||'';return da<db?-1:da>db?1:a.i-b2.i;})
      .forEach(function(x){var r=x.r;if(rem<=0)return;var av=(+r.qty||0)-(+r.outQty||0);if(av<=0)return;var use=Math.min(av,rem);r.outQty=(+r.outQty||0)+use;rem-=use;
        if(r.outQty>=(+r.qty||0)){r.taken='YA';r.bppbId=b.id;r.by=b.by;r.takenDate=b.issued;r.sjk=b.sjk.no;['mt','gt','to','ti','gi'].forEach(function(k){if(b.refs&&b.refs[k])r[k]=b.refs[k];});}});});
  save();ui.msg=null;ui.doc={t:'sjk',id:b.id};render();}
function vAmbil(){
  return msgHTML()+'<div class="bar"><h2 style="margin:0">Data Pengeluaran (BPPB dan SJK)</h2><button class="btn" data-act="newbppb">+ Data Pengeluaran</button></div>'+
  '<div class="panel">'+(S.bppbs.length?'<div class="scroll"><table><thead><tr><th>No. BPPB</th><th>Tanggal</th><th>Pemohon</th><th>Departemen</th><th>Material</th><th>Status</th><th>No. SJK</th><th></th></tr></thead><tbody>'+
  S.bppbs.map(function(b){return '<tr><td class="mono">'+esc(b.no)+'</td><td>'+fdate(b.date)+'</td><td>'+esc(b.by)+'</td><td>'+esc(b.dept)+'</td><td>'+b.lines.map(function(l){return '<div>'+esc(nameFor(l.code)||l.code)+' · '+fmt(l.qty)+' '+esc(unitOf(l.code))+'</div>';}).join('')+'</td><td>'+(b.status==='Diminta'?pl('Menunggu pengeluaran','t3'):pl('Dikeluarkan','ok'))+(b.kind==='servis'?' '+pl('Servis, tanpa stok','t2'):'')+'</td><td class="mono">'+esc(b.sjk?b.sjk.no:'')+'</td>'+
    '<td style="white-space:nowrap"><button class="btn sm sec" data-act="doc" data-t="bppb" data-id="'+b.id+'">Form BPPB</button> '+(b.status==='Diminta'?'<button class="btn sm" data-act="issue" data-id="'+b.id+'">Keluarkan &amp; terbitkan SJK</button> <button class="btn sm danger" data-act="cancelbppb" data-id="'+b.id+'">Batalkan</button>':'<button class="btn sm sec" data-act="doc" data-t="sjk" data-id="'+b.id+'">Form SJK</button>')+'</td></tr>';}).join('')+'</tbody></table></div>':'<div class="empty">Belum ada pengeluaran. Klik "+ Data Pengeluaran" untuk membuat BPPB.</div>')+'</div>';}

/* ---------- dokumen cetak ---------- */
function sheetHead(t){return '<div class="co"><b>'+esc(S.settings.company)+'</b><br>'+esc(APP)+'</div><h1>'+t+'</h1>';}
function meta(rows){return '<div class="meta">'+rows.map(function(r){return '<div><b>'+r[0]+'</b><span>: '+esc(r[1])+'</span></div>';}).join('')+'</div>';}
function sign(n){return '<div class="sign">'+n.map(function(x){return '<div><span>'+x+'</span></div>';}).join('')+'</div>';}
function vDoc(){var d=ui.doc,body='';
  var back='<div class="bar noprint"><button class="btn sec" data-act="closedoc">Kembali</button>'+(EMBED?'<span class="hint">Untuk mencetak, buka versi file HTML aplikasi ini di browser, lalu pilih Cetak.</span>':'<button class="btn" onclick="window.print()">Cetak</button>')+'</div>';
  if(d.t==='gr'){var rows=S.rows.filter(function(r){return r.sub&&T(r.do)===d.do;});var g=groups();
    body=sheetHead('Goods Receipt Report Note (GRRN)')+meta([['No. DO',d.do],['Tgl datang',fdate(rows[0]&&rows[0].date)],['No. PO',uniq(rows.map(function(r){return T(r.po);})).join(', ')||'-'],['No. GR',uniq(rows.map(function(r){return T(r.gr);})).join(', ')||'-'],['Divisi PR',uniq(rows.map(function(r){return T(r.div);})).join(', ')||'-']])+
    '<table><thead><tr><th>No</th><th>No. GR</th><th>Kode</th><th>Deskripsi</th><th>Jenis</th><th>No. PO</th><th>Qty PO</th><th>Qty datang</th><th>Sisa PO</th><th>Divisi PR</th><th>Keterangan</th></tr></thead><tbody>'+
    rows.map(function(r,i){var t=typeOf(r.code)||{k:'',stock:true};var k=kk(r.po,r.code),gp=k?g[k]:null;return '<tr><td>'+(i+1)+'</td><td>'+esc(r.gr)+'</td><td>'+esc(r.code)+'</td><td>'+esc(r.name)+'</td><td>'+t.k+'</td><td>'+esc(r.po)+'</td><td align="right">'+(gp&&gp.po?fmt(gp.po):'')+'</td><td align="right"><b>'+fmt(r.qty)+' '+esc(unitOf(r.code))+'</b></td><td align="right">'+(gp&&gp.po?fmt(Math.max(0,gp.po-gp.tot)):'')+'</td><td>'+esc(r.div)+'</td><td>'+(t.stock?'Masuk stok':(r.taken==='YA'&&T(r.by)?'Diserahkan ke '+esc(r.by):'Siap diambil'))+(r.note?'<br>'+esc(r.note):'')+'</td></tr>';}).join('')+'</tbody></table>'+
    sign(['Penerima Gudang','Pengirim / Driver','Diketahui Kepala Gudang']);}
  else{var b=S.bppbs.find(function(x){return x.id===d.id;});
    var tb='<table><thead><tr><th>No</th><th>Material Code</th><th>Deskripsi</th><th>Satuan</th><th>Lokasi</th><th>Qty</th><th>Keterangan</th></tr></thead><tbody>'+b.lines.map(function(l,i){var m=matOf(l.code)||{};return '<tr><td>'+(i+1)+'</td><td>'+esc(l.code)+'</td><td>'+esc(nameFor(l.code))+'</td><td>'+esc(unitOf(l.code))+'</td><td>'+esc([m.store,m.bin].filter(T).join(' / '))+'</td><td align="right"><b>'+fmt(l.qty)+'</b></td><td>'+esc(l.note)+'</td></tr>';}).join('')+'</tbody></table>';
    var ref=['mt','gt','to','ti','gi'].filter(function(k){return b.refs&&b.refs[k];}).map(function(k){return k.toUpperCase()+': '+b.refs[k];}).join('   ');
    if(d.t==='bppb')body=sheetHead('Bukti Permintaan &amp; Pengeluaran Barang (BPPB)')+meta([['No. BPPB',b.no],['Tanggal',fdate(b.date)],['Pemohon',b.by],['Departemen / divisi',b.dept||'-'],['Keperluan',b.purpose||'-'],['Status',b.status+(b.sjk?' · '+b.sjk.no:'')]])+tb+(ref?'<p>'+esc(ref)+'</p>':'')+sign(['Pemohon','Disetujui','Petugas Gudang','Penerima Barang']);
    else body=sheetHead('Surat Jalan Keluar (SJK)')+meta([['No. SJK',b.sjk.no],['Tanggal',fdate(b.sjk.date)],['Ref. BPPB',b.no],['Tujuan',b.dest||b.dept||'-'],['Kendaraan',b.vehicle||'-'],['Pengemudi',b.driver||'-']])+tb+(ref?'<p>'+esc(ref)+'</p>':'')+sign(['Dibuat (Gudang)','Pengemudi','Penerima']);}
  return back+'<div class="sheet'+(d.t==='gr'?' wide':'')+'">'+body+'</div>';}

/* ---------- WhatsApp: info barang datang & reminder ---------- */
function recips(d){var k=T(d).toLowerCase();return k?S.div.filter(function(x){return T(x.div).toLowerCase()===k;}):[];}
function daysSince(s){if(!s)return 0;var a=new Date(s+'T00:00:00'),b=new Date(today()+'T00:00:00');return Math.max(0,Math.round((b-a)/86400000));}
function groupBy(arr,fn){var g={},order=[];arr.forEach(function(x){var k=fn(x);if(!(k in g)){g[k]=[];order.push(k);}g[k].push(x);});return order.map(function(k){return {k:k,items:g[k]};});}
function buildInfo(d,rows,doNo){var L=['*INFO BARANG DATANG*','Divisi: '+(d||'-'),'No. DO: '+doNo,'Tgl datang: '+fdate(rows[0].date),'','Barang yang datang:'];
  rows.forEach(function(r,i){L.push((i+1)+'. '+(r.name||nameFor(r.code)||r.code)+' ('+r.code+') - '+fmt(r.qty)+' '+unitOf(r.code)+(T(r.po)?' | PO '+T(r.po):'')+(T(r.gr)?' | GR '+T(r.gr):'')+' | siap diambil');});
  L.push('','Barang sudah tiba di gudang. Mohon untuk segera diambil dengan BPPB. Terima kasih.','_'+APP+'_');return L.join('\n');}
function buildRemind(d,items){var L=['*REMINDER PENGAMBILAN BARANG*','Divisi: '+(d||'-'),'','Barang berikut sudah datang dan belum diambil:'];
  items.forEach(function(x,i){var r=x.r;L.push((i+1)+'. '+(r.name||nameFor(r.code)||r.code)+' ('+r.code+') - sisa '+fmt(x.rem)+' '+unitOf(r.code)+' | DO '+(T(r.do)||'-')+(T(r.gr)?' | GR '+T(r.gr):'')+' | tiba '+fdate(r.date)+' ('+daysSince(r.date)+' hari)');});
  L.push('','Mohon segera diambil ke gudang dengan BPPB. Terima kasih.','_'+APP+'_');return L.join('\n');}
function pendingRows(min){var out=[];S.rows.forEach(function(r){if(!typeOf(r.code)||(isStock(r.code)&&!T(r.gr))||r.taken==='YA')return;var rem=(+r.qty||0)-(+r.outQty||0);if(rem<=0||daysSince(r.date)<min)return;out.push({r:r,rem:rem});});return out;}
function waGroups(){var w=ui.wa;
  if(w.kind==='info'){var rows=S.rows.filter(function(r){return T(r.do)===T(w.do);});if(!rows.length)return [];return groupBy(rows,function(r){return T(r.div);}).map(function(g){return {d:g.k,text:buildInfo(g.k,g.items,w.do)};});}
  var gs=groupBy(pendingRows(+ui.fu||0),function(x){return T(x.r.div);});if(w.div!==undefined)gs=gs.filter(function(g){return g.k===w.div;});
  return gs.map(function(g){return {d:g.k,text:buildRemind(g.k,g.items)};});}
function vWa(){var w=ui.wa,gs=waGroups();
  return '<div class="bar noprint"><button class="btn sec" data-act="closewa">Kembali</button></div><div class="panel"><h2>'+(w.kind==='info'?'Kirim info barang datang, DO '+esc(w.do):'Kirim reminder pengambilan barang')+'</h2><p class="hint" style="margin:0">Pesan dibuat per divisi dan bisa diedit. Tombol Kirim WA membuka WhatsApp dengan pesan sudah terisi. Pesan baru terkirim setelah Bos menekan kirim di WhatsApp. Untuk pesan yang sangat panjang, pakai Salin pesan lalu tempel di WhatsApp.</p></div>'+
  (gs.length?gs.map(function(g,i){var rc=recips(g.d);
    return '<div class="panel"><div class="bar"><b>'+(g.d?esc(g.d):'Tanpa divisi')+'</b></div>'+(rc.length?'':'<div class="msg err">Divisi ini belum ada di Database Divisi. Tambahkan user dan nomor WA di tab Database Divisi, atau pilih kontak sendiri di WhatsApp.</div>')+
    '<textarea id="wt-'+i+'" data-wt="'+i+'" rows="'+Math.min(16,g.text.split('\n').length+1)+'" style="font-family:var(--mono);font-size:12.5px">'+esc(g.text)+'</textarea>'+
    '<div class="bar" style="margin-top:8px"><div class="l">'+rc.map(function(x){var n=waNum(x.wa);return n?'<a class="btn sm" target="_blank" rel="noopener" data-wa="'+i+'" data-n="'+n+'" href="#">Kirim WA ke '+esc(x.name||x.div)+' (+'+n+')</a>':'<span class="pill bad">'+esc(x.name||x.div)+': nomor WA belum diisi</span>';}).join(' ')+
    '<a class="btn sm sec" target="_blank" rel="noopener" data-wa="'+i+'" data-n="" href="#">Pilih kontak di WhatsApp</a><button class="btn sm sec" data-act="copywa" data-i="'+i+'">Salin pesan</button></div></div></div>';}).join(''):'<div class="panel empty">Tidak ada data untuk dikirim.</div>');}
function paintWaLinks(){document.querySelectorAll('a[data-wa]').forEach(function(a){var ta=document.getElementById('wt-'+a.dataset.wa);a.href='https://wa.me/'+a.dataset.n+'?text='+encodeURIComponent(ta?ta.value:'');});}
function vFollow(){var min=+ui.fu||0,items=pendingRows(min),gs=groupBy(items,function(x){return T(x.r.div);}),
  noGr=S.rows.filter(function(r){return isStock(r.code)&&!T(r.gr)&&+r.qty>0;}).length,old7=items.filter(function(x){return daysSince(x.r.date)>=7;}).length;
  return '<div class="tiles"><div class="tile"><b>'+items.length+'</b><span>Baris belum diambil</span></div><div class="tile"><b>'+gs.length+'</b><span>Divisi terkait</span></div><div class="tile"><b>'+old7+'</b><span>Menunggu 7 hari atau lebih</span></div></div>'+msgHTML()+
  '<div class="bar"><div class="l"><h2 style="margin:0">Follow up barang belum diambil</h2><select id="fusel" style="width:auto">'+[[0,'Semua'],[3,'Menunggu 3 hari atau lebih'],[7,'Menunggu 7 hari atau lebih'],[14,'Menunggu 14 hari atau lebih']].map(function(o){return '<option value="'+o[0]+'"'+(min===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></div><button class="btn" data-act="wareminder">Kirim reminder semua divisi</button></div>'+
  '<p class="hint" style="margin-top:0">Hanya inventory dan capex yang sudah ber-GR dan belum diambil.'+(noGr?' '+noGr+' baris belum ber-GR tidak ikut.':'')+'</p>'+
  (gs.length?gs.map(function(g){return '<div class="panel"><div class="bar"><b>'+(g.k?esc(g.k):'Tanpa divisi')+' <span class="hint">('+g.items.length+' baris)</span></b><button class="btn sm" data-act="wareminder" data-div="'+esc(g.k)+'">Kirim reminder WA</button></div><div class="scroll"><table><thead><tr><th>Item</th><th class="n">Sisa</th><th>No. DO</th><th>No. GR</th><th>Tgl datang</th><th class="n">Menunggu</th></tr></thead><tbody>'+
    g.items.map(function(x){var r=x.r,dd=daysSince(r.date);return '<tr><td>'+esc(r.code)+' '+esc(r.name)+'</td><td class="n">'+fmt(x.rem)+' '+esc(unitOf(r.code))+'</td><td class="mono">'+esc(r.do)+'</td><td class="mono">'+esc(r.gr)+'</td><td>'+fdate(r.date)+'</td><td class="n">'+(dd>=7?pl(dd+' hari','bad'):dd+' hari')+'</td></tr>';}).join('')+'</tbody></table></div></div>';}).join(''):'<div class="panel empty">Tidak ada barang yang menunggu pengambilan.</div>');}

/* ---------- render & event ---------- */
var NAV=[['datang','Kedatangan'],['po','PR & PO'],['stok','Stock Material'],['mat','Database Material'],['ambil','Data Pengeluaran'],['follow','Follow Up'],['div','Database Divisi']];
function render(){
  var app=document.getElementById('app'),main;
  if(ui.doc)main=vDoc();
  else if(ui.wa)main=vWa();
  else if(ui.form)main=ui.form.t==='dtg'?vFormDtg():vFormBppb();
  else main=({datang:vGrid,po:vGrid,mat:vGrid,div:vGrid,stok:vStok,ambil:vAmbil,follow:vFollow})[ui.view]();
  var head=(ui.doc||ui.wa)?'':'<div class="top noprint"><h1>'+APP+'</h1><small>'+esc(S.settings.company)+'</small></div>'+
   '<nav class="noprint">'+NAV.map(function(n){return '<button data-act="nav" data-v="'+n[0]+'" class="'+(ui.view===n[0]?'on':'')+'">'+n[1]+'</button>';}).join('')+'</nav>'+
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
    line.forEach(function(v,j){var fld=order[c0+j];if(!fld)return;l[fld]=fld==='qty'?numStr(v):(fld==='code'?normField('code',v):T(v));});
    if(f.t==='dtg'&&l.code){if(!T(l.name))l.name=nameFor(l.code);if(!T(l.div)){var dv=poDiv(l.po,l.code);if(dv)l.div=dv;}}});
  render();}
var app=document.getElementById('app');
app.addEventListener('input',function(e){var t=e.target;
  if(t.id==='q'){ui.q[ui.view]=t.value;clearTimeout(window._qt);window._qt=setTimeout(renderBody,200);return;}
  if(t.id==='sq'){ui.sq=t.value;clearTimeout(window._qt);window._qt=setTimeout(paintStock,150);return;}
  if(t.dataset.wt!==undefined){paintWaLinks();return;}
  if(t.dataset.fh!==undefined&&ui.form){ui.form.h[t.dataset.fh]=t.value;if(ui.form.t==='dtg')refreshDtgAll();return;}
  if(t.dataset.fl!==undefined&&ui.form){var i=+t.dataset.fl,l=ui.form.lines[i],fld=t.dataset.ff;l[fld]=t.value;
    if(ui.form.t==='dtg'){if(fld==='code'&&!T(l.name)){var nm=nameFor(T(l.code));if(nm){l.name=nm;var ni=document.querySelector('[data-fl="'+i+'"][data-ff="name"]');if(ni)ni.value=nm;}}
      if((fld==='code'||fld==='po')&&!T(l.div)){var dv=poDiv(l.po,l.code);if(dv){l.div=dv;var di=document.querySelector('[data-fl="'+i+'"][data-ff="div"]');if(di)di.value=dv;}}refreshDtgLine(i);}
    else refreshBppbLine(i);return;}
  if(t.dataset&&t.dataset.f&&t.closest('#tb'))gridInput(t);});
app.addEventListener('change',function(e){var t=e.target;
  if(t.id==='flt'){ui.f[ui.view]=t.value;renderBody();return;}
  if(t.id==='ptflt'){ui.ptPo=t.value;renderBody();return;}
  if(t.id==='sf'){ui.sf=t.value;paintStock();return;}
  if(t.id==='fusel'){ui.fu=+t.value;render();return;}
  if(t.id&&t.id.indexOf('up-')===0){var file=t.files&&t.files[0];if(file){ui.msg=null;readFile(t.id.slice(3),file);}t.value='';return;}
  if(t.dataset&&t.dataset.f&&t.closest('#tb'))gridInput(t);});
app.addEventListener('paste',function(e){var t=e.target;if(!t.dataset)return;
  var txt=(e.clipboardData||window.clipboardData).getData('text');if(!txt)return;
  var multi=/[\t\r\n]/.test(txt.replace(/[\r\n]+$/,''));
  if(t.dataset.fl!==undefined&&ui.form){if(!multi)return;e.preventDefault();formLinePaste(t,txt);return;}
  if(!t.dataset.f||!t.closest||!t.closest('#tb'))return;
  if(!multi&&t.type!=='date')return;
  e.preventDefault();doPaste(t,txt);});
app.addEventListener('keydown',function(e){if(e.key!=='Enter')return;var t=e.target,tr=t.closest&&t.closest('tr');if(!tr)return;
  var sel=t.dataset.f&&t.closest('#tb')?'[data-f="'+t.dataset.f+'"]':(t.dataset.fl!==undefined?'[data-ff="'+t.dataset.ff+'"]':null);if(!sel)return;
  var nx=tr.nextElementSibling;if(nx){var n=nx.querySelector(sel);if(n){e.preventDefault();n.focus();if(n.select)n.select();}}});
app.addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(!b)return;var a=b.dataset.act,id=b.dataset.id,cfg=CFG[ui.view];
  if(a==='nav'){ui.view=b.dataset.v;ui.doc=null;ui.wa=null;ui.form=null;ui.msg=null;render();window.scrollTo(0,0);}
  else if(a==='closedoc'){ui.doc=null;render();}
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
  else if(a==='closewa'){ui.wa=null;render();}
  else if(a==='wareminder'){ui.wa={kind:'remind'};if(b.dataset.div!==undefined)ui.wa.div=b.dataset.div;render();window.scrollTo(0,0);}
  else if(a==='copywa'){var ta=document.getElementById('wt-'+b.dataset.i);if(ta){var done=function(){b.textContent='Tersalin';setTimeout(function(){if(b.isConnected)b.textContent='Salin pesan';},1500);};
    try{navigator.clipboard.writeText(ta.value).then(done,function(){ta.focus();ta.select();});}catch(x){ta.focus();ta.select();}}}
  else if(a==='doc'){ui.doc={t:b.dataset.t,id:id};render();window.scrollTo(0,0);}
});
S=load();
render();
fbStartSync();
