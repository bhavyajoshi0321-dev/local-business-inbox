'use strict';
const $=id=>document.getElementById(id), C=Inbox;
const fixture=[
 ['Juniper Demo Bakery','I need a simple cake catalogue and a way to request custom orders.'],
 ['Orbit Demo Repairs','Customers ask whether we repair their model before coming in. Could a site make that clearer?'],
 ['Cedar Demo Studio','Can new clients see work examples and request a consultation?'],
 ['Mango Demo Fitness','We want class schedules and a quick way to ask about trial sessions.']
];
const seed=()=>fixture.map(([business,notes],i)=>({business,notes,contact:'Demo visitor '+(i+1),status:C.statuses[i],followup:i<2?C.date():''}));
const form=$('form'), split=$('list').parentElement, small=matchMedia('(max-width:700px)');
let rows, dueOnly=false, active=0, open=false, editing=-1, pending=[], lastDeleted=null;
const notice=s=>{$('notice').textContent=s};
const el=(tag,value='',className='')=>{const e=document.createElement(tag);e.textContent=value;if(className)e.className=className;return e};
const btn=(title,className,action)=>{const b=el('button',title,className);b.type='button';b.onclick=action;return b};
function tag(stage){const t=el('span',stage,'tag');t.dataset.stage=stage;return t}
try{rows=C.load(localStorage,seed());if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.business!=='string'||typeof r.contact!=='string'||!C.statuses.includes(r.status)||typeof r.followup!=='string'||typeof r.notes!=='string'))throw Error();}catch{rows=seed();notice('Local storage unavailable or invalid. Showing sample enquiries.')}
for(const stage of C.statuses){$('filter').append(new Option(stage,stage));form.elements.status.append(new Option(stage,stage))}
function apply(message,focus){
 localStorageSave(message);render();
 if(focus)requestAnimationFrame(()=>$(focus)?.focus({preventScroll:true}));
}
function localStorageSave(message){try{C.save(localStorage,rows);notice(message)}catch{notice('Could not save to browser storage. Export CSV to keep a backup.')}}
function resetFilters(){dueOnly=false;$('filter').value='All';$('search').value=''}
function setView(isDue){dueOnly=isDue;open=false;render();notice(isDue?'Showing enquiries with follow-ups due today or earlier.':'Showing all enquiries.')}
$('all-view').onclick=()=>setView(false); $('due-jump').onclick=()=>setView(true);
function updateUndo(){
 $('deletion').hidden=!lastDeleted;
 $('deletion-message').textContent=lastDeleted?'Deleted '+lastDeleted.row.business+'.':'';
}
$('undo-delete').onclick=()=>{
 if(!lastDeleted)return;
 const {index,row}=lastDeleted;
 lastDeleted=null;updateUndo();
 active=Math.min(index,rows.length);
 rows.splice(active,0,row);
 resetFilters();open=false;
 apply(row.business+' restored.','lead-'+active);
};
function render(){
 const search=$('search').value.toLowerCase().trim(), stage=$('filter').value, list=$('list'), detail=$('detail');
 const matches=rows.map((r,i)=>({r,i})).filter(({r})=>(stage==='All'||r.status===stage)&&(!dueOnly||C.due(r))&&Object.values(r).join(' ').toLowerCase().includes(search));
 const totalDue=rows.filter(r=>C.due(r)).length;
 $('count').textContent=matches.length; $('due-count').textContent=totalDue;
 $('all-view').setAttribute('aria-pressed',String(!dueOnly));$('due-jump').setAttribute('aria-pressed',String(dueOnly));
 if(!matches.some(item=>item.i===active)){active=matches[0]?.i??-1;open=false}
 split.classList.toggle('detail-open',open&&active>=0);list.replaceChildren();detail.replaceChildren();
 for(const {r,i} of matches){
  const item=el('article'), entry=btn('','lead',()=>{active=i;open=true;render();if(small.matches){$('lead-heading')?.focus({preventScroll:true});$('detail').scrollIntoView({block:'nearest'})}else $('lead-'+i)?.focus({preventScroll:true})});
  entry.id='lead-'+i;entry.setAttribute('aria-current',String(i===active));
  const detailText=el('span'), initial=el('span',r.business.trim().split(/\s+/).slice(0,2).map(a=>Array.from(a)[0]).join('').toUpperCase(),'initials');initial.setAttribute('aria-hidden','true');
  detailText.append(el('strong',r.business),el('small',C.due(r)?'Follow-up due':r.followup?'Follow-up: '+r.followup:r.contact));
  entry.append(initial,detailText,tag(r.status));item.append(entry);list.append(item);
 }
 if(active<0){
  const msg=el('div','','empty');msg.append(el('strong',dueOnly?'Nothing due in this view.':'No enquiries match.'),el('p','Clear the filters to see the rest of your inbox.'),btn('Clear filters','',()=>{resetFilters();render();$('search').focus()}));list.append(msg);
  detail.append(el('p','Select an enquiry to see its details.','muted'));return;
 }
 const r=rows[active], idx=active;
 const heading=el('h3',r.business);heading.id='lead-heading';heading.tabIndex=-1;
 const back=btn('← Back to enquiries','back',()=>{open=false;render();$('lead-'+active)?.focus()});
 const brief=el('div','','brief');brief.append(el('div','ENQUIRY NOTE','eyebrow'),el('p',r.notes||'No notes yet.'));
 const status=el('select');status.id='lead-status';for(const s of C.statuses)status.append(new Option(s,s));status.value=r.status;
 status.onchange=()=>{rows[idx]=C.transition(r,status.value);apply(r.business+' moved to '+status.value+'.',dueOnly?'due-jump':'lead-status')};
 const date=el('input');date.type='date';date.id='lead-followup';date.value=r.followup;
 const statusLabel=el('label','Stage'), dateLabel=el('label','Next follow-up'), fields=el('div','','fields');
 statusLabel.append(status);dateLabel.append(date);fields.append(statusLabel,dateLabel,btn('Use today','quick-date',()=>{date.value=C.date();date.focus()}));
 const actions=el('div','','actions'), save=btn('Save follow-up','primary',()=>{if(!date.reportValidity())return;rows[idx]={...r,followup:date.value};apply(date.value?(C.due(rows[idx])?'Follow-up saved. This lead is now in Due now.':'Follow-up saved for '+date.value+'.'):'Follow-up cleared.',dueOnly?'due-jump':'save-followup')});save.id='save-followup';
 const edit=btn('Edit lead','',()=>openEditor(idx));
 const remove=btn('Delete','remove',()=>{
  const [row]=rows.splice(idx,1);lastDeleted={row,index:idx};active=-1;open=false;
  apply('');updateUndo();$('undo-delete').focus();
 });
 actions.append(save,edit,remove);
 detail.append(back,el('p','LEAD BRIEF','eyebrow'),heading,el('p',r.contact+(C.due(r)?' · Follow-up due':''),'meta'),tag(r.status),brief,fields,actions);
}
const templates=[
 {business:'Maple Demo Cycle Shop',contact:'Demo visitor',notes:'I need a service page and an easy way to request a bike tune-up.'},
 {business:'Atlas Demo Print Studio',contact:'Demo visitor',notes:'Can customers browse paper options and request a quote?'},
 {business:'Willow Demo Tutors',contact:'Demo visitor',notes:'I need a course catalogue with trial lesson requests.'}
];
$('simulate').onclick=()=>{
 const sample=templates.find(t=>!rows.some(r=>r.business===t.business));
 if(!sample){notice('All three sample enquiries are already in your inbox.');return}
 rows.unshift({...sample,status:'New',followup:''});active=0;open=true;resetFilters();
 apply(sample.business+' arrived. Set its follow-up to today to see it in Due now.');
 $('lead-heading').focus({preventScroll:true});$('detail').scrollIntoView({block:'nearest'});
};
for(const id of ['search','filter'])$(id).oninput=()=>{open=false;render()};
function openEditor(i){
 editing=i;const r=rows[i]||{business:'',contact:'',status:'New',followup:'',notes:''};
 for(const k of Object.keys(r))form.elements[k].value=r[k];
 $('editorTitle').textContent=i<0?'Add fictional lead':'Edit lead';$('editor').showModal();
}
$('add').onclick=()=>openEditor(-1);$('cancel').onclick=()=>$('editor').close();
form.onsubmit=e=>{
 e.preventDefault();const r=Object.fromEntries(new FormData(form));r.business=r.business.trim();r.contact=r.contact.trim();
 if(!r.business||!r.contact){notice('Enter a business and fictional contact.');return}
 if(C.review(rows.filter((_,i)=>i!==editing),[r])[0].duplicate&&!confirm('Possible duplicate. Keep anyway?'))return;
 if(editing<0){rows.unshift(r);active=0}else{rows[editing]=r;active=editing}
 resetFilters();open=true;$('editor').close();apply('Lead saved.','lead-heading');
};
$('reset').onclick=()=>{if(confirm('Replace all local leads with fictional samples?')){rows=seed();active=0;open=false;lastDeleted=null;updateUndo();resetFilters();apply('Sample enquiries restored.','all-view')}};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([C.csv(rows)],{type:'text/csv'})),a=el('a');a.href=url;a.download='local-business-inbox.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);notice('Exported all local leads.')};
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{
 try{const file=$('file').files[0];if(!file)return;if(file.size>2e6)throw Error('CSV exceeds 2 MB');pending=C.review(rows,C.parse(await file.text()));const box=$('reviewRows');box.replaceChildren();if(!pending.length){notice('The CSV contains no lead rows.');return}
 for(const [{r,duplicate},i] of pending.map((item,i)=>[item,i])){
  const label=el('label'),c=el('input');c.type='checkbox';c.checked=!duplicate;c.dataset.index=i;label.append(c,document.createTextNode(r.business+' / '+r.contact+(duplicate?' — possible duplicate':'')));box.append(label);
 }
 $('review').showModal();
 }catch(e){notice('Import rejected: '+e.message)}finally{$('file').value=''}
};
$('cancelImport').onclick=()=>$('review').close();
$('confirmImport').onclick=()=>{const selected=[...$('reviewRows').querySelectorAll('input:checked')].map(c=>pending[+c.dataset.index].r);rows.push(...selected);$('review').close();resetFilters();open=false;apply('Imported '+selected.length+' lead'+(selected.length===1?'':'s')+'.','search')};
render();
