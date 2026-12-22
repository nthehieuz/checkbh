import {parseLinaco,parseLmc,parseKcc,parseDgw,parseMicrostar,parsePk,parseSonghung,parseMinhkhang} from './parsers.mjs';

export const SOURCES={
 linaco:{url:'https://sever.linaco.vn/api/Api.svc/web/TraCuuBaoHanhTheoSeria',param:'seria',kind:'json',parse:parseLinaco},
 lmc:{url:'https://baohanh.maytinhlmc.vn/api/lookup',param:'serial',kind:'json',parse:parseLmc},
 kccshop:{url:'https://kccshop.vn/tra-cuu-bao-hanh/ket-qua',param:'serial',kind:'html',parse:parseKcc},
 dgw:{url:'https://ict.digiworld.com.vn/index.php?module=search&view=serial&task=fetch_pages&raw=1',param:'serial_number',method:'POST',params:{page:'0'},kind:'html',parse:parseDgw},
 microstar:{url:'https://service.microstar.vn/tracuubaohanh.php',param:'search_term',params:{form_submitted:'1'},kind:'html',parse:parseMicrostar},
 pkcomputer:{url:'https://baohanh.pkcomputer.com.vn/api/warranties/search/',pathSerial:true,notFound404:true,kind:'json',parse:parsePk},
 songhung:{url:'https://songhung.vn/tra-cuu-bao-hanh',formPage:'https://songhung.vn/tra-cuu-bao-hanh',formToken:'_token',formMarker:'lookup-result',formTokenParam:'_token',formMultipart:true,param:'serial',kind:'json',parse:parseSonghung},
 minhkhang:{url:'https://minhkhangcomputer.vn/wp-admin/admin-ajax.php',formPage:'https://minhkhangcomputer.vn/kiem-tra-bao-hanh/',formToken:'devvn_baohanh_nonce',formMarker:'form_devvn_baohanh',formTokenParam:'nonce',params:{action:'check_guarantee_period'},param:'masp',kind:'json',parse:parseMinhkhang}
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
function publicFormToken(html,name){
 for(const m of html.matchAll(/<input\b[^>]*>/gi)){
  const attrs=Object.fromEntries(Array.from(m[0].matchAll(/([a-zA-Z_][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),a=>[a[1].toLowerCase(),a[2]??a[3]]));
  if(attrs.name===name&&attrs.type?.toLowerCase()==='hidden'&&/^[A-Za-z0-9_-]{6,256}$/.test(attrs.value||''))return attrs.value;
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
 const landing=await fetchImpl(page,{method:'GET',redirect:'error',signal,headers:{Accept:'text/html','Cache-Control':'no-cache'}});
 if(!landing.ok)throw new Error('form unavailable');
 const cookies=publicCookies(landing.headers),html=await readBounded(landing,262144);
 if(!html.includes(provider.formMarker))throw new Error('form changed');
 const token=publicFormToken(html,provider.formToken);if(!token)throw new Error('form token absent');
 const params={...provider.params,[provider.param]:serial,[provider.formTokenParam]:token};
 const headers={Accept:'application/json','X-Requested-With':'XMLHttpRequest',Referer:page.href,'Cache-Control':'no-cache'};
 if(cookies)headers.Cookie=cookies;
 let body;
 if(provider.formMultipart){body=new FormData();for(const [k,v] of Object.entries(params))body.append(k,v);}
 else{headers['Content-Type']='application/x-www-form-urlencoded';body=new URLSearchParams(params).toString();}
 return await fetchImpl(dest,{method:'POST',redirect:'error',signal,headers,body});
}
export async function lookupProvider(id,serial,fetchImpl=fetch){
 const provider=SOURCES[id];if(!provider||!validSerial(serial))return {provider:id,status:'unverified'};
 const url=new URL(provider.pathSerial?provider.url+encodeURIComponent(serial):provider.url);
 const params=new URLSearchParams({...provider.params,...(provider.param?{[provider.param]:serial}:{})});
 const method=provider.method||'GET';
 if(method==='GET')for(const [k,v] of params)url.searchParams.set(k,v);
 try{
 const signal=AbortSignal.timeout(provider.formPage?14000:10000);
 const headers={Accept:provider.kind==='json'?'application/json':'text/html','Cache-Control':'no-cache'};
 if(method==='POST')headers['Content-Type']='application/x-www-form-urlencoded';
 const res=provider.formPage?await lookupPublicForm(provider,serial,fetchImpl,signal):await fetchImpl(url,{method,redirect:'error',signal,headers,...(method==='POST'?{body:params.toString()}:{} )});
 if(!res.ok&&!(provider.notFound404&&res.status===404))return {provider:id,status:'error'};
 const body=await readBounded(res,65536);
 const data=provider.kind==='json'?JSON.parse(body):body;
 const parsed=provider.parse(data,serial);
 if(!res.ok&&parsed.status!=='not_found')return {provider:id,status:'error'};
 return {provider:id,...parsed};
 }catch{return {provider:id,status:'error'};}
}
export async function handleWarrantyRequest(request,fetchImpl=fetch){
 const origin=request.headers.get('origin'),own=new URL(request.url).origin;
 const allowed=origin===ALLOWED||origin===own;
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
 if(allowed){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Methods']='GET, POST, OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type';headers['Access-Control-Max-Age']='600';}
 const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers});
 if(origin&&!allowed)return json({error:'origin_not_allowed'},403);
 if(request.method==='OPTIONS')return new Response(null,{status:allowed?204:403,headers});
 if(request.method==='GET')return json({status:'ok',version:3,providers:Object.keys(SOURCES)});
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
