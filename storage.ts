import { localClock, sample, templates } from './model.ts'
import type { Goal, Round, Store } from './model.ts'

export const storageKey = 'ego.challenge.v1'
const previousKey = storageKey + '.previous'

const object = (value:unknown):value is Record<string,unknown> =>
  value!==null && typeof value==='object' && !Array.isArray(value)
const integer = (value:unknown):value is number =>
  typeof value==='number' && Number.isSafeInteger(value) && value>=0
const id = (value:unknown):value is string =>
  typeof value==='string' && /^[a-zA-Z0-9_-]+$/.test(value)

function validGoal(g:unknown):g is Goal {
  return object(g) && id(g.id) && id(g.series) &&
    typeof g.kind==='string' && Object.hasOwn(templates,g.kind) &&
    typeof g.name==='string' && !!g.name.trim() && typeof g.unit==='string' && !!g.unit.trim() &&
    integer(g.amount) && g.amount>0 && integer(g.start) &&
    (g.end===null || (integer(g.end) && g.end>g.start)) &&
    typeof g.time==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(g.time) &&
    Array.isArray(g.days) && g.days.length>0 && g.days.every((day:unknown)=>integer(day) && day<7)
}

function validRound(r:unknown):r is Round {
  return object(r) && integer(r.start) && Array.isArray(r.goals) && r.goals.every(validGoal) &&
    new Set(r.goals.map(g=>g.id)).size===r.goals.length &&
    object(r.logs) && Object.entries(r.logs).every(([key,n])=>/^[a-zA-Z0-9_-]+@\d+$/.test(key) && integer(n))
}

function decode(raw:string):Store|null {
  let value:unknown
  try {
    value=JSON.parse(raw)
  } catch(error) {
    if(error instanceof SyntaxError) return null
    throw error
  }
  if(!object(value) || !validRound(value.demo) || !integer(value.demoDay) ||
    value.demoDay<value.demo.start || (value.personal!==null && !validRound(value.personal)) ||
    (value.mode!=='demo' && value.mode!=='personal') ||
    (value.mode==='personal' && !value.personal)) return null
  return {demo:value.demo,personal:value.personal,demoDay:value.demoDay,mode:value.mode}
}

function recover(raw:string,previous:string|null):void {
  const app=document.querySelector<HTMLElement>('#app')!
  app.innerHTML=`<main class="sub narrow"><h1>Recover your challenge</h1>
    <p>ego couldn’t read this browser’s saved data. Nothing has been replaced. Download a copy before continuing.</p>
    <button class="primary" id="download">Download damaged save</button>
    <button class="danger" id="reset">Reset local data</button></main>`
  app.querySelector<HTMLButtonElement>('#download')!.onclick=()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
    link.download='ego-damaged-save.json'
    link.click()
    window.setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  const reset=app.querySelector<HTMLButtonElement>('#reset')!
  if(previous!==null && decode(previous)){
    const restore=document.createElement('button')
    restore.className='add'
    restore.textContent='Restore previous save'
    restore.onclick=()=>{
      if(localStorage.getItem(storageKey)===raw) localStorage.setItem(storageKey,previous)
      location.reload()
    }
    reset.before(restore)
  }
  reset.onclick=()=>{
    if(!window.confirm('Delete this browser’s ego challenges, logs and backup? This cannot be undone.')) return
    if(localStorage.getItem(storageKey)===raw){
      localStorage.removeItem(previousKey)
      localStorage.removeItem(storageKey)
    }
    location.reload()
  }
}

export function read():Store|null {
  try {
    const raw=localStorage.getItem(storageKey)
    if(raw===null) return sample(localClock(new Date()).day)
    const state=decode(raw)
    if(!state) recover(raw,localStorage.getItem(previousKey))
    return state
  } catch(error) {
    if(!(error instanceof DOMException) || error.name!=='SecurityError') throw error
    document.querySelector('#app')!.innerHTML='<main class="sub narrow"><h1>Browser storage is blocked</h1><p>Allow site data for ego, then reload to access your challenge.</p></main>'
    return null
  }
}

export function persist(next:Store):void {
  try {
    const raw=localStorage.getItem(storageKey)
    if(raw!==null){
      if(!decode(raw)) throw new Error('Save stopped. Reload to recover your damaged challenge.')
      localStorage.setItem(previousKey,raw)
    }
    localStorage.setItem(storageKey,JSON.stringify(next))
  } catch(error) {
    if(!(error instanceof DOMException)) throw error
    throw new Error('Changes were not saved. Allow site storage or free space and try again. '+error.name,{cause:error})
  }
}
