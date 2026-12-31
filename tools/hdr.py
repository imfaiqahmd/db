import numpy as np
def read(p):
    f=open(p,'rb')
    while f.readline().strip()!=b'':pass
    h,w=[int(x) for x in f.readline().split()[1::2]];d=np.frombuffer(f.read(),np.uint8);o=np.zeros((h,w,4),np.uint8);i=0
    for y in range(h):
        i+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(d[i]);i+=1
                if n>128:o[y,x:x+n-128,c]=d[i];i+=1;x+=n-128
                else:o[y,x:x+n,c]=d[i:i+n];i+=n;x+=n
    e=o[...,3].astype(np.int32);s=np.where(e>0,np.ldexp(1.0,e-136),0)[...,None];return (o[...,:3]*s).astype(np.float32)
