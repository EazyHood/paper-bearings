import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tau=Math.PI*2;
const pi=Math.PI, sin=Math.sin, cos=Math.cos;
const ink=0x123548,cream=0xfff0cb, rope=0xd3aa68, red=0xe7432f, tin=0x28506a, white=0xfffae6, brass=0xe1a54a;
const group=(root,x=0,y=0,z=0)=>{
  const g=new T.Group();g.position.set(x,y,z);if(root)root.add(g);return g;
};
export function random(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
function put(parent,geo,color,x,y,z){
  const o=new T.Object3D();
  o.userData.tint=color; o.userData.geo=geo;
  o.position.set(x,y,z);parent.add(o);
  return o;
}
function surface(){
  const p=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91,metalness:.008});
  // Fine, fixed flecks in object space rather than a screen overlay.
  p.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 paperPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npaperPoint = position;');
    shader.fragmentShader='varying vec3 paperPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\nvec3 grain = fract(floor(paperPoint*193.0)*vec3(.1031,.1030,.0973)); grain += dot(grain, grain.yzx+33.33); float speckle=fract((grain.x+grain.y)*grain.z); diffuseColor.rgb *= 1.0 + (speckle - .5)*.062;');
  };
  return p;
}
function cut(root){
  root.updateMatrixWorld(true);
  let parts=[];
  root.traverse(o=>{
    let src=o.userData.geo;
    if(!src)return;
    const g=src.index?src.toNonIndexed():src.clone();
    src.dispose();
    if(!g.getAttribute('normal'))g.computeVertexNormals();
    g.applyMatrix4(o.matrixWorld);
    for(const att of Object.keys(g.attributes))if(!['position','normal'].includes(att))g.deleteAttribute(att);
    const color=new T.Color(o.userData.tint),count=g.attributes.position.count;
    const c=new Float32Array(count*3);
    for(let i=0;i<count;i++)color.toArray(c,i*3);
    g.setAttribute('color',new T.BufferAttribute(c,3));
    g.clearGroups();
    parts.push(g);
  });
  const g=mergeGeometries(parts,false);
  parts.forEach(p=>p.dispose());
  const mesh=new T.Mesh(g,surface());mesh.castShadow=true;mesh.receiveShadow=true;
  return mesh;
}
function board(g,c,x,y,z,w,h,d,b=0){
  const geo=b?new RoundedBoxGeometry(w,h,d,1,Math.min(b,w*.48,h*.48,d*.48)):new T.BoxGeometry(w,h,d);
  return put(g,geo,c,x,y,z);
}
function drum(g,c,x,y,z,r,h,R=r,n=32){
  return put(g,new T.CylinderGeometry(R,r,h,n),c,x,y,z);
}
function plate(g,c,x,y,z,pts,h,b=.016){
  const s=new T.Shape();
  pts.forEach(([u,v],i)=>i?s.lineTo(u,-v):s.moveTo(u,-v));s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth:h,bevelThickness:b,bevelSize:b,bevelSegments:2,bevelEnabled:b>0,steps:1});
  geo.rotateX(-pi/2);
  return put(g,geo,c,x,y,z);
}
function ring(g,c,x,y,z,r,w,n=32){
  return put(g,new T.TorusGeometry(r,w,7,n).rotateX(pi/2),c,x,y,z);
}
function bead(g,c,x,y,z,r,sy=1,sx=1){
  const ob=put(g,new T.IcosahedronGeometry(r,1),c,x,y,z);
  ob.scale.set(sx,sy,1);
  return ob;
}
function rod(g,c,start,end,w,n=8){
  const a=new T.Vector3(...start),b=new T.Vector3(...end),m=a.clone().lerp(b,.5);
  const ob=drum(g,c,m.x,m.y,m.z,w,a.distanceTo(b),w,n);
  ob.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
  return ob;
}
function strand(g,c,points,w){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return put(g,new T.TubeGeometry(curve,16,w,5),c,0,0,0);
}
function sheet(g,c,vertices){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
  geo.computeVertexNormals();
  return put(g,geo,c,0,0,0);
}
function outline(radius,n,seed){
  const rand=random(seed),v=Array.from({length:n},(_,i)=>{
    const a=(i+(rand()-.5)*.3)*tau/n,r=radius*(.88+.19*rand());
    return [cos(a)*r,sin(a)*r*.88];
  });
  return v;
}
function island(g,kind,seed){
  const rand=random(seed+80);
  const rock=kind===0?[0x9c7455,0xe9b782,0xffdc94]:
    kind===1?[0x596576,0x8d9088,0xffd896]:[0x56685e,0x9b8c61,0x8ba352];
  const radius=kind===2?.84:.81;
  const shape=outline(radius,18,seed);
  const tier=(c,k,y,h)=>plate(g,c,0,y,0,shape.map(([x,z])=>[x*k,z*k]),h,.014);
  tier(0x92d9c9,1.095,.007,.017);
  tier(0xfff7ce,1.048,.033,.027);
  tier(rock[0],.988,.068,.076);
  tier(rock[1],.958,.148,.047);
  tier(rock[2],.93,.2,.033);
  for(let i=0;i<14;i++){
    const a=rand()*tau,r=radius*(.88+rand()*.15),x=r*cos(a),z=.87*r*sin(a);
    if(z>.2&&Math.abs(x)<.33)continue;
    const h=.04+rand()*.11;
    const b=bead(g,[0x644e40,0xbba078,0x736e60,0x8d8175][i%4],x,.132,z,h,1.16,1.37);
    b.rotation.set(rand(),a,rand());
    if(i%2===1)bead(g,0xddd7bf,x*.94,.201,z*.9,h*.47,.58,1.27);
  }
  for(let i=0;i<9;i++){
    const a=rand()*tau,x=cos(a)*.596,z=sin(a)*.464;
    if(z>0&&Math.abs(x)<.3)continue;
    const b=bead(g,kind===2?0x48733f:0x80a55c,x,.242,z,.08+rand()*.043,.8,1.12);b.rotation.y=a;
    for(let j=0;j<3;j++)bead(g,j===1?0x306751:0x518452,x+(j-1)*.062,.278,z+.045,.055,.75+rand(),1);
  }
  return group(g,0,.245,0);
}
function vent(g,c,x,y,z){
  board(g,cream,x,y,z,.134,.171,.019,.004);
  board(g,c,x,y,z+.01,.103,.138,.015);
  board(g,cream,x,y,z+.018,.009,.145,.008);
  board(g,cream,x,y,z+.018,.115,.009,.008);
}
function pier(g,x,z,len,side=1){
  const root=group(g,x,0,z);
  root.rotation.y=side<0?pi:0;
  for(let i=0;i<8;i++)board(root,[0xc4834b,0xe9ae6e,0xbe7545,0xd79560][i%4],0,-.045-i*.009,len*i/8,.338,.039,len/8-.005,.006);
  for(const k of [-1,1]){
    for(let i=0;i<3;i++){
      const y=.12-.047*i,off=len*i*.43;
      drum(root,i===1?0x8c5330:0x744833,.178*k,(y-.24)/2,off,.031,y+.24,.03,10);
      drum(root,0xfad9a2,.178*k,y,off,.024,.012,.024,10);
      if(i<2)strand(root,rope,[[.178*k,y-.032,off],[.195*k,y-.081,off+len*.22],[.178*k,y-.079,off+len*.43]],.0084);
    }
  }
}
function vane(g,x,y,z,r){
  const p=group(g,x,y,z);
  rod(p,ink,[0,0,0],[0,r*1.7,0],.014);
  bead(p,brass,0,r*1.74,0,.028);
  sheet(p,red,[[0,r*1.55,0],[r*.72,r*1.39,.034],[0,r*.94,0],[0,r*.94,0],[r*.72,r*1.39,.034],[r*.66,r*.83,.03]]);
  sheet(p,0xff6f32,[[r*.72,r*1.39,.034],[r*1.4,r*1.02,-.019],[r*.66,r*.83,.03]]);
}
export function light(){
 const g=group(),a=island(g,1,981);a.rotation.y=-.28;
 // Painted masonry, separated by seams and a small cap flashing.
 drum(a,0x746958,0,.037,0,.424,.082,.405,18);
 drum(a,cream,0,.093,0,.386,.057,.371,24);
 for(let i=0;i<5;i++){
   const r=.343-.031*i;
   drum(a,i%2?red:white,0,.12+.225*(i+.5),0,r,.226,r-.031,36);
   if(i===0)ring(a,0xe2d2ad,0,.142,0,.343,.009);
 }
 for(let i=0;i<4;i++){
   const side=group(a);side.rotation.y=i*pi/2;
   const y=i%2?.765:1.09;
   const win=group(side,0,y,.343-(y-.12)*.138);
   win.rotation.x=-.14;vent(win,ink,0,0,0);
   if(i%2===0){
     const door=group(side,0,.279,.327);door.rotation.x=-.13;
     board(door,0x833121,0,0,.009,.152,.313,.046,.019);
     board(door,0x25546a,0,-.009,.034,.118,.279,.014,.006);
     bead(door,brass,.034,-.01,.05,.014);
     board(side,0xac8c69,0,.065,.406,.28,.14,.125,.015);
     board(side,0xe7ceab,0,.036,.51,.33,.09,.106,.009);
   }
 }
 drum(a,ink,0,1.24,0,.231,.09,.35,36);
 drum(a,0x244352,0,1.303,0,.381,.051,.381,36);
 for(let j=0;j<16;j++){
   let t=tau*j/16;
   rod(a,ink,[.34*sin(t),1.31,.34*cos(t)],[.34*sin(t),1.493,.34*cos(t)],.012);
 }
 ring(a,ink,0,1.488,0,.344,.017);ring(a,0x29475b,0,1.392,0,.344,.008);
 drum(a,red,0,1.381,0,.207,.117,.201,16);
 drum(a,0xffb52b,0,1.551,0,.185,.236,.185,12);
 for(let i=0;i<8;i++){
   let t=tau*i/8;
   rod(a,ink,[.191*sin(t),1.414,.191*cos(t)],[.191*sin(t),1.699,.191*cos(t)],.014);
   const gl=group(a);gl.rotation.y=t+.393;
   board(gl,i%2?0xffed91:0xffd85f,0,1.562,.178,.113,.195,.016,.007);
   board(gl,0xfff5bc,.031,1.56,.189,.022,.17,.006);
 }
 drum(a,ink,0,1.689,0,.247,.044,.251,24);
 drum(a,0xc62f29,0,1.787,0,.272,.167,.077,12);
 for(let j=0;j<12;j++){let t=tau*j/12;rod(a,0x9b3423,[.27*sin(t),1.705,.27*cos(t)],[.08*sin(t),1.868,.08*cos(t)],.008)}
 drum(a,brass,0,1.882,0,.08,.04,.071,12);
 vane(a,0,1.897,0,.169);
 return cut(g);
}

function cottage(g){
  const base=0xf4ab3c,brick=0xb64933;
  board(g,0x91583d,0,.043,0,.872,.092,.747,.018);
  board(g,base,0,.379,0,.825,.595,.713,.009);
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      board(g,i%2?0xffc456:0xfbb540,0,.12+i*.073,.359*side,.802,.068,.011,.003);
      board(g,i%2?0xf3a641:0xf4b049,.414*side,.12+i*.073,0,.012,.068,.701,.003);
    }
    const face=group(g,0,0,.36*side);
    face.rotation.y=side<0?pi:0;
    sheet(face,0xffc559,[[-.413,.676,0],[.413,.676,0],[0,1.048,0]]);
    board(face,cream,0,.648,.009,.864,.047,.035,.006);
    for(const x of [-.397,.397])board(face,cream,x,.351,.017,.046,.613,.049,.004);
    drum(face,cream,0,.782,.024,.088,.022,.088,18).rotation.x=pi/2;
    drum(face,ink,0,.782,.036,.062,.027,.062,18).rotation.x=pi/2;
    board(face,0xfceab7,0,.782,.055,.016,.124,.01);
    board(face,0xfceab7,0,.782,.055,.124,.016,.01);
    board(face,cream,0,.307,.026,.318,.485,.028,.008);
    board(face,0x175f72,0,.306,.046,.249,.438,.014,.003);
    for(let k=-1;k<=1;k++)board(face,0x296e74,k*.067,.243,.057,.008,.299,.009);
    board(face,ink,0,.444,.059,.18,.085,.016);
    board(face,0xffe9ad,-.014,.449,.069,.119,.05,.009);
    bead(face,brass,.075,.286,.075,.019);
    board(face,0xdea46b,0,.069,.09,.368,.133,.165,.012);
    board(face,0xf6cc83,0,.022,.17,.38,.087,.13,.009);
    for(let j of [-1,1])vent(face,j===side?0xffe277:0x307087,j*.263,.4,.033);
    const sidePanel=group(g,.42*side,0,0);sidePanel.rotation.y=side*pi/2;
    for(const x of [-.158,.158]){
      vent(sidePanel,0x163c51,x,.377,.01);
      board(sidePanel,cream,x,.275,.039,.188,.025,.089);
      for(let j=0;j<3;j++)bead(sidePanel,0x356c4a,x-.051+j*.054,.315,.061,.047,.79,.87);
    }
    const roof=group(g,side*.237,.878,0);
    roof.rotation.z=-side*.736;
    board(roof,brick,0,0,0,.709,.067,.903,.017);
    for(let i=0;i<8;i++){
      let z=-.382+.109*i;
      board(roof,i%2===0?0xc54231:0xc33628,0,.038,z,.709,.021,.101,.007);
      board(roof,0xff7551,0,.045,z-.047,.708,.027,.014,.005);
    }
    for(let z of [-.444,.444])board(roof,cream,0,.011,z,.72,.098,.033,.008);
  }
  rod(g,0xff6345,[0,1.125,-.479],[0,1.125,.479],.049,12);
  board(g,0xf3d3ad,.26,.982,-.152,.135,.486,.176,.008);
  board(g,brick,.26,1.192,-.152,.175,.052,.219,.01);
  board(g,0x745545,.26,1.223,-.152,.114,.014,.14);
}
export function house(){
  const g=group(),a=island(g,0,287);a.rotation.y=.38;
  const cottageBase=group(a,0,.023,-.084);
  cottage(cottageBase);
  pier(a,0,.451,.484);
  const buoy=group(a,.438,.191,.473);buoy.rotation.x=.233;
  board(buoy,0x985134,0,-.026,-.014,.044,.42,.059,.005);
  let b=ring(buoy,red,0,.075,.048,.117,.036);b.rotation.x=pi/2;
  for(let i=0;i<4;i++){
    let t=pi*i/2;
    const x=.117*cos(t),y=.117*sin(t);
    const o=board(buoy,cream,x,.075+y,.048,.079,.047,.077,.012);
    o.rotation.z=t;
  }
  return cut(g);
}
function pine(g,x,z,h,turn,palette){
  const tree=group(g,x,0,z);tree.scale.setScalar(h);tree.rotation.y=turn;
  drum(tree,0x743f26,0,.238,0,.06,.48,.036,9);
  for(let j=0;j<3;j++){
    const half=.321-j*.058, y=.165+.227*j;
    const fold=group(tree,0,y,0);fold.rotation.y=.42*j;
    for(let k=0;k<12;k++){
      const pt=i=>{
        const angle=tau*i/12,r=half*(i%2?.74:1);
        return [cos(angle)*r,i%2?.07:0,sin(angle)*r];
      };
      const m=pt(k),n=pt(k+1),top=[.013,.473-j*.027,0];
      const c=palette[j][k%2];
      sheet(fold,c,[m,top,n]);
      sheet(fold,palette[0][1],[m,n,[0,.047,0]]);
    }
  }
}
export function pines(){
  const g=group(),a=island(g,2,774);
  const mal=[[0x17584f,0x144638],[0x1b725f,0x155a4d],[0x3f9363,0x247459]];
  const pin=[[0x33704b,0x275545],[0x519355,0x438253],[0x82a94c,0x5d9846]];
  pine(a,-.365,-.012,.957,.21,pin);pine(a,.084,-.226,1.389,.125,mal);
  pine(a,.314,.256,.876,.677,pin);
  pine(a,-.218,.381,.51,-.456,mal);
  for(let i=0;i<6;i++){
    let x=-.05+.056*sin(i*.95),z=.14+.084*i;
    bead(a,0xf4d293,x,.009,z,.068,.22,1.27);
  }
  for(let i=0;i<9;i++){
    let t=i*.926;
    rod(a,0x468441,[.54*sin(t),.012,.473*cos(t)],[.59*sin(t),.157,.494*cos(t)],.009);
    bead(a,i%2?0xffd244:0xffe69b,.59*sin(t),.158,.494*cos(t),.031,.76);
  }
  return cut(g);
}
export function boat(){
  const g=group();
  const plan=[[-.558,-.191],[-.339,-.248],[.194,-.237],[.45,-.158],[.653,0],[.45,.158],[.194,.237],[-.339,.248],[-.558,.191]];
  plate(g,0x173e58,0,.016,0,plan.map(([x,z])=>[.94*x,.93*z]),.137,.021);
  plate(g,white,0,.154,0,plan,.081,.011);
  plate(g,0xd26a35,0,.238,0,plan.map(([x,z])=>[x*.92,z*.84]),.022,.005);
  plate(g,0xf3bb6c,0,.263,0,plan.map(([x,z])=>[x*.86,z*.68]),.014,.004);
  board(g,ink,-.273,.285,.088,.221,.038,.068,.008);
  board(g,ink,-.273,.285,-.088,.221,.038,.068,.008);
  for(let side of [-1,1]){
    for(let x of [-.305,-.195,-.085,.025,.135])bead(g,0xb7452e,x,.194,.24*side,.027,.91,.96);
  }
  const mast=x=>[.038,x,0];
  rod(g,ink,mast(.246),mast(1.347),.019);
  const sail=group(g);sail.rotation.y=-.13;
  const tack=[.016,.418,0],head=[.016,1.293,0],clew=[-.486,.422,0],fold=[-.138,.72,-.119];
  const inner=[.082,.461,0],peak=[.082,1.15,0],tip=[.56,.37,0],crease=[.251,.627,.082];
  sheet(sail,0xf2492b,[clew,head,fold]);
  sheet(sail,0xe34229,[clew,fold,tack]);
  sheet(sail,0xff7141,[tack,fold,head]);
  sheet(sail,white,[inner,peak,crease]);
  sheet(sail,0xffdc89,[crease,peak,tip]);
  sheet(sail,cream,[inner,crease,tip]);
  // Lash both folded sails to the spar and the deck in the same local frame.
  rod(sail,0x773e29,mast(.392),[-.546,.392,0],.016);
  for(const corner of [head,inner,peak,tack]){
    rod(sail,cream,mast(corner[1]),corner,.007);
    bead(sail,brass,...corner,.011);
  }
  for(const corner of [clew,tack])rod(sail,cream,corner,[corner[0],.392,0],.007);
  bead(sail,brass,...clew,.011);
  rod(sail,cream,peak,tip,.005);
  rod(sail,cream,peak,mast(1.242),.006);
  const bow=[.512,.270,-.059];
  rod(sail,cream,tip,bow,.006);
  bead(sail,brass,...tip,.012);
  bead(sail,brass,...bow,.015);
  strand(g,cream,[[-.541,.225,-.01],[-.15,.845,-.014],[.038,1.334,0]],.006);
  sheet(g,0xffb528,[[.038,1.366,0],[-.302,1.289,-.014],[.038,1.215,0]]);
  g.rotation.y=-.54;
  return cut(g);
}
export function buoy(){
  const g=group();
  drum(g,ink,0,.109,0,.437,.193,.409,24);
  drum(g,0xffb413,0,.26,0,.441,.203,.31,24);
  ring(g,0xffcf58,0,.17,0,.435,.029);
  drum(g,0x162b40,0,.436,0,.235,.214,.181,16);
  drum(g,0xffc62e,0,.614,0,.181,.172,.133,16);
  ring(g,brass,0,.712,0,.144,.03);
  for(let j=0;j<6;j++){
    let a=j*tau/6;
    rod(g,0xf79513,[.339*cos(a),.299,.339*sin(a)],[.117*cos(a),.795,.117*sin(a)],.028);
  }
  drum(g,0xffc62e,0,.779,0,.138,.105,.122,12);
  const r=ring(g,ink,0,.973,0,.15,.035);
  r.rotation.set(pi/2,.41,0);
  return cut(g);
}
export function mooring(){
  const g=group();
  drum(g,0x126580,0,.012,0,.382,.018,.39,42);
  drum(g,0x218d9a,0,.034,0,.351,.027,.351,42);
  ring(g,0xffefcb,0,.067,0,.352,.038,48);
  board(g,white,0,.073,0,.261,.031,.044,.01);
  board(g,white,0,.073,0,.044,.031,.261,.01);
  return cut(g);
}


export const pitch=2.02;
export const position=i=>[(i%3-1)*pitch,(Math.floor(i/3)-1)*pitch];
function roundPath(w,r,samples=7){
 const out=[];
 for(let i=0;i<4;i++){
   let t=i*pi/2,cx=(w-r)*[1,-1,-1,1][i],cz=(w-r)*[1,1,-1,-1][i];
   for(let j=0;j<=samples;j++){let a=t+j*pi/(2*samples);out.push([cx+r*cos(a),cz+r*sin(a)])}
 }
 return out;
}
export function layers(){
 const g=group();
 for(let [w,r,y,h,c,b] of [
  [3.262,.48,-.62,.09,ink,.032],[3.305,.49,-.526,.149,0x925534,.028],
  [3.31,.48,-.406,.058,0xffdb95,.008],[3.31,.48,-.35,.053,0xba794a,.012],
  [3.326,.48,-.29,.102,0xeeb670,.014],[3.315,.49,-.197,.065,0xfbf2d5,.016],
  [3.314,.49,-.123,.09,0x1c7181,.014],[3.302,.49,-.03,.026,0x278498,.006]]){
   plate(g,c,0,y,0,roundPath(w,r),h,b);
 }
 for(let i=0;i<4;i++){
   let edge=group(g);edge.rotation.y=i*pi/2;
   for(const x of [-2.79,-2.45,2.45,2.79]){
     board(edge,0xb8733b,x,-.356,3.316,.072,.334,.041,.008);
     for(let y of [-.459,-.252])drum(edge,0xffce85,x,y,3.34,.029,.025,.029,12).rotation.x=pi/2;
   }
   for(let x of [-1.95,-1.55,-1.15,-.75,-.35,.05,.45,.85,1.25,1.65,2.05]){
     board(edge,0xe7a963,x,-.468,3.307,.008,.073,.009);
   }
 }
 return cut(g);
}
// The sea is a procedurally printed chart, not a photograph or fetched tile.
export function water(){
 const c=document.createElement('canvas'),n=1536;
 c.width=n;c.height=n;const g=c.getContext('2d',{alpha:false}),rand=random(828899);
 const bg=g.createLinearGradient(0,0,n*.66,n);
 bg.addColorStop(0,'#299bad');bg.addColorStop(.36,'#40b7bd');bg.addColorStop(.72,'#2ea4ae');bg.addColorStop(1,'#188399');
 g.fillStyle=bg;g.fillRect(0,0,n,n);
 const step=n/6.6;
 // Shallow bands, wind dashes and a registration border.
 for(let j=0;j<13;j++){
   let x=n*rand(),y=n*rand(),r=(.11+rand()*.13)*n;
   const grad=g.createRadialGradient(x,y,10,x,y,r);
   grad.addColorStop(0,j%3?'#88dfce62':'#0472945c');
   grad.addColorStop(1,'#19949700');
   g.fillStyle=grad;g.fillRect(0,0,n,n);
 }
 for(let j=0;j<19;j++){
   let x=n*rand(),y=n*rand(),r=(.04+rand()*.19)*n;
   const wide=.53+.85*rand(),t0=tau*rand();
   g.lineWidth=1.9;g.fillStyle=j%2?'#0f789813':'#cce8ca17';
   for(let k=0;k<3;k++){
     g.beginPath();
     for(let s=0;s<=120;s++){
       let a=tau*s/120,rad=(r+18*k)*(1+.19*sin(3*a+t0)+.14*cos(2*a+t0)+.078*cos(5*a-t0));
       g.lineTo(x+cos(a)*rad*wide,y+sin(a)*rad);
     }
     g.closePath();
     if(k===0)g.fill();
     g.strokeStyle=k===0?'#d4f8dc32':'#dcffe72b';g.stroke();
   }
 }
 g.lineWidth=2.8;g.lineCap='round';g.setLineDash([6,13]);
 for(let i of [-1,1]){
   const v=n/2+i*pitch*.5*step;
   g.strokeStyle='#fffada80';g.beginPath();g.moveTo(46,v);g.lineTo(n-46,v);
   g.moveTo(v,46);g.lineTo(v,n-46);g.stroke();
 }
 g.setLineDash([]);
 for(let i=0;i<9;i++){
   const [u,v]=position(i),x=n/2+u*step,y=n/2+v*step;
   const shade=g.createRadialGradient(x,y,7,x,y,.98*step);
   shade.addColorStop(0,'#93e9caa1');shade.addColorStop(.64,'#82decf67');shade.addColorStop(1,'#92efd100');
   g.fillStyle=shade;g.fillRect(x-step,y-step,step*2,step*2);
   g.lineWidth=2.1;g.strokeStyle='#edf5d2a0';
   for(let j=0;j<3;j++){
     g.beginPath();g.ellipse(x,y,step*(.63+.053*j),step*(.536+.052*j),-.24,.65+j*.63,2.79+j*.42);g.stroke();
   }
 }
 for(let i=0;i<149;i++){
   const x=n*rand(),y=n*rand(),s=.42+rand()*.68;
   const r=rand()<.4;
   g.strokeStyle=r?'#e0f9dbb2':'#def9e783';g.lineWidth=2.8*s;
   g.beginPath();g.moveTo(x,y);
   for(let j=0;j<(r?2:3);j++){
     g.quadraticCurveTo(x+(j+.48)*s*19,y+9*s,x+(j+1)*s*19,y);
   }
   g.stroke();
 }
 for(let i=0;i<600;i++){
   let x=rand()*n,y=rand()*n;
   g.fillStyle=rand()<.7?'#e5ffe8b0':'#00809199';
   g.beginPath();g.ellipse(x,y,1+rand()*2,1+rand()*2,0,0,tau);g.fill();
 }
 for(let v of [18,32]){
   g.lineWidth=v===18?4:1.6;g.strokeStyle='#e8f6dba1';g.beginPath();g.roundRect(v,v,n-2*v,n-2*v,114-v);g.stroke();
 }
 for(let side=0;side<4;side++){
   g.save();g.translate(n/2,n/2);g.rotate(side*pi*.5);
   for(let j=-21;j<=21;j++){
     g.fillStyle=j%5?'#faffde95':'#fff9eab6';g.fillRect(j*28-1,-n/2+19,j%5?2:4,j%5?8:14);
   }
   g.restore();
 }
 const px=g.getImageData(0,0,n,n);
 for(let i=0;i<px.data.length;i+=4){let r=(rand()+rand()-1)*15;for(let k=0;k<3;k++)px.data[i+k]+=r}
 g.putImageData(px,0,0);
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const a=new T.Shape();roundPath(3.30,.49,15).forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));a.closePath();
 const geo=new T.ShapeGeometry(a),uv=geo.getAttribute('uv'),pos=geo.getAttribute('position');
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+pos.getX(i)/6.6,.5+pos.getY(i)/6.6);
 const o=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,roughness:.94}));
 o.rotation.x=-pi/2;o.position.y=.006;o.receiveShadow=true;
 return o;
}
