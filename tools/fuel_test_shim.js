// Fake Firebase for fantasyapp.io/fuel-test. Same app code, data lives in this browser's localStorage.
(function(){
const LS = 'fuelTestStore';
let saved = null; try { saved = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
const store = saved || {}; const subs = [];
const persist = () => { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) {} };
window.fuelTestReset = () => { try { localStorage.removeItem(LS); } catch (e) {} location.reload(); };
const now = Date.now(), day = 864e5;
const iso = t => { const d = new Date(t); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const P='fuel/t/', m = iso(now).slice(0,7);
if (!saved) {
store[P+'months/'+m] = { income:[{id:'i1',name:'Paycheck',planned:3200}], lines:[{id:'l1',name:'Groceries',group:'Food',planned:500},{id:'l2',name:'Rent',group:'Home',planned:1200,fixed:true},{id:'l3',name:'Gym',group:'Health',planned:40}] };
store[P+'expenses/e1'] = {month:m,lineId:'l1',amount:86.4,note:'Aldi',date:iso(now),createdAt:now};
store[P+'grocery/g1'] = {name:'Spinach',qty:'',aisle:'Produce',store:'aldi',checked:false,addedAt:now};
store[P+'grocery/g2'] = {name:'Bananas',qty:'',aisle:'Produce',store:'aldi',checked:true,checkedAt:now,addedAt:now};
store[P+'meta/bought'] = {'greek yogurt': now-10*day, 'blueberry': now-3*day, 'liquid egg white': now-20*day, 'salsa': now-250*day, 'oat': now-30*day, 'protein powder': now-40*day};
store[P+'days/'+iso(now)] = {water:40, meals:[{id:'yog',n:'Greek Yogurt Protein Bowl',cal:290,p:37,c:27,f:5,at:now}], workouts:[{type:'Strength',min:35,kcal:210}], weight:148.2};
for (let i=1;i<20;i+=3) store[P+'days/'+iso(now-i*day)] = {weight: 148.2 + i*0.12 + (i%2?0.3:-0.2)};
store[P+'meta/health'] = {calGoal:1700, protGoal:120, waterGoal:80};
store[P+'meta/watch'] = {key:'a'.repeat(36)};
store[P+'watch/w1'] = {date:iso(now),steps:8421,activeKcal:412,exerciseMin:38,at:now};
persist();
}
const notify = () => { persist(); subs.forEach(f => f()); };
const snapDoc = path => ({ id: path.split('/').pop(), exists: path in store, data: () => store[path] && JSON.parse(JSON.stringify(store[path])), metadata:{fromCache:false} });
const merge = (a,b) => { const o = {...(a||{})}; for (const [k,v] of Object.entries(b)) o[k] = v && v.__union ? [...(o[k]||[]), ...v.__union] : v; return o; };
const docRef = path => ({ path,
  get: async () => snapDoc(path),
  set: async (d, opt) => { store[path] = opt && opt.merge ? merge(store[path], d) : merge({}, d); notify(); },
  update: async d => { store[path] = merge(store[path], d); notify(); },
  delete: async () => { delete store[path]; notify(); },
  onSnapshot: (f) => { const run = () => f(snapDoc(path)); subs.push(run); setTimeout(run, 0); return () => {}; } });
const coll = (path, filt) => ({
  doc: id => docRef(path + '/' + id),
  where: (f, op, v) => coll(path, d => op === '==' ? d[f] === v : d[f] >= v),
  get: async () => ({ docs: list() }),
  onSnapshot: f => { const run = () => f({ docs: list(), metadata:{fromCache:false} }); subs.push(run); setTimeout(run, 0); return () => {}; } });
function list(){ return []; }
const collection = (path, filt) => { const c = coll(path, filt); const docs = () => Object.keys(store).filter(k => k.startsWith(path + '/') && !k.slice(path.length+1).includes('/') && (!filt || filt(store[k]))).map(snapDoc);
  c.get = async () => ({ docs: docs() }); c.onSnapshot = f => { const run = () => f({ docs: docs(), metadata:{fromCache:false} }); subs.push(run); setTimeout(run,0); return () => {}; };
  c.where = (fl, op, v) => collection(path, d => op === '==' ? d[fl] === v : d[fl] >= v); return c; };
const db = { collection, doc: docRef, batch: () => ({}), enablePersistence: () => Promise.resolve() };
const user = { email: 'tlturner9@gmail.com', displayName: 'Tameira Kosters' };
const auth = () => ({ onAuthStateChanged: f => setTimeout(() => f(user), 0), getRedirectResult: () => Promise.resolve(), signOut: () => Promise.resolve(), currentUser: user });
auth.GoogleAuthProvider = function(){ this.setCustomParameters = () => {}; this.addScope = () => {}; };
const firestore = () => db; firestore.FieldValue = { arrayUnion: (...x) => ({ __union: x }) };
window.firebase = { initializeApp: () => {}, auth, firestore };
})();
