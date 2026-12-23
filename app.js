'use strict';
const providers=[
{id:'spc',name:'Vĩnh Xuân',code:'SPC',color:'#1855a5',bg:'#e8f0fc',type:'Tra cứu serial',url:'https://spc.com.vn/checkserial',note:'Tra theo serial sản phẩm trên cổng SPC. Không dùng mã phiếu sửa chữa.'},
{id:'dgw',name:'Digiworld',code:'DGW',color:'#ba2453',bg:'#fcecf2',type:'Serial / IMEI',url:'https://ict.digiworld.com.vn/tra-cuu-han-bao-hanh.html',note:'Tra cứu thời hạn bảo hành theo serial hoặc IMEI.'},
{id:'microstar',name:'Viễn Sơn',code:'VS',color:'#177b72',bg:'#e5f5f2',type:'Tra cứu thời hạn bảo hành',url:'https://service.microstar.vn/tracuubaohanh.php',note:'Tra cứu thời hạn bảo hành sản phẩm theo serial.'},
{id:'tlc',name:'Thủy Linh',code:'TLC',color:'#c16916',bg:'#fff0df',type:'Tra cứu sản phẩm',url:'https://www.thuylinh.vn/tracuusanpham/',note:'Dùng serial sản phẩm. Cổng này không tra số phiếu sửa chữa.'},
{id:'mh',name:'Mai Hoàng',code:'MH',color:'#9b303a',bg:'#fbecef',type:'Kiểm tra serial',url:'https://maihoang.com.vn/pages/kiem-tra-serial-bao-hanh',note:'Cổng kiểm tra serial bảo hành của Mai Hoàng.'},
{id:'fpt',name:'Synnex FPT',code:'FPT',color:'#f06b19',bg:'#fff2e5',type:'Xác thực hàng chính hãng',url:'https://synnexfpt.com/bao-hanh/tra-cuu-san-pham-chinh-hang/',note:'Xác thực sản phẩm chính hãng, không đồng nghĩa xác nhận thời hạn bảo hành.'},
{id:'vietson',name:'Viết Sơn',code:'VST',color:'#305ba8',bg:'#e8effe',type:'Tra cứu serial',url:'https://www.vietsontdc.com/index?page=tra-cuu-bao-hanh-Viet-Son',note:'Viết Sơn khác với Viễn Sơn.'},
{id:'qdtek',name:'QD.TEK',code:'QDT',color:'#7346a5',bg:'#f0eafa',type:'Tra cứu bảo hành',url:'https://qdtek.exceltech.vn/vi/warranty?tab=lookup',note:'Chọn số serial và nhập giá trị tìm kiếm.'},
{"id":"asus","name":"ASUS (chính hãng)","code":"ASUS","color":"#234b8e","bg":"#e8f0fc","type":"Tra cứu serial chính hãng","url":"https://www.asus.com/vn/support/warranty-status-inquiry/8/","note":"Nhập S/N và đồng ý chính sách bảo mật trên trang ASUS. Kết quả theo quy định hãng.","group":"brand"},
{"id":"linaco","name":"Linaco","code":"LINA","color":"#245ba5","bg":"#e5effc","type":"Tra cứu serial","url":"https://www.linaco.vn/pages/bao-hanh-moi","note":"Tra cứu thông tin sản phẩm và số ngày bảo hành còn lại."},
{"id":"vinago","name":"Vinago","code":"VNG","color":"#a33843","bg":"#fbecef","type":"Tra cứu serial / mã bảo hành","url":"https://baohanh.vinagoco.vn/","note":"Kiểm tra thời hạn bảo hành và xác thực sản phẩm. Không cần kích hoạt để tra cứu."},
{"id":"songhung","name":"Song Hùng","code":"SH","color":"#236b9a","bg":"#e5f1f9","type":"Tra cứu serial / mã sản phẩm","url":"https://songhung.vn/tra-cuu-bao-hanh","note":"Nhập mã seri hoặc code sản phẩm trên cổng của Song Hùng."},
{"id":"xtrend","name":"XTREND","code":"XT","color":"#b95720","bg":"#fff0e5","type":"Tra cứu serial","url":"https://xtrend.vn/npp/trung-tam-bao-hanh/","note":"Nhập mã serial tại trang Trung tâm bảo hành của XTREND."},
{"id":"minhkhang","name":"Minh Khang Computer","code":"MK","color":"#5559a1","bg":"#eeedff","type":"Tra cứu serial","url":"https://minhkhangcomputer.vn/kiem-tra-bao-hanh/","note":"Đường dẫn do chính sách bảo hành chính thức Minh Khang công bố."},
{"id":"pkcomputer","name":"PKComputer","code":"PK","color":"#197c6b","bg":"#e5f5f0","type":"Tra cứu serial điện tử","url":"https://baohanh.pkcomputer.com.vn/verify","note":"Tra cứu bảo hành qua cổng xác minh công khai của PKComputer.","group":"retail"},
{"id":"kccshop","name":"KCCSHOP","code":"KCC","color":"#b42d42","bg":"#fbe9ee","type":"Tra cứu serial","url":"https://kccshop.vn/tra-cuu-bao-hanh","note":"Nhập S/N sản phẩm tại trang tra cứu KCCSHOP.","group":"retail"},
{"id":"lmc","name":"LMC","code":"LMC","color":"#187c5b","bg":"#e7f5ec","type":"Tra cứu serial điện tử","url":"https://baohanh.maytinhlmc.vn/","note":"Kiểm tra thông tin, hạn bảo hành và tiến trình xử lý tại LMC.","group":"retail"},
{"id":"sstc","name":"SSTC","code":"SSTC","color":"#2861a2","bg":"#e9f1fc","type":"Tra cứu serial","url":"https://baohanh.sstc.com.vn/index","note":"Cổng công bố kiểm tra thời hạn bảo hành theo số seri. Chưa kiểm thử truy cập thực tế.","group":"brand"},
];
const $=id=>document.getElementById(id);
let serial='',selected=[],history=[],saveEnabled=false,toastTimer;
const trialIds=new Set(['tlc','vietson']);
const directTargets=items=>items.filter(p=>automaticIds.has(p.id)||(items.length===1&&trialIds.has(p.id)));
const automaticIds=new Set(['spc','dgw','microstar','linaco','lmc','kccshop','pkcomputer','songhung','minhkhang']);
let autoState=null,autoController=null,lookupSeq=0;
const apiUrl='https://checkbh-api.vercel.app/api/lookup';
const key='thtech_warranty_history_v1',setting='thtech_warranty_save_v1';
try {saveEnabled=localStorage.getItem(setting)==='true';if(saveEnabled){const data=JSON.parse(localStorage.getItem(key)||'[]');history=Array.isArray(data)?data.filter(x=>x&&typeof x.serial==='string'&&providers.some(p=>p.id===x.provider)&&typeof x.id==='string').slice(0,200):[];}} catch{}
$('saveHistory').checked=saveEnabled;
function el(tag,cl,txt){const n=document.createElement(tag);if(cl)n.className=cl;if(txt!==undefined)n.textContent=txt;return n;}
function add(parent,...children){parent.append(...children);return parent;}
function button(txt,cl,fn){const b=el('button',cl,txt);b.type='button';b.addEventListener('click',fn);return b;}
function external(p,txt,cl){const a=el('a',cl,p.supportOnly&&txt.includes('Mở cổng')?'Mở hỗ trợ':txt);a.href=p.url;a.title=p.note||'';a.target='_blank';a.rel='noopener noreferrer';return a;}
function providerInfo(p){const logo=el('span','provider-logo',p.code);logo.style.background=p.bg;logo.style.color=p.color;const info=add(el('div','provider-info'),logo,add(el('div'),el('div','provider-name',p.name),el('div','provider-caption',trialIds.has(p.id)?p.type+' · Thử riêng':automaticIds.has(p.id)?p.type+' · Tự động (thử nghiệm)':p.type)));info.title=p.note||'';return info;}
function card(p){return add(el('article','provider-card'),providerInfo(p),add(el('div','provider-actions'),button('Chọn tra cứu','text-btn',()=>{showView('lookup');$('provider').value=p.id;resetLookup();updateLookupHint();$('serial').focus();$('serial').scrollIntoView({behavior:'smooth',block:'center'});}),external(p,'Mở cổng','')));}
function renderGrid(items,target){target.replaceChildren(...items.map(card));if(!items.length)target.append(el('p','muted','Không tìm thấy đơn vị phù hợp.'));}
const groups=[['brand','Hãng sản xuất'],['distributor','Nhà phân phối'],['retail','Cửa hàng']];
for(const [id,label] of groups){const g=el('optgroup');g.label=label;for(const p of providers.filter(x=>(x.group||'distributor')===id)){const o=el('option','',p.name+(trialIds.has(p.id)?' · Thử riêng':automaticIds.has(p.id)?' · Tự động':' · Qua cổng'));o.value=p.id;g.append(o);}if(g.children.length)$('provider').append(g);}
renderGrid(providers,$('providerGrid'));renderGrid(providers,$('directoryGrid'));$('matchCount').textContent=providers.length+' đơn vị';
function showView(v){if(!['lookup','directory','history'].includes(v))v='lookup';for(const name of ['lookup','directory','history'])$(name).hidden=name!==v;document.querySelectorAll('.nav').forEach(b=>{b.classList.toggle('active',b.dataset.view===v);if(b.dataset.view===v)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});$('crumb').textContent={lookup:'Tra cứu bảo hành',directory:'Đơn vị bảo hành',history:'Lịch sử tra cứu'}[v];if(location.hash!=='#'+v)location.hash=v;window.scrollTo({top:0,behavior:'instant'});if(v==='history')renderHistory();}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>showView(b.dataset.view));document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>showView(b.dataset.nav));window.addEventListener('hashchange',()=>showView(location.hash.slice(1)));
function toast(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3200);}
async function copy(s){try{await navigator.clipboard.writeText(s);toast('Đã sao chép serial.');return true;}catch{const ta=el('textarea');ta.value=s;ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();let success=false;try{success=document.execCommand('copy');}catch{}ta.remove();toast(success?'Đã sao chép serial.':'Không thể tự sao chép. Hãy sao chép trực tiếp từ ô serial.');return success;}}
function persist(){try{if(saveEnabled){localStorage.setItem(setting,'true');localStorage.setItem(key,JSON.stringify(history));}else{localStorage.removeItem(setting);localStorage.removeItem(key);}}catch{toast('Trình duyệt không cho phép lưu lịch sử.');}}
function renderAutoPanel(parent,items,s){
 const supported=directTargets(items);
 if(!supported.length)return;
 const panel=el('div','auto-panel');
 const state=autoState&&autoState.serial===s&&autoState.key===supported.map(p=>p.id).join(',')?autoState:null;
 const heading=el('h3','','Kết quả tra cứu tự động');
 const area=el('div','auto-results');area.setAttribute('aria-live','polite');
 if(!state||state.loading){
   panel.append(heading,add(el('div','auto-progress'),el('span','lookup-spinner'),el('p','','Đang tra cứu tại '+supported.map(p=>p.name).join(', ')+'…')));
 }else if(state.error){
   panel.append(heading,el('p','auto-summary-error',state.error));
 }else{
   const found=state.results.filter(r=>r.status==='found'),others=state.results.filter(r=>r.status!=='found');
   const misses=others.filter(r=>r.status==='not_found').length,unknown=others.length-misses;
   panel.append(heading,el('p','auto-summary',found.length?'Tìm thấy thông tin tại '+found.length+' / '+supported.length+' nguồn.':misses===supported.length?'Không tìm thấy serial tại '+supported.length+' nguồn đã tra.':'Chưa tìm thấy thông tin bảo hành xác minh được.'));
   for(const r of found){const p=supported.find(p=>p.id===r.provider);if(p)area.append(autoResult(p,r));}
   if(others.length){
     const details=el('details','auto-other');details.open=!found.length;
     details.append(el('summary','','Nguồn khác đã kiểm tra ('+misses+' không tìm thấy, '+unknown+' chưa xác minh được)'));
     for(const r of others){const p=supported.find(p=>p.id===r.provider);if(p)details.append(autoResult(p,r));}
     area.append(details);
   }
 }
 panel.append(area);parent.append(panel);
}
async function runAutoLookup(s,items){
 const supported=directTargets(items);
 const seq=++lookupSeq;if(autoController)autoController.abort();
 autoController=new AbortController();
 const controller=autoController;
 autoState={serial:s,key:supported.map(p=>p.id).join(','),loading:!!supported.length,results:[],error:null};
 renderResults();
 if(!supported.length)return;
 const timer=setTimeout(()=>controller.abort(),18000);
 $('lookupSubmit').disabled=true;
 try{
   const response=await fetch(apiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({serial:s,providers:supported.map(p=>p.id),consent:true}),signal:controller.signal,cache:'no-store'});
   if(response.status===429)throw new Error('rate');
   if(!response.ok)throw new Error('connection');
   const payload=await response.json();if(!Array.isArray(payload.results))throw new Error('format');
   if(seq!==lookupSeq)return;
   autoState.results=supported.map(p=>payload.results.find(r=>r&&r.provider===p.id)||{provider:p.id,status:'error'});
 }catch(error){if(seq!==lookupSeq)return;autoState.error=error?.message==='rate'?'Bạn tra cứu hơi nhanh. Vui lòng đợi khoảng một phút rồi thử lại.':'Không thể kết nối máy chủ tra cứu. Vui lòng thử lại hoặc kiểm tra tại cổng chính thức.';}
 finally{clearTimeout(timer);if(seq===lookupSeq){autoState.loading=false;$('lookupSubmit').disabled=false;renderResults();}}
}
function resetLookup(){lookupSeq++;if(autoController)autoController.abort();autoController=null;autoState=null;$('lookupSubmit').disabled=false;$('results').hidden=true;}
function updateLookupHint(){
 const selectedId=$('provider').value;
 if(selectedId==='asus'){
  $('lookupSubmitText').textContent='Tra tại ASUS';
  $('lookupConsent').textContent='ASUS yêu cầu bạn xác nhận trên trang hãng. CheckBH không tự gửi S/N. Bạn có thể dán kết quả về đây.';
  return;
 }
 if(trialIds.has(selectedId)){
  const p=providers.find(item=>item.id===selectedId);
  $('lookupSubmitText').textContent=selectedId==='tlc'?'Tra sản phẩm':'Tra riêng';
  $('lookupConsent').textContent='Bấm tra cứu để gửi serial đến '+p.name+' qua CheckBH. Kết nối đang thử nghiệm. Nếu không có phản hồi, hãy dùng cổng chính thức.';
  return;
 }
 const targets=selectedId==='all'?providers.filter(p=>automaticIds.has(p.id)):providers.filter(p=>p.id===selectedId&&automaticIds.has(p.id));
 $('lookupSubmitText').textContent=selectedId==='all'?'Tra tất cả':targets.length?'Tra cứu':'Xem cổng';
 $('lookupConsent').textContent=targets.length?'Khi bấm tra cứu, bạn đồng ý gửi S/N tới '+targets.map(p=>p.name).join(', ')+' qua CheckBH. Chỉ sử dụng serial bạn có quyền tra cứu.':'Đơn vị này chưa hỗ trợ kết quả trực tiếp. CheckBH sẽ hiển thị cổng tra cứu chính thức và không tự gửi serial.';
}
function autoResult(p,r){
 const card=el('article','auto-result-card'+(r?.status==='found'?' auto-found':''));
 const labels={not_found:'Không tìm thấy tại nguồn',error:'Lỗi kết nối nguồn',unverified:'Chưa xác minh được phản hồi',no_data:'Nguồn không trả dữ liệu',found:'Tìm thấy serial'};
 const status=r?.status||'error', warranty={active:'Còn bảo hành',expired:'Hết bảo hành',not_activated:'Chưa xuất bán / kích hoạt',unknown:'Chưa xác minh thời hạn'};
 const message=status==='found'?(warranty[r.warrantyStatus]||labels.found):(labels[status]||labels.error);
 const tone=status==='found'&&r.warrantyStatus==='active'?' is-active':status==='found'&&r.warrantyStatus==='expired'?' is-expired':'';
 card.append(add(el('div','auto-result-head'),providerInfo(p),el('span','auto-status'+tone,message)));
 if(status==='found'){
   const rows=[['Sản phẩm',r.product],['Mã sản phẩm',r.productCode],['Hãng',r.brand],['Serial'+(r.serialFromRequest?' (đã nhập)':''),r.serial],['Ngày mua / xuất',formatAutoDate(r.purchaseDate)],['Thông tin nguồn',r.warrantyText],['Thời hạn',Number.isInteger(r.months)?r.months+' tháng':null],['Ngày hết hạn'+(r.expiryCalculated?' (tính theo ngày xuất)':''),formatAutoDate(r.expiry)],['Số ngày còn lại',Number.isInteger(r.remainingDays)?(r.remainingDays<0?'Đã quá '+Math.abs(r.remainingDays)+' ngày':r.remainingDays+' ngày'):null]];
   const details=el('dl','auto-detail');for(const [k,v] of rows){if(v!==null&&v!==undefined&&v!=='')details.append(el('dt','',k),el('dd','',String(v)));}
   card.append(details);
   if(r.warrantyStatus==='unknown')card.append(el('p','muted','Nguồn đã trả về serial, nhưng chưa đủ dữ liệu để kết luận hạn bảo hành.'));
 }else if(status==='not_found'){card.append(el('p','muted','Không tìm thấy serial tại nguồn này; không đồng nghĩa đã hết bảo hành.'));}
 else if(trialIds.has(p.id)){
   card.append(el('p','muted',status==='error'?'Không kết nối được với '+p.name+'. Chưa thể kết luận về sản phẩm hoặc bảo hành.':'Chưa xác minh được dữ liệu khớp serial từ '+p.name+'.'));
   const portal=external(p,p.id==='tlc'?'Sao chép S/N và mở Tra cứu sản phẩm':'Sao chép S/N và mở Viết Sơn','secondary result-btn');
   portal.addEventListener('click',()=>copy(serial));
   card.append(portal);
   return card;
 }else{card.append(el('p','muted','Hãy kiểm tra tại cổng chính thức để xác nhận.'));}
 card.append(external(p,'Đối chiếu nguồn','text-btn'));return card;
}
function formatAutoDate(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-').reverse().join('/'):null;}
// Parse only the labels shown by ASUS Vietnam. Never send pasted text to a server.
function readAsus(text,s){
 const h=text.normalize('NFC').replace(/\s+/g,' ').trim();
 if(h.length>30000||h.match(/Số serial\s*\(S\/N\)/gi)?.length!==1)return null;
 const id=h.match(/Số serial\s*\(S\/N\) của sản phẩm\s*:\s*([a-z0-9-]+)\s+Dòng sản phẩm/i)?.[1];
 if(!id||id.toUpperCase()!==s.toUpperCase())return null;
 const model=h.match(/Tên model\s*:\s*(.{1,100}?)\s+Số serial/i)?.[1];
 const status=h.match(/Tình trạng bảo hành\s*:\s*(.{1,65}?)\s+Lãnh thổ/i)?.[1];
 const region=h.match(/Lãnh thổ bảo hành mặc định\s*:\s*(.{1,50}?)\s+(?:Trạng thái đăng ký|Ngày bắt đầu)/i)?.[1];
 const date=m=>{
  if(!m)return null;
  const iso=m[1].replaceAll('/','-'),d=new Date(iso+'T00:00:00Z');
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===iso?iso:null;
 };
 const start=date(h.match(/Ngày bắt đầu\s*:\s*(\d{4}\/\d{2}\/\d{2})\b/i));
 const end=date(h.match(/Ngày hết hạn bảo hành\s*:\s*(\d{4}\/\d{2}\/\d{2})\b/i));
 if(!model||!status||!end||(start&&start>end))return null;
 return {id,model,status,region,start,end};
}
function asusPanel(p,s){
 const panel=el('article','auto-result-card');
 const link=external(p,'Sao chép S/N và mở ASUS','secondary result-btn');
 link.addEventListener('click',()=>copy(s));
 const input=el('textarea','asus-paste');
 input.placeholder='Dán kết quả bằng Ctrl + V';input.maxLength=30000;
 input.setAttribute('aria-label','Kết quả từ ASUS Việt Nam');
 const out=el('div');out.setAttribute('aria-live','polite');
 input.oninput=()=>{
  out.replaceChildren();
  if(!input.value.trim())return;
  const info=readAsus(input.value,s);
  if(!info){out.append(el('p','muted','Chưa đọc được kết quả khớp với serial. Kiểm tra S/N và sao chép đủ các dòng từ tên model đến ngày hết hạn.'));return;}
  const dl=el('dl','auto-detail');
  for(const [key,val] of [['Model',info.model],['Serial',info.id],['Tình trạng',info.status],['Khu vực',info.region],['Bắt đầu',formatAutoDate(info.start)],['Hết hạn',formatAutoDate(info.end)]])
   if(val)dl.append(el('dt','',key),el('dd','',val));
  out.append(el('p','muted','Kết quả do bạn dán từ ASUS, đã đối chiếu S/N. CheckBH không xác thực nguồn văn bản.'),dl,button('Ghi kết quả','secondary',()=>record(p,s)));
 };
 panel.append(providerInfo(p),el('p','manual-note','1. Mở ASUS Việt Nam, dán serial và xác nhận chính sách bảo mật nếu đồng ý. Chọn Hoàn tất.'),link,
 el('p','manual-note','2. Sao chép từ “Tên model” đến hết ngày hết hạn và dán bên dưới. Văn bản chỉ được xử lý trên trình duyệt.'),input,out);
 return panel;
}
function renderResults(){
 const r=$('results');r.hidden=false;r.replaceChildren();
 const header=add(el('div','result-header'),add(el('div'),el('h2','','Kết quả bảo hành'),el('div','serial-chip',serial)),button('Sao chép S/N','secondary',()=>copy(serial)));r.append(header);
 renderAutoPanel(r,selected,serial);
 const asus=selected.find(p=>p.id==='asus');
 if(asus&&selected.length===1){r.append(asusPanel(asus,serial));return;}
 const manual=selected.filter(p=>!directTargets(selected).includes(p));
 if(manual.length){
  const details=el('details','manual-ports');details.open=selected.length===1;
  details.append(el('summary','',''+manual.length+' đơn vị khác ngoài Tra tất cả'));
  details.append(el('p','manual-note','Chọn riêng Thủy Linh hoặc Viết Sơn để thử kết nối. Các nguồn khác cần xác nhận tại trang chính thức.'));
  for(const p of manual){
   const row=el('div','result-row');row.append(providerInfo(p));const recent=history.find(h=>h.serial===serial&&h.provider===p.id);
   row.append(el('span','status',recent?recent.status:trialIds.has(p.id)?'Thử riêng':p.supportOnly?'Cần liên hệ hãng':'Chưa tích hợp'));
   row.append(add(el('div','result-buttons'),p.id==='asus'?button('Tra tại ASUS','secondary',()=>{$('provider').value='asus';updateLookupHint();runAutoLookup(serial,[p]);$('results').scrollIntoView();}):external(p,'Mở cổng tra cứu','secondary result-btn'),button('Ghi kết quả','secondary',()=>record(p,serial))));details.append(row);
  }r.append(details);
 }
}
$('lookupForm').addEventListener('submit',e=>{
 e.preventDefault();const val=$('serial').value.trim();const selectedId=$('provider').value;
 if(!val||val.length>100||/[<>\x00-\x1f\x7f]/.test(val)){ $('inputError').textContent='Vui lòng nhập số serial hợp lệ.';return;}
 const items=selectedId==='all'?providers:providers.filter(p=>p.id===selectedId);
 if(directTargets(items).length&&!/^[A-Za-z0-9][A-Za-z0-9._:/ -]{1,99}$/.test(val)){$('inputError').textContent='Serial cần từ 2–100 ký tự chữ/số hoặc dấu thường dùng.';return;}
 $('inputError').textContent='';serial=val;selected=items;runAutoLookup(serial,selected);$('results').scrollIntoView({behavior:'smooth',block:'start'});
});
$('clearSerial').onclick=()=>{$('serial').value='';serial='';selected=[];resetLookup();$('inputError').textContent='';$('serial').focus();};
$('serial').oninput=()=>{$('inputError').textContent='';resetLookup();};
$('provider').onchange=()=>{resetLookup();updateLookupHint();};
updateLookupHint();
$('filter').oninput=()=>{const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');const q=normalize($('filter').value.trim());const list=providers.filter(p=>normalize(p.name+' '+p.code+' '+p.type+' '+(groups.find(g=>g[0]===(p.group||'distributor'))?.[1]||'')).includes(q));renderGrid(list,$('directoryGrid'));$('matchCount').textContent=list.length+' đơn vị';};
function modal(title,content){$('modalTitle').textContent=title;$('modalBody').replaceChildren(content);$('modal').showModal();}
$('closeModal').onclick=()=>$('modal').close();$('modal').addEventListener('click',e=>{if(e.target===$('modal'))$('modal').close();});
function help(){const ol=el('ol','modal-steps');for(const line of ['Tìm nhãn ghi S/N, SN, Serial Number hoặc Serial trên vỏ thiết bị.','Với GPU và mainboard, kiểm tra tem cạnh mã vạch trên thân hoặc hộp.','Với laptop, kiểm tra mặt dưới máy; với ổ SSD/HDD, xem nhãn sản phẩm.','Nhập đúng chữ, số, dấu gạch nếu có. Không dùng mã model hoặc part number thay serial.'])ol.append(el('li','',line));modal('Cách tìm số serial',ol);}
$('helpBtn').onclick=help;$('helpBtn2').onclick=help;$('privacyBtn').onclick=()=>modal('Quyền riêng tư',el('p','','Tra cứu thủ công không gửi serial tới máy chủ CheckBH. Khi bạn bấm nút tra cứu theo thông báo dưới biểu mẫu, serial được gửi qua backend CheckBH đến các nguồn đã chọn. CheckBH không lưu serial tra cứu tự động vào cơ sở dữ liệu; cổng nguồn và nhà cung cấp hosting có thể xử lý yêu cầu theo chính sách của họ. Lịch sử do bạn ghi chỉ lưu trên thiết bị khi bật tùy chọn.'));
function record(p,s){const f=el('form','modal-form');f.append(el('p','muted',p.name+' • '+s));const select=el('select','modal-field');select.id='recordStatus';for(const t of ['Đã xác nhận còn bảo hành','Đã xác nhận hết bảo hành','Không tìm thấy serial','Đã xác thực chính hãng','Chưa xác minh']){const o=el('option','',t);o.value=t;select.append(o);}select.value='Chưa xác minh';const lbl=el('label','modal-label','Kết quả do bạn xác nhận');lbl.htmlFor=select.id;const date=el('input','modal-field');date.type='date';date.id='recordDate';const dateLbl=el('label','modal-label','Ngày hết hạn (nếu có)');dateLbl.htmlFor=date.id;const note=el('input','modal-field');note.placeholder='Ví dụ: mã sản phẩm, ghi chú…';note.maxLength=200;note.id='recordNote';const noteLbl=el('label','modal-label','Ghi chú (không bắt buộc)');noteLbl.htmlFor=note.id;const b=el('button','primary','Lưu kết quả');b.type='submit';f.append(lbl,select,dateLbl,date,noteLbl,note,el('small','',saveEnabled?'Kết quả sẽ được lưu trên thiết bị.':'Chỉ lưu trong phiên hiện tại. Bật lưu lịch sử nếu muốn giữ lại.'),b);
f.onsubmit=e=>{e.preventDefault();const id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);history=[{id,provider:p.id,serial:s,status:select.value,expiry:date.value,note:note.value.trim(),time:new Date().toISOString()},...history.filter(h=>!(h.serial===s&&h.provider===p.id))].slice(0,200);persist();renderHistory();if(serial===s&&selected.length)renderResults();$('modal').close();toast('Đã ghi kết quả do bạn xác nhận.');};modal('Ghi kết quả tra cứu',f);}
function renderHistory(){const h=$('historyList');h.replaceChildren();$('navCount').textContent=String(history.length);$('clearHistory').disabled=!history.length;if(!history.length){h.append(add(el('div','empty'),el('h3','','Chưa có lịch sử'),el('p','','Sau khi tra cứu tại cổng chính thức, bạn có thể ghi lại kết quả.')));return;}for(const item of history){const p=providers.find(p=>p.id===item.provider);if(!p)continue;const info=add(el('div'),el('b','',p.name+' · '+item.status),el('span','serial-chip',item.serial));if(item.expiry)info.append(el('span','history-date','Hết hạn: '+item.expiry.split('-').reverse().join('/')));if(item.note)info.append(el('p','',item.note));if(item.time)info.append(el('p','','Ghi nhận: '+new Date(item.time).toLocaleString('vi-VN')));h.append(add(el('div','history-card'),info,add(el('div','history-controls'),button('Sao chép','secondary',()=>copy(item.serial)),external(p,'Mở cổng','secondary'),button('Xóa','secondary danger',()=>{history=history.filter(x=>x.id!==item.id);persist();renderHistory();if(serial&&selected.length)renderResults();}))));}}
$('saveHistory').onchange=()=>{saveEnabled=$('saveHistory').checked;persist();toast(saveEnabled?'Đã bật lưu lịch sử trên thiết bị.':'Đã tắt và xóa lịch sử đã lưu trên thiết bị.');};
$('clearHistory').onclick=()=>{if(!history.length)return;const wrap=add(el('div'),el('p','','Xóa toàn bộ kết quả đã ghi trên trình duyệt này?'));wrap.append(button('Xóa toàn bộ','primary',()=>{history=[];persist();renderHistory();if(serial&&selected.length)renderResults();$('modal').close();toast('Đã xóa lịch sử.');}));modal('Xóa lịch sử',wrap);};
renderHistory();showView(location.hash.slice(1)||'lookup');
