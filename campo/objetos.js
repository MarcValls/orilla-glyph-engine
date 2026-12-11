/* Three field studies, drawn from the same geometry in solid and wireframe views. */
const Piezas = (() => {
  const tau=Math.PI*2;
  const brass=[183,142,78], pale=[221,193,131], bronze=[119,92,55], stone=[103,119,108], glass=[71,144,135];
  const norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  function rotate([x,y,z],yaw,pitch,roll=0){
    const c=Math.cos(roll),s=Math.sin(roll),xx=x*c-y*s,yy=x*s+y*c;
    const px=xx*Math.cos(yaw)+z*Math.sin(yaw),pz=z*Math.cos(yaw)-xx*Math.sin(yaw);
    return [px,yy*Math.cos(pitch)-pz*Math.sin(pitch),pz*Math.cos(pitch)+yy*Math.sin(pitch)];
  }
  function geometry(id){
    const surfaces=[];
    const face=(pts,color,metal=false)=>surfaces.push({pts,color,metal,n:norm(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])))});
    const line=(pts,color,w=.55)=>surfaces.push({pts,color,w});
    function ring(r,t,pose,color,edgeTicks=false){
      const xy=(a,rad,z)=>rotate([Math.cos(a)*rad,Math.sin(a)*rad,z],...pose);
      const n=96,half=t*.32;
      for(let i=0;i<n;i++){
        const a=tau*i/n,b=tau*(i+1)/n;
        for(const z of [-half,half]) face([xy(a,r-t,z),xy(b,r-t,z),xy(b,r,z),xy(a,r,z)],color,true);
        for(const rad of [r,r-t])face([xy(a,rad,-half),xy(b,rad,-half),xy(b,rad,half),xy(a,rad,half)],bronze,true);
        if(edgeTicks){const len=i%4===0?.85:.43;line([xy(a,r-.007,half+.003),xy(a,r-.007-t*len,half+.003)],[69,66,48],i%4===0?.95:.5);}
      }
    }
    function cylinder(x,z,y0,y1,r0,r1,color,n=56){
      const p=(a,y,r)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
      for(let i=0;i<n;i++){let a=tau*i/n,b=tau*(i+1)/n;
        face([p(a,y0,r0),p(b,y0,r0),p(b,y1,r1),p(a,y1,r1)],color,true);
        if(r1)face([[x,y1,z],p(a,y1,r1),p(b,y1,r1)],color,true);
      }
    }
    const sphere=(a,b,r=.475)=>[r*Math.cos(b)*Math.cos(a),r*Math.sin(b),r*Math.cos(b)*Math.sin(a)];
    if(id===0){
      for(let j=0;j<20;j++)for(let i=0;i<44;i++){
        const a=i/44*tau,b=(j/20-.5)*Math.PI,d=tau/44,h=Math.PI/20;
        face([sphere(a,b),sphere(a+d,b),sphere(a+d,b+h),sphere(a,b+h)],j%5===0?[78,148,133]:glass,true);
      }
      for(let j=-2;j<=2;j++)for(let i=0;i<60;i++)line([sphere(i*tau/60,j*.38,.481),sphere((i+1)*tau/60,j*.38,.481)],[174,191,146],.6);
      for(let j=0;j<8;j++)for(let i=0;i<24;i++)line([sphere(j*tau/8,(i/24-.5)*Math.PI,.48),sphere(j*tau/8,((i+1)/24-.5)*Math.PI,.48)],[163,181,139],.55);
      ring(.95,.058,[.22,.04,-.20],brass,true);ring(.863,.05,[.97,.13,.3],pale,true);
      ring(.78,.045,[-.80,-.12,-.32],bronze);ring(.985,.042,[.05,1.08,-.28],pale,true);
      cylinder(0,0,-1.19,-1.14,.46,.47,bronze);cylinder(0,0,-1.14,-1.09,.45,.32,brass);
      cylinder(0,0,-1.09,-1.04,.28,.18,pale);cylinder(0,0,-1.04,-.89,.12,.078,bronze);cylinder(0,0,.92,1.00,.035,.02,pale);
    }else if(id===1){
      // A section through the curved steps from the shore.
      for(let i=0;i<15;i++){
        const a=-1.05+i*.13,b=a+.13,r=1.20,y=-.63+i*.075;
        const p=(angle,rad,height)=>[Math.sin(angle)*rad,height,Math.cos(angle)*rad-.65];
        const shade=stone.map((v,k)=>v+Math.round(Math.sin(i*1.72+k)*6));
        face([p(a,r-.34,y),p(b,r-.34,y),p(b,r+.32,y),p(a,r+.32,y)],shade);
        face([p(a,r+.32,y),p(b,r+.32,y),p(b,r+.32,-.78),p(a,r+.32,-.78)],[96,108,93]);
        face([p(a,r-.34,-.78),p(a,r+.32,-.78),p(a,r+.32,y),p(a,r-.34,y)],bronze);
        face([p(b,r-.34,y),p(a,r-.34,y),p(a,r-.34,-.78),p(b,r-.34,-.78)],[81,96,88]);
        line([p(a,r-.34,y+.004),p(a,r+.32,y+.004)],pale,.7);
      }
      for(let i=0;i<11;i++){let z=i*.11-.85;line([[-1.28,-.79,z],[-.65,-.79,z+.05]],[92,146,139],.8);}
    }else{
      cylinder(0,0,-.52,-.47,.95,.97,bronze);cylinder(0,0,-.47,-.435,.97,.94,glass);
      const point=(a,b)=>[Math.cos(a)*Math.cos(b)*.92,Math.sin(b)*.92-.43,Math.sin(a)*Math.cos(b)*.92];
      for(let j=0;j<12;j++)for(let i=0;i<30;i++)line([point(j*tau/12,i*Math.PI/60),point(j*tau/12,(i+1)*Math.PI/60)],pale,1);
      for(let j=0;j<5;j++)for(let i=0;i<64;i++)line([point(i*tau/64,j*.30),point((i+1)*tau/64,j*.30)],j===0?pale:brass,.8);
      for(let i=0;i<30;i++){const a=i*2.39996,b=Math.asin((i+.5)/30),p=point(a,b);
        for(const dim of [0,1]){const a=p.slice(),b=p.slice();a[dim]-=.018;b[dim]+=.018;line([a,b],[237,219,168],1.2);}
      }
    }
    return surfaces;
  }
  const models=[0,1,2].map(geometry);
  function paint(canvas,id,yaw,pitch,wire){
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const dpr=Math.min(window.devicePixelRatio||1,2),W=rect.width,H=rect.height;
    if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);}
    const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    const scale=Math.min(H/(id===0?2.54:2.05),W/(id===1?2.95:2.55)),ox=W*.5,oy=H*(id===0?.475:id===1?.49:.5);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,1);shadow.addColorStop(0,'rgba(2,8,7,.6)');shadow.addColorStop(1,'rgba(2,8,7,0)');
    ctx.save();ctx.translate(ox,oy+scale*(id===0?1.12:id===1?.81:.60));ctx.scale(scale*.92,scale*.13);ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
    const transform=v=>rotate(v,yaw,pitch);
    const seen=models[id].map(f=>{const p=f.pts.map(transform);return{f,p,z:p.reduce((s,v)=>s+v[2],0)/p.length}});
    seen.sort((a,b)=>a.z-b.z);
    const project=p=>[ox+p[0]*scale,oy-p[1]*scale];
    ctx.lineJoin='round';
    for(const {f,p} of seen){
      ctx.beginPath();p.forEach((v,i)=>{const [x,y]=project(v);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});
      if(f.w){ctx.strokeStyle='rgb('+f.color+')';ctx.lineWidth=f.w*(H>260?1.2:.88);ctx.stroke();continue;}
      ctx.closePath();
      let n=transform(f.n);if(n[2]<0)n=n.map(v=>-v);
      const l=Math.max(0,-.55*n[0]+.68*n[1]+.48*n[2]);
      const h=Math.max(0,-.34*n[0]+.41*n[1]+.84*n[2]);
      if(wire){ctx.fillStyle='#192624';ctx.strokeStyle=id===0?'#99b09b':'#b4b399';ctx.lineWidth=.6;ctx.fill();ctx.stroke();}
      else{
        const spec=f.metal?95*Math.pow(h,14):14*Math.pow(h,5);
        ctx.fillStyle=ctx.strokeStyle='rgb('+f.color.map((v,i)=>Math.min(255,Math.round(v*(.43+.75*l)+spec*(i===2?.8:1)))).join(',')+')';
        ctx.lineWidth=.55;ctx.fill();ctx.stroke();
      }
    }
  }
  return {paint};
})();
