'use strict'

function expandedPalette(render) {
  const names = Object.keys(colors)
  return names.slice(0,6).map(render).join('') +
    `<details class="morePalette"><summary>More colours</summary><div class="extraSwatches">${names.slice(6).map(render).join('')}</div></details>`
}

let definitionTopicFilter = ''
function definitionTopicOptions(selected='', all=false) {
  const top = all ? '<option value="">All topics</option><option value="untagged">No topic</option>'
    : '<option value="">No topic</option>'
  return top+(study.definitionTopics || []).map(topic=>
    `<option value="${esc(topic.id)}" ${selected===topic.id?'selected':''}>${esc(topic.title)}</option>`).join('')
}

function topicBook(){
 return '<svg viewBox="0 0 32 32" width="29" height="29" aria-hidden="true"><path fill="#542440" d="M4 6Q4 3 8 3H27V28H8Q4 28 4 24Z"/><path fill="#ffebbf" d="M8 22H26V26H8Q4 24 8 22"/><path fill="#914569" d="M9 3H28V21H9Z"/><path stroke="#f2cb84" fill="none" d="M11 5H26V19H11ZM6 7H8M6 17H8"/><path fill="#ffe1a2" d="M18 8L21 12L18 16L15 12Z"/></svg>'
}
function definitionMetadata(){return '<select hidden id="newDefTopic"><option value=""></option></select>'}
let wardrobeSaving=false
function openDefinitionLink(def, refresh) {
  const dialog=$('#definitionTopics')
  dialog.innerHTML=`<div class="topicCloset topicLink">
    <header><h2>Link a topic</h2><button type="button" class="border" data-close-link aria-label="Close topic picker">×</button></header>
    <p>Choose an existing topic or type a new one for this definition.</p>
    <form>
      <label>Topic<select name="topic">${definitionTopicOptions(def.topic)}</select></label>
      <label>New topic <small>optional</small><input name="newTopic" maxlength="75" placeholder="Type a topic name"></label>
      <button type="submit" class="primary">Save link</button><p role="status"></p>
    </form></div>`
  dialog.querySelector('[data-close-link]').onclick=()=>{if(!wardrobeSaving) dialog.close()}
  dialog.oncancel=event=>{if(wardrobeSaving) event.preventDefault()}
  const form=dialog.querySelector('form')
  form.onsubmit=async event=>{
    event.preventDefault()
    if(wardrobeSaving) return
    const before=study.definitionTopics || []
    const previousTopic=def.topic
    const label=form.elements.newTopic.value.trim()
    const existing=before.find(topic=>topic.title.toLowerCase()===label.toLowerCase())
    const topic=label && !existing ? {id:crypto.randomUUID(),title:label} : existing
    if (topic && !existing) study.definitionTopics=[...before,topic]
    def.topic=topic?.id || form.elements.topic.value
    wardrobeSaving=true
    form.querySelector('button').disabled=true
    try {
      if(!await persistStudy()) {
        
     study.definitionTopics=before
        def.topic=previousTopic
        form.querySelector('[role=status]').textContent='Could not save the link.'
        return
      }
      dialog.close()
      refresh()
    } finally {
      wardrobeSaving=false
      form.querySelector('button').disabled=false
    }
  }
  dialog.showModal()
  form.elements.topic.focus()
}

function renderSavedDefinition(d,i) {
  const topic = (study.definitionTopics || []).find(x=>x.id===d.topic)
  return `<article class="entry savedDefinition">
    <div class="defEntryHead"><div>
      ${d.title ? `<h4>${esc(d.title)}</h4>` : ''}
      <small>${esc(d.date)}${topic ? ' · '+esc(topic.title) : ''}</small>
    </div>
    <div class="definitionActions"><button type="button" class="binMove" data-bin="definitions" data-value="${i}">Trash</button><button type="button" data-def="${i}">${d.hidden?'Restore':'Archive'}</button><button type="button" class="defBook" data-assign-topic="${i}" title="${topic?'Change topic':'Link a topic'}" aria-label="${topic?'Change topic':'Link a topic'}">${topicBook()}</button></div></div>
    <div class="defText" data-ink="d${esc(d.id ??= crypto.randomUUID())}">${esc(d.text)}</div>
</article>`
}

function lectureRoutine(plan, summary, now=Date.now()) {
  if (!plan.deadline || !plan.averageMinutes || !summary.remaining) return ''
  const available = plan.deadline-now
  const required = summary.remaining*plan.averageMinutes*60000
  const heading = available>0 ? 'Your deadline routine' : 'Your deadline has passed'
  const target = available>0 ? required/available*lectureDay : null
  const remainingDays = Math.ceil(available/lectureDay)
  const lectureRate = available>0 ? summary.remaining*lectureDay/available : null
  const perDay = lectureRate ? new Intl.NumberFormat(undefined,{maximumFractionDigits:1}).format(lectureRate) : ''
  const urgent = available>0 && required>available
  const dailyTime = value => {
    const minutes=Math.ceil(value/60000)
    const hours=Math.floor(minutes/60)
    return (hours ? hours+'h' : '')+(hours && minutes%60 ? ' ' : '')+(minutes%60 ? (minutes%60)+'m' : '')
  }
  const suggested = available>0 && !urgent && remainingDays>1
    ? Math.min(summary.remaining,Math.ceil(lectureRate)) : 0
  return `<section class="lpRoutine"><div><small>Deadline plan</small><h3>${heading}</h3><p>Aim for ${esc(lectureDateFormat.format(plan.deadline))} · ${plan.averageMinutes} min per lecture</p></div>
    ${available<=0 ? '<p>Open Specific deadline to set a new deadline.</p>'
      : urgent ? `<p><strong>This deadline is too tight.</strong> You need ${dailyTime(required)} of lecture time and have only ${dailyTime(available)} left. Move the deadline or update the average duration.</p>`
      : available<=lectureDay ? `<p>Complete <strong>${summary.remaining} ${summary.remaining===1?'lecture':'lectures'} in about ${dailyTime(required)}</strong> before your deadline. That leaves ${dailyTime(available-required) || 'no extra time'}${available>required?' for breaks or extra time':''}.</p>`
      : `<div class="lpRoutineTarget"><b>${dailyTime(target)} a day</b><span>${perDay} lectures per day on average</span></div>
        <p>Start with ${suggested} ${suggested===1?'lecture':'lectures'} in about ${dailyTime(suggested*plan.averageMinutes*60000)}. Plum adjusts your daily target as you check off more.</p>`}
  </section>`
}

function orchardPoint(index,total) {
  const angle=index*2.399963229728653
  const spread=Math.sqrt((index+.5)/total)
  return [177+Math.cos(angle)*120*spread,181+Math.sin(angle)*77*spread]
}

function plumOrchard(plan,summary,picked) {
  const moving=Number.isInteger(picked)
  const radius=Math.max(2.1,Math.min(10.5,66/Math.sqrt(plan.total)))
  const fruit=Array.from({length:plan.total},(_,index)=>{
    if(plan.lectures[index]?.completed) return ''
    const [x,y]=orchardPoint(index,plan.total)
    return `<use href="#plumFruit" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${radius.toFixed(2)})"/>`
  }).join('')
  const basket=Array.from({length:Math.min(summary.completed,16)},(_,index)=>
    `<use href="#plumFruit" transform="translate(${393+index%6*10} ${354-Math.floor(index/6)*7}) scale(6)"/>`).join('')
  const [x,y]=moving ? orchardPoint(picked,plan.total) : [0,0]
  return `<figure class="lpOrchard">
    <svg class="${moving?'lpPicking':''}" viewBox="0 0 480 425" role="img" aria-label="Plum Orchard, ${summary.remaining} plums on the tree and ${summary.completed} harvested">
      <defs>
        <linearGradient id="orchardSky" x2="0.34" y2="1"><stop stop-color="#fce8c7"/><stop offset="1" stop-color="#fff8e9"/></linearGradient>
        <linearGradient id="orchardLeaf" x2="0.4" y2="1"><stop stop-color="#ccdea9"/><stop offset=".54" stop-color="#aabf82"/><stop offset="1" stop-color="#78965b"/></linearGradient>
        <linearGradient id="orchardBark"><stop stop-color="#754c36"/><stop offset=".5" stop-color="#aa7351"/><stop offset="1" stop-color="#724735"/></linearGradient>
        <linearGradient id="orchardSkin" x2="0.7" y2="1"><stop stop-color="#b571a5"/><stop offset=".48" stop-color="#7d4186"/><stop offset="1" stop-color="#4c275e"/></linearGradient>
        <linearGradient id="orchardDenim" x2=".4" y2="1"><stop stop-color="#9e80a6"/><stop offset="1" stop-color="#674c79"/></linearGradient>
        <linearGradient id="orchardGround" x2="0" y2="1"><stop stop-color="#e4edc5"/><stop offset="1" stop-color="#bad098"/></linearGradient>
        <linearGradient id="orchardFace"><stop stop-color="#e9af84"/><stop offset="1" stop-color="#cf876c"/></linearGradient>
        <path id="orchardLetterArc" d="M28 104Q175-8 324 102"/>
        <g id="plumFruit"><path d="M-.05-.76Q-.2-1.37.08-1.54" fill="none" stroke="#604432" stroke-width=".15"/><path d="M0-.93Q.13-1.43.79-1.32Q.63-.94 0-.93" fill="#446548"/><ellipse rx=".84" ry="1" fill="url(#orchardSkin)" stroke="#4a2856" stroke-width=".06"/><path d="M-.52-.38Q-.5-.65-.22-.73" fill="none" stroke="#f8c4df" stroke-width=".14" stroke-linecap="round"/><path d="M.2.7Q.66.47.62-.05" stroke="#552b62" stroke-width=".07" fill="none"/></g>
      </defs>
      <rect width="480" height="425" rx="21" fill="url(#orchardSky)"/>
      <circle cx="409" cy="77" r="34" fill="#f4bd67" opacity=".84"/>
      <path d="M319 94q16-21 34-6 15-13 37 5m-18 27q21-12 43-4" stroke="#fff7e1" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M0 329Q68 277 154 320t169-7q80-48 157 2v110H0Z" fill="#d5e2bc"/>
      <path d="M0 359Q86 333 178 369t166-8q85-31 136-6v70H0Z" fill="url(#orchardGround)"/>
      <path d="M0 406q105-43 202-17t278-14" fill="none" stroke="#f6e8bc" stroke-width="18"/>
      <ellipse cx="169" cy="377" rx="118" ry="16" fill="#75814e" opacity=".23"/>
      <path d="M128 369c38-39 38-106 29-156l27-5c11 52 2 128 43 162-41-13-55 2-99-1Z" fill="url(#orchardBark)" stroke="#744b3a" stroke-width="3"/>
      <path d="M174 299q-11-63-51-79m57 57q13-42 56-60m-63 124q-18 16-23 27m35-51q7 36 19 47" fill="none" stroke="#754b39" stroke-width="8" stroke-linecap="round"/>
      <path d="M32 184q-15-43 39-58 1-39 56-36 25-30 67-10 46-13 71 26 47 4 48 44 33 30 9 66-8 34-55 38-23 32-73 18-35 26-73 2-48 11-73-24-37-9-38-40-15-17 2-26Z" fill="url(#orchardLeaf)" stroke="#789260" stroke-width="3"/>
      <path d="M41 164q21-30 63-23 20-45 75-31 26-23 63 4m-194 91q5 28 44 31m125 18q25 3 49-21m-102 12q22 13 39 12" fill="none" stroke="#77925c" stroke-width="5" opacity=".43" stroke-linecap="round"/>
      <path d="M57 139q36-14 55 1m15-32q21-9 50 1m66 22q26-5 45 14" stroke="#e5ebbc" fill="none" stroke-width="5" opacity=".6" stroke-linecap="round"/>
      ${fruit}
      <text fill="#5d354c" font-family="Georgia,serif" font-weight="700" font-style="italic" font-size="32" letter-spacing=".9"><textPath href="#orchardLetterArc" startOffset="50%" text-anchor="middle">Plum Orchard</textPath></text>
      <ellipse cx="374" cy="394" rx="84" ry="13" fill="#778957" opacity=".26"/>
      <g class="orchardFarmer" transform="translate(-42 -46) scale(1.12)">
        <path d="M326 350h30l-2 41h-36zm38 0h26l8 40h-33z" fill="#684c78" stroke="#4f385d" stroke-width="3"/>
        <path d="M328 379q11 4 26 0v16h-43q-5-12 17-16m41 0q13 4 24 0 17 4 16 16h-39z" fill="#754738" stroke="#52332f" stroke-width="3"/>
        <path d="M337 247h32v46h-32z" fill="url(#orchardFace)"/>
        <path d="M319 269q36-23 73 4 17 22 6 47l-15-3-1 51h-57l2-55-20 4q-9-20 12-48Z" fill="#fff0c6" stroke="#ba855e" stroke-width="2"/>
        <path d="M325 275v31m54-31v31m-54-8h58v68h-58z" fill="url(#orchardDenim)" stroke="#6c517b" stroke-width="5" stroke-linejoin="round"/>
        <path d="M342 315h24v17l-12 6-12-6z" fill="#b597b9" stroke="#5f476b" stroke-width="2"/>
        <path d="M334 299v57m38-58v59" stroke="#d2b8cf" stroke-width="1.2" stroke-dasharray="2 3"/>
        <circle cx="329" cy="300" r="4" fill="#f3d397"/><circle cx="378" cy="300" r="4" fill="#f3d397"/>
        <path d="M322 302q-13 19 13 34" stroke="#d59370" stroke-width="14" stroke-linecap="round" fill="none"/>
        <path d="M311 204q-1-45 42-47 45 0 45 55l-10 24-66-4z" fill="#754934"/>
        <ellipse cx="319" cy="223" rx="9" ry="12" fill="#d89673"/><ellipse cx="390" cy="221" rx="9" ry="12" fill="#d89673"/>
        <path d="M322 205q33 3 64-7l1 27q-2 31-33 36-29-4-32-32z" fill="url(#orchardFace)" stroke="#b6795c" stroke-width="1.5"/>
        <path d="M307 202q-8-9 14-14l7-29q28-16 56-2l7 29q25 1 24 11-16 18-108 5Z" fill="#deac66" stroke="#a6724d" stroke-width="3"/>
        <path d="M321 188q35 6 69-2l-2 8q-31 8-66 1z" fill="#88543c"/>
        <path d="M324 174q23-14 54-12m-67 37q36 8 88 0" stroke="#f6cd8d" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M331 214q6-5 13-1m21 0q8-5 14-2" stroke="#6b4439" stroke-width="2.6" stroke-linecap="round" fill="none"/>
        <ellipse cx="340" cy="221" rx="3.4" ry="4.6" fill="#483039"/><ellipse cx="372" cy="220" rx="3.4" ry="4.6" fill="#483039"/>
        <ellipse cx="332" cy="235" rx="6.4" ry="3.4" fill="#d97d73" opacity=".7"/><ellipse cx="380" cy="233" rx="6.4" ry="3.4" fill="#d97d73" opacity=".7"/>
        <path d="M354 221q-5 11 0 10m-9 9q9 11 20-1" stroke="#7d493f" stroke-width="2" stroke-linecap="round" fill="none"/>
        <g class="lpFarmerArm"><path d="M387 287q13 13 15 37l17 14" stroke="#d99571" stroke-width="15" fill="none" stroke-linecap="round"/><ellipse cx="421" cy="338" rx="10" ry="8" fill="#e8aa7d" stroke="#ba7d62" stroke-width="1.5"/></g>
      </g>
      <g>
        <path d="M385 360q-1-30 31-30t32 30" fill="none" stroke="#a9714a" stroke-width="5"/>
        ${basket}
        <path d="M380 356h75l-8 31q-28 12-60 0Z" fill="#ca9c63" stroke="#a47149" stroke-width="3"/>
        <path d="M381 357h73m-70 9h67m-64 9h62m-60 9h56m-56-27 9 31m5-31 5 34m7-34v34m11-34-4 34m16-34-8 31" stroke="#efd1a0" stroke-width="2.8" fill="none"/>
      </g>
      ${moving?`<g transform="translate(${x} ${y})"><g class="lpFlyingFruit" style="--orchard-x:${416-x}px;--orchard-y:${352-y}px"><use href="#plumFruit" transform="scale(14)"/></g></g><g class="orchardSpark" transform="translate(450 323)"><path d="M0-12V12M-12 0h24m-20-8 16 16m-16 0 16-16" stroke="#ae7752" stroke-width="2" stroke-linecap="round"/></g>`:''}
      <path d="M29 387q2-8 5-11m8 16q-1-8 3-12m219 13q-1-9 6-14m-14 17q-3-9-5-11m201 19q0-7 6-13" stroke="#748c53" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    </svg>
    <figcaption class="orchardStats">
      <div><b>${summary.completed}</b><span>Picked</span></div><div><b>${summary.remaining}</b><span>On the tree</span></div>
      <p>${summary.remaining?'Finish a lecture to harvest a plum.':'Every plum is in the basket.'}</p>
    </figcaption>
  </figure>`
}

function topicLibrary(anchor=''){
 current=null;route='topics'
 const topics=study.definitionTopics??=[]
 show(`<section id="rack"><div class="rackTop"><h1>Topics</h1><input type="search" placeholder="Find a topic" aria-label="Find a topic"><button class="primary" data-newbook>＋ New topic</button></div>
 <div class="rackTop"><span role="status"></span><button data-move="-1" aria-label="Previous shelf">←</button><button data-move="1" aria-label="Next shelf">→</button></div>
 <div class="oak"><div class="cases" tabindex="0" aria-label="Topic bookshelves"></div></div>
 <dialog class="bookPrompt"></dialog></section>`)
 const root=$('#rack'),cases=root.querySelector('.cases'),search=root.querySelector('input'),dialog=root.querySelector('dialog')
 let columns=0
 function draw(){
 const list=topics.filter(t=>t.title.toLowerCase().includes(search.value.toLowerCase().trim()))
 columns=Math.max(1,Math.floor(cases.clientWidth/(innerWidth<550?133:156)))
 const size=columns*3
 root.querySelector('[role=status]').textContent=list.length+' '+(list.length===1?'book':'books')
 const colors=['#763958','#1c615c','#94532d','#364b79','#82423b','#46614a','#654c81']
 cases.innerHTML=Array.from({length:Math.ceil((list.length+1)/size)},(_,s)=>'<div class="caseBay">'+Array.from({length:3},(_,j)=>'<div class="oakRow">'+Array.from({length:columns},(_,k)=>{
 const i=s*size+j*columns+k,t=list[i]
 if(!t)return i===list.length?'<button class="newCover" data-newbook>＋<br>New topic</button>':'<i class="bookShadow"></i>'
 const n=(study.definitions||[]).filter(d=>!d.hidden&&d.topic===t.id).length
 return `<div class="volume" style="--cover:${colors[i%colors.length]}"><button class="coverFace" data-read="${esc(t.id)}" title="${esc(t.title)}"><small>VOL. ${String(i+1).padStart(2,'0')}</small><strong>${esc(t.title)}</strong><span>${n} linked</span></button><button class="bookMenu" data-manage="${esc(t.id)}" aria-label="Manage ${esc(t.title)}">•••</button></div>`
 }).join('')+'</div>').join('')+'</div>').join('')
 if(anchor){const b=[...cases.querySelectorAll('[data-read]')].find(b=>b.dataset.read===anchor);b?.scrollIntoView({inline:'center',block:'nearest'});anchor=''}
 }
 draw()
 const observer=new ResizeObserver(()=>{if(!root.isConnected)observer.disconnect();else if(columns!==Math.max(1,Math.floor(cases.clientWidth/(innerWidth<550?133:156))))draw()})
 observer.observe(cases)
 search.oninput=()=>{cases.scrollLeft=0;draw()}
 function manage(t){
 dialog.innerHTML=`<form><h2>${t?'Manage book':'New topic'}</h2><label>Topic name<input name="label" required maxlength="75" value="${esc(t?.title||'')}"></label><p role="alert"></p><div class="rackTop"><button type="button" data-cancel>Cancel</button>${t?'<button type="button" data-delete>Trash topic</button>':''}<button class="primary">Save</button></div></form>`
 const form=dialog.querySelector('form'),field=form.elements.namedItem('label'),msg=form.querySelector('p')
 form.querySelector('[data-cancel]').onclick=()=>dialog.close()
 let deleting=false
 const remove=form.querySelector('[data-delete]')
 if(t)remove.onclick=()=>{deleting=true;msg.textContent='Move this topic to Trash with all its pages? Linked definitions and notebook copies will stay.';field.disabled=true;remove.hidden=true;form.querySelector('.primary').textContent='Move to Trash'}
 form.onsubmit=async e=>{
 e.preventDefault()
 if(wardrobeSaving)return
 const title=field.value.trim()
 if(!deleting&&(!title||topics.some(x=>x!==t&&x.title.toLowerCase()===title.toLowerCase()))){msg.textContent='Choose a unique topic name.';return}
 if(deleting)return trashItem('definitionTopics',t,()=>{dialog.close();topicLibrary()})
 const before=topics.slice(),old=t?.title
 const item=t||{id:newNotebookId(),title}
 if(t)t.title=title
 else topics.push(item)
 wardrobeSaving=true
 const saved=await persistStudy()
 wardrobeSaving=false
 if(!saved){topics.splice(0,topics.length,...before);if(t)t.title=old;msg.textContent='Unable to save. Try again.';return}
 dialog.close();search.value='';anchor=item.id;draw()
 }
 dialog.showModal();field.focus()
 }
 root.onclick=e=>{
 const b=e.target.closest('button')
 if(!b||dialog.contains(b))return
 if(b.hasAttribute('data-newbook'))return manage()
 if(b.dataset.move)return cases.scrollBy({left:Number(b.dataset.move)*cases.clientWidth,behavior:'smooth'})
 const t=topics.find(x=>x.id===(b.dataset.read||b.dataset.manage))
 if(t)b.dataset.manage?manage(t):showTopicNotebook(t)
 }
}
function sendToChapter(topic){
 const dialog=$('#chapterTransfer'),book=manualNotebook()
 const defs=(study.definitions||[]).filter(d=>d.topic===topic.id&&!d.hidden)
 dialog.innerHTML=`<form><h2>Add to My Notebook</h2><p>Copy all pages from “${esc(topic.title)}”. The topic stays in your library.</p>
 <label>Destination<select name="destination"><option value="">Create a new chapter</option>${book.pages.map((p,i)=>'<option value="'+esc(p.id)+'">Append to '+(i+1)+' · '+esc(p.title||'Untitled')+'</option>').join('')}</select></label>
 <label>Chapter title<input name="chapter" maxlength="150" value="${esc(topic.title)}" required></label>
 ${defs.length?'<label><input type="checkbox" name="include" checked> Include '+defs.length+' linked definitions</label>':''}
 <p role="alert"></p><div class="rackTop"><button type="button">Cancel</button><button class="primary">Add chapter</button></div></form>`
 const f=dialog.querySelector('form'),dest=f.elements.destination,title=f.elements.chapter,submit=f.querySelector('.primary')
 dest.onchange=()=>{title.disabled=!!dest.value;title.parentNode.hidden=!!dest.value;submit.textContent=dest.value?'Append pages':'Add chapter'}
 f.querySelector('button').onclick=()=>dialog.close()
 f.onsubmit=async e=>{
 e.preventDefault()
 if(submit.disabled)return
 const target=book.pages.find(p=>p.id===dest.value)
 if(!target&&!title.value.trim())return title.focus()
 const pages=chapterSheets(topic.chapter).map(s=>({id:newNotebookId(),blocks:structuredClone(s.blocks).map(b=>({...b,id:newNotebookId()}))}))
 if(target)pages[0].blocks.unshift({id:newNotebookId(),kind:'heading',text:topic.title})
 if(f.elements.include?.checked)pages.push({id:newNotebookId(),blocks:[{id:newNotebookId(),kind:'heading',text:'Definitions · '+topic.title},...defs.map(d=>({id:newNotebookId(),kind:'text',text:[d.title,d.text].filter(Boolean).join('\n')}))]})
 const first=pages[0],old=target?.continuations
 if(target)target.continuations=[...(old||[]),...pages]
 else book.pages.push({...first,title:title.value.trim(),continuations:pages.slice(1)})
 submit.disabled=true
 if(!await persistStudy()){
 if(target)target.continuations=old;else book.pages=book.pages.filter(p=>p.id!==first.id)
 submit.disabled=false;f.querySelector('p[role=alert]').textContent='Copy failed. Check available space.';return
 }
 dialog.close();if(dialog.isConnected)showNotebook(first.id)
 }
 dialog.showModal()
}


let plumMemory=0,plumAnswer=0,plumHistory=[],plumDegrees=true
function plumMath(raw){
 const s=raw.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi').replace(/√/g,'sqrt').replace(/\s/g,'')
 if(!s||s.length>300)throw Error('Enter an expression')
 let i=0
 const take=x=>s.startsWith(x,i)&&(i+=x.length)
 const angle=plumDegrees?Math.PI/180:1
 const funcs={sqrt:Math.sqrt,abs:Math.abs,ln:Math.log,log:Math.log10,sin:x=>Math.sin(x*angle),cos:x=>Math.cos(x*angle),tan:x=>Math.abs(Math.cos(x*angle))<1e-14?NaN:Math.tan(x*angle),asin:x=>Math.asin(x)/angle,acos:x=>Math.acos(x)/angle,atan:x=>Math.atan(x)/angle,exp:Math.exp}
 function atom(){
 let x
 const n=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/)
 if(n){i+=n[0].length;x=Number(n[0])}
 else if(take('pi'))x=Math.PI
 else if(take('Ans'))x=plumAnswer
 else{
 const fn=Object.keys(funcs).find(k=>take(k))
 if(!fn&&take('e'))x=Math.E
 else{
 if(!take('('))throw Error('Check the expression')
 x=sum()
 if(!take(')'))throw Error('Close the brackets')
 if(fn)x=funcs[fn](x)
 }
 }
 while(true){
 if(take('%'))x/=100
 else if(take('!')){if(!Number.isInteger(x)||x<0||x>170)throw Error('Use a whole number from 0 to 170');let y=1;for(let j=2;j<=x;j++)y*=j;x=y}
 else break
 }
 return x
 }
 function power(){if(take('-'))return -power();if(take('+'))return power();const x=atom();return take('^')?x**power():x}
 function product(){let x=power();while(true){if(take('*'))x*=power();else if(take('/'))x/=power();else if(/[a-zA(]/.test(s[i]||''))x*=power();else return x}}
 function sum(){let x=product();while(i<s.length&&'+-'.includes(s[i])){const op=s[i++],start=i;let y=product();if(/^\d*\.?\d+%$/.test(s.slice(start,i)))y*=x;x+=op==='+'?y:-y}return x}
 const answer=sum()
 if(i!==s.length||!Number.isFinite(answer))throw Error('Check the numbers and operators')
 return Number(answer.toPrecision(14))
}
function setupFloatingCalculator(){
 if($('#calcFloat'))return
 const layer=document.createElement('div')
 layer.id='calcFloat'
 layer.innerHTML=`<button type="button" aria-label="Open calculator" aria-haspopup="dialog" title="Calculator · Drag to move or use arrow keys">
 <svg aria-hidden="true" viewBox="0 0 40 40" width="34" height="34" fill="none">
 <rect x="6" y="3" width="28" height="35" rx="7" fill="#68305e"/>
 <rect x="6" y="2" width="28" height="33" rx="7" fill="#ea9ec9" stroke="#68305e" stroke-width="1.5"/>
 <rect x="10" y="6" width="20" height="10" rx="3" fill="#edffdb" stroke="#68305e"/>
 <path d="M15 10v1m10-1v1m-7 1q2 3 4 0" stroke="#583049" stroke-width="1.6" stroke-linecap="round"/>
 <path d="M13 21h.1m6.9 0h.1m6.9 0h.1M13 28h.1m6.9 0h.1" stroke="#fff9eb" stroke-width="5" stroke-linecap="round"/>
 <circle cx="27" cy="28" r="3" fill="#93406d"/><path d="M25.5 28h3m-1.5-1.5v3" stroke="white" stroke-linecap="round"/></svg></button>`
 document.body.append(layer)
 const btn=layer.firstElementChild
 const clamp=x=>Math.max(0,Math.min(1,x))
 const pos=study.calcPosition||{x:1,y:1}
 let drag=null,skip=false
 function place(){
  btn.style.left=clamp(pos.x)*Math.max(0,layer.clientWidth-btn.offsetWidth)+'px'
  btn.style.top=clamp(pos.y)*Math.max(0,layer.clientHeight-btn.offsetHeight)+'px'
 }
 function move(dx,dy,x=pos.x,y=pos.y){
  const rect=layer.getBoundingClientRect(),size=btn.getBoundingClientRect()
  pos.x=clamp(x+dx/Math.max(1,rect.width-size.width))
  pos.y=clamp(y+dy/Math.max(1,rect.height-size.height))
  place()
 }
 function remember(){study.calcPosition={...pos};persistStudy()}
 btn.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  skip=false
  drag={id:e.pointerId,left:e.clientX,top:e.clientY,...pos}
  btn.setPointerCapture(e.pointerId)
 }
 btn.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.left,dy=e.clientY-drag.top
  if(!skip&&Math.hypot(dx,dy)<5)return
  skip=true
  move(dx,dy,drag.x,drag.y)
 }
 btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>{
  if(!drag||drag.id!==e.pointerId)return
  drag=null
  if(skip)remember()
 }
 btn.onclick=e=>{if(!skip||!e.detail)plumCalculator();skip=false}
 btn.onkeydown=e=>{
  e.stopPropagation()
  const step={ArrowUp:[0,-18],ArrowDown:[0,18],ArrowLeft:[-18,0],ArrowRight:[18,0]}[e.key]
  if(step){e.preventDefault();move(...step);remember()}
 }
 new ResizeObserver(place).observe(layer)
 place()
}
function plumCalculator(){
 const existing=$('#calcDialog')
 if(existing){existing.showModal();return}
 const dialog=document.createElement('dialog')
 dialog.id='calcDialog'
 dialog.setAttribute('aria-label','Calculator')
 document.body.append(dialog)
 dialog.onkeydown=e=>e.stopPropagation()
 dialog.onpaste=e=>e.stopPropagation()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}

 const buttons=list=>list.split(' ').map(k=>'<button type="button" data-key="'+k+'">'+k+'</button>').join('')
 dialog.innerHTML=`<section id="pCalc"><div class="calcBody"><header><img src="fruit.png" alt=""><h1>Calculator</h1><button data-key="mode"></button><button type="button" data-close-calc aria-label="Close calculator">×</button></header>
 <div class="calcScreen"><small></small><input aria-label="Calculation" placeholder="0" autocomplete="off" maxlength="300"><output aria-live="polite"></output></div>
 <div class="calcPad mini">${buttons('MC MR M+ M− Ans')}</div>
 <details><summary>Scientific functions</summary><div class="calcPad mini">${buttons('sin cos tan log ln asin acos atan exp abs π e ^ ! 1/x')}</div></details>
 <div class="calcPad">${buttons('AC ⌫ ( ) ÷ 7 8 9 % × 4 5 6 √ − 1 2 3 x² + ± 0 . =')}</div>
 <details><summary>History</summary><div class="tape"></div></details></div></section>`
 const root=$('#pCalc'),input=root.querySelector('input'),out=root.querySelector('output'),tape=root.querySelector('.tape')
 let done=false
 function paint(){
 root.querySelector('[data-key=mode]').textContent=plumDegrees?'DEG':'RAD'
 root.querySelector('small').textContent=plumMemory?'M  '+plumMemory:'PLUM  •  01'
 tape.innerHTML=plumHistory.map(([q,v],i)=>'<button data-past="'+i+'">'+esc(q)+' = '+v+'</button>').join('')||'No calculations yet'
 }
 function preview(){done=false;try{out.textContent='= '+plumMath(input.value)}catch{out.textContent=''}}
 function press(k){
 try{
 if(k==='mode'){plumDegrees=!plumDegrees;paint();preview();return}
 if(k==='AC'){input.value='';preview();return}
 if(k==='MC'){plumMemory=0;paint();return}
 if(k==='M+'||k==='M−'){plumMemory=Number((plumMemory+(k==='M+'?1:-1)*plumMath(input.value)).toPrecision(14));paint();return}
 if(k==='='){
 const v=plumMath(input.value);plumHistory.unshift([input.value,v]);plumHistory.length=Math.min(30,plumHistory.length);plumAnswer=v
 out.textContent=input.value+' =';input.value=String(v);done=true;paint();return
 }
 if(k==='±'||k==='x²'||k==='1/x'){const v=input.value||'0';input.value=k==='±'?'-('+v+')':k==='x²'?'('+v+')^2':'1/('+v+')'}
 else{
 if(done&&!['+','−','×','÷','^','%','!','⌫'].includes(k))input.value=''
 const a=input.selectionStart,b=input.selectionEnd
 const text=k==='MR'?String(plumMemory):k==='⌫'?'':k==='√'||/^[a-z]+$/.test(k)&&k!=='e'?k+'(':k
 input.setRangeText(text,k==='⌫'&&a===b?Math.max(0,a-1):a,b,'end')
 }
 preview()
 }catch(e){out.textContent=e.message}
 }
 root.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-close-calc'))return dialog.close();if(b.dataset.past!==undefined){input.value=plumHistory[+b.dataset.past][0];preview()}else press(b.dataset.key)}
 input.oninput=preview
 input.onkeydown=e=>{if(['Enter','='].includes(e.key)){e.preventDefault();press('=')}}
 paint();dialog.showModal();if(!matchMedia("(pointer:coarse)").matches)input.focus()
}


// Recycle saved items in the same private store as their source.
function binPage(id){
 const pages=[...manualNotebook().pages,...(study.definitionTopics||[]).map(t=>t.chapter).filter(Boolean)]
 return locateNotebookPage({pages},id)?.sheet
}
const binKinds={errors:'Mistake',mocks:'Mock result',diagram:'Diagram',definitions:'Definition',definitionTopics:'Topic',pins:'Question',goals:'Goal',lecturePlans:'Progress subject',studyBookmarks:'Bookmark',pages:'Chapter',marks:'Page bookmark',days:'Journal reflection',workbench:'Scenario',accountingPractice:'Accounting practice',highlight:'Highlight',section:'Section bookmark',notebook:'Notebook'}
const recycled=()=>study.recycleBin??=[]
function binArray(k){
 if(k==='pages'||k==='marks')return manualNotebook()[k]
 return study[k]??=[]
}
function binRecord(kind,item,index,extra={}){
 const label=kind==='marks'?locateNotebookPage(manualNotebook(),item)?.chapter?.title:
 kind==='studyBookmarks'?studyBookmarkTabs[item.type]+' · '+item.question:
 item.q?.question||item.date&&kind==="mocks"&&item.date+" · "+item.score+"%"||item.title||item.name||item.subject||item.text||item.raw||item.quote
 return {kind,item,index,label:String(label||extra.day||binKinds[kind]).slice(0,150),id:crypto.randomUUID(),time:Date.now(),...extra}
}
let binBusy=false
async function changeBin(apply,undo,writeBooks=false,writeStudy=true){
 if(binBusy)return false
 binBusy=true
 try{
  apply()
  if(writeStudy&&!await persistStudy())throw Error()
  if(writeBooks)await native('save',JSON.stringify(books))
  return true
 }catch{
  undo()
  if(writeStudy)await persistStudy()
  if(writeBooks)try{await native('save',JSON.stringify(books))}catch{}
  notify('Could not save changes. Check available space.')
  return false
 }finally{binBusy=false}
}
async function trashItem(kind,item,refresh,source,page){
 if(binBusy||item==null)return
 const day=journalDate
 const single=['workbench','accountingPractice','days'].includes(kind)
 const list=page?page.blocks:single?null:source?source[kind==='highlight'?'marks':'pins']:binArray(kind)
 const index=list?list.indexOf(item):-1
 if(list&&index<0)return
 const record=binRecord(kind,item,index)
 if(page)record.page=page.id
 if(source){record.source=source.id;record.label=kind==='section'?source.lessons[item]?.title||source.title:record.label}
 if(kind==='days'){
  record.day=day;record.label=day
  record.item=Object.fromEntries(fields.map(([key])=>[key,item[key]]).filter(([,v])=>v))
  if(!Object.keys(record.item).length)return notify('This reflection is empty.')
 }
 if(kind==='pages')record.ids=chapterSheets(item).map(s=>s.id).filter(id=>manualNotebook().marks.includes(id))
 const links=kind==='definitionTopics'?(study.definitions||[]).filter(d=>d.topic===item.id):[]
 if(links.length)record.links=links.map(d=>d.id??=crypto.randomUUID())
 const ok=await changeBin(()=>{
  recycled().unshift(record)
  if(list)list.splice(index,1)
  else if(kind==='days')for(const k in record.item)delete item[k]
  else delete study[kind]
  if(record.ids)manualNotebook().marks=manualNotebook().marks.filter(id=>!record.ids.includes(id))
  links.forEach(d=>d.topic='')
 },()=>{
  recycled().shift()
  if(list)list.splice(index,0,item)
  else if(kind==='days')Object.assign(item,record.item)
  else study[kind]=item
  if(record.ids)manualNotebook().marks.push(...record.ids)
  links.forEach(d=>d.topic=item.id)
 },!!source&&source.fa==null)
 if(ok){refresh();notify('Moved to Trash')}
}
function binRows(){
 return [...recycled(),...books.filter(b=>b.deleted).map(item=>({kind:'notebook',item,label:item.title,id:item.id}))]
}
function renderBin(query){
 const all=binRows(),rows=all.filter(r=>(binKinds[r.kind]+' '+r.label).toLowerCase().includes(query))
 $('#emptyBin').disabled=!all.length
 $('#total').textContent=rows.length+' in Trash'
 const root=$('#list')
 root.innerHTML=rows.map((r,i)=>`<article class="paper binRow"><div><small>${esc(binKinds[r.kind])}${r.time?' · '+new Date(r.time).toLocaleDateString():''}</small><h3>${esc(r.label||'Untitled')}</h3></div><div><button class="border" data-recover="${i}">Recover</button><button class="danger" data-purge="${i}">Delete permanently</button></div></article>`).join('')||'<p class="muted">'+(all.length?'No matching items.':'Trash is empty.')+'</p>'
 root.onclick=e=>{
  const b=e.target.closest('button')
  if(b?.dataset.recover!=null)recoverRow(rows[+b.dataset.recover])
  if(b?.dataset.purge!=null)purgeRows([rows[+b.dataset.purge]])
 }
}
async function recoverRow(r){
 const {kind:k,item:x,index}=r
 const old=recycled(),after=old.filter(a=>a!==r)
 const actions=[]
 const set=(obj,key,val)=>{const before=obj[key];actions.push([()=>obj[key]=val,()=>obj[key]=before])}
 let source
 if(k==='notebook')set(x,'deleted',false)
 else if(k==='days'){
  const d=study.days[r.day]||{}
  if(Object.keys(x).some(key=>d[key]))return notify('Save or move the newer reflection to Trash first.')
  set(study.days,r.day,{...d,...x})
 }else if(k==='workbench'||k==='accountingPractice'){
  const v=study[k]
  if(v&&(v.raw||Object.keys(v.manual||{}).length||Object.keys(v.samples||{}).length))return notify('Move your current practice to Trash first.')
  set(study,k,x)
 }else{
  if(r.source!=null){
   source=studyBooks().find(b=>b.id===r.source)
   if(!source)return notify('Recover the source notebook first.')
  }
  if(k==='diagram'&&!binPage(r.page))return notify('Recover the original topic or chapter first.')
  const list=k==='diagram'?binPage(r.page).blocks:source?source[k==='highlight'?'marks':'pins']:binArray(k)
  if(k==='marks'&&!locateNotebookPage(manualNotebook(),x))return notify('Recover the chapter first.')
  if(k==='definitionTopics'){
   if(list.some(t=>t.title.toLowerCase()===x.title.toLowerCase()))return notify('Rename the existing topic first.')
   for(const d of study.definitions||[])if(!d.topic&&r.links?.includes(d.id))set(d,'topic',x.id)
  }
  if(k==='pages')set(manualNotebook(),'marks',[...manualNotebook().marks,...(r.ids||[])])
  if(k==='definitions'&&x.topic&&!study.definitionTopics?.some(t=>t.id===x.topic)){
   const pending=after.find(a=>a.kind==='definitionTopics'&&a.item.id===x.topic)
   if(pending)set(pending,'links',[...(pending.links||[]),x.id])
   set(x,'topic','')
  }
  if(!list.some(v=>v===x||(x.id&&v.id===x.id)||(k==='studyBookmarks'&&v.type===x.type&&v.book===x.book&&v.index===x.index))){
   const at=Math.min(index,list.length)
   actions.push([()=>list.splice(at,0,x),()=>list.splice(at,1)])
  }
 }
 if(k!=='notebook')set(study,'recycleBin',after)
 if(await changeBin(()=>actions.forEach(a=>a[0]()),()=>actions.reverse().forEach(a=>a[1]()),k==='notebook'||!!source&&source.fa==null,k!=='notebook')){
  if(route==='trash')renderList()
  notify('Recovered · '+binKinds[k])
 }
}
function emptyPlumTrash(){purgeRows(binRows(),true)}
function purgeRows(rows,all=false){
 if(!rows.length||binBusy)return
 const old=books,bin=recycled(),ink=study.ink
 const gone=rows.filter(r=>r.kind==='notebook').map(r=>r.item)
 const ids=rows.filter(r=>r.kind==='pages').flatMap(r=>chapterSheets(r.item).map(s=>s.id))
 const pagesGone=[...ids,...rows.flatMap(r=>r.kind==='definitionTopics'&&r.item.chapter?chapterSheets(r.item.chapter).map(s=>s.id):[])]
 const kept=bin.filter(r=>!rows.includes(r)&&!pagesGone.includes(r.page)&&!gone.some(b=>b.id===r.source)&&!(r.kind==='marks'&&ids.includes(r.item)))
 const msg=all?'All '+rows.length+' items, including hidden search results':rows[0].label
 const box=plumSheet(`<h2 id="sheetHeading">${all?'Empty Trash?':'Delete permanently?'}</h2><p>${esc(msg)}</p><p>This cannot be undone. ${gone.length||pagesGone.length?'Associated trashed page links, diagrams and highlights will also be removed.':''} Existing backups stay intact.</p><div class="sheetActions"><button data-dismiss autofocus>Cancel</button><button id="purgeBin" class="danger">Delete permanently</button></div>`)
 box.querySelector('#purgeBin').onclick=async()=>{
  if(!box.open||binBusy)return
  box.oncancel=e=>e.preventDefault()
  box.querySelectorAll('button').forEach(b=>b.disabled=true)
  const ok=await changeBin(()=>{
   books=old.filter(b=>!gone.includes(b))
   study.recycleBin=kept
   if(ink){
    study.ink={...ink}
    for(const r of rows)if(r.kind==='definitions')delete study.ink['d'+r.item.id]
    for(const key in ink)if(gone.some(b=>key.startsWith(b.id+':')))delete study.ink[key]
   }
  },()=>{books=old;study.recycleBin=bin;study.ink=ink},!!gone.length)
  box.close()
  if(route==='trash')renderList()
  if(ok)notify(all?'Trash emptied':'Permanently deleted')
 }
}

function refreshBinBookmarks(){
 if(current&&tab==='Bookmarks')renderBody()
 else definitionPage()
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-bin]')
 if(!button)return
 e.stopPropagation()
 const {bin:k,value:v,origin}=button.dataset
 if(k==='definitions'){
  const d=study.definitions[+v],t=study.definitionTopics?.find(a=>a.id===d.topic)
  const topicView=$('.topicEditor'),page=notebookPageId
  return trashItem(k,d,()=>topicView&&t?showTopicNotebook(t,page):refreshBinBookmarks())
 }
 if(origin){
  const b=studyBooks().find(a=>a.id===origin)
  if(b)return trashItem(k,k==='section'?+v:b.marks[+v],refreshBinBookmarks,b)
 }
 if(k==='days')return trashItem(k,study.days[journalDate]||{},()=>journal(journalDate))
 if(k==='pages')return trashItem(k,manualNotebook().pages[+v],()=>showNotebook())
 if(k==='errors')return trashItem(k,study.errors[+v],()=>mistakes())
 if(k==='mocks')return trashItem(k,study.mocks[+v],()=>exam())
 if(k==='goals')return trashItem(k,study.goals.find(g=>String(g.id)===v),()=>goalPage())
 if(k==='lecturePlans')return trashItem(k,study.lecturePlans.find(g=>String(g.id)===v),()=>planProgressPage())
 if(k==='accountingPractice'||k==='workbench'){
  const x=study[k]
  if(!x.raw&&!Object.keys(x.manual||{}).length&&!Object.keys(x.samples||{}).length)return notify('Nothing to move yet.')
  trashItem(k,x,()=>k==='workbench'?scenarioPage():accountingPage())
 }
},true)

