import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

function render(calendar, dark=false) {
  const pending = !calendar;
  const weeks = calendar?.weeks ?? Array.from({length:53},()=>({contributionDays:Array.from({length:7},(_,weekday)=>({weekday,contributionLevel:"NONE"}))}));
  const levels = ["NONE","FIRST_QUARTILE","SECOND_QUARTILE","THIRD_QUARTILE","FOURTH_QUARTILE"];
  const palette = dark?["#161b22","#0e4429","#006d32","#26a641","#39d353"]:["#ebedf0","#9be9a8","#40c463","#30a14e","#216e39"];
  const textColor=dark?"#e6edf3":"#1f2328", muted=dark?"#9198a1":"#59636e", gold=dark?"#e8bd68":"#a56d16";
  const w=weeks.length, step=15, ox=28, oy=48, width=ox*2+w*step, height=179;
  const cells=weeks.map((week,i)=>week.contributionDays.map(d=>{
    const level=levels.indexOf(d.contributionLevel);
    if(level<0||!Number.isInteger(d.weekday)||d.weekday<0||d.weekday>6) throw new Error("Invalid calendar day");
    const label=pending?"":`<title>${d.date}: ${d.contributionCount} contributions</title>`;
    return `<rect x="${ox+i*step}" y="${oy+d.weekday*step}" width="12" height="12" rx="2" fill="${palette[level]}">${label}</rect>`;
  }).join("")).join("\n");
  const end=ox+(w-3)*step+6, start=ox+36;
  const x=f=>Math.round(start+(end-start)*f);
  const home=[start,oy+65], away=[end,oy+65];
  // Coordinates represent the feet of each sprite, using the contribution grid as pasture.
  const path=[home,[x(.11),oy+65],[x(.11),oy+35],[x(.31),oy+35],[x(.31),oy+80],[x(.52),oy+80],[x(.52),oy+50],[x(.73),oy+50],[x(.73),oy+95],[x(.91),oy+95],[x(.91),oy+65],away];
  const trail="M"+path.map(p=>p.join(" ")).join(" L");
  const duration=22;
  const times=(points)=>points.map(([t])=>Number((t/duration).toFixed(6))).join(";");
  const motion=(points)=>`<animateTransform attributeName="transform" type="translate" dur="${duration}s" repeatCount="indefinite" calcMode="linear" keyTimes="${times(points)}" values="${points.map(([,p])=>p.join(" ")).join(";")}"/>`;
  const state=(points)=>`<animate attributeName="opacity" dur="${duration}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${times(points)}" values="${points.map(([,o])=>o).join(";")}"/>`;
  const walk=(pts,t0,t1)=>{let lengths=[0];for(let i=1;i<pts.length;i++) lengths.push(lengths[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return pts.map((p,i)=>[t0+(t1-t0)*lengths[i]/lengths.at(-1),p]);};
  const sheep=(size=1)=>`<g transform="scale(${size})" shape-rendering="crispEdges"><path fill="#55463b" d="M-9 -5h3v5h-3zM5 -5h3v5H5z"/><path fill="#fff4df" stroke="#c4b99f" stroke-width="1" d="M-10 -15h4v-2h11v2h4v10h-4v2H-7v-2h-4v-8h1z"/><path fill="#9a8065" d="M7 -13h6v2h2v6H7zM8 -15h3v3H8z"/><path fill="#292420" d="M11 -10h2v2h-2z"/></g>`;
  const pastor=`<g shape-rendering="crispEdges"><path fill="#79543c" d="M-6 -26h11v3h3v9H-7v-8h1z"/><path fill="#ddb48a" d="M-4 -23h9v8h-9z"/><path fill="#5b3d2c" d="M1 -21h2v2H1zM-3 -17h8v3h-8z"/><path fill="#f3e4c7" stroke="#a58e69" d="M-5 -14H5L9 -2H-9Z"/><path fill="#a67a42" d="M-4 -14h4l7 12H3z"/><path fill="#785740" d="M-6 -2h4v3h-4zM3 -2h4v3H3z"/><path fill="#c99861" d="M7 -12h5v3H7z"/><path fill="none" stroke="${gold}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M13 0v-25q0-5-4-5t-4 4"/></g>`;
  const shepherdMotion=[[0,home],[3,home],...walk(path,3.01,12),[13.5,away],...walk([...path].reverse(),13.51,20.2),[22,home]];
  const sheepMotion=[[0,[home[0]+14,home[1]-8]],...walk([[home[0]+14,home[1]-8],[x(.3),oy+20],[x(.65),oy+22],[away[0]+13,away[1]-2]],.05,3),[13.5,[away[0]+13,away[1]-2]],[20.2,[home[0]+14,home[1]-8]],[22,[home[0]+14,home[1]-8]]];
  const pathLen=path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-path[i][0],p[1]-path[i][1]),0);
  const total=pending?"Calendar sync pending":`${calendar.totalContributions.toLocaleString("en-US")} contributions in the last year`;
  const fixedFlock=[[-17,-18],[-19,13],[2,20]].map(([dx,dy])=>`<g transform="translate(${home[0]+dx} ${home[1]+dy})">${sheep(.64)}</g>`).join("");
  const keyTimes=times([[0],[3],[12],[20.2],[22]]);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
<title id="title">The Lost Sheep — ${total}</title>
<desc id="desc">Luke 15:4–7. A sheep wanders away, the shepherd searches across the contribution calendar, finds it and carries it home. Contributions remain unchanged.${pending?" Neutral preview until the first calendar sync.":""}</desc>
<style>@media(prefers-reduced-motion:reduce){.animated{display:none}.still{display:inline}} .still{display:none} @media(prefers-reduced-motion:reduce){.still{display:inline}}</style>
<text x="${ox}" y="19" fill="${textColor}" font-family="system-ui,sans-serif" font-size="13" font-weight="600">The Lost Sheep</text>
<text x="${ox}" y="36" fill="${muted}" font-family="system-ui,sans-serif" font-size="11">${total}</text>
${cells}
${fixedFlock}
<g class="animated">
<path d="${trail}" fill="none" stroke="${gold}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${pathLen} ${pathLen}" stroke-dashoffset="${pathLen}" opacity="0">
<animate attributeName="stroke-dashoffset" dur="${duration}s" repeatCount="indefinite" keyTimes="${keyTimes}" values="${pathLen};${pathLen};0;0;${pathLen}"/>
<animate attributeName="opacity" dur="${duration}s" repeatCount="indefinite" keyTimes="0;.136364;.545455;.918182;1" values="0;0;.65;.55;0"/>
</path>
<g transform="translate(${home.join(" ")})">${motion(shepherdMotion)}${pastor}
<g opacity="0" transform="translate(0 -25)">${state([[0,0],[13.5,1],[20.2,0],[22,0]])}${sheep(.72)}</g>
</g>
<g opacity="1" transform="translate(${home[0]+14} ${home[1]-8})">${state([[0,1],[13.5,0],[20.2,1],[22,1]])}${motion(sheepMotion)}${sheep(.8)}</g>
</g>
<g class="still" transform="translate(${home.join(" ")})">${pastor}<g transform="translate(0 -25)">${sheep(.72)}</g></g>
<text x="${ox}" y="169" fill="${muted}" font-family="system-ui,sans-serif" font-size="10">Luke 15:4–7</text>
<g transform="translate(${width-ox-111} 159)"><text y="9" fill="${muted}" font-family="system-ui,sans-serif" font-size="10">Less</text>${palette.map((color,i)=>`<rect x="${25+i*13}" y="0" width="10" height="10" rx="2" fill="${color}"/>`).join("")}<text x="92" y="9" fill="${muted}" font-family="system-ui,sans-serif" font-size="10">More</text></g>
</svg>\n`;
}

const query = `query ($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionCount contributionLevel } } } } } }`;

if (process.argv.includes("--test")) {
  const fixture = {totalContributions: 5,weeks: Array.from({length:53}, (_,i)=>({contributionDays:Array.from({length:7}, (_,weekday)=>({date:"2026-01-01",weekday,contributionCount:i===0&&weekday===0?5:0,contributionLevel:i===0&&weekday===0?"FOURTH_QUARTILE":"NONE"}))}))};
  for (const dark of [false,true]) {
    const svg=render(fixture,dark);
    assert(svg.includes("5 contributions in the last year"));
    assert.equal((svg.match(/<rect x="\d+" y="\d+" width="12"/g)||[]).length,371);
    assert(svg.includes("animateTransform"));
    assert(svg.includes("prefers-reduced-motion"));
  }
  console.log("Renderer tests passed");
} else {
  const login=process.env.GITHUB_REPOSITORY_OWNER;
  const token=process.env.GITHUB_TOKEN;
  if(!login||!token) throw new Error("GITHUB_REPOSITORY_OWNER and GITHUB_TOKEN are required");
  const response=await fetch("https://api.github.com/graphql",{method:"POST",headers:{authorization:`Bearer ${token}`,"content-type":"application/json","user-agent":"lost-sheep-calendar"},body:JSON.stringify({query,variables:{login}}),signal:AbortSignal.timeout(30000)});
  if(!response.ok) throw new Error(`GitHub GraphQL HTTP ${response.status}`);
  const result=await response.json();
  if(result.errors?.length) throw new Error(result.errors.map(e=>e.message).join("; "));
  const calendar=result.data?.user?.contributionsCollection?.contributionCalendar;
  if(!calendar || !Number.isInteger(calendar.totalContributions) || calendar.weeks.length<50 || calendar.weeks.length>54) throw new Error("Invalid contribution calendar");
  await mkdir("assets",{recursive:true});
  await Promise.all([writeFile("assets/lost-sheep-light.svg",render(calendar,false)),writeFile("assets/lost-sheep-dark.svg",render(calendar,true))]);
  console.log(`Rendered ${calendar.totalContributions} contributions`);
}
