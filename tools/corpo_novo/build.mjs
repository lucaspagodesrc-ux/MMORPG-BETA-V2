/* monta nb_<classe>.glb: copia o .glb da classe e troca as malhas pelo resultado do gerador + acrescenta o corpo (NBody0) */
import {NodeIO} from '@gltf-transform/core';import fs from 'fs';
const [,,src,json,dst]=process.argv;const io=new NodeIO();const doc=await io.read(src);const R=doc.getRoot(),O=JSON.parse(fs.readFileSync(json,'utf8'));
const skin=R.listSkins()[0],joints=skin.listJoints().map(j=>j.getName()),JI=n=>{const i=joints.indexOf(n);if(i<0)throw new Error('osso '+n);return i;};
const buf=R.listBuffers()[0];
const acc=(arr,type,C)=>doc.createAccessor().setType(type).setArray(new C(arr)).setBuffer(buf);
const nodeByName=n=>R.listNodes().find(x=>x.getName()===n);
/* Babylon: "Armor1_primitive0" = nó Armor1, primitiva 0; "Armor1" sozinho = primitiva 0 */
const primOf=name=>{const m=/^(.*?)(?:_primitive(\d+))?$/.exec(name);const nd=nodeByName(m[1]);if(!nd||!nd.getMesh())throw new Error('sem nó '+name);return nd.getMesh().listPrimitives()[+(m[2]||0)];};
const normals=(pos,idx)=>{const n=new Float32Array(pos.length);for(let t=0;t<idx.length;t+=3){const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const k of[a,b,c]){n[k]+=nx;n[k+1]+=ny;n[k+2]+=nz;}}
 for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l;}return n;};
/* pesos em 8 bits normalizados (soma 255): arquivo menor */
const jw=W=>{const j=new Uint8Array(W.length*4),w=new Uint8Array(W.length*4);W.forEach((l,i)=>{let s=0,big=0;l.forEach(([b,x],k)=>{j[i*4+k]=JI(b);const q=Math.round(x*255);w[i*4+k]=q;s+=q;if(q>w[i*4+big])big=k;});w[i*4+big]+=255-s;});return [j,w];};
const wacc=a=>doc.createAccessor().setType('VEC4').setArray(a).setNormalized(true).setBuffer(buf);
let chk=0;
for(const m of O.meshes){const pr=primOf(m.name);
 if(m.origIdx){const o=Array.from(pr.getIndices().getArray().slice(0,30));chk=JSON.stringify(o)===JSON.stringify(m.origIdx)?1:-1;}
 const old=pr.getAttribute('POSITION').getCount();if(old!==m.pos.length/3)throw new Error('contagem '+m.name);
 const pos=new Float32Array(m.pos),idx=new Uint32Array(m.idx);
 pr.setAttribute('POSITION',acc(pos,'VEC3',Float32Array));pr.setAttribute('NORMAL',acc(normals(pos,idx),'VEC3',Float32Array));
 const [j,w]=jw(m.w);pr.setAttribute('JOINTS_0',acc(j,'VEC4',Uint8Array));pr.setAttribute('WEIGHTS_0',wacc(w));pr.setIndices(acc(idx,'SCALAR',Uint32Array));}
/* corpo */
const B=O.body,pos=new Float32Array(B.pos);let idx=new Uint32Array(B.idx);
{let nrm=normals(pos,idx),cx=0,s=0;const n=pos.length/3;let c=[0,0,0];for(let i=0;i<n;i++)for(let k=0;k<3;k++)c[k]+=pos[i*3+k]/n;
 /* a malha foi feita no espaço do Babylon (espelhado): se as normais apontam para dentro, inverte os triângulos */
 for(let i=0;i<n;i+=7){const d=[pos[i*3]-c[0],pos[i*3+1]-c[1],pos[i*3+2]-c[2]];if(Math.abs(d[1])>.3)continue;s+=nrm[i*3]*d[0]+nrm[i*3+2]*d[2];}
 if(s<0){for(let t=0;t<idx.length;t+=3){const a=idx[t+1];idx[t+1]=idx[t+2];idx[t+2]=a;}}}
const col=new Float32Array(B.col.length*4);B.col.forEach((c,i)=>{col[i*4]=c[0];col[i*4+1]=c[1];col[i*4+2]=c[2];col[i*4+3]=1;});
const [bj,bw]=jw(B.w);
const mat=doc.createMaterial('NBodySkin').setBaseColorFactor([1,1,1,1]).setMetallicFactor(0).setRoughnessFactor(1).setDoubleSided(false);
const prim=doc.createPrimitive().setAttribute('POSITION',acc(pos,'VEC3',Float32Array)).setAttribute('NORMAL',acc(normals(pos,idx),'VEC3',Float32Array)).setAttribute('COLOR_0',acc(col,'VEC4',Float32Array))
 .setAttribute('JOINTS_0',acc(bj,'VEC4',Uint8Array)).setAttribute('WEIGHTS_0',wacc(bw)).setIndices(acc(idx,'SCALAR',Uint32Array)).setMaterial(mat);
const mesh=doc.createMesh('NBody0').addPrimitive(prim);
const refN=nodeByName(B.ref.replace(/_primitive\d+$/,''));const bn=doc.createNode('NBody0').setMesh(mesh).setSkin(skin).setTranslation(refN.getTranslation()).setRotation(refN.getRotation()).setScale(refN.getScale());
const par=refN.getParentNode();if(par)par.addChild(bn);else R.listScenes()[0].addChild(bn);
/* acessores antigos que ficaram sem uso saem */
for(const a of R.listAccessors())if(a.listParents().length<=1)a.dispose();
await io.write(dst,doc);console.log(dst,'ok idxcheck',chk,(fs.statSync(dst).size/1e6).toFixed(2)+'MB');
