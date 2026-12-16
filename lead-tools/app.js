const el=id=>document.getElementById(id);
function update(){
 const count=el('mode').value==='count',qty=el('qty');qty.disabled=count;
 const valid=count||qty.checkValidity();
 const spec={workflow:el('mode').value,platforms:[el('platform').value+'_sites'],country:[el('country').value],hasEmail:el('email').checked,hasPhone:el('phone').checked,dedupeByDomain:true};
 if(count)spec.countOnly=true;else{spec.outputPreset='contacts';spec.maxItems=qty.valueAsNumber}
 el('price').textContent=valid?'$'+(count?0:spec.maxItems*.003).toFixed(3).replace(/(\.\d\d)0$/,'$1'):'—';
 el('json').textContent=valid?JSON.stringify(spec,null,2):'Enter a whole number from 1 to 10,000.';
 el('copy').disabled=!valid;el('status').textContent='';
}
el('settings').oninput=update;update();
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('json').textContent);el('status').textContent='Copied. Paste into the JSON input on Apify.'}catch{el('status').textContent='Select the JSON above and copy it manually.'}};
function domains(value){
 const seen=new Set();
 for(const line of value.split(/\r?\n/)){
 const s=line.trim();if(!s||/\s|@/.test(s))continue;
 try{const u=new URL(/^https?:\/\//i.test(s)?s:'https://'+s);
 const host=u.hostname.toLowerCase().replace(/^www\./,'').replace(/\.$/,'');
 if(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host))seen.add(host)
 }catch{}
 }
 return [...seen]
}
el('dedup').onclick=()=>{const out=domains(el('raw').value);el('cleaned').textContent=out.join('\n');el('summary').textContent=out.length+' unique hostnames'};
