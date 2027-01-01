// What Orca-Jinius adds: three quarters, silver, names in colour, the folding band, the finder, next in turn, quitting.
const {app,BrowserWindow,Menu,dialog}=require('electron'), assert=require('assert/strict'), fs=require('fs')
const delay=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fun,label){for(let i=0;i<160;i++){const r=await fun();if(r)return r;await delay(75)}throw new Error(label)}
const GOLD='222, 173, 77',BLUE='124, 180, 240'
async function run(){
 await app.whenReady()
 const w=await until(()=>BrowserWindow.getAllWindows().find(x=>x.webContents.getURL().includes('index.html')),'window')
 const wc=w.webContents, js=s=>wc.executeJavaScript('(async()=>{'+s+'})()')
 await until(()=>js('return window.__store?.getState().workspaceSessionReady'),'ready')
 assert(!w.isVisible())
 w.setSize(1920,1050)
 wc.debugger.attach('1.3')
 await wc.debugger.sendCommand('Emulation.setFocusEmulationEnabled',{enabled:true})
 const home=process.env.HOME
 const repo=await js('const r=await window.api.repos.add({path:'+JSON.stringify(home+'/sample')+'});if(r.error)throw Error(r.error);return r.repo.id')
 await until(()=>js('const id='+JSON.stringify(repo)+'; const s=window.__store.getState();await s.fetchRepos({runtimeEnvironmentId:null});await s.fetchWorktrees(id);return window.__store.getState().worktreesByRepo[id]?.length'),'project')
 const worktreeId=await js('const s=window.__store.getState();const id=s.worktreesByRepo['+JSON.stringify(repo)+'][0].id;s.setActiveWorktree(id);s.setSidebarOpen(true);s.setRightSidebarOpen(false);if(!window.__store.getState().tabsByWorktree[id]?.length)s.createTab(id);return id')
 const leaves=()=>js(`return [...document.querySelectorAll('[data-terminal-tab-id] .pane[data-leaf-id]')].filter(l=>l.dataset.ptyId&&l.offsetParent!==null&&l.clientWidth>0).map(l=>{const r=l.getBoundingClientRect();return {key:l.closest('[data-terminal-tab-id]').dataset.terminalTabId+':'+l.dataset.leafId,x:r.x,y:r.y,w:r.width,h:r.height}}).sort((a,b)=>a.x-b.x||a.y-b.y)`)
 await until(async()=>(await leaves()).length===1,'first terminal')
 await js(`const s=window.__store.getState(),id=s.activeWorktreeId;let g=s.groupsByWorktree[id][0].id;for(let i=0;i<2;i++){g=s.createEmptySplitGroup(id,g,'right');s.createTab(id,g)}`)
 await until(async()=>(await leaves()).length===3,'three panes');await delay(700)
 const press=(keyCode,modifiers=[])=>{for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode,modifiers})}
 const leafOf=key=>`document.querySelector('[data-terminal-tab-id="${key.split(':')[0]}"] .pane[data-leaf-id="${key.split(':')[1]}"]')`
 const mouse=(x,y)=>{for(const type of ['mouseDown','mouseUp'])wc.sendInputEvent({type,x:Math.round(x),y:Math.round(y),button:'left',clickCount:1})}
 const inside=key=>js(`return ${leafOf(key)}?.contains(document.activeElement)===true`)
 const click=async key=>{const l=(await leaves()).find(l=>l.key===key);mouse(l.x+l.w/2,l.y+l.h/4);await until(()=>inside(key),'focus '+key)}
 const shot=async name=>{await delay(600);fs.writeFileSync(`${home}/../${name}.png`,(await wc.capturePage()).toPNG())}
 const sizes=async()=>Object.fromEntries((await leaves()).map(l=>[l.key,l]))
 const near=(a,b,d,label)=>assert(Math.abs(a-b)<=d,label+' '+a+' vs '+b)
 const settle=async()=>{let a;return until(async()=>{const b=JSON.stringify(await leaves());const same=a===b;a=b;return same},'settle')}
 const backTo=async(before,label)=>{await settle();const now=await sizes();for(const k in before){near(now[k].w,before[k].w,5,label+' width');near(now[k].h,before[k].h,5,label+' height')}}

 // 1. Three quarters: side by side.
 press('I',['meta','alt']);await delay(500);await settle()
 const order=(await leaves()).map(l=>l.key),flat=await sizes(),total=order.reduce((n,k)=>n+flat[k].w,0)
 await click(order[1]);press('O',['meta','alt']);await delay(400);await settle()
 let now=await sizes();near(now[order[1]].w/total,.75,.012,'three quarters');near(now[order[0]].w,now[order[2]].w,5,'the rest is shared');assert(await inside(order[1]),'focus stays')
 await shot('three-quarters')
 // Another pane takes over, and the same key puts back the sizes from before both.
 await click(order[2]);press('O',['meta','alt']);await delay(400);await settle();now=await sizes();near(now[order[2]].w/total,.75,.012,'another pane')
 press('O',['meta','alt']);await delay(400);await backTo(flat,'back')
 // A tab split downwards as the user does it: the height.
 await click(order[1]);press('D',['meta','shift']);await until(async()=>(await leaves()).length===4,'split down');await delay(700);await settle()
 const stacked=await sizes(),pair=(await leaves()).filter(l=>Math.abs(l.x-flat[order[1]].x)<8).map(l=>l.key);assert.equal(pair.length,2,'two on top of each other')
 const tall=stacked[pair[0]].h+stacked[pair[1]].h
 await click(pair[1]);press('O',['meta','alt']);await delay(400);await settle();now=await sizes()
 near(now[pair[1]].h/tall,.75,.03,'three quarters of the height');near(now[pair[1]].w/total,.75,.012,'and of the width');await shot('three-quarters-stacked')
 press('O',['meta','alt']);await delay(400);await backTo(stacked,'back from the grid')
 // A zoomed pane fills its tab: the key leaves it alone, and the sizes from before are still known afterwards.
 const zoomed=()=>js(`return [...document.querySelectorAll('.pane-split > .pane')].some(p=>p.style.display==='none')`)
 await click(pair[1]);press('O',['meta','alt']);await delay(400);await settle();press('Enter',['meta','shift']);await until(zoomed,'zoomed');await delay(300)
 press('O',['meta','alt']);await delay(400);assert(await zoomed(),'still zoomed')
 press('Enter',['meta','shift']);await until(async()=>!(await zoomed()),'zoom off');await delay(300);press('O',['meta','alt']);await delay(400);await backTo(stacked,'back after the zoom')
 // Enlarged, then hidden behind another tab: the other tab's key press gives the hidden panes their sizes back, saved too.
 const split=pair[1].split(':')[0],rootRatio=()=>js(`return window.__store.getState().terminalLayoutsByTabId['${split}'].root.ratio??.5`)
 const evenRatio=await rootRatio()
 await click(pair[1]);press('O',['meta','alt']);await delay(500);await settle();assert(Math.abs(await rootRatio()-evenRatio)>.15,'enlarged sizes are saved')
 await js(`const s=window.__store.getState(),id=s.activeWorktreeId,g=s.activeGroupIdByWorktree[id];window.__extra=s.createTab(id,g).id`)
 await until(async()=>!(await leaves()).some(l=>l.key===pair[1]),'split tab hidden');await delay(900)
 await js(`document.querySelector('[data-terminal-tab-id="'+window.__extra+'"] .xterm-helper-textarea').focus()`)
 press('O',['meta','alt']);await delay(500);await settle();near(await rootRatio(),evenRatio,.01,'the hidden tab has its saved sizes back')
 await js(`window.__store.getState().closeTab(window.__extra)`);await until(async()=>(await leaves()).some(l=>l.key===pair[1]),'split tab again')
 await click(pair[1]);if(Math.abs((await sizes())[pair[1]].w-stacked[pair[1]].w)>5){press('I',['meta','alt']);await delay(500)}
 await backTo(stacked,'sizes from before')

 // The name the user sees; the one the data folder and the stored keys go by stays.
 assert.equal(w.getTitle(),'Orca-Jinius');assert(/^Orca( Dev)?$/.test(app.getName()),app.getName())
 assert.equal(await js(`return document.querySelector('.titlebar-app-name-main')?.textContent??'Orca-Jinius'`),'Orca-Jinius')
 const labels=require('electron').Menu.getApplicationMenu().items[0].submenu.items.map(i=>i.label).filter(l=>/Orca(?!: )/.test(l));assert(labels.length===2&&labels.every(l=>l.includes('Orca-Jinius')),labels.join())

 // 2. Gold works, silver waits for the user and stays until answered, blue has finished.
 const [a,b,c]=[order[0],pair[0],order[2]]
 const status=(paneKey,state,prompt,agentType='claude')=>{const at=Date.now();wc.send('agentStatus:set',{state,prompt,agentType,paneKey,tabId:paneKey.split(':')[0],worktreeId,connectionId:null,receivedAt:at,stateStartedAt:at,...(state==='done'?{turnEndedAt:at,turnEndDisposition:'identified'}:{})})}
 const lit=(key,rgb)=>js(`return getComputedStyle(${leafOf(key)},'::after').boxShadow.includes('${rgb}')`)
 const asks=key=>js(`const p=getComputedStyle(${leafOf(key)},'::after');return p.boxShadow.includes('${GOLD}')&&p.animationName==='orca-plus-glow-ask'`)
 const tabAsks=key=>js(`return getComputedStyle(document.querySelector('[data-tab-id="${key.split(':')[0]}"]')).animationName==='orca-plus-tab-ask'`)
 const tabLit=(key,rgb)=>js(`return getComputedStyle(document.querySelector('[data-tab-id="${key.split(':')[0]}"]')).boxShadow.includes('${rgb}')`)
 for(const [k,p] of [[a,'보고서 표지 색을 정해 줘'],[b,'견적서 합계를 다시 계산해 줘'],[c,'회의록 요약']])status(k,'working',p)
 await until(()=>lit(b,GOLD),'gold')
 status(b,'waiting','견적서 합계를 다시 계산해 줘');await until(()=>asks(b),'blinking gold');await until(()=>tabAsks(b),'blinking tab');assert(!(await asks(a)),'work does not blink')
 {const seen=[];for(let i=0;i<30;i++){seen.push(+await js(`return getComputedStyle(${leafOf(b)},'::after').opacity`));await delay(50)}assert(Math.max(...seen)>.9&&Math.min(...seen)<.3,'blinks '+seen)}
 status(c,'done','회의록 요약');await until(()=>lit(c,BLUE),'blue');assert(await lit(a,GOLD),'still gold')
 // Folded, the workspace shows a chip in each colour; unfolded, the names wear them.
 await until(()=>js(`return ['bg-agent-question/30','bg-agent-working/20','bg-agent-finished/25'].every(n=>[...document.querySelectorAll('.compact-agent-summary-button span')].some(e=>e.classList.contains(n)))`),'chips in colour')
 {const b=await js(`const r=document.querySelector('.compact-agent-summary-button').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]`);mouse(...b);await delay(500)}
 const named=await until(async()=>{const r=await js(`return ['text-agent-working-text','text-agent-question-text','text-agent-finished-text'].map(n=>[...document.querySelectorAll('[class*="'+n+'"]')].filter(e=>e.offsetWidth>0&&e.getBoundingClientRect().x<400&&e.textContent.trim()).map(e=>e.textContent.trim().slice(0,40)))`);return r.every(x=>x.length)&&r},'names in colour').catch(async e=>{await shot('sidebar');throw Error(e.message+' '+JSON.stringify(await js(`return [...document.querySelectorAll('[class*="agent-"]')].filter(e=>e.offsetWidth>0).map(e=>e.className.toString().slice(0,160)+' | '+e.textContent.slice(0,40)).slice(0,14)`)))})
 console.log('NAMES',JSON.stringify(named));await shot('colours')
 await click(b);await delay(2000);assert(await asks(b),'a look does not put out the question')
 await click(a);await delay(300)

 // 3. Next in turn: Option+J goes to the pane that waits.
 press('J',['alt']);await until(()=>inside(b),'next in turn')
 await delay(400)

 // 4. The finder: opens on what waits, finds by words, also typed without switching to Korean, and opens the pane.
 const list=()=>js(`const d=document.querySelector('[role=dialog]');return d&&[...d.querySelectorAll('[role=listbox]')].at(-1)&&[...[...d.querySelectorAll('[role=listbox]')].at(-1).querySelectorAll('[role=option]')].map(o=>o.textContent)`)
 await click(a);press('K',['meta','alt']);await until(async()=>(await list())?.length===2,'finder on my turn');assert((await list())[0].includes('견적서'),'what waits comes first, then what finished')
 await shot('finder-mine')
 press('Tab');await until(async()=>(await list())?.length>=3,'all sessions');await shot('finder-all')
 await wc.insertText('회의록');await until(async()=>{const l=await list();return l?.length===1&&l[0].includes('회의록')},'found by a word');await shot('finder-search')
 press('Enter');await until(()=>inside(c),'finder opens the pane');assert.equal(await js(`return !!document.querySelector('[role=dialog]')`),false)
 // While a syllable is unfinished the page alone sees the key; one press that arrives both ways counts once.
 const passed=`window.api.ui.passInputMethodChord({code:'KeyK',alt:true,control:false,meta:true,shift:false})`
 await js(passed);await until(list,'finder while composing');press('Escape');await until(async()=>!(await list()),'closed');await delay(300)
 await Promise.all([js(passed),Promise.resolve(press('K',['meta','alt']))]);await until(list,'one press');await delay(700);assert(await list(),'one press does not close it again');press('Escape');await until(async()=>!(await list()),'closed again');await delay(200)
 press('K',['meta','alt']);await until(list,'finder again');press('Escape');await until(async()=>!(await list()),'finder closes');await until(()=>inside(c),'focus comes back')

 // 5. The band folds to one row on a press, for every pane, and unfolds again.
 const rowsOf=key=>js(`return ${leafOf(key)}.querySelector('.xterm-screen').getBoundingClientRect().height/window.__paneManagers.get('${key.split(':')[0]}').getPanes().find(p=>p.leafId==='${key.split(':')[1]}').terminal.rows`)
 const bar=key=>js(`const p=${leafOf(key)}.querySelector('.orca-plus-question-pinned');if(!p)return null;const r=p.getBoundingClientRect(),f=p.querySelector('.orca-jinius-question-fold').getBoundingClientRect();return {h:r.height,x:f.x+f.width/2,y:f.y+f.height/2}`)
 const id='11111111-2222-4333-8444-555555555555',file=`${home}/.claude/projects/sample/${id}.jsonl`
 fs.mkdirSync(require('path').dirname(file),{recursive:true})
 const ask='가운데는 비우고 가장자리만 금빛으로 번지게 해 줘.\n두 번째 줄도 모두 보여야 해.\n세 번째 줄입니다.'
 fs.writeFileSync(file,[{type:'user',message:{role:'user',content:ask}},{type:'assistant',message:{role:'assistant',content:[{type:'text',text:'작업'}]}}].map((m,i)=>JSON.stringify({...m,uuid:'c-'+i,sessionId:id,timestamp:new Date(1766620000000+i*1000).toISOString()})).join('\n')+'\n')
 const write=async(key,text)=>js(`window.api.pty.write(${leafOf(key)}.dataset.ptyId,${JSON.stringify(text)})`)
 const E='\x1b['
 const rows=await js(`return window.__paneManagers.get('${a.split(':')[0]}').getPanes()[0].terminal.rows`),cols=await js(`return window.__paneManagers.get('${a.split(':')[0]}').getPanes()[0].terminal.cols`)
 const body=[...Array.from({length:rows-3},(_,i)=>i%2?'':`⏺ ${i/2+1}번째 답변입니다.`),'─'.repeat(cols),'❯\xa0','─'.repeat(cols)]
 fs.writeFileSync(`${home}/frame`,E+'?1049h'+E+'H'+E+'2J'+body.join('\r\n'))
 await write(a,`stty -echo; clear; cat "$HOME/frame"; sleep 300\r`)
 {const at=Date.now();wc.send('agentStatus:set',{state:'working',prompt:ask,providerSession:{key:'session_id',id,transcriptPath:file},agentType:'claude',paneKey:a,tabId:a.split(':')[0],worktreeId,connectionId:null,receivedAt:at,stateStartedAt:at})}
 const open=await until(async()=>{const r=await bar(a);return r&&r.h>50&&r},'band');const cell=await rowsOf(a);await shot('band-open')
 mouse(open.x,open.y);const shut=await until(async()=>{const r=await bar(a);return r&&r.h<=cell+1&&r},'folded to one row');await shot('band-folded')
 await delay(1200);assert((await bar(a)).h<=cell+1,'stays folded')
 mouse(shut.x,shut.y);await until(async()=>Math.abs((await bar(a))?.h-open.h)<1,'unfolded')
 // 5b. The size of the user's own words: one press for every pane, kept, and it stops at the terminal's own size.
 const letters=()=>js(`return [...document.querySelectorAll('.orca-plus-question-pinned')].filter(p=>p.offsetParent!==null).map(p=>parseFloat(getComputedStyle(p.lastElementChild).fontSize))`)
 const sizeKey=async name=>{const p=await js(`const e=${leafOf(a)}.querySelector('.orca-jinius-question-${name}');if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e}`);assert(p?.hit,name+' button on top');mouse(p.x,p.y)}
 const was=await letters();assert(was.length>=1&&was.every(n=>n===was[0]),'one size '+was);await shot('band-size')
 for(let i=1;i<=3;i++){await sizeKey('larger');await until(async()=>(await letters()).every(n=>n===was[0]+i),'larger '+i)}
 assert.equal(await js(`return localStorage.getItem('orca-jinius:question-size')`),String(was[0]+3),'kept');await shot('band-larger')
 for(let i=0;i<12;i++){await sizeKey('smaller');await delay(60)}
 const floor=await js(`return window.__store.getState().settings.terminalFontSize`);await until(async()=>(await letters()).every(n=>n===floor),'stops at the terminal size');await shot('band-smaller')
 while((await letters())[0]<was[0]){await sizeKey('larger');await delay(60)}

 // 6. Quitting: asked while an agent works in the main process's own books, not otherwise; Cancel stays.
 const quit=()=>{const find=m=>{for(const i of m.items){if(/quit/i.test(i.role??'')||i.accelerator==='CmdOrCtrl+Q'||i.accelerator==='Cmd+Q'||i.accelerator==='Command+Q')return i;const s=i.submenu&&find(i.submenu);if(s)return s}};return find(Menu.getApplicationMenu())}
 const item=quit();assert(item,'quit item '+JSON.stringify(Menu.getApplicationMenu().items[0].submenu.items.map(i=>[i.label,i.role,i.accelerator])))
 let asked=null,left=0;const real=dialog.showMessageBox
 dialog.showMessageBox=async(...args)=>{asked=args.at(-1);return {response:asked.cancelId,checkboxChecked:false}}
 app.on('before-quit',()=>left++)
 fs.writeFileSync(`${home}/hook`,`curl -sS -X POST "http://127.0.0.1:$ORCA_AGENT_HOOK_PORT/hook/claude" -H "X-Orca-Agent-Hook-Token: $ORCA_AGENT_HOOK_TOKEN" -H "Content-Type: application/x-www-form-urlencoded" --data-urlencode "paneKey=$ORCA_PANE_KEY" --data-urlencode "tabId=$ORCA_TAB_ID" --data-urlencode "worktreeId=$ORCA_WORKTREE_ID" --data-urlencode "env=$ORCA_AGENT_HOOK_ENV" --data-urlencode "version=$ORCA_AGENT_HOOK_VERSION" --data-urlencode "payload@$HOME/payload" -w '%{http_code}' > "$HOME/hook.out" 2>&1\n`)
 fs.writeFileSync(`${home}/payload`,JSON.stringify({hook_event_name:'UserPromptSubmit',session_id:id,prompt:'분기 손익 표를 만들어 줘',cwd:home+'/sample'}))
 // As in life: the agent itself runs in the pane and reports. A copy of node stands in for it.
 const node=process.env.PATH.split(':').map(d=>d+'/node').find(f=>fs.existsSync(f)&&fs.statSync(f).size>2e7)
 fs.copyFileSync(node,home+'/claude',fs.constants.COPYFILE_FICLONE);fs.chmodSync(home+'/claude',0o755)
 fs.writeFileSync(`${home}/agent.js`,`require('child_process').execFileSync('/bin/sh',[process.env.HOME+'/hook']);let n=0;setInterval(()=>process.stdout.write(String(++n)+' '),1000)`)
 await write(c,`"$HOME/claude" "$HOME/agent.js"\r`);await until(()=>fs.existsSync(home+'/hook.out')&&/\d{3}/.test(fs.readFileSync(home+'/hook.out','utf8')),'hook sent')
 await delay(800);console.log('BOOKS',item.label,JSON.stringify(await js('return await window.api.agentStatus.getSnapshot()')),fs.readFileSync(home+'/hook.out','utf8'));item.click();await until(()=>asked,'asked before quitting '+fs.readFileSync(home+'/hook.out','utf8'))
 console.log('QUIT',JSON.stringify(asked));assert(asked.detail.includes('분기 손익'));assert.equal(asked.defaultId,asked.cancelId);await delay(1000);assert.equal(left,0,'cancel stays')
 dialog.showMessageBox=real
 assert(!w.isVisible())
 console.log('TEST_PASS',JSON.stringify({threeQuarters:true,silver:true,names:true,next:true,finder:true,fold:true,quit:true}))
}
setTimeout(()=>app.exit(7),85000)
run().then(()=>app.exit(0),e=>{console.error('TEST_FAIL',e);app.exit(1)})
