from hand import peca
import json
P=[]
A='Artéria '
P.append(peca('','cp',2,'cp_occipital','cp-arterias','Artéria occipital','Cabeça e pescoço, vista posterolateral',[('Artéria occipital',(69,54,16,4.5))]))
P.append(peca('','cp',3,'cp_facial_face','cp-arterias','Artéria facial na face','Face dissecada, vista lateral',[('Artéria facial',(22,71,18,5))]))
P.append(peca('','cp',4,'cp_ramos_ce1','cp-arterias','Ramos da carótida externa (1)','Região parotídea e cervical',[('Artéria temporal superficial',(20,0.5,11,11)),('Artéria maxilar',(9,23,21,7)),('Artéria facial',(16,29,21,8)),('Artéria tireóidea superior',(48,42,28,10))]))
P.append(peca('','cp',5,'cp_ramos_ce2','cp-arterias','Ramos da carótida externa (2)','Região cervical lateral',[('Artéria carótida interna',(57,33.5,11,3.5)),('Artéria carótida externa',(55,37.5,14,3.5)),('Artéria facial',(29,48,17,9)),('Artéria tireóidea superior',(56,44,21,10)),('Artéria lingual',(49,61,22,5))]))
P.append(peca('','cp',6,'cp_linguofacial','cp-arterias','Tronco linguofacial','Região cervical, ramos anteriores da carótida externa',[('Artéria tireóidea superior',(9,41,24,8)),('Tronco linguofacial',(52,44.5,15,4.5),'Anotado como "tronco comum": artérias lingual e facial nascendo juntas da carótida externa, uma variação frequente.'),('Artéria facial',(55,48.5,16,3.5)),('Artéria lingual',(37,65.5,21,5))]))
P.append(peca('','cp',7,'cp_maxilar','cp-arterias','Artérias maxilar, facial e lingual','Mandíbula seccionada, vista lateral profunda',[('Artéria maxilar',(58,32,37,6)),('Artéria facial',(37,52,31,6)),('Artéria lingual',(11,66,18,5))]))
P.append(peca('','cp',8,'cp_temporal','cp-arterias','Ramos terminais da carótida externa','Região parotídea',[('Artéria temporal superficial',(55,26,26,10)),('Artéria auricular posterior',(72,38,28,9)),('Artéria carótida externa',(53,46.5,14,4.5)),('Artéria maxilar',(8,43,27,8))]))
P.append(peca('','cp',12,'cp_temporal_ramos','cp-arterias','Ramos da artéria temporal superficial','Couro cabeludo dissecado, vista lateral',[('Ramo parietal',(17,45,18,8)),('Artéria temporal superficial',(20,52,23,9)),('Ramo frontal',(49,39,21,8))]))
P.append(peca('','cp',13,'cp_carotidas1','cp-arterias','Carótidas (1)','Pescoço, vista lateral, dedo no bulbo carótico',[('Artéria carótida externa',(52,32.5,19,4.5)),('Artéria carótida interna',(43,41.5,13,4.5)),('Artéria carótida comum',(58,44.5,17,4.5))]))
P.append(peca('','cp',14,'cp_carotidas2','cp-arterias','Carótidas (2)','Pescoço, vista lateral',[('Artéria carótida interna',(20,35,11,6)),('Artéria carótida externa',(34,30,11,5)),('Artéria laríngea superior',(53,38.5,31,5.5)),('Artéria tireóidea superior',(54,42.5,28,5.5))]))
P.append(peca('','cp',9,'cp_vertebral','cp-arterias','Artéria vertebral','Tórax e raiz do pescoço abertos',[('Artéria vertebral',(32,52,19,11))]))
P.append(peca('','cp',15,'cp_modelo','cp-modelo','Modelo: carótida, subclávia e axilar','Modelo anatômico do pescoço e do ombro, lado direito',[
('Artéria maxilar',(59,23.5,19,3)),('Artéria facial',(60,28,15,3)),('Artéria carótida interna',(42,31,7,4)),('Artéria carótida externa',(52,31.5,7,3)),('Artéria lingual',(60,32.5,13,3)),
('Artéria laríngea superior',(61,35,16,4.5),'Anotada como "faríngea superior"; pelo trajeto até a laringe corresponde à laríngea superior, ramo da tireóidea superior. Confira com a monitoria.'),('Artéria tireóidea superior',(61,39.5,15,4.5)),
('Artéria cervical ascendente',(36,36.5,15,6)),('Tronco tireocervical',(9,38.5,23,7)),('Artéria tireóidea inferior',(61,45.5,14,3)),('Artéria carótida comum',(54.5,50.5,6,3)),
('Artéria vertebral',(64,49.5,31,6),'Primeiro ramo da artéria subclávia; sobe pelos forames transversários.'),('Artéria subclávia direita',(64,60.5,16,3.5)),('Artéria cervical transversa',(10,54.5,15,4.5)),('Artéria supraescapular',(23,54.5,15,3.5)),
('Artéria axilar',(31,58,11,8)),('Artéria torácica superior',(39.5,61.5,10,5.5)),('Artéria torácica interna',(47.5,61.5,11,3.5)),('Ramo acromial',(12,63.5,11,4.5)),('Ramo deltóideo',(11,69.5,12,4.5)),('Artéria toracoacromial',(23,70.5,19,3.5)),('Ramo clavicular',(44,69.5,13,4.5)),('Ramo peitoral',(41,76.5,17,3.5)),
('Artéria torácica lateral',(0.5,74.5,19,4.5)),('Artéria subescapular',(0.5,81.5,15,3)),('Artéria circunflexa anterior do úmero',(1.5,86.5,15,4.5)),('Artéria circunflexa posterior do úmero',(13.5,89.5,15,4.5))]))
json.dump(P,open('pecas_cp.json','w'),ensure_ascii=False); print(len(P), sum(len(p['m']) for p in P))
