let study={language:'english',entries:[],days:{},state:'idle',since:0}
let journalDate=''
let studyReady=false
const pad2=n=>String(n).padStart(2,'0')
function dayKey(date=new Date()){
 return [date.getFullYear(),pad2(date.getMonth()+1),pad2(date.getDate())].join('-')
}
function dateAt(key){return new Date(key+'T00:00:00')}
function offsetDay(key,step){
 const d=dateAt(key)
 d.setDate(d.getDate()+step)
 return dayKey(d)
}
function duration(ms){
 const seconds=Math.max(0,Math.floor(ms/1000))
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(pad2).join(':')
}
function clock(ms){return new Date(ms).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
async function persistStudy(){
 if(!studyReady)return false
 try{await native('saveStudy',JSON.stringify(study));return true}
 catch{notify('Unable to save your timer and journal. Please export your journal.')}
}
function daily(key,now=Date.now()){
 const from=+dateAt(key),to=+dateAt(offsetDay(key,1))
 const spans=[...study.entries]
 if(study.since&&study.since<=now)spans.push({start:study.since,end:now,type:study.state,topic:study.topic,live:true})
 const entries=spans.filter(s=>s.start<to&&s.end>from).map(s=>({...s,start:Math.max(s.start,from),end:Math.min(s.end,to),live:!!s.live&&now<to}))
 const sum=(...types)=>entries.filter(s=>types.includes(s.type)).reduce((total,s)=>total+Math.max(0,s.end-s.start),0)
 return {entries,focus:sum('focus'),rest:sum('short','long'),paused:sum('paused')}
}
const labelsForTime={focus:'Studying',short:'Short break',long:'Long break',paused:'Paused',idle:'Study timer',ended:'Day complete'}
function timeButton(id,label){return '<button data-time="'+id+'">'+label+'</button>'}
function weekFocus(now){
 const monday=new Date(now)
 monday.setHours(0,0,0,0)
 monday.setDate(monday.getDate()-(monday.getDay()+6)%7)
 const start=+monday
 const overlap=(a,b)=>Math.max(0,Math.min(now,b)-Math.max(start,a))
 let result=study.state==='focus'&&study.since?overlap(study.since,now):0
 for(const span of study.entries)if(span.type==='focus'&&span.end>start)result+=overlap(span.start,span.end)
 return result
}
function showIntervals(){
 const box=plumSheet(`<button type="button" class="sheetClose" data-dismiss aria-label="Close" autofocus>×</button>
 <small id="intervalDay"></small><h2 id="sheetHeading">Breaks & pauses</h2>
 <div class="intervalTotals"><div>Breaks<strong id="breakSum"></strong></div><div>Paused<strong id="pauseSum"></strong></div></div>
 <div id="intervalRows"></div>`)
 box.classList.add('timeSheet')
 tick()
}
function updateIntervals(today,total){
 const rows=$('#intervalRows')
 if(!rows)return
 const intervals=total.entries.filter(x=>['paused','short','long'].includes(x.type))
 const stamp=ms=>new Date(ms).toTimeString().slice(0,8)
 $('#intervalDay').textContent=dateAt(today).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})
 $('#breakSum').textContent=duration(total.rest)
 $('#pauseSum').textContent=duration(total.paused)
 const html=intervals.reverse().map(x=>`<div class="intervalRow"><div><b>${labelsForTime[x.type]}</b>
 <span>${stamp(x.start)} – ${x.live?'Now':stamp(x.end)}</span></div><strong>${duration(x.end-x.start)}</strong></div>`).join('')||
 '<p>No breaks or pauses recorded today.</p>'
 if(rows.innerHTML!==html)rows.innerHTML=html
}


function drawTimer(){
 const state=study.state
 let controls=timeButton('focus','▶  Start study')
 if(state==='focus') controls=timeButton('paused','Ⅱ   Stop study')
 if(state==='paused')controls=timeButton('short','Short break')+timeButton('long','Long break')+timeButton('focus','Resume')+timeButton('ended','End day')
 if(state==='short'||state==='long')controls=timeButton('focus','Resume study')+timeButton('ended','End day')
 $('#timer').innerHTML='<div class="timerhead">Today · '+labelsForTime[state]+'</div><button type="button" id="elapsed" title="Show today’s breaks and pauses" aria-haspopup="dialog"></button><div id="today"><span>This week</span><b id="weekElapsed" title="Monday to now"></b></div><div class="timekeys">'+controls+'</div><div id="quietStatus"></div><button id="resumeSlip" title="Where I left off"><span aria-hidden="true">⚑</span> <b>Pick up here</b></button>'
 $('#elapsed').onclick=showIntervals
 refreshSlip()
 tick()
}
function changeTimer(next){
 const now=Date.now(),prev=study.state
 if(study.since&&now>study.since)study.entries.push({type:prev,start:study.since,end:now,topic:study.topic})
 if(next==='focus')study.topic=current?.title||(['idle','ended'].includes(prev)?'Independent study':study.topic)
 study.since=['focus','short','long','paused'].includes(next)?now:0
 study.state=next;setLock()
 if(next==='focus'||prev==='focus')quietMode()
 if(next==='ended'){
 const key=dayKey()
 study.days[key]={...study.days[key],ended:now}
 }
 persistStudy()
 drawTimer()
 if(next==='ended'&&route!=='new')journal(dayKey())
 else if(route==='journal')journal(journalDate)
 else if(next==='ended')notify('Day saved. Open Journal to add your reflection.')
 if((prev==='focus'&&next==='paused')||next==='short'||next==='long'){if(!document.querySelector('#teaBreak[open]'))showTeaBreak()}
 else if(next==='focus'&&prev!=='focus'&&(study.place?.text||study.place?.nextStep))showSlip('resume')
}
function tick(){
 const now=Date.now(),today=dayKey(new Date(now))
 if(!$('#elapsed'))return
 if(study.state==='ended'&&study.days[today]?.ended===undefined){
 study.state='idle';drawTimer();return
 }
 const total=daily(today,now)
 const elapsed=$('#elapsed')
 elapsed.textContent=duration(total.focus)
 elapsed.setAttribute('aria-label','Study today '+elapsed.textContent+'. Show breaks and pauses')
 $('#weekElapsed').textContent=duration(weekFocus(now))
 updateIntervals(today,total)
 if(route==='journal'&&$('#focusTotal')){
 const d=daily(journalDate,now)
 $('#focusTotal').textContent=duration(d.focus)
 $('#breakTotal').textContent=duration(d.rest)
 if($('#liveTime')&&d.entries.length)$('#liveTime').textContent=duration(d.entries.at(-1).end-d.entries.at(-1).start)
 }
}
const fields=[['goal','Study goal','What do you want to understand?'],['learned','What I learned','Explain it in your own words…'],['review','Questions & weak spots','What needs another look?'],['next','Next session','Where will you start?']]
function journal(key){
 current=null;route='journal';journalDate=key
 const day=study.days[key]||{},d=daily(key),today=dayKey()
 const recentDays=Array.from({length:7},(_,i)=>offsetDay(key,i-6))
 const values=recentDays.map(k=>daily(k).focus)
 const peak=Math.max(...values,1)
 const history=d.entries.map(e=>`<div class="row log"><span>${clock(e.start)} – ${e.live?'now':clock(e.end)}</span><b>${esc(e.type==='focus'?e.topic:labelsForTime[e.type])}</b><span ${e.live?'id="liveTime"':''}>${duration(e.end-e.start)}</span></div>`).join('')
 show(`<div class="row"><small>Daily journal</small>${action('exportDay','Export day')}</div>
 <h1>${dateAt(key).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</h1>
 <div class="row"><div class="group">${timeButton('back','‹')}<input type="date" id="date" value="${key}" max="${today}">${key<today?timeButton('forward','›')+timeButton('today','Today'):''}</div><span class="muted">${day.ended?'Day ended at '+clock(day.ended):''}</span></div>
 <div class="paper summary"><div><small>Study</small><h2 id="focusTotal">${duration(d.focus)}</h2><small>Breaks</small><h2 id="breakTotal">${duration(d.rest)}</h2></div>
 <div class="week">${values.map((v,i)=>`<button data-day="${recentDays[i]}" title="${recentDays[i]} · ${duration(v)}"><i style="height:${3+v/peak*78}px"></i>${dateAt(recentDays[i]).toLocaleDateString('en',{weekday:'short'})}</button>`).join('')}</div></div>
 ${checkIn(day)}<div class="paper"><div class="row"><h3>Reflection</h3><button type="button" class="binMove" data-bin="days" data-value="">Trash reflection</button><span id="journalSave" class="muted">Autosaves locally</span></div>
 ${fields.map(([id,title,placeholder])=>`<label for="${id}">${title}</label><textarea id="${id}" data-field="${id}" rows="${id==='learned'?4:2}" placeholder="${placeholder}">${esc(day[id])}</textarea>`).join('')}</div>
 <div class="paper"><h3>Session log</h3>${history||'<p class="muted">Start the timer to record your first session.</p>'}</div>`)
 $('#date').onchange=e=>{if(e.target.value&&e.target.value<=today)journal(e.target.value)}
 for(const area of document.querySelectorAll('[data-field]'))area.oninput=async()=>{
 const entry=study.days[key]??={}
 entry[area.dataset.field]=area.value
 $('#journalSave').textContent='Saving…'
 const ok=await persistStudy()
 if(area.isConnected)$('#journalSave').textContent=ok?'Saved locally':'Save failed'
 }
}
async function exportDay(){
 const day=study.days[journalDate]||{},d=daily(journalDate)
 const lines=['# '+journalDate,'Study '+duration(d.focus)+' · Breaks '+duration(d.rest),...metrics.map(([id,label])=>label+' · '+(day[id]?day[id]+'/5':'Not logged')),...fields.map(([id,title])=>'## '+title+'\n'+(day[id]||'')),'## Sessions',...d.entries.map(e=>clock(e.start)+' – '+clock(e.end)+' · '+(e.type==='focus'?e.topic:labelsForTime[e.type])+' · '+duration(e.end-e.start))]
 try{await native('export',lines.join('\n\n'))}catch{notify('Unable to export journal.')}
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(!button||!studyReady)return
 const {time,day}=button.dataset
 if(day)return journal(day)
 if(!time)return
 if(time==='back'||time==='forward')return journal(offsetDay(journalDate,time==='back'?-1:1))
 if(time==='today')return journal(dayKey())
 changeTimer(time)
})
async function initStudy(){
 try{
 const stored=await native('readStudy')
 if(stored)Object.assign(study,JSON.parse(stored))
 studyReady=true
 drawTimer()
 setInterval(tick,1000)
 }catch{notify('Unable to load study history.')}
}

function showTeaBreak(){
 const box=document.createElement('dialog')
 box.id='teaBreak'
 box.setAttribute('aria-labelledby','teaTitle')
 box.innerHTML=`
 <div class="teaInner">
 <button class="teaClose" aria-label="Close and stay on break" autofocus>×</button>
 <svg viewBox="0 0 480 262" aria-hidden="true">
 <defs>
 <linearGradient id="teaSilver"><stop stop-color="#857789"/><stop offset=".29" stop-color="#fffdf0"/><stop offset=".54" stop-color="#bebac2"/><stop offset=".84" stop-color="#73697c"/><stop offset="1" stop-color="#e3d7d2"/></linearGradient>
 <linearGradient id="teaRose" x2=".2" y2="1"><stop stop-color="#fff1df"/><stop offset=".46" stop-color="#ffa98c"/><stop offset="1" stop-color="#ba5062"/></linearGradient>
 <linearGradient id="teaNews" x2=".8" y2="1"><stop stop-color="#fffef0"/><stop offset="1" stop-color="#e7c9a6"/></linearGradient>
 <radialGradient id="teaShadow"><stop stop-color="#29132c" stop-opacity=".48"/><stop offset="1" stop-color="#29132c" stop-opacity="0"/></radialGradient>
 </defs>
 <ellipse cx="241" cy="221" rx="228" ry="36" fill="url(#teaShadow)"/>
 <g stroke="#42293f" stroke-width="3" stroke-linejoin="round">
 <path d="M391 81 Q467 54 425 156" stroke-width="16" fill="none" stroke-linecap="round"/>
 <path d="M316 79L271 66 317 130" fill="url(#teaSilver)"/>
 <path d="M299 75L410 75 389 150H321Z M321 156H389L407 211Q355 230 303 211Z" fill="url(#teaSilver)"/>
 <path d="M319 78L334 148H350L345 78M334 158L323 214 351 218 350 158" fill="#fff9ea" opacity=".6" stroke="none"/>
 <path d="M388 78L374 149M374 159L386 215" opacity=".45"/>
 <rect x="317" y="147" width="76" height="10" rx="5" fill="#493046"/>
 <path d="M296 76L346 52H362L413 76Z" fill="url(#teaSilver)"/>
 <path d="M346 53L342 37Q354 31 366 37L362 53Z" fill="#50304a"/>
 <circle cx="369" cy="177" r="6" fill="#ffcb70"/>
 <g transform="translate(33 88) rotate(-10 98 67)">
 <rect y="9" width="191" height="126" rx="6" fill="#bc977f"/>
 <rect y="5" width="191" height="126" rx="6" fill="#fff2d6"/>
 <rect width="193" height="126" rx="6" fill="url(#teaNews)"/>
 <text x="96" y="34" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="28" stroke="none" fill="#48253f">Plum Post</text>
 <path d="M12 43H180M12 48H180M12 112H178"/>
 <rect x="13" y="56" width="62" height="48" rx="2" fill="#9e537b" stroke="none"/>
 <path d="M17 99L40 71 55 90 63 81 73 99" fill="#ffd49d" stroke="none"/>
 <circle cx="59" cy="66" r="6" fill="#ffead1" stroke="none"/>
 <path d="M84 59H178M84 68H166M84 77H178M84 86H126M133 86H178M84 95H126M133 95H178M84 103H121M133 103H163" opacity=".72"/>
 </g>
 <ellipse cx="238" cy="226" rx="91" ry="18" fill="url(#teaRose)"/>
 <path d="M291 167C352 141 330 215 285 207" fill="none" stroke-width="15"/>
 <path d="M291 167C352 141 330 215 285 207" fill="none" stroke="#ffa98c" stroke-width="9"/>
 <path d="M175 158Q178 237 237 230Q296 237 299 158Z" fill="url(#teaRose)"/>
 <ellipse cx="237" cy="158" rx="62" ry="14" fill="#ffeedb"/>
 <ellipse cx="237" cy="161" rx="53" ry="9" fill="#a74820" stroke="#e78f44"/>
 <path d="M198 160Q214 155 234 156" stroke="#ffd678" fill="none" stroke-linecap="round"/>
 <path d="M266 160Q289 154 280 189" stroke-width="1.8" fill="none"/>
 <path d="M280 184L289 190 285 206 269 202 273 187Z" fill="#fbce66" stroke-width="2"/>
 <path d="M209 191v4M253 191v4M225 196q6 9 12 0" stroke-linecap="round" stroke-width="5" fill="none"/>
 <path d="M201 201h7M254 201h7" stroke="#d96967" stroke-linecap="round" stroke-width="6"/>
 </g>
 <g stroke="#fff9eb" stroke-width="5" stroke-linecap="round" fill="none" class="teaSteam">
 <path d="M224 135C204 112 245 107 225 81"/><path d="M248 133C234 116 268 109 251 93"/>
 </g>
 <path d="M134 29l4 13 12 4-12 4-4 13-4-13-12-4 12-4ZM63 62l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffe096"/>
 </svg>
 <h2 id="teaTitle"><b></b> on break</h2>
 <div class="teaState"></div>
 <div class="teaOptions"><button data-rest="short">Short break</button><button data-rest="long">Long break</button></div>
 <button class="teaResume">▶ &nbsp; Resume study</button>
 <div class="teaOptions"><button class="teaNote">Pick up here</button><button class="teaEnd">End day</button></div>
 </div>`
 box.querySelector('b').textContent=study.profile?.name?.trim().toUpperCase()||'USER'
 const update=()=>{
  box.querySelector('.teaState').textContent=labelsForTime[study.state]+'  ·  '+duration(Math.max(0,Date.now()-study.since))
  box.querySelectorAll('[data-rest]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.rest===study.state)))
 }
 box.onclick=e=>{
  e.stopPropagation()
  const btn=e.target.closest('button')
  if(!btn)return
  if(btn.dataset.rest){
   if(study.state!==btn.dataset.rest)changeTimer(btn.dataset.rest)
   update()
  }else if(btn.classList.contains('teaNote'))showSlip('stop')
  else{
   box.close();box.remove();clearInterval(clockId)
   if(btn.classList.contains('teaResume'))changeTimer('focus')
   if(btn.classList.contains('teaEnd'))changeTimer('ended')
  }
 }
 box.onkeydown=e=>e.stopPropagation()
 document.body.append(box)
 update()
 box.showModal()
 const clockId=setInterval(update,1000)
 box.onclose=()=>{clearInterval(clockId);box.remove()}
}
