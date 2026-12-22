import {parseLinaco,parseLmc,parseKcc,parseDgw,parseMicrostar} from './parsers.mjs';

export const SOURCES={
 linaco:{url:'https://sever.linaco.vn/api/Api.svc/web/TraCuuBaoHanhTheoSeria',param:'seria',kind:'json',parse:parseLinaco},
 lmc:{url:'https://baohanh.maytinhlmc.vn/api/lookup',param:'serial',kind:'json',parse:parseLmc},
 kccshop:{url:'https://kccshop.vn/tra-cuu-bao-hanh/ket-qua',param:'serial',kind:'html',parse:parseKcc},
 dgw:{url:'https://ict.digiworld.com.vn/index.php?module=search&view=serial&task=fetch_pages&raw=1',param:'serial_number',method:'POST',params:{page:'0'},kind:'html',parse:parseDgw},
 microstar:{url:'https://service.microstar.vn/tracuubaohanh.php',param:'search_term',params:{form_submitted:'1'},kind:'html',parse:parseMicrostar}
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
export async function lookupProvider(id,serial,fetchImpl=fetch){
 const provider=SOURCES[id];if(!provider||!validSerial(serial))return {provider:id,status:'unverified'};
 const url=new URL(provider.url);
 const params=new URLSearchParams({...provider.params,[provider.param]:serial});
 const method=provider.method||'GET';
 if(method==='GET')for(const [k,v] of params)url.searchParams.set(k,v);
 try{
 const signal=AbortSignal.timeout(10000);
 const headers={Accept:provider.kind==='json'?'application/json':'text/html','Cache-Control':'no-cache'};
 if(method==='POST')headers['Content-Type']='application/x-www-form-urlencoded';
 const res=await fetchImpl(url,{method,redirect:'error',signal,headers,...(method==='POST'?{body:params.toString()}:{} )});
 if(!res.ok)return {provider:id,status:'error'};
 const body=await readBounded(res,65536);
 const data=provider.kind==='json'?JSON.parse(body):body;
 return {provider:id,...provider.parse(data,serial)};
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
 if(request.method==='GET')return json({status:'ok',version:2,providers:Object.keys(SOURCES)});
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
 if(rate.count+providers.length>15||inflight+providers.length>25)return json({error:'rate_limit'},429);
 rate.count+=providers.length;inflight+=providers.length;
 try{return json({results:await Promise.all(providers.map(id=>lookupProvider(id,serial,fetchImpl)))});}
 finally{inflight-=providers.length;}
}
