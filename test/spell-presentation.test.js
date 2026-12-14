import test from 'node:test';
import assert from 'node:assert/strict';
import { coverage, drawWellLip, drawPulse, envelope } from '../src/spell-presentation.js';

test('spell size separates tiers after release and brightness peaks at contact',()=>{
  for (const form of ['beam','shot','spear','wave','storm','axe','chakram']) {
    const sample=(flags,t)=>envelope({form,...flags},t,.65);
    const sizes=[{},{large:true},{grand:true}].map(flags=>sample(flags,.65).size);
    assert.ok(sizes[0]<sizes[1] && sizes[1]<sizes[2]);
    assert.ok(sample({grand:true},.22).size<=1.25);
    assert.ok(sample({},.65).opacity>sample({},.25).opacity);
    assert.ok(sample({},.65).opacity>sample({},.9).opacity);
    assert.equal(sample({lightPenalty:true},.65).size,.72);
  }
});

test('coverage keeps a clear caster lane, preserves opaque cores and limits edge levels',()=>{
  assert.equal(coverage(255,55),0);
  assert.equal(coverage(255,75),255);
  const values=Array.from({length:256},(_,a)=>coverage(a,90));
  assert.equal(new Set(values).size,16);
  assert.deepEqual(values,[...values].sort((a,b)=>a-b));
});

test('well foreground stays near the floor and impact sparks use whole cells',()=>{
  const calls=[];
  const g={save(){},restore(){},globalAlpha:1,fillRect(...rect){calls.push(rect)}};
  drawWellLip(g,230,{grand:true},.5,1);
  assert.ok(calls.length>60 && calls.every(([,y])=>y>=136 && y<=151));
  calls.length=0;
  drawPulse(g,201.4,116.3,2,.3,'#ffffff');
  assert.equal(calls.length,60);
  assert.ok(calls.flat().every(Number.isInteger));
});
