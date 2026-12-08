import pdfplumber, json
pdf=pdfplumber.open('/mnt/user-data/uploads/90051fea-Pr_tica.pdf')
out={}
for pi,pg in enumerate(pdf.pages):
    W,H=pg.width,pg.height
    ws=pg.extract_words(extra_attrs=['size'],keep_blank_chars=False,use_text_flow=False)
    # agrupa palavras em blocos: mesma "caixa" se próximas
    blocks=[]
    for w in sorted(ws,key=lambda w:(w['top'],w['x0'])):
        for b in blocks:
            if abs(b['size']-w['size'])<.6 and w['x0']<b['x1']+6 and w['x1']>b['x0']-6 and w['top']<b['bottom']+3.5 and w['bottom']>b['top']-3.5:
                b['x0']=min(b['x0'],w['x0']);b['x1']=max(b['x1'],w['x1']);b['top']=min(b['top'],w['top']);b['bottom']=max(b['bottom'],w['bottom']);b['t'].append(w['text']);break
        else: blocks.append(dict(x0=w['x0'],x1=w['x1'],top=w['top'],bottom=w['bottom'],t=[w['text']],size=w['size']))
    out[pi+1]=[dict(t=' '.join(b['t']),x=round(100*b['x0']/W,1),y=round(100*b['top']/H,1),w=round(100*(b['x1']-b['x0'])/W,1),h=round(100*(b['bottom']-b['top'])/H,1),s=round(b['size'],1)) for b in blocks]
json.dump(out,open('prat_blocks.json','w'),ensure_ascii=False)
for k,v in out.items():
    print(k, ' | '.join(f"{b['t']}[{b['s']}]" for b in v))
