const Grabado=(()=>{
  const quad='attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const head='precision highp float;\n';
  const noise=`
  float hash(vec2 p){return fract(sin(dot(mod(p,251.),vec2(127.1,311.7)))*4375.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}`;
  const sky=head+noise+`
  varying vec2 uv;uniform sampler2D plate;uniform vec3 forward,right,up;uniform vec2 lens;
  void main(){vec3 d=normalize(forward+(uv.x*2.-1.)*right*lens.x+(uv.y*2.-1.)*up*lens.y);
    float a=atan(d.x,d.z);float u=1.-abs(mod(a/1.82+1.50,2.)-1.);
    float v=clamp(.646-asin(d.y)*.86,0.,1.);vec3 c=texture2D(plate,vec2(u,v)).rgb;
    float haze=exp(-abs(d.y+.02)*11.);c=mix(c,vec3(.31,.43,.42),haze*.18);
    gl_FragColor=vec4(c,.12);}`;
  const vertex=`attribute vec3 p,n,c;attribute vec2 tex;attribute float kind,bend;uniform vec3 eye,forward,right,up;uniform vec2 lens;uniform float t;
  varying vec3 pos,N,col;varying vec2 st;varying float mat;
  void main(){pos=p;
    if(bend>0.){float q=sin(t*1.74+p.z*.42+p.x*.6)*.20+sin(t*.93+p.x*.31-p.z*.29)*.31+.10;
      pos.x+=q*bend;pos.z+=bend*.15*sin(t*1.43+p.x*.61);}
    N=n;col=c;st=tex;mat=kind;vec3 d=pos-eye;float z=dot(d,forward);
    gl_Position=vec4(dot(d,right)/lens.x,dot(d,up)/lens.y,z*1.0017-.23,z);}`;
  const surface=head+noise+`
  uniform sampler2D leftTree,rightTree,globe;uniform vec3 eye;uniform float t;
  varying vec3 pos,N,col;varying vec2 st;varying float mat;
  void main(){vec3 v=normalize(eye-pos),nn=normalize(N),lamp=normalize(vec3(-.6,.89,-.43));if(dot(nn,v)<0.)nn=-nn;
    float diff=max(0.,dot(nn,lamp)),spec=pow(max(0.,dot(nn,normalize(lamp+v))),23.);
    float d=length(pos-eye),fog=1.-exp(-d*.0105);vec3 outC=col;float mark=.26;
    if(mat<.5){
      vec2 q=pos.xz;float grain=noise(q*3.4),patch=noise(q*.40),moss=noise(q*.93);
      float trail=abs(q.x-(1.+1.8*sin(q.y*.145-.35)+.055*q.y));
      float path=1.-smoothstep(.72,1.56,trail+(grain-.5)*.51);
      vec3 earth=mix(vec3(.16,.24,.17),vec3(.42,.48,.30),patch*.7+grain*.3);
      earth=mix(earth,vec3(.52,.56,.34),smoothstep(.65,.94,moss)*.44);
      vec3 sand=mix(vec3(.38,.34,.25),vec3(.66,.62,.44),grain*.5+noise(q*.6)*.5);
      outC=mix(earth,sand,path)*(.69+.40*diff);
      outC*=1.-.24*exp(-dot(q-vec2(3.9,14.),q-vec2(3.9,14.))*.045);
      outC*=.9+.10*noise(q*12.);
    }else if(mat<1.5){
      vec2 q=pos.xz;float wave=sin(q.y*4.9+1.8*sin(q.x*.74+t*.55)+t*.72)*.5+.5;
      float ripple=pow(wave,19.)*(.25+.75*noise(q*vec2(.35,.91)));
      outC=mix(vec3(.075,.21,.23),vec3(.24,.42,.42),noise(q*.15))+.17*ripple;mark=.32;
    }else if(mat<2.5){outC=col*(.83+.28*diff)+vec3(.04,.053,.02);mark=.55;
    }else if(mat<3.5){outC=col*(.50+.67*diff)+vec3(1.,.87,.57)*spec*.92;mark=.87;
    }else if(mat<4.5||mat>8.5){float grit=noise(pos.xz*4.6+pos.yy*2.);outC=col*(.51+.50*diff)*(.85+.28*grit);mark=.70;
    }else if(mat<6.5){vec4 tree=mat<5.5?texture2D(leftTree,st):texture2D(rightTree,st);if(tree.a<.32)discard;
      outC=tree.rgb*(.96+.12*noise(pos.xy*2.3));mark=.59;
    }else if(mat<7.5){vec3 textureColor=texture2D(globe,st).rgb;float rim=pow(1.-abs(dot(nn,v)),2.5);
      outC=textureColor*(.70+.30*diff)+vec3(.40,.63,.53)*rim+vec3(.92,.9,.67)*spec*.35;mark=.80;
    }else{outC=col*(.86+.25*diff);mark=.97;}
    outC=mix(outC,vec3(.27,.39,.39),fog*.74);gl_FragColor=vec4(outC,mark);}`;
  const typeface=head+noise+`
    varying vec2 uv;uniform sampler2D picture,alphabet;uniform vec2 pixels,grid;
    float lum(vec3 c){return dot(c,vec3(.26,.61,.13));}
    void main(){
      vec2 id=floor(uv*grid),mid=(id+.5)/grid;vec4 sampleC=texture2D(picture,mid);
      vec3 c=sampleC.rgb;float b=lum(c),k=sampleC.a;vec2 dp=.72/grid;
      float dx=lum(texture2D(picture,mid+vec2(dp.x,0)).rgb)-lum(texture2D(picture,mid-vec2(dp.x,0)).rgb);
      float dy=lum(texture2D(picture,mid+vec2(0,dp.y)).rgb)-lum(texture2D(picture,mid-vec2(0,dp.y)).rgb);
      float edge=length(vec2(dx,dy)),rnd=hash(id);float tone=clamp(b*1.48+(rnd-.5)*.12,0.,1.);
      float ch=tone<.12?46.:tone<.22?58.:tone<.34?45.:tone<.45?43.:tone<.55?105.:tone<.65?115.:tone<.74?37.:tone<.84?56.:tone<.93?77.:87.;
      if(k<.18&&b<.22)ch=rnd>.98?43.:(rnd>.51?46.:32.);
      if(edge>.055){ch=abs(dx)>abs(dy)*1.8?124.:abs(dy)>abs(dx)*1.8?45.:(dx*dy>0.?92.:47.);}
      if(k>.50&&k<.57)ch=dx>.025?47.:(dx<-.025?92.:(rnd>.35?105.:124.));
      vec2 local=fract(uv*grid);local.y=1.-local.y;
      vec2 glyphUV=(vec2(mod(ch,16.),floor(ch/16.))+local)/vec2(16.,8.);
      float g=texture2D(alphabet,glyphUV).a;
      vec3 paper=c*(k<.18?.67:.43)+vec3(.007,.013,.013);
      vec3 ink=min(vec3(1.),c*(1.46+min(edge,1.)*.35)+vec3(.072,.074,.046));
      vec3 result=mix(paper,ink,g);
      vec4 raw=texture2D(picture,uv);
      float fine=raw.a>.68?(.21+smoothstep(.08,.30,abs(lum(raw.rgb)-b))*.30):.045;
      result=mix(result,raw.rgb,fine);
      float vignette=1.-.17*smoothstep(.22,.74,length((uv-.5)*vec2(.92,1.)));
      gl_FragColor=vec4(result*vignette,1.);
    }`;
  // Only ink touches this pass. It shares the terrain depth buffer, but it does
  // not pass through the landscape's alphabet a second time.
  const plateVertex=`attribute vec3 p;attribute vec2 tex;attribute float lunar;
    uniform vec3 eye,forward,right,up;uniform vec2 lens;varying vec2 st;varying float isMoon;
    void main(){vec3 v=p-eye;float z=dot(v,forward);st=tex;isMoon=lunar;
      gl_Position=vec4(dot(v,right)/lens.x,dot(v,up)/lens.y,lunar>.5?z*.99999:z*1.0017-.23,z);}`;
  const plateColor=head+`uniform sampler2D atlas,moon;varying vec2 st;varying float isMoon;
    void main(){gl_FragColor=isMoon>.5?texture2D(moon,st):texture2D(atlas,st);}`;
  const transfer=head+`uniform sampler2D ink;varying vec2 uv;void main(){gl_FragColor=texture2D(ink,uv);}`;
  function create(canvas){
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});
    if(!gl)return null;
    const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
    const program=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const uniforms={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const name=gl.getActiveUniform(p,i).name;uniforms[name]=gl.getUniformLocation(p,name)}return{p,u:uniforms}};
    const s=program(quad,sky),w=program(vertex,surface),f=program(quad,typeface);
    const plates=program(plateVertex,plateColor),copy=program(quad,transfer);
    const buf=data=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b};
    const screen=buf(new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]));
    const all=Orilla3D.geometry(),count=all.length/13,scene=buf(all);
    const texture=(filter=gl.LINEAR)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);return t};
    const bind=(t,n,u)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,n)};
    function asset(name,placeholder){const t=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(placeholder));const image=new Image();image.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)};image.src='campo/'+name;return t}
    const bg=asset('boveda-celeste.webp',[31,66,77,255]),l=asset('arbol_izquierdo.png',[0,0,0,0]),r=asset('arbol_derecho.png',[0,0,0,0]),orb=asset('cristal.webp',[77,144,133,255]);
    // Premultiplied transparent ink avoids dark fringes on the fine lettering.
    function printTexture(name){
      const tex=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      const image=new Image();
      image.onload=()=>{
        gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
        if(name===Laminas.atlas){
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        }
      };
      image.src='campo/'+name;return tex;
    }
    const atlas=printTexture(Laminas.atlas),moon=printTexture(Laminas.moonImage);
    const population=[Laminas.moon,...Orilla3D.figures];
    const vertices=new Float32Array(population.length*6*6),plateBuffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,plateBuffer);gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW);
    function writePlates(state,forward){
      const depth=f=>(f.x-state.x)*forward[0]+(f.y-state.y)*forward[1]+(f.z-state.z)*forward[2];
      population.sort((a,b)=>depth(b)-depth(a));
      let offset=0;
      for(const figure of population){
        const lunar=figure.cell===-1,pts=Laminas.corners(figure,state);
        const u0=lunar?0:(figure.cell%4)/4,v0=lunar?0:Math.floor(figure.cell/4)/2;
        for(const i of [0,2,1,1,2,3]){
          const u=(i%2)^(figure.flip?1:0),v=Math.floor(i/2);
          vertices.set([...pts[i],u0+u*(lunar?1:.25),v0+v*(lunar?1:.5),Number(lunar)],offset);offset+=6;
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,plateBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
    }
    const a=texture();const g=document.createElement('canvas');g.width=16*24;g.height=8*32;const gc=g.getContext('2d');gc.font='bold 27px monospace';gc.textAlign='center';gc.textBaseline='middle';gc.fillStyle='#fff';for(let i=32;i<127;i++)gc.fillText(String.fromCharCode(i),(i%16+.5)*24,(Math.floor(i/16)+.50)*32);gl.bindTexture(gl.TEXTURE_2D,a);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,g);
    const target=texture(),inkTarget=texture(),fb=gl.createFramebuffer(),depth=gl.createRenderbuffer();let tw=0,th=0;
    function resize(){
      const b=canvas.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.6,2000/b.width);const W=Math.max(2,Math.round(b.width*d)),H=Math.max(2,Math.round(b.height*d));
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
      const rw=Math.max(2,Math.round(b.width*.72)),rh=Math.max(2,Math.round(b.height*.72));
      if(tw!==rw||th!==rh){tw=rw;th=rh;gl.bindTexture(gl.TEXTURE_2D,target);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,tw,th,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindTexture(gl.TEXTURE_2D,inkTarget);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,tw,th,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,tw,th);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Superficie de dibujo incompleta')}
      return b;
    }
    const attrs=new Map();function layout(prog,b,values,stride){
      gl.useProgram(prog.p);gl.bindBuffer(gl.ARRAY_BUFFER,b);
      if(!attrs.has(prog))attrs.set(prog,values.map(([k,n,off])=>[gl.getAttribLocation(prog.p,k),n,off]));
      for(let i=0;i<7;i++)gl.disableVertexAttribArray(i);
      for(const [loc,n,offset] of attrs.get(prog)){if(loc<0)continue;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride*4,offset*4)}
    }
    return function draw(state){
      const b=resize(),sy=Math.sin(state.yaw),cy=Math.cos(state.yaw),sp=Math.sin(state.pitch),cp=Math.cos(state.pitch);
      const dir=[sy*cp,sp,cy*cp],right=[cy,0,-sy],up=[-sy*sp,cp,-cy*sp],eye=[state.x,state.y,state.z],fy=.66;
      const camera=pr=>{gl.uniform3fv(pr.u.forward,dir);gl.uniform3fv(pr.u.right,right);gl.uniform3fv(pr.u.up,up);gl.uniform2f(pr.u.lens,fy*b.width/b.height,fy)};
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);gl.viewport(0,0,tw,th);gl.disable(gl.DEPTH_TEST);
      layout(s,screen,[['a',2,0]],2);camera(s);bind(bg,0,s.u.plate);gl.drawArrays(gl.TRIANGLES,0,6);
      gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.depthFunc(gl.LEQUAL);
      layout(w,scene,[['p',3,0],['n',3,3],['c',3,6],['tex',2,9],['kind',1,11],['bend',1,12]],13);
      camera(w);gl.uniform3fv(w.u.eye,eye);gl.uniform1f(w.u.t,state.windTime);
      bind(l,0,w.u.leftTree);bind(r,1,w.u.rightTree);bind(orb,2,w.u.globe);gl.drawArrays(gl.TRIANGLES,0,count);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);
      layout(f,screen,[['a',2,0]],2);bind(target,0,f.u.picture);bind(a,1,f.u.alphabet);
      gl.uniform2f(f.u.grid,Math.max(44,Math.round(b.width/state.cell)),Math.max(34,Math.round(b.height/(state.cell*1.52))));gl.drawArrays(gl.TRIANGLES,0,6);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,inkTarget,0);
      gl.viewport(0,0,tw,th);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      writePlates(state,dir);
      layout(plates,plateBuffer,[['p',3,0],['tex',2,3],['lunar',1,5]],6);
      camera(plates);gl.uniform3fv(plates.u.eye,eye);bind(atlas,0,plates.u.atlas);bind(moon,1,plates.u.moon);
      gl.drawArrays(gl.TRIANGLES,0,vertices.length/6);
      gl.depthMask(true);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,canvas.width,canvas.height);layout(copy,screen,[['a',2,0]],2);
      bind(inkTarget,0,copy.u.ink);gl.drawArrays(gl.TRIANGLES,0,6);gl.disable(gl.BLEND);
    };
  }
  return{create};
})();
