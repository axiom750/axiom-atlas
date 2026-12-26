const root=document.querySelector('#root')
const $=s=>root.querySelector(s)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const sections={directory:'Directory',digest:'Digest',cheatsheets:'Cheatsheets'}
const icons={
  logo:'M2 7 12 2l10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  directory:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  digest:'M5 3h15v18H5z M3 7h4M3 12h4M3 17h4M10 8h6M10 12h4',
  cheatsheets:'M3 4h18v16H3z M7 9l3 3-3 3M13 15h4',
  search:'M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',
  bookmark:'M6 3h12v18l-6-4-6 4z',
  link:'M9 15l6-6 M10 6l2-2a5.65 5.65 0 0 1 8 8l-3 3 M14 18l-2 2a5.65 5.65 0 0 1-8-8l3-3',
  edit:'M4 16 17 3l4 4-13 13-5 1z M14 6l4 4',
  copy:'M9 9h11v12H9z M5 15H3V3h12v2',
  clock:'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  focus:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  git:'M12 2l10 10-10 10L2 12z M8 6l8 8M11 9v7M10 16h2M15 14h2',
  code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  database:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0',
  leaf:'M4 17C1 3 14 8 21 2c1 14-6 21-17 15zM3 21l12-11',
  menu:'M3 6h18M3 12h18M3 18h18'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
const topicIcon=t=>icon(({Git:'git',GitLab:'git',PostgreSQL:'database',Linux:'cheatsheets','Spring Boot':'leaf',Docker:'logo'})[t]||'code')
let owner=false,section='directory',id='',saved=false,filter='',request=0,timer,current
const endpoint=()=>owner?'/library':'/learn'
function notice(message){
  $('#notice').textContent=message
  clearTimeout(notice.timeout)
  notice.timeout=setTimeout(()=>$('#notice').textContent='',4000)
}
async function api(path,method='GET',data){
  const headers={}
  if(method!=='GET'){
    const token=await api('/auth/csrf')
    headers[token.headerName]=token.token
  }
  if(data && !(data instanceof URLSearchParams)){
    headers['Content-Type']='application/json'
    data=JSON.stringify(data)
  }
  const res=await fetch('/api'+path,{method,headers,body:data,cache:'no-store'})
  if(res.status===401&&owner){location.reload();throw Error('Sign in again')}
  if(!res.ok)throw Error(res.status===401?'Check your username and password.':res.status===404?'This lesson is private or no longer available.':'Request failed ('+res.status+'). Try again.')
  return res.status===204?null:res.json()
}
function showMarkdown(container,html,reader=false){
  // Only the server's sanitized rendered_html belongs here, never the raw body.
  container.innerHTML=html
  container.querySelectorAll('table').forEach(table=>{
    const scroll=document.createElement('div')
    scroll.className='table-scroll'
    table.replaceWith(scroll)
    scroll.append(table)
  })
  container.querySelectorAll('pre').forEach(pre=>{
    const wrapper=document.createElement('div')
    wrapper.className='code'
    wrapper.innerHTML='<div><span>Code</span>'+(reader?button('copy',icon('copy')+' Copy'):'')+'</div>'
    pre.replaceWith(wrapper)
    wrapper.append(pre)
  })
}
function renderBlocks(blocks,content){
  let heading=0
  const inline=value=>esc(value).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>')
  return '<div class="layout-content">'+blocks.map(block=>{
    const value=String(content[block.id]??'').trim()
    if(block.type==='divider')return '<hr class="block-divider">'
    if(!value)return ''
    if(block.type==='heading')return `<h2 id="h${++heading}">${esc(value)}</h2>`
    if(block.type==='code')return `<div class="code"><div><span>›_ &nbsp; ${esc(block.label)}</span><button type="button" data-action="copy">${icon('copy')} Copy</button></div><pre><code>${esc(value)}</code></pre></div>`
    if(block.type==='checklist')return '<ul class="checklist">'+value.split('\n').filter(Boolean).map(item=>`<li>${inline(item.replace(/^\s*-\s*/,''))}</li>`).join('')+'</ul>'
    const paragraphs=value.split(/\n\s*\n/).map(part=>`<p>${part.split('\n').map(inline).join('<br>')}</p>`).join('')
    return block.type==='callout'?`<div class="callout"><strong>${esc(block.label)}</strong>${paragraphs}</div>`:paragraphs
  }).join('')+'</div>'
}
function shell(){
  root.innerHTML=`<header><a class="brand" href="/"><i>${icon('logo')}</i>AxiomAtlas</a>
    <nav>${Object.entries(sections).map(([k,v])=>`<button data-section="${k}">${icon(k)}${v}${!owner&&k!=='directory'?icon('lock'):''}</button>`).join('')}</nav>
    <div class="search">${icon('search')}<input type="search" placeholder="Search library…" aria-label="Search library" maxlength="250"><kbd>Ctrl K</kbd></div>
    <button class="auth" data-action="auth">${owner?'Sign out':icon('lock')+' Admin'}</button></header>
    <div id="notice" role="status"></div>
    <main><aside></aside><div class="reader"></div><div class="rail"></div></main>`
  $('input').oninput=()=>{
    request++;clearTimeout(timer);id=filter='';saved=false
    timer=setTimeout(refresh,150)
  }
}
const search=()=>$('input[type=search]').value.trim()
function route(){
  const u=new URL(location.href)
  section=owner&&Object.hasOwn(sections,u.searchParams.get('section'))?u.searchParams.get('section'):'directory'
  id=u.searchParams.get('entry')||''
  saved=false;filter='';$('input').value=''
  refresh()
}
function go(s,entry=''){
  history.pushState(null,'','/?section='+s+(entry?'&entry='+encodeURIComponent(entry):''))
  route();window.scrollTo(0,0)
}
const button=(act,label,cls='')=>`<button type="button" class="${cls}" data-action="${act}">${label}</button>`

function graph(){
  return `<figure aria-label="A feature branch diverges from main and merges back">
  <svg viewBox="0 0 580 144" role="img"><defs><pattern id="grid" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1" fill="#dad8f7"/></pattern></defs>
  <rect width="580" height="144" fill="url(#grid)"/>
  <path d="M46 48H536" stroke="#6555d9" stroke-width="4" fill="none"/>
  <path d="M141 48C180 48 165 105 220 105H357C401 105 394 48 440 48" stroke="#e58b39" stroke-width="4" fill="none"/>
  ${[46,141,291,440,536,220,357].map((x,i)=>`<circle cx="${x}" cy="${i<5?48:105}" r="8" stroke="${i<5?'#6555d9':'#e58b39'}" stroke-width="4" fill="white"/>`).join('')}
  <g font-family="monospace" font-size="13" font-weight="bold"><text x="28" y="26" fill="#5342bb">main</text><text x="259" y="128" fill="#ac581a">feature</text><text x="417" y="26" fill="#5342bb">merge</text></g></svg></figure>`
}
let results=[]
async function refresh(){
 const token=++request,q=search()
 try{
  const all=await api(endpoint()+'?q='+encodeURIComponent(q))
  if(token!==request)return
  const rows=all.filter(x=>(q||x.section===section)&&(!saved||x.bookmarked))
  if(section==='directory'&&!q)rows.sort((a,b)=>a.topic.localeCompare(b.topic)||a.title.localeCompare(b.title))
  const topics=[...new Set(rows.map(x=>x.topic))]
  if(!topics.includes(filter))filter=''
  results=rows.filter(x=>!filter||x.topic===filter)
  const active=id?results.find(x=>x.id===id):(!q&&results.find(x=>x.id==='doc-0'))||results[0]
  root.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.section===section))
  $('aside').innerHTML=`<div class="line"><small>${q?'Results':sections[section]}</small><span>${results.length}</span></div>
    ${owner?`<div class="line tools">${button('new','＋ New '+({directory:'lesson',digest:'note',cheatsheets:'sheet'})[section],'primary') }${button('saved',icon('bookmark')+' Saved',saved?'active':'')}</div><button class="layout-manage" data-action="layouts">${icon('menu')} Manage layouts</button>`:''}
    <select aria-label="Filter topics"><option value="">All topics</option>${topics.map(t=>`<option ${t===filter?'selected':''}>${esc(t)}</option>`).join('')}</select>
    <select class="entry-picker" aria-label="Choose lesson">${results.length?results.map(x=>`<option value="${esc(x.id)}" ${x===active?'selected':''}>${esc(x.topic)} · ${esc(x.title)}</option>`).join(''):'<option value="">No lessons found</option>'}</select>
    <div class="items">${results.map((x,i)=>`<button data-row="${i}" class="${x===active?'chosen':''}"><i data-color="${i%6}">${topicIcon(x.topic)}</i><span>${esc(x.topic)}<em>${q?sections[x.section]+' · ':''}${esc(x.title)}</em></span>${owner&&!x.published?icon('lock'):''}</button>`).join('')}</div>`
  $('select').onchange=e=>{filter=e.target.value;id='';refresh()}
  $('.entry-picker').onchange=e=>{const x=results.find(x=>x.id===e.target.value);if(x)readEntry(x)}
  $('.rail').innerHTML=''
  current=null
  if(!active){
    $('.reader').innerHTML=`<h1>${id?'Lesson unavailable':saved?'No saved entries':q?'No results':'Your '+sections[section]}</h1>
    <p>${id?'This entry may be private or deleted.':q?'Try a different keyword or clear your filters.':'Capture a lesson, an idea or a fix you want to remember.'}</p>
    ${button('reset','View all','soft')} ${owner?button('new','Create entry','primary'):button('auth','Admin sign in')}`
    return
  }
  const x=await api(endpoint()+'/'+active.id)
  if(token!==request)return
  current=x
  const next=results[results.indexOf(active)+1],prev=results[results.indexOf(active)-1]
  $('.reader').innerHTML=`<div class="line"><div class="crumb">${icon(x.section)} ${sections[x.section]} <span>›</span> ${esc(x.topic)}</div>
   <div class="actions">${button('link',icon('link')+'<span>Copy link</span>') }${owner?button('mark',icon('bookmark'),x.bookmarked?'active':'')+button('edit',icon('edit')+' Edit','soft'):''}</div></div>
   <article><h1>${esc(x.title)}</h1>
   <div class="meta">${icon('clock')} ${Math.ceil(x.body.split(/\s+/).length/200)} min read <span>·</span> ${x.published?'Public lesson':icon('lock')+' Private'} ${x.tags?' · '+esc(x.tags):''}</div>
   <div class="body" id="overview">${x.layout_json?renderBlocks(JSON.parse(x.layout_json),JSON.parse(x.content_json||'{}')):''}</div>
   <div class="pager">${prev?button('prev','← '+esc(prev.title)):''}${next?button('next',esc(next.title)+' →'):''}</div></article>`
  if(!x.layout_json){
    const overview=$('#overview')
    if(typeof x.rendered_html==='string')showMarkdown(overview,x.rendered_html,true)
    else {
      // Keep the raw source readable during a backend rollout.
      overview.style.whiteSpace='pre-wrap'
      overview.textContent=x.body
    }
  }
  if(x.id==='doc-0'&&x.title==='Reading commit history')$('#overview h2')?.insertAdjacentHTML('beforebegin',graph())
  const heads=[...root.querySelectorAll('#overview :is(h1,h2,h3,h4,h5,h6)')]
  heads.forEach((h,i)=>h.id='h'+(i+1))
  $('.rail').innerHTML=`<small>On this page</small><a href="#overview">Overview</a>${heads.map(h=>`<a href="#${h.id}">${esc(h.textContent)}</a>`).join('')}
  <hr>${button('focus',icon('focus')+' Focus mode')}${button('size','Aa &nbsp; Text size')}
  ${owner&&x.section==='directory'?button('privacy',x.published?'Make private':'Publish lesson','soft'):''}`
  if($('#overview .copy'))$('#overview .copy').title='Copy code'
  if($('[data-action=mark]'))$('[data-action=mark]').title=x.bookmarked?'Remove bookmark':'Bookmark'
 }catch(e){notice(e.message)}
}
function modal(html){
 const d=document.createElement('dialog')
 root.append(d)
 d.innerHTML='<form>'+html+'<p role="alert"></p></form>'
 d.onclose=()=>d.remove()
 d.showModal()
 return d
}
function signIn(target){
 const d=modal(`<div class="line"><h2>Admin sign in</h2>${button('cancel','×')}</div>
 <label>Username<input name="username" autocomplete="username" value="admin" required></label>
 <label>Password<input name="password" type="password" autocomplete="current-password" required></label>
 <button class="primary">Sign in</button>`)
 d.querySelector('[name=password]').focus()
 d.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  try{
   await api('/auth/login','POST',new URLSearchParams(new FormData(e.target)))
   d.close();owner=true;shell();go(target||section,target?'':id)
  }catch(e){d.querySelector('[role=alert]').textContent=e.message}
 }
}

function editor(x={section,published:section==='directory',topic:filter}){
 const d=modal(`<div class="line"><h2>${x.id?'Edit':'New'} · ${sections[x.section]}</h2>${button('cancel','×')}</div>
 <label>Title<input required maxlength="180" name="title"></label>
 <div class="fields"><label>Topic<input name="topic" maxlength="80" required list="topics"></label>
 <datalist id="topics">${[...new Set(results.map(y=>y.topic))].map(t=>'<option>'+esc(t)+'</option>').join('')}</datalist>
 <label>Tags<input name="tags" maxlength="300"></label></div>
 <div class="line">${button('heading','Heading')+button('code','Code block')+button('preview','Preview','soft')}</div>
 <small>Markdown · Use # for headings, - for lists and [text](https://example.com) for links.</small>
 <textarea aria-label="Entry content" name="body" rows="10" maxlength="200000" required></textarea><div hidden class="body"></div>
 <div class="line">${x.section==='directory'?`<select name="visibility" aria-label="Visibility"><option value="yes">Public · Everyone</option><option value="no" ${!x.published?'selected':''}>Private · Only me</option></select>`:'Private · Only me'}
 ${x.id?button('delete','Delete','danger'):''}<button class="primary">Save changes</button></div>`)
 const form=d.querySelector('form'), area=form.elements.body
 for(const name of ['title','body','topic','tags'])form.elements[name].value=x[name]??''
 const fail=e=>d.querySelector('[role=alert]').textContent=e.message
 const path='/library'+(x.id?'/'+x.id:'')
 d.querySelectorAll('[data-action]').forEach(b=>b.type='button')
 d.onclick=async e=>{
   const a=e.target.closest('button')?.dataset.action
   if(a==='delete'&&confirm('Delete this entry permanently?')){
    try{await api(path,'DELETE');d.close();go(x.section)}catch(e){fail(e)}
   }
   if(a==='preview'){
     const preview=d.querySelector('.body'), toggle=e.target
     if(!area.hidden){
       const body=area.value
       if(!body.trim()){area.focus();return}
       toggle.disabled=true
       try{
         const result=await api('/library/preview','POST',{body})
         if(body!==area.value||!d.open)return
         showMarkdown(preview,result.rendered_html)
       }catch(error){fail(error);return}
       finally{toggle.disabled=false}
     }
     area.hidden=!area.hidden
     preview.hidden=!area.hidden
     toggle.textContent=area.hidden?'Write':'Preview'
   }
   if(a==='heading'||a==='code'){
     if(area.hidden)d.querySelector('[data-action=preview]').click()
     const selected=area.value.slice(area.selectionStart,area.selectionEnd)
     area.setRangeText(a==='code'?'\n\x60\x60\x60\n'+(selected||'command')+'\n\x60\x60\x60\n':'\n## '+(selected||'Heading')+'\n',area.selectionStart,area.selectionEnd,'end')
     area.focus()
   }
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const data=Object.fromEntries(new FormData(form))
  data.section=x.section;data.published=data.visibility==='yes';delete data.visibility
  const submit=form.querySelector('.primary')
  submit.disabled=true
  try{const y=await api(path,x.id?'PUT':'POST',data);d.close();go(y.section,y.id);notice(y.published?'Saved publicly':'Saved privately')}
  catch(e){submit.disabled=false;fail(e)}
 }
}
const layoutTypes={heading:'Heading',text:'Text',code:'Code',callout:'Callout',checklist:'Checklist',divider:'Divider'}
const layoutPresets={
  guide:{name:'Study guide',types:['heading','text','callout','heading','code','checklist']},
  commands:{name:'Command reference',types:['heading','text','code','callout']},
  notes:{name:'Working notes',types:['heading','text','divider','heading','checklist']},
  blank:{name:'Blank layout',types:['heading','text']}
}
const makeBlock=type=>({id:crypto.randomUUID(),type,label:({heading:'Section heading',text:'Write here',code:'Command or code',callout:'Remember',checklist:'Steps',divider:'Divider'})[type]})
async function layoutStudio(){
 try{
  const layouts=await api('/layouts')
  const d=modal(`<div class="line"><div><small>ADMIN WORKSPACE</small><h2>Page layouts</h2></div>${button('cancel','×')}</div>
    <p class="modal-intro">Build a reusable structure, publish it, then write pages inside it. Existing pages keep their original layout.</p>
    <div class="layout-catalog">${layouts.map(x=>`<button type="button" data-open-layout="${esc(x.id)}"><span><strong>${esc(x.name)}</strong><em>${sections[x.section]} · ${x.published_json?'Published':'Draft'}</em></span><span>Open →</span></button>`).join('')||'<p>No layouts yet. Create the first one below.</p>'}</div>
    <div class="line">${button('layout-new','＋ Create layout','primary')}</div>`)
  d.onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   if(b.dataset.openLayout){const x=layouts.find(y=>y.id===b.dataset.openLayout);d.close();layoutBuilder(x)}
   if(b.dataset.action==='layout-new'){d.close();chooseLayoutPreset()}
  }
 }catch(e){notice(e.message)}
}
function chooseLayoutPreset(){
 const d=modal(`<div class="line"><h2>Start a layout</h2>${button('cancel','×')}</div>
  <p class="modal-intro">Choose a starting structure. Every block can be renamed, moved, or removed.</p>
  <div class="preset-grid">${Object.entries(layoutPresets).map(([key,p])=>`<button type="button" data-preset="${key}"><strong>${p.name}</strong><em>${p.types.map(t=>layoutTypes[t]).join(' · ')}</em></button>`).join('')}</div>`)
 d.onclick=e=>{
  const key=e.target.closest('button')?.dataset.preset
  if(!key)return
  const preset=layoutPresets[key]
  d.close();layoutBuilder({section,name:preset.name,blocks:preset.types.map(makeBlock)})
 }
}
function layoutBuilder(layout){
 const blocks=layout.draft_json?JSON.parse(layout.draft_json):layout.blocks.map(b=>({...b}))
 const d=modal(`<div class="line"><div><small>${sections[layout.section]} / LAYOUT BUILDER</small><h2>${layout.id?'Edit layout':'New layout'}</h2></div>${button('cancel','×')}</div>
  <label>Layout name<input name="name" maxlength="120" required value="${esc(layout.name)}"></label>
  <div class="builder-grid"><section><div class="line"><strong>Structure</strong><small>${blocks.length} blocks</small></div><div class="builder-list"></div>
  <div class="line builder-add"><select class="new-block-type" aria-label="Block to add">${Object.entries(layoutTypes).map(([key,value])=>`<option value="${key}">${value}</option>`).join('')}</select>${button('layout-add','＋ Add block','soft')}</div></section>
  <section><div class="line"><strong>Preview</strong><small>Page structure</small></div><div class="builder-preview"></div></section></div>
  <div class="line builder-footer"><span>${layout.published_json?'Published version available':'Draft only'}</span><span>${button('layout-save','Save draft','soft')}${button('layout-publish','Publish layout','primary')}</span></div>`)
 d.classList.add('builder-dialog')
 d.querySelector('form').onsubmit=e=>e.preventDefault()
 const draw=()=>{
  d.querySelector('.builder-list').innerHTML=blocks.map((b,i)=>`<div class="builder-row" data-index="${i}"><div class="line"><strong>${i+1}. ${layoutTypes[b.type]}</strong><span>${button('layout-up','↑')}${button('layout-down','↓')}${button('layout-remove','×','danger')}</span></div>
    <div class="fields"><select data-block-type aria-label="Block type">${Object.entries(layoutTypes).map(([key,value])=>`<option value="${key}" ${key===b.type?'selected':''}>${value}</option>`).join('')}</select><input data-block-label aria-label="Block label" maxlength="80" value="${esc(b.label)}"></div></div>`).join('')
  preview()
 }
 const preview=()=>{d.querySelector('.builder-preview').innerHTML=blocks.map(b=>`<div class="preview-block preview-${b.type}"><small>${layoutTypes[b.type]}</small><strong>${esc(b.label)}</strong>${b.type==='divider'?'<hr>':'<span>Content goes here when you write a page</span>'}</div>`).join('')}
 d.oninput=e=>{const row=e.target.closest('[data-index]');if(row&&e.target.matches('[data-block-label]')){blocks[Number(row.dataset.index)].label=e.target.value;preview()}}
 d.onchange=e=>{const row=e.target.closest('[data-index]');if(row&&e.target.matches('[data-block-type]')){blocks[Number(row.dataset.index)].type=e.target.value;draw()}}
 d.onclick=async e=>{
  const action=e.target.closest('button')?.dataset.action
  if(!action?.startsWith('layout-'))return
  const row=e.target.closest('[data-index]'),i=row?Number(row.dataset.index):-1
  if(action==='layout-add'){if(blocks.length>=30)return notice('Layouts can have up to 30 blocks');blocks.push(makeBlock(d.querySelector('.new-block-type').value));draw();return}
  if(action==='layout-remove'){blocks.splice(i,1);draw();return}
  if(action==='layout-up'&&i>0){[blocks[i-1],blocks[i]]=[blocks[i],blocks[i-1]];draw();return}
  if(action==='layout-down'&&i<blocks.length-1){[blocks[i+1],blocks[i]]=[blocks[i],blocks[i+1]];draw();return}
  if(action==='layout-save'||action==='layout-publish'){
   const name=d.querySelector('[name=name]').value.trim()
   if(!name||!blocks.length||blocks.some(b=>!b.label.trim()))return notice('Give the layout and every block a name')
   try{
    let saved=await api('/layouts'+(layout.id?'/'+layout.id:''),layout.id?'PUT':'POST',{name,section:layout.section,blocks})
    if(action==='layout-publish')saved=await api('/layouts/'+saved.id+'/publish','POST')
    d.close()
    notice(action==='layout-publish'?'Layout published':'Draft saved')
    if(action==='layout-publish')layoutStudio();else layoutBuilder(saved)
   }catch(error){notice(error.message)}
  }
 }
 draw()
}
async function newEntry(){
 try{
  const layouts=(await api('/layouts')).filter(x=>x.section===section&&x.published_json)
  const d=modal(`<div class="line"><h2>New ${({directory:'lesson',digest:'note',cheatsheets:'sheet'})[section]}</h2>${button('cancel','×')}</div>
    <p class="modal-intro">Start with a published layout, or write in Markdown.</p>
    <div class="layout-catalog">${layouts.map(x=>`<button type="button" data-use-layout="${esc(x.id)}"><span><strong>${esc(x.name)}</strong><em>${JSON.parse(x.published_json).map(b=>layoutTypes[b.type]).join(' · ')}</em></span><span>Use layout →</span></button>`).join('')||'<p>No published layouts in this section yet.</p>'}</div>
    <div class="line">${button('entry-blank','Markdown page','soft')}${button('entry-manage','Manage layouts','primary')}</div>`)
  d.onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   if(b.dataset.useLayout){const x=layouts.find(y=>y.id===b.dataset.useLayout);d.close();layoutEntryEditor(null,x)}
   if(b.dataset.action==='entry-blank'){d.close();editor()}
   if(b.dataset.action==='entry-manage'){d.close();layoutStudio()}
  }
 }catch(e){notice(e.message)}
}
function layoutEntryEditor(entry,layout){
 const blocks=JSON.parse(entry?.layout_json||layout.published_json)
 const content=entry?.content_json?JSON.parse(entry.content_json):{}
 const pageSection=entry?.section||layout.section
 const d=modal(`<div class="line"><div><small>${sections[pageSection]} / ${esc(entry?.layout_name||layout?.name||'PAGE')}</small><h2>${entry?'Edit':'New'} page</h2></div>${button('cancel','×')}</div>
  <div class="fields"><label>Title<input name="title" maxlength="180" required value="${esc(entry?.title||'')}"></label><label>Topic<input name="topic" maxlength="80" required value="${esc(entry?.topic||filter||'')}"></label></div>
  <label>Tags<input name="tags" maxlength="300" value="${esc(entry?.tags||'')}"></label>
  <div class="page-blocks">${blocks.map(b=>b.type==='divider'?'<hr class="block-divider">':`<label class="page-block"><span>${esc(b.label)} <small>${layoutTypes[b.type]}</small></span>${b.type==='heading'?`<input data-block-input="${esc(b.id)}" maxlength="200000" value="${esc(content[b.id]||'')}">`:`<textarea data-block-input="${esc(b.id)}" rows="${b.type==='code'?5:4}" maxlength="200000" placeholder="${({text:'Add content…',code:'Enter code or a command…',callout:'Add a note…',checklist:'One item per line…'})[b.type]||'Add content…'}">${esc(content[b.id]||'')}</textarea>`}</label>`).join('')}</div>
  <div class="body layout-page-preview" hidden></div>
  <div class="line builder-footer"><span>${pageSection==='directory'?`<select name="visibility" aria-label="Visibility"><option value="yes">Public · Everyone</option><option value="no" ${entry&&!entry.published?'selected':''}>Private · Only me</option></select>`:'Private · Only me'}</span><span>${button('layout-page-preview','Preview','soft')}<button class="primary">Save page</button></span></div>`)
 d.classList.add('page-dialog')
 const form=d.querySelector('form')
 const values=()=>Object.fromEntries([...d.querySelectorAll('[data-block-input]')].map(el=>[el.dataset.blockInput,el.value]))
 d.onclick=e=>{
  if(e.target.closest('button')?.dataset.action!=='layout-page-preview')return
  const preview=d.querySelector('.layout-page-preview'),fields=d.querySelector('.page-blocks')
  preview.hidden=!preview.hidden;fields.hidden=!fields.hidden
  if(!preview.hidden)preview.innerHTML=renderBlocks(blocks,values())
  e.target.textContent=preview.hidden?'Preview':'Write'
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const data={section:pageSection,title:form.elements.title.value.trim(),topic:form.elements.topic.value.trim(),tags:form.elements.tags.value.trim(),body:'',published:pageSection==='directory'&&form.elements.visibility.value==='yes',layoutId:entry?.layout_id||layout.id,content:values()}
  const save=form.querySelector('button.primary');save.disabled=true
  try{const saved=await api('/library'+(entry?'/'+entry.id:''),entry?'PUT':'POST',data);d.close();go(saved.section,saved.id);notice(saved.published?'Page saved publicly':'Page saved privately')}
  catch(error){save.disabled=false;notice(error.message)}
 }
}
function readEntry(x){
 id=x.id
 history.pushState(null,'','/?section='+x.section+'&entry='+encodeURIComponent(id))
 refresh();window.scrollTo(0,0)
}
root.onclick=async e=>{
 const b=e.target.closest('button')
 if(!b)return
 const a=b.dataset.action,k=b.dataset.section,x=current
 if(k)return owner||k==='directory'?go(k):signIn(k)
 if(b.dataset.row)return readEntry(results[Number(b.dataset.row)])
 try{
  if(a==='cancel'){e.preventDefault();b.closest('dialog').close()}
  if(a==='auth'){
   if(!owner)return signIn()
   await api('/auth/logout','POST');location.replace('/')
  }
  if(a==='new')newEntry()
  if(a==='layouts')layoutStudio()
  if(a==='edit')x.layout_json?layoutEntryEditor(x):editor(x)
  if(a==='focus')document.body.classList.toggle('focus')
  if(a==='size')document.body.classList.toggle('large')
  if(a==='reset')go(section)
  if(a==='saved'){saved=!saved;id=filter='';refresh()}
  if(a==='copy'||a==='link'){
   await navigator.clipboard.writeText(a==='copy'?b.closest('.code').querySelector('code').textContent:location.origin+'/?section='+x.section+'&entry='+encodeURIComponent(x.id))
   notice(a==='copy'?'Code copied':'Link copied')
  }
  if(a==='prev'||a==='next')readEntry(results[results.findIndex(y=>y.id===x.id)+(a==='prev'?-1:1)])
  if(a==='mark'){
    await api('/library/'+x.id+'/bookmark?enabled='+!x.bookmarked,'PUT')
    if(saved)id=''
    refresh()
  }
  if(a==='privacy'&&confirm(x.published?'Make this lesson private?':'Publish this lesson for everyone?')){
    const {section,title,body,topic,tags}=x
    await api('/library/'+x.id,'PUT',{section,title,body,topic,tags,published:!x.published,layoutId:x.layout_id,content:x.content_json?JSON.parse(x.content_json):null})
    refresh()
  }
 }catch(e){notice(e.message)}
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('dialog')){
  e.preventDefault();$('input[type=search]').select()
 }
 if(e.key==='Escape')document.body.classList.remove('focus')
})
window.onpopstate=route
function trackHeading(){
 const heads=[...root.querySelectorAll('#overview :is(h1,h2,h3,h4,h5,h6)')]
  heads.forEach((h,i)=>h.id='h'+(i+1))
 const visible=heads.filter(h=>h.getBoundingClientRect().top<185).at(-1)
 root.querySelectorAll('.rail a').forEach(a=>a.classList.toggle('here',a.hash==='#'+(visible?.id||'overview')))
}
window.addEventListener('scroll',trackHeading,{passive:true})
window.onpageshow=e=>{if(e.persisted)location.reload()}
api('/auth/me').then(info=>{
 owner=info.authenticated;shell();route()
 if(!owner&&location.pathname==='/admin')signIn()
}).catch(()=>{root.textContent='Unable to connect. Reload to retry.'})
