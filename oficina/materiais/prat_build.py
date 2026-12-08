import json, pypdfium2 as P
B=json.load(open('prat_blocks.json'))
d=P.PdfDocument('/mnt/user-data/uploads/90051fea-Pr_tica.pdf')
META={2:('pr-face','Seios da face, conchas e meatos nasais','Cortes sagital e coronal da cabeça'),3:('pr-faringe','Faringe','Corte sagital mediano da cabeça e pescoço'),4:('pr-laringe','Laringe','Laringe isolada, vistas posterior e aberta'),
5:('pr-nervos','Nervos do pescoço e do tórax','Vago, laríngeo recorrente, frênico e intercostais'),6:('pr-laringe','Laringe e músculo cricotireóideo','Vista anterior do pescoço'),7:('pr-pulmao','Pulmão direito','Lobos, fissuras e brônquios dissecados'),8:('pr-pulmao','Pulmão esquerdo','Lobos, língula e brônquios dissecados'),
9:('pr-pleura','Pleuras, pedículo pulmonar e linfonodos','Tórax aberto'),10:('pr-carotida','Ramos da carótida','Dissecção lateral da face e do pescoço'),11:('pr-carotida','Ramos da carótida externa','Dissecção lateral da face e do pescoço'),
12:('pr-ms','Artérias do braço e do antebraço','Membro superior dissecado'),13:('pr-ms','Artérias da mão','Palma dissecada'),14:('pr-ms','Veias do antebraço e ramos da axilar e da subclávia','Membro superior e região axilar'),15:('pr-ms','Ramos da artéria subescapular','Região axilar')}
FIX={'Arco pulmonar superficial':'Arco palmar superficial','A. Facial torada':'Artéria facial','Só os buracos na face mediastinal do pulmão: Hiato pulmonar':'Hilo do pulmão','Ramo dorsal da artéria radial => forma o arco palmar profundo':'Artéria radial (forma o arco palmar profundo)',
'Artéria maxilar: ramo carótida externa':'Artéria maxilar','Pedículo pulmonar':'Raiz (pedículo) do pulmão','Linfonodo traqueobrônquico inferior (carinal)':'Linfonodo traqueobrônquico inferior (carinal)','N. Frênico (mais lateral)':'Nervo frênico','Brônquio lobar superior do PE':'Brônquio lobar superior','Brônquio lobar inferior do PE':'Brônquio lobar inferior','Brônquio segmentar basilar antero-medial do pulmão esquerdo':'Brônquio segmentar basilar anteromedial','Lobo superior do pulmão direito':'Lobo superior','Lobo inferior do pulmão direito':'Lobo inferior','Recesso costofrênico':'Recesso costodiafragmático','Artérias faciais':'Artéria facial','Espaço intrapleural':'Cavidade pleural (espaço intrapleural)','Membrana quadrangular da epiglote':'Membrana quadrangular','incisura interaritenóidea':'Incisura interaritenóidea','incisura cardíaca':'Incisura cardíaca','veia intermédia do cotovelo':'Veia intermédia do cotovelo','artéria toracoacromial':'Artéria toracoacromial','A. Faríngea ascendente':'Artéria faríngea ascendente','A. faríngea ascendente':'Artéria faríngea ascendente','Brônquio segmentar médio':'Brônquio segmentar medial','Brônquio segmentar basilar médio':'Brônquio segmentar basilar medial'}
NOTE={'Abaixo da concha média','Esquerdo: pelo arco aórtico','Direito: atrás da A. subclávia','Lateral','Medial'}
NOTAS={2:'O hiato semilunar e a bolha etmoidal ficam no meato médio, abaixo da concha nasal média.',5:'O nervo laríngeo recorrente direito contorna a artéria subclávia direita; o esquerdo contorna o arco da aorta. O frênico desce mais lateral, sobre o pericárdio.',14:'A veia cefálica sobe pela face lateral do antebraço e do braço; a basílica, pela face medial.'}
def nm(t):
    t=FIX.get(t,t); 
    for a,b in [('A. ','Artéria '),('V. ','Veia '),('N. ','Nervo '),('M. ','Músculo ')]:
        if t.startswith(a): t=b+t[len(a):]
    return t[0].upper()+t[1:]
pecas=[]
for p in range(2,16):
    blocks=[b for b in B[str(p)] if b['s']<14 and b['t'] not in NOTE]
    pg=d[p-1]; w,h=pg.get_size(); im=pg.render(scale=1200/w).to_pil().convert('RGB')
    f=f'img/lab2/pratica_{p:02d}.webp'; im.save('/home/claude/corpus/'+f,'WEBP',quality=72)
    r,t,v=META[p]; m=[]
    for b in blocks:
        pad=.6
        box=[round(b['x']-1.3,1),round(b['y']-.7,1),round(b['w']+2.6,1),round(b['h']+1.4,1)]
        m.append(dict(n=nm(b['t']),x=round(b['x']+b['w']/2,1),y=round(b['y']+b['h']/2,1),box=box))
    pc=dict(id=f'pr_{p:02d}',r=r,t=t,v=v,img=f,m=m,src2='pratica')
    if p in NOTAS: pc['nota']=NOTAS[p]
    pecas.append(pc)
json.dump(pecas,open('pecas_pratica.json','w'),ensure_ascii=False)
print(sum(len(x['m']) for x in pecas),'rótulos'); 
import os; print(sum(os.path.getsize('/home/claude/corpus/'+x['img']) for x in pecas)//1024,'KB')
