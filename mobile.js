(()=>{
const phone=matchMedia('(max-width: 900px)'),body=document.body,nav=document.querySelector('#navigation'),edge=document.querySelector('#edgeMenu'),fold=document.querySelector('#fold'),main=document.querySelector('main')
function toggle(open){
 body.classList.toggle('menuOpen',open)
 edge.setAttribute('aria-expanded',String(open))
 main.inert=open
 nav.inert=phone.matches&&!open
 if(open)fold.focus()
 else if(phone.matches)edge.focus({preventScroll:true})
}
function sync(){
 body.classList.toggle('narrow',!phone.matches&&!!study.narrow)
 toggle(false)
 fold.title=phone.matches?'Close menu':study.narrow?'Expand sidebar':'Collapse sidebar'
 fold.setAttribute('aria-label',fold.title)
}
phone.addEventListener('change',sync)
sync()
edge.onclick=()=>toggle(true)
document.querySelector('#shade').onclick=()=>toggle(false)
nav.addEventListener('click',e=>{
 if(!phone.matches)return
 if(e.target.closest('#fold')){e.stopPropagation();toggle(false)}
 else if(e.target.closest('[data-go],#recent button,.brand'))toggle(false)
},true)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&body.classList.contains('menuOpen'))toggle(false)})
let start
nav.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true})
nav.addEventListener('touchend',e=>{
 const end=e.changedTouches[0]
 if(phone.matches&&start&&start.clientX-end.clientX>65&&Math.abs(start.clientY-end.clientY)<45)toggle(false)
},{passive:true})
})()

function showPlumRequirements(){
 if(document.querySelector('dialog.plumSheet[open]'))return
 const panel=plumSheet(`
 <button data-dismiss class="sheetClose" aria-label="Close">×</button>
 <small>PLUM &nbsp; / &nbsp; DEVICE REQUIREMENTS</small>
 <h2 id="sheetHeading">Apple Intelligence</h2>
 <p>Some AI features require a compatible device with Apple Intelligence turned on.</p>
 <div style="border-block:1px solid #e7d9c9;padding:14px 0;line-height:1.5">
 <strong>Mac</strong><br>Apple silicon · macOS 27 or later
 <div style="margin-top:14px"><strong>iPhone</strong><br>iOS 27 or later · iPhone 15 Pro, 15 Pro Max or a compatible newer model</div>
 </div>
 <p style="font-size:14px;color:#674f60">Plum’s Mac app uses Apple Intelligence for features like Ask Tutor and translation. The website works without it and doesn’t include those native AI features.</p>
 <div class="sheetActions"><button class="sheetSave" data-dismiss>Got it</button></div>`)
 panel.style.maxHeight='85vh'
 panel.style.overflowY='auto'
}
;(()=>{
 const menu=document.querySelector('#edgeMenu')
 const strip=document.createElement('div')
 strip.id='plumMobileStrip'
 menu.before(strip)
 strip.append(menu)
 menu.innerHTML='<strong>PLUM</strong><small>MENU</small>'
 const info=document.createElement('button')
 info.id='plumRequirements'
 info.setAttribute('aria-haspopup','dialog')
 info.setAttribute('aria-label','Apple Intelligence requirements')
 info.innerHTML=`<svg aria-hidden="true" width="16" height="19" viewBox="0 0 24 28" fill="currentColor"><path d="M16.9.8c.2 2.9-2.2 6-5.2 5.9C11.4 4 14.1 1 16.9.8ZM21.8 9.5c-4.3 2.5-3.9 8.6.9 10.4-1.1 3-3.6 7.1-6 7.1-1.7 0-2.7-1.1-4.8-1.1S8.7 27 7.2 27C4 27 .8 20.1.8 15.3.8 10.6 3.6 7 7.6 7c1.7 0 3.3 1.2 4.5 1.2S15.2 7 17 7c2 0 3.8.8 4.8 2.5Z"/></svg>Intelligence <span aria-hidden="true">›</span>`
 info.onclick=showPlumRequirements
 strip.append(info)
})()
