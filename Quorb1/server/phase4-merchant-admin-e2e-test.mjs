import { spawn } from 'node:child_process'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import initSqlJs from 'sql.js'

const root = join(import.meta.dirname, '..')
const dbPath = join(root, 'data', 'phase4-test.sqlite')
const port = 3015
const base = `http://127.0.0.1:${port}`
if (existsSync(dbPath)) rmSync(dbPath)

let server
const startServer = () => { server = spawn(process.execPath, ['server/production-api.js'], { cwd: root, env: { ...process.env, QUORB_DATABASE_PATH: dbPath, QUORB_PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] }); server.stdout.on('data', (data) => process.stdout.write(`[api] ${data}`)); server.stderr.on('data', (data) => process.stderr.write(`[api] ${data}`)); return server }
const stopServer = (child) => new Promise((resolve) => { child.once('exit', resolve); child.kill(); setTimeout(() => { try { child.kill('SIGKILL') } catch {} }, 2000) })
const waitForServer = async () => { for (let i = 0; i < 60; i += 1) { try { if ((await fetch(`${base}/api/health`)).ok) return } catch {} await new Promise((resolve) => setTimeout(resolve, 100)) } throw new Error('API did not start') }

class Jar { constructor() { this.values = new Map() } absorb(response) { for (const header of response.headers.getSetCookie?.() || [response.headers.get('set-cookie')].filter(Boolean)) { const [pair] = header.split(';'); const [name,value] = pair.split('='); this.values.set(name, decodeURIComponent(value)) } } cookie() { return [...this.values].map(([name,value]) => `${name}=${encodeURIComponent(value)}`).join('; ') } }
const call = async (jar, path, options = {}) => { const headers = { ...(options.body === undefined ? {} : { 'Content-Type':'application/json' }), ...(jar ? { Cookie: jar.cookie() } : {}) }; if (jar && options.method && options.method !== 'GET') headers['x-csrf-token'] = jar.values.get('quorb_csrf') || ''; const response = await fetch(`${base}${path}`, { ...options, headers, body: options.body === undefined ? undefined : JSON.stringify(options.body) }); if (jar) jar.absorb(response); const text = await response.text(); let data=null; try { data=text ? JSON.parse(text):null } catch { data=text }; return { status:response.status, data } }
const assert = (condition, message) => { if (!condition) throw new Error(`FAIL: ${message}`); console.log(`PASS: ${message}`) }
const auth = async (name,email,password='Phase4!pass123') => { let result=await call(null,'/api/auth/register',{method:'POST',body:{name,email,password}}); assert([201,409].includes(result.status),`register or reuse ${email}`); const jar=new Jar(); const login=await call(jar,'/api/auth/login',{method:'POST',body:{email,password}}); assert(login.status===200,`login ${email}`); return { jar, me:(await call(jar,'/api/auth/me')).data.user } }

try {
  startServer(); await waitForServer()
  await call(null,'/api/auth/register',{method:'POST',body:{name:'Phase4 Super Admin',email:'phase4-admin@example.test',password:'Phase4!pass123'}})
  await stopServer(server)
  const SQL=await initSqlJs(); const db=new SQL.Database(readFileSync(dbPath)); const superRole=db.exec("SELECT id FROM roles WHERE name='Super Admin'")[0].values[0][0]; const adminId=db.exec("SELECT id FROM users WHERE email='phase4-admin@example.test'")[0].values[0][0]; db.run('UPDATE users SET role_id=? WHERE id=?',[superRole,adminId]); const buffer=Buffer.from(db.export()); await import('node:fs').then(({writeFileSync})=>writeFileSync(dbPath,buffer)); db.close()

  startServer(); await waitForServer()
  const admin=await auth('Phase4 Super Admin','phase4-admin@example.test')
  const seller1=await auth('Phase4 Seller One','phase4-seller1@example.test')
  const seller2=await auth('Phase4 Seller Two','phase4-seller2@example.test')
  const customer=await auth('Phase4 Customer','phase4-customer@example.test')
  assert(Number.isInteger(customer.me.id),`customer auth session includes id (${customer.me.id})`)

  assert((await call(seller1.jar,'/api/stores/apply',{method:'POST',body:{name:'Phase Four Store One',address:'Street 1',category:'General'}})).status===201,'seller applies for store')
  assert((await call(seller2.jar,'/api/stores/apply',{method:'POST',body:{name:'Phase Four Store Two',address:'Street 2',category:'General'}})).status===201,'second seller applies for store')
  const applications=(await call(admin.jar,'/api/admin/store-applications')).data
  const app1=applications.find((item)=>item.email==='phase4-seller1@example.test')
  const app2=applications.find((item)=>item.email==='phase4-seller2@example.test')
  assert(app1 && app2,'admin sees isolated store applications')
  assert((await call(admin.jar,`/api/admin/store-applications/${app1.id}/review`,{method:'POST',body:{decision:'approved'}})).status===200,'admin approves first store')
  assert((await call(admin.jar,`/api/admin/store-applications/${app2.id}/review`,{method:'POST',body:{decision:'approved'}})).status===200,'admin approves second store')

  const store1=(await call(seller1.jar,'/api/stores/mine')).data[0]
  const store2=(await call(seller2.jar,'/api/stores/mine')).data[0]
  assert(Boolean(store1?.id && store2?.id),'each seller receives its approved store')
  const product1=(await call(seller1.jar,'/api/products',{method:'POST',body:{storeId:store1.id,title:'Phase Four Product',category:'General',price:100,old:120,stock:5,image:'',color:'#fff'}})).data
  assert(product1.id,'seller creates live product')
  assert((await call(seller2.jar,`/api/products/${product1.id}`,{method:'PUT',body:{title:'Unauthorized'}})).status===403,'seller cannot edit another seller product')
  assert((await call(seller2.jar,`/api/stores/${store1.id}`,{method:'PATCH',body:{name:'Unauthorized Store'}})).status===403,'seller cannot update another seller store')
  assert((await call(seller1.jar,`/api/stores/${store1.id}`,{method:'PATCH',body:{name:'Phase Four Store One Updated',phone:'01000000001'}})).status===200,'seller updates owned store')

  const stats=(await call(seller1.jar,'/api/merchant/stats')).data
  assert(stats.totalOrders===0 && stats.lowStock===1,'merchant stats come from owned data')
  assert((await call(admin.jar,'/api/admin/users')).status===200,'admin can list users')
  const disableUser=await call(admin.jar,`/api/admin/users/${customer.me.id}/status`,{method:'PATCH',body:{status:'disabled'}})
  assert(disableUser.status===200,`admin can disable account (got ${disableUser.status}: ${JSON.stringify(disableUser.data)})`)
  assert((await call(admin.jar,`/api/admin/users/${customer.me.id}/status`,{method:'PATCH',body:{status:'active'}})).status===200,'admin can reactivate account')
  assert((await call(customer.jar,'/api/admin/users')).status===403,'customer cannot access admin users')
  assert((await call(admin.jar,`/api/admin/users/${customer.me.id}/role`,{method:'PATCH',body:{role:'Admin'}})).status===200,'super admin can change roles')
  const regularAdmin=await auth('Phase4 Customer','phase4-customer@example.test')
  assert((await call(regularAdmin.jar,`/api/admin/users/${seller2.me.id}/role`,{method:'PATCH',body:{role:'Support'}})).status===403,'regular admin cannot change roles')
  assert((await call(admin.jar,'/api/admin/reward-tiers',{method:'POST',body:{name:'Phase4 Bronze',minimumSpend:0,rewardMultiplier:1,durationDays:365,benefits:{}}})).status===201,'super admin creates reward tier')
  assert((await call(admin.jar,'/api/admin/directory/categories',{method:'POST',body:{name:'Phase4 Category',slug:'phase4-category'}})).status===201,'super admin creates directory category')
  assert((await call(seller1.jar,'/api/admin/users')).status===403,'seller cannot access admin users')
  assert((await call(seller1.jar,'/api/admin/stats')).status===403,'seller cannot access admin stats')

  console.log('PHASE4_MERCHANT_ADMIN_E2E_RESULT=PASS')
} catch (error) { console.error(error); process.exitCode=1 } finally { if (server && server.exitCode === null) await stopServer(server) }
