import { active, amount, clockFor, lineup, localClock, record, sample, templates } from './model.ts'
import type { Goal, Kind, Round, Store } from './model.ts'
import { choose, editor, logging, modeSheet, rules, sheet, view } from './views.ts'
import type { Page } from './views.ts'
import { replay } from './scene.ts'

import { persist, read, storageKey } from './storage.ts'

function findGoal(goals: readonly Goal[],id: string): Goal {
  const goal = goals.find(g=>g.id===id)
  if(!goal) throw new RangeError('Goal '+id+' is no longer available. Reopen the challenge.')
  return goal
}
function updatedGoals(goals: readonly Goal[],g: Goal,day:number): Goal[] {
  return goals.flatMap(item=>{
    if(item.id!==g.id) return [item]
    return item.start>day?[]:[{...item,end:day+1}]
  })
}
function fromForm(form: FormData,draft: Goal,start: number): Goal {
  const id = crypto.getRandomValues(new Uint32Array(4)).join('-')
  const unit = String(form.get('unit')).trim()
  return {
    ...draft,id,start,series:draft.series && unit===draft.unit ? draft.series : id,
    name:String(form.get('name')).trim(),unit,
    amount:Number(form.get('amount')),days:form.getAll('days').map(Number),time:String(form.get('time'))
  }
}
function launch(): void {
  const app = document.querySelector<HTMLElement>('#app')!
  const dialog = document.querySelector<HTMLDialogElement>('#sheet')!
  const status = document.querySelector<HTMLElement>('#status')!
  const loaded=read()
  if(!loaded) return
  let state: Store=loaded
  let page: Page = 'Today'
  let filter='All'
  let offset=0
  let metric=''
  let now = clockFor(state,new Date())
  let draft: Goal | null = null
  let starting = false
  let timeout: number | undefined
  const paint = (): void => {
    now = clockFor(state,new Date())
    app.innerHTML = view(state,now,page,filter,metric,offset)
  }
  const close = (): void => {
    dialog.close()
    draft=null
    starting=false
  }
  const show = (body: string): void => {
    dialog.innerHTML = body
    dialog.setAttribute('aria-labelledby','title')
    if(!dialog.open) dialog.showModal()
    dialog.scrollTop=0
  }
  const notice = (message:string): void => {
    window.clearTimeout(timeout)
    status.textContent=message
    timeout=window.setTimeout(()=>{status.textContent=''},2400)
  }
  const save = (next: Store,message:string): void => {
    if(state.mode!==next.mode || state.demoDay!==next.demoDay){
      metric=''
      filter='All'
      window.scrollTo(0,0)
    }
    persist(next)
    state=next
    close()
    paint()
    notice(message)
  }
  const saveRound = (r: Round,message:string):void=> save({...state,[state.mode]:r},message)
  const navigate = (next:Page):void => {
    close()
    status.textContent=''
    page=next
    paint()
    window.scrollTo(0,0)
  }
  const log = (g:Goal,n:number):void => {
    const r = active(state)
    const next = record(r,g,now.day,n)
    const message = n===0?'Log removed':n>=g.amount?'Target met · '+g.name:'Progress saved'
    saveRound(next,message)
  }
  const requireDraft = ():Goal=>{
    if(draft===null) throw new Error('No goal selected. Choose your goal again.')
    return draft
  }
  const refresh = ():boolean=>{
    const next = clockFor(state,new Date())
    if(now.day!==next.day){
      close()
      paint()
      notice('New day. Today’s goals have refreshed.')
      return true
    }
    if(now.time!==next.time) paint()
    return false
  }
  const actions:Readonly<Record<string,()=>void>>={
    replay,
    close,
    rules:()=>show(rules()),
    mode:()=>show(modeSheet(state)),
    add:()=>show(choose('Add a goal','Pick a starting point, then make it yours.')),
    start:()=>{
      if(state.personal){
        page='Today'
        save({...state,mode:'personal'},'Back to your challenge')
      } else {
        starting=true
        show(choose('Pick your first goal','Start a 30-day challenge on your local clock. Your logs stay in this browser.'))
      }
    },
    demo:()=>{
      page='Today'
      save({...state,mode:'demo'},'Sample round · 5:30 PM')
    },
    advance:()=>{
      page='Today'
      save({...state,demoDay:state.demoDay+1},'Demo advanced one day')
    },
    reset:()=>show(sheet('Restart demo?','<p>This replaces only your demo logs and goals with the original examples. Your personal challenge stays intact.</p><button class="primary" data-action="confirmReset">Restart demo</button>')),
    confirmReset:()=>{
      page='Today'
      save({...sample(localClock(new Date()).day),personal:state.personal},'Demo restarted')
    },
    more:()=>dialog.querySelector<HTMLInputElement>('[name=n]')!.stepUp(),
    less:()=>dialog.querySelector<HTMLInputElement>('[name=n]')!.stepDown(),
    undo:()=>log(requireDraft(),0),
    retire:()=>{
      const g = requireDraft()
      const r = active(state)
      saveRound({...r,goals:updatedGoals(r.goals,g,now.day)},g.start>now.day?'Scheduled goal canceled':'Goal ends tonight')
    }
  }
  document.addEventListener('click',event=>{
    if(!(event.target instanceof Element)) return
    const button = event.target.closest('button')
    if(!button || refresh()) return
    const data = button.dataset
    const r = active(state)
    if(data.filter){
      filter=data.filter
      paint()
    }
    if(data.metric) metric=data.metric
    if(data.round || data.page){
      offset=Number(data.round??0)
      navigate((data.page as Page|undefined)??page)
    }
    if(data.action) actions[data.action]!()
    if(data.log || data.check){
      const g = findGoal(lineup(r,now.day),(data.log||data.check)!)
      const n = amount(r,g,now.day)
      if(data.check && n<g.amount) log(g,g.amount)
      else {
        draft=g
        show(logging(g,n))
      }
    }
    if(data.kind || data.edit){
      draft=data.edit ? findGoal(r.goals,data.edit) : {...templates[data.kind as Kind],id:'',series:'',start:now.day,end:null}
      show(editor(draft,now))
    }
  })
  app.addEventListener('change',event=>{
    if(event.target instanceof HTMLSelectElement){
      metric=event.target.value
      paint()
    }
  })
  dialog.addEventListener('cancel',close)
  dialog.addEventListener('input',()=>dialog.querySelector<HTMLInputElement>('[name=days]')?.setCustomValidity(''))
  dialog.addEventListener('submit',event=>{
    event.preventDefault()
    if(!(event.target instanceof HTMLFormElement) || refresh()) return
    const form = new FormData(event.target)
    const g = requireDraft()
    if(event.target.id==='log'){
      log(g,Number(form.get('n')))
      return
    }
    if(!form.has('days')){
      const first = dialog.querySelector<HTMLInputElement>('[name=days]')!
      first.setCustomValidity('Pick at least one day.')
      first.reportValidity()
      return
    }
    if(starting){
      const start = localClock(new Date()).day
      page='Today'
      save({...state,mode:'personal',personal:{start,goals:[fromForm(form,g,start)],logs:{}}},'Day 1 · Game on')
      return
    }
    const r = active(state)
    const next = fromForm(form,g,now.day+Number(g.id!==''))
    saveRound({...r,goals:[...updatedGoals(r.goals,g,now.day),next]},g.id?'Changes start tomorrow':'Goal added')
  })
  window.addEventListener('storage',event=>{
    if(event.key===storageKey || event.key===null) location.reload()
  })
  document.addEventListener('visibilitychange',refresh)
  window.setInterval(refresh,10000)
  paint()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) replay()
}
window.addEventListener('error',event=>{
  const status = document.querySelector<HTMLElement>('#status')!
  const dialog=document.querySelector('dialog[open]')
  if(dialog){
    const error=dialog.querySelector('[role=alert]') ?? dialog.appendChild(document.createElement('p'))
    error.setAttribute('role','alert')
    error.textContent=event.message
  } else status.textContent=event.message
})
launch()
