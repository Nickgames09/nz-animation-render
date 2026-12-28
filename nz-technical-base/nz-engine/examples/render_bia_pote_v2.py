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
BASE=os.path.expanduser('~/workspace/nz-engine/build/bia-pote-v2')
OUT=os.path.expanduser('~/workspace/your_files/nz-bia-pote-ep1-prototipo-v2.mp4')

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
NARR=[f'{BASE}/narr/line{i+1}.wav' for i in range(len(LINES))]
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]))
AD=[dur(p) for p in NARR]
DURS=[d+0.52 for d in AD]; DURS[-1]+=0.65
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
        intervals=speech_intervals(NARR[si])
        groups=[g[0].split() for g in PHRASE_GROUPS[si]]
        # distribui grupos pelas frases: 1º grupo na 1ª frase, último na última,
        # intermediários proporcionais; na prática os roteiros têm 1-2 grupos/frase
        assign=PHRASE_ASSIGN[si]
        # tempos por frase
        by_phrase={}
        for gi,g in enumerate(groups): by_phrase.setdefault(assign[gi],[]).append(g)
        line_chunks=[]
        for ph,gs in sorted(by_phrase.items()):
            a,b=intervals[min(ph,len(intervals)-1)]
            weights=np.array([sum(len(x)+2 for x in g) for g in gs],float)
            bounds=np.concatenate([[a],a+np.cumsum(weights)/weights.sum()*(b-a)])
            for gi,g in enumerate(gs):
                s0=st+.10+bounds[gi]; e0=st+.10+bounds[gi+1]
                ws=[{'text':w,'keyword':w.strip('.,!?:…') in keys} for w in g]
                line_chunks.append([s0,e0,ws,si])
        # segura legenda curta durante a pausa cômica até a próxima frase
        for j in range(len(line_chunks)-1):
            if line_chunks[j][1]-line_chunks[j][0]<.55:
                line_chunks[j][1]=min(line_chunks[j+1][0],line_chunks[j][0]+.85)
        for s0,e0,ws,si2 in line_chunks:
            chunks.append((s0,min(max(e0,s0+.42),st+DURS[si]-.03),ws,si2))
    return chunks
CHUNKS=caption_chunks()
CHUNKS=[(s,min(e,CHUNKS[k+1][0]) if k+1<len(CHUNKS) else e,ws,si) for k,(s,e,ws,si) in enumerate(CHUNKS)]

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

_BG={}
def bg(i,t):
    if i in _BG:return _BG[i].copy()
    palettes=[('#3a1c4d','#7a3418'),('#123b3a','#31572c'),('#40224d','#8a4b1d'),('#17324f','#6b3410'),('#4a2340','#935116'),('#26324d','#6e4517'),('#3d2440','#7c4a16'),('#1f3a4d','#79511a'),('#33204d','#6d3418'),('#123b3a','#31572c'),('#40224d','#8a4b1d'),('#17324f','#6b3410'),('#24143d','#5c2d12')]
    a,b=palettes[i]
    img=M.vgrad(W,H,[(0,C(a)[:3]),(.62,C(b)[:3]),(1,(38,20,12))])
    # favo de fundo em parallax lento
    off=int(math.sin(t*.35+i)*18)
    M.honeycomb(img,-70+off,150,7,4,92,alpha=34,seed=20+i)
    # véu escuro p/ favo virar textura de fundo, não competir com elenco
    M.overlay(img,lambda od:od.rectangle([0,0,W,760],fill=(20,10,28,118)),blur=30)
    d=ImageDraw.Draw(img,'RGBA')
    # janela arqueada com noite/lua (sem retângulo vazio)
    d.rounded_rectangle([735,225,1005,585],120,fill=(28,24,64,190),outline=(255,214,130,130),width=7)
    d.ellipse([855,285,955,385],fill=(255,240,190,235))
    d.ellipse([825,270,925,370],fill=(28,24,64,235))
    for sx,sy in [(790,330),(815,455),(950,475),(780,520)]:
        d.ellipse([sx-6,sy-6,sx+6,sy+6],fill=(255,255,255,210))
    d.line([(870,225),(870,585)],fill=(255,214,130,80),width=6)
    d.polygon([(0,1450),(1080,1390),(1080,1920),(0,1920)],fill=(54,29,16,235))
    for k in range(5):
        y=1490+k*72; d.line([(0,y),(1080,y-45)],fill=(255,190,100,24),width=4)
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
    d.pieslice([x-185*s,y-55*s,x+185*s,y+355*s],90,270,fill=C('#2e9a7d'))
    d.line([(x,y-35*s),(x,y+340*s)],fill=C('#0f3d36'),width=int(8*s))
    for yy in (80,160,240):
        d.arc([x-160*s,y+(yy-45)*s,x+160*s,y+(yy+65)*s],15,165,fill=(160,255,220,90),width=int(6*s))
    # cabeça
    d.ellipse([x-145*s,y-285*s,x+145*s,y-35*s],fill=C('#39b58f'),outline=C('#0f3d36'),width=int(8*s))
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
    d.polygon([(x-42*s,y+35*s),(x+42*s,y+35*s),(x+34*s,y+105*s),(x,y+132*s),(x-34*s,y+105*s)],fill=C('#ffd147'),outline=C('#8a5a00'),width=int(5*s))
    d.text((x,y+72*s),'T',font=font(int(54*s)),fill=C('#5a3410'),anchor='mm')

def snail(img,x,y,s,t):
    shadow(img,x,y+285*s,520*s);d=ImageDraw.Draw(img,'RGBA');bob=math.sin(t*1.4)*4*s;y+=bob
    # corpo
    d.rounded_rectangle([x-260*s,y+120*s,x+230*s,y+285*s],80*s,fill=C('#8fd0b2'),outline=C('#2d6b4f'),width=int(7*s))
    d.ellipse([x+105*s,y-105*s,x+285*s,y+190*s],fill=C('#a8dfc2'),outline=C('#2d6b4f'),width=int(7*s))
    # concha espiral arquivo
    cx,cy=x-95*s,y+35*s
    for r,col in [(205,'#8a4b8f'),(168,'#b06ab5'),(128,'#8a4b8f'),(88,'#c98bd0'),(48,'#7b2d8b')]:
        d.ellipse([cx-r*s,cy-r*s,cx+r*s,cy+r*s],fill=C(col),outline=C('#4d1d57'),width=int(6*s))
    # olhos com óculos
    for sg in (-1,1):
        ex=x+(170+sg*48)*s;ey=y-145*s
        d.line([(x+185*s,y-70*s),(ex,ey)],fill=C('#2d6b4f'),width=int(14*s))
        d.ellipse([ex-34*s,ey-34*s,ex+34*s,ey+34*s],fill=(255,255,255,255),outline=C('#26324d'),width=int(7*s))
        d.ellipse([ex-11*s,ey-11*s,ex+11*s,ey+11*s],fill=C('#10251f'))
    d.line([(x+150*s,y+55*s),(x+235*s,y+55*s)],fill=C('#2d6b4f'),width=int(9*s)) # boca deadpan
    d.rounded_rectangle([x-35*s,y+205*s,x+105*s,y+265*s],18*s,fill=C('#f7e3b8'),outline=C('#8a5426'),width=int(5*s))
    d.text((x+35*s,y+235*s),'ARQ.',font=font(int(38*s)),fill=C('#5a3410'),anchor='mm')

def prop_spoon(img,x,y,s,rot=-18):
    sp=Image.new('RGBA',(360,760),(0,0,0,0));d=ImageDraw.Draw(sp)
    d.ellipse([95,35,265,285],fill=C('#d9e6ee'),outline=C('#7d93a5'),width=9)
    d.ellipse([125,70,215,230],fill=(255,255,255,150))
    d.rounded_rectangle([160,260,200,720],20,fill=C('#b9cbd8'),outline=C('#7d93a5'),width=7)
    sp=sp.rotate(rot,resample=Image.BILINEAR,expand=True).resize((int(360*s),int(760*s)),Image.LANCZOS)
    img.alpha_composite(sp,(int(x-sp.width/2),int(y-sp.height/2)))

def checklist(img,x,y,n,t):
    d=ImageDraw.Draw(img,'RGBA');pop=max(.08,smooth(clamp(t*2.2)))
    w,h=430*pop,560*pop
    d.rounded_rectangle([x-w/2,y-h/2,x+w/2,y+h/2],34,fill=C('#fff3d6'),outline=C('#8a5426'),width=8)
    d.text((x,y-h/2+58*pop),'PISCADAS',font=font(int(52*pop)),fill=C('#5a3410'),anchor='mm')
    d.text((x,y+20*pop),str(n),font=font(int(170*pop)),fill=C('#7b2d8b'),anchor='mm')
    for k in range(5):
        yy=y+(145+k*48)*pop
        d.line([(x-150*pop,yy),(x-105*pop,yy)],fill=C('#2e9a7d'),width=int(10*pop))
        d.line([(x-70*pop,yy),(x+145*pop,yy)],fill=(90,52,16,120),width=int(8*pop))

def archive_box(img,x,y,s,label='COLHER Nº 042'):
    d=ImageDraw.Draw(img,'RGBA');shadow(img,x,y+210*s,560*s)
    d.rounded_rectangle([x-285*s,y-190*s,x+285*s,y+215*s],30*s,fill=C('#b97835'),outline=C('#6e3f1c'),width=int(8*s))
    d.rectangle([x-285*s,y-190*s,x+285*s,y-95*s],fill=C('#8a5426'))
    d.rounded_rectangle([x-215*s,y-35*s,x+215*s,y+105*s],24*s,fill=C('#fff3d6'),outline=C('#8a5426'),width=int(6*s))
    d.text((x,y+35*s),label,font=font(int(52*s)),fill=C('#5a3410'),anchor='mm')
    d.text((x,y+165*s),'ARQUIVO DO FAVO',font=font(int(38*s)),fill=(255,255,255,230),anchor='mm')

def footprint(img,x,y,s):
    d=ImageDraw.Draw(img,'RGBA')
    for dx,dy,r in [(0,0,72),(-75,-95,34),(-25,-125,38),(35,-125,38),(82,-88,32)]:
        d.ellipse([x+(dx-r)*s,y+(dy-r)*s,x+(dx+r)*s,y+(dy+r)*s],fill=C('#7b2d8b'))
    d.ellipse([x-38*s,y-38*s,x+10*s,y+5*s],fill=(210,140,235,150))

def door(img,x,y,s,shake=0):
    d=ImageDraw.Draw(img,'RGBA');x+=shake
    d.rounded_rectangle([x-260*s,y-520*s,x+260*s,y+520*s],90*s,fill=C('#6e3f1c'),outline=C('#3f240e'),width=int(12*s))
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

_CHIP={}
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
        d.rounded_rectangle([610,610,930,1010],70,outline=(255,255,255,210),width=9)
        d.text((770,800),'?',font=font(190),fill=(255,255,255,230),anchor='mm')
        paste_bee_fast(img,330,1050,1.18,t,'wow','present')
    elif i==1:
        beetle(img,540,1030,1.25,t,'deadpan',blink=True);chip_fast(img,540,430,'GUARDA TITO',.9)
    elif i==2:
        paste_bee_fast(img,360,1040,1.15,t,'deadpan','crossed');beetle(img,790,1080,.82,t,'deadpan',blink=True)
    elif i==3:
        beetle(img,330,1080,.95,t,'deadpan',blink=True)
        checklist(img,745,900,int(47*smooth(clamp((lt-.25)/1.5))),lt)
    elif i==4:
        prop_spoon(img,735,850,1.05);paste_bee_fast(img,330,1060,1.12,t,'determined','point')
        chip_fast(img,735,430,'PISTA 1/3',.95)
    elif i==5:
        snail(img,430,1030,1.05,t);archive_box(img,790,1180,.72)
    elif i==6:
        paste_bee_fast(img,360,1040,1.15,t,'deadpan','shrug');snail(img,800,1120,.72,t)
    elif i==7:
        snail(img,340,1100,.88,t);archive_box(img,735,920,.95)
        chip_fast(img,735,430,'REGISTRO 042',.9)
    elif i==8:
        footprint(img,730,1050,1.25);footprint(img,555,1260,.8);paste_bee_fast(img,300,980,1.08,t,'determined','point')
        chip_fast(img,730,430,'PISTA 2/3',.95)
    elif i==9:
        beetle(img,540,1030,1.25,t,'deadpan',purple=True)
    elif i==10:
        paste_bee_fast(img,350,1040,1.15,t,'deadpan','crossed');beetle(img,800,1080,.85,t,'deadpan',purple=True)
    elif i==11:
        beetle(img,540,1030,1.28,t,'shrug',purple=True);chip_fast(img,540,420,'BATOM DE AMORA?',.9)
    else:
        shake=math.sin(t*34)*7 if lt<1.2 else 0
        door(img,690,930,.92,shake);paste_bee_fast(img,285,1080,1.05,t,'wow','present')
        chip_fast(img,300,1450,'ABRE',.95,fg='#8be26a');chip_fast(img,780,1450,'FICA',.95,fg='#ff9a7a')
    # câmera viva: punch-in subpixel contínuo em toda microcena
    z=1.015+0.035*p;cw,ch=W/z,H/z;cx,cy=W/2+math.sin(i*2.1)*18*p,H/2-10*p
    img=img.transform((W,H),Image.AFFINE,(cw/W,0,cx-cw/2,0,ch/H,cy-ch/2),resample=Image.BILINEAR)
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
    audio=build_audio()
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',lst,'-i',audio,'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-14:TP=-1.5:LRA=11','-c:a','aac','-b:a','192k','-ar','48000','-shortest','-movflags','+faststart',OUT],check=True)
    frame(0).save(OUT.replace('.mp4','-capa.png'))
    subprocess.run(['ffmpeg','-v','error','-y','-i',OUT,'-vf','fps=2,scale=216:384,tile=8x8:margin=4:padding=4','-frames:v','1',OUT.replace('.mp4','-contact-sheet.png')],check=False)
    print('OK',OUT)

if __name__=='__main__':main()
