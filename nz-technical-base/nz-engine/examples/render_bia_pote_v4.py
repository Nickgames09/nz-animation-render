#!/usr/bin/env python3
"""NZ original: Bia e o pote que sumiu (Ep.1).
Mecânicas adaptadas de referência: conflito no 1º frame, microdiálogos,
elenco recorrente, props/contadores legíveis, reação deadpan, callback e
cliffhanger com CTA de uma palavra. Personagens/texto/arte originais NZ.
"""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.expanduser('~/workspace/nz-engine/examples'))
sys.path.insert(0, os.path.expanduser('~/workspace/nz-engine'))
import render_mel_v7 as M
from nzengine.audio import synth_music, write_wav, SR

W,H,FPS=1080,1920,60
C, font, clamp, smooth, lerp = M.C, M.font, M.clamp, M.smooth, M.lerp
BASE=os.path.expanduser('~/workspace/nz-engine/build/bia-pote-v4')
AUDIO_BASE=os.path.expanduser('~/workspace/nz-engine/build/bia-pote-v3')
OUT=os.path.expanduser('~/workspace/your_files/nz-bia-pote-ep1-prototipo-v4.mp4')

LINES=[
 ('bia',"Ué? Cadê o pote de mel da festa?!",['pote','mel','festa']),
 ('tito',"Eu? Não vi nada. Eu tava... piscando.",['nada','piscando']),
 ('bia',"Piscando? Por quanto tempo, Tito?",['Piscando','tempo','Tito']),
 ('tito',"Só... quarenta e sete piscadas.",['quarenta','sete','piscadas']),
 ('bia',"Tá bom. Pista um: uma colher limpa demais.",['Pista','um','colher','limpa']),
 ('lento',"Ah, sim. Eu arquivei essa colher ontem.",['arquivei','colher','ontem']),
 ('bia',"Você arquivou... uma colher?",['arquivou','colher']),
 ('lento',"Com etiqueta. E número de registro.",['etiqueta','número','registro']),
 ('bia',"Pista dois: pegada de geleia roxa.",['Pista','dois','pegada','roxa']),
 ('tito',"Eu nem gosto de geleia.",['nem','gosto','geleia']),
 ('bia',"Tito... a sua boca tá roxa.",['Tito','boca','roxa']),
 ('tito',"Isso aqui? É... batom de amora.",['batom','amora']),
 ('bia',"Alguém bateu na porta do favo! Comenta: ABRE ou FICA?",['porta','favo','ABRE','FICA']),
]
NARR=[f'{AUDIO_BASE}/narr/line{i+1}.wav' for i in range(len(LINES))]
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]))
AD=[dur(p) for p in NARR]
DURS=[d+0.38 for d in AD]; DURS[-1]+=0.55
STARTS=np.cumsum([0]+DURS[:-1]).tolist(); TOTAL=sum(DURS)
PISTAS=[0,0,0,0,1,1,1,1,2,2,2,2,2]

def speech_intervals(path):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',path,'-ac','1','-ar','16000','-f','f32le','-'])
    a=np.frombuffer(raw,dtype=np.float32); win=160
    n=len(a)//win; env=np.sqrt(np.mean(a[:n*win].reshape(n,win)**2,axis=1))
    active=env>max(.008,np.percentile(env,92)*.10)
    intervals=[]; i=0
    while i<n:
        if active[i]:
            j=i
            gap=0
            while j<n:
                if active[j]: gap=0
                else:
                    gap+=1
                    if gap>16: break
                j+=1
            end_i=j-gap
            if end_i-i>=8: intervals.append((i*.01,end_i*.01))
            i=j
        else:i+=1
    return intervals or [(0,dur(path))]

PHRASE_GROUPS=[
 [['Ué?'],['Cadê o pote'],['de mel da festa?!']],
 [['Eu?'],['Não vi nada.'],['Eu tava...'],['piscando.']],
 [['Piscando?'],['Por quanto tempo,'],['Tito?']],
 [['Só...'],['quarenta e sete'],['piscadas.']],
 [['Tá bom.'],['Pista um:'],['uma colher'],['limpa demais.']],
 [['Ah, sim.'],['Eu arquivei'],['essa colher ontem.']],
 [['Você arquivou...'],['uma colher?']],
 [['Com etiqueta.'],['E número'],['de registro.']],
 [['Pista dois:'],['pegada de'],['geleia roxa.']],
 [['Eu nem gosto'],['de geleia.']],
 [['Tito...'],['a sua boca'],['tá roxa.']],
 [['Isso aqui?'],['É... batom de amora.']],
 [['Alguém bateu'],['na porta do favo!'],['Comenta:'],['ABRE ou FICA?']],
]
# grupos acima são por fala; dentro de cada frase detectada, reparte por tamanho
PHRASE_ASSIGN=[[0,1,1],[0,1,2,2],[0,1,1],[0,1,1],[0,1,2,2],[0,1,1],[0,1],[0,1,1],[0,1,1],[0,0],[0,1,1],[0,1],[0,0,1,2]]
def caption_chunks():
    chunks=[]
    for si,((who,text,keys),st) in enumerate(zip(LINES,STARTS)):
        groups=[g[0].split() for g in PHRASE_GROUPS[si]]
        weights=np.array([sum(len(x)+2 for x in g) for g in groups],float)
        a=st+.08; b=st+AD[si]-.05
        bounds=np.concatenate([[a],a+np.cumsum(weights)/weights.sum()*(b-a)])
        for gi,g in enumerate(groups):
            ws=[{'text':w,'keyword':w.strip('.,!?:…') in keys} for w in g]
            chunks.append((bounds[gi],bounds[gi+1],ws,si))
    return chunks
CHUNKS=caption_chunks()
CHUNKS=[(s,min(e,CHUNKS[k+1][0]) if k+1<len(CHUNKS) else TOTAL-.05,ws,si) for k,(s,e,ws,si) in enumerate(CHUNKS)]

def draw_caption(img,t):
    cur=next(((s,ws) for s,e,ws,si in CHUNKS if s<=t<e),None)
    if not cur:return
    s0,ws=cur; size=82; layer=Image.new('RGBA',(W,240),(0,0,0,0));d=ImageDraw.Draw(layer)
    while size>54:
        f=font(size); widths=[d.textlength(w['text']+' ',font=f) for w in ws]
        if sum(widths)<=990:break
        size-=4
    x=(W-sum(widths))/2
    for w,wd in zip(ws,widths):
        d.text((x,72),w['text'],font=f,fill=C('#ffd147') if w['keyword'] else (255,255,255,255),stroke_width=8,stroke_fill=(34,20,10,255));x+=wd
    img.alpha_composite(layer,(0,1610))

def _hexpts(x,y,r):
    return [(x+r*math.cos(math.radians(60*k-30)),y+r*math.sin(math.radians(60*k-30))) for k in range(6)]

def _jar(d,x,y,s,fill,label='#fff3d6'):
    d.rounded_rectangle([x-52*s,y-88*s,x+52*s,y+88*s],26*s,fill=fill,outline=(74,42,18,255),width=max(3,int(6*s)))
    d.rounded_rectangle([x-58*s,y-112*s,x+58*s,y-78*s],14*s,fill=(112,66,28,255),outline=(74,42,18,255),width=max(3,int(5*s)))
    d.rounded_rectangle([x-36*s,y-28*s,x+36*s,y+38*s],12*s,fill=label)
    d.ellipse([x-38*s,y-68*s,x-14*s,y+58*s],fill=(255,255,255,58))

def _shelf(d,x,y,w,seed=0):
    # sombra, tábua com espessura e suportes
    d.rounded_rectangle([x-w/2+10,y+18,x+w/2+10,y+58],16,fill=(20,10,5,105))
    d.rounded_rectangle([x-w/2,y,x+w/2,y+34],14,fill=(128,76,34,255),outline=(74,42,18,255),width=5)
    d.line([(x-w/2+18,y+8),(x+w/2-18,y+8)],fill=(255,205,130,95),width=5)
    for sg in (-1,1):
        d.polygon([(x+sg*(w/2-55),y+34),(x+sg*(w/2-18),y+34),(x+sg*(w/2-55),y+92)],fill=(86,50,24,255))

_BG={}
def bg(i,t):
    if i in _BG:return _BG[i].copy()
    palettes=[('#2d1b45','#7a3d16'),('#123b3a','#31572c'),('#38204d','#8a4b1d'),('#17324f','#6b3410'),('#432040','#935116'),('#26324d','#6e4517'),('#3d2440','#7c4a16'),('#1f3a4d','#79511a'),('#33204d','#6d3418'),('#123b3a','#31572c'),('#40224d','#8a4b1d'),('#17324f','#6b3410'),('#24143d','#5c2d12')]
    a,b=palettes[i]
    img=M.vgrad(W,H,[(0,C(a)[:3]),(.52,C(b)[:3]),(.78,(74,42,22)),(1,(34,19,11))])
    d=ImageDraw.Draw(img,'RGBA')
    # parede de favo com células volumétricas (fundo, sem competir)
    import random
    rng=random.Random(100+i)
    for row in range(8):
        for col in range(7):
            x=-55+col*178+(88 if row%2 else 0); y=118+row*154; r=92
            tone=rng.choice([(112,66,30),(126,76,34),(98,58,34),(138,84,36)])
            d.polygon(_hexpts(x,y+7,r),fill=(42,24,14,105))
            d.polygon(_hexpts(x,y,r),fill=tone+(112,),outline=(52,30,16,120),width=6)
            d.polygon(_hexpts(x,y-4,r*.66),fill=(255,190,92,34))
            d.line([_hexpts(x,y,r-8)[4],_hexpts(x,y,r-8)[5],_hexpts(x,y,r-8)[0]],fill=(255,224,150,58),width=5)
    # véu atmosférico + paredes laterais em perspectiva
    M.overlay(img,lambda od:od.rectangle([0,0,W,1180],fill=(24,12,34,72)),blur=36)
    d=ImageDraw.Draw(img,'RGBA')
    d.polygon([(0,0),(150,90),(150,1420),(0,1540)],fill=(28,16,30,150))
    d.polygon([(1080,0),(930,90),(930,1420),(1080,1540)],fill=(28,16,30,150))
    d.line([(150,90),(150,1420)],fill=(255,205,130,52),width=5)
    d.line([(930,90),(930,1420)],fill=(255,205,130,52),width=5)
    # janela arqueada: moldura, cortinas, luar e luz fria entrando
    M.overlay(img,lambda od:od.polygon([(745,600),(1000,600),(1080,1260),(560,1260)],fill=(150,190,255,30)),blur=42)
    d=ImageDraw.Draw(img,'RGBA')
    d.rounded_rectangle([718,205,1022,622],132,fill=(74,42,22,255),outline=(255,214,130,170),width=8)
    d.rounded_rectangle([742,229,998,598],112,fill=(25,27,72,255))
    for sx,sy,sr in [(790,330,6),(820,470,5),(950,500,6),(785,535,5),(930,300,4),(870,420,4)]:
        d.ellipse([sx-sr,sy-sr,sx+sr,sy+sr],fill=(255,255,255,215))
    d.ellipse([842,282,952,392],fill=(255,241,190,255))
    d.ellipse([812,266,922,376],fill=(25,27,72,255))
    d.line([(870,229),(870,598)],fill=(255,214,130,120),width=7)
    d.line([(742,414),(998,414)],fill=(255,214,130,90),width=6)
    for sg,x in ((-1,742),(1,998)):
        d.polygon([(x,229),(x-sg*72,270),(x-sg*58,598),(x,598)],fill=(122,52,74,225))
        for k in range(4):
            xx=x-sg*(14+k*15); d.line([(xx,250),(xx-sg*8,580)],fill=(255,170,180,54),width=5)
    d.rounded_rectangle([700,596,1040,640],18,fill=(128,76,34,255),outline=(74,42,18,255),width=5)
    # luminária pendurada (luz quente principal)
    lx=250 if i%2==0 else 300
    M.overlay(img,lambda od:od.polygon([(lx-70,330),(lx+70,330),(lx+360,1320),(lx-360,1320)],fill=(255,190,92,34)),blur=48)
    M.overlay(img,lambda od:od.ellipse([lx-210,190,lx+210,560],fill=(255,205,110,62)),blur=54)
    d=ImageDraw.Draw(img,'RGBA')
    d.line([(lx,0),(lx,255)],fill=(38,24,16,255),width=9)
    d.polygon([(lx-92,350),(lx+92,350),(lx+52,248),(lx-52,248)],fill=(42,94,82,255),outline=(18,48,42,255),width=7)
    d.ellipse([lx-58,322,lx+58,392],fill=(255,226,150,255))
    d.ellipse([lx-30,330,lx+8,366],fill=(255,255,235,230))
    # prateleira esquerda com potes/livros (cenário vivo, varia por cena)
    if i not in (0,):
        _shelf(d,255,735,390,i)
        _jar(d,145,642,.82,(214,132,28,235))
        _jar(d,255,650,.72,(150,72,150,225))
        for k,col in enumerate([(46,125,107,255),(184,72,82,255),(70,96,150,255)]):
            x=345+k*38; d.rounded_rectangle([x,612+k*5,x+30,735],7,fill=col,outline=(40,24,14,255),width=4)
            d.line([(x+7,632+k*5),(x+23,632+k*5)],fill=(255,240,200,150),width=4)
    # quadro/relógio pequeno na parede direita baixa
    if i%3==1:
        d.rounded_rectangle([800,760,985,945],28,fill=(255,243,214,235),outline=(112,66,28,255),width=8)
        d.ellipse([845,792,940,887],outline=(90,52,16,255),width=7)
        d.line([(892,840),(892,808)],fill=(90,52,16,255),width=7)
        d.line([(892,840),(918,852)],fill=(90,52,16,255),width=7)
        d.text((892,918),'FESTA 19H',font=font(30),fill=(90,52,16,255),anchor='mm')
    # piso em perspectiva: tábuas convergindo + rodapé + tapete
    d.polygon([(0,1295),(1080,1255),(1080,1920),(0,1920)],fill=(72,42,24,255))
    d.rectangle([0,1262,W,1306],fill=(46,27,16,235))
    d.line([(0,1266),(1080,1266)],fill=(255,205,130,70),width=5)
    for k in range(9):
        x=-260+k*190; d.line([(540+(x-540)*.42,1306),(x,1920)],fill=(38,21,12,150),width=7)
        d.line([(540+(x-540)*.42+8,1306),(x+12,1920)],fill=(255,190,110,34),width=3)
    for yy in (1405,1505,1625,1785):
        d.line([(0,yy),(1080,yy-28)],fill=(38,21,12,105),width=6)
    # tapete oval com borda (assenta personagens)
    d.ellipse([105,1235,975,1515],fill=(104,44,66,235),outline=(255,205,130,105),width=7)
    d.ellipse([165,1268,915,1482],outline=(255,220,160,72),width=6)
    d.ellipse([240,1302,840,1448],fill=(126,56,76,180))
    # poça de luz quente no centro do palco
    M.overlay(img,lambda od:od.ellipse([180,760,900,1510],fill=(255,196,105,30)),blur=70)
    _BG[i]=img;return img.copy()

_SH={}
def shadow(img,x,y,w=430):
    key=int(w)
    if key not in _SH:
        sp=Image.new('RGBA',(key+80,110),(0,0,0,0))
        ImageDraw.Draw(sp).ellipse([40,25,key+40,85],fill=(10,5,2,110))
        _SH[key]=sp.filter(ImageFilter.GaussianBlur(16))
    sp=_SH[key];img.alpha_composite(sp,(int(x-sp.width/2),int(y-55)))

def beetle(img,x,y,s,t,expr='deadpan',purple=False,blink=False):
    shadow(img,x,y+330*s,430*s); d=ImageDraw.Draw(img,'RGBA')
    bob=math.sin(t*2.1)*7*s; y+=bob
    # pernas/braços articulados
    for sg in (-1,1):
        for k,yy in enumerate((190,255,315)):
            sway=math.sin(t*3+k+sg)*10*s
            d.line([(x+sg*120*s,y+yy*s),(x+sg*205*s,y+(yy+55)*s+sway),(x+sg*190*s,y+(yy+105)*s)],fill=C('#173f3a'),width=int(25*s),joint='curve')
        wave=math.sin(t*5)*12*s if expr=='shrug' else 0
        hand=(x+sg*285*s,y+(35 if expr=='shrug' else 145)*s+wave)
        d.line([(x+sg*145*s,y+95*s),(x+sg*235*s,y+105*s),hand],fill=C('#173f3a'),width=int(28*s),joint='curve')
        d.ellipse([hand[0]-27*s,hand[1]-27*s,hand[0]+27*s,hand[1]+27*s],fill=C('#2e7d6b'))
    # casco com volume
    d.ellipse([x-185*s,y-55*s,x+185*s,y+355*s],fill=C('#1f6f5f'),outline=C('#0f3d36'),width=int(8*s))
    d.line([(x,y-35*s),(x,y+340*s)],fill=C('#0f3d36'),width=int(8*s))
    for yy in (80,160,240):
        d.arc([x-160*s,y+(yy-45)*s,x+160*s,y+(yy+65)*s],15,165,fill=(160,255,220,90),width=int(6*s))
    # volume do casco: luz quente à esquerda, sombra à direita, manchas e rim
    d.pieslice([x-185*s,y-55*s,x+185*s,y+355*s],270,90,fill=(8,48,42,36))
    d.ellipse([x-145*s,y+15*s,x-55*s,y+210*s],fill=(190,255,226,30))
    d.arc([x-178*s,y-42*s,x+178*s,y+345*s],105,245,fill=(210,255,238,150),width=max(3,int(7*s)))
    for dx,dy,r in [(-105,105,20),(105,150,16),(-78,255,14),(88,275,18)]:
        d.ellipse([x+(dx-r)*s,y+(dy-r)*s,x+(dx+r)*s,y+(dy+r)*s],fill=(10,70,60,82))
    # lenço de guarda
    d.polygon([(x-105*s,y-38*s),(x+105*s,y-38*s),(x+58*s,y+48*s),(x,y+78*s),(x-58*s,y+48*s)],fill=C('#c94f5e'),outline=C('#7c2733'),width=max(3,int(6*s)))
    d.ellipse([x-24*s,y+18*s,x+24*s,y+62*s],fill=C('#ffd147'),outline=C('#8a5a00'),width=max(2,int(4*s)))
    # cabeça
    d.ellipse([x-145*s,y-285*s,x+145*s,y-35*s],fill=C('#39b58f'),outline=C('#0f3d36'),width=int(8*s))
    d.ellipse([x-118*s,y-262*s,x-28*s,y-120*s],fill=(205,255,236,58))
    d.arc([x-140*s,y-280*s,x+140*s,y-40*s],100,240,fill=(220,255,242,145),width=max(3,int(6*s)))
    for sg in (-1,1):
        d.ellipse([x+sg*92*s-30*s,y-118*s,x+sg*92*s+30*s,y-82*s],fill=(255,150,120,72))
    for sg in (-1,1):
        d.line([(x+sg*55*s,y-270*s),(x+sg*105*s,y-355*s)],fill=C('#0f3d36'),width=int(15*s))
        d.ellipse([x+sg*105*s-24*s,y-380*s,x+sg*105*s+24*s,y-332*s],fill=C('#ffd147'))
    closed=blink and ((t*1.7)%1<.42)
    for sg in (-1,1):
        ex=x+sg*58*s;ey=y-175*s
        if closed:d.line([(ex-34*s,ey),(ex+34*s,ey)],fill=C('#10251f'),width=int(10*s))
        else:
            d.ellipse([ex-38*s,ey-48*s,ex+38*s,ey+48*s],fill=(255,255,255,255))
            look=14*s if expr=='deadpan' else 0
            d.ellipse([ex-15*s+look,ey-18*s,ex+15*s+look,ey+18*s],fill=C('#10251f'))
            d.ellipse([ex-5*s+look,ey-12*s,ex+5*s+look,ey-2*s],fill=(255,255,255,255))
    # sobrancelha deadpan + boca
    d.line([(x-95*s,y-238*s),(x-25*s,y-226*s)],fill=C('#0f3d36'),width=int(11*s))
    d.line([(x+25*s,y-226*s),(x+95*s,y-238*s)],fill=C('#0f3d36'),width=int(11*s))
    if purple:
        d.ellipse([x-58*s,y-105*s,x+58*s,y-58*s],fill=C('#7b2d8b'))
        d.ellipse([x-35*s,y-98*s,x+5*s,y-72*s],fill=(190,100,220,180))
    else:d.line([(x-42*s,y-82*s),(x+42*s,y-82*s)],fill=C('#0f3d36'),width=int(10*s))
    # distintivo de guarda
    d.polygon([(x-42*s,y+92*s),(x+42*s,y+92*s),(x+34*s,y+162*s),(x,y+189*s),(x-34*s,y+162*s)],fill=C('#ffd147'),outline=C('#8a5a00'),width=int(5*s))
    d.text((x,y+129*s),'T',font=font(int(54*s)),fill=C('#5a3410'),anchor='mm')

def snail(img,x,y,s,t):
    shadow(img,x,y+285*s,520*s);d=ImageDraw.Draw(img,'RGBA');bob=math.sin(t*1.4)*4*s;y+=bob
    # corpo
    d.rounded_rectangle([x-260*s,y+120*s,x+230*s,y+285*s],80*s,fill=C('#8fd0b2'),outline=C('#2d6b4f'),width=int(7*s))
    d.ellipse([x+105*s,y-105*s,x+285*s,y+190*s],fill=C('#a8dfc2'),outline=C('#2d6b4f'),width=int(7*s))
    # concha espiral arquivo
    cx,cy=x-95*s,y+35*s
    for r,col in [(205,'#8a4b8f'),(168,'#b06ab5'),(128,'#8a4b8f'),(88,'#c98bd0'),(48,'#7b2d8b')]:
        d.ellipse([cx-r*s,cy-r*s,cx+r*s,cy+r*s],fill=C(col),outline=C('#4d1d57'),width=int(6*s))
    # espiral desenhada + brilho da concha + textura do corpo
    for rr in (178,140,102,64):
        d.arc([cx-rr*s,cy-rr*s,cx+rr*s,cy+rr*s],205,520,fill=(255,220,250,105),width=max(3,int(7*s)))
    d.arc([cx-200*s,cy-200*s,cx+200*s,cy+200*s],105,245,fill=(255,225,255,140),width=max(3,int(7*s)))
    for dx in (-160,-70,30,120):
        d.arc([x+(dx-45)*s,y+205*s,x+(dx+45)*s,y+285*s],10,170,fill=(45,107,79,90),width=max(2,int(5*s)))
    # cachecol de arquivista
    d.rounded_rectangle([x+92*s,y+82*s,x+268*s,y+150*s],30*s,fill=C('#e0a83c'),outline=C('#8a5a00'),width=max(3,int(6*s)))
    for dx in (130,175,220):
        d.line([(x+dx*s,y+88*s),(x+dx*s,y+144*s)],fill=(255,240,190,130),width=max(2,int(6*s)))
    d.ellipse([x+205*s,y+8*s,x+262*s,y+48*s],fill=(255,150,120,66))
    # olhos com óculos
    for sg in (-1,1):
        ex=x+(170+sg*48)*s;ey=y-145*s
        d.line([(x+185*s,y-70*s),(ex,ey)],fill=C('#2d6b4f'),width=int(14*s))
        d.ellipse([ex-34*s,ey-34*s,ex+34*s,ey+34*s],fill=(255,255,255,255),outline=C('#26324d'),width=int(7*s))
        d.ellipse([ex-11*s,ey-11*s,ex+11*s,ey+11*s],fill=C('#10251f'))
        d.line([(ex-22*s,ey-24*s),(ex+8*s,ey+18*s)],fill=(255,255,255,120),width=max(2,int(5*s)))
    d.line([(x+150*s,y+55*s),(x+235*s,y+55*s)],fill=C('#2d6b4f'),width=int(9*s)) # boca deadpan
    d.rounded_rectangle([x-35*s,y+205*s,x+105*s,y+265*s],18*s,fill=C('#f7e3b8'),outline=C('#8a5426'),width=int(5*s))
    d.text((x+35*s,y+235*s),'ARQ.',font=font(int(38*s)),fill=C('#5a3410'),anchor='mm')

def prop_spoon(img,x,y,s,rot=-18):
    shadow(img,x,y+330*s,300*s)
    sp=Image.new('RGBA',(360,760),(0,0,0,0));d=ImageDraw.Draw(sp)
    d.ellipse([95,35,265,285],fill=C('#d9e6ee'),outline=C('#7d93a5'),width=9)
    d.ellipse([125,70,215,230],fill=(255,255,255,170))
    d.ellipse([150,95,235,255],fill=(120,150,170,70))
    d.polygon([(215,55),(232,105),(282,118),(235,140),(222,190),(202,140),(152,125),(200,105)],fill=(255,255,255,220))
    d.rounded_rectangle([160,260,200,720],20,fill=C('#b9cbd8'),outline=C('#7d93a5'),width=7)
    sp=sp.rotate(rot,resample=Image.BILINEAR,expand=True).resize((int(360*s),int(760*s)),Image.LANCZOS)
    img.alpha_composite(sp,(int(x-sp.width/2),int(y-sp.height/2)))

def checklist(img,x,y,n,t):
    d=ImageDraw.Draw(img,'RGBA');pop=max(.08,smooth(clamp(t*2.2)))
    w,h=430*pop,560*pop
    d.rounded_rectangle([x-w/2+14,y-h/2+18,x+w/2+14,y+h/2+18],34,fill=(20,10,5,95))
    d.rounded_rectangle([x-w/2,y-h/2,x+w/2,y+h/2],34,fill=C('#fff3d6'),outline=C('#8a5426'),width=8)
    d.rounded_rectangle([x-72*pop,y-h/2-26*pop,x+72*pop,y-h/2+30*pop],18,fill=C('#b9cbd8'),outline=C('#7d93a5'),width=max(3,int(6*pop)))
    d.ellipse([x-22*pop,y-h/2-12*pop,x+22*pop,y-h/2+18*pop],fill=C('#7d93a5'))
    d.text((x,y-h/2+58*pop),'PISCADAS',font=font(int(52*pop)),fill=C('#5a3410'),anchor='mm')
    d.text((x,y+20*pop),str(n),font=font(int(170*pop)),fill=C('#7b2d8b'),anchor='mm')
    for k in range(5):
        yy=y+(145+k*48)*pop
        d.line([(x-150*pop,yy),(x-105*pop,yy)],fill=C('#2e9a7d'),width=int(10*pop))
        d.line([(x-70*pop,yy),(x+145*pop,yy)],fill=(90,52,16,120),width=int(8*pop))

def archive_box(img,x,y,s,label='COLHER Nº 042'):
    d=ImageDraw.Draw(img,'RGBA');shadow(img,x,y+210*s,560*s)
    d.polygon([(x+285*s,y-190*s),(x+345*s,y-245*s),(x+345*s,y+160*s),(x+285*s,y+215*s)],fill=C('#8a5426'),outline=C('#6e3f1c'),width=int(7*s))
    d.polygon([(x-285*s,y-190*s),(x-225*s,y-245*s),(x+345*s,y-245*s),(x+285*s,y-190*s)],fill=C('#d29a52'),outline=C('#6e3f1c'),width=int(7*s))
    d.rounded_rectangle([x-285*s,y-190*s,x+285*s,y+215*s],30*s,fill=C('#b97835'),outline=C('#6e3f1c'),width=int(8*s))
    d.rectangle([x-285*s,y-190*s,x+285*s,y-95*s],fill=C('#8a5426'))
    d.rectangle([x-34*s,y-245*s,x+34*s,y+215*s],fill=(255,226,170,72))
    d.line([(x-260*s,y+185*s),(x+260*s,y+185*s)],fill=(255,220,160,80),width=max(3,int(6*s)))
    d.rounded_rectangle([x-215*s,y-35*s,x+215*s,y+105*s],24*s,fill=C('#fff3d6'),outline=C('#8a5426'),width=int(6*s))
    d.text((x,y+35*s),label,font=font(int(52*s)),fill=C('#5a3410'),anchor='mm')
    d.text((x,y+165*s),'ARQUIVO DO FAVO',font=font(int(38*s)),fill=(255,255,255,230),anchor='mm')

def footprint(img,x,y,s):
    d=ImageDraw.Draw(img,'RGBA')
    for dx,dy,r in [(0,0,72),(-75,-95,34),(-25,-125,38),(35,-125,38),(82,-88,32)]:
        d.ellipse([x+(dx-r)*s,y+(dy-r)*s,x+(dx+r)*s,y+(dy+r)*s],fill=C('#7b2d8b'))
    d.ellipse([x-38*s,y-38*s,x+10*s,y+5*s],fill=(210,140,235,170))
    d.ellipse([x-58*s,y+42*s,x+58*s,y+82*s],fill=(90,30,110,90))

def door(img,x,y,s,shake=0):
    d=ImageDraw.Draw(img,'RGBA');x+=shake
    d.rounded_rectangle([x-305*s,y-565*s,x+305*s,y+545*s],105*s,fill=C('#3f240e'),outline=C('#ffd147'),width=int(8*s))
    d.rounded_rectangle([x-260*s,y-520*s,x+260*s,y+520*s],90*s,fill=C('#7c4a22'),outline=C('#3f240e'),width=int(12*s))
    d.rectangle([x-245*s,y+492*s,x+245*s,y+520*s],fill=(255,214,120,150))
    for dx in (-150,0,150):d.line([(x+dx*s,y-480*s),(x+dx*s,y+480*s)],fill=(255,190,100,55),width=int(7*s))
    d.ellipse([x-105*s,y-330*s,x+105*s,y-120*s],fill=C('#2b1740'),outline=C('#ffd147'),width=int(9*s))
    d.ellipse([x+145*s,y-35*s,x+215*s,y+35*s],fill=C('#ffd147'),outline=C('#8a5a00'),width=int(7*s))
    d.text((x,y+300*s),'TOC TOC',font=font(int(72*s)),fill=(255,255,255,255),anchor='mm',stroke_width=7,stroke_fill=(34,20,10,255))

_BEE={}
def paste_bee_fast(img,x,y,s,t,expr='happy',pose='present'):
    h=int(500*s);bucket=round(t*20)/20;key=(expr,pose,h,bucket)
    sp=_BEE.get(key)
    if sp is None:
        if len(_BEE)>40:_BEE.clear()
        base=M.bee_sprite(bucket,expr,pose);sp=base.resize((int(h*base.width/base.height),h),Image.LANCZOS);_BEE[key]=sp
    bob=math.sin(t*2.3)*9*s
    M.paste_subpixel(img,sp,x-sp.width/2,y-h/2+bob)

_CHIP={};_FG={}
def chip_fast(img,cx,cy,text,scale=1.0,fg='#ffd147'):
    key=(text,round(scale,2),fg)
    if key not in _CHIP:
        sp=Image.new('RGBA',(1000,180),(0,0,0,0));M.chip(sp,500,90,text,scale,fg);_CHIP[key]=sp
    sp=_CHIP[key];img.alpha_composite(sp,(int(cx-500),int(cy-90)))

def hud(img,i):
    d=ImageDraw.Draw(img,'RGBA')
    bw,gap=68,9;x0=(W-(13*bw+12*gap))/2
    for k in range(13):
        d.rounded_rectangle([x0+k*(bw+gap),42,x0+k*(bw+gap)+bw,58],8,fill=C('#ffd147') if k<=i else (255,255,255,65))
    chip_fast(img,540,132,f'BIA E O POTE · EP. 1 · PISTAS {PISTAS[i]}/3',.82)

def frame(t):
    i=max(j for j,st in enumerate(STARTS) if t>=st);lt=t-STARTS[i];p=clamp(lt/DURS[i])
    img=bg(i,t);d=ImageDraw.Draw(img,'RGBA')
    pop=smooth(clamp(lt*2.4))
    if i==0:
        M.title(img,[('SUMIU O POTE?!','#ffd147')],205,96)
        # contorno vazio do pote na prateleira = conflito visual
        _shelf(d,770,1035,520,0);_jar(d,585,942,.78,(214,132,28,235));_jar(d,955,942,.78,(150,72,150,225))
        M.overlay(img,lambda od:od.ellipse([610,610,930,1030],fill=(255,214,120,36)),blur=34);d=ImageDraw.Draw(img,'RGBA')
        d.rounded_rectangle([655,640,885,1010],62,outline=(255,255,255,225),width=9)
        for yy in range(665,1000,44):d.line([(668,yy),(872,yy)],fill=(255,255,255,42),width=4)
        d.text((770,820),'?',font=font(190),fill=(255,255,255,235),anchor='mm',stroke_width=6,stroke_fill=(60,34,12,255))
        paste_bee_fast(img,320,1035,1.34,t,'wow','present')
    elif i==1:
        beetle(img,540,1015,1.42,t,'deadpan',blink=True);chip_fast(img,540,430,'GUARDA TITO',.9)
    elif i==2:
        paste_bee_fast(img,340,1025,1.30,t,'deadpan','crossed');beetle(img,800,1065,.94,t,'deadpan',blink=True)
    elif i==3:
        beetle(img,315,1065,1.08,t,'deadpan',blink=True)
        checklist(img,760,885,int(47*smooth(clamp((lt-.25)/1.5))),lt)
    elif i==4:
        prop_spoon(img,750,835,1.18);paste_bee_fast(img,320,1045,1.28,t,'determined','point')
        chip_fast(img,735,430,'PISTA 1/3',.95)
    elif i==5:
        snail(img,410,1015,1.18,t);archive_box(img,800,1175,.78)
    elif i==6:
        paste_bee_fast(img,335,1025,1.30,t,'deadpan','shrug');snail(img,810,1105,.82,t)
    elif i==7:
        snail(img,285,1095,.92,t);archive_box(img,775,905,.95)
        chip_fast(img,735,430,'REGISTRO 042',.9)
    elif i==8:
        footprint(img,745,1035,1.38);footprint(img,560,1255,.88);paste_bee_fast(img,295,970,1.22,t,'determined','point')
        chip_fast(img,730,430,'PISTA 2/3',.95)
    elif i==9:
        beetle(img,540,1015,1.42,t,'deadpan',purple=True)
    elif i==10:
        paste_bee_fast(img,335,1025,1.30,t,'deadpan','crossed');beetle(img,805,1065,.97,t,'deadpan',purple=True)
    elif i==11:
        beetle(img,540,1015,1.45,t,'shrug',purple=True);chip_fast(img,540,420,'BATOM DE AMORA?',.9)
    else:
        shake=math.sin(t*34)*7 if lt<1.2 else 0
        door(img,700,915,.98,shake);paste_bee_fast(img,275,1065,1.18,t,'wow','present')
        chip_fast(img,300,1450,'ABRE',.95,fg='#8be26a');chip_fast(img,780,1450,'FICA',.95,fg='#ff9a7a')
    # poeira dourada discreta na luz (ambiente vivo, sem exagero)
    for k in range(22):
        px=(k*173+((t*13*(1+k%3))%80))%1040+20; py=420+((k*211+t*9)%820)
        rr=2.2+(k%3); d.ellipse([px-rr,py-rr,px+rr,py+rr],fill=(255,224,160,64))
    # câmera viva: punch-in subpixel contínuo em toda microcena
    z=1.015+0.035*p;cw,ch=W/z,H/z;cx,cy=W/2+math.sin(i*2.1)*18*p,H/2-10*p
    img=img.transform((W,H),Image.AFFINE,(cw/W,0,cx-cw/2,0,ch/H,cy-ch/2),resample=Image.BILINEAR)
    # foreground desfocado nas bordas (profundidade, cache) + vinheta suave
    off=round(math.sin(t*.45+i)*2)/2*14
    if off not in _FG:
        fg=Image.new('RGBA',(W,H),(0,0,0,0));fd=ImageDraw.Draw(fg)
        for cx,cy,r in [(-70+off,1510,210),(40+off,1740,250),(1150-off,1500,220),(1040-off,1760,260),(-60+off,250,150),(1140-off,230,160)]:
            fd.polygon(_hexpts(cx,cy,r),fill=(24,12,20,118),outline=(255,190,92,42),width=8)
        _FG[off]=fg.filter(ImageFilter.GaussianBlur(18))
    img.alpha_composite(_FG[off])
    if 'grade' not in _FG:
        gr=Image.new('RGBA',(W,H),(0,0,0,0))
        M.overlay(gr,lambda od:od.rectangle([0,0,W,190],fill=(10,5,16,72)),blur=44)
        M.overlay(gr,lambda od:od.rectangle([0,1740,W,H],fill=(10,5,12,82)),blur=44)
        _FG['grade']=gr
    img.alpha_composite(_FG['grade'])
    hud(img,i);draw_caption(img,t)
    return img.convert('RGB')

def load_audio(path):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',path,'-ac','1','-ar',str(SR),'-f','f32le','-'])
    return np.frombuffer(raw,dtype=np.float32).copy()

def build_audio():
    narr=np.zeros((int(TOTAL*SR),2),np.float32)
    pans={'bia':(-.65,.65),'tito':(.75,-.75),'lento':(.35,-.35)}
    for path,st,(who,_,_) in zip(NARR,STARTS,LINES):
        a=load_audio(path)*.92
        s=int((st+.10)*SR);e=min(len(narr),s+len(a))
        gl,gr=[10**(db/20) for db in pans[who]]
        narr[s:e,0]+=a[:e-s]*gl; narr[s:e,1]+=a[:e-s]*gr
    mono=narr.mean(1)
    music=synth_music(TOTAL,seed=19).astype(np.float32);music/=max(np.max(np.abs(music)),1e-6)
    pad=(480-len(mono)%480)%480;env=np.pad(np.abs(mono),(0,pad)).reshape(-1,480).max(1)
    env=np.convolve(env,np.ones(41)/41,'same');duck=1-.93*np.clip(env*2.6,0,1)
    duck=np.repeat(duck,480)[:len(music)]
    if len(duck)<len(music):duck=np.pad(duck,(0,len(music)-len(duck)),constant_values=1)
    music=music*duck[:,None]*.042
    # largura estéreo discreta da música (voz continua centrada)
    delay=int(.007*SR); music[delay:,1]=music[:-delay,1]*.96; music[:delay,1]*=.96
    mix=np.tanh((narr+music)*.98)*.94
    vm=np.sqrt(np.mean(mono[np.abs(mono)>.02]**2));mm=np.sqrt(np.mean(music[np.abs(mono)>.05]**2))
    print('musica abaixo da voz dB',round(float(20*np.log10(vm/max(mm,1e-9))),1),flush=True)
    out=f'{BASE}/mix.wav';write_wav(out,mix);return out

def render_seg(i):
    seg=f'{BASE}/seg{i}.mp4';f0=int(round(STARTS[i]*FPS));f1=int(round((STARTS[i]+DURS[i])*FPS))
    cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-profile:v','high','-pix_fmt','yuv420p','-preset','fast','-tune','animation','-threads','1','-crf','15','-maxrate','12M','-bufsize','24M','-g','60','-bf','2','-refs','3',seg]
    pr=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for fr in range(f0,f1):pr.stdin.write(frame(fr/FPS).tobytes())
    pr.stdin.close();pr.wait();assert pr.returncode==0;print('seg',i+1,f1-f0,flush=True);return seg

def main():
    os.makedirs(BASE,exist_ok=True)
    # legendas p/ QA agente
    caps=[{'start':round(s,3),'end':round(e,3),'text':' '.join(w['text'] for w in ws)} for s,e,ws,si in CHUNKS]
    json.dump(caps,open(f'{BASE}/captions.json','w'),ensure_ascii=False,indent=1)
    print('total',round(TOTAL,2),'cenas',len(LINES),'legendas',len(caps),flush=True)
    if '--stills' in sys.argv:
        for i,st in enumerate(STARTS):frame(st+DURS[i]*.55).save(f'{BASE}/still-{i+1}.png')
        return
    import concurrent.futures
    todo=[i for i in range(len(LINES)) if not(os.path.exists(f'{BASE}/seg{i}.mp4') and os.path.getsize(f'{BASE}/seg{i}.mp4')>300000)]
    print('render segs',todo,flush=True)
    with concurrent.futures.ProcessPoolExecutor(4) as ex:list(ex.map(render_seg,todo))
    segs=[f'{BASE}/seg{i}.mp4' for i in range(len(LINES))]
    lst=f'{BASE}/segs.txt';open(lst,'w').write('\n'.join("file '"+x+"'" for x in segs))
    audio=f'{AUDIO_BASE}/mix.wav'  # dublagem aprovada preservada
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',lst,'-i',audio,'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-14:TP=-1.5:LRA=11','-c:a','aac','-b:a','192k','-ar','48000','-shortest','-movflags','+faststart',OUT],check=True)
    frame(0).save(OUT.replace('.mp4','-capa.png'))
    subprocess.run(['ffmpeg','-v','error','-y','-i',OUT,'-vf','fps=2,scale=216:384,tile=8x8:margin=4:padding=4','-frames:v','1',OUT.replace('.mp4','-contact-sheet.png')],check=False)
    print('OK',OUT)

if __name__=='__main__':main()
