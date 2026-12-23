import {fetchSpc,fetchTlc} from './spc.mjs';
import {parseLinaco,parseLmc,parseKcc,parseDgw,parseMicrostar,parsePk,parseSonghung,parseMinhkhang,parseSpc,parseTlc,parseVietSon} from './parsers.mjs';

export const SOURCES={
 tlc:{url:'https://www.thuylinh.vn/global/getsanpham.asp',param:'code',params:{lang:'0'},kind:'html',parse:parseTlc},
 vietson:{url:'https://www.vietsontdc.com/index?page=tra-cuu-bao-hanh-Viet-Son',param:'search',method:'POST',multipart:true,kind:'html',parse:parseVietSon},
 linaco:{url:'https://sever.linaco.vn/api/Api.svc/web/TraCuuBaoHanhTheoSeria',param:'seria',kind:'json',parse:parseLinaco},
 lmc:{url:'https://baohanh.maytinhlmc.vn/api/lookup',param:'serial',kind:'json',parse:parseLmc},
 kccshop:{url:'https://kccshop.vn/tra-cuu-bao-hanh/ket-qua',param:'serial',kind:'html',parse:parseKcc},
 dgw:{url:'https://ict.digiworld.com.vn/index.php?module=search&view=serial&task=fetch_pages&raw=1',param:'serial_number',method:'POST',params:{page:'0'},kind:'html',parse:parseDgw},
 microstar:{url:'https://service.microstar.vn/tracuubaohanh.php',param:'search_term',params:{form_submitted:'1'},kind:'html',parse:parseMicrostar},
 pkcomputer:{url:'https://baohanh.pkcomputer.com.vn/api/warranties/search/',pathSerial:true,notFound404:true,kind:'json',parse:parsePk},
 songhung:{url:'https://songhung.vn/tra-cuu-bao-hanh',formPage:'https://songhung.vn/tra-cuu-bao-hanh',formToken:'_token',formMarker:'lookup-result',formTokenParam:'_token',formMultipart:true,param:'serial',kind:'json',parse:parseSonghung},
 minhkhang:{url:'https://minhkhangcomputer.vn/wp-admin/admin-ajax.php',formPage:'https://minhkhangcomputer.vn/kiem-tra-bao-hanh/',formToken:'devvn_baohanh_nonce',formMarker:'form_devvn_baohanh',formTokenParam:'nonce',params:{action:'check_guarantee_period'},param:'masp',kind:'json',parse:parseMinhkhang},
 spc:{params:{checktype:'info'},url:'https://spc.com.vn/checkserial',formPage:'https://spc.com.vn/checkserial',formToken:'authenticity_token',formMarker:'checkserial_page',formTokenParam:'authenticity_token',formInputMarker:'serialcode',formTokenBase64:true,formNeedsCookie:true,formNavigate:true,param:'serialcode',kind:'html',parse:parseSpc}
};
const ALLOWED='https://nthehieuz.github.io';
const ipRates=new Map();let inflight=0;
const validSerial=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:/ -]{1,99}$/.test(s);
async function readBounded(response,max){
 if(+(response.headers.get('content-length')||0)>max)throw new Error('size');
 if(!response.body)return '';
 const reader=response.body.getReader();const decoder=new TextDecoder();let bytes=0,result='';
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>max)throw new Error('size');result+=decoder.decode(value,{stream:true});}return result+decoder.decode();}
 finally{await reader.cancel().catch(()=>{});}
}
// Fetch the anonymous public form, submit only its read-only warranty lookup action,
// and discard its fresh anti-CSRF token and session cookies after the request.
function formAttrs(tag){
 return Object.fromEntries(Array.from(tag.matchAll(/([a-zA-Z_][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),a=>[a[1].toLowerCase(),a[2]??a[3]]));
}
function publicFormToken(html,provider){
 let scope=html;
 if(provider.formInputMarker){
  // SPC has separate product and repair-status forms at the same action.
  // Choose exactly the product warranty form; never send the repair lookup field.
  const forms=Array.from(html.matchAll(/(<form\b[^>]*>)([\s\S]*?)<\/form>/gi)).filter(m=>{
   const a=formAttrs(m[1]);
   try{
    const dest=new URL(a.action,provider.formPage);
    return a.method?.toLowerCase()==='post'&&dest.href===new URL(provider.url).href&&Array.from(m[2].matchAll(/<input\b[^>]*>/gi)).some(i=>formAttrs(i[0]).name===provider.formInputMarker);
   }catch{return false;}
  });
  if(forms.length!==1)return null;scope=forms[0][2];
 }
 const allowed=provider.formTokenBase64?/^[A-Za-z0-9_+\/=-]{6,256}$/:/^[A-Za-z0-9_-]{6,256}$/;
 for(const m of scope.matchAll(/<input\b[^>]*>/gi)){
  const attrs=formAttrs(m[0]);
  if(attrs.name===provider.formToken&&attrs.type?.toLowerCase()==='hidden'&&allowed.test(attrs.value||''))return attrs.value;
 }return null;
}
function publicCookies(headers){
 let values=[];
 if(typeof headers.getSetCookie==='function')values=headers.getSetCookie();
 else if(typeof headers.getAll==='function'){try{values=headers.getAll('Set-Cookie');}catch{}}
 if(!values.length){const h=headers.get('set-cookie');if(h)values=h.split(/,(?=\s*[A-Za-z0-9_.-]+=)/);}
 return values.map(v=>v.split(';')[0].trim()).filter(v=>/^[A-Za-z0-9_.-]+=[^\r\n;]{0,4096}$/.test(v)).slice(0,8).join('; ');
}
async function lookupPublicForm(provider,serial,fetchImpl,signal){
 const page=new URL(provider.formPage),dest=new URL(provider.url);
 if(page.origin!==dest.origin)throw new Error('form origin');
 let landing;
 try{landing=await fetchImpl(page,{method:'GET',redirect:'manual',signal,headers:{Accept:'text/html','Cache-Control':'no-cache'}});}catch{throw new Error('form_connection_failed');}
 if(landing.status>=300&&landing.status<400)throw new Error('form_redirect_'+landing.status);
 if(!landing.ok)throw new Error('form_http_'+landing.status);
 const cookies=publicCookies(landing.headers);let html;
 try{html=await readBounded(landing,262144);}catch{throw new Error('form_body_failed');}
 if(!html.includes(provider.formMarker))throw new Error('form changed');
 const token=publicFormToken(html,provider);if(!token)throw new Error('form token absent');
 if(provider.formNeedsCookie&&!cookies)throw new Error('form session absent');
 const params={...provider.params,[provider.param]:serial,[provider.formTokenParam]:token};
 const headers={Accept:provider.kind==='json'?'application/json':'text/html',Referer:page.href,'Cache-Control':'no-cache'};
 if(provider.formNavigate)headers.Origin=page.origin;else headers['X-Requested-With']='XMLHttpRequest';
 if(cookies)headers.Cookie=cookies;
 let body;
 if(provider.formMultipart){body=new FormData();for(const [k,v] of Object.entries(params))body.append(k,v);}
 else{headers['Content-Type']='application/x-www-form-urlencoded';body=new URLSearchParams(params).toString();}
 try{return await fetchImpl(dest,{method:'POST',redirect:'error',signal,headers,body});}catch{throw new Error('lookup_connection_failed');}
}
export async function lookupProvider(id,serial,fetchImpl=fetch){
 if(id==='tlc' && fetchImpl===fetch)fetchImpl=fetchTlc;
 if(id==='spc' && fetchImpl===fetch)fetchImpl=fetchSpc;
 const provider=SOURCES[id];if(!provider||!validSerial(serial))return {provider:id,status:'unverified'};
 const url=new URL(provider.pathSerial?provider.url+encodeURIComponent(serial):provider.url);
 const params=new URLSearchParams({...provider.params,...(provider.param?{[provider.param]:serial}:{})});
 const method=provider.method||'GET';
 if(method==='GET')for(const [k,v] of params)url.searchParams.set(k,v);
 try{
 const signal=AbortSignal.timeout(provider.formPage?14000:10000);
 const headers={Accept:provider.kind==='json'?'application/json':'text/html','Cache-Control':'no-cache'};
 let postBody;
 if(id==='vietson')headers.Referer=provider.url;
 if(provider.multipart){
   postBody=new FormData();
   for(const [key,value] of params)postBody.append(key,value);
 }else if(method==='POST'){
   headers['Content-Type']='application/x-www-form-urlencoded';
   postBody=params.toString();
 }
 const res=provider.formPage?await lookupPublicForm(provider,serial,fetchImpl,signal):await fetchImpl(url,{method,redirect:'error',signal,headers,...(method==='POST'?{body:postBody}:{} )});
 if(!res.ok&&!(provider.notFound404&&res.status===404))return {provider:id,status:'error',...(['spc','tlc','vietson'].includes(id)?{reason:'lookup_http_'+res.status}:{})};
 const body=await readBounded(res,provider.formNavigate||provider.multipart?262144:65536);
 const data=provider.kind==='json'?JSON.parse(body):body;
 const parsed=provider.parse(data,serial);
 if(!res.ok&&parsed.status!=='not_found')return {provider:id,status:'error'};
 return {provider:id,...parsed};
 }catch(error){
 if(id==='tlc'||id==='vietson'||id==='microstar'){
  const code=error?.cause?.code||error.code;
  const reason=['ERR_HTTP2_ERROR','ERR_HTTP2_STREAM_CANCEL','ERR_HTTP2_STREAM_ERROR','ERR_HTTP2_GOAWAY_SESSION','ERR_HTTP2_SESSION_ERROR','ERR_HTTP2_INVALID_SESSION','ERR_HTTP2_INVALID_CONNECTION_HEADERS','ERR_HTTP2_STREAM_CLOSED','ERR_HTTP2_SOCKET_UNBOUND','ABORT_ERR','ENOTFOUND','ECONNRESET','ECONNREFUSED','ETIMEDOUT','UND_ERR_CONNECT_TIMEOUT','UNABLE_TO_VERIFY_LEAF_SIGNATURE','CERT_HAS_EXPIRED','UNABLE_TO_GET_ISSUER_CERT_LOCALLY','ERR_TLS_CERT_ALTNAME_INVALID'].includes(code)?code:error.name==='TimeoutError'?'timeout':error.message==='incomplete'?'incomplete':error.message==='size'?'response_size':error.name==='TypeError'?'type_error':'connection_or_format';
  return {provider:id,status:'error',reason};
 }
 const diagnostic=String(error?.message||'');
 const safeReason=/^form_(?:http|redirect)_\d{3}$/.test(diagnostic)?diagnostic:['form_connection_failed','form_body_failed','lookup_connection_failed','form changed','form token absent','form session absent'].includes(diagnostic)?diagnostic.replaceAll(' ','_'):'source_connection_or_format';
 return {provider:id,status:'error',...(id==='spc'?{reason:safeReason}:{})};
}
}
export async function handleWarrantyRequest(request,fetchImpl=fetch){
 const origin=request.headers.get('origin'),own=new URL(request.url).origin;
 const allowed=origin===ALLOWED||origin===own;
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
 if(allowed){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Methods']='GET, POST, OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type';headers['Access-Control-Max-Age']='600';}
 const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers});
 if(origin&&!allowed)return json({error:'origin_not_allowed'},403);
 if(request.method==='OPTIONS')return new Response(null,{status:allowed?204:403,headers});
 if(request.method==='GET')return json({status:'ok',version:7,providers:Object.keys(SOURCES)});
 if(request.method!=='POST')return json({error:'method_not_allowed'},405);
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return json({error:'invalid_content_type'},415);
 let data;try{data=JSON.parse(await readBounded(request,2048));}catch{return json({error:'invalid_body'},400);}
 const {serial,providers,consent}=data||{};
 if(consent!==true||!validSerial(serial)||!Array.isArray(providers)||providers.length<1||providers.length>Object.keys(SOURCES).length||new Set(providers).size!==providers.length||!providers.every(p=>typeof p==='string'&&Object.hasOwn(SOURCES,p)))return json({error:'invalid_request'},400);
 // Best-effort per-isolate throttle. No serials are retained or logged by CheckBH.
 const ip=(request.headers.get('cf-connecting-ip')||request.headers.get('x-vercel-forwarded-for')||'unknown').slice(0,128),now=Date.now();
 for(const [k,v] of ipRates)if(now-v.time>=60000)ipRates.delete(k);
 if(ipRates.size>=2000&&!ipRates.has(ip))return json({error:'busy'},429);
 let rate=ipRates.get(ip);if(!rate){rate={time:now,count:0};ipRates.set(ip,rate);}
 if(rate.count+providers.length>Math.max(15,Object.keys(SOURCES).length*3)||inflight+providers.length>25)return json({error:'rate_limit'},429);
 rate.count+=providers.length;inflight+=providers.length;
 try{return json({results:await Promise.all(providers.map(id=>lookupProvider(id,serial,fetchImpl)))});}
 finally{inflight-=providers.length;}
}
