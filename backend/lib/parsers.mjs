// Only product/warranty fields are returned; never relay names, phones, claim details or raw upstream responses.
const clean=v=>typeof v==='string'?v.trim().slice(0,300):null;
const canon=v=>typeof v==='string'?v.trim().toUpperCase():'';
const integer=(v,min,max)=>{if(v===null||v===undefined||String(v).trim()===''||!/^[-+]?\d+$/.test(String(v).trim()))return null;const n=Number(v);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null;};
const invalid=()=>({status:'unverified'});
const notFound=()=>({status:'not_found'});
function parseDate(value){
 if(typeof value!=='string')return null;
 const s=value.trim();let y,m,d;let a=/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(s);
 if(a){[,y,m,d]=a;}else{a=/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);if(!a)return null;[,d,m,y]=a;}
 const dt=new Date(Date.UTC(+y,+m-1,+d));return dt.getUTCFullYear()===+y&&dt.getUTCMonth()===+m-1&&dt.getUTCDate()===+d?dt:null;
}
const iso=d=>d?d.toISOString().slice(0,10):null;
export function todayVN(now=new Date()){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));return new Date(Date.UTC(+parts.year,+parts.month-1,+parts.day));}
function statusDays(days){return days===null?'unknown':days<0?'expired':'active';}
export function parseLmc(data,serial,now=new Date()){
 if(data?.found===false)return notFound();
 if(data?.found!==true||!data.data||canon(data.data.serial)!==canon(serial))return invalid();
 const a=data.data;const months=integer(a.warrantyMonths,0,240),purchase=parseDate(a.saleDate),hasSale=typeof a.saleDate==='string'&&a.saleDate.trim()!=='';
 const result={status:'found',product:clean(a.productName),serial:clean(a.serial),months,purchaseDate:iso(purchase),warrantyStatus:!hasSale?'not_activated':'unknown'};
 if(purchase&&months!==null&&months>0){
 const expiry=new Date(purchase);expiry.setUTCMonth(expiry.getUTCMonth()+months);const days=Math.round((expiry-todayVN(now))/86400000);
 Object.assign(result,{expiry:iso(expiry),expiryCalculated:true,remainingDays:days,warrantyStatus:statusDays(days)});
 }return result;
}
export function parseLinaco(data,serial){
 let a=data?.d??data;for(let i=0;i<2&&typeof a==='string';i++){try{a=JSON.parse(a);}catch{return invalid();}}
 if(!Array.isArray(a))return invalid();if(!a.length)return notFound();
 const matches=a.filter(v=>v&&canon(v.SoSeria)===canon(serial));
 if(matches.length!==1)return invalid();const v=matches[0];
 // The public portal confirms SoSeria. Interpret only recognized field names, never guessed positions.
 const days=integer(v.SoNgayBaoHanhConLai??v.SoNgayConLai, -36500,36500);
 return {status:'found',serial:clean(v.SoSeria),product:clean(v.TenHangHoa),productCode:clean(v.MaHangHoa),months:integer(v.SoThangBaoHanh,0,240),purchaseDate:iso(parseDate(v.NgayXuat)),remainingDays:days,warrantyStatus:days===0?'unknown':statusDays(days)};
}
const decode=s=>s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(_,e)=>{const map={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};if(e[0]==='#'){const n=e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):parseInt(e.slice(1),10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';}return map[e.toLowerCase()]||'';});
const strip=s=>decode(s.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim().slice(0,300);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().replace(/[.:]/g,'').trim();
const hasClass=(html,c)=>Array.from(html.matchAll(/class\s*=\s*["']([^"']*)["']/gi)).some(m=>m[1].split(/\s+/).includes(c));
export function parseKcc(html,serial,now=new Date()){
 if(typeof html!=='string')return invalid();
 if(hasClass(html,'kcc-wty-error'))return {status:'error'};
 if(hasClass(html,'kcc-wty-notfound'))return notFound();
 if(!hasClass(html,'kcc-wty-found'))return invalid();
 const fields={};
 for(const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
 const cells=Array.from(row[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi),m=>strip(m[1]));if(cells.length===2)fields[norm(cells[0])]=cells[1];
 }
 const get=(...names)=>names.map(n=>fields[n]).find(Boolean)||null;
 const serialFound=get('serial','so serial','so seri','s/n','ma serial','ma seri');
 if(canon(serialFound)!==canon(serial))return invalid();
 const expiry=parseDate(get('ngay het han','het han bao hanh','bao hanh den','han bao hanh','ngay het han bao hanh'));
 const days=expiry?Math.round((expiry-todayVN(now))/86400000):null;
 const active=hasClass(html,'is-active'),expired=hasClass(html,'is-expired');
 return {status:'found',serial:serialFound,product:get('san pham','ten san pham','ten hang hoa'),productCode:get('ma san pham','ma hang hoa'),purchaseDate:iso(parseDate(get('ngay mua','ngay mua hang','ngay ban','ngay xuat'))),expiry:iso(expiry),remainingDays:days,warrantyStatus:active&&!expired?'active':expired&&!active?'expired':statusDays(days)};
}

// Parse only whitelisted visible table labels. Upstream HTML is never forwarded.
function tableRecords(html){
 const records=[];
 for(const table of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)){
  const rs=Array.from(table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi),r=>Array.from(r[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi),c=>strip(c[1])));
  const kv=Object.create(null);for(const row of rs)if(row.length===2&&row[0])kv[norm(row[0])]=row[1];
  if(Object.keys(kv).length)records.push(kv);
  for(let i=0;i<rs.length-1;i++){const h=rs[i];if(h.length<2||!h.some(s=>['serial','so serial','so seri','serial number','s/n','imei'].includes(norm(s))))continue;
   for(const row of rs.slice(i+1))if(row.length===h.length){const rec=Object.create(null);h.forEach((k,j)=>{rec[norm(k)]=row[j];});records.push(rec);}
  }
 }return records;
}
function getField(rec,...keys){return keys.map(k=>rec[k]).find(v=>typeof v==='string'&&v.trim())||null;}
export function parseDgw(html,serial,now=new Date()){
 if(typeof html!=='string')return invalid();
 for(const msg of html.matchAll(/<div\b[^>]*class=["'][^"']*\bmessage\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi)){
  if(norm(strip(msg[1]))==='khong tim thay san pham')return notFound();
 }
 const candidates=tableRecords(html).filter(r=>canon(getField(r,'serial','so serial','so seri','serial number','s/n','imei','serial/imei','so series'))===canon(serial));
 if(candidates.length!==1)return invalid();
 const v=candidates[0],expiry=parseDate(getField(v,'ngay het han','het han bao hanh','ngay het han bao hanh','bao hanh den','han bao hanh','warranty expiry','expiry date','end date'));
 const days=expiry?Math.round((expiry-todayVN(now))/86400000):null;
 const status=norm(getField(v,'trang thai','tinh trang bao hanh','thong tin bao hanh')||'');
 return {status:'found',serial,product:getField(v,'san pham','ten san pham','ten hang','ten hang hoa','product','item name'),productCode:getField(v,'ma san pham','ma hang','ma hang hoa','model','item model'),purchaseDate:iso(parseDate(getField(v,'ngay mua','ngay mua hang','ngay ban','ngay xuat'))),expiry:iso(expiry),remainingDays:days,warrantyStatus:status==='con bao hanh'?'active':status==='het bao hanh'?'expired':statusDays(days)};
}
export function parseMicrostar(html,serial,now=new Date()){
 if(typeof html!=='string'||!hasClass(html,'ketqua'))return invalid();
 const matches=tableRecords(html).filter(r=>['category','brand','item model','item name','warranty'].every(k=>Object.hasOwn(r,k)));
 if(matches.length!==1)return invalid();
 const v=matches[0];if(!getField(v,'item name','item model','warranty','brand','category'))return {status:'no_data'};
 // The official form provides a single lookup by serial; the returned product table has no serial column.
 // Accept only when a product name or model actually appears.
 if(!getField(v,'item name','item model'))return invalid();
 const warranty=getField(v,'warranty'),expiry=parseDate(warranty)||parseDate(warranty?.match(/(?:đến|hết hạn|until|expiry)\s*:?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{4})\s*$/iu)?.[1]),days=expiry?Math.round((expiry-todayVN(now))/86400000):null;
 const normalized=norm(warranty||'');
 return {status:'found',serial,serialFromRequest:true,product:getField(v,'item name'),productCode:getField(v,'item model'),brand:getField(v,'brand'),warrantyText:warranty,expiry:iso(expiry),remainingDays:days,warrantyStatus:normalized==='het bao hanh'?'expired':normalized==='con bao hanh'?'active':statusDays(days)};
}

export function parsePk(data,serial,now=new Date()){
 if(data?.message==='Warranty not found')return notFound();
 if(!data||canon(data.serialNumber)!==canon(serial))return invalid();
 const expiry=parseDate(data.warrantyExpiryDate),days=expiry?Math.round((expiry-todayVN(now))/86400000):null;
 return {status:'found',serial:clean(data.serialNumber),product:clean(data.productName),purchaseDate:iso(parseDate(data.invoiceDate)),months:integer(data.warrantyPeriodMonths,0,240),expiry:iso(expiry),remainingDays:days,warrantyStatus:statusDays(days)};
}

// These portals return HTML fragments. Accept only exact matching serial records
// with recognized product/warranty labels; never render their HTML or customer records.
function parseVietnameseTable(html,serial,now){
 const candidates=tableRecords(html).filter(r=>canon(getField(r,'serial','so serial','so seri','serial number','s/n','ma serial','ma seri','ma bao hanh'))===canon(serial));
 if(candidates.length!==1)return invalid();
 const v=candidates[0],expiry=parseDate(getField(v,'ngay het han','het han bao hanh','ngay het han bao hanh','bao hanh den','han bao hanh','bao hanh toi','ngay ket thuc'));
 const days=expiry?Math.round((expiry-todayVN(now))/86400000):null;
 const warrantyText=getField(v,'tinh trang bao hanh','trang thai bao hanh','thong tin bao hanh','trang thai');
 const state=norm(warrantyText||'');
 return {status:'found',serial,product:getField(v,'san pham','ten san pham','ten hang','ten hang hoa','ten thiet bi'),productCode:getField(v,'ma hang','model','ma model'),purchaseDate:iso(parseDate(getField(v,'ngay mua','ngay mua hang','ngay ban','ngay xuat','ngay bat dau'))),expiry:iso(expiry),remainingDays:days,warrantyStatus:state==='het bao hanh'?'expired':state==='con bao hanh'?'active':statusDays(days)};
}
export function parseSonghung(data,serial,now=new Date()){
 if(typeof data?.html!=='string')return invalid();
 if(norm(strip(data.html)).replace(/!$/,'')==='khong tim thay thong tin san pham')return notFound();
 return parseVietnameseTable(data.html,serial,now);
}
export function parseMinhkhang(data,serial,now=new Date()){
 if(data?.success===false&&(data.data===undefined||data.data===null))return notFound();
 if(data?.success!==true||typeof data.data!=='string')return invalid();
 return parseVietnameseTable(data.data,serial,now);
}

// SPC product warranty result: exact serial and whitelisted fields only.
export function parseSpc(html,serial,now=new Date()){
 if(typeof html!=='string')return invalid();
 const matches=tableRecords(html).filter(r=>canon(getField(r,'serial','so serial'))===canon(serial));
 if(matches.length!==1)return invalid();
 const v=matches[0];
 const rawStatus=getField(v,'thong tin bao hanh'),status=norm(rawStatus||'');
 const purchaseDate=parseDate(getField(v,'ngay mua')),expiry=parseDate(getField(v,'bao hanh den'));
 const term=getField(v,'thoi han bao hanh'),monthsMatch=term? /^(\d{1,3})\s*th[aá]ng$/i.exec(term.normalize('NFC')):null;
 const months=monthsMatch?integer(monthsMatch[1],0,240):null;
 const days=expiry?Math.round((expiry-todayVN(now))/86400000):null;
 const productCode=getField(v,'ma san pham');
 if(!productCode&&!expiry&&!rawStatus)return invalid();
 return {status:'found',serial:clean(getField(v,'serial','so serial')),productCode,purchaseDate:iso(purchaseDate),expiry:iso(expiry),months,remainingDays:days,warrantyStatus:status==='het bao hanh'?'expired':status==='con bao hanh'?'active':statusDays(days)};
}

function verifiedRecord(fields,serial,now){
 const id=getField(fields,'serial','serial number','so serial','so seri','ma serial','s/n','serial no','seri');
 if(canon(id)!==canon(serial))return invalid();
 const expiry=parseDate(getField(fields,'ngay het han','ngay het han bao hanh','han bao hanh','bao hanh den','ngay ket thuc bao hanh','ngay het bao hanh','het han bao hanh'));
 if(!expiry)return invalid();
 const days=Math.round((expiry-todayVN(now))/86400000);
 return {status:'found',serial:clean(id),product:clean(getField(fields,'ten san pham','san pham','ten hang','ten thiet bi','model')),expiry:iso(expiry),remainingDays:days,warrantyStatus:statusDays(days)};
}
export function parseTlc(html,serial,now=new Date()){
 if(typeof html!=='string'||!hasClass(html,'kqtitle'))return invalid();
 const matches=[];
 for(const list of html.matchAll(/<ul\b[^>]*>([\s\S]*?)<\/ul>/gi)){
   const cells=Array.from(list[1].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi),m=>strip(m[1]));
   if(!cells.length||cells.length%2)continue;
   const fields=Object.create(null);
   for(let i=0;i<cells.length;i+=2){
     const key=norm(cells[i]);
     if(Object.hasOwn(fields,key))return invalid();
     fields[key]=cells[i+1];
   }
   if(canon(fields.serial)!==canon(serial))continue;
   const product=clean(fields['ten san pham']),productCode=clean(fields['ma san pham']);
   if(!product&&!productCode)continue;
   const expiry=parseDate(fields['ngay het han bao hanh']);
   const days=expiry?Math.round((expiry-todayVN(now))/86400000):null;
   const term=/^(\d{1,3})\s*thang$/.exec(norm(fields['thoi han bao hanh']||''));
   matches.push({status:'found',serial:fields.serial,product,productCode,months:term?integer(term[1],1,240):null,
     expiry:iso(expiry),remainingDays:days,warrantyStatus:statusDays(days)});
 }
 if(matches.length!==1)return invalid();
 const notice=html.match(/<div\b[^>]*class=["']thongbao["'][^>]*>([\s\S]*?)<\/div>/i);
 if(notice&&norm(strip(notice[1]))==='san pham chinh hang duoc phan phoi boi cong ty tnhh thuong mai quoc te thuy linh'){
   matches[0].warrantyText=strip(notice[1]);
 }
 return matches[0];
}
export function parseVietSon(html,serial,now=new Date()){
 if(typeof html!=='string')return invalid();
 const area=html.split(/<div\b[^>]*class=["']warranty-results-area["'][^>]*>/i)[1]?.split(/<style\b|<script\b|<footer\b/i)[0];
 if(!area)return invalid();
 const miss=strip(area).match(/^Không tìm thấy thông tin cho mã serial:\s*(.+)$/iu);
 if(miss&&canon(miss[1])===canon(serial))return notFound();
 const cards=area.split(/<div\b[^>]*class=["']result-card-item["'][^>]*>/i).slice(1);
 const matches=[];
 for(const card of cards){
   const fields=Object.create(null);
   for(const line of card.split(/<div\b[^>]*class=["']detail-line["'][^>]*>/i).slice(1)){
     const cells=Array.from(line.matchAll(/<(span|div|strong|label|b)\b[^>]*>(.*?)<\/\1>/gis),m=>strip(m[2]));
     if(cells.length>=2)fields[norm(cells[0])]=cells[1];
   }
   const result=verifiedRecord(fields,serial,now);
   if(result.status==='found')matches.push(result);
 }
 return matches.length===1?matches[0]:invalid();
}
