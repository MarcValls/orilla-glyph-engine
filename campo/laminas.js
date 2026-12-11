/* Dibujos ya impresos. La huella que detiene el paseo pertenece al mundo,
   nunca al rectángulo transparente usado para proyectar la tinta. */
const Laminas = (() => {
  const tile = 512;
  const atlas = 'figuras-grabadas.png', moonImage = 'luna-grabada.png';
  const residents = [
    ['vera', 6, 2], ['ivo', 39, -2.4], ['lira', 76, 2.2],
    ['noa', 116, -2.2], ['elio', 169, 2.3]
  ];
  function populate(pathX, floor) {
    const people = residents.map(([id,z,offset],cell) => {
      const x = pathX(z) + offset;
      return {id, cell, x, z, y:floor(x,z), size:2.05, foot:492/tile, radius:[.35,.35]};
    });
    const deer = [[-5,38],[10,49],[-4,62],[17,84],[2,94]].map(([x,z],i) =>
      ({id:'corzo-'+i, cell:5, x,z, y:floor(x,z), size:1.55, foot:492/tile, radius:[.58,.38], flip:i%2===1}));
    const birds = Array.from({length:9},(_,i) => {
      const z=43+i*7, x=pathX(z)+(i%2?7:-7);
      return {id:'garza-'+i, cell:6, x,z, y:floor(x,z)+5+i%3, size:1.82, foot:.5, flip:i%2===0};
    });
    return [...people,...deer,...birds];
  }
  // Coordenadas finitas: al caminar la Luna cambia de alineación con los aros.
  const moon = {id:'luna',cell:-1,x:4,y:139,z:298,size:38,foot:.5};
  function blocks(figure,x,z) {
    if (!figure.radius) return false;
    const dx=(x-figure.x)/figure.radius[0], dz=(z-figure.z)/figure.radius[1];
    return dx*dx+dz*dz<1;
  }
  function corners(figure,state) {
    const dx=figure.x-state.x, dz=figure.z-state.z, distance=Math.hypot(dx,dz)||1;
    const rx=dz/distance, rz=-dx/distance, half=figure.size*.5;
    let ux=0, uy=1, uz=0, lift=0, lean=0;
    if (figure.cell===-1) {
      const dy=figure.y-state.y, length=Math.hypot(distance,dy);
      ux=-dx/distance*dy/length; uy=distance/length; uz=-dz/distance*dy/length;
    } else {
      const phase=state.motionTime*1.35+figure.z*.13;
      if (figure.cell===6) lift=.10*Math.sin(phase);
      else lean=(figure.cell===5?.012:.018)*Math.sin(phase);
    }
    return [[-1,0],[1,0],[-1,1],[1,1]].map(([side,v]) => {
      const h=(figure.foot-v)*figure.size, span=side*half+lean*(1-v);
      return [figure.x+rx*span+ux*h,figure.y+lift+uy*h,figure.z+rz*span+uz*h];
    });
  }
  function tileRect(cell) {
    return [(cell%4)*tile,Math.floor(cell/4)*tile,tile,tile];
  }
  return {atlas,moonImage,moon,populate,blocks,corners,tileRect};
})();
