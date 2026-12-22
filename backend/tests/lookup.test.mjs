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
