# finds faces that lie in the same plane, face the same way, overlap and differ in colour: they flicker on a graphics chip
import sys,gzip,json,struct,numpy as np
from collections import defaultdict
def load(f):
  b=open(f,'rb').read();b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
  n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n;R={}
  for k,e in h.items():
    N=e['n'];P=np.frombuffer(b,'<i2',N*4,o+e['p']).reshape(-1,4)[:,:3]/32767*e['s']+np.array(e['c']);C=np.frombuffer(b,'u1',N*4,o+e['co']).reshape(-1,4)[:,:3].astype(int);K=np.frombuffer(b,'i1',N*4,o+e['nr']).reshape(-1,4)[:,3];I=np.frombuffer(b,'<u2' if e['w']==2 else '<u4',e['i'],o+e['ix']).reshape(-1,3);R[k]=(P,C,K,I)
  return R
from shapely.geometry import Polygon
for f in sys.argv[1:]:
  for k,(P,C,K,I) in load(f).items():
    T=P[I];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);A=np.linalg.norm(n,axis=1);ok=A>2e-4;T=T[ok];n=n[ok]/A[ok][:,None];c=C[I[ok][:,0]];kk=K[I[ok][:,0]];hits=defaultdict(lambda:[0,0.,None])
    for ax in range(3):
      for sg in(1,-1):
        m=np.where(n[:,ax]*sg>.9995)[0]
        if len(m)<2:continue
        d=T[m].mean(1)[:,ax];o=np.argsort(d);m=m[o];d=d[o];u,v=[q for q in range(3) if q!=ax];lo=T[m].min(1);hi=T[m].max(1)
        for i in range(len(m)):
          j=i+1
          while j<len(m) and d[j]-d[i]<.0016:
            if (abs(c[m[i]]-c[m[j]]).sum()>40 or kk[m[i]]!=kk[m[j]]) and lo[i][u]<hi[j][u]-.004 and lo[j][u]<hi[i][u]-.004 and lo[i][v]<hi[j][v]-.004 and lo[j][v]<hi[i][v]-.004:
              a=Polygon(T[m[i]][:,[u,v]]).buffer(0).intersection(Polygon(T[m[j]][:,[u,v]]).buffer(0)).area
              if a>2e-4:
                key=('xyz'[ax]+('+' if sg>0 else '-'),int(kk[m[i]]),int(kk[m[j]]),tuple(c[m[i]]//24),tuple(c[m[j]]//24));q=hits[key];q[0]+=1;q[1]+=a;q[2]=T[m[i]].mean(0).round(2).tolist()
            j+=1
    for a,b in sorted(hits.items(),key=lambda x:-x[1][1])[:7]:print(f.split('/')[-1],k,a[:3],'n',b[0],'area',round(b[1],3),'at',b[2])
