import { Match } from '../../../src/core/Match';
import { makeLoadout } from '../../../src/core/loadout';
import { Animator } from '../../../src/render/animation';
const idle = () => ({ left: false, right: false, block: false, pressed: [] as any[] });
const legs=(p:any)=>['thighF','kneeF','thighB','kneeB'].map(k=>p[k].toFixed(2)).join(',');
for (const cls of ['sword','twohand','halberd','marksman'] as const) {
  const run=(air:boolean)=>{const an=new Animator(cls);let out;for(let i=0;i<8;i++)out=an.update({cls,moved:0,grounded:!air,vy:-3,attack:null,autoSwing:12-i,autoLength:12,blocking:false,dodging:false,reaction:null,dead:false,height:1} as any,1);return legs(out!.pose)};
  console.log('auto legs',cls,'ground',run(false),'air',run(true));
}
// Smite followed by an automatic follow-up
const lo=makeLoadout('sword','dualsword');
lo.combos=[{id:1,enabled:true,slots:[{skill:'trigger_slash',tag:'none'},{skill:'spinning_slash',tag:'smite'},{skill:'arcane_cross',tag:'none'}]}];
for (const press of [false,true]) {
  const m=new Match(lo,makeLoadout('twohand','none'),1,{competitive:false,dummy:{infiniteHealth:true}});const f=m.fighters[0];f.autoOn=false;f.x=500;m.fighters[1].x=580;f.mp=999;
  const seen:string[]=[];
  for(let i=0;i<400;i++){const fr=idle() as any; if(i===0)fr.pressed=['skill']; if(press&&f.action?.def.id==='spinning_slash'&&f.action.frame>=12&&f.action.frame<20)fr.right=true; m.step([fr,idle()]); const a=f.action; if(a){const s=a.def.id+' x'+a.mods.damage; if(seen[seen.length-1]!==s)seen.push(s);} }
  console.log('follow-up pressed',press,seen);
}
