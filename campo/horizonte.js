/* The ten distant plates travel with the sky. Near scenery stays in the game's
   depth-tested renderer so walking, occlusion and collision still agree. */
const Horizonte = (() => {
  const ids=['cielo','estrellas','cartografia','montanas','agua','aro_base','esfera','luna','reticula','aro_frente'];
  const depths=[-1600,-1550,-1500,-1100,-900,-450,-410,-400,-390,-350];
  const modes=['mixta','vector','texto'];
  let config={mode:'mixta',spread:28,hidden:[]};
  try{Object.assign(config,JSON.parse(sessionStorage.getItem('obs.campo.v1')||'{}'))}catch{}
  if(!modes.includes(config.mode))config.mode='mixta';
  const skip=new Set(Array.isArray(config.hidden)?config.hidden:[]);
  let charts=null,rendered=null,revision=0;
  const sprite=new Image();
  sprite.onload=()=>{revision++;rendered=null};sprite.src='campo/placas.png';
  function build(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const result=[];
    for(const landmark of [true,false]){
      ctx.fillStyle='#0a1a21';ctx.fillRect(0,0,w,h);
      ids.forEach((id,i)=>{
        if(skip.has(id)||(!landmark&&(i===2||i>=5)))return;
        const f=(depths[i]+1600)/1650;
        const shift=(Number(config.spread)||0)/100*(f-.58);
        const dx=i===0?0:shift*63*w/1600,dy=i===0?0:shift*39*h/1000;
        ctx.drawImage(sprite,0,300*i,480,300,dx,dy,w,h);
      });
      const data=ctx.getImageData(0,0,w,h).data,col=new Uint32Array(w*h),ink=new Uint32Array(w*h),letters=new Uint8Array(w*h);
      for(let j=0;j<col.length;j++){
        const k=j*4,r=data[k],g=data[k+1],b=data[k+2];col[j]=r*65536+g*256+b;
        const gradient=j%w?Math.abs(g-data[k-3]):0;
        letters[j]=Math.min(5,Math.floor((r*.24+g*.64+b*.12+gradient*2)/43));
        ink[j]=(Math.min(255,r*1.25+15)|0)*65536+(Math.min(255,g*1.24+15)|0)*256+(Math.min(255,b*1.19+11)|0);
      }
      result.push({col,ink,letters});
    }
    return result;
  }
  return {
    get mode(){return config.mode},
    cycle(){config.mode=modes[(modes.indexOf(config.mode)+1)%3];try{sessionStorage.setItem('obs.campo.v1',JSON.stringify(config))}catch{}},
    plates(w,h){
      if(!sprite.complete||!sprite.naturalWidth)return null;
      const key=[w,h,revision].join('/');
      if(key!==rendered){charts=build(w,h);rendered=key}
      return charts;
    }
  };
})();
