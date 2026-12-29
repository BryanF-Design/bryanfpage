/* Geometría paramétrica original de BryanF · laboratorio privado.
   Unidades de estudio. X derecha, Y arriba, Z hacia la cámara. Sin texturas externas. */
(function (scope) {
'use strict';
const PI = Math.PI, TAU = PI*2, cos=Math.cos, sin=Math.sin;
const add = (a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub = (a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const norm = a=>scale(a,1/(Math.hypot(...a)||1));
const cross = ([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const polar=(r,t,z=0)=>[r*cos(t),r*sin(t),z];
const rz=([x,y,z],a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z];
const blend=(a,x,b,y)=>[a[0]*x+b[0]*y,a[1]*x+b[1]*y,a[2]*x+b[2]*y];
const zero=[0,0,0];
const palette = [
 ['Titanio',0x474653,.95,.26],['Rodio',0xb9bacc,1,.13],['Cristal',0x101018,.25,.12],
 ['Lima',0xbafb36,.23,.18],['Violeta',0x723bfa,.62,.24],['Filamento',0xc2ff3b,.08,.26],
 ['Obsidiana',0x191623,.93,.3],['Amatista',0x9965ff,.66,.18],['Sensor',0x18172c,.74,.08],
 ['Esmeril',0x8572ff,.81,.46],['Porcelana',0xe4e0f3,.61,.21],['Pantalla',0x101014,.04,.24]
];
const specs={width:6.72,height:5.6,f:11.8,screen:[2.016,4.368,.268,.134],plate:[2.176,4.528,.348]};
function build(variant,hi=false){
  const parts=[];
  function mesh(name,group,material){
    const v=[],idx=[];
    const part={name,group,material,v,idx}; parts.push(part);
    function pt(p,n,u=0,t=0){v.push(...p,...n,u,t,material);return v.length/9-1}
    function quad(a,b,c,d,flip=false){if(flip) idx.push(a,c,b,a,d,c); else idx.push(a,b,c,a,c,d)}
    return {v,idx,pt,quad};
  }
  // Perfil del marco. Las aristas tienen normales propias para no redondear la cara.
  function corners(w,h,r,n=10){
    const pts=[];
    for(let k=0;k<4;k++) {
      const sx=k===0||k===3?1:-1, sy=k<2?1:-1;
      for(let i=0;i<=n;i++){
        const a=(k+i/n)*PI/2, x=cos(a), y=sin(a);
        pts.push([sx*(w/2-r)+r*x,sy*(h/2-r)+r*y,x,y]);
      }
    }
    return pts;
  }
  function profile(name,g,m,wh,rows,origin=zero,seg=10){
    const o=mesh(name,g,m), ps=corners(...wh,seg), ring=ps.length;
    for(let j=0;j<rows.length;j++){
      const [offset,z,a]=rows[j],c=cos(a*PI/180), s=sin(a*PI/180);
      for(let i=0;i<ring;i++){
        const [x,y,nx,ny]=ps[i];
        o.pt(add(origin,[x+offset*nx,y+offset*ny,z]),[nx*c,ny*c,s],i/ring,j/(rows.length-1));
        if(j) {
          const k=j*ring+i,b=j*ring+(i+1)%ring;
          o.quad(k-ring,b-ring,b,k);
        }
      }
    }
  }
  function face(name,g,m,wh,z,origin=zero,back=false,seg=10){
    const o=mesh(name,g,m),ps=corners(...wh,seg), N=[0,0,back?-1:1];
    o.pt(add(origin,[0,0,z]),N,.5,.5);
    for (let i=0;i<ps.length;i++){
      let [x,y]=ps[i]; o.pt(add(origin,[x,y,z]),N,x/wh[0]+.5,.5-y/wh[1]);
      const b=(i+1)%ps.length+1; if(back)o.idx.push(0,b,i+1);else o.idx.push(0,i+1,b);
    }
  }
  const w=specs.plate, sf=specs.screen;
  profile('Chasis','phone',0,w,[[-.054,-.118,-90],[-.025,-.113,-55],[-.007,-.100,-24],[0,-.085,0],[0,.071,0],[-.004,.089,20],[-.016,.106,50],[-.031,.112,85]]);
  profile('Filo frontal','phone',1,w,[[-.003,.084,14],[-.006,.093,30],[-.014,.104,49],[-.026,.112,75],[-.037,.114,90]]);
  profile('Bisel posterior','phone',1,w,[[-.052,-.120,-90],[-.027,-.116,-51],[-.006,-.101,-28],[-.001,-.088,-12]]);
  profile('Junta de pantalla','phone',2,w,[[-.028,.113,18],[-.032,.124,52],[-.046,.131,80],[-.079,.132,90],[-.088,.131,92]]);
  profile('Reflejo perimetral','phone',1,w,[[-.040,.131,77],[-.043,.132,77],[-.047,.1327,88]]);
  face('Dorso','phone',6,[2.081,4.433,.300],-.118,zero,true);
  face('Pantalla','phone',11,sf.slice(0,3),sf[3]);
  // Teclas de dos acabados, ranuras aislantes y puerto ovalado.
  function key(y,h,sign,m,index) {
    const sw=[.063,h,.031], p=[sign*1.080,y,-.010];
    profile('Tecla '+index,'phone',m,sw,[[-.01,-.038,-90],[0,-.023,0],[0,.022,0],[-.009,.039,82]],p,5);
    face('Tecla superficie '+index,'phone',m,[.045,h-.018,.021],.039,p,false,5);
  }
  key(1.17,.22,-1,3,1); key(.65,.38,-1,1,2); key(.140,.38,-1,1,3); key(.48,.64,1,1,4);
  const marks=mesh('Antenas','phone',6);
  for(const s of [-1,1])for(const t of [-1,1]){
    const b=marks.v.length/9;
    for(const [dy,z] of [[-.018,-.084],[.018,-.084],[.018,.077],[-.018,.077]])marks.pt([s*1.089,t*1.63+dy,z],[s,0,0]);
    marks.quad(b,b+1,b+2,b+3,s<0);
  }
  function pill(name,where,sx,sz,ma) {
    const o=mesh(name,'phone',ma),p=corners(sx,sz,sz*.499,5),N=[0,-1,0];
    o.pt(where,N);
    p.forEach(([x,z],i)=>{o.pt(add(where,[x,0,z]),N);o.idx.push(0,i+1,(i+1)%p.length+1)});
  }
  pill('Puerto',[0,-2.265,-.008],.29,.09,2);
  for(const s of [-1,1])for(let i=0;i<5;i++)pill('Altavoz '+s+' '+i,[s*(.25+i*.086),-2.265,-.007],.049,.048,2);
  // Lente sobre el plano del display. La versión web conserva la isla negra en HTML.
  function ball(name,g,m,p,r,n=20,ratio=1) {
    const o=mesh(name,g,m), l=n/2;
    for(let i=0;i<=l;i++)for(let j=0;j<n;j++){
      const phi=i*PI/l,t=j*TAU/n, v=polar(sin(phi),t,cos(phi));
      o.pt(add(p,[r*v[0],r*v[1],ratio*r*v[2]]),norm([v[0],v[1],v[2]/ratio]),j/n,i/l);
      if(i){
        const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;
        if(i>1)o.idx.push(a,a+n,b); if(i<l)o.idx.push(b,a+n,b+n);
      }
    }
  }
  face('Isla','sensor',2,[.539,.141,.07],.139,[0,2.038,0],false,8);
  ball('Lente','sensor',8,[.188,2.038,.140],.045,12,.12);
  // Base de Frenet transportada con eje auxiliar fijo. Secciones redondeadas y líneas de acabado.
  function field(fn,twist,n){
    const frames=[];
    for(let i=0;i<n;i++){
      const t=TAU*i/n,c=fn(t),T=norm(sub(fn(t+.0005),fn(t-.0005))),U=norm(cross(T,[0,0,1])),V=cross(U,T),a=twist(t);
      frames.push({c,u:blend(U,cos(a),V,sin(a)),v:blend(V,cos(a),U,-sin(a)),t});
    }
    return frames;
  }
  function sweep(name,g,m,frames,fn,count,closed=true) {
    const o=mesh(name,g,m), n=frames.length;
    const points=[];
    for(let i=0;i<n;i++) {
      const {c,u,v,t}=frames[i];
      for(let j=0;j<count;j++){
        const [x,y]=fn(j/(closed?count:count-1),t);
        points.push(add(c,blend(u,x,v,y)));
      }
    }
    for(let i=0;i<n;i++)for(let j=0;j<count;j++){
      const k=i*count+j, b=((i+1)%n)*count+j, e=((i+n-1)%n)*count+j;
      const d=closed||j+1<count?i*count+(j+1)%count:k, f=closed||j>0?i*count+(j+count-1)%count:k;
      const tangent=sub(points[b],points[e]), span=sub(points[d],points[f]);
      o.pt(points[k],norm(cross(tangent,span)),i/n,j/(closed?count:count-1));
      if(closed||j<count-1)o.quad(k,b,((i+1)%n)*count+(j+1)%count,d);
    }
  }
  function tube(name,g,m,frames,r,offX=0,offY=0,seg=8){
    sweep(name,g,m,frames,a=>[offX+r*cos(a*TAU),offY+r*sin(a*TAU)],seg);
  }
  // A. Una sola cinta torcida, lacada por ambos lados y con nervaduras longitudinales.
  const steps=hi?256:132;
  if(variant==='a'){
    const fx=t=>rz([3.05*cos(t)+.142*sin(2*t),1.53*sin(t)+.208*sin(3*t+.7),-2.21-.784*sin(t+.1)+.26*cos(2*t-.25)],.466);
    const belt=field(fx,t=>1.47*PI+2*t+.535*sin(3*t+.30),steps);
    const signed=(n,e)=>Math.sign(n)*Math.pow(Math.abs(n),e);
    const width=t=>.458+.067*Math.cos(2*t+.9), height=.119;
    sweep('Cinta de aluminio anodizado','orbit',4,belt,(a,t)=>[width(t)*signed(cos(TAU*a),.58),height*signed(sin(TAU*a),.74)],hi?40:24);
    for(const s of [-1,1]) {
      sweep('Canto pulido '+s,'orbit',1,belt,(a,t)=>[s*(width(t)-.008)+.022*cos(a*TAU),.056*sin(a*TAU)],8);
      function stripe(name,key,l,h,z,count){
        sweep(name+' '+s,'orbit',key,belt,(a,t)=>{
          const x=l+a*(h-l), y=height*Math.pow(1-Math.pow(Math.abs(x),2/.58),.74/2);
          return [width(t)*x,s*(y+z)];
        },count,false);
      }
      stripe('Junta oscura',6,-.643,-.174,.0045,8);
      stripe('Carril de luz',3,-.592,-.221,.009,7);
      stripe('Filamento de luz',5,-.540,-.522,.012,2);
      stripe('Listón de rodio',1,.611,.744,.005,5);
      stripe('Pespunte',1,.51,.543,.005,2);
    }
    const line=field(t=>add(fx(t),rz([.579*cos(t),.586*sin(t),-.079],.466)),t=>0,steps);
    tube('Traza de luz','trace',5,line,.011);
    tube('Traza de plata','trace',1,line,.008,.058);
    ball('Perla izquierda','trace',1,[-2.594,.67,-.45],.152,24);
    ball('Perla verde','trace',3,[2.314,-.961,-.31],.191,24);
    ball('Satélite','trace',1,[2.64,-.799,-.58],.073,16);
  }
  // B. Capas de ingeniería y obturador graduado. Cada aro tiene profundidad y chaflán.
  if(variant==='b'){
    const unit=[2.183,4.535,.345];
    for(let i=0;i<3;i++){
      const g='layer'+i, material=[4,1,3][i];
      profile('Marco '+i,g,material,unit,[[-.053,-.067,-90],[-.021,-.067,-90],[-.006,-.060,-40],[0,-.049,0],[0,.045,0],[-.009,.059,45],[-.023,.066,90],[-.061,.066,90],[-.078,.055,136],[-.086,.044,180],[-.086,-.048,180],[-.076,-.061,217],[-.053,-.067,270]]);
      profile('Junta de capa '+i,g,6,unit,[[.001,-.043,0],[.001,.004,0]]);
      profile('Reflejo de capa '+i,g,i===1?5:1,unit,[[-.025,.0665,90],[-.035,.0665,90]]);
    }
    const b=field(t=>polar(2.61,t,0),t=>0,steps);
    tube('Óptica exterior','orbit',1,b,.034);
    tube('Eje concéntrico','orbit',4,b,.102,-.198,0,14);
    tube('Contraste interior','orbit',6,b,.056,-.29,.003);
    tube('Grabado','orbit',5,b,.015,-.253,.087);
    const o=mesh('Índice del dial','trace',7),o2=mesh('Marcas de los casos','trace',5);
    for(let i=0;i<120;i++) {
      const x=i%20===0?o2:o,k=x.v.length/9, a=i*TAU/120;
      const r=i%20===0?2.945:i%5===0?2.85:2.765, d=i%20===0?.012:.0045;
      for(const [radius,t] of [[2.692,a-d],[r,a-d],[r,a+d],[2.692,a+d]]) x.pt(polar(radius,t,.02),[0,0,1]);
      x.quad(k,k+1,k+2,k+3);
    }
    ball('Indicador de posición','trace',3,polar(2.606,.26,.03),.146,24);
    ball('Contrapeso','trace',1,polar(2.61,PI+.23,0),.107,20);
  }
  // C. Aro de cerámica con surco fino, soporte estático de bajo movimiento.
  if(variant==='c'){
    const c=field(t=>polar(2.10,t,-1.42),t=>0,steps);
    // Cojín anular con estrías concéntricas. La apertura queda detrás del cristal.
    const section=(a)=>[.61*cos(a*TAU),.26*sin(a*TAU)];
    sweep('Disco de zafiro','orbit',9,c,section,hi?48:32);
    const line=field(t=>polar(2.811,t,-1.411),t=>0,steps);
    tube('Contraluz de lima','trace',5,line,.016);
    tube('Filo de moldeo','trace',1,c,.035,.616,.018);
    for(let i=0;i<3;i++){
      const alpha=[.51,.68,2.685][i];
      tube('Inserto '+i,'orbit',i===2?3:1,c,i===2?.026:.012,.611*cos(alpha),.267*sin(alpha));
    }
    ball('Referencia lima','trace',3,polar(2.818,2.49,-1.35),.128,24);
    ball('Referencia rodio','trace',1,polar(2.819,-.65,-1.35),.193,28);
  }
  return parts;
}
// La cámara de las tres variantes se comparte con el cristal DOM y la exportación.
function pose(v,x=0,y=0,t=1,turn=0){
  const q=1-t;x*=t;y*=t;
  const pa=v==='a'?[.119,-.322,-.165,0,.012,.058]:
    v==='b'?[.129,.488,.127,.672,.045,.345]:
    [.049,-.149,-.057,.028,.012,.037];
  const phone=[pa[0]-.21*y+.047*q,pa[1]+.432*x+(v==='b'?.36:-.275)*q,pa[2]+.046*x-.058*q,pa[3]+.065*x,pa[4]+.07*y-.161*q,pa[5]+.18*q];
  const orbit=v==='b'?[.125+.105*y,-.235-.142*x,.093+q*.39+turn*.29,.082,-.014,-2.65]:
    [-.061*y,-.086*x,.068*x-.256*q+turn*.048,0,0,-q*.42];
  const trace=orbit.slice();
  trace[2]+=turn*(v==='b'?.49:.034)+.181*q;
  const state={phone,sensor:phone,orbit,trace};
  if(v==='b')for(let i=0;i<3;i++){
    const d=i+1, k=Math.min(1.51,1+.42*q+.49*x+.18*Math.abs(turn));
    state['layer'+i]=[phone[0]-.018*d,phone[1]+.024*d,phone[2]+.063*d*k,phone[3]-d*.527*k,phone[4]-d*.043,phone[5]-d*.65];
  }
  return state;
}
function matrix([x,y,z]){
  const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);
  return [e*c,f*c,-d, e*d*b-f*a,f*d*b+e*a,c*b, e*d*a+f*b,f*d*a-e*b,c*a];
}
const api={build,pose,matrix,specs,palette};
if(typeof module!=='undefined' && module.exports)module.exports=api;else scope.BFGeometry=api;
})(globalThis);
