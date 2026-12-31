import { Match } from '../../../src/core/Match';
import { makeLoadout } from '../../../src/core/loadout';
import { Animator, type AnimState } from '../../../src/render/animation';
const idle = () => ({ left: false, right: false, block: false, pressed: [] as any[] });
const mk = (a: any='sword', s: any='knuckles') => { const m = new Match(makeLoadout(a,s), makeLoadout('twohand','none'), 1, {competitive:true}); m.fighters.forEach(f=>f.autoOn=false); return m; };

// A: walk / jump during an auto swing
for (const [cls, sub] of [['sword','knuckles'],['katana','daggers'],['twohand','none'],['halberd','arrows'],['mage','arrows'],['marksman','arrows'],['sword','dualsword']] as const) {
  const m = mk(cls, sub); const f = m.fighters[0];
  m.step([{...idle(), pressed:['auto']}, idle()]);
  const an = new Animator(cls); let x = f.x, moving = 0, frozen = 0, prev: any;
  for (let i = 0; i < 40; i++) {
    m.step([{...idle(), right: true}, idle()]);
    const moved = f.x - x; x = f.x;
    if (f.autoSwing > 0 && moved > 0) {
      const { pose } = an.update({ cls, moved, grounded: f.grounded, vy: f.vy, attack: null, autoSwing: f.autoSwing, autoLength: (sub==='dualsword'?24:12)+(f.def.autoWindup??0), autoWindup: f.def.autoWindup, blocking:false, dodging:false, reaction:null, dead:false, dual: sub==='dualsword', height:1 } as AnimState, 1);
      moving++; if (prev && Math.abs(pose.thighF-prev.thighF) < 0.05) frozen++; prev = {...pose};
    }
  }
  console.log('A walk-during-auto', cls, sub, {movingSwingFrames: moving, legsNearlyStill: frozen});
}
// C: KO while airborne
{ const m = mk(); const [a,b] = m.fighters; a.x = 500; b.x = 560; a.hp = 1;
  m.step([{...idle(), pressed:['jump']}, idle()]); for (let i=0;i<8;i++) m.step([idle(),idle()]);
  m.step([idle(), {...idle(), pressed:['auto']}]);
  for (let i=0;i<80;i++) m.step([idle(),idle()]);
  console.log('C airborne KO', {winner: m.winner, hp: a.hp, y: a.y, grounded: a.grounded}); }
// D: skill used mid-air
{ const m = mk(); const f = m.fighters[0]; m.step([{...idle(), pressed:['jump']}, idle()]); for (let i=0;i<6;i++) m.step([idle(),idle()]);
  m.step([{...idle(), pressed:['skill']}, idle()]); console.log('D air skill', {action: f.action?.def.id, grounded: f.grounded, y: f.y}); }
