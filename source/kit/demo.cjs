// Pictures for introducing the app: made-up work in a fixture app, hidden windows. Not a test of anything.
const {app,BrowserWindow}=require('electron'), assert=require('assert/strict'), fs=require('fs'), path=require('path'), {execFileSync}=require('child_process')
const delay=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fun,label){for(let i=0;i<160;i++){const r=await fun();if(r)return r;await delay(75)}throw new Error(label)}
const E='\x1b[',B=t=>E+'1m'+t+E+'22m',D=t=>E+'2m'+t+E+'22m',G=t=>E+'32m'+t+E+'39m',O=t=>E+'38;2;217;119;87m'+t+E+'39m',Y=t=>E+'33m'+t+E+'39m',C=t=>E+'36m'+t+E+'39m'
const wide=t=>[...t.replace(/\x1b\[[\d;]*m/g,'')].reduce((n,c)=>n+(/[\u1100-\u115f\u3000-\u303f\uac00-\ud7a3\uff00-\uff60]/.test(c)?2:1),0)
const cx=t=>`${E}48;5;236m${t}${E}49m`
async function run(){
 await app.whenReady()
 const w=await until(()=>BrowserWindow.getAllWindows().find(x=>x.webContents.getURL().includes('index.html')),'window')
 const wc=w.webContents, js=s=>wc.executeJavaScript('(async()=>{'+s+'})()')
 await until(()=>js('return window.__store?.getState().workspaceSessionReady'),'ready')
 assert(!w.isVisible());w.setSize(1500,780)
 wc.debugger.attach('1.3');await wc.debugger.sendCommand('Emulation.setFocusEmulationEnabled',{enabled:true})
 const home=process.env.HOME, trees={}
 for(const name of ['월말결산','자금일보','세미나자료']){
  const dir=`${home}/${name}`;fs.mkdirSync(dir,{recursive:true});const g=(...a)=>execFileSync('git',['-C',dir,...a]);g('init','-q');g('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','--allow-empty','-qm','fixture')
  const repo=await js('const r=await window.api.repos.add({path:'+JSON.stringify(dir)+'});if(r.error)throw Error(r.error);return r.repo.id')
  await until(()=>js('const id='+JSON.stringify(repo)+'; const s=window.__store.getState();await s.fetchRepos({runtimeEnvironmentId:null});await s.fetchWorktrees(id);return window.__store.getState().worktreesByRepo[id]?.length'),'project')
  trees[name]=await js('return window.__store.getState().worktreesByRepo['+JSON.stringify(repo)+'][0].id')
 }
 const leaves=()=>js(`return [...document.querySelectorAll('[data-terminal-tab-id] .pane[data-leaf-id]')].filter(l=>l.dataset.ptyId&&l.offsetParent!==null&&l.clientWidth>0).map(l=>{const r=l.getBoundingClientRect();return {key:l.closest('[data-terminal-tab-id]').dataset.terminalTabId+':'+l.dataset.leafId,x:r.x,y:r.y,w:r.width,h:r.height}}).sort((a,b)=>a.x-b.x||a.y-b.y)`)
 const leafOf=key=>`document.querySelector('[data-terminal-tab-id="${key.split(':')[0]}"] .pane[data-leaf-id="${key.split(':')[1]}"]')`
 const open=async(name,count)=>{await js(`const s=window.__store.getState(),id=${JSON.stringify(trees[name])};s.setActiveWorktree(id);s.setSidebarOpen(true);s.setRightSidebarOpen(false);if(!window.__store.getState().tabsByWorktree[id]?.length)s.createTab(id)`)
  await delay(900);await until(async()=>(await leaves()).length>=1,'terminal '+name)
  if((await leaves()).length<count){await js(`const s=window.__store.getState(),id=s.activeWorktreeId;let g=s.groupsByWorktree[id][0].id;for(let i=1;i<${count};i++){g=s.createEmptySplitGroup(id,g,'right');s.createTab(id,g)}`);await until(async()=>(await leaves()).length===count,'panes '+name)}
  await delay(700);return (await leaves()).map(l=>l.key)}
 const press=(keyCode,modifiers=[])=>{for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode,modifiers})}
 const mouse=(x,y)=>{for(const type of ['mouseDown','mouseUp'])wc.sendInputEvent({type,x:Math.round(x),y:Math.round(y),button:'left',clickCount:1})}
 const click=async key=>{const l=(await leaves()).find(l=>l.key===key);mouse(l.x+l.w/2,l.y+l.h/2);await until(()=>js(`return ${leafOf(key)}?.contains(document.activeElement)===true`),'focus')}
 // What the official app offers a new user would hide the picture.
 const tidy=()=>js(`for(const t of ['나에게 맞는 사이드바','테마에 맞출까요','최신 모델을 더 빨리']){for(const e of document.querySelectorAll('h1,h2,h3,p,div,span')){if(e.children.length||!e.textContent.includes(t))continue;let n=e;while(n&&getComputedStyle(n).position!=='fixed'&&n.parentElement!==document.body)n=n.parentElement;if(n&&n.id!=='root')n.style.display='none'}}for(const b of document.querySelectorAll('button'))if(getComputedStyle(b).position==='fixed'||(b.parentElement&&getComputedStyle(b.parentElement).position==='fixed'&&b.getBoundingClientRect().x>1300&&b.getBoundingClientRect().y>600&&b.offsetWidth<60))b.style.visibility='hidden'`)
 const shot=async name=>{for(let i=0;i<4;i++){await tidy();await delay(250)}fs.writeFileSync(`${home}/../${name}.png`,(await wc.capturePage()).toPNG())}
 const settle=async()=>{let a;return until(async()=>{const b=JSON.stringify(await leaves());const same=a===b;a=b;return same},'settle')}
 const status=(worktreeId,paneKey,state,prompt,agentType='claude')=>{const at=Date.now();wc.send('agentStatus:set',{state,prompt,agentType,paneKey,tabId:paneKey.split(':')[0],worktreeId,connectionId:null,receivedAt:at,stateStartedAt:at,...(state==='done'?{turnEndedAt:at,turnEndDisposition:'identified'}:{})})}
 const jobs=new Map()
 // Drawn again for every size: a real agent does so itself.
 const draw=async(key,agent,body)=>{jobs.set(key,[agent,body]);const [cols,rows]=await js(`const t=window.__paneManagers.get('${key.split(':')[0]}').getPanes().find(p=>p.leafId==='${key.split(':')[1]}').terminal;return [t.cols,t.rows]`)
  const line='─'.repeat(cols),box=agent==='codex'?[cx(' '.repeat(cols)),cx(`${B('›')} ${D('Ask Codex to do anything'+' '.repeat(Math.max(0,cols-26)))}`),cx(' '.repeat(cols))]:[D(line),'❯\xa0',D(line)]
  const lines=[...Array(pad[key]??5).fill(''),...body].flatMap(t=>{const out=[];let now='';for(const word of t.split(/(?<= )/)){if(wide(now+word)>cols-1&&now){out.push(now);now='  '}now+=word}out.push(now);return out})
  const n=rows-box.length,fit=lines.length>=n?lines.slice(0,n):[...lines,...Array(n-lines.length).fill('')]
  const f=`${home}/frame-${key.replace(':','-')}`;fs.writeFileSync(f,E+'?1049h'+E+'H'+E+'2J'+[...fit,...box].join('\r\n')+(agent==='codex'?E+'?25l':''))
  await js(`window.api.pty.write(${leafOf(key)}.dataset.ptyId,${JSON.stringify(`\x03`)})`);await delay(250)
  await js(`window.api.pty.write(${leafOf(key)}.dataset.ptyId,${JSON.stringify(` stty -echo; cat "${f}"; sleep 300\r`)})`)}
 const redraw=async()=>{const seen=(await leaves()).map(l=>l.key);for(const [k,[a,b]] of [...jobs])if(seen.includes(k))await draw(k,a,b);await delay(900)}
 const pad={}
 const ask={
  a:'11월 매출 파일 3개를 합쳐서 거래처별 손익표를 만들어 줘. 빠진 거래처가 있으면 따로 표시해 줘.',
  b:'카드 사용 내역을 계정별로 나눠 줘. 애매한 건 나한테 먼저 물어봐.',
  c:'손익 보고서를 한 장으로 요약해 줘.',
  d:'오늘 들어올 돈과 나갈 돈을 정리해 줘.', e:'다음 주 자금 부족한 날을 찾아 줘.', f:'원데이 세미나 안내문 초안을 써 줘.'}
 // The other projects first, so that the sidebar and the finder have something to find.
 const [d,e]=await open('자금일보',2);status(trees['자금일보'],d,'working',ask.d);status(trees['자금일보'],e,'waiting',ask.e)
 const [f]=await open('세미나자료',1);status(trees['세미나자료'],f,'working',ask.f)
 const [a,b,c]=await open('월말결산',3);press('I',['meta','alt']);await delay(500);await settle()
 status(trees['월말결산'],a,'working',ask.a);status(trees['월말결산'],b,'working',ask.b);status(trees['월말결산'],c,'working',ask.c,'codex')
 pad[a]=7;pad[b]=5;pad[c]=4
 await draw(a,'claude',[`${G('⏺')} 매출 파일 3개를 읽었습니다.`,D('  ⎿  1팀 · 2팀 · 온라인 매출.xlsx'),'',`${G('⏺')} 거래처 이름을 맞추고 있습니다.`,D('  ⎿  표기가 다른 이름 12개를 하나로 합침'),'',`${G('⏺')} ${B('거래처별 손익표')}를 만드는 중입니다.`,'',`  ${G('✔')} 매출 합치기`,`  ${G('✔')} 거래처 이름 맞추기`,`  ${Y('◼')} ${B('원가 연결하기')}`,`  ${D('◻ 빠진 거래처 표시하기')}`,'',`${O('✻ 계산하는 중…')} ${D('(42s)')}`])
 await draw(b,'claude',[`${G('⏺')} 카드 내역 86건을 나눴습니다.`,D('  ⎿  83건 분류 끝 · 3건 확인 필요'),'',`${G('⏺')} 아래 3건은 어디에 넣을까요?`,'',`  ${B('제주 항공권 2장')}`,`  ${C('❯ 1. 여비교통비')}`,'    2. 교육훈련비','    3. 복리후생비','',D('  Enter 선택 · ↑↓ 이동')])
 await draw(c,'codex',[`${D('•')} 보고서를 한 장으로 줄였습니다.`,'',`${D('•')} ${B('요약')}`,'  - 매출은 늘고 이익은 줄었습니다.','  - 광고비가 가장 많이 늘었습니다.','  - 미수금 2건은 이번 주에 확인이 필요합니다.','',`${D('•')} ${B('손익_요약.docx')} 로 저장했습니다.`])
 const states=async()=>{status(trees['월말결산'],c,'working',ask.c,'codex');await delay(1500);status(trees['월말결산'],a,'working',ask.a);status(trees['월말결산'],b,'waiting',ask.b);status(trees['월말결산'],c,'done',ask.c,'codex');await delay(500)}
 await states()
 await delay(900)
 for(let i=0;i<4;i++){const at=await js(`const x=[...document.querySelectorAll('.compact-agent-summary-button')].filter(e=>e.offsetWidth>0&&e.getAttribute('aria-expanded')!=='true')[${i}];if(!x)return null;const r=x.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]`);if(!at)break;mouse(...at);await delay(500);i=-1;if(await js(`return ![...document.querySelectorAll('.compact-agent-summary-button')].some(e=>e.offsetWidth>0&&e.getAttribute('aria-expanded')!=='true')`))break;if((run.n=(run.n??0)+1)>5)break}
 await click(a);await delay(600);await shot('main')
 press('K',['meta','alt']);await until(()=>js(`return !!document.querySelector('[role=dialog] [role=option]')`),'finder');await shot('finder-mine')
 press('Tab');await delay(400);await shot('finder-all');press('Escape');await delay(500)
 await click(b);press('O',['meta','alt']);await delay(600);await settle();Object.assign(pad,{[a]:17,[b]:4,[c]:10});await redraw();await states();{const g=()=>js(`return getComputedStyle(${leafOf(c)},'::after').boxShadow.slice(0,60)`);for(let i=0;i<4;i++){console.log('GLOW',i,await g());await delay(700)}}await shot('three-quarters')
 press('O',['meta','alt']);await delay(600);await settle();Object.assign(pad,{[a]:10,[b]:8,[c]:6});await redraw();await states()
 await click(a);const larger=()=>js(`${leafOf(a)}.querySelector('.orca-jinius-question-larger').dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true,button:0}))`)
 for(let i=0;i<6;i++){await larger();await delay(80)}await shot('band-larger')
 assert(!w.isVisible());console.log('TEST_PASS',JSON.stringify({pictures:5}))
}
setTimeout(()=>app.exit(7),85000)
run().then(()=>app.exit(0),e=>{console.error('TEST_FAIL',e);app.exit(1)})
