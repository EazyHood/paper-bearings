import * as T from 'three';
import * as paper from './paper.mjs';
import {cells,landmarks,orient,step,row,col} from './harbour.mjs';

const tau=Math.PI*2;
const smooth=t=>t*t*t*(t*(6*t-15)+10);
const clamp=n=>Math.max(0,Math.min(1,n));
const angleOf=seat=>(seat==='reader'?Math.PI:0)-.104;
function shadow(square=false) {
  const c=document.createElement('canvas'),n=384;
  c.width=n;c.height=n;
  const a=c.getContext('2d');
  if(square){
    a.filter='blur(10px)';a.fillStyle='#000';a.beginPath();a.roundRect(28,28,326,326,23);a.fill();
  }else{
    const grad=a.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
    grad.addColorStop(0,'#000');grad.addColorStop(.55,'#000b');grad.addColorStop(.74,'#0005');
    grad.addColorStop(.92,'#0001');grad.addColorStop(1,'#0000');
    a.fillStyle=grad;a.fillRect(0,0,n,n);
  }
  const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(c),color:0x083b48,transparent:true,opacity:square?.32:.45,depthWrite:false
  }));
  o.rotation.x=-Math.PI/2;
  return o;
}
function addAt(container,mesh,p,y=0){
  const [x,z]=paper.position(p);
  mesh.position.set(x,y,z);container.add(mesh);return mesh;
}
function setup(canvas,failed){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:false});
  if(!gl)return null;
  const engine=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
  canvas.addEventListener('webglcontextlost',failed);
  engine.setClearColor(0,0);
  engine.shadowMap.enabled=true;
  engine.shadowMap.type=T.PCFShadowMap;
  engine.shadowMap.autoUpdate=false;
  let shadersOK=true;
  engine.debug.onShaderError=()=>{shadersOK=false};
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-4,4,4,-4,.2,65);
  camera.position.set(0,14.6,9.28);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  const sky=new T.HemisphereLight(0xfffbf0,0xc8e9ff,1.74);
  const light=new T.DirectionalLight(0xffebd3,2.28);
  light.position.set(-5.3,11.6,4.8);
  light.castShadow=true;
  light.shadow.mapSize.setScalar(matchMedia('(max-width: 710px)').matches?1024:2048);
  Object.assign(light.shadow.camera,{near:.1,far:32,left:-5.7,right:5.7,top:5.7,bottom:-5.7});
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.bias=-.00028;
  light.shadow.normalBias=.016;
  light.shadow.radius=3.5;
  const bounce=new T.DirectionalLight(0xc7ebff,.78);bounce.position.set(3,4,-6);
  scene.add(sky,light,bounce);
  const waterline=new T.Group();scene.add(waterline);
  const footer=new T.Mesh(new T.PlaneGeometry(36,36),new T.ShadowMaterial({opacity:.21,color:0x504234}));
  footer.position.y=-.665;footer.rotation.x=-Math.PI/2;footer.receiveShadow=true;scene.add(footer);
  const shade=shadow(true);shade.position.set(.08,-.657,-.025);shade.scale.setScalar(7.72);
  waterline.add(shade,paper.layers(),paper.water());
  const ao=shadow(),slot=paper.mooring();
  const stands=cells.map(i=>({ring:addAt(waterline,slot.clone(),i,.007),shadow:addAt(waterline,ao.clone(),i,.015)}));
  const islands=landmarks.map(k=>paper[k]());
  const craft={boat:paper.boat(),buoy:paper.buoy()};
  waterline.add(...islands,craft.boat,craft.buoy);
  const wave=new T.Mesh(new T.RingGeometry(.42,.443,76),new T.MeshBasicMaterial({color:0xfff8d0,transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide}));
  wave.rotation.x=-Math.PI/2;waterline.add(wave);
  const scratch=new T.Vector3();
  let bw=0,bh=0,dpr=0,history='',prevPose='',renders=0;
  function render(box,s,theta,pop,hit,force=false){
    const {width:w,height:h}=box;
    const scale=Math.min(devicePixelRatio||1,w>1000?1.55:w>620?2:2.5,Math.sqrt(1780000/(w*h)));
    if(bw!==w||bh!==h||dpr!==scale){
      bw=w;bh=h;dpr=scale;
      engine.setPixelRatio(scale);engine.setSize(Math.round(w),Math.round(h),false);
      force=true;
    }
    // The diagonal of the paper tray must clear the viewport even on a
    // widescreen laptop. Derive the pullback from its actual angle so
    // reversing a turn midway never snaps the camera back.
    const orbit=1-(1-Math.abs(Math.sin(theta+.104)))**3;
    const dist=Math.max(7.76+1.89*orbit,(6.95+2*orbit)*w/h);
    Object.assign(camera,{left:-dist*.5,right:dist*.5,top:dist*h/(w*2),bottom:-dist*h/(w*2)});
    camera.updateProjectionMatrix();
    waterline.rotation.y=theta;
    const signature=s.chart.join()+':'+s.piece+':'+s.pick;
    if(history!==signature){
      history=signature;
      islands.forEach((o,i)=>addAt(waterline,o,s.chart[i]));
      for(let p in craft)craft[p].visible=false;
      if(s.pick!==null){addAt(waterline,craft[s.piece],s.pick);craft[s.piece].visible=true;}
      force=true;
    }
    const display=[];
    for(let i=0;i<9;i++){
      const o=stands[i],land=s.chart.indexOf(i);
      o.ring.visible=land===-1&&s.pick!==i;
      const size=land!==-1?2.05:s.pick===i?1.48:1.25;
      o.shadow.scale.set(size,size*(land!==-1?.89:1),1);
      o.ring.scale.setScalar(i===hit?1.11:1);
      const [x,z]=paper.position(i),high=land===-1?.085:.45;
      scratch.set(x,high,z).applyAxisAngle(T.Object3D.DEFAULT_UP,theta).project(camera);
      display.push([(1+scratch.x)*w*.5,(1-scratch.y)*h*.5,w/dist]);
    }
    wave.visible=s.pick!==null && pop<1 && pop>.26;
    if(s.pick!==null){
      const f=craft[s.piece];
      const a=clamp(pop/.63),b=clamp((pop-.59)/.41);
      // Drop a physical miniature into its recess. The base rests just above the sea.
      f.position.y=.031+.61*(1-smooth(a))+.042*Math.sin(b*Math.PI*2)*Math.sin(Math.PI*b);
      f.rotation.z=(1-pop)*.108*Math.sin(pop*Math.PI*2.1);
      f.rotation.y=s.piece==='boat'?.12:.02;
      f.scale.setScalar(.62+.38*smooth(clamp(pop/.48)));
      wave.position.set(f.position.x,.03,f.position.z);
      wave.scale.setScalar(.59+1.42*smooth(clamp((pop-.26)/.74)));
      wave.material.opacity=.84*Math.sin(Math.PI*clamp((pop-.26)/.74));
    }
    const pose=theta.toFixed(5)+':'+pop.toFixed(4);
    if(force||prevPose!==pose)engine.shadowMap.needsUpdate=true;
    prevPose=pose;
    engine.render(scene,camera);renders++;
    if(!shadersOK)throw Error('Material unavailable');
    return display;
  }
  return {render,clear:()=>engine.clear(),stats:()=>({renders,triangles:engine.info.render.triangles,calls:engine.info.render.calls})};
}

// One DOM button per physical location. They keep their identities through a
// turn. The keyboard uses the observer's local rows, not global coordinates.
export function createTable(root,{onPick,icon}){
  const canvas=root.querySelector('canvas'),layer=root.querySelector('.locations');
  const tip=root.querySelector('.where');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let engine=null,unavailable=false,s=null,hit=-1,focusCell=4,plain=false,queued=0,force=true;
  let motion=null,arrival=null,theta=angleOf('reader');
  const buttons=cells.map(i=>{
    const b=document.createElement('button');b.type='button';b.dataset.cell=i;
    b.addEventListener('click',()=>{
      if(!s||s.chart.includes(i)||!s.allow||motion)return;
      onPick(i);
    });
    const show=()=>{if(!s||motion)return;hit=i;tip.textContent=s.labels[i];tip.hidden=false;request()};
    const hide=()=>{if(hit===i){hit=-1;tip.hidden=true;request()}};
    b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')show()});
    b.addEventListener('pointerleave',hide);
    b.addEventListener('focus',()=>{setFocus(i);if(b.matches(':focus-visible'))show()});
    b.addEventListener('blur',hide);
    b.addEventListener('keydown',e=>{
      let k=e.key;
      if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(k)||e.ctrlKey||e.altKey||e.metaKey)return;
      e.preventDefault();
      const coord=orient(i,s.seat);
      const n=k==='Home'?orient(row(coord)*3,s.seat):k==='End'?orient(row(coord)*3+2,s.seat):step(i,k,s.seat);
      buttons[n].focus();
    });
    layer.append(b);return b;
  });
  function setFocus(i){
    focusCell=i;
    buttons.forEach((b,j)=>b.tabIndex=i===j?0:-1);
  }
  function fail(){
    if(unavailable)return;
    unavailable=true;plain=true;motion=null;arrival=null;
    root.dispatchEvent(new CustomEvent('mapfallback'));
    if(s){set(s,true);request()}
  }
  function request(){if(!queued)queued=requestAnimationFrame(frame)}
  function frame(at){
    queued=0;if(!s||!root.isConnected||root.hidden)return;
    const size=layer.getBoundingClientRect();
    if(plain){size.width=layer.clientWidth;size.height=layer.clientHeight}
    if(size.width<1||size.height<1)return;
    let lift=1,points;
    if(motion){
      const t=media.matches?1:clamp((at-motion.at)/1000);
      theta=motion.from+(motion.to-motion.from)*smooth(t);
      if(t===1){theta=angleOf(s.seat);motion=null}
    }
    if(arrival){
      lift=media.matches?1:clamp((at-arrival.at)/558);
      if(lift===1)arrival=null;
    }
    if(!plain){
      try{
        if(!engine)engine=setup(canvas,fail);
        if(!engine)return fail();
        points=engine.render(size,s,theta,lift,hit,force);
      }catch(e){console.warn('The illustrated chart is active.',e.message);return fail()}
      force=false;
    }
    root.classList.toggle('turning',Boolean(motion));
    root.style.visibility='';
    buttons.forEach((b,i)=>{
      const p=orient(i,s.seat);
      const [x,y,r]=plain?[(col(p)+.5)*size.width/3,(row(p)+.5)*size.height/3,Math.min(size.width,size.height)/7]:points[i];
      b.style.left=x.toFixed(2)+'px';b.style.top=y.toFixed(2)+'px';
      b.style.setProperty('--unit',r.toFixed(2)+'px');
      if(hit===i&&!tip.hidden){
        const tx=Math.max(0,Math.min(size.width-tip.offsetWidth,x-tip.offsetWidth/2));
        tip.style.left=tx+'px';
        tip.style.top=(y<tip.offsetHeight+r*.67?y+r*.55:y-r*.65-tip.offsetHeight)+'px';
      }
    });
    if(motion||arrival)request();
  }
  function set(model,quiet=false){
    const old=s;s=model;
    const skip=quiet||media.matches||plain||s.chart.join()!==old?.chart.join();
    hit=-1;tip.hidden=true;
    if(!old||skip){
      theta=angleOf(s.seat);motion=null;arrival=null;
    }else if(s.seat!==old.seat){
      motion={from:theta,to:angleOf(s.seat),at:performance.now()};
      arrival=null;
    }else if(s.pick!==null&&s.pick!==old.pick)arrival={at:performance.now()};
    root.classList.toggle('plain',plain);
    root.classList.toggle('passive',!s.allow);
    root.dataset.seat=s.seat;
    layer.setAttribute('aria-label',s.description);
    for(let i=0;i<9;i++){
      const b=buttons[i],kind=landmarks[s.chart.indexOf(i)]||'',off=!!kind||!s.allow;
      b.className=[kind?'land':'sea',s.pick===i?'piece':'',s.other===i?'other':'',s.goal===i?'aim':'',
        s.marked.includes(i)?'viable':'',s.goal===i&&s.pick===i?'together':''].filter(Boolean).join(' ');
      b.setAttribute('aria-disabled',String(off));
      b.setAttribute('aria-label',s.labels[i]);
      if(!off)b.setAttribute('aria-pressed',String(s.pick===i||s.other===i));else b.removeAttribute('aria-pressed');
      b.textContent='';
      if(plain){
        const key=kind||(i===s.pick?s.piece:'water');
        const img=document.createElement('span');img.className='map-symbol';img.innerHTML=icon(key);
        const name=document.createElement('span');name.className='map-name';name.textContent=s.names[key];
        b.append(img,name);
      }
      for(const [yes,token] of [[i===s.goal,'aim'],[i===s.other,'other'],[s.marked.includes(i),'viable']]){
        if(!yes)continue;
        const chip=document.createElement('span');chip.className='pin '+token+'-pin';
        chip.setAttribute('aria-hidden','true');chip.innerHTML=icon(token);b.append(chip);
      }
    }
    if(!s.chart.includes(focusCell)&&old&&old.seat===s.seat)setFocus(focusCell);
    else setFocus(s.pick??s.goal??s.chart[1]);
    request();
  }
  new ResizeObserver(()=>{force=true;request()}).observe(root);
  media.addEventListener('change',request);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)request()});
  // A closed envelope leaves no answer, labels or selection on the page.
  function cover(){
    s=null;motion=null;arrival=null;hit=-1;focusCell=4;
    if(queued)cancelAnimationFrame(queued);
    queued=0;force=true;
    root.style.visibility='hidden';
    root.classList.remove('turning','passive');
    delete root.dataset.seat;
    layer.removeAttribute('aria-label');
    tip.hidden=true;tip.textContent='';
    for(const b of buttons){
      b.textContent='';b.className='';b.tabIndex=-1;
      for(const a of ['aria-pressed','aria-label','aria-disabled','style'])b.removeAttribute(a);
    }
    if(engine&&!unavailable)engine.clear();
  }
  return {
    set,cover,resize(){force=true;request()},
    switchMap(val){plain=val||unavailable;if(s)set(s,true)},
    get flat(){return plain},get fallback(){return unavailable}
  };
}
