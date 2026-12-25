function accountingPage(){
 current=null;route='accounting'
 const books=[
 [['Invest cash','Cash',3000,'Capital',-3000],['Bank part of the cash','Bank',2000,'Cash',-2000],['Buy goods','Purchases',200,'Bank',-200],['Cash sale','Cash',350,'Sales',-350]],
 [['Invest cash','Cash',5000,'Capital',-5000],['Buy goods on credit','Purchases',700,'Supplier',-700],['Return goods','Supplier',40,'Purchase returns',-40],['Pay supplier','Supplier',660,'Cash',-660]]]
  const state=study.accountingPractice??={raw:'',manual:{},ready:false}
 let r,dialog,posted=[]
 const original=structuredClone(books)
 state.samples??={}
 for(const i of [0,1])if(state.samples[i])books[i]=state.samples[i]
 books.push([])
 const nature=name=>{
 if(book===2)return ({'Sales returns':'Contra-income','Purchase returns':'Contra-purchases','Discounts received':'Other income','Accumulated depreciation':'Contra-asset','Allowance for receivables':'Contra-asset'})[name]||({A:'Asset',E:'Expense',C:'Equity',I:'Income',L:'Liability',D:'Drawings'})[r.types[name]]
 
 if(['Cash','Bank'].includes(name))return 'Asset'
 if(name==='Purchases')return 'Expense'
  return ({Capital:'Equity',Sales:'Income','Purchase returns':'Contra-purchases'})[name]||'Liability · payable'
 }
 const money=n=>book===2&&tab<6?r.fmt(Math.abs(n)):'$'+Math.abs(n).toLocaleString('en-US'), letter=i=>book===2?posted[i].ref:String.fromCharCode(65+i)
 const tabs=['Double entries','T-accounts','Trial balance','Income statement','Statement of financial position','Statement of cash flows','AE / LIC','Returns','Discounts','Find the error']
 let tab=-1,book=2,count=0,focus=''
 const row=(...cols)=>'<tr>'+cols.map(c=>'<td>'+c+'</td>').join('')+'</tr>'
 const table=(heads,body,cls='')=>'<div class="acScroll"><table class="'+cls+'"><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'
 const amounts=n=>[n>0?money(n):'—',n<0?money(n):'—']
 const link=name=>'<button class="acLink" data-ledger="'+name+'">'+name+' ↗</button>'
 const card=(title,html)=>'<article><h2>'+title+'</h2>'+html+'</article>'
 const tip=s=>'<div class="acTip">'+s+'</div>'
 function trial(lines,drill=false){
 let dr=0,cr=0
 const rows=lines.map(([name,v])=>{
 dr+=Math.max(v,0);cr+=Math.max(-v,0)
 return row(drill?name:link(name),...amounts(v))
 }).join('')
 return table(['Account','Debit · Dr','Credit · Cr'],rows+row(Math.round(dr*100)===Math.round(cr*100)?'Balanced ✓':'Difference · '+money(dr-cr),money(dr),money(cr)),'acAmounts acTotal')
 }
  function statements(balances){
 const mine=book===2,company=mine&&r?.kind==='Company'
 const b=new Map(balances.map(([a,v])=>[a,Math.round(v*(mine?1:100))]))
 const val=a=>b.get(a)||0
 const fmt=n=>mine&&r?r.fmt(Math.abs(n)):'$'+(Math.abs(n)/100).toLocaleString('en-US',{minimumFractionDigits:2})
 const showAmount=n=>n<0?'('+fmt(n)+')':fmt(n)
 const errors=[],notes=[]
 const warn=(tab,msg)=>errors.push({step:tab,text:msg})
 const options=(state.statements??={})[book]||{}
 const end=options.date?new Date(options.date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):''
 const source=mine?posted.slice(0,count):[]
 const kind=a=>mine?r.types[a]:({Asset:'A',Expense:'E',Income:'I',Equity:'C','Contra-purchases':'E'})[nature(a)]||(nature(a).startsWith('Asset')?'A':'L')
 const total=k=>[...b].reduce((s,[a,v])=>s+(kind(a)===k?v:0),0)
 const sales=-val('Sales'),returns=val('Sales returns'),revenue=sales-returns
 const purchases=val('Purchases'),back=-val('Purchase returns'),freight=val('Carriage inwards')
 const periodic=!!(purchases||back||val('Inventory adjustment')||source.some(t=>t.close||t.open&&t.entries.some(e=>e.a==='Inventory'))&&!b.has('Cost of sales'))
 const counted=source.some(t=>t.close)
 const opening=periodic?val('Inventory')+val('Inventory adjustment'):0
 const closing=periodic?(counted?val('Inventory'):sales?0:opening+purchases-back+freight):val('Inventory')
 if(periodic&&!counted)notes.push('No closing count supplied. '+(sales?'Closing inventory is assumed to be zero.':'Goods available are assumed unsold.')+' Add closing inventory to Scenario to confirm cost of sales.')
 if(sales&&!periodic&&!b.has('Cost of sales'))notes.push('No cost of sales was supplied. Check whether the sales relate to goods or services.')
 const cost=opening+purchases-back+freight+val('Cost of sales')-(periodic?closing:0)
 const gross=revenue-cost
 if(cost<0||closing<0)warn(3,'Check the inventory count, purchases and returns. Inventory or cost of sales is negative.')
 if(counted&&source.some((t,i)=>t.close&&source.slice(i+1).some(x=>x.entries.some(e=>['Sales','Purchases','Inventory','Purchase returns','Sales returns'].includes(e.a)))))warn(3,'Move the closing inventory count after the last goods transaction.')
 const other=[],expenses=[],fixed=[],current=[],long=[],short=[]
 const add=(arr,a,v)=>{if(v)arr.push([a,v])}
 const sum=arr=>arr.reduce((s,x)=>s+x[1],0)
 const excluded=['Sales','Sales returns','Purchases','Purchase returns','Carriage inwards','Cost of sales','Inventory adjustment','Interest expense','Inventory','Loan']
 add(current,'Inventory',closing)
 const loan=-val('Loan'),due=Math.round(Number(options.due||0)*100)
 if(loan<0||due>loan||due<0)warn(4,'Check loan repayments and the portion due within 12 months.')
 add(long,'Loan due after 12 months',loan-due)
 add(short,'Loan due within 12 months',due)
 if(loan&&options.due==null)notes.push('The loan is treated as long-term. Set the amount due within 12 months in Statement details.')
 for(const [a,v] of b){
 if(excluded.includes(a))continue
 const k=kind(a)
 if(k==='I'||a==='Discounts received')add(other,a,-v)
 else if(k==='E')add(expenses,a,v)
 else if(k==='A'){
 if(['Motor vehicles','Equipment','Machinery','Furniture','Premises','Fixtures','Accumulated depreciation'].includes(a))add(fixed,a,v)
 else if(v<0&&['Bank','Trade receivables','Prepayments'].includes(a))add(short,a==='Bank'?'Bank overdraft':a==='Trade receivables'?'Customer advances':'Accrued expenses',-v)
 else add(current,a,v)
 }else if(k==='L'){
 if(v>0&&['Trade payables','Sales tax'].includes(a))add(current,a==='Sales tax'?'Tax recoverable':'Supplier advances',v)
 else add(short,a,-v)
 }
 }
 const operating=gross+sum(other)-sum(expenses),interest=val('Interest expense'),profit=operating-interest
 const capital=-total('C'),draw=total('D'),equity=capital+profit-draw
 const assets=sum(fixed)+sum(current),liabilities=sum(long)+sum(short)
 if(sum(fixed)<0)warn(4,'Accumulated depreciation exceeds the recorded non-current assets.')
 if(-val('Allowance for receivables')>Math.max(0,val('Trade receivables')))warn(4,'The allowance exceeds trade receivables.')
 if(!Number.isSafeInteger(profit)||profit!==-total('I')-total('E')+closing-val('Inventory'))warn(3,'Profit does not reconcile to the income and expense balances.')
 if(!Number.isSafeInteger(assets)||assets!==equity+liabilities)warn(4,'Assets differ from equity and liabilities by '+fmt(assets-equity-liabilities)+'.')
 const full=mine&&r&&count===posted.length&&count
 if(full&&profit!==r.end.P&&!(periodic&&!counted))warn(3,'Review the journal and closing inventory. Profit differs from the scenario calculation.')
 const line=(a,v,style='')=>'<tr class="'+style+'"><td>'+esc(a)+'</td><td>'+(v==null?'':showAmount(v))+'</td></tr>'
 const section=a=>line(a,null,'fsGroup'),subtotal=(a,v)=>line(a,v,'fsSum')
 const detail=arr=>arr.map(([a,v])=>line(a,v)).join('')
 const opt=(a,v)=>v?line(a,v):''
 const pnl=line('Sales',sales)+opt('Less sales returns',-returns)+subtotal('Revenue',revenue)+section('Cost of sales')+
 (periodic?line('Opening inventory',opening)+line('Purchases',purchases)+opt('Less purchase returns',-back)+opt('Carriage inwards',freight)+line('Less closing inventory',-closing):opt('Carriage inwards',freight))+
 opt('Direct cost of sales',val('Cost of sales'))+subtotal('Total cost of sales',cost)+subtotal('Gross profit / (loss)',gross)+
 (other.length?section('Other income')+detail(other):'')+section('Operating expenses')+detail(expenses)+subtotal('Total operating expenses',sum(expenses))+subtotal('Operating profit / (loss)',operating)+opt('Finance costs · Interest',-interest)+subtotal('Profit / (loss) for the period',profit)
 const position=section('Non-current assets')+detail(fixed)+subtotal('Total non-current assets',sum(fixed))+section('Current assets')+detail(current)+subtotal('Total current assets',sum(current))+subtotal('Total assets',assets)+
 section('Equity')+line(company?'Share capital':'Opening capital and contributions',capital)+line('Profit / (loss) for the period',profit)+opt(company?'Less dividends':'Less drawings',-draw)+subtotal('Total equity',equity)+
 section('Non-current liabilities')+detail(long)+subtotal('Total non-current liabilities',sum(long))+section('Current liabilities')+detail(short)+subtotal('Total current liabilities',sum(short))+subtotal('Total equity and liabilities',equity+liabilities)
 // Direct method for a trading business. All amounts are integer minor units.
 const buckets=[new Map(),new Map(),new Map()]
 let startCash=0,unresolved=0,transfers=0,noncash=0,started=false
 const cashNames=['Cash','Bank']
 const ppe=['Motor vehicles','Equipment','Machinery','Furniture','Premises','Fixtures']
 const lines=books[book].slice(0,count)
 const trace=[],reviews=[]
 state.cashChoices??={}
 function include(i,category,label,v){
 const group=buckets[category]
 group.set(label,(group.get(label)||0)+v)
 trace.push(row(letter(i),label,showAmount(v)))
 }
 let assetCredit=false
 lines.forEach(([title,...pairs],i)=>{
 const tx=mine?source[i]:null
 const amounts=new Map()
 for(let j=0;j<pairs.length;j+=2)amounts.set(pairs[j],(amounts.get(pairs[j])||0)+Math.round(pairs[j+1]*(mine?1:100)))
 const has=a=>amounts.has(a)
 const cash=(amounts.get('Cash')||0)+(amounts.get('Bank')||0)
 const other=[...amounts.keys()].filter(a=>!cashNames.includes(a))
 const asset=other.some(a=>ppe.includes(a))
 if(tx?.open||/^opening (cash|bank|balance)/i.test(title)){
 if(started)warn(5,letter(i)+' · Put opening balances before transactions.')
 startCash+=cash
 return
 }
 started=true
 if(!cash){
 if(has('Cash')&&has('Bank'))transfers++
 else noncash++
 if(asset&&other.some(a=>kind(a)==='L'))assetCredit=true
 return
 }
 const incoming=cash>0
 const payment=other.some(a=>kind(a)==='L'&&!['Loan','Sales tax'].includes(a))
 const choices=[]
 function pick(c,label){choices.push([c,label])}
 if(asset)pick(1,incoming?'Proceeds from disposal of property, plant and equipment':'Purchase of property, plant and equipment')
 if(has('Interest income'))pick(1,'Interest received')
 if(has('Interest expense'))pick(2,'Interest paid')
 if(has('Loan'))pick(2,incoming?'Proceeds from borrowings':'Repayment of borrowings')
 if(has('Capital')||has('Share capital'))pick(2,company?'Proceeds from issue of shares':'Capital introduced')
 if(has('Drawings')||has('Dividends'))pick(2,company?'Dividends paid':'Owner drawings')
 if(!choices.length){
 if(has('Sales')||has('Trade receivables')||has('Sales returns'))pick(0,incoming?'Cash received from customers':'Refunds to customers')
 else if(has('Purchases')||has('Trade payables')||has('Inventory')||has('Purchase returns')||payment&&!incoming)pick(0,incoming?'Refunds from suppliers':'Payments to suppliers')
 else if(has('Wages')||has('Salaries'))pick(0,'Payments to employees')
 else if(has('Sales tax'))pick(0,incoming?'Sales tax recovered':'Sales tax paid')
 else pick(0,incoming?'Other operating receipts':'Other operating payments')
 }
 const mixed=choices.length>1||!other.length||choices[0][0]!==0&&other.some(a=>!ppe.includes(a)&&!['Interest income','Interest expense','Loan','Capital','Share capital','Drawings','Dividends','Sales tax'].includes(a))
 if(mixed||assetCredit&&payment&&!incoming&&!asset&&!/wages|salaries/i.test(title)){
 const key=JSON.stringify([book,i,title,pairs])
 if(!mixed){
 const selected=state.cashChoices[key]
 reviews.push({key,ref:letter(i),selected})
 if(selected==='asset')return include(i,1,'Purchase of property, plant and equipment',cash)
 if(selected==='trade')return include(i,0,'Payments to suppliers',cash)
 }
 unresolved+=cash
 warn(5,letter(i)+' · '+(mixed?'Split the different cash activities into separate journal entries.':'Confirm whether this payment settles an asset purchase. Choose its category below the statement.'))
 trace.push(row(letter(i),'Needs review',showAmount(cash)))
 }else include(i,...choices[0],cash)
 })
 const net=buckets.map(g=>[...g.values()].reduce((s,x)=>s+x,0))
 const movement=net.reduce((s,n)=>s+n,0)
 const closingCash=val('Cash')+val('Bank')
 if(!Number.isSafeInteger(movement)||startCash+movement+unresolved!==closingCash)warn(5,'Opening cash plus net movements does not agree with the cash and bank ledgers.')
 if(val('Bank')<0)notes.push('The cash flow statement assumes the overdraft is repayable on demand and integral to daily cash management.')
 const flows=['operating','investing','financing'].map((name,i)=>section('Cash flows from '+name+' activities')+detail([...buckets[i]])+subtotal('Net cash '+(net[i]<0?'used in ':'from ')+name+' activities',net[i])).join('')+
 subtotal('Net increase / (decrease) in cash and cash equivalents',movement)+opt('Unclassified movements · review required',unresolved)+line('Cash and cash equivalents at beginning of period',startCash)+subtotal('Cash and cash equivalents at end of period',closingCash)
 const flowDetails=reviews.map(({ref,selected},i)=>'<label>'+ref+' · Payment for <select data-flow="'+i+'"><option value="">Choose…</option><option value="asset" '+(selected==='asset'?'selected':'')+'>Fixed asset</option><option value="trade" '+(selected==='trade'?'selected':'')+'>Trading goods</option></select></label>').join('')+'<p>Direct method · Trading business. Interest received is investing. Interest paid and distributions are financing.</p><details><summary>Cash flow details · '+trace.length+' movements</summary>'+table(['Ref','Classification','Amount'],trace.join(''))+'<p>Excluded '+noncash+' non-cash entries and '+transfers+' internal transfers.</p></details>'

 function view(isPosition,cashView=false){
 const heading=cashView?'Statement of cash flows':isPosition?'Statement of financial position':'Statement of profit or loss'
 const period=isPosition?'As at ':'For the period ended '
 return '<details class="fsSetup"><summary>Statement details</summary><form id="fsForm"><label>Business name <input name="entity" maxlength="80" value="'+esc(options.entity||'')+'"></label><label>Period end <input type="date" name="date" value="'+esc(options.date||'')+'"></label>'+(loan?'<label>Loan due within 12 months <input type="number" min="0" step=".01" name="due" value="'+esc(options.due??'')+'"></label>':'')+'<button type="submit">Apply</button></form></details>'+
 card(esc(options.entity||'Business')+' · '+heading,'<p>'+period+(end||'the last selected transaction')+'</p><table class="fsSheet"><tbody>'+(cashView?flows:isPosition?position:pnl)+'</tbody></table>'+(cashView?flowDetails:''))+
 notes.map(tip).join('')+errors.map(e=>tip(e.text)).join('')+'<button data-tab="2">Review trial balance</button>'
 }
 return {errors,notes,view,reviews}
 }

 function audit(entries,ledger,balances,fs){
 const custom=book===2,problems=[],scale=custom?1:100
 const cents=v=>Math.round(v*scale)
 const issue=(step,text)=>problems.push({step,text})
 const ready=!custom||!!r
 if(custom&&r){
 for(const t of r.rows)if(t.error)issue(-2,t.ref+' · '+t.error)
 if(count===posted.length)for(const msg of r.issues)if(/^(Equation difference|An unusual trade)/.test(msg))issue(1,msg)
 }
 const expected=new Map()
 let postings=0
 entries.forEach(([, ...pairs],i)=>{
 const source=custom?posted[i].entries:pairs.flatMap((a,j)=>j%2?[]:[{a,n:pairs[j+1]}])
 let net=0
 const signs=new Map()
 for(const {a,n} of source){
 const v=cents(n)
 if(!Number.isSafeInteger(v)||!v||!nature(a))issue(-2,letter(i)+' · Check the amount and account type.')
 if(signs.has(a)&&signs.get(a)!==Math.sign(v))issue(0,letter(i)+' · '+a+' appears on both sides. Review this posting.')
 signs.set(a,Math.sign(v))
 expected.set(a,(expected.get(a)||0)+v)
 net+=v;postings++
 }
 if(net||signs.size<2)issue(0,letter(i)+' · Check the debit and credit amounts.')
 if(source.length*2!==pairs.length||source.some(({a,n},j)=>pairs[j*2]!==a||cents(n)!==cents(pairs[j*2+1])))issue(0,letter(i)+' · The journal and double entry differ.')
 })
 let difference=0
 const trialMap=new Map(balances)
 for(const [a,n] of expected){
 const lines=ledger.get(a)||[]
 const total=lines.reduce((sum,l)=>sum+cents(l.value),0)
 if(!Number.isSafeInteger(total)||total!==n)issue(1,a+' · Ledger postings differ from the journal.')
 if((a==='Cash'||a==='Inventory')&&total<0)issue(1,a+' is negative. Check opening balances and payment details.')
 if(cents(trialMap.get(a))!==total)issue(2,a+' · Check the balance transferred to the trial balance.')
 }
 for(const [,n] of balances)difference+=cents(n)
 if(difference||balances.length!==expected.size)issue(2,'Trial balance difference · '+(custom?r.fmt(Math.abs(difference)):money(difference/100)))
 if(entries.length)problems.push(...fs.errors)
 const ok=ready&&entries.length>0&&!problems.length
 const status=problems.length?problems.length+' to review':ok?'Good to go':'Awaiting entries'
 const path=[[-1,'Scenario'],[-2,'Journal entries'],[0,'Double entries'],[1,'T-accounts'],[2,'Trial balance'],[3,'Income statement'],[4,'Statement of financial position'],[5,'Statement of cash flows']]
 const plane=`<div class="boarding"><div class="ticket"><div class="coupon">
 <div class="airline">✈ &nbsp; PLUM AIR <span>BOARDING PASS</span></div>
 <div class="itinerary">DR <span>···· ✈ ····</span> CR</div>
 <div class="ticketMeta"><span>FLIGHT<b>PL 747</b></span><span>GATE<b>FA1</b></span><span>SEAT<b>1A</b></span></div>
 <div class="stamp">CLEARED<br><em>GOOD TO GO</em></div></div>
 <div class="stub"><b>PL 747</b><div class="bars"></div><code>${String(postings).padStart(5,'0')}</code></div></div></div>`

 return {status,html:'<div class="acBar"><h2>Find the error</h2><button id="acRefresh">↻ Refresh</button></div>'+
 '<article role="status"><small>'+(custom?'MY SCENARIO':'PRACTICE '+(book+1))+' · '+entries.length+' of '+books[book].length+' transactions</small><h2>'+status+'</h2>'+
 (ok?plane+'<p>'+postings+' postings across '+ledger.size+' accounts. Debits and credits agree. Check the original wording for omissions or incorrect account choices.</p>':
 problems.length?problems.map(p=>'<p><button data-tab="'+p.step+'">'+path.find(x=>x[0]===p.step)[1]+' ↗</button> '+esc(p.text)+'</p>').join(''):'<p>Enter a scenario and classify the transactions to run the checks.</p>')+
 (entries.length?fs.notes.map(tip).join(''):'')+'<div class="acTabs">'+path.map(([i,label])=>'<button data-tab="'+i+'">'+label+' ↗</button>').join('')+'</div></article>'+
 '<details><summary>Separate practice question</summary>'+(tab===9?lessons[3]():'')+'</details>'}
 }

 function render(){
 const editLink=i=>'<button '+(book===2?'data-fix="'+(posted[i].id-1):'data-sample="'+i)+'">Edit</button>'
 const entries=books[book].slice(0,count),ledger=new Map()
 const journal=entries.map(([title,...items],i)=>{
 let rows='',check=0
 for(let j=0;j<items.length;j+=2){
 const name=items[j],value=items[j+1],type=nature(name)
 const other=items.filter((x,k)=>k%2===0&&items[k+1]*value<0).join(', ')
 if(!ledger.has(name))ledger.set(name,[])
 ledger.get(name).push({value,other,i})
 check+=Math.round(value*100)
 rows+=row(link(name),type,(value>0)===/^(Asset|Expense|Drawings|Contra-income)/.test(type)?'↑ Increase':'↓ Decrease',...amounts(value))
 }
 
 return '<tr class="acGroup" id="ac'+i+'"><th colspan="5">'+letter(i)+' &nbsp; · &nbsp; '+title+' '+editLink(i)+'</th></tr>'+rows
 }).join('')
 const balances=[],ledgers=[]
 for(const [name,lines] of ledger){
 const sides=[1,-1].map(sign=>lines.filter(l=>l.value*sign>0))
 const [dr,cr]=sides.map(side=>side.reduce((s,l)=>s+Math.abs(l.value),0))
 const net=Math.round((dr-cr)*100)/100,high=Math.max(dr,cr),low=Math.min(dr,cr)
 balances.push([name,net])
 const item=(label,v)=>'<div class="acItem"><span>'+label+'</span><b>'+money(v)+'</b></div>'
 const body=Array.from({length:Math.max(...sides.map(s=>s.length))},(_,i)=>row(...sides.map(s=>{
 const l=s[i]
 return l?item('<button class="acLink" data-entry="'+l.i+'">'+letter(l.i)+' · '+l.other+'</button> '+editLink(l.i),l.value):''
 }))).join('')
 const cd=item('Balance c/d',net),bd=item('Balance b/d',net)
 ledgers.push(card(name,table(['Dr · Debit','Cr · Credit'],body+(net?row(net<0?cd:'',net>0?cd:''):'')+row(item('Total',high),item('Total',high))+(net?row(net>0?bd:'',net<0?bd:''):''),'acT')+
 '<p>'+money(high)+' − '+money(low)+' = <strong>'+money(net)+(net?(net>0?' Dr':' Cr'):' · Settled')+'</strong></p>'))
 }
 const options=(arr,selected)=>arr.map((s,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+s+'</option>').join('')
 const controls='<div class="acBar"><label>Exercise <select id="acBook">'+options(['01 · Cash trading','02 · Supplier payments','My scenario'],book)+'</select></label><label>Post through <select id="acCount">'+options(books[book].map(([s],i)=>letter(i)+' · '+s),count-1)+'</select></label></div>'
 const fs=statements(balances)
 const report=audit(entries,ledger,balances,fs)
 const views=[
 ()=>tip('For each transaction, <b>total debits = total credits.</b> Select an account to trace it into the ledger.')+table(['Account involved','Nature','Change','Debit · Dr','Credit · Cr'],journal,'acAmounts'),
 ()=>tip('<b>Carried down (c/d) = heavier total − lighter total.</b> Enter it on the lighter side to equalise the totals. Bring it down (b/d) on the opposite side. A zero balance needs neither line.')+
 '<p>These are interim balances. At year-end, income, expenses and returns close to profit or loss. Select a posting to see its journal entry.</p>'+
 (focus?'<button data-tab="1">← All accounts</button>'+ledgers[[...ledger.keys()].indexOf(focus)]:'<div class="acGrid">'+ledgers.join('')+'</div>'),
 ()=>tip('Take each net balance once, on its <b>b/d side</b>. Leave settled accounts blank. Select an account to edit its source postings. Totals recalculate automatically.')+trial(balances)+'<p>Equal totals check the arithmetic. An omitted transaction, a reversed entry or a posting to the wrong account can still balance.</p>',
 ()=>fs.view(false),()=>fs.view(true),()=>fs.view(false,true),
 ...lessons
 ]
 show('<div id="acDesk"><small>FA1 &nbsp; / &nbsp; RECORDING TRANSACTIONS</small><h1>Accounting</h1><button type="button" class="binMove" data-bin="accountingPractice" data-value="">Trash practice</button><div class="acTabs">'+['Scenario','Journal entries',...tabs].map((s,k)=>{const i=k===0?-1:k===1?-2:k-2;return '<button data-tab="'+i+'" aria-pressed="'+(tab===i)+'">'+s+'</button>'}).join('')+'</div>'+
 (tab===-1?panel():tab===-2?journalView():tab<6?controls+'<p>'+(book===2?'My scenario · '+posted.length+' transactions · Trade balances use control accounts.':book?'A supplier account from purchase to settlement.':'Periodic inventory method.')+'</p>':'')+(tab===9?report.html:tab<0?'':book===2&&tab<6&&!posted.length?tip('Open Scenario to enter or review your transactions. No entries posted.'):views[tab]())+
 (tab!==-1&&tab<6?'<button data-tab="9">Find the error · '+report.status+'</button> ':'')+
 (tab>=0&&tab<5&&count?'<button data-tab="'+(tab+1)+'">Next · '+tabs[tab+1]+' →</button>':'')+'<dialog id="acCorrection"></dialog></div>')
 const root=$('#acDesk')
 dialog=$('#acCorrection')
 const form=$('#fsForm')
 if(form)form.onsubmit=e=>{
 e.preventDefault();state.statements[book]=Object.fromEntries(new FormData(form));persistStudy();render()
 }
 const input=$('#acStory')
 if(tab>=6&&tab!==9){
 const texts=[...root.querySelectorAll('article,p,.acTip,summary,td,h2,mark,b,strong')].flatMap(el=>[...el.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()))
 state.notes??={}
 const saved=state.notes[tab-3]||{}
 const edit=document.createElement('button')
 edit.textContent='Edit study text'
 root.querySelector('.acTabs').after(edit)
 const spans=texts.map((n,i)=>{
 const el=document.createElement('span')
 el.textContent=saved[i]??n.textContent;n.replaceWith(el);return el
 })
 edit.onclick=e=>{
 e.stopPropagation()
 const editing=edit.textContent==='Save text'
 if(editing){state.notes[tab-3]=spans.map(el=>el.innerText);persistStudy()}
 spans.forEach(el=>el.contentEditable=editing?'false':'plaintext-only')
 edit.textContent=editing?'Edit study text':'Save text'
 }
 }
 if(input){
 wireImport(input)
 input.oninput=()=>{
 const parts=v=>FAEngine.split(v.replace(/\b([A-Z])\.\s+(?=[A-Z][a-z])/g,'$1 '))
 const previous=parts(state.raw),next=parts(input.value)
 for(const key of Object.keys(state.manual))if(previous[key]!==next[key])delete state.manual[key]
 state.raw=input.value;state.ready=false;posted=[];books[2]=[];count=0;r=null
 $('#acStatus').textContent=''
 if($('#acExample'))$('#acExample').hidden=!!input.value.trim()
 persistStudy()
 }
 input.onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();calculate()}}
 }
 root.onclick=e=>{
 const b=e.target.closest('button')
 if(!b||b.closest('dialog,form'))return
 if(b.id==='acRefresh'||b.dataset.tab==='9'){
 e.stopPropagation()
 if(book===2&&state.raw.trim()){
 const previous=count,all=count===books[2].length
 analyze()
 if(!all)count=Math.min(previous,count)
 if(!state.ready){state.ready=true;persistStudy()}
 }
 tab=9;focus='';render();return
 }
 if(b.dataset.sample!==undefined)return correct(+b.dataset.sample,true)
 if(b.dataset.tab==='-2'){book=2;focus='';if(state.raw.trim()&&!state.ready)return calculate();tab=-2;return render()}
 if(b.dataset.fix!==undefined)return correct(+b.dataset.fix)
 if(b.id==='acRun')return calculate()
 if(b.id==='acExample'&&!input.value.trim()){input.value=example;input.oninput();return calculate()}
 if(b.dataset.tab==='-1'){tab=-1;book=2;count=books[2].length;focus='';return render()}
 if(tab===-1&&Number(b.dataset.tab)<6){
 if(!state.raw.trim()){book=2;count=0}
 else if(!state.ready||!posted.length)return calculate(Number(b.dataset.tab))
 }
 e.stopPropagation()
 const {ledger:name,entry,tab:next}=b.dataset
 focus=name||''
 tab=name?1:entry!==undefined?0:Number(next)
 render()
 if(entry!==undefined)$('#ac'+entry).scrollIntoView({block:'center'})
 }
 root.onchange=e=>{
 if(e.target.dataset.flow!==undefined){
 state.cashChoices[fs.reviews[Number(e.target.dataset.flow)].key]=e.target.value
 persistStudy();render();return
 }
 if(e.target.closest('dialog,form')||e.target.type==='file')return
 if(e.target.id==='acBook'){book=+e.target.value;count=books[book].length}
 else count=+e.target.value+1
 if(book===2&&!count)tab=-2
 focus='';render()
 }
 }
  function correct(i,sample=false){
 const a=books[book][i]
 const t=sample?{desc:a[0],why:'Edit this practice entry.',entries:a.slice(1).flatMap((x,k)=>k%2?[]:[{a:x,n:Math.round(a[k+2]*100)}])}:r.rows[i]
 const choices=sample?[...new Set(original[book].flatMap(x=>x.filter((_,k)=>k%2)))]:Object.keys(r.types)
 dialog.innerHTML=`<small>Review · T${i+1}</small><h3>${esc(t.desc)}</h3><p>${esc(t.error||t.why)}</p>
 <div id="journalRows"></div><button id="addPosting">＋ Add line</button><p id="correctionStatus" role="status"></p>
 <div class="row"><button id="clearPosting">Reset to automatic</button><div><button id="dismissPosting">Cancel</button><button id="commitPosting" class="compute">Recalculate</button></div></div>`
 function line(a,n){
 $('#journalRows').insertAdjacentHTML('beforeend',`<div class="jRow"><select aria-label="Side"><option value="1">Dr</option><option value="-1" ${n<0?'selected':''}>Cr</option></select><select aria-label="Account">${choices.sort().map(k=>`<option ${a===k?'selected':''}>${k}</option>`).join('')}</select><input type="number" aria-label="Amount" step=".01" min="0" placeholder="0.00" value="${n?(Math.abs(n)/100).toFixed(2):''}"><button aria-label="Remove line">×</button></div>`)
 $('#journalRows').lastElementChild.querySelector('button').onclick=e=>e.target.parentElement.remove()
 }
 if(t.entries.length)t.entries.forEach(e=>line(e.a,e.n));else{line('Cash',0);line('Capital',-1);$('#journalRows').lastElementChild.querySelector('input').value=''}
 $('#addPosting').onclick=()=>line('Cash',0)
 $('#dismissPosting').onclick=()=>dialog.close()
 function saveSample(entry){
 books[book][i]=entry;state.samples[book]=books[book];persistStudy();dialog.close();focus='';render()
 }
 $('#clearPosting').onclick=()=>{if(sample)return saveSample(original[book][i]);delete state.manual[i];dialog.close();calculate()}
 $('#commitPosting').onclick=()=>{
 const lines=[...dialog.querySelectorAll('.jRow')].map(el=>[el.children[1].value,Number(el.children[0].value)*FAEngine.number(el.children[2].value)])
 const diff=lines.reduce((n,x)=>n+x[1],0)
 if([...dialog.querySelectorAll('input')].some(x=>!x.value||!x.validity.valid)||diff||lines.length<2||lines.some(x=>!x[1]||!Number.isSafeInteger(x[1]))||new Set(lines.map(x=>x[0])).size<2){$('#correctionStatus').textContent='Use at least two accounts and equal positive debit and credit amounts. Difference '+(Math.abs(diff)/100).toFixed(2);return}
 if(sample)return saveSample([a[0],...lines.flatMap(([name,n])=>[name,n/100])])
 state.manual[i]=lines;dialog.close();calculate(tab)
 }
 dialog.showModal()
 }
 const example='Owner invested $6,000 in cash\nBought goods on credit for $1,200 less 10% trade discount\nSold goods on credit for $850\nReceived $850 from customer by bank transfer\nPaid rent $150 cash'
 function analyze(){
 r=FAEngine.analyze(state.raw,state.manual,'$',true)
 posted=r.rows.filter(t=>t.entries.length)
 if(r.rows.some(t=>t.error))posted=[]
 books[2]=posted.map(t=>[esc(t.desc),...t.entries.flatMap(e=>[e.a,e.n])])
 count=posted.length
 }
 function calculate(next=-2){
 if(!state.raw.trim()){notify('Enter a business scenario first.');return}
 analyze()
 state.ready=true;persistStudy()
 book=2;focus='';tab=count?next:-2
 render()
 
 }
 function panel(){
 return card('Business scenario',`<div class="acBar"><button id="acPick">Import files or photos</button><button id="acPaste">Paste</button><button id="acExample" ${state.raw.trim()?'hidden':''}>Try an example</button><button id="acRun" aria-pressed="true">Classify transactions →</button></div>
 <label for="acStory">Photos, TXT, CSV, MD · Use one transaction per line. Specify trade or settlement discounts.</label>
 <span id="acStatus" role="status"></span><textarea id="acStory" rows="10" placeholder="${esc(example)}">${esc(state.raw)}</textarea>`)
 }
 function journalView(){
 if(!r)return tip('Enter a scenario first. Then choose Classify transactions.')
 const errors=r.rows.filter(t=>t.error).length
 return '<div id="acReview">'+tip(errors?errors+' to review · Resolve before posting.':r.rows.length+' lines · Check each posting before continuing.')+
 r.rows.map((t,i)=>card(esc(t.ref)+' · '+esc(t.desc),
 (t.entries.length?table(['Account','Nature','Change','Debit','Credit'],t.entries.map(e=>{
 const type=nature(e.a)
 return row(esc(e.a),type,(e.n>0)===/^(Asset|Expense|Drawings|Contra-income)/.test(type)?'↑ Increase':'↓ Decrease',...amounts(e.n))
 }).join(''),'acAmounts'):'')+
 '<p>'+esc([t.error||t.why,...t.notes].join(' '))+'</p><button data-fix="'+i+'">'+(t.error?'Resolve':'Edit posting')+'</button>')).join('')+
 (posted.length?'<button data-tab="0">Double entries →</button>':'')+'</div>'
 }
 function wireImport(input){
 const status=$('#acStatus'),pick=$('#acPick'),paste=$('#acPaste')
 async function read(fn){
 if(pick.disabled)return
 status.textContent='Reading…';pick.disabled=paste.disabled=true
 try{
 const value=(await fn())?.trim()
 if(!input.isConnected)return
 if(!value){status.textContent='No text found.';return}
 input.value+=(input.value.trim()?'\n':'')+value
 input.oninput();input.focus();input.scrollTop=input.scrollHeight
 status.textContent='Check the amounts and line breaks before classifying.'
 }catch(e){status.textContent=e.message||'Could not read this file. Try pasting the text.'}
 finally{pick.disabled=paste.disabled=false}
 }
  async function extract(file){
 if(!file.type.startsWith('image/')){
 if(!/\.(csv|txt|md)$/i.test(file.name))throw Error('Choose a photo or text file.')
 return file.text()
 }
 status.textContent='Reading English text on this device…'
 if(!window.Tesseract)await new Promise((resolve,reject)=>{
 const s=document.createElement('script');s.src='tesseract.min.js';s.onload=resolve;s.onerror=()=>reject(Error('Unable to load photo reader.'));document.head.append(s)
 })
 const base=new URL('.',location.href).href
 const worker=await Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',workerBlobURL:false,corePath:base+'tesseract-core-lstm.wasm.js',langPath:base.slice(0,-1)})
 try{return (await worker.recognize(file)).data.text}finally{await worker.terminate()}
 }
 pick.onclick=e=>{
 e.stopPropagation()
 const f=document.createElement('input');f.type='file';f.multiple=true;f.accept='image/*,.txt,.md,.csv'
 f.onchange=()=>read(async()=>{let out=[];for(const file of f.files)out.push(await extract(file));return out.join('\n')})
 f.click()
 }
 input.onpaste=e=>{const f=e.clipboardData.files[0];if(f){e.preventDefault();read(()=>extract(f))}}
 paste.onclick=e=>{e.stopPropagation();read(()=>navigator.clipboard.readText())}

 }

 const lessons=[
 ()=>tip('<b>Assets = Liabilities + Equity.</b> Debit means left and credit means right. The account type determines which side increases.')+
 '<div class="acGrid">'+card('AE · Assets and expenses','<mark>↑ Debit</mark> &nbsp; ↓ Credit<p>Debit cash received and salaries incurred. Credit cash paid out or a $20 refund against utility expense.</p>')+
 card('LIC · Liabilities, income and capital','<mark>↑ Credit</mark> &nbsp; ↓ Debit<p>Credit a new loan, commission earned or capital invested. Debit a loan repayment for the principal repaid.</p>')+'</div>'+
 card('Business and owner','Keep the owner’s personal costs separate so profit measures business performance. A $1,000 withdrawal reduces equity. Dr Drawings $1,000, Cr Cash $1,000. Drawings close to capital.<p><b>Closing capital = opening capital + new investment + profit − drawings.</b> Deduct a loss.</p>')+
 card('What did you buy?','For goods bought for resale, debit Purchases under periodic inventory. For a computer used by the business, debit Computer equipment. Unused stationery held as supplies becomes an expense when consumed.<p>Spending $1,000 on a machine is capital expenditure. With a five-year useful life and no residual value, straight-line depreciation is ($1,000 − $0) ÷ 5 = $200 expense per full year.</p>'),
 ()=>tip('For a credit sale, the buyer can send a <b>debit note</b> requesting a reduction. The seller issues a <b>credit note</b> confirming it. Record the return once in each set of books.')+
 card('A customer returns $150 of goods',table(['Books','Debit','Credit'],row('Seller','Sales returns $150','Receivables $150')+row('Buyer','Payables $150','Purchase returns $150'))+
 '<p>The customer owes less. Sales returns reduce income. Purchase returns reduce purchases under the periodic method.</p><b>Net sales = sales − sales returns</b><br>Net purchases = purchases − purchase returns, before other adjustments.')+
 card('Sales returns · Practice',table(['Debit','Credit'],row('Customer · $150','Balance c/d · $150')+row('Balance b/d · $150',''),'acT')),
 ()=>card('Trade discount','A 10% price reduction on $500 gives an invoice of $450. Record the net price once in both sets of books.')+
 card('Settlement discount','On a $500 credit sale with a 2% settlement discount, record $490 if early payment is expected or $500 otherwise. Adjust sales if actual settlement differs. A buyer using the gross method records the discount when taken.'),
 ()=>trial([['Cash',300],['Bank',400],['Capital',710]],true)+'<details><summary>Check the difference</summary>Debits are $10 short. Compare the source documents with the ledger before changing a balance.</details>'
 ]
 if(state.ready&&state.raw.trim())analyze()
 render()
}
