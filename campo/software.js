/* CPU perspective renderer. Static surfaces are cached while the wind passes
   through world-space grass. The final image is composed from a glyph atlas. */
const GrabadoSoftware=(()=>{
  function alphabet(){
    const chars=' .:-=+is%8MW/\\|_\'*,;!';
    const tileW=7,tileH=11,c=document.createElement('canvas');c.width=tileW*chars.length;c.height=tileH;
    const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='white';g.font='bold 11px monospace';g.textAlign='center';g.textBaseline='middle';
    Array.from(chars).forEach((ch,i)=>g.fillText(ch,tileW*(i+.5),6,tileW));
    const pixels=g.getImageData(0,0,c.width,c.height).data,table=new Uint8Array(chars.length*tileW*tileH);
    for(let i=0;i<chars.length;i++)for(let y=0;y<tileH;y++)for(let x=0;x<tileW;x++)table[(i*tileH+y)*tileW+x]=pixels[(y*c.width+i*tileW+x)*4+3];
    return {table,chars,tileW,tileH};
  }
  function create(canvas){
    const target=canvas.getContext('2d',{alpha:false}),out=document.createElement('canvas'),oc=out.getContext('2d',{alpha:false});
    const still=document.createElement('canvas'),bg=still.getContext('2d',{alpha:false,willReadFrequently:true});
    const tmp=document.createElement('canvas'),ctx=tmp.getContext('2d',{alpha:false,willReadFrequently:true});
    let highlights=[],groups=[];let revision=0,stamp='',portrait=null,grassView=[],imgData=null,horizon=0;
    const face=alphabet(),{table,tileW,tileH}=face;
    const asset=name=>{const im=new Image();im.onload=()=>revision++;im.src='campo/'+name;return im};
    const sky=asset('boveda-celeste.webp'),orb=asset('cristal.webp'),trees=[asset('arbol_izquierdo.png'),asset('arbol_derecho.png')];
    const atlas=asset(Laminas.atlas),moon=asset(Laminas.moonImage);
    let plates=[];
    const grass=[];let seed=53;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<17500;i++){const x=rand()*70-35,z=rand()*155-21,y=Orilla3D.land(x,z);if(y<-.78||Orilla3D.stair(x,z)>y||Math.abs(x-Orilla3D.pathX(z))<.96+rand()*.45)continue;grass.push([x,y,z,.22+rand()*.58,rand()]);}
    const stones=[],detail=Orilla3D.geometry(true);
    function surfacecolor(r,g,b,f){return 'rgb('+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v*f*255))))+')'}
    for(let i=0;i<detail.length;i+=39){
      const t=detail[i+11];if(t===7||t===1||t>9.5)continue;
      const n=[detail[i+3],detail[i+4],detail[i+5]],light=Math.abs(-.55*n[0]+.72*n[1]-.42*n[2]);
      stones.push({a:Array.from(detail.subarray(i,i+3)),b:Array.from(detail.subarray(i+13,i+16)),c:Array.from(detail.subarray(i+26,i+29)),weights:[detail[i+12],detail[i+25],detail[i+38]],fill:surfacecolor(detail[i+6],detail[i+7],detail[i+8],t===3?.48+.86*light:t===8?1.13:.66+.38*light),type:t});
    }
    // Group static triangles once so out-of-view architecture and distant
    // characters need not be projected on every camera movement.
    const stoneGroups=new Map();
    for(const stone of stones){
      const x=(stone.a[0]+stone.b[0]+stone.c[0])/3,z=(stone.a[2]+stone.b[2]+stone.c[2])/3;
      const gx=Math.floor(x/8),gz=Math.floor(z/8),key=gx+','+gz;
      if(!stoneGroups.has(key))stoneGroups.set(key,{x:gx*8+4,z:gz*8+4,items:[]});
      stoneGroups.get(key).items.push(stone);
    }
    const ground=[],gpoint=(x,z)=>[x,Math.max(Orilla3D.water,Orilla3D.land(x,z)),z];
    for(let iz=-37;iz<169;iz++)for(let ix=-33;ix<39;ix++){
      const dz=1.15,z=iz*dz,x=ix*dz,water=Orilla3D.land(x,z)<Orilla3D.water,p=Math.abs(x-Orilla3D.pathX(z)),path=Math.max(0,Math.min(1,(1.72-p-rand()*.26)*1.8));
      const patch=Math.sin(x*.69+z*.37)*.5+Math.cos(x*.38-z*.48)*.5,r=rand(),shade=.81+.18*r+.12*patch;
      const A=water?[37,82,91]:[57,83,56],B=water?A:[167,153,110],tone=A.map((v,k)=>(v+(B[k]-v)*path)*shade);
      ground.push({ps:[gpoint(x,z),gpoint(x+dz,z),gpoint(x+dz,z+dz),gpoint(x,z+dz)],fill:'rgb('+tone.map(Math.round)+')',x,z,water,seed:r});
    }
    const overlap=(a,b)=>a[0]<=b[2]&&b[0]<=a[2]&&a[1]<=b[3]&&b[1]<=a[3];
    function pointBounds(ps){
      let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
      for(const [x,y] of ps){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
      return [l,t,r,b];
    }
    function surfaceBounds(it){
      if(it.ps||it.line)return pointBounds(it.ps||it.line);
      if(it.tree){const [,x,y,w,h]=it.tree;return [x,y,x+w,y+h];}
      const [x,y,w,h]=it.globe;return [x-w,y-h,x+w,y+h];
    }
    function paintSurface(g,it,mask){
      if(it.ps){
        g.beginPath();it.ps.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath();
        g.fillStyle=mask?'#000':it.fill;g.fill();
        if(it.border){g.lineWidth=.42;g.strokeStyle=g.fillStyle;g.stroke();}
      }else if(it.tree){
        g.drawImage(...it.tree);
      }else if(it.line){
        g.strokeStyle=mask?'#000':it.fill;g.lineWidth=it.w;g.beginPath();g.moveTo(...it.line[0].slice(0,2));g.lineTo(...it.line[1].slice(0,2));g.stroke();
      }else{
        const [x,y,w,h]=it.globe;
        g.save();g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);
        if(mask){g.fillStyle='#000';g.fill();}else{
          g.clip();if(orb.naturalWidth)g.drawImage(orb,x-w,y-h,w*2,h*2);
          const light=g.createRadialGradient(x-.26*w,y-.35*h,.10*w,x,y,Math.max(w,h));
          light.addColorStop(0,'rgba(244,239,181,.24)');light.addColorStop(.58,'rgba(16,60,55,0)');light.addColorStop(1,'rgba(8,29,30,.63)');
          g.fillStyle=light;g.fillRect(x-w,y-h,2*w,2*h);
        }g.restore();
      }
    }
    function bladePath(g,o,time){
      const bend=o.bend*(Math.sin(time*1.76+o.phase)*.66+Math.sin(time*.92+o.phase*.35)*.48+.15);
      g.moveTo(o.p[0],o.p[1]);g.quadraticCurveTo(o.q[0]+bend*.24,o.p[1]*.45+o.q[1]*.55,o.q[0]+bend,o.q[1]);
    }
    const cutout=document.createElement('canvas'),cut=cutout.getContext('2d');
    function cache(s,W,H,aspect){
      const cy=Math.cos(s.yaw),sy=Math.sin(s.yaw),cp=Math.cos(s.pitch),sp=Math.sin(s.pitch),ly=H/(2*.66),lx=W/(2*.66*aspect);
      const project=(x,y,z)=>{const a=x-s.x,d=z-s.z,h=y-s.y,fw=a*sy+d*cy,depth=fw*cp+h*sp;if(depth<.12)return null;
        return[W*.5+(a*cy-d*sy)*lx/depth,H*.5-(h*cp-fw*sp)*ly/depth,depth]};
      horizon=H*(.50+s.pitch*.70);bg.fillStyle='#15313c';bg.fillRect(0,0,W,H);
      if(sky.naturalWidth){const dx=-((s.yaw*W*.65)%(2*W));for(let i=-2;i<=2;i++){let x=dx+i*W;bg.save();bg.translate(x+(i%2?W:0),horizon-H*.60);bg.scale(i%2?-1:1,1);bg.drawImage(sky,0,0,W,H);bg.restore()}}
      highlights=[];
      const [mx,mz]=Orilla3D.center,my=Orilla3D.floor(mx,mz)+5.23;
      for(const [radius,yaw,roll,pitch] of [[4.33,-.12,-.06,.02],[4.02,.83,.24,.13],[4.51,.12,.36,.95]]){
        let prior=null;for(let i=0;i<=120;i++){const a=i*Math.PI/60+roll,x=radius*Math.cos(a),y=radius*Math.sin(a),z=y*Math.sin(pitch),dy=y*Math.cos(pitch),dx=x*Math.cos(yaw)+z*Math.sin(yaw),dz=-x*Math.sin(yaw)+z*Math.cos(yaw);
          const pt=project(mx+dx,my+dy,mz+dz);
          if(prior&&pt&&dx*(s.x-mx)+dz*(s.z-mz)+dy*(s.y-my)>-.8&&i%13!==0)highlights.push([prior,pt]);
          prior=pt;
        }
      }
      const surfaces=[];
      function shape(ps,fill,border=false){
        if(ps.some(a=>!a)||ps.every(v=>v[0]<0)||ps.every(v=>v[0]>W)||ps.every(v=>v[1]<0)||ps.every(v=>v[1]>H))return;
        surfaces.push({ps,fill,border,d:ps.reduce((a,v)=>a+v[2],0)/ps.length});
      }
      for(const tile of ground){
        let ps=tile.ps.map(p=>project(...p));
        if(ps.some(p=>!p)&&ps.some(Boolean)){
          // Clip nearby tiles against the near plane instead of losing the floor below the camera.
          const dep=p=>(p[0]-s.x)*sy*cp+(p[2]-s.z)*cy*cp+(p[1]-s.y)*sp;
          const clipped=[];for(let i=0;i<4;i++){const a=tile.ps[i],b=tile.ps[(i+1)%4],da=dep(a),db=dep(b);
            if(da>=.125)clipped.push(a);if((da>=.125)!==(db>=.125)){const f=(.125-da)/(db-da);clipped.push(a.map((v,k)=>v+(b[k]-v)*f));}}
          ps=clipped.map(p=>project(...p));
        }
        if(ps.length>=3)shape(ps,tile.fill,true);
        if(tile.water&&tile.seed>.52){const p=project(tile.x,Orilla3D.water+.015,tile.z),q=project(tile.x+.57,Orilla3D.water+.015,tile.z+.07);if(p&&q)surfaces.push({line:[p,q],fill:'#668f8e',d:p[2]-.01,w:.5})}
      }
      for(const group of stoneGroups.values()){
        const dx=group.x-s.x,dz=group.z-s.z,forward=dx*sy+dz*cy,side=dx*cy-dz*sy;
        if(forward < -8 || Math.abs(side)>Math.max(0,forward)*(.66*aspect)+16)continue;
        for(const t of group.items){
          if(t.type===9){
            const projectMoving=(p,w)=>project(p[0]+Math.sin(s.motionTime*1.35+p[2]*.08)*w*.045,p[1],p[2]+Math.sin(s.motionTime*.85+p[2]*.08)*w*.012);
            shape([projectMoving(t.a,t.weights[0]),projectMoving(t.b,t.weights[1]),projectMoving(t.c,t.weights[2])],t.fill,false);
          }else shape([project(...t.a),project(...t.b),project(...t.c)],t.fill,t.type===3);
        }
      }
      const [x,z]=Orilla3D.center,y=Orilla3D.floor(x,z)+5.23;const mid=project(x,y,z);
      if(mid)surfaces.push({d:mid[2],globe:[mid[0],mid[1],lx*2.52/mid[2],ly*2.52/mid[2]]});
      for(const [x,z,h,type] of Orilla3D.trees){const p=project(x,Orilla3D.land(x,z),z),q=project(x,Orilla3D.land(x,z)+h,z);if(!p||!q||!trees[type].naturalWidth)continue;const height=p[1]-q[1],width=height*lx/ly*(type?1.16:.86);surfaces.push({d:p[2],tree:[trees[type],q[0]-width*.5,q[1],width,height]})}
      plates=[];
      const scaleX=canvas.width/W,scaleY=canvas.height/H;
      for(const figure of [Laminas.moon,...Orilla3D.figures]){
        const lunar=figure.cell===-1,image=lunar?moon:atlas;
        if(!image.naturalWidth)continue;
        const points=Laminas.corners(figure,s).map(p=>project(...p));
        if(points.some(p=>!p))continue;
        const bounds=pointBounds(points);
        const x0=Math.max(0,Math.floor(bounds[0]*scaleX)),y0=Math.max(0,Math.floor(bounds[1]*scaleY));
        const x1=Math.min(canvas.width,Math.ceil(bounds[2]*scaleX)),y1=Math.min(canvas.height,Math.ceil(bounds[3]*scaleY));
        if(x1<=x0||y1<=y0)continue;
        const sheet=document.createElement('canvas');sheet.width=x1-x0;sheet.height=y1-y0;
        const ink=sheet.getContext('2d');ink.setTransform(scaleX,0,0,scaleY,-x0,-y0);
        const [tl,tr,bl]=figure.flip?[points[1],points[0],points[3]]:points;
        const src=lunar?[0,0,image.naturalWidth,image.naturalHeight]:Laminas.tileRect(figure.cell);
        ink.save();ink.transform(tr[0]-tl[0],tr[1]-tl[1],bl[0]-tl[0],bl[1]-tl[1],tl[0],tl[1]);
        ink.drawImage(image,...src,0,0,1,1);ink.restore();ink.globalCompositeOperation='destination-out';
        const d=points.reduce((sum,p)=>sum+p[2],0)/4;
        surfaces.push({d,plate:{d,bounds,ink,sheet,x0,y0,foreground:[]}});
      }
      surfaces.sort((a,b)=>b.d-a.d);
      for(const it of surfaces){
        if(it.plate){plates.push(it.plate);continue;}
        paintSurface(bg,it,false);
        if(plates.length){
          const bounds=surfaceBounds(it);
          for(const plate of plates)if(overlap(bounds,plate.bounds))paintSurface(plate.ink,it,true);
        }
      }
      grassView=[];
      for(const [x,y,z,h,seed,tone] of grass){
        const p=project(x,y,z),q=project(x,y+h,z);if(!p||!q||p[0]<-9||p[0]>W+9||q[1]>H+3||p[1]<0)continue;
        // Beyond the inner terrace or an intervening ridge, blades are hidden.
        let visible=true;for(let k=1;k<=4;k++){const a=k*.19,xa=s.x+(x-s.x)*a,za=s.z+(z-s.z)*a;if(Orilla3D.floor(xa,za)>s.y+(y+h*.69-s.y)*a){visible=false;break}}
        if(visible)grassView.push({p,q,phase:x*.63+z*.38,seed,w:Math.max(.43,lx*.035/p[2]),bend:lx*h*.40/p[2]});
      }
      groups=Array.from({length:18},()=>[]);
      for(const blade of grassView){
        const distance=Math.min(5,Math.floor(blade.w*1.6)),color=blade.seed>.76?2:blade.seed>.37?1:0;
        blade.width=.48+distance*.51;
        groups[distance*3+color].push(blade);
        const lo=Math.min(blade.p[0],blade.q[0])-blade.bend*1.4-blade.width;
        const hi=Math.max(blade.p[0],blade.q[0])+blade.bend*1.4+blade.width;
        const bounds=[lo,blade.q[1]-blade.width,hi,blade.p[1]+blade.width];
        for(const plate of plates)if(blade.p[2]<plate.d&&overlap(bounds,plate.bounds))plate.foreground.push(blade);
      }
    }
    return function draw(s){
      const b=canvas.getBoundingClientRect(),nx=Math.max(42,Math.round(b.width/s.cell)),ny=Math.max(30,Math.round(b.height/(s.cell*1.52)));
      const W=nx*2,H=ny*2;if(still.width!==W||still.height!==H){still.width=tmp.width=W;still.height=tmp.height=H}
      if(canvas.width!==Math.round(b.width)||canvas.height!==Math.round(b.height)){canvas.width=Math.round(b.width);canvas.height=Math.round(b.height)}
      const nearby=Orilla3D.figures.some(f=>Math.hypot(s.x-f.x,s.z-f.z)<18);
      const motionFrame=nearby?Math.floor(s.motionTime*4):0;
      const key=[W,H,s.x,s.y,s.z,s.yaw,s.pitch,revision,motionFrame].map(v=>Math.round(v*180)).join('/');
      if(stamp!==key){stamp=key;cache(s,W,H,b.width/b.height)}
      ctx.drawImage(still,0,0);
      const fieldColors=['#547d56','#86975e','#b4ac6c'];
      for(let k=0;k<groups.length;k++){
        ctx.strokeStyle=fieldColors[k%3];ctx.lineWidth=.48+Math.floor(k/3)*.51;ctx.beginPath();
        for(const o of groups[k])bladePath(ctx,o,s.windTime);
        ctx.stroke();
      }
      const pix=ctx.getImageData(0,0,W,H).data,ow=nx*tileW,oh=ny*tileH;
      if(out.width!==ow||out.height!==oh||!imgData){out.width=ow;out.height=oh;imgData=oc.createImageData(ow,oh);portrait=new Uint32Array(imgData.data.buffer)}
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const k=((j*2+1)*W+i*2+1)*4,r=pix[k],g=pix[k+1],b=pix[k+2],base=(r*.26+g*.61+b*.13),idx=Math.min(11,Math.floor((base+((i*47+j*29)%11)-5)/17.7));
        const dx=i?g-pix[k-7]:0,dy=j?g-pix[k-2*W*4+1]:0,edge=Math.abs(dx)+Math.abs(dy);
        let letter=idx;
        if(edge>26)letter=Math.abs(dx)>Math.abs(dy)*1.5?14:Math.abs(dy)>Math.abs(dx)*1.6?15:dx*dy>0?13:12;
        else if(base<51&&j*2<horizon*.81)letter=(i*67+j*83)%23===0?2:((i*53+j*37)%9===0?1:0);
        const paper=.53,fgR=Math.min(255,r*1.52+14),fgG=Math.min(255,g*1.52+16),fgB=Math.min(255,b*1.51+10);
        let off=letter*tileW*tileH;for(let yy=0;yy<tileH;yy++){let pos=(j*tileH+yy)*ow+i*tileW;for(let xx=0;xx<tileW;xx++){
          const a=table[off++]/255,co=paper*(1-a);
          portrait[pos++]=0xff000000|((b*co+fgB*a)<<16)|((g*co+fgG*a)<<8)|(r*co+fgR*a);
        }}
      }
      oc.putImageData(imgData,0,0);target.drawImage(out,0,0,canvas.width,canvas.height);
      target.globalAlpha=.16;target.drawImage(tmp,0,0,canvas.width,canvas.height);target.globalAlpha=1;
      target.save();target.scale(canvas.width/W,canvas.height/H);target.strokeStyle='rgba(244,214,146,.37)';target.lineWidth=.27;target.beginPath();
      for(const [p,q] of highlights){const x=Math.round((p[0]+q[0])*.5),y=Math.round((p[1]+q[1])*.5);
        if(x<0||x>=W||y<0||y>=H)continue;const k=(y*W+x)*4;
        if(pix[k]>pix[k+2]*1.3){target.moveTo(p[0],p[1]);target.lineTo(q[0],q[1]);}}
      target.stroke();target.restore();
      // The sky and ground have already been typeset. Composite actual baked
      // letters afterward and cut away only the ink hidden by nearer blades.
      for(const plate of plates){
        if(!plate.foreground.length){target.drawImage(plate.sheet,plate.x0,plate.y0);continue;}
        cutout.width=plate.sheet.width;cutout.height=plate.sheet.height;cut.drawImage(plate.sheet,0,0);
        cut.setTransform(canvas.width/W,0,0,canvas.height/H,-plate.x0,-plate.y0);
        cut.globalCompositeOperation='destination-out';
        for(const blade of plate.foreground){cut.lineWidth=blade.width;cut.beginPath();bladePath(cut,blade,s.windTime);cut.stroke();}
        target.drawImage(cutout,plate.x0,plate.y0);
      }
    };
  }
  return{create};
})();
