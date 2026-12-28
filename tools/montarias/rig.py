# v4.88.0: esqueleto completo para as montarias que tinham um osso por perna. Pesos por distância DENTRO do volume (voxels), iguais no modelo completo e no leve
import numpy as np,json,sys
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
M=dict(
lobo=dict(esp=[(-.33,.66),(-.05,.66),(.25,.66),(.42,.74),(.50,.83),(.60,.92),(.93,.84)],F=[(.42,.56),(.36,.42),(.40,.18),(.44,.055),(.54,.02)],H=[(-.30,.58),(-.19,.40),(-.40,.24),(-.37,.055),(-.28,.02)],xF=(.13,.13,.13,.14,.14),xH=(.13,.15,.17,.19,.195),tail=[(-.47,.68),(-.57,.54),(-.67,.45),(-.80,.43),(-.94,.46)],ex=[((0,.95,.62),(.14,1.14,.71)),((0,.95,.62),(-.14,1.14,.71)),((0,.70,.62),(0,.80,.66))]),
urso=dict(bar=[(1,(.20,.36,-.36),(.20,.36,-.06)),(1,(.30,.62,-.40),(.30,.62,-.05)),(1,(0,.30,-.40),(0,.30,.0)),(2,(0,.36,.05),(0,.48,.42)),(0,(0,.36,-.45),(0,.36,-.60))],esp=[(-.55,.70),(-.22,.70),(.15,.70),(.38,.78),(.48,.84),(.58,.89),(.93,.82)],F=[(.22,.52),(.12,.34),(.19,.13),(.26,.05),(.39,.02)],H=[(-.62,.48),(-.52,.30),(-.76,.12),(-.65,.045),(-.51,.02)],xF=(.20,.21,.20,.20,.20),xH=(.18,.20,.20,.20,.20),tail=[(-.84,.72),(-.88,.71),(-.905,.69),(-.92,.68),(-.94,.67)],ex=[((0,.95,.58),(.18,1.08,.56)),((0,.95,.58),(-.18,1.08,.56))]),
porco=dict(bar=[(1,(.15,.34,-.42),(.15,.34,-.10)),(1,(0,.28,-.44),(0,.27,-.06)),(2,(0,.27,.05),(0,.33,.42)),(2,(.17,.45,.24),(.17,.42,.40))],esp=[(-.60,.52),(-.28,.55),(.08,.56),(.33,.56),(.45,.55),(.55,.53),(.84,.39)],F=[(.13,.40),(.05,.27),(.10,.145),(.10,.05),(.16,.01)],H=[(-.62,.42),(-.56,.29),(-.79,.22),(-.765,.06),(-.70,.02)],xF=(.13,.13,.13,.135,.135),xH=(.11,.115,.12,.125,.125),tail=[(-.70,.74),(-.80,.71),(-.87,.60),(-.915,.50),(-.93,.41)],ex=[((0,.55,.6),(0,.80,.93)),((0,.65,.56),(.22,.80,.58)),((0,.65,.56),(-.22,.80,.58))]),
veado=dict(esp=[(-.36,.70),(-.10,.70),(.18,.72),(.36,.86),(.41,1.05),(.46,1.26),(.68,1.16)],F=[(.30,.64),(.22,.52),(.24,.30),(.225,.08),(.30,.01)],H=[(-.36,.65),(-.29,.53),(-.55,.39),(-.52,.09),(-.42,.01)],xF=(.11,.105,.08,.08,.085),xH=(.10,.12,.115,.155,.17),tail=[(-.49,.80),(-.54,.79),(-.59,.80),(-.63,.84),(-.65,.90)],ex=[(a,b) for s in(1,-1) for a,b in(((0,1.3,.46),(.10*s,1.42,.44)),((.10*s,1.42,.44),(.28*s,1.52,.33)),((.28*s,1.52,.33),(.33*s,1.72,.18)),((.10*s,1.42,.44),(.28*s,1.55,.50)),((0,1.32,.42),(.22*s,1.38,.38)))]),
ave=dict(esp=[(.08,.62),(.24,.62),(.42,.62),(.55,.72),(.60,.85),(.64,.98),(.94,.90)],H=[(.27,.48),(.42,.36),(.16,.235),(.26,.07),(.47,.02)],xH=(.13,.15,.155,.16,.165),tail=[(-.12,.70),(-.33,.77),(-.53,.90),(-.73,1.04),(-.92,1.28)],asaf=((.21,.62,.50),(.30,.52,.22),(.33,.42,-.06)),ex=[((0,1.05,.62),(.11,1.24,.50)),((0,1.05,.62),(-.11,1.24,.50))]))
def ossos(k):
    c=M[k];nm=[];J=[];pa=[];seg=[]
    def add(n,p,par,ss):nm.append(n);J.append(p);pa.append(nm.index(par) if par else -1);seg.append(ss)
    E=[np.array([0,y,z]) for z,y in c['esp']];N=['Quadril','Dorso','Peito','Pescoco1','Pescoco2','Cabeca']
    for i,n in enumerate(N):add(n,E[i],N[i-1] if i else None,[(E[i],E[i+1])])
    for i,a,b in c.get('bar',[]):
        for g in(1,-1):seg[i].append((np.array(a,float)*[g,1,1],np.array(b,float)*[g,1,1]))
    seg[5]+= [(np.array(a,float),np.array(b,float)) for a,b in c['ex']]
    T=[np.array([0,y,z]) for z,y in c['tail']];seg[0].append((E[0],T[0]*.8+E[0]*.2))
    for i in range(4):add(f'Rabo{i+1}',T[i],f'Rabo{i}' if i else 'Quadril',[(T[i],T[i+1])])
    for kd,P,par in(('H',['Coxa_','Canela_','Pe_','Dedos_'],'Quadril'),('F',['Ombro_','Antebraco_','Mao_','Garra_'],'Peito')):
        if kd not in c:continue
        for s,g in(('L',1),('R',-1)):
            Q=[np.array([x*g,y,z]) for x,(z,y) in zip(c['x'+kd],c[kd])]
            for i in range(4):add(P[i]+s,Q[i],(P[i-1]+s) if i else par,[(Q[i],Q[i+1])])
    if 'asaf' in c:
        for s,g in(('L',1),('R',-1)):
            Q=[np.array([x*g,y,z]) for x,y,z in c['asaf']];add('AsaF1_'+s,Q[0],'Peito',[(Q[0],Q[1])]);add('AsaF2_'+s,Q[1],'AsaF1_'+s,[(Q[1],Q[2])])
    return nm,np.array(J),pa,seg
def pesos(k):
    P=np.fromfile(k+'.POSITION',np.float32).reshape(-1,3).astype(float);I=np.fromfile(k+'.I',np.uint32).reshape(-1,3);h=.0125;lo=P.min(0)-3*h;D=np.ceil((P.max(0)+3*h-lo)/h).astype(int)
    S=np.zeros(D,bool);A,B,C=P[I[:,0]],P[I[:,1]],P[I[:,2]]
    for u in np.linspace(0,1,9):
        for v in np.linspace(0,1-u,9):
            q=((A*(1-u-v)+B*u+C*v-lo)/h).astype(int);S[q[:,0],q[:,1],q[:,2]]=1
    out=ndi.label(~S)[0];out=out==out[0,0,0];V=~out;print(k,D,'superfície',S.sum(),'volume',V.sum())
    id=-np.ones(D,int);vx=np.argwhere(V);id[V]=np.arange(len(vx));r=[];cc=[];dd=[]
    for d in np.ndindex(3,3,3):
        d=np.array(d)-1
        if tuple(d)<=(0,0,0):continue
        a=vx;b=vx+d;j=id[b[:,0],b[:,1],b[:,2]];m=j>=0;r.append(np.where(m)[0]);cc.append(j[m]);dd.append(np.full(m.sum(),np.linalg.norm(d)*h))
    r,cc,dd=map(np.concatenate,(r,cc,dd));n=len(vx);cen=vx*h+lo+h/2;tr=cKDTree(cen);nm,J,pa,seg=ossos(k);G=np.zeros((len(nm),n),np.float32)
    for i in range(len(nm)):
        pts=np.concatenate([a+(b-a)*np.linspace(.04,.96,max(3,int(np.linalg.norm(b-a)/h)))[:,None] for a,b in seg[i]]);e,j=tr.query(pts);s=np.full(n,np.inf);np.minimum.at(s,j,e+1e-5);q=np.where(np.isfinite(s))[0]
        g=coo_matrix((np.r_[dd,s[q]],(np.r_[r,np.full(len(q),n)],np.r_[cc,q])),(n+1,n+1)).tocsr();G[i]=np.minimum(dijkstra(g,directed=False,indices=n)[:n],9)
    W=1/np.maximum(G,.012)**5
    W/=W.sum(0);W[W<.02]=0;W/=W.sum(0)
    # suaviza dentro do volume (3 voltas de média com os vizinhos)
    g=coo_matrix((np.ones(len(r)*2),(np.r_[r,cc],np.r_[cc,r])),(n,n)).tocsr();dg=np.asarray(g.sum(1)).ravel()
    W=W.T
    for _ in range(4):W=.4*W+.6*(g@W)/dg[:,None]
    for f in(k,'l_'+k):
        p=np.fromfile(f+'.POSITION',np.float32).reshape(-1,3).astype(float);e,j=tr.query(p,k=4);w=1/(e+1e-4)**2;w/=w.sum(1,keepdims=True);w=(W[j]*w[...,None]).sum(1);o=np.argsort(-w,1)[:,:4];q=np.take_along_axis(w,o,1);q[q<.02]=0;q/=q.sum(1,keepdims=True)
        o.astype(np.uint8).tofile(f+'.nJ');q.astype(np.float32).tofile(f+'.nW')
    json.dump(dict(nm=nm,J=J.tolist(),pa=pa),open(k+'.rig.json','w'))
for k in sys.argv[1:] or M:pesos(k)
