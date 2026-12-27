import test from 'node:test';
import assert from 'node:assert/strict';
import {Triangle} from 'three';
import {boat} from '../src/paper.mjs';

test('all six sail corners touch the rigging on the assembled model',()=>{
  const craft=boat();
  const position=craft.geometry.getAttribute('position');
  const cloth=new Map(),rigging=[];
  // Work in the final mesh, after the separate sail and hull rotations.
  // Each sail has three broad triangular panels and a shared interior fold.
  for(let i=0;i<position.count;i+=3){
    const t=new Triangle().setFromAttributeAndIndices(position,i,i+1,i+2);
    const vertices=[t.a,t.b,t.c];
    if(vertices.every(p=>p.y>.31)&&t.getArea()>.04){
      for(const p of vertices){
        const id=p.toArray().join(',');
        const item=cloth.get(id)??{p,count:0};
        item.count++;
        cloth.set(id,item);
      }
    }else rigging.push(...vertices);
  }
  const corners=[...cloth.values()].filter(v=>v.count===2);
  assert.equal(corners.length,6);
  // The cap centre of each lashing must land on its corner, within float precision.
  for(const {p} of corners)assert.ok(rigging.some(q=>p.distanceToSquared(q)<1e-12),
    'No lashing at '+p.toArray().join(', '));
  craft.geometry.dispose();
  craft.material.dispose();
});
