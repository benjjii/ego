import {pose} from './reading.ts'

/** Show a short replay of a finished goal without changing real scores or log times. */
export function replay():void {
  const scene=document.querySelector<SVGSVGElement>('.scene')
  const bubble=document.querySelector<HTMLElement>('.bubble')
  const button=document.querySelector<HTMLButtonElement>('.replay')
  if(!scene || !button || !bubble || button.disabled) return
  const target=Number(button.dataset.target)
  const message=bubble.textContent!
  const start=performance.now()
  button.disabled=true
  let previous=-1
  function frame(timestamp:number):void{
    if(!scene?.isConnected || !bubble || !button) return
    const t=(timestamp-start)/1000
    if(t-previous<1/32) {
      requestAnimationFrame(frame)
      return
    }
    previous=t
    const reading=t>=2.43 && t<7.92
    const n=Math.floor(target*Math.min(1,(t-2.43)/5.49))
    const frameTime=target || t<2.32 ? t : t+5.69
    scene.innerHTML=pose(Math.min(10.8,frameTime))
    bubble.hidden=t<.58
    bubble.classList.toggle('reading',reading && !!target)
    if(reading && target){
      bubble.innerHTML='<span>Reading replay</span>'+n+' / '+target+' pages<div><i style="width:'+n/target*100+'%"></i></div>'
    }else bubble.textContent=t<2.32?'Oh, you’re here.':message
    if(frameTime<10.8) requestAnimationFrame(frame)
    else button.disabled=false
  }
  requestAnimationFrame(frame)
}
