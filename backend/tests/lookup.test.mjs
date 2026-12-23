import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseLmc,parseLinaco,parseKcc} from '../lib/parsers.mjs';
import {lookupProvider,handleWarrantyRequest} from '../lib/lookup.mjs';
const sn='CHECKBH-SYNTHETIC-TEST'; // Synthetic fixtures, never sent to actual providers in these tests.
const now=new Date('2026-12-22T12:00:00+07:00');
test('LMC positive fixture: verifies serial, calculates date, strips sensitive fields',()=>{
 const r=parseLmc({found:true,data:{serial:sn,productName:'Test SSD',saleDate:'2026-11-22',warrantyMonths:24,customerName:'Private'},activeClaim:{phone:'Private'}},sn,now);
 assert.equal(r.warrantyStatus,'active');assert.equal(r.expiry,'2028-11-22');assert.equal(r.product,'Test SSD');assert.equal(r.customerName,undefined);assert.equal(r.activeClaim,undefined);
 assert.equal(parseLmc({found:true,data:{serial:'OTHER'}},sn).status,'unverified');assert.equal(parseLmc({found:false},sn).status,'not_found');
});
test('Linaco fixture: only known fields, not found versus unfamiliar shape',()=>{
 assert.equal(parseLinaco({d:'[]'},sn).status,'not_found');
 assert.equal(parseLinaco({d:JSON.stringify([{SoSeria:sn,TenHangHoa:'Test RAM',SoNgayBaoHanhConLai:50}])},sn).remainingDays,50);
 assert.equal(parseLinaco({d:'garbled'},sn).status,'unverified');
 assert.equal(parseLinaco({d:[{SoSeria:sn}]},sn).warrantyStatus,'unknown');
});
test('KCC fixture: explicit markers, exact serial, escaped external data',()=>{
 assert.equal(parseKcc('<div class="kcc-wty-notfound"></div>',sn).status,'not_found');
 assert.equal(parseKcc('<html>Login</html>',sn).status,'unverified');
 const html='<div class="kcc-wty-found"><table><tr><th>Serial</th><td>'+sn+'</td></tr><tr><th>Sản phẩm</th><td>Test &amp; SSD</td></tr><tr><th>Ngày hết hạn</th><td>22/12/2027</td></tr></table><span class="is-active">Còn bảo hành</span></div>';
 assert.equal(parseKcc(html,sn,now).product,'Test & SSD');assert.equal(parseKcc(html,sn,now).warrantyStatus,'active');assert.equal(parseKcc(html,'ABC',now).status,'unverified');
});
test('Network error not misrepresented as missing',async()=>{assert.equal((await lookupProvider('linaco',sn,async()=>new Response('',{status:403}))).status,'error');});
test('Lookup endpoint checks consent, payload, origin; calls only supported source',async()=>{
 const origin='https://nthehieuz.github.io';const req=(body,from=origin)=>new Request('https://example.com/api/lookup',{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(body)});
 let calls=0;const fake=async(url)=>{calls++;assert.equal(url.hostname,'baohanh.maytinhlmc.vn');return new Response('{"found":false}');};
 assert.equal((await handleWarrantyRequest(req({serial:sn,providers:['lmc']}),fake)).status,400);
 assert.equal((await handleWarrantyRequest(req({serial:sn,providers:['other'],consent:true}),fake)).status,400);
 assert.equal((await handleWarrantyRequest(req({serial:sn,providers:['lmc'],consent:true},'https://evil.example'),fake)).status,403);
 const r=await handleWarrantyRequest(req({serial:sn,providers:['lmc'],consent:true}),fake);assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),origin);assert.equal((await r.json()).results[0].status,'not_found');assert.equal(calls,1);
});

test('Digiworld distinguishes definite negative and verified matching table fixture',async()=>{
 const {parseDgw}=await import('../lib/parsers.mjs');
 assert.equal(parseDgw('<div class="message">Không tìm thấy sản phẩm</div>',sn).status,'not_found');
 const html='<table><tr><th>Serial</th><th>Tên sản phẩm</th><th>Ngày hết hạn</th></tr><tr><td>'+sn+'</td><td>TEST GPU</td><td>22/12/2027</td></tr></table>';
 assert.equal(parseDgw(html,sn,now).product,'TEST GPU');assert.equal(parseDgw(html,sn,now).warrantyStatus,'active');assert.equal(parseDgw(html,'OTHER',now).status,'unverified');
});
test('Viễn Sơn: full blank table is no_data, model and warranty are allowed fields',async()=>{
 const {parseMicrostar}=await import('../lib/parsers.mjs');
 const html=(name,model,war)=>'<div class="ketqua"></div><table>'+[['Category',''],['Brand',''],['Item Model',model],['Item Name',name],['Warranty',war]].map(([k,v])=>'<tr><td>'+k+'</td><td>'+v+'</td></tr>').join('')+'</table>';
 assert.equal(parseMicrostar(html('','',''),sn,now).status,'no_data');
 const r=parseMicrostar(html('Test GPU','Test model','22/12/2027'),sn,now);
 assert.equal(r.warrantyStatus,'active');assert.equal(r.serialFromRequest,true);
});
test('Digiworld uses only public read-only lookup POST fields',async()=>{
 const r=await lookupProvider('dgw',sn,async(url,options)=>{
  assert.equal(url.hostname,'ict.digiworld.com.vn');assert.equal(options.method,'POST');assert.equal(new URLSearchParams(options.body).get('serial_number'),sn);assert.equal(new URLSearchParams(options.body).get('page'),'0');return new Response('<div class="message">Không tìm thấy sản phẩm</div>');
 });assert.equal(r.status,'not_found');
});
test('PKComputer anonymous public lookup, explicit 404 only, normalizes warranty fields',async()=>{
 const {parsePk}=await import('../lib/parsers.mjs');
 const record={serialNumber:sn,productName:'Test mainboard',invoiceDate:'2026-12-01',warrantyPeriodMonths:36,warrantyExpiryDate:'2029-12-01',customerName:'Private'};
 const result=parsePk(record,sn,now);assert.equal(result.status,'found');assert.equal(result.warrantyStatus,'active');assert.equal(result.customerName,undefined);
 assert.equal(parsePk(record,'OTHER',now).status,'unverified');
 const r=await lookupProvider('pkcomputer',sn,async(url,opt)=>{assert.equal(url.pathname,'/api/warranties/search/'+sn);assert.equal(opt.method,'GET');return new Response('{"message":"Warranty not found"}',{status:404});});
 assert.equal(r.status,'not_found');
 assert.equal((await lookupProvider('pkcomputer',sn,async()=>new Response('{"message":"Other"}',{status:404}))).status,'error');
});
test('Song Hùng public read-only form flow uses only fresh anonymous session and token',async()=>{
 const calls=[];const r=await lookupProvider('songhung',sn,async(url,opt)=>{
 calls.push(opt.method);assert.equal(url.hostname,'songhung.vn');
 if(opt.method==='GET')return new Response('<div id="lookup-result"></div><input type="hidden" name="_token" value="MOCKTOKEN123">',{headers:{'Set-Cookie':'session=mock; HttpOnly; Path=/'}});
 assert.equal(opt.headers.Cookie,'session=mock');assert.equal(opt.body.get('_token'),'MOCKTOKEN123');assert.equal(opt.body.get('serial'),sn);
 return new Response(JSON.stringify({html:'<p>Không tìm thấy thông tin sản phẩm!</p>'}));
 });assert.deepEqual(calls,['GET','POST']);assert.equal(r.status,'not_found');
});
test('Minh Khang public form flow parses explicit false response, fails closed if nonce absent',async()=>{
 const r=await lookupProvider('minhkhang',sn,async(url,opt)=>{
 assert.equal(url.hostname,'minhkhangcomputer.vn');
 if(opt.method==='GET')return new Response('<form class="form_devvn_baohanh"><input type="hidden" name="devvn_baohanh_nonce" value="MOCKTOKEN456"></form>');
 const params=new URLSearchParams(opt.body);assert.equal(params.get('action'),'check_guarantee_period');assert.equal(params.get('nonce'),'MOCKTOKEN456');assert.equal(params.get('masp'),sn);
 return new Response('{"success":false}');
 });assert.equal(r.status,'not_found');
 let calls=0;assert.equal((await lookupProvider('minhkhang',sn,async()=>{calls++;return new Response('<form class="form_devvn_baohanh"></form>');})).status,'error');assert.equal(calls,1);
});
test('HTML fragments only allow matching product tables, ignore other customer fields',async()=>{
 const {parseSonghung,parseMinhkhang}=await import('../lib/parsers.mjs');
 const html='<table><tr><td>Serial</td><td>'+sn+'</td></tr><tr><td>Tên sản phẩm</td><td>Test board</td></tr><tr><td>Ngày hết hạn</td><td>22/12/2027</td></tr><tr><td>Tên khách hàng</td><td>Private</td></tr></table>';
 assert.equal(parseSonghung({html},sn,now).warrantyStatus,'active');
 assert.equal(parseMinhkhang({success:true,data:html},'OTHER',now).status,'unverified');
 assert.equal(parseMinhkhang({success:true,data:html},sn,now).product,'Test board');
 assert.equal(parseMinhkhang({success:false,data:'Nonce error'},sn,now).status,'unverified');
});

test('SPC result shape from official screenshot, with synthetic serial and product code',async()=>{
 const {parseSpc}=await import('../lib/parsers.mjs');
 const html='<table><tr><td>Ngày mua</td><td>30-09-2023</td></tr><tr><td>Mã sản phẩm</td><td>TEST-BOARD</td></tr><tr><td>Serial</td><td>'+sn+'</td></tr><tr><td>Thông tin bảo hành</td><td>Hết bảo hành</td></tr><tr><td>Bảo hành đến</td><td>30-09-2026</td></tr><tr><td>Thời hạn bảo hành</td><td>36 Tha\u0301ng</td></tr></table>';
 const r=parseSpc(html,sn,now);assert.equal(r.status,'found');assert.equal(r.warrantyStatus,'expired');assert.equal(r.productCode,'TEST-BOARD');assert.equal(r.purchaseDate,'2023-09-30');assert.equal(r.expiry,'2026-09-30');assert.equal(r.months,36);
 assert.equal(parseSpc(html,'OTHER',now).status,'unverified');assert.equal(parseSpc('<p>Form</p>',sn,now).status,'unverified');
});
test('SPC product warranty form selects correct fresh Rails token (not the repair form)',async()=>{
 const calls=[];const r=await lookupProvider('spc',sn,async(url,opt)=>{
 assert.equal(url.origin,'https://spc.com.vn');assert.equal(url.pathname,'/checkserial');calls.push(opt.method);
 if(opt.method==='GET')return new Response('<div class="checkserial_page"><form action="/checkserial" method="post"><input type="hidden" name="authenticity_token" value="MOCKREPAIR123"><input name="warranty_code"></form><form action="/checkserial" method="post"><input type="hidden" name="authenticity_token" value="MOCK+TOKEN/ABC=="><input type="text" name="serialcode"></form></div>',{headers:{'Set-Cookie':'spc_session=mock; HttpOnly; Path=/'}});
 assert.equal(opt.headers.Cookie,'spc_session=mock');assert.equal(opt.headers.Origin,'https://spc.com.vn');
 const params=new URLSearchParams(opt.body);assert.equal(params.get('authenticity_token'),'MOCK+TOKEN/ABC==');assert.equal(params.get('serialcode'),sn);assert.equal(params.get('checktype'),'info');assert.equal(params.has('warranty_code'),false);
 return new Response('<table><tr><td>Serial</td><td>'+sn+'</td></tr><tr><td>Mã sản phẩm</td><td>TEST-BOARD</td></tr><tr><td>Thông tin bảo hành</td><td>Hết bảo hành</td></tr><tr><td>Bảo hành đến</td><td>30-09-2026</td></tr></table>');
 });assert.deepEqual(calls,['GET','POST']);assert.equal(r.status,'found');assert.equal(r.warrantyStatus,'expired');
});
test('SPC rejects a missing fresh session and avoids second form',async()=>{
 let calls=0;
 const r=await lookupProvider('spc',sn,async()=>{calls++;return new Response('<div class="checkserial_page"><form action="/checkserial" method="post"><input type="hidden" name="authenticity_token" value="MOCKTOKEN123"><input name="serialcode"></form></div>');});
 assert.equal(r.status,'error');assert.equal(calls,1);
});

test('SPC differentiates safe landing request diagnostics without logging data',async()=>{
 const failure=await lookupProvider('spc',sn,async()=>{throw new Error('private source error');});
 assert.equal(failure.reason,'form_connection_failed');
 const redirect=await lookupProvider('spc',sn,async()=>new Response(null,{status:302,headers:{Location:'https://example.com/'}}));
 assert.equal(redirect.reason,'form_redirect_302');
});

test('TLC only looks up products and rejects an empty response',async()=>{
 const r=await lookupProvider('tlc',sn,async (url,opt)=>{
  assert.equal(url.origin,'https://www.thuylinh.vn');
  assert.equal(url.pathname,'/global/getsanpham.asp');
  assert.equal(url.searchParams.get('code'),sn);
  assert.equal(opt.method,'GET');
  return new Response('');
 });
 assert.equal(r.status,'unverified');
});
test('Viet Son submits search only and never assumes an empty response is an expired warranty',async()=>{
 const r=await lookupProvider('vietson',sn,async(url,opt)=>{
   assert.equal(url.origin,'https://www.vietsontdc.com');
   assert.equal(opt.method,'POST');
   assert.deepEqual([...opt.body.entries()],[['search',sn]]);
   return new Response('<div class="warranty-results-area"></div>');
 });
 assert.equal(r.status,'unverified');
});
test('Live TLC lookup using an authorized serial supplied at runtime',{skip:!process.env.CHECKBH_TLC_SERIAL},async()=>{
 const result=await lookupProvider('tlc',process.env.CHECKBH_TLC_SERIAL);
 assert.equal(result.status,'found');
 assert.ok(result.serial===process.env.CHECKBH_TLC_SERIAL);
 assert.ok(result.productCode&&result.product&&result.expiry&&result.months);
});
