// The switch as the user makes it, in a data folder of its own: Orca+ runs a session, quits, Orca-Jinius opens.
import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
const root = path.dirname(new URL(import.meta.url).pathname)
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const until = async (fun, label, n = 200) => { let e; for (let i = 0; i < n; i++) { try { const r = await fun(); if (r) return r } catch (x) { e = x } await delay(150) } throw Error(label + (e ? ' ' + e.message : '')) }
const p = fs.mkdtempSync('/private/tmp/ow-switch.')
const home = p + '/home'
fs.mkdirSync(home + '/sample', { recursive: true })
const git = (...a) => execFileSync('git', ['-C', home + '/sample', ...a])
git('init', '-q'); git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--allow-empty', '-qm', 'fixture')
fs.copyFileSync(process.argv[2], p + '/orca-data.json')
const jobs = () => execFileSync('launchctl', ['list']).toString().split('\n').map((l) => l.split('\t')).filter((l) => l[2]?.startsWith('com.stablyai.orca.terminal.'))
const jobsBefore = jobs()
// The service name carries a digest of the data folder.
const mine = createHash('sha256').update(p).digest('hex').slice(0, 16)
let port = 19400 + (process.pid % 400)
async function open(app, exe) {
  port++
  const env = { PATH: process.env.HOME + '/.hermes/node/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin', SHELL: '/bin/zsh', TMPDIR: process.env.TMPDIR, USER: process.env.USER, LANG: 'en_US.UTF-8', HOME: home, ORCA_E2E_USER_DATA_DIR: p, ORCA_E2E_HOME_DIR: home, ORCA_E2E_HEADLESS: '1', ORCA_BACKGROUND_LAUNCH: '1', ORCA_DISABLE_MACOS_LOGIN_SHELL: '1' }
  const log = fs.openSync(`${root}/logs/switch-${exe}.log`, 'w')
  const child = spawn(`${app}/Contents/MacOS/${exe}`, ['--use-mock-keychain', '--password-store=basic', `--remote-debugging-port=${port}`, '-ApplePersistenceIgnoreState', 'YES'], { env, stdio: ['ignore', log, log] })
  const gone = new Promise((r) => child.on('exit', (code, sig) => r([code, sig])))
  const page = await until(async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page' && t.url.includes('index.html')), exe + ' window')
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j })
  let id = 0; const wait = new Map()
  ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); wait.delete(d.id) }
  const send = (method, params = {}) => new Promise((r, j) => { const n = ++id; wait.set(n, (d) => (d.error ? j(Error(JSON.stringify(d.error))) : r(d.result))); ws.send(JSON.stringify({ id: n, method, params })) })
  const js = async (s) => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${s}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value }
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 950, deviceScaleFactor: 1, mobile: false })
  await send('Emulation.setFocusEmulationEnabled', { enabled: true })
  return { js, send, gone, child,
    click: async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }) },
    type: (text) => send('Input.insertText', { text }),
    enter: async () => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) }) },
    shot: async (name) => fs.writeFileSync(`${root}/build/switch/${name}.png`, Buffer.from((await send('Page.captureScreenshot')).data, 'base64')) }
}
const pty = `return document.querySelector('.pane[data-pty-id]')?.dataset.ptyId`
let a, b
try {
  a = await open(process.env.SWITCH_FROM ?? `${root}/build/switch/Orca+.app`, process.env.SWITCH_FROM_NAME ?? 'Orca+')
  await until(() => a.js(`return !!window.api?.repos?.add`), 'api')
  await delay(2500)
  await a.js(`const r=await window.api.repos.add({path:${JSON.stringify(home + '/sample')}});if(r.error)throw Error(r.error);return 1`)
  await a.js(`location.reload()`); await delay(5000)
  const spot = await until(() => a.js(`const e=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&e.textContent.trim()==='main'&&e.offsetWidth>0);if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]`), 'workspace in the sidebar').catch(async (e) => { await a.shot('failed'); throw e })
  await a.click(...spot)
  const id = await until(() => a.js(pty), 'terminal').catch(async (e) => { await a.shot('failed'); throw e })
  await delay(1500); await a.js(`document.querySelector('.xterm-helper-textarea').focus()`)
  fs.writeFileSync(home + '/count.sh', 'echo $$ > "$HOME/pid"; n=0; while :; do n=$((n+1)); echo "tick $n"; echo $n > "$HOME/n"; sleep 0.5; done\n')
  await a.type('sh "$HOME/count.sh"'); await a.enter()
  await until(() => Number(fs.readFileSync(home + '/n', 'utf8')) > 3, 'session counts')
  const pid = fs.readFileSync(home + '/pid', 'utf8').trim()
  const daemon = jobs().find((j) => j[2].includes(`.${mine}.`))
  await delay(1500); await a.shot('before')
  a.send('Browser.close').catch(() => {}); const left = await Promise.race([a.gone, delay(25000).then(() => null)])
  if (!left) throw Error('Orca+ did not quit')
  const atQuit = Number(fs.readFileSync(home + '/n', 'utf8')); await delay(2500)
  const between = Number(fs.readFileSync(home + '/n', 'utf8'))
  if (between <= atQuit) throw Error('session stopped when the app quit')
  b = await open(process.env.SWITCH_TO ?? `${root}/build/dist/mac-arm64/Orca-Jinius.app`, process.env.SWITCH_TO_NAME ?? 'Orca-Jinius')
  const id2 = await until(() => b.js(pty), 'terminal after the switch').catch(async (e) => { await b.shot('failed'); throw e })
  await delay(4000)
  const after = Number(fs.readFileSync(home + '/n', 'utf8'))
  const text = await b.js(`return document.title`)
  await b.shot('after')
  const same = execFileSync('ps', ['-o', 'command=', '-p', pid]).toString().trim()
  const daemonAfter = jobs().find((j) => j[2] === daemon?.[2])
  const ok = id === id2 && after > between && same.includes('count.sh') && fs.readFileSync(home + '/pid', 'utf8').trim() === pid
  console.log(ok ? 'SWITCH_PASS' : 'SWITCH_FAIL', JSON.stringify({ samePty: id === id2, pid, atQuit, between, after, daemon, daemonAfter, text }))
  process.exitCode = ok ? 0 : 1
} catch (e) { console.log('SWITCH_FAIL', e.message); process.exitCode = 1 } finally {
  for (const x of [a, b]) if (x && x.child.exitCode === null) { x.send('Browser.close').catch(() => {}); await Promise.race([x.gone, delay(8000)]); if (x.child.exitCode === null) x.child.kill() }
  // Only the service this test made, told apart by its own data folder's name.
  for (let round = 0; round < 3; round++, await delay(700)) for (const j of jobs()) if (j[2].includes(`.${mine}.`)) { try { execFileSync('launchctl', ['bootout', `gui/${process.getuid()}/${j[2]}`]) } catch {} }
  const still = jobs(); console.log('live service untouched:', JSON.stringify(jobsBefore) === JSON.stringify(still), JSON.stringify(still))
  await delay(500); fs.rmSync(p, { recursive: true, force: true, maxRetries: 5 })
  process.exit()
}
