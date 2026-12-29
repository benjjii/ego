export type Kind = 'lift' | 'read' | 'study' | 'wake' | 'custom'
export interface Goal {
  readonly id: string
  readonly series: string
  readonly kind: Kind
  readonly name: string
  readonly amount: number
  readonly unit: string
  readonly days: readonly number[]
  readonly time: string
  readonly start: number
  readonly end: number | null
}
export interface Round {
  readonly start: number
  readonly goals: readonly Goal[]
  readonly logs: Readonly<Record<string, number>>
}
export interface Store {
  readonly demo: Round
  readonly personal: Round | null
  readonly mode: 'demo' | 'personal'
  readonly demoDay: number
}
export interface Clock { readonly day: number; readonly time: string }
export const weekdays: readonly string[] = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const milliseconds = 86400000
export const localClock = (now: Date): Clock => ({
  day: Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()) / milliseconds,
  time: [now.getHours(),now.getMinutes()].map(n => String(n).padStart(2,'0')).join(':')
})
export const dateLabel = (day: number): string => new Date(day*milliseconds).toLocaleDateString('en-US',
  { timeZone:'UTC',weekday:'short',month:'short',day:'numeric' })
export const weekday = (day: number): number => (day + 3) % 7
export const timeLabel = (time: string): string => {
  const hour = Number(time.slice(0,2))
  return `${hour%12 || 12}:${time.slice(3)} ${hour<12 ? 'AM':'PM'}`
}
export const sequence = (start: number, count: number): number[] => Array.from({length:count},(_,i)=>start+i)
export const scheduled = (g: Goal, day: number): boolean =>
  g.start<=day && (g.end===null || g.end>day) && g.days.includes(weekday(day))
export const lineup = (r: Round, day: number): Goal[] =>
  r.goals.filter(g=>scheduled(g,day)).sort((a,b)=>a.time.localeCompare(b.time))
export const key = (g: Goal, day: number): string => g.id+'@'+day
export const amount = (r: Round,g: Goal,day: number): number => r.logs[key(g,day)] ?? 0
export const egoDone = (g: Goal, day: number, now: Clock): boolean =>
  day<now.day || (day===now.day && g.time<=now.time)
export const roundStart = (r: Round, day: number): number => r.start + Math.floor((day-r.start)/30)*30
export interface Consistency {
  readonly met: number
  readonly scheduled: number
}
export interface Totals {
  readonly you:number
  readonly ego:number
  readonly target:number
  readonly forecast:number|null
  readonly consistency:Consistency
  readonly finalConsistency:Consistency
}
export const metrics = (r:Round):Goal[] => [...new Map(r.goals.map(g=>[g.series,g])).values()]
export function totals(r: Round,g: Goal,now: Clock): Totals {
  const dates = sequence(roundStart(r,now.day),30)
  const days = r.goals.filter(item=>item.series===g.series).flatMap(item=>
    dates.filter(d=>scheduled(item,d)).map(d=>({n:amount(r,item,d),target:item.amount,due:egoDone(item,d,now),day:d})))
  const completion=(through:number):Consistency=>{
    const finished=days.filter(d=>d.day<=through)
    return {met:finished.filter(d=>d.n>=d.target).length,scheduled:finished.length}
  }
  const you=days.filter(d=>d.day<=now.day).reduce((sum,d)=>sum+d.n,0)
  const target=days.reduce((sum,d)=>sum+d.target,0)
  // Include today in the pace only once the target is met. Never project less than already logged.
  const settled=days.filter(d=>d.day<now.day || (d.day===now.day && d.n>=d.target))
  const planned=settled.reduce((sum,d)=>sum+d.target,0)
  const actual=settled.reduce((sum,d)=>sum+d.n,0)
  const pace=planned?actual/planned:0
  const forecast=planned ? Math.round(days.reduce((sum,d)=>{
    if(d.day<now.day || (d.day===now.day && d.n>=d.target)) return sum+d.n
    return sum+Math.max(d.day===now.day?d.n:0,pace*d.target)
  },0)) : null
  return {
    you, target, forecast, consistency:completion(now.day-1), finalConsistency:completion(now.day),
    ego:days.filter(d=>d.due).reduce((sum,d)=>sum+d.target,0)
  }
}
export const quantity = (n: number,unit: string): string =>
  n+' '+(n===1 && unit.endsWith('s') && !unit.endsWith('ss') ? unit.slice(0,-1):unit)
export const templates: Readonly<Record<Kind, Omit<Goal,'start'|'end'|'id'|'series'>>> = {
  lift:{kind:'lift',name:'Strength training',unit:'sessions',amount:1,days:[0,2,4],time:'08:00'},
  read:{kind:'read',name:'Read',unit:'pages',amount:10,days:sequence(0,7),time:'12:30'},
  study:{kind:'study',name:'Study',unit:'minutes',amount:30,days:sequence(0,7),time:'20:00'},
  wake:{kind:'wake',name:'Wake up early',unit:'mornings',amount:1,days:sequence(0,7),time:'06:30'},
  custom:{kind:'custom',name:'',unit:'',amount:1,days:sequence(0,7),time:'17:00'}
}
export function sample(today: number): Store {
  const friday = today-(weekday(today)+3)%7
  const start = friday-11
  const goals: Goal[] = [templates.wake,templates.lift,templates.read,templates.study]
    .map(g=>({...g,id:g.kind,series:g.kind,start,end:null}))
  const misses: Readonly<Record<string,readonly number[]>> = {
    wake:[],lift:[4],read:[1,6,9],study:[6,8]
  }
  const logs = Object.fromEntries(sequence(start,12).flatMap(day=>goals
    .filter(g=>scheduled(g,day) && (day<friday ? !misses[g.id]!.includes(day-start):g.kind==='wake'))
    .map(g=>[key(g,day),g.amount] as const)))
  return {mode:'demo',demo:{start,goals,logs},personal:null,demoDay:friday}
}
export function active(s: Store): Round {
  if(s.mode==='demo') return s.demo
  if(!s.personal) throw new Error('Your challenge has no start date.')
  return s.personal
}
export const clockFor = (s: Store,date: Date): Clock =>
  s.mode==='demo' ? {day:s.demoDay,time:'17:30'} : localClock(date)
export const record = (r: Round,g: Goal,day: number,n: number): Round =>
  ({...r,logs:{...r.logs,[key(g,day)]:n}})
