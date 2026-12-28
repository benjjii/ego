import { AlarmClock, Activity, House, RotateCcw, ArrowRight, ArrowUpRight, BookOpen, ChartNoAxesColumn, Check, ChevronRight, CircleHelp, Dumbbell, FastForward, GraduationCap, Minus, Pencil, Plus, Settings2, Swords, Target, Trophy, X, Zap, createElement } from 'lucide'
import { pose } from './reading.ts'
import { active, metrics, sequence, amount, dateLabel, egoDone, lineup, quantity, roundStart, score, standings, templates, timeLabel, totals, weekdays } from './model.ts'
import type { Clock, Goal, Kind, Round, Score, Store } from './model.ts'

export type Page = 'Today'|'Activity'|'Progress'|'Goals'
type Glyph = typeof Plus
const icons: Readonly<Record<Kind,Glyph>> = {lift:Dumbbell,read:BookOpen,study:GraduationCap,wake:AlarmClock,custom:Target}
const nav: readonly [Page,Glyph][] = [['Today',House],['Activity',Activity],['Progress',ChartNoAxesColumn],['Goals',Target]]
const icon = (glyph: Glyph): string => createElement(glyph).outerHTML
const escape = (s: string): string => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const tile = (kind: Kind): string => `<span class="tile ${kind}">${icon(icons[kind])}</span>`
const eyes = '<svg class="eyes" aria-hidden="true" viewBox="0 0 26 18"><path fill="currentColor" d="M1 1l10 7C2 13 1 6 1 1m24 2L14 9c7 5 11 0 11-6M7 12q5 4 14 0-6 9-14 0"/></svg>'
const spark = '<svg class="spark" aria-hidden="true" viewBox="0 0 40 52"><path fill="currentColor" d="M20 0C17 20 16 22 0 26c16 4 17 6 20 26 3-20 4-22 20-26C24 22 23 20 20 0"/></svg>'
const demoButton = '<button class="pill" data-action="mode"><i></i>Demo '+icon(ArrowUpRight)+'</button>'
const heading = (page: Page,mode: Store['mode']): string => `<header>
  <button class="brand" data-page="Today" aria-label="ego home">ego<span>.</span></button>
  <nav aria-label="Main">${nav.map(([name,glyph])=>`<button data-page="${name}" aria-current="${page===name?'page':'false'}">${icon(glyph)}${name}</button>`).join('')}</nav>
  <div class="tools">${mode==='demo'?demoButton:''}<button class="circle" aria-label="How to play" data-action="rules">${icon(CircleHelp)}</button>
  <button class="circle" aria-label="Challenge settings" data-action="mode">${icon(Settings2)}</button></div></header>`
function banter(points: Score, today: Score, count: number): string {
  const gap = points.ego-points.you
  if(!count) return 'I’ll be here when you’re ready.'
  if(today.bonus) return gap>0?'Perfect day. I felt that.':gap===0?'A tie? Fine. Rematch tomorrow.':'Okay, you got me today.'
  if(gap===0) return 'Tied. You blink first.'
  if(gap<0) return 'Enjoy that lead while it lasts.'
  if(count-today.you===1) return 'One left. Don’t get shy now.'
  if(gap===1) return 'One point up. Your move.'
  return `I’m ${gap} ahead. Need a head start?`
}
function hero(r: Round,now: Clock): string {
  const points = standings(r,now).at(-1)!
  const day = now.day-roundStart(r,now.day)+1
  const goals=lineup(r,now.day)
  const reading=goals.find(g=>g.kind==='read' && g.unit==='pages' && egoDone(g,now.day,now))
  const count=reading?totals(r,reading,now):null
  const diff=count?count.ego-count.you:0
  const say = diff>0 && diff<1000 && reading && !amount(r,reading,now.day)
    ? 'I’m '+quantity(diff,'pages')+' ahead. Want a spoiler?'
    : banter(points,score(r,now,now.day),goals.length)
  return `<section class="arena" aria-label="Round standings"><div class="poster">
    <div class="sun"></div><div class="dots"></div><svg class="scene" viewBox="0 0 366 233" aria-label="ego" role="img">${pose(9.2)}</svg><button class="replay" data-action="replay" aria-label="Replay ego animation" data-target="${reading?.amount??0}">${icon(RotateCcw)}</button>
    <div class="stars">${spark}${spark}${spark}</div>
    <button class="day" data-action="rules"><i style="--progress:${day/30*100}%"></i>Day ${day} <span>/ 30</span></button>
    <div class="score ${Math.max(points.you,points.ego)>99?'big':''}">
      <div><small>You</small><strong>${points.you}</strong></div><em>vs</em>
      <div><small>ego</small><strong>${points.ego}</strong></div>
    </div>
    <div class="bubble">${say}</div>
  </div></section>`
}
const nameOf = (g: Goal): string => escape(g.name)
const target = (g: Goal): string => escape(quantity(g.amount,g.unit))
const logRow = (r: Round,g: Goal,now: Clock): string => {
  const n = amount(r,g,now.day)
  const done = n>=g.amount
  const rival = egoDone(g,now.day,now)
  const detail = g.kind==='wake' ? 'by '+timeLabel(g.time) : target(g)
  return `<div class="row ${done?'done':''}">
    <button class="rowbody" data-log="${g.id}">${tile(g.kind)}
    <div class="copy"><h3>${nameOf(g)} <span>${detail}</span></h3>
    <small>${n>0? `<b>${done?'Logged':n+' / '+target(g)}</b> · `:''}${eyes} ego ${rival?'finished at':'finishes at'} ${timeLabel(g.time)}</small></div></button>
    <button class="tick" data-check="${g.id}" aria-label="${done?'Review':'Complete'} ${nameOf(g)}">${icon(done?Check:Plus)}</button>
  </div>`
}
const addButton = '<button class="add" data-action="add">'+icon(Plus)+' Add goal</button>'
const personalButton = '<button class="primary" data-action="start">Start my challenge '+icon(ArrowRight)+'</button>'
function todayView(s: Store,r: Round,now: Clock): string {
  const goals = lineup(r,now.day)
  const current = score(r,now,now.day)
  const n = current.you-current.bonus
  const inRound = metrics(r).filter(g=>totals(r,g,now).target>0)
  const focus = inRound.find(g=>g.kind==='read') ?? inRound[0]
  return `<main class="board">
    ${hero(r,now)}
    <section class="list">
    <div class="between"><div><p class="eyebrow">${dateLabel(now.day)}${s.mode==='demo'?' · '+timeLabel(now.time):''}</p><h1>Today’s goals</h1></div>
    ${goals.length?`<span class="counter">${n} / ${goals.length} done</span>`:''}</div>
    <div class="rows">${goals.map(g=>logRow(r,g,now)).join('') || (r.goals.some(g=>g.end===null)?'<p>Rest day. ego is off the clock too.</p>':'<p>Pick a goal and set the days you’ll compete. ego will follow your schedule.</p>')}</div>
    ${goals.length?`<div class="bonus ${current.bonus?'won':''}">${icon(current.bonus?Trophy:Zap)}
    <span>${current.bonus?'Perfect day! Bonus earned.' :goals.length===1?'Finish your goal for a perfect day':'Finish all '+goals.length+' for a perfect day'}</span><b>+1 pt</b></div>`:''}
    ${addButton}</section>
    <div class="under">${focus?preview(r,now,focus):''}
    ${s.mode==='demo'?`<div class="demoControls"><button data-action="advance">${icon(FastForward)} Next demo day</button>
      <button data-action="start">${s.personal?'My challenge':'Start my challenge'} ${icon(ArrowUpRight)}</button></div>`:''}</div>
  </main>`
}
function preview(r: Round,now: Clock,g: Goal): string {
  const {you,ego,target:plan} = totals(r,g,now)
  const diff = ego-you
  const line = diff===0?'Neck and neck':escape(quantity(Math.abs(diff),g.unit))+(diff>0?' behind':' ahead')
  return `<button class="preview" data-metric="${g.series}" data-page="Progress"><div class="between"><div class="eyebrow">${icon(ChartNoAxesColumn)} ${nameOf(g)} · Day 30 outlook</div>${icon(ArrowUpRight)}</div>
    <h2>${line}</h2>${bars(you,ego,plan)}
    <p>At this pace, ego finishes with <b>${escape(quantity(plan,g.unit))}.</b></p></button>`
}
const bars = (you: number,ego: number,plan: number): string =>
  [['You',you],['ego',ego]].map(([label,n])=>`<div class="bar"><span>${label}</span><div><i style="width:${Number(n)/Math.max(you,plan)*100}%"></i></div><b>${n}</b></div>`).join('')
function chart(series: readonly Pick<Score,'you'|'ego'>[]): string {
  const top = Math.max(series.at(-1)!.you,series.at(-1)!.ego,1)
  const path = (who:'you'|'ego'):string=>series.map((v,i)=>`${i*320/(series.length-1)},${130-v[who]*120/top}`).join(' ')
  return `<svg class="chart" viewBox="-4 0 328 135" role="img" aria-label="Cumulative points to date">
    ${[10,50,90,130].map(y=>`<path d="M0 ${y}H320" stroke="#434148" stroke-dasharray="3 3"/>`).join('')}
    <polyline points="${path('ego')}" stroke="#a9a7ad" stroke-dasharray="5 5" stroke-width="2" fill="none"/>
    <polyline points="${path('you')}" stroke="#c89cfb" stroke-width="3" fill="none"/></svg>`
}
function activity(r:Round,now:Clock,filter:string):string{
  const start=roundStart(r,now.day)
  const days=sequence(start,now.day-start+1).reverse()
  const feed=days.map(day=>{
    const entries=lineup(r,day).reverse().flatMap(g=>{
      const n=amount(r,g,day)
      const rival=egoDone(g,day,now)
      if((!n || filter==='ego') && (!rival || filter==='You')) return []
      const comparison=totals(r,g,{day,time:day===now.day?now.time:'23:59'})
      const behind=comparison.ego-comparison.you
      return [`<article class="panel post">
        <div class="rowbody">${tile(g.kind)}<div class="copy"><h3>${nameOf(g)}</h3>
        <small>${rival && filter!=='You'?'ego finished at '+timeLabel(g.time):'Your check-in'}</small></div></div>
        <div class="stats">${filter!=='ego'?`<div><p>You</p>${escape(quantity(n,g.unit))}</div>`:''}
        ${filter!=='You'?`<div><p>ego</p>${rival?target(g):'Later today'}</div>`:''}</div>
        ${day===now.day && rival && filter!=='You' && g.kind==='read' && g.unit==='pages' && behind>0?`<p>“I’m ${quantity(behind,'pages')} ahead. Want a spoiler?”</p>`:''}
        ${day===now.day?`<button class="${n>=g.amount?'add':'primary'}" data-log="${g.id}">${n?'Edit today’s log':'Log progress'} ${icon(ArrowUpRight)}</button>`:''}</article>`]
    }).join('')
    return entries?`<h2>${day===now.day?'Today':dateLabel(day)}</h2>${entries}`:''
  }).join('')
  return `<main class="sub narrow"><h1>Activity</h1><div class="filters">${['All','You','ego'].map(f=>`<button data-filter="${f}" aria-pressed="${f===filter}">${f}</button>`).join('')}</div>
    ${feed||'<p>No check-ins yet this round.</p><button class="primary" data-page="Today">See today’s goals</button>'}</main>`
}
function progress(r:Round,now:Clock,metric:string):string{
  const start=roundStart(r,now.day)
  const goals=metrics(r).filter(g=>totals(r,g,now).target)
  const selected=goals.find(g=>g.series===metric)
  const series=standings(r,now)
  const trend=selected?series.map((_,i)=>{
    if(!i)return {you:0,ego:0}
    const day=start+i-1
    return totals(r,selected,{day,time:day===now.day?now.time:'23:59'})
  }):series
  const pts=trend.at(-1)!
  const pace=Math.round(pts.you*30/(series.length-1))
  const summary=selected?totals(r,selected,now):null
  const unit=selected?escape(selected.unit):'points'
  return `<main class="sub"><p class="eyebrow">${dateLabel(start)} – ${dateLabel(start+29)}</p><h1>Progress</h1>
    <select aria-label="Compare progress"><option value="points">Round points</option>${goals.map(g=>`<option value="${g.series}" ${g===selected?'selected':''}>${nameOf(g)} · ${escape(g.unit)}</option>`).join('')}</select>
    <div class="columns"><section class="panel"><h2>${selected?nameOf(selected):'Points so far'}</h2>
    <div class="legend"><b>You · ${pts.you}</b><b>ego · ${pts.ego}</b></div>
    ${chart(trend)}<div class="between eyebrow"><span>Start</span><span>Day ${series.length-1}</span></div>
    ${summary?`<p>At your current pace, you’ll finish with about ${pace} ${unit}. On this schedule, ego finishes with ${summary.target} ${unit}.</p>`:`<p>Your score includes ${series.at(-1)!.bonus} perfect-day bonus points.</p>`}
    <button data-action="rules" class="add">How scoring works ${icon(CircleHelp)}</button></section>
    <section class="panel"><h2>Day 30 outlook</h2><p>Select a goal to compare your progress with ego’s schedule.</p>
    ${goals.map(g=>{
      const t=totals(r,g,now)
      return `<button class="metric" data-metric="${g.series}" data-page="Progress"><div class="rowbody">${tile(g.kind)}<div class="copy"><h3>${nameOf(g)}</h3><small>Day 30 · ${escape(quantity(t.target,g.unit))}</small></div>${icon(ChevronRight)}</div>${bars(t.you,t.ego,t.target)}</button>`
    }).join('')||addButton}</section></div></main>`
}

const schedule = (g: Goal): string => g.days.length===7?'Daily':g.days.map(i=>weekdays[i]).join(', ')
function goalsView(r: Round,now: Clock): string {
  return `<main class="sub narrow"><p class="eyebrow">Your schedule</p><h1>My goals</h1>
    <p>ego follows these days and times. Tap a goal to change it.</p>
    <div class="rows">${r.goals.filter(g=>g.end===null).map(g=>`<button class="row" data-edit="${g.id}">${tile(g.kind)}
    <div class="copy"><h3>${nameOf(g)} <span>${target(g)}</span></h3><small>${schedule(g)} · ${timeLabel(g.time)}${g.start>now.day?' · Starts '+dateLabel(g.start):''}</small></div>${icon(Pencil)}</button>`).join('')}</div>
    ${addButton}</main>`
}
export function view(s: Store,now: Clock,page: Page,filter:string,metric:string): string {
  const r = active(s)
  return heading(page,s.mode) + (page==='Today'?todayView(s,r,now):page==='Activity'?activity(r,now,filter):page==='Progress'?progress(r,now,metric):goalsView(r,now))
}
export const sheet = (title:string,body:string): string =>
  `<div class="between"><h2 id="title">${title}</h2><button class="circle" data-action="close" aria-label="Close">${icon(X)}</button></div>${body}`
export const rules = (): string => sheet('You vs. ego',`<p>ego is you on a perfect schedule. Pick goals and the days and times your rival will finish them. Each round lasts 30 days.</p>
  <h3>One point per goal</h3><p>ego scores at the scheduled time. You can log until midnight. Tap + to finish a goal, or tap its name to log a partial amount.</p>
  <h3>One way to pull ahead</h3><p>Finish every goal on a scheduled day for an extra point. Only you get this bonus. Extra volume counts in Progress, without extra points.</p>
  <h3>A fresh race</h3><p>Every 30 days the scoreboard resets. Your active goals carry over.</p>
  <button class="primary" data-action="close">Game on ${icon(Swords)}</button>`)
export const modeSheet = (s: Store): string => sheet(s.mode==='demo'?'Demo challenge':'My challenge',s.mode==='demo'?
  `<p>This sample round uses fictional logs and a clock set to 5:30 PM. Skip forward to watch ego move, or start your own challenge on local time.</p>
  ${s.personal?'<button class="primary" data-action="start">Return to my challenge</button>':personalButton}
  <button class="add" data-action="advance">${icon(FastForward)} Next demo day</button><button class="add" data-action="reset">Restart demo</button>`:
  `<p>Goals and check-ins are saved in this browser on this device. Your round follows local time.</p>
  <button class="primary" data-page="Goals">Manage goals ${icon(ArrowRight)}</button><button class="add" data-action="demo">Explore the sample round</button>`)
export const choose = (title: string, description:string): string => sheet(title,`
  <p>${description}</p>
  ${Object.values(templates).map(t=>`<button class="row" data-kind="${t.kind}">${tile(t.kind)}<div class="copy"><h3>${t.name||'Custom goal'}</h3><small>${t.kind==='custom'?'Choose your own unit and schedule':quantity(t.amount,t.unit)+' · '+(t.days.length===7?'Daily':'3 times a week')}</small></div>${icon(ChevronRight)}</button>`).join('')}`)
export function editor(g: Goal,now:Clock): string {
  const existing = g.id!==''
  return sheet(existing?'Edit goal':'Set the pace',`<form id="goal">
  <label>Goal name<input name="name" value="${nameOf(g)}" maxlength="36" placeholder="Practice guitar" required pattern=".*\\S.*"></label>
  <div class="fields"><label>Target<input name="amount" type="number" min="1" max="99999" required value="${g.amount}"></label>
  <label>Unit<input name="unit" value="${escape(g.unit)}" placeholder="minutes" maxlength="16" required pattern=".*\\S.*"></label></div>
  <fieldset><legend>Repeat on</legend><div class="week">${weekdays.map((d,i)=>`<label><input type="checkbox" name="days" value="${i}" ${g.days.includes(i)?'checked':''}><span>${d}</span></label>`).join('')}</div></fieldset>
  <label>ego’s finish time<input type="time" required name="time" value="${g.time}"></label>
  <p>${existing?'Edits apply from tomorrow. Today’s schedule and past scores stay intact.':'Starts today. If the time has passed on a scheduled day, ego scores right away.'}</p>
  <button class="primary" type="submit">${existing?'Save changes':'Add goal'} ${icon(ArrowRight)}</button></form>
  ${existing?`<button class="danger" data-action="retire">${g.start>now.day?'Cancel scheduled goal':'End goal after today'}</button>`:''}`)
}
export function logging(g: Goal,n:number): string {
  return sheet('Log progress',`<div class="rowbody summary">${tile(g.kind)}<div><h3>${nameOf(g)}</h3><p>Today’s target · ${target(g)}</p></div></div>
    <form id="log"><label>Total today (${escape(g.unit)})</label><div class="step">
    <button type="button" class="circle" data-action="less" aria-label="Decrease">${icon(Minus)}</button>
    <input type="number" aria-label="Total today" name="n" min="0" max="999999" value="${n||g.amount}" required>
    <button type="button" class="circle" data-action="more" aria-label="Increase">${icon(Plus)}</button></div>
    <button class="primary" type="submit">Save progress ${icon(Check)}</button></form>
    ${n?'<button class="danger" data-action="undo">Remove today’s log</button>':''}`)
}
