const Orilla3D=(()=>{
  const TAU=Math.PI*2,center=[3.5,15.8],water=-.82;
  const pathX=z=>1+1.8*Math.sin(z*.145-.35)+.055*z;
  const oldLand=(x,z)=>1.15+.36*Math.sin(z*.19)+.40*Math.sin(x*.25+z*.10)+.14*Math.sin(x*.54-z*.24)-2.5*Math.pow((x*x/460+(z-1)*(z-1)/1250),1.65);
  const land=(x,z)=>{const blend=Math.max(0,Math.min(1,(z-25)/12));const valley=1.0+.34*Math.sin(z*.19)+.32*Math.sin(x*.25+z*.1)+Math.max(0,Math.abs(x-pathX(z))-8)*.16+4.0*Math.exp(-Math.pow((z-76)/15,2))*(.45+Math.min(1,Math.abs(x-pathX(z))/18));return oldLand(x,z)*(1-blend)+valley*blend;};
  const base=land(...center)+.32;
  const stair=(x,z)=>{let r=Math.hypot(x-center[0],z-center[1]);return r<4.4?base+Math.min(7,Math.floor((4.4-r)/.29))*.135:-100};
  const floor=(x,z)=>Math.max(land(x,z),stair(x,z));
  const trees=[[-6.3,7.2,6.6,0], [9,7,5.5,1],[-9,12,6.8,1],[12,17,5.1,0],[-13,22,6,0],[12,-5,7,1],[-11,-8,6,0],[-3,-16,5.5,1],[17,0,6.2,0],[6,26,4.4,1],[-8,26,5,1],[19,12,5,1],[-9,39,7,0],[12,44,6,1],[-7,53,5,1],[15,59,6,0],[-8,67,5,1],[17,74,5,0],[-5,85,4,1],[19,92,5,1]];
  const figures=Laminas.populate(pathX,floor);
  function canWalk(x,z){
    if(x < -40 || x > 45 || z < -38 || z > 193)return false;
    if(land(x,z)<water+.075&&stair(x,z)<water+.075)return false;
    if(Math.hypot(x-center[0],z-center[1])<.77)return false;
    return !trees.some(([a,b])=>Math.hypot(x-a,z-b)<.34) && !figures.some(f=>Laminas.blocks(f,x,z));
  }
  function geometry(detailOnly=false){
    const buf=[];let seed=20111;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
    const rgb=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];
    const stone=rgb('777b62'),bronze=rgb('9e784b'),brass=rgb('dfbb77'),bright=rgb('f5dba2'),earth=rgb('536b4c'),sea=rgb('285a64'),ivory=rgb('ecdda1');
    const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
    const normal=(a,b,c)=>{const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);return norm([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]])};
    const vert=(p,n,c,uv,t,w=0)=>buf.push(...p,...n,...c,...uv,t,w);
    function tri(a,b,c,color,type,n,uvs=[[0,0],[1,0],[0,1]]){
      const f=n||normal(a,b,c);[a,b,c].forEach((p,i)=>vert(p,f,color,uvs[i],type));
    }
    function quad(a,b,c,d,col,kind){const n=normal(a,b,c);tri(a,b,c,col,kind,n);tri(a,c,d,col,kind,n)}
    const g=(x,z)=>[x,land(x,z),z];
    if(!detailOnly)for(let z=-40;z<194;z+=1)for(let x=-40;x<45;x+=1)quad(g(x,z),g(x,z+1),g(x+1,z+1),g(x+1,z),earth,0);
    quad([-130,water,-130],[-130,water,220],[130,water,220],[130,water,-130],sea,1);
    const cyl=(r,rr,y,yy,col,type,n=detailOnly?32:96)=>{
      const p=(a,h,r)=>[center[0]+Math.cos(a)*r,h,center[1]+Math.sin(a)*r];
      for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n;
        quad(p(a,y,r),p(a,yy,rr),p(b,yy,rr),p(b,y,r),col,type);
        tri([center[0],yy,center[1]],p(b,yy,rr),p(a,yy,rr),col,type,[0,1,0]);
      }
    };
    for(let i=0;i<8;i++){const r=4.4-i*.29,h=base+i*.135;cyl(r,r,h-(i?.135:1.55),h,stone.map((v,k)=>v*(.83+i*.017)),4)}
    const plinth=base+7*.135;
    cyl(.95,.90,plinth,plinth+.3,bronze,3);cyl(.80,.48,plinth+.30,plinth+.68,brass,3);cyl(.44,.27,plinth+.64,plinth+1.20,bronze,3);
    const oy=plinth+5.23;
    const turn=(v,yaw,roll,pitch)=>{const[x,y,z]=v,u=x*Math.cos(roll)-y*Math.sin(roll),q=y*Math.cos(roll)+x*Math.sin(roll),w=z*Math.cos(pitch)+q*Math.sin(pitch),v2=q*Math.cos(pitch)-z*Math.sin(pitch);
      return [center[0]+u*Math.cos(yaw)+w*Math.sin(yaw),oy+v2,center[1]-u*Math.sin(yaw)+w*Math.cos(yaw)]};
    function ring(r,t,pose,col,grad){
      const p=(a,rad,z)=>turn([Math.cos(a)*rad,Math.sin(a)*rad,z],...pose);
      const n=detailOnly?76:144,half=t*.40;
      for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n;
        for(const z of [-half,half])quad(p(a,r,z),p(b,r,z),p(b,r-t,z),p(a,r-t,z),col,3);
        for(const rad of [r,r-t])quad(p(a,rad,-half),p(b,rad,-half),p(b,rad,half),p(a,rad,half),bronze,3);
        if(grad){const w=.0038,len=t*(i%6===0?.89:i%2===0?.62:.35);
          for(const z of [half+.006,-half-.006])quad(p(a,r-.01,z),p(a+w,r-.01,z),p(a+w,r-len,z),p(a,r-len,z),i%6===0?ivory:bronze,8);}
      }
    }
    ring(4.35,.20,[-.12,-.06,.02],brass,true);ring(4.03,.115,[.83,.24,.13],bright,true);
    ring(3.83,.12,[-.98,-.28,-.11],bronze,true);ring(4.52,.082,[.12,.36,.95],brass,true);
    const sp=(a,b)=>{const n=[Math.cos(b)*Math.sin(a),Math.sin(b),-Math.cos(b)*Math.cos(a)];return{p:[center[0]+n[0]*2.52,oy+n[1]*2.52,center[1]+n[2]*2.52],n,uv:[.5+n[0]*.49,.5-n[1]*.49]}};
    for(let j=0;j<28;j++)for(let i=0;i<64;i++){let a=i*TAU/64,b=(j/28-.5)*Math.PI,d=TAU/64,e=Math.PI/28;
      const A=sp(a,b),B=sp(a+d,b),C=sp(a+d,b+e),D=sp(a,b+e);
      [A,B,C,A,C,D].forEach(v=>vert(v.p,v.n,[1,1,1],v.uv,7));}
    // Structures and wildlife share the terrain coordinates in both renderers.
    // Buildings are assembled as parallel, spaced vertical plates. The
    // separate surfaces remain visible when the camera moves around them.
    function box(x,z,w,d,h,col,offset=0){
      const y=land(x,z)+offset;
      for(let layer=0;layer<5;layer++){
        const depth=z-d/2+d*layer/4,shade=.72+layer*.045;
        quad([x-w/2,y,depth],[x-w/2,y+h,depth],[x+w/2,y+h,depth],[x+w/2,y,depth],col.map(v=>v*shade),4);
      }
      for(const side of [-1,1]){
        const a=x+side*w/2;
        for(let level=0;level<4;level++){
          const yy=y+h*(.12+level*.25);
          quad([a,yy,z-d/2],[a,yy+.065,z-d/2],[a,yy+.065,z+d/2],[a,yy,z+d/2],col,4);
        }
      }
    }
    for(let i=0;i<24;i++){let z=103+Math.floor(i/6)*10, side=i%2?-1:1, x=pathX(z)+side*(5+Math.floor((i%6)/2)*7),h=5+(i*13%17);box(x,z,3.8,4.2,h,i%3?rgb('496a75'):rgb('668987'));for(let j=1;j<Math.floor(h/2);j++){let y=land(x,z)+j*2;quad([x-1.5,y,z-2.11],[x-1.5,y+.13,z-2.11],[x+1.5,y+.13,z-2.11],[x+1.5,y,z-2.11],rgb('a0e6d9'),8)}}
    // A second district opens beyond the first city, keeping the route clear.
    for(let i=0;i<20;i++){const z=145+Math.floor(i/4)*10,side=i%2?1:-1,x=pathX(z)+side*(7+Math.floor(i%4/2)*8),h=5+(i*7%14);box(x,z,3.8,4,h,i%2?rgb('456772'):rgb('66817d'));for(let j=2;j<h;j+=3){const y=land(x,z)+j;quad([x-1.4,y,z-2.01],[x-1.4,y+.12,z-2.01],[x+1.4,y+.12,z-2.01],[x+1.4,y,z-2.01],rgb('aadbd3'),8)}}
    // Low shrubs and flowers provide distinct vegetation beside the route.
    for(let i=0;i<180;i++){const z=34+rand()*65,side=i%2?1:-1,x=pathX(z)+side*(2.5+rand()*12),y=land(x,z),h=.35+rand()*.65,r=.22+rand()*.35;const col=i%3?rgb('637e55'):rgb('9a8b64');for(let j=0;j<5;j++){const a=j*TAU/5,b=(j+1)*TAU/5;tri([x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x,y+h,z],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],col,4)}if(i%4===0)tri([x-.12,y+h,z],[x+.12,y+h,z],[x,y+h+.25,z],rgb('e1c68a'),8);}
    if(detailOnly)return new Float32Array(buf);
    const grassColors=['879051','526d49','9a9b5b','738e5d','bbaf70','517d61'].map(rgb);
    const grass=(x,z,baseY,h,theta,col)=>{
      const wd=h*(.035+rand()*.044),dx=Math.cos(theta)*wd,dz=Math.sin(theta)*wd,lean=h*(rand()-.45)*.50;
      const l=[x-dx,baseY,z-dz],r=[x+dx,baseY,z+dz],m=[x+lean*.42+dx*.42,baseY+h*.62,z+dz*.65],k=[x+lean*.42-dx*.42,baseY+h*.62,z-dz*.65],tip=[x+lean,baseY+h,z+dz*1.35];
      const n=[-.15,.83,-.35],dark=col.map(v=>v*.60);for(const [p,c,w] of [[l,dark,0],[r,dark,0],[m,col,.42],[l,dark,0],[m,col,.42],[k,col,.42],[k,col,.42],[m,col,.42],[tip,col,1]])vert(p,n,c,[0,0],2,w*h);
    };
    for(let i=0;i<19000;i++){const x=rand()*70-35,z=rand()*155-23,y=land(x,z),path=Math.abs(x-pathX(z)),patch=.75+.21*Math.sin(x*.72+z*.39);
      if(y<water-.13||stair(x,z)>y||path<.90+rand()*.7||rand()>patch)continue;
      let h=(.22+rand()*.55)*(y<water+.3?1.50:1),col=grassColors[Math.floor(rand()*grassColors.length)];
      for(let j=0;j<3;j++){const a=x+(rand()-.5)*.24,b=z+(rand()-.5)*.24;grass(a,b,land(a,b)-.04,h*(.78+rand()*.42),rand()*TAU,col);}
    }
    for(let i=0;i<820;i++){
      const z=rand()*150-21,x=pathX(z)+(rand()-.5)*3.3,y=land(x,z);
      if(y<water||stair(x,z)>y)continue;
      const r=.025+rand()*.073,p=[x,y+.048,z];tri([x-r,y,z-r*.6],p,[x+r,y,z+.03],stone,4);
    }
    for(const [x,z,h,type] of trees){const w=h*(type?1.16:.86),y=land(x,z)-.06,a=.18*Math.sin(x),dx=Math.cos(a)*w*.5,dz=Math.sin(a)*w*.5;
      for(const [side,v] of [[-1,1],[1,1],[1,0],[-1,1],[1,0],[-1,0]])vert([x+side*dx,y+(1-v)*h,z+side*dz],[0,0,-1],[1,1,1],[(side+1)/2,v],5+type,(1-v)*.25);
    }
    return new Float32Array(buf);
  }
  return{geometry,land,floor,canWalk,stair,center,trees,water,pathX,figures};
})();
