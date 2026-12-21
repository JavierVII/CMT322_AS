import { stations } from './route-data.js';
import { esc } from './common.js';

const desktopPositions = Object.fromEntries(stations.map((s,i)=>{
  if(i<7) return [s.id,[180+i*128,590]];
  if(i<11) return [s.id,[1060,510-(i-7)*80]];
  if(i<19) return [s.id,[970-(i-11)*111,200]];
  return [s.id,i===19?[80,370]:i===20?[80,120]:[80,45]];
}));
const mobilePositions = Object.fromEntries(stations.map((s,i)=>[s.id,
  i<10?[65,840-i*78]:i<20?[340,138+(i-10)*78]:i===20?[340,950]:[65,950]
]));

function lines(text,max) {
  const rows=[];
  for(const word of text.split(' ')) {
    if(!rows.length||rows.at(-1).length+word.length+1>max)rows.push(word);
    else rows[rows.length-1]+=' '+word;
  }
  return rows;
}
const pin=(x,y)=>`<path d="M0 0C-2-4-8-10-8-15a8 8 0 1 1 16 0C8-10 2-4 0 0Z" transform="translate(${x} ${y})" fill="#df3729"/><circle cx="${x}" cy="${y-15}" r="2.8" fill="white"/>`;

export function routeDiagram({selected,strings:r,mobile=false,showPlaces=true,paused=false,informationIds=[]}) {
  const positions=mobile?mobilePositions:desktopPositions;
  const island=mobile?'M65 840V138Q65 65 138 65H267Q340 65 340 138V840':'M180 590H948Q1060 590 1060 510V290Q1060 200 970 200H193Q80 200 80 313V370';
  const branch=mobile?'M340 762H475Q540 762 540 827V890Q540 950 480 950H65':'M193 200Q80 200 80 120V45';
  const labels = stations.map((s,i)=>{
    const [x,y]=positions[s.id];
    const [lx,ly,anchor,max] = mobile?[x+34,y-8,'start',17]:i<7?[x,y-52,'middle',18]:i<11?[x+32,y-3,'start',13]:i<19?[x,y+43,'middle',16]:[x+34,y+1,'start',18];
    const name=lines(s.name,max);
    const active=s.id===selected;
    return `<g class="route-station ${s.provisional?'is-provisional':''} ${s.id==='S19'?'is-interchange':''}" id="station-${mobile?'m':'d'}-${s.id}" data-station="${s.id}" role="button" tabindex="0" aria-pressed="${active}" aria-label="${esc(s.id+' '+s.name+(s.provisional?' · '+r.provisional:''))}" style="--station-order:${i}">
      <circle class="station-hit" cx="${x}" cy="${y}" r="${mobile?35:28}"/><circle class="station-ring" cx="${x}" cy="${y}" r="${mobile?22:21}"/><circle class="station-core" cx="${x}" cy="${y}" r="${mobile?17:16}"/>
      <circle class="station-information" data-information="${s.id}" cx="${x+19}" cy="${y-19}" r="6" aria-hidden="true" style="display:${informationIds.includes(s.id)?'':'none'}"/>
      <text class="station-code" x="${x}" y="${y+5}" text-anchor="middle">${s.id}</text>
      <text class="station-name" x="${lx}" y="${ly}" text-anchor="${anchor}">${name.map((l,j)=>`<tspan x="${lx}" dy="${j?mobile?25:17:0}">${esc(l)}</tspan>`).join('')}</text>
    </g>`;
  }).join('');
  const pois=!mobile?`<g class="schematic-places" aria-hidden="true" style="display:${showPlaces?'inline':'none'}">
    <path d="M255 45H390M80 402V470H250M1060 278H925V325M859 223V300H790M1060 510H945V460M692 566V490H525"/>
    ${pin(395,53)}<text x="410" y="43">KTM Butterworth · Ferry Terminal</text>
    ${pin(255,478)}<text x="272" y="469">KOMTAR · George Town</text>
    ${pin(920,333)}<text x="900" y="324" text-anchor="end">Sungai Nibong Bus Terminal</text>
    ${pin(784,308)}<text x="768" y="299" text-anchor="end">USM</text>
    ${pin(940,468)}<text x="924" y="459" text-anchor="end">SPICE Arena</text>
    ${pin(520,498)}<text x="503" y="489" text-anchor="end">Bayan Lepas FIZ</text>
  </g>`:'';
  return `<svg class="route-schematic ${mobile?'route-schematic-mobile':'route-schematic-desktop'} ${paused?'route-paused':''}" viewBox="0 0 ${mobile?'600 1030':'1200 680'}" role="group" aria-label="${esc(r.routeLabel)}">
    <g class="route-track"><path d="${island}"/><path d="${branch}"/></g>
    <g class="route-trace"><path d="${island}" pathLength="1"/><path d="${branch}" pathLength="1"/></g>
    ${pois}${labels}
  </svg>`;
}
