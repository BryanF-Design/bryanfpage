/* Motor de iluminación del laboratorio de BryanF. WebGL 2, 3 a 6 llamadas por cuadro.
   No carga mapas de entorno. Superficies e iluminación se calculan en el espacio de la cámara. */
(function(scope){
'use strict';
const VS = '#version 300 es\n'+String.raw`
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in float material;
uniform mat3 turn;
uniform vec3 move;
uniform vec3 cam;
out vec3 P;
out vec3 N;
out vec2 coord;
flat out int id;
void main(){
  P = turn*point + move;
  N = turn*normal;
  coord=uv;
  id=int(material+.5);
  gl_Position=vec4(P.x*cam.z/cam.x, P.y*cam.z/cam.y, -P.z*1.78, cam.z-P.z);
}
`;
const FS='#version 300 es\n'+String.raw`
precision highp float;
in vec3 P;
in vec3 N;
in vec2 coord;
flat in int id;
uniform vec3 cam;
uniform float shift;
uniform float phase;
uniform float body;
out vec4 outColor;
float sat(float x){return clamp(x,0.,1.);}
float pow5(float x){float q=x*x;return q*q*x;}
float strip(float p,float mid,float w,float blur){
    float d=abs(p-mid);
    return 1.-smoothstep(max(0.,w-blur),w+blur,d);
}
vec3 studio(vec3 r,vec3 p,float rough){
    // Fresnel de la arista bajo dos cajas blancas, relleno frío y luz de contra violeta.
    float s=rough*.41+.012;
    float u=r.x+.22*r.z+.134*p.x+.114*p.y+shift;
    float v=r.y+.222*r.x+.079*p.y-.056*p.x;
    float w=r.z-.272*r.y+.06*p.x;
    float a=smoothstep(-.48,.86,v);
    vec3 light=mix(vec3(.021,.022,.041),vec3(.195,.211,.291),a);
    light*=.68+.32*smoothstep(-1.,.64,r.z);
    light+=vec3(.16,.064,.56)*smoothstep(.13,.96,-u)*smoothstep(-.25,1.,-r.y);
    light+=vec3(.24,.18,.44)*strip(v,-.82,.115,.35);
    light+=vec3(2.3,2.33,2.72)*strip(v,.65,.142,s*1.25)*smoothstep(-1.,-.25,w);
    light+=vec3(1.4,1.39,1.75)*strip(v,.395,.019,s*.64)*(1.-smoothstep(-.8,.55,u));
    light+=vec3(.85,.8,1.4)*strip(v,-.62,.041,s)*smoothstep(-1.05,-.36,u);
    light+=vec3(.6,.52,1.3)*strip(v,-.33,.165,s+.1)*smoothstep(.25,.85,u);
    light+=vec3(3.81,3.8,4.12)*strip(u,-.74,.089,s)*smoothstep(-.76,.3,r.y);
    light+=vec3(2.1,2.06,2.45)*strip(u,.822,.091,s)*smoothstep(-.61,.25,r.y+r.z);
    light+=vec3(.49,.174,2.0)*strip(u,.685,.025,.055+s);
    light+=vec3(1.65,2.1,.33)*strip(u,-.92,.067,s)*smoothstep(-.48,.0,-r.y);
    light+=vec3(.375,.14,1.7)*strip(w,-.69,.117,s+.094);
    light+=vec3(.65,.72,.93)*strip(w,.37,.043,s+.06)*smoothstep(.08,.82,-r.y);
    return light;
}
vec3 tone(vec3 c){
    c=max(c,vec3(0));
    return pow(clamp((c*(2.10*c+.047))/(c*(2.20*c+.566)+.139),0.,1.),vec3(.454545));
}
void main(){
    vec3 n=normalize(N), v=normalize(vec3(0.,0.,cam.z)-P);
    if(dot(n,v)<0.)n=-n;
    vec3 r=reflect(-v,n);
    float f=pow5(1.-sat(dot(n,v)));
    float key=sat(dot(n,normalize(vec3(-.47,.81,.57))));
    float fill=sat(dot(n,normalize(vec3(.93,.28,.44))));
    float rim=sat(dot(n,normalize(vec3(.32,-.63,-.53))));
    float rough=id==9?.49:id==0?.26:id==4?.215:id==6?.32:id==3?.205:.088;
    vec3 env=studio(r,P,rough);
    vec3 color=vec3(.018,.018,.025);
    float line=P.x+.36*P.y+shift;
    if(id==0){
      color=env*vec3(.155,.158,.191)+vec3(.044,.043,.061)*(.11+.54*key+.32*fill);
      color*=.965+.035*cos(255.*(P.z-.056*P.y));
    }else if(id==1){
      color=env*vec3(.536,.559,.625)+.009*key;
    }else if(id==2||id==8){
      color=vec3(.002,.002,.004)+env*(.02+.15*f);
    }else if(id==3){
      vec3 base=mix(vec3(.073,.253,.001),vec3(.296,1.68,.025),sat(.48+key*.41+.14*P.x));
      color=base*(.35+.75*key+.12*fill+.13*rim)+env*(vec3(.067,.124,.022)+.095*f);
    }else if(id==4||id==7){
      float t=sat(.62*key+.14*fill+.14*P.y+.145*sin(4.*P.x+2.*P.y));
      vec3 violet=mix(vec3(.006,.001,.028),vec3(.097,.024,.579),t);
      if(id==7)violet=vec3(.285,.088,.811);
      color=violet*(.32+.595*key+.32*fill+.61*rim)+env*(violet*.38+vec3(.072,.056,.117));
      color+=vec3(.031,.021,.153)*sat(dot(-n,normalize(vec3(-1.,1.,1.))));
      color+=vec3(.81,.78,1.)*strip(r.y+.24*r.x+.093*P.y,.625,.032,.052)*(.31+.36*key);
    }else if(id==5){
      color=vec3(.269,1.87,.033)*(.8+.3*key)+.037*env;
    }else if(id==6){
      color=env*vec3(.096,.082,.171)+vec3(.007,.006,.014)*(.21+key+.65*fill);
    }else if(id==9){
      vec3 base=mix(vec3(.006,.002,.022),vec3(.089,.034,.469),sat(.51+.125*P.y+.135*P.x));
      color=base*(.42+key*.69+fill*.35+rim*.22)+env*(base*vec3(.28,.33,.33)+.044);
      float y=coord.y*141.;
      float grooves=.5+.5*cos(y*6.2831853);
      color*=.83-.395*grooves*(1.-smoothstep(.22,.69,fwidth(y)));
      color+=vec3(.043,.032,.146)*grooves*(1.-smoothstep(.22,.69,fwidth(y)));
    }else if(id==10){color=env*.33+vec3(.45,.42,.6)*(.28+key+.16*fill);}
    else {color=vec3(.0018,.0016,.004);}
    color+=env*f*(id==11?.005:.215);
    if(body<.5){
      // Oclusión alrededor del dispositivo y luz que recorre el contorno al cambiar de caso.
      float d=abs(P.x-.17*P.y);
      float ao=mix(.38,1.,smoothstep(.79,1.76,d)+.0);
      color*=mix(ao,1.,smoothstep(-.26,.31,P.z));
      color+=vec3(.62,.56,.89)*strip(line,phase*8.-4.,.045,.184)*(.14+.45*fill);
      if(id==5||id==3){
         float track=fract(1.0+phase*1.3-coord.x);
         float flare=sin(3.14159265*phase)*exp(-track*12.);
         color+=flare*vec3(1.78,1.98,.73);
      }
    }
    vec3 c=tone(color);
    // Dithering estacionario de amplitud inferior a un nivel visible de 8 bits.
    c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
    outColor=vec4(c,1.);
}
`;

function create(canvas,variant,quality=false){
 const model=scope.BFGeometry;
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,stencil:false,powerPreference:'low-power',depth:true,premultipliedAlpha:true,preserveDrawingBuffer:false});
 if(!gl) throw Error('WebGL 2 no disponible');
 const parts=model.build(variant,quality);
 const resources=[],batches=[];
 const program=gl.createProgram();
 function make(type,source){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,source);gl.compileShader(sh);gl.attachShader(program,sh);
    return sh;
 }
 const v=make(gl.VERTEX_SHADER,VS),f=make(gl.FRAGMENT_SHADER,FS);
 gl.linkProgram(program);
 const status=gl.getExtension('KHR_parallel_shader_compile');
 let ready=false,dead=false;
 const u={};
 const groups=Object.groupBy?Object.groupBy(parts,m=>m.group):parts.reduce((o,m)=>{(o[m.group]||=[]).push(m);return o},{});
 for(const [name,list] of Object.entries(groups)){
    if(name==='sensor') continue;
    const verts=[],index=[];
    for(const part of list){
       const base=verts.length/9;
       for(const value of part.v) verts.push(value);
       for(const i of part.idx)index.push(base+i);
    }
    if(verts.length/9>65535)throw Error('Se excede el índice de 16 bits');
    const vao=gl.createVertexArray(); gl.bindVertexArray(vao);
    const a=gl.createBuffer(),b=gl.createBuffer(); resources.push(a,b);
    gl.bindBuffer(gl.ARRAY_BUFFER,a);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(index),gl.STATIC_DRAW);
    [3,3,2,1].forEach((size,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,36,[0,12,24,32][i])});
    batches.push({name,vao,count:index.length});
 }
 gl.bindVertexArray(null);
 function isReady(force=false){
   if(dead||gl.isContextLost())return false;
   if(ready)return true;
   if(!force && status && !gl.getProgramParameter(program,status.COMPLETION_STATUS_KHR))return false;
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)+' '+gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f));
   gl.deleteShader(v);gl.deleteShader(f);
   gl.useProgram(program);
   for(const key of ['cam','turn','move','body','phase','shift'])u[key]=gl.getUniformLocation(program,key);
   const s=model.specs;
   gl.uniform3f(u.cam,s.width/2,s.height/2,s.f);
   gl.clearColor(0,0,0,0);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
   ready=true;
   return true;
 }
 function draw(x,y,t,turn=0,phase=1,layer='all'){
   if(!isReady(true))return;
   const pose=model.pose(variant,x,y,t,turn);
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform1f(u.phase,phase);
   gl.uniform1f(u.shift,.217*x-.116*y+.39*(1-t));
   for(const draw of batches){
     const phone=draw.name==='phone';
     if(layer==='phone'&&!phone||layer==='orbit'&&phone)continue;
     const mat=pose[draw.name];
     gl.uniformMatrix3fv(u.turn,false,model.matrix(mat));
     gl.uniform3f(u.move,mat[3],mat[4],mat[5]);
     gl.uniform1f(u.body,phone?1:0);
     gl.bindVertexArray(draw.vao);
     gl.drawElements(gl.TRIANGLES,draw.count,gl.UNSIGNED_SHORT,0);
   }
   gl.bindVertexArray(null);
   return pose.phone;
 }
 function dispose(release=false){
   if(dead)return;dead=true;
   for(const b of resources)gl.deleteBuffer(b);
   for(const b of batches)gl.deleteVertexArray(b.vao);
   if(!ready){gl.deleteShader(v);gl.deleteShader(f)}
   gl.deleteProgram(program);
   if(release&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
 }
 return {draw,isReady,dispose,calls:batches.length,triangles:batches.reduce((s,d)=>s+d.count/3,0)};
}
scope.BFStudio={create};
})(globalThis);
