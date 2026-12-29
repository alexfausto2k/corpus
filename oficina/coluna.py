"""Coluna do Guia de estudos: um dia por vértebra, o sacro é a prova. Render lateral das vértebras do nosso Atlas em gesso e em coral,
com o contorno de cada vértebra: js/guia_ui.js acende em coral só os contornos dos dias estudados.
h = deitada, cabeça à esquerda (celular, iPad em pé e Início); v = em pé (Guia no computador). Grava data/coluna-h.json e data/coluna-v.json.
Uso: python3 oficina/coluna.py   (precisa de playwright, numpy, scipy, opencv e pillow; serve o repositório na 8564)"""
import subprocess,time,base64,io,json,os
import numpy as np, cv2
from scipy import ndimage
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS=r'''async([modo,W,H])=>{const T=await import('/vendor/three/three.module.min.js');
const g=(await(await fetch('/atlas/manifest.json')).json()).groups.esqueleto,t=await(await fetch('/'+g.file)).text(),s=atob(t.replace(/\s/g,'')),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
const ab=u.buffer,dv=new DataView(ab);let p=4;const n=dv.getUint32(p,true);p+=4;const f3=()=>{const r=[0,4,8].map(k=>dv.getFloat32(p+k,true));p+=12;return r},mn=f3(),ex=f3();
const sc=new T.Scene(),nome=m=>/^Atlas/.test(m.n)?'C1':/^Áxis/.test(m.n)?'C2':m.k==='sacro'?'S':/^Vértebra/.test(m.n)?m.n.slice(9):m.k==='disco-intervertebral'?'d':'';const M=[],B=new T.Box3();
for(let i=0;i<n;i++){const nv=dv.getUint32(p,true),ni=dv.getUint32(p+4,true),i32=dv.getUint8(p+8),v0=p+12,i0=(v0+nv*6+3)&~3;p=(i0+ni*(i32?4:2)+3)&~3;const nm=nome(g.meshes[i]);if(!nm)continue;
 const q=new Uint16Array(ab,v0,nv*3),I=new(i32?Uint32Array:Uint16Array)(ab,i0,ni),a=new Float32Array(nv*3);for(let k=0;k<nv*3;k++)a[k]=mn[k%3]+q[k]/65535*ex[k%3];
 const ge=new T.BufferGeometry();ge.setAttribute('position',new T.BufferAttribute(a,3));ge.setIndex(new T.BufferAttribute(I,1));ge.computeVertexNormals();const m=new T.Mesh(ge,new T.MeshStandardMaterial({color:'#e2cabf',roughness:.75}));m.nm=nm;sc.add(m);M.push(m);B.expandByObject(m)}
const R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setSize(W,H);R.toneMapping=T.ACESFilmicToneMapping;
const c=B.getCenter(new T.Vector3()),z=B.getSize(new T.Vector3()),L=z.y*1.02,D=L*(modo==='h'?H/W:W/H),cam=new T.OrthographicCamera(...(modo==='h'?[-L/2,L/2,D/2,-D/2]:[-D/2,D/2,L/2,-L/2]),1,4000);
cam.position.set(c.x-1500,c.y,c.z);cam.up.set(0,modo==='h'?0:1,modo==='h'?1:0);cam.lookAt(c);
sc.add(new T.HemisphereLight(0xffffff,0x8a8478,1.7));const k=new T.DirectionalLight(0xfff6ec,2.6);k.position.set(...(modo==='h'?[-500,900,1000]:[-900,900,700]));sc.add(k);
const foto=()=>{R.render(sc,cam);return R.domElement.toDataURL()},out={g:foto()};M.forEach(m=>{if(m.nm!=='d')m.material.color.set('#dc6a45')});out.c=foto();
R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;const ids=['d','S',...[1,2,3,4,5,6,7].map(i=>'C'+i),...[1,2,3,4,5,6,7,8,9,10,11,12].map(i=>'T'+i),...[1,2,3,4,5].map(i=>'L'+i)];M.forEach(m=>{const i=ids.indexOf(m.nm);m.material=new T.MeshBasicMaterial({color:new T.Color(((i+1)*8)/255,0,0)})});out.i=foto();out.ids=ids;out.prop=z.y/D;return out}'''
srv=subprocess.Popen(['python3','-m','http.server','8564'],cwd=R,stdout=-3,stderr=-3);time.sleep(1)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);p=b.new_page()
  for modo,W,H,larg in (('h',2400,600,1320),('v',600,2400,220)):
   p.goto('http://127.0.0.1:8564/manifest.json');o=p.evaluate(JS,[modo,W,H]);im=lambda s:Image.open(io.BytesIO(base64.b64decode(s.split(',')[1]))).convert('RGBA')
   G,C,I=im(o['g']),im(o['c']),np.array(im(o['i']));bb=G.getbbox();w,h=bb[2]-bb[0],bb[3]-bb[1];k=larg/w;tam=(larg,round(h*k));P={}
   def b64(x):
    f=io.BytesIO();x.crop(bb).resize(tam,Image.LANCZOS).save(f,'WEBP',quality=78,method=6);return 'data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
   for i,nm in enumerate(o['ids']):
    if nm=='d':continue
    m=(np.abs(I[...,0].astype(int)-(i+1)*8)<=2)&(I[...,3]>250);lb,q=ndimage.label(ndimage.binary_opening(m));m=lb==1+np.argmax(ndimage.sum(m,lb,range(1,q+1)))
    m=cv2.dilate(m.astype('uint8'),np.ones((3,3)));cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);c=max(cs,key=cv2.contourArea);c=cv2.approxPolyDP(c,1.3,True)[:,0,:]
    ys,xs=np.nonzero(m);corpo=ys<np.percentile(ys,38) if modo=='h' else xs>np.percentile(xs,62) # o corpo da vértebra, onde pousa a linha do nome
    r=lambda v,d:round((float(v)-d)*k);P[nm]={'d':'M'+'L'.join(f'{r(x,bb[0])} {r(y,bb[1])}' for x,y in c)+'Z','b':[r(xs.min(),bb[0]),r(ys.min(),bb[1]),r(xs.max(),bb[0]),r(ys.max(),bb[1])],'c':[r(xs[corpo].mean(),bb[0]),r(ys[corpo].mean(),bb[1])]}
   ordem=[f'C{i}' for i in range(1,8)]+[f'T{i}' for i in range(1,13)]+[f'L{i}' for i in range(1,6)]+['S']
   json.dump({'w':tam[0],'h':tam[1],'gesso':b64(G),'coral':b64(C),'v':[{'n':n,**P[n]} for n in ordem]},open(f'{R}/data/coluna-{modo}.json','w'),separators=(',',':'))
   print(modo,tam,os.path.getsize(f'{R}/data/coluna-{modo}.json'))
  b.close()
finally: srv.terminate()
