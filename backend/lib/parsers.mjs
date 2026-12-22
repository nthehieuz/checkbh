// Only product/warranty fields are returned; never relay names, phones, claim details or raw upstream responses.
const clean=v=>typeof v==='string'?v.trim().slice(0,300):null;
const canon=v=>typeof v==='string'?v.trim().toUpperCase():'';
const integer=(v,min,max)=>{if(v===null||v===undefined||String(v).trim()===''||!/^[-+]?\d+$/.test(String(v).trim()))return null;const n=Number(v);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null;};
const invalid=()=>({status:'unverified'});
const notFound=()=>({status:'not_found'});
function parseDate(value){
 if(typeof value!=='string')return null;
 const s=value.trim();let y,m,d;let a=/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(s);
 if(a){[,y,m,d]=a;}else{a=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);if(!a)return null;[,d,m,y]=a;}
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
