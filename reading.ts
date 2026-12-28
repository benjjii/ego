type Keys = readonly (readonly [number, number])[]
const ease = (x:number):number => x*x*(3-2*x)
const tween = (t:number, keys:Keys):number=>{
  const index = keys.findIndex(([time])=>time>=t)
  if(index<0) return keys.at(-1)![1]
  if(index===0) return keys[0]![1]
  const [a,x] = keys[index-1]!
  const [b,y] = keys[index]!
  return x+(y-x)*ease((t-a)/(b-a))
}
const blink = (t:number):number=>Math.max(.045,Math.min(1,...[.85,2.42,4.78,7.47,9.86].map(n=>Math.abs(n-t)*11)))
const flash = (t:number,at:number):number=>t<at||t>at+.62?0:Math.sin(Math.PI*(t-at)/.62)
const face = (t:number,focus:number):string=>{
 const open=blink(t)
 const wink=open*(1-.96*flash(t,8.44)**7)
 const scan=(t*1.62)%1
 const gaze=focus*(tween(scan,[[0,-14],[.77,34],[1,-14]])) + tween(t,[[0,-22],[.88,-22],[.99,2],[1.93,2],[2.19,0],[7.6,0],[7.75,-13],[8.03,-13],[8.14,3]])
 const slope=focus*28
 const smile=1-focus*.57
 const flick=7*Math.sin(5*t)+27*flash(t,.22)-24*flash(t,1.98)+24*flash(t,7.56)
 return `<g>
 <path d="M442 517Q400 505 380 467Q321 448 351 372Q322 315 358 291Q310 306 274 245Q302 282 349 250Q320 248 319 269Q364 158 461 158Q416 145 426 85Q535 169 638 58Q713 -1 807 60Q918 115 879 10Q971 70 878 121Q968 253 1041 148Q1022 240 925 256Q993 ${349+flick} 1052 ${286+flick}Q1000 368 912 362Q941 405 888 443Q889 465 828 488Q802 530 763 538Q696 612 618 618Q519 622 442 517Z"/>
 <path fill="white" d="M328 256Q381 162 474 160Q392 178 328 256M337 302Q355 246 402 231Q362 258 337 302M506 230Q498 135 583 97Q516 139 506 230M528 249Q508 206 559 132Q524 209 528 249M656 63Q708 35 755 61Q853 109 890 84Q864 112 783 84L843 128L734 78L763 81Q707 46 656 63M678 152Q699 221 773 246Q714 216 678 152M703 166Q747 226 806 229Q753 212 703 166M773 165L923 209L876 167Q968 223 1012 189Q960 231 772 210L826 209L788 199L849 205ZM898 273Q982 ${328+flick} 1020 ${302+flick}Q974 ${338+flick} 898 273M773 305Q812 376 901 392Q824 368 773 305M807 359Q858 410 836 454Q848 420 807 359M696 305Q735 348 699 408Q719 351 696 305M560 231Q553 295 577 334Q526 301 560 231M351 428C333 368 409 329 425 386C404 353 352 366 351 428M385 356Q372 329 400 294Q384 337 385 356"/>
 <g transform="translate(0 ${slope})">
 <g transform="translate(0 389) scale(1 ${open}) translate(0 -389)">
 <path fill="white" d="M482 305Q539 326 635 420C553 458 476 410 496 327L533 351Z"/>
 <clipPath id="left"><path d="M490 323L630 420Q469 474 490 323Z"/></clipPath>
 <ellipse clip-path="url(#left)" cx="${547+gaze}" cy="${357+focus*34}" rx="21" ry="39" transform="rotate(8 547 357)"/>
 </g>
 <g transform="translate(0 451) scale(1 ${wink}) translate(0 -451)">
 <path fill="white" d="M667 446L813 425L764 441L790 441Q773 501 717 491Q684 484 678 446Z"/>
 <clipPath id="right"><path d="M678 446L780 433V491H681Z"/></clipPath>
 <ellipse clip-path="url(#right)" cx="${703+gaze*.8}" cy="${434+focus*24}" rx="16" ry="30"/>
 </g></g>
 <path fill="white" d="M766 508Q781 489 798 508Q780 500 766 508"/>
 <g transform="translate(608 ${505+focus*26}) rotate(24) scale(${smile} ${smile}) rotate(-24) translate(-608 -505)"><path fill="white" d="M515 447Q553 504 662 535L657 555L675 539L704 544Q593 622 515 447"/></g></g>`
}
const shirt=`<path d="M-89 145C-100 107 -98 52 -65 29Q-54 21 -24 21L-17 -28H15L19 25C74 28 88 59 96 133Z"/>
<path fill="none" stroke="white" stroke-linecap="round" stroke-width="2" d="M-91 86Q-86 14 -28 26Q-2 49 23 33Q29 28 21 26M38 31Q71 32 86 77M-31 66L-43 46M-22 24L-16 5M12 11L16 29"/>`
function folded(t:number):string{
 const y=tween(t,[[0,4],[2,4],[2.6,104],[7.5,104],[8.04,-3],[8.25,3]])
 return `<g transform="translate(0 ${y})" stroke="white" stroke-width="2" stroke-linecap="round">
 <path d="M-83 95Q-53 61 -37 72Q-50 60 -35 55Q-21 50 -15 58L-8 77Q29 83 56 75Q66 55 76 65Q92 64 90 87Q107 118 76 123L-56 129Z"/>
 <path d="M-76 109Q-48 78 -24 74Q-15 71 -8 80M-40 66Q-22 56 -12 68M-35 72Q-19 64 -11 74M-44 90L-28 110Q-13 120 50 91Q82 76 90 103M54 76Q70 71 71 85M30 104Q80 123 90 112" fill="none"/></g>`
}
function book(t:number):string{
 const rise=tween(t,[[2.05,140],[2.72,-5],[2.98,1],[7.29,1],[7.54,-5],[8.02,150]])
 const turn=(t-2.96)%1.04
 const p=t<2.96||t>7.53?0:tween(turn,[[.15,0],[.78,1]])
 const height=Math.sin(Math.PI*p)
 const x=63*Math.cos(p*Math.PI)
 const wave=2*Math.sin(t*5)
 return `<g transform="translate(3 ${39+rise+wave}) rotate(${-3+wave*.8})">
 <path d="M-89 92L-78 32L-48 27L-37 102M87 89L74 25L42 32L32 92" stroke="white" stroke-width="2"/>
 <path fill="#f8f3ff" stroke="#372543" stroke-width="1.4" d="M-69 -14Q-49 -14 -7 0L0 6Q26 -13 68 -13L61 51L0 71L-57 50Z"/>
 <path fill="#d4c8eb" d="M-62 -10L-1 12L61 -8L0 17Z"/>
 <path fill="#fcfaff" stroke="#9e8bb0" stroke-width=".8" d="M0 8Q${x*.55-17*height} ${-5-39*height} ${x} ${-13-24*height}L${x*.91} 45L0 69Z"/>
 <path fill="#9661df" stroke="#21142f" stroke-width="2.2" d="M-74 -9L-5 8Q0 6 5 8L74 -9L62 56L5 75H-5L-62 56Z"/>
 <path fill="#6333a4" d="M-4 9L-4 74H5L6 9Z"/>
 <path d="M-60 7L-24 16M-57 13L-38 18" stroke="#dac6ff" stroke-width="2"/>
 <path fill="#ffe2ad" d="M36 10L40 21L50 22L40 29L36 42L32 30L21 29L32 22Z"/>
 <path fill="#ff6d3a" d="M-29 -5L-21 -3L-16 25L-22 20L-26 21Z"/>
 ${[-1,1].map(side=>`<g transform="scale(${side} 1) translate(0 ${side===1?-height*15:0})" stroke="#fff" stroke-linecap="round" stroke-width="1.8"><path d="M80 50Q83 28 64 23Q52 18 50 24Q49 27 53 30Q45 31 50 37Q45 39 51 44Q50 50 66 54"/><path d="M51 30L64 34M50 37L62 41M51 44L60 47"/></g>`).join('')}</g>`
}
export function pose(t:number):string{
 const at=(keys:Keys):number=>tween(t,keys)
 const focus=at([[2.18,0],[2.68,1],[5.1,1],[5.34,0],[5.75,0],[5.95,1],[7.3,1],[7.69,0]])
 const x=at([[0,516],[.57,312],[.8,321],[1.92,321],[2.1,348],[2.56,262],[2.84,273],[11,273],[11.6,509]])
 const y=at([[0,164],[.57,117],[.86,124],[1.98,124],[2.21,144],[2.57,116],[2.86,123],[7.4,123],[7.8,116],[8.09,122],[11,122],[11.6,167]])+Math.sin(4*t)*1.55
 const angle=at([[0,-55],[.62,-45],[1,-41],[1.89,-41],[2.22,-51],[2.6,2],[2.91,-5],[7.47,-5],[7.78,-12],[8.17,-6],[11,-6],[11.55,-53]])+focus*(4+Math.sin(t*4)*4)
 const torso=at([[2.08,-50],[2.62,0],[11,0],[11.6,-50]])
 return `<g transform="translate(${x} ${y})" fill="#030305">
 <g transform="rotate(${torso})">${shirt}${folded(t)}</g>
 <g transform="translate(${-5*focus} ${5*focus}) rotate(${angle}) scale(.187) translate(-577 -568)">${face(t,focus)}</g>
 ${t>2.05&&t<8.02?book(t):''}</g>`
}
