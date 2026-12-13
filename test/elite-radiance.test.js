import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, enterRoom, isBossRoom, prepareEnemies, eliteEncounter, awardEnemyBounty, ENEMIES } from '../src/run.js';
import { validateRun } from '../src/save.js';
import { practiceBattle, practiceTurn } from '../src/ui/spell-desk.js';
import { spellRadiance, radianceStage, drawRadiance, drawRadiantTrail } from '../src/art/upgrade-vfx.js';
import { withCastGlyph } from '../src/player-cast-vfx.js';
import { parseSpell } from '../src/words.js';

test('elite encounters are repeatable, leave hand RNG alone, exclude bosses and rifts and round-trip', () => {
  const plain = createRun('challenge');
  const hunt = structuredClone(plain);
  hunt.eliteMode = true;
  const traits = new Set();
  for(let room = 0; room < plain.rooms.length; room++) {
    plain.room = hunt.room = room;
    enterRoom(plain);
    enterRoom(hunt);
    assert.deepEqual(plain.player.hand,hunt.player.hand);
    assert.equal(plain.rng,hunt.rng);
    assert.ok(plain.enemies.every(e=>!e.eliteTrait));
    const chosen = hunt.enemies.filter(e=>e.eliteTrait);
    if(isBossRoom(hunt) || hunt.enemies.some(e=>ENEMIES[e.kind].isBoss)) assert.equal(chosen.length,0);
    else {
      assert.equal(chosen.length,1);
      traits.add(chosen[0].eliteTrait);
      const elite = eliteEncounter(hunt);
      assert.equal(chosen[0],hunt.enemies[elite.index]);
      assert.equal(chosen[0].eliteTrait,elite.trait);
    }
    assert.equal(eliteEncounter({...hunt,rift:{type:'card'}}),null);
  }
  assert.equal(traits.size,2);
  const first = createRun('challenge');
  first.eliteMode = true;
  enterRoom(first);
  assert.doesNotThrow(()=>validateRun(structuredClone(first)));
  delete first.enemies.find(e=>e.eliteTrait).eliteTrait;
  assert.throws(()=>validateRun(first));
});

test('elite rewards use normal bounty rules and extra defenses affect the forecast', () => {
  const base = practiceBattle('striker');
  const iron = practiceBattle('striker',null,0,'iron');
  const ward = practiceBattle('striker',null,0,'ward');
  assert.equal(iron.enemies[0].armor,base.enemies[0].armor+1);
  assert.equal(ward.enemies[0].ward,base.enemies[0].ward+1);
  const cast = trial=>practiceTurn(trial,['shot','fire']);
  assert.ok(cast(base).summary.damage>cast(iron).summary.damage);
  assert.equal(cast(ward).summary.damage,0);
  for(const turn of [2,3,4]) {
    ward.turn=turn;
    prepareEnemies(ward);
    assert.equal(ward.enemies[0].ward,turn===4 ? 1 : 0);
  }
  for(const revisit of [false,true]){
    const summary={revisit,expGain:0,goldGain:0,levelUps:[]};
    awardEnemyBounty(iron,iron.enemies[0],summary);
    assert.equal(summary.goldGain,Math.max(1,Math.floor(ENEMIES.striker.gold*1.5*(revisit ? .2 : 1))));
  }
});

test('radiance stages follow word upgrades, equipped weapon and reduced motion without mutating events', () => {
  const trial=practiceBattle('');
  const ids=['shot','fire'];
  const parsed=parseSpell(ids);
  const events=practiceTurn(trial,ids).events;
  const original=structuredClone(events);
  assert.equal(spellRadiance(trial,ids),0);
  trial.player.cardUpgrades={fire:7};
  assert.equal(spellRadiance(trial,ids),7);
  trial.player.gearInventory=[{id:'staff_apprentice_oak',refine:5}];
  trial.player.equippedGear.weapon='staff_apprentice_oak';
  assert.equal(spellRadiance(trial,ids),10);
  assert.deepEqual([0,1,4,7,9,10].map(radianceStage),[0,1,2,3,4,5]);
  assert.equal(withCastGlyph(events,parsed,true,10),events);
  const glyph=withCastGlyph(events,parsed,false,10).find(e=>e.castGlyph).castGlyph;
  assert.equal(glyph.radiance,10);
  assert.deepEqual(events,original);
  const counts=[0,1,4,7,9,10].map(radiance=>{
    let count=0;
    const ctx={save(){},restore(){},fillRect(x,y){assert.ok(Number.isFinite(x+y));count++;}};
    drawRadiance(ctx,{...glyph,radiance},.8,.65,200,120);
    drawRadiantTrail(ctx,{...glyph,radiance},.5,76,120,200,120,true);
    return count;
  });
  assert.equal(counts[0],0);
  assert.equal(new Set(counts).size,6);
});
