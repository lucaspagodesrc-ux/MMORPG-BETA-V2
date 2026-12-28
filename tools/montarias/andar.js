/*INIANDAR*/
/* v4.88.0: ANDAR — movimento das montarias calculado na hora (não é mais animação gravada). Cada pata pousa num ponto do chão e fica presa ali enquanto o corpo passa por cima
   (a passada acompanha a velocidade, sem escorregar) e o joelho/jarrete dobra por cálculo (2 ossos). Cada bicho tem a sua ordem de pisada, a sua coluna e a sua cabeça:
   cavalo = galope de 4 tempos, coluna dura, pescoço que estica; lobo = galope rotatório, coluna que dobra e abre, cabeça baixa parada; urso = pesado, garupa e ombro gingando;
   cervo = saltos; javali = passos curtos e rápidos; leão = passada longa e elástica; grifo = corrida em duas patas. Medidas em "alturas de perna" e radianos. */
const ANDAR=(()=>{const PI2=Math.PI*2,sin=Math.sin,cos=Math.cos,hy=Math.hypot,mn=Math.min,mx=Math.max;
 const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],qc=a=>[-a[0],-a[1],-a[2],a[3]];
 const qr=(q,v)=>{const x=q[0],y=q[1],z=q[2],w=q[3],tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx];};
 const RX=a=>[sin(a/2),0,0,cos(a/2)],RY=a=>[0,sin(a/2),0,cos(a/2)],RZ=a=>[0,0,sin(a/2),cos(a/2)],E=(x,y,z)=>qm(RY(y),qm(RX(x),RZ(z)));
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hy(a[0],a[1],a[2]),nor=a=>mul(a,1/(len(a)||1));
 const arc=(a,b)=>{a=nor(a);b=nor(b);const d=dot(a,b);if(d<-.9999)return[1,0,0,0];const q=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0],1+d],l=hy(q[0],q[1],q[2],q[3]);return[q[0]/l,q[1]/l,q[2]/l,q[3]/l];};
 const ss=(a,b,x)=>{x=mx(0,mn(1,(x-a)/(b-a)));return x*x*(3-2*x);},mix=(a,b,k)=>a+(b-a)*k,mp=(a,b,k)=>{let d=(b-a)%1;if(d>.5)d-=1;if(d<-.5)d+=1;return a+d*k;};
 /* ph = hora em que cada pata pousa: [trás D, trás E, frente D, frente E] • f = passadas por segundo • d = parte do tempo com a pata no chão */
 const B={
  cavalo:{f:1.85,d:.27,ph:[0,.13,.31,.45],pit:.085,cp:.95,b1:.055,c1:.86,b2:.012,c2:.36,fl:.10,cf:.95,nk:.30,hd:-.16,nod:.13,cn:.50,rol:.015,tl:.55,ts:.10,lf:[.26,.24],dob:[1.25,.70],ho:.75,na:.85,kc:.95,gl:.05,wy:.035,cabeca:'cavalo'},
  lobo:{f:2.35,d:.22,ph:[0,.08,.49,.41],pit:.05,cp:.0,b1:.02,c1:.86,b2:.045,c2:.36,fl:.46,cf:.93,nk:.34,hd:-.26,nod:.05,cn:.50,rol:.03,tl:.30,ts:.12,lf:[.26,.22],dob:[1.05,.80],ho:.7,na:.72,kc:.9,gl:.13,wy:.06,cabeca:'lobo'},
  leao:{f:2.1,d:.23,ph:[0,.07,.51,.43],pit:.06,cp:.0,b1:.02,c1:.86,b2:.05,c2:.36,fl:.50,cf:.93,nk:.26,hd:-.20,nod:.06,cn:.50,rol:.05,tl:.10,ts:.20,lf:[.24,.20],dob:[.95,.80],ho:.65,na:.75,kc:.9,gl:.15,wy:.08,cabeca:'leao'},
  urso:{f:2.0,d:.29,ph:[0,.17,.42,.59],pit:.125,cp:.95,b1:.05,c1:.88,b2:.012,c2:.36,fl:.24,cf:.95,nk:.16,hd:-.10,nod:.15,cn:.52,rol:.075,tl:0,ts:.05,lf:[.27,.20],dob:[.75,.45],ho:.5,na:.85,kc:.7,gl:.13,wy:.11,cabeca:'urso'},
  cervo:{f:1.8,d:.18,ph:[0,.05,.43,.50],pit:.12,cp:.0,b1:.09,c1:.32,b2:.03,c2:.36,fl:.20,cf:.93,nk:.10,hd:-.06,nod:-.07,cn:.0,rol:.012,tl:.35,ts:.10,lf:[.36,.30],dob:[1.45,.75],ho:.8,na:.85,kc:.95,gl:.06,wy:.03,cabeca:'cervo'},
  javali:{f:2.9,d:.28,ph:[0,.11,.40,.52],pit:.075,cp:.95,b1:.07,c1:.87,b2:.02,c2:.36,fl:.09,cf:.95,nk:.05,hd:-.04,nod:.09,cn:.50,rol:.03,tl:-.2,ts:.13,lf:[.34,.30],dob:[1.05,.70],ho:.7,na:.9,kc:.85,gl:.06,wy:.03,cabeca:'javali'},
  ave:{bi:1,f:2.2,d:.36,ph:[0,.5,0,.5],pit:.03,cp:0,b1:0,c1:0,b2:.07,c2:.20,fl:0,cf:0,nk:.22,hd:-.18,nod:0,cn:0,rol:.05,tl:-.12,ts:.05,lf:[0,.42],dob:[0,.75],ho:.85,na:.55,kc:.55,gl:0,wy:.05,cabeca:'ave'}};
 const TIPO={cavalo:'cavalo',cavalo2:'cavalo',alazao:'cavalo',branco:'cavalo',pegaso:'cavalo',pegelo:'cavalo',lobo:'lobo',lobal:'lobo',leal:'leao',urso:'urso',veado:'cervo',cerval:'cervo',porco:'javali',ave:'ave'};
 /* passo (4 tempos, quase sempre 3 patas no chão) e trote (diagonais juntas; o urso não trota: anda de lado, ginga) */
 for(const k in B){const g=B[k],u=k==='urso',a=!!g.bi;g.passo=Object.assign({},g,{f:g.f*.5,d:a?.60:.63,ph:a?[0,.5,0,.5]:u?[0,.5,.17,.67]:[0,.5,.25,.75],pit:0,b1:0,b2:a?.03:.014,c2:a?.30:.12,fl:0,nk:g.nk*.35,hd:g.hd*.35,nod:0,n2:k==='cavalo'?.07:k==='cervo'?.05:a?.0:.035,rol:u?.07:a?.05:.03,tl:g.tl*.25,lf:[g.lf[0]*.55,g.lf[1]*.5],dob:[g.dob[0]*.62,g.dob[1]*.55],ho:.5,na:.95,wy:g.wy*1.4,gl:g.gl*.6});
  g.trote=Object.assign({},g,{f:g.f*.80,d:a?.45:.42,ph:a?[0,.5,0,.5]:u?[0,.5,.17,.67]:[0,.5,.52,.02],pit:0,b1:0,b2:.030,c2:a?.24:.22,fl:0,nk:g.nk*.55,hd:g.hd*.6,nod:0,n2:.02,rol:u?.08:.02,tl:g.tl*.6,lf:[g.lf[0]*.8,g.lf[1]*.75],dob:[g.dob[0]*.85,g.dob[1]*.75],ho:.6});}
 const NUM=['f','d','pit','cp','b1','c1','b2','c2','fl','cf','nk','hd','nod','cn','rol','tl','ts','ho','na','kc','gl','wy'];
 const mistura=(a,b,k)=>{if(k<=0)return a;if(k>=1)return b;const o={bi:a.bi,cabeca:a.cabeca};for(const n of NUM)o[n]=mix(a[n],b[n],k);o.n2=mix(a.n2||0,b.n2||0,k);o.ph=a.ph.map((x,i)=>mp(x,b.ph[i],k));o.lf=a.lf.map((x,i)=>mix(x,b.lf[i],k));o.dob=a.dob.map((x,i)=>mix(x,b.dob[i],k));return o;};
 function papel(N){const g=n=>N[n]||null,l=(...a)=>a.map(g).filter(Boolean);
  if(N.Quadril){const p=(a,s)=>a.map(x=>g(x+s));return{q:N.Quadril,sp:l('Dorso','Peito'),nk:l('Pescoco1','Pescoco2'),hd:g('Cabeca'),tl:l('Rabo1','Rabo2','Rabo3','Rabo4'),ear:[],jaw:null,asf:[['AsaF1_L',1],['AsaF1_R',-1]].filter(a=>N[a[0]]).map(a=>[N[a[0]],a[1]]),
   H:['R','L'].map(s=>p(['Coxa_','Canela_','Pe_','Dedos_'],s)),F:N.Ombro_L?['R','L'].map(s=>p(['Ombro_','Antebraco_','Mao_','Garra_'],s)):[]};}
  if(N.hips&&N['clavicle.L'])return{q:N.hips,sp:l('spine2','spine_03','spine_04','chest'),nk:l('neck_01','neck_02','neck1','neck2'),hd:g('head'),tl:l('tail_01','tail_02','tail1','tail_04','tail2','tail3','tail_07','tail4','tail_09','tail_10'),ear:l('ear.L_01','ear.R_01'),asf:[],
   H:['R','L'].map(s=>['rearUpr.','rearLwr.','rearHorselink.','rearFoot.'].map(x=>g(x+s))),F:['R','L'].map(s=>['clavicle.','frontUpr.','frontLwr.','frontHorselink.'].map(x=>g(x+s)))};
  return null;}
 function cria(o){const k=TIPO[o.id.replace(/^l_/,'')];if(!k)return null;const N={};let raiz=null;for(const n of o.top.getDescendants(false)){if(!(n instanceof BABYLON.TransformNode)||n.getTotalVertices)continue;if(n.name==='__root__')raiz=n;else if(!N[n.name])N[n.name]=n;}for(const n of o.top.getDescendants(false))if(n.name==='__root__')raiz=n;
  const p=papel(N);if(!p||!raiz||p.H.some(a=>a.some(x=>!x))||p.F.some(a=>a.some(x=>!x)))return null;
  const todos=raiz.getDescendants(false).filter(n=>n instanceof BABYLON.TransformNode);
  /* pose neutra = primeiro quadro do "parado" do modelo (uns foram esculpidos empinando), ou a pose do esqueleto */
  if(o.AG&&o.AG.Idle)for(const ta of o.AG.Idle.targetedAnimations){const K=ta.animation.getKeys(),pr=ta.animation.targetProperty;if(K.length&&/position|rotationQuaternion/.test(pr)&&ta.target[pr])ta.target[pr].copyFrom(K[0].value);}
  const G=new Map(),glob=n=>{if(n===raiz||!n)return{P:[0,0,0],R:[0,0,0,1],s:1};let g=G.get(n);if(g)return g;const a=glob(n.parent),t=n.position,q=n.rotationQuaternion||BABYLON.Quaternion.FromEulerVector(n.rotation);if(!n.rotationQuaternion)n.rotationQuaternion=q;g={P:add(a.P,qr(a.R,mul([t.x,t.y,t.z],a.s))),R:qm(a.R,[q.x,q.y,q.z,q.w]),s:a.s*n.scaling.x};G.set(n,g);return g;};
  const b=[],ix=new Map(),reg=n=>{if(!n)return -1;let a=n.parent;while(a&&a!==raiz&&!ix.has(a))a=a.parent;const i=b.length,g=glob(n),h=glob(n.parent);ix.set(n,i);b.push({n,a:a&&ix.has(a)?ix.get(a):-1,P0:g.P,R0:g.R,Pp:h.P,Rp:h.R,sp:h.s,P:g.P.slice(),D:[0,0,0,1],mv:0});return i;};
  const s={k,b,q:reg(p.q)};s.sp=p.sp.map(reg);s.nk=p.nk.map(reg);s.hd=reg(p.hd);s.tl=p.tl.map(reg);s.ear=p.ear.map(reg);s.asf=p.asf.map(a=>[reg(a[0]),a[1]]);
  const perna=(L,t,i)=>{const id=L.map(reg),P=id.map(j=>b[j].P0),h=P[3];return{t,i,id,l1:len(sub(P[1],P[0])),l2:len(sub(P[2],P[1])),u:sub(P[1],P[0]),l:sub(P[2],P[1]),c:sub(P[3],P[2]),pol:(()=>{const d=nor(sub(P[2],P[0])),k_=sub(P[1],P[0]),q=sub(k_,mul(d,dot(k_,d)));return add(q,[0,0,(t==='H'?1:-1)*.02]);})(),alt:P[0][1]-h[1]};};
  s.pn=[...p.H.map((L,i)=>perna(L,'H',i)),...p.F.map((L,i)=>perna(L,'F',i))];s.L=s.pn[0].alt;s.chao=mn(...s.pn.map(l=>b[l.id[3]].P0[1]));
  /* patas que na escultura estão no ar (pose parada diferente): todas neutras no mesmo chão */
  s.cen=(()=>{const a=b[s.q].P0,c=b[s.sp[s.sp.length-1]].P0;return s.pn.length>2?[0,(a[1]+c[1])/2,(a[2]+c[2])/2]:[0,a[1],b[s.pn[0].id[0]].P0[2]];})();
  s.asas=todos.filter(n=>/^(Asa[ABC]_|Mandibula)/.test(n.name)).map(n=>({n,q:n.rotationQuaternion.clone()}));
  s.T=Math.random();s.v=0;s.gv=0;s.m=0;s.w=0;s.t=Math.random()*50;s.ev=null;s.pe=s.t+4+Math.random()*5;s.yaw=null;s.pas=[0,0,0,0];return s;}
 const cur=(p,d,S,h,dob,ho,H,kc,hind)=>{   /* p = fase desta pata; devolve [avanço, altura, giro da canela, giro do casco] */
  const inc=z=>-Math.atan2(z,H)*kc;
  if(p<d){const u=p/d,z=S*(.5-u),k=ss(.66,1,u);return[z,k*ho*.045*H*2.2,inc(z)+(hind?.10:.05)*k,k*ho];}
  const u=(p-d)/(1-d),m=-S*(1-d)/d*.40,u2=u*u,u3=u2*u,z=(2*u3-3*u2+1)*(-S/2)+(u3-2*u2+u)*m+(-2*u3+3*u2)*(S/2)+(u3-u2)*m,B_=ss(0,.34,u)*(1-ss(.46,.94,u));
  return[z,h*Math.pow(mx(0,sin(Math.PI*Math.pow(u,hind?.80:.86))),1.15)+(1-ss(0,.35,u))*ho*.099*H,inc(z)+(hind?.10:.05)*(1-ss(0,.4,u))+dob*B_,ho*(1-ss(.05,.5,u))+dob*1.05*B_-.26*ss(.62,.85,u)*(1-ss(.90,1,u))];};
 function passo(o,dt,som){const s=o.an,b=s.b,g0=B[s.k],W=o.D.sc*(o.k||1);dt=mn(.05,dt);s.t+=dt;const t=s.t,al=o.dead?0:o.wS||0;
  s.v+=mx(-26*dt,mn(15*dt,al-s.v));if(s.v<.02)s.v=0;const v=s.v,L=s.L;
  /* giro do corpo: a coluna e o pescoço acompanham a curva e o bicho deita para dentro */
  const yw=o.root.rotation.y;let dy=s.yaw==null?0:yw-s.yaw;s.yaw=yw;dy=Math.atan2(sin(dy),cos(dy));s.w+=(mx(-3.5,mn(3.5,dt>0?dy/dt:0))-s.w)*mn(1,dt*5);const tr=-s.w;
  s.gv+=mx(-9*dt,mn(9*dt,v-s.gv));s.m+=mx(-4.2*dt,mn(5*dt,(v>.15?1:0)-s.m));const vg=s.gv;   /* a troca de andar (passo, trote, galope) é mais lenta que a velocidade: sem tranco ao sair e ao parar */
  const g=vg<3.2?mistura(g0.passo,g0.trote,ss(1.6,3.2,vg)):mistura(g0.trote,g0,ss(4.2,6.8,vg)),m=ss(0,1,s.m),vm=v/W;
  let f=g.f*(v<3.2?mx(.55,Math.pow(v/2.4,.5)):v<5?Math.pow(v/4.2,.4):Math.pow(v/8.7,.45));const Sm=(g.d>.5?.95:.86)*L*(g0.bi?1.15:1);let S=vm*g.d/f*m;if(S>Sm){S=Sm;f=vm*g.d/S;}
  if(v>0||m>0)s.T=(s.T+f*dt)%1;const T=s.T,c1=c=>cos(PI2*(T-c)),c2=c=>cos(2*PI2*(T-c));
  /* parado: respiração, troca de peso, e de vez em quando um gesto do bicho */
  const p0=1-m,res=sin(t*1.55),pes=sin(t*.37)*.6+sin(t*.23+1)*.4;let eN=0,eY=0,eH=0,ePa=0;
  if(m<.05){if(!s.ev&&t>s.pe){const r=Math.random(),c=g0.cabeca;s.ev={t0:t,d:2.6+Math.random()*1.6,k:c==='cavalo'?(r<.35?'pata':r<.65?'baixa':'olha'):c==='javali'?(r<.6?'baixa':'olha'):c==='urso'?(r<.5?'baixa':'olha'):c==='cervo'?(r<.35?'baixa':'olha'):r<.3?'baixa':'olha',s:Math.random()<.5?1:-1};}
   if(s.ev){const e=(t-s.ev.t0)/s.ev.d;if(e>=1){s.ev=null;s.pe=t+5+Math.random()*8;}else{const w=ss(0,.22,e)*(1-ss(.78,1,e));if(s.ev.k==='olha'){eY=w*.62*s.ev.s;eN=-.07*w;eH=-.05*w;}else if(s.ev.k==='baixa'){eN=w*.62+.03*w*sin(t*9);eH=w*.10+.05*w*sin(t*5);}else{ePa=w;eN=.12*w;}}}}else s.ev=null;
  const F=(g.fl*c1(g.cf)+g.fl*.12)*m,pit=(-g.pit*c1(g.cp))*m,rol=(g.rol*sin(PI2*(T-.1)))*m+pes*.012*p0-tr*.045*m,wy=g.wy*sin(PI2*(T-.05))*m*.6,x0=(g0.bi?-.10*sin(PI2*(T-.02+.25-g.d/2))*m*L*.6:0)+pes*.022*L*p0;
  const y0=(g.b1*c1(g.c1)+g.b2*c2(g.c2))*L*m+res*.004*L*p0-(g0.bi?.03:g0.cabeca==='cavalo'?.075:.045)*L*m;
  const aj=(i,d,mv)=>{const e=b[i],a=e.a>=0?b[e.a]:null,A=a?a.D:[0,0,0,1];e.D=qm(A,d);e.P=a?add(a.P,qr(A,sub(e.P0,a.P0))):e.P0.slice();if(mv){e.P=add(e.P,mv);e.mv=1;}return e;};
  /* quadril gira em volta do meio do corpo */
  {const e=b[s.q],D=E(pit-F*.5,-wy*.5-tr*.03*m,rol);e.D=D;e.P=add(add(s.cen,qr(D,sub(e.P0,s.cen))),[x0,y0,0]);e.mv=1;}
  const ns=s.sp.length;s.sp.forEach((i,j)=>aj(i,E(F/ns,(wy+tr*.06*m)/ns,-rol*.5/ns)));const pc=pit+F*.5;   /* inclinação do peito */
  const nn=s.nk.length,nod=(g.nod*c1(g.cn)+(g.n2||0)*c2(.18))*m,av2=g0.bi?.10*c2(.05)*m*(1-ss(3,6,v)):0,nk=g.nk*m-pc*.55+nod+eN+res*.010*p0+av2,ny=eY*.6+tr*.13*m+sin(t*.31)*.05*p0;
  s.nk.forEach(i=>aj(i,E(nk/nn,ny/nn,0)));aj(s.hd,E(g.hd*m-(pc+nk-g.nk*m-eN)*.72+eH-av2*1.2,eY*.4+tr*.05*m+sin(t*.53+1)*.03*p0,sin(t*.41)*.02*p0-rol*.5));
  s.sela=(pit-F*.5+F/ns);   /* inclinação da sela: o cavaleiro acompanha */
  s.ear.forEach((i,j)=>{const a=mx(0,sin(t*(.9+.2*j)+j*2.1))**24;aj(i,E(.35*ss(5,8,v)-a*.35,a*.5*(j?1:-1),0));});
  const nt=s.tl.length;s.tl.forEach((i,j)=>{const u=(j+1)/nt,fr=(s.k==='javali'?2:1),lat=(g.ts*sin(PI2*(T*fr)-u*2.6)*m+(.05+.10*mx(0,sin(t*.7)))*sin(t*2.1-u*2.2)*p0)*(.5+u)*4/nt,ver=(g.tl*m*(j<nt*.4?.9:-.25)+.10*m*sin(PI2*(T-.2)-u*2.4)-F*.25)*2.6/nt;aj(i,E(ver,lat-tr*.05*m,0));});
  s.asf.forEach(([i,d])=>{const a=(.10+.16*c2(g.c2+.06))*m+.02*res*p0;aj(i,E(0,-d*.10*m,d*mx(0,a)));});
  /* pernas */
  s.est=0;for(let n=0;n<s.pn.length;n++){const l=s.pn[n],h=l.t==='H',j=(h?0:2)+l.i,p=((T-g.ph[j])%1+1)%1,H=l.alt,I=l.id;
   if(som&&m>.5){const e=p<s.pas[j]-.5;if(e)som(h,v);}s.pas[j]=p;
   let q=cur(p,g.d,S,g.lf[h?1:0]*L*m,g.dob[h?1:0]*m,g.ho*m,H,g.kc,h);
   if(ePa&&!h&&l.i===(s.ev&&s.ev.s>0?0:1)){const c=.5+.5*sin(t*5.2);q=[ePa*L*(.04+.20*c),ePa*L*(.05+.13*(1-c)+.03),ePa*(.55-.75*c),ePa*(.7-.5*c)];}
   const e3=b[I[3]],base=[e3.P0[0]*mix(1,g.na,m)+tr*0,mn(e3.P0[1],s.chao+.05*L),e3.P0[2]],Dc=RX(q[2]),a=aj(I[0],[0,0,0,1],!h&&g.gl?[0,0,g.gl*L*.45*q[0]/(S||1)*m]:null),A=b[b[I[0]].a].D,hp=a.P;
   let ft=add(base,[0,q[1],q[0]]),ck=sub(ft,qr(Dc,l.c)),d=sub(ck,hp),ld=len(d),R=(l.l1+l.l2)*.997,rm=Math.abs(l.l1-l.l2)+.42*mn(l.l1,l.l2),r2=rm*1.25;
   if(ld>R){s.est=mx(s.est,(ld-R)/L);d=mul(d,R/ld);ld=R;}else if(ld<r2){const k=mx(0,(ld-rm*.6)/(r2-rm*.6)),n=rm+(r2-rm)*k*k;d=mul(d,n/ld);ld=n;}   /* dobra no máximo até aqui, chegando macio */ck=add(hp,d);
   const dn=mul(d,1/ld),x=(l.l1*l.l1-l.l2*l.l2+ld*ld)/(2*ld),y=Math.sqrt(mx(0,l.l1*l.l1-x*x));let po=qr(A,l.pol);po=nor(sub(po,mul(dn,dot(po,dn))));const kn=add(hp,add(mul(dn,x),mul(po,y)));
   b[I[0]].D=qm(arc(qr(A,l.u),sub(kn,hp)),A);const e1=b[I[1]];e1.P=kn;e1.D=qm(arc(qr(A,l.l),sub(ck,kn)),A);const e2=b[I[2]];e2.P=ck;e2.D=Dc;e3.P=add(ck,qr(Dc,l.c));e3.D=RX(q[3]);}
  /* escreve nos ossos */
  for(const e of b){const A=e.a>=0?b[e.a].D:null,Gp=A?qm(A,e.Rp):e.Rp,r=qm(qc(Gp),qm(e.D,e.R0));e.n.rotationQuaternion.set(r[0],r[1],r[2],r[3]);
   if(e.mv){const a=e.a>=0?b[e.a]:null,Pp=a?add(a.P,qr(a.D,sub(e.Pp,a.P0))):e.Pp,q=mul(qr(qc(Gp),sub(e.P,Pp)),1/e.sp);e.n.position.set(q[0],q[1],q[2]);}}
  for(const w of s.asas)w.n.rotationQuaternion.copyFrom(w.q);}
 return{cria,passo,B,TIPO};})();
/*FIMANDAR*/
