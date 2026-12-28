#!/usr/bin/env python3
"""NZ Engine v3 limpa/equilibrada — mel + Lumi. Sem postar.
Correções vs v2: poucos elementos, sem manchas de primeiro plano, sem
flores/guirlandas/boneco de neve, legenda em zona reservada legível,
música bem abaixo da voz com ducking forte."""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.expanduser("~/workspace/nz-engine"))
from nzengine.audio import synth_music, write_wav, SR
def load_audio(path):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',path,'-ac','1','-ar',str(SR),'-f','f32le','-'])
    return np.frombuffer(raw,dtype=np.float32).copy(),SR

W,H,FPS=1080,1920,60
FB="/usr/share/fonts/truetype/noto/NotoSans-Black.ttf"
FBo="/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
def font(s,b=True): return ImageFont.truetype(FB if b else FBo,int(s))
def C(h,a=255): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))+(a,)
def lerp(a,b,t): return a+(b-a)*t
def clamp(x,a=0,b=1): return max(a,min(b,x))
def smooth(t): t=clamp(t); return t*t*(3-2*t)
def grad(top,bottom,h=1560):
    a=np.zeros((h,3),np.float32); t=np.linspace(0,1,h)
    for i in range(3): a[:,i]=top[i]+(bottom[i]-top[i])*t
    return Image.fromarray(np.repeat(a[:,None,:],W,1).astype(np.uint8)).convert('RGBA')

def caption(img,text,kw,prog):
    d=ImageDraw.Draw(img)
    d.rectangle([0,1560,W,H],fill=(16,14,24,255))
    words=text.split(); shown=max(1,min(len(words),int(len(words)*clamp(prog/0.75))+1))
    words=words[:shown]; f=font(64)
    lines=[];cur=[]
    for w in words:
        if d.textlength(' '.join(cur+[w]),font=f)>W-140 and cur: lines.append(cur);cur=[]
        cur.append(w)
    lines.append(cur)
    y=1560+(360-len(lines)*82)//2
    for line in lines:
        widths=[d.textlength(w+' ',font=f) for w in line]; x=(W-sum(widths))/2
        for w,wd in zip(line,widths):
            col=(255,209,71,255) if w.strip('.,!?…').lower()==kw else (255,255,255,255)
            d.text((x,y),w,font=f,fill=col); x+=wd
        y+=82

def bee(img,x,y,s,t,expr='happy'):
    d=ImageDraw.Draw(img,'RGBA'); bob=math.sin(t*2.2)*8*s; y+=bob
    flap=0.55+0.45*abs(math.sin(t*18))
    for sg in (-1,1):
        d.ellipse([x+sg*30*s-95*s*flap,y-150*s,x+sg*30*s+95*s*flap,y-55*s],fill=(210,235,255,150),outline=(255,255,255,180),width=max(2,int(3*s)))
    d.ellipse([x-95*s,y-95*s,x+95*s,y+165*s],fill=C('#f6b81e'))
    for yy in (-10,55,115):
        d.rounded_rectangle([x-92*s,y+yy*s,x+92*s,y+(yy+34)*s],18*s,fill=C('#33241a'))
    d.ellipse([x-78*s,y-205*s,x+78*s,y-55*s],fill=C('#ffd94d'))
    for sg in (-1,1):
        d.line([x+sg*35*s,y-195*s,x+sg*70*s,y-255*s],fill=C('#33241a'),width=max(3,int(6*s)))
        d.ellipse([x+sg*70*s-13*s,y-268*s,x+sg*70*s+13*s,y-242*s],fill=C('#33241a'))
        blink=1 if (t%3.4)>0.12 else 0.15
        d.ellipse([x+sg*38*s-17*s,y-155*s-22*s*blink,x+sg*38*s+17*s,y-155*s+22*s*blink],fill=(255,255,255,255))
        d.ellipse([x+sg*38*s-8*s,y-163*s,x+sg*38*s+8*s,y-147*s],fill=C('#241a12'))
        d.ellipse([x+sg*62*s-18*s,y-112*s,x+sg*62*s+18*s,y-88*s],fill=(255,140,110,120))
    if expr=='wow': d.ellipse([x-16*s,y-112*s,x+16*s,y-72*s],fill=C('#7a3b1e'))
    else: d.arc([x-34*s,y-125*s,x+34*s,y-72*s],15,165,fill=C('#7a3b1e'),width=max(3,int(6*s)))
    for sg in (-1,1):
        d.line([x+sg*88*s,y+10*s,x+sg*150*s,y-35*s+math.sin(t*3+sg)*10*s],fill=C('#33241a'),width=max(3,int(7*s)))

def jar(img,x,y,s,label=''):
    d=ImageDraw.Draw(img,'RGBA')
    d.ellipse([x-190*s,y+235*s,x+190*s,y+285*s],fill=(0,0,0,70))
    d.rounded_rectangle([x-185*s,y-230*s,x+185*s,y+260*s],70*s,fill=C('#8a5426'))
    d.rounded_rectangle([x-160*s,y-180*s,x-115*s,y+180*s],20,fill=(255,220,170,55))
    d.ellipse([x-150*s,y-275*s,x+150*s,y-205*s],fill=C('#6e3f1c'))
    d.ellipse([x-128*s,y-262*s,x+128*s,y-218*s],fill=C('#f2a81c'))
    for dx in (-70,0,75):
        d.rounded_rectangle([x+dx*s-13*s,y-225*s,x+dx*s+13*s,y-105*s],13*s,fill=C('#f2a81c'))
    if label:
        f=font(58*s); tw=d.textlength(label,font=f)
        d.rounded_rectangle([x-tw/2-34*s,y+95*s,x+tw/2+34*s,y+180*s],40*s,outline=C('#ffd94d'),width=max(3,int(5*s)))
        d.text((x-tw/2,y+108*s),label,font=f,fill=C('#ffd94d'))

SPEC=json.load(open(os.path.expanduser('~/workspace/nz-engine/examples/mel.json')))
DURS=[s['duration'] for s in SPEC['scenes']]; STARTS=np.cumsum([0]+DURS[:-1]).tolist(); TOTAL=sum(DURS)
MEL_CUES=[]
for s,st in zip(SPEC['scenes'],STARTS):
    ws=s['caption']['words']; MEL_CUES.append((st+ws[0]['t0'],st+ws[-1]['t1']+0.25,' '.join(w['text'] for w in ws),next((w['text'].strip('.,!?').lower() for w in ws if w.get('keyword')),'mel')))

def mel_frame(t):
    i=max(j for j,st in enumerate(STARTS) if t>=st); lt=t-STARTS[i]; p=clamp(lt/DURS[i])
    palettes=[('#3a2a3f','#191423'),('#4a3566','#c96f3b'),('#173a4d','#0d2233'),('#2c2350','#171233'),('#7ec8e8','#dff3e4'),('#241d4d','#120e2e'),('#5a3560','#e08a4c')]
    img=Image.new('RGBA',(W,H),(16,14,24,255)); img.alpha_composite(grad(C(palettes[i][0])[:3],C(palettes[i][1])[:3]))
    d=ImageDraw.Draw(img,'RGBA'); zoom=1+0.035*smooth(p); cx,cy=540,780
    def X(x): return cx+(x-cx)*zoom
    def Y(y): return cy+(y-cy)*zoom
    # chão simples
    d.rectangle([0,1320,W,1560],fill=(0,0,0,55))
    if i==0:
        d.rounded_rectangle([X(280),Y(360),X(800),Y(1340)],170,outline=(255,220,170,70),width=8)
        d.text((W/2,150),'MEL DE 3.000 ANOS?!',font=font(92),fill=(255,255,255,255),anchor='ma',stroke_width=3,stroke_fill=(30,20,40,255))
        jar(img,X(620),Y(1010),1.05*zoom,'3000'); bee(img,X(290),Y(780),1.15*zoom,t,'wow')
    elif i==1:
        d.ellipse([760,180,940,360],fill=C('#ffe3a3'))
        d.polygon([(80,1320),(430,650),(780,1320)],fill=C('#d9a05b'))
        d.polygon([(560,1320),(820,850),(1080,1320)],fill=C('#bd8143'))
        jar(img,X(360),Y(1080),0.78*zoom,'EGITO'); bee(img,X(760),Y(780),1.1*zoom,t)
    elif i==2:
        for r in range(4):
            for c in range(5):
                x=90+c*205+(r%2)*100; y=260+r*180
                pts=[(x+85*math.cos(math.radians(60*k)),y+85*math.sin(math.radians(60*k))) for k in range(6)]
                d.polygon(pts,outline=(246,184,30,110),width=7)
        d.polygon([(430,520),(610,820),(250,820)],fill=C('#54b9e8'))
        d.ellipse([250,700,610,1010],fill=C('#54b9e8'))
        d.rounded_rectangle([240,1180,840,1265],42,fill=(255,255,255,45))
        d.rounded_rectangle([240,1180,240+600*(1-0.75*smooth(p)),1265],42,fill=C('#54b9e8'))
        d.text((W/2,1090),'ÁGUA LIVRE',font=font(62),fill=(255,255,255,255),anchor='ma')
        bee(img,X(790),Y(830),1.05*zoom,t,'wow')
    elif i==3:
        d.ellipse([215,430,865,1080],outline=(150,220,255,170),width=8)
        d.ellipse([300,515,780,995],outline=(150,220,255,80),width=5)
        jar(img,X(540),Y(900),0.95*zoom,'pH 4'); bee(img,X(250),Y(500),0.72*zoom,t,'wow')
        d.text((W/2,250),'ÁCIDO + ANTISSÉPTICO',font=font(64),fill=(255,255,255,255),anchor='ma')
    elif i==4:
        d.line([0,430,1080,330],fill=C('#7a4a26'),width=34)
        for k in range(6): d.ellipse([120+k*160,300+((k*37)%70),260+k*160,430+((k*37)%70)],fill=(90,170,90,150))
        d.rounded_rectangle([430,430,850,1080],190,fill=C('#e8a83c'))
        for yy in range(560,1030,110): d.line([455,yy,825,yy],fill=(160,100,30,160),width=10)
        d.ellipse([580,930,700,1040],fill=C('#6e3f1c'))
        bee(img,X(300),Y(860),1.1*zoom,t)
        d.text((W/2,1180),'SELO DE CERA',font=font(64),fill=(40,80,50,255),anchor='ma')
    elif i==5:
        d.ellipse([800,190,950,340],fill=C('#f4f0ff'))
        n=int(3000*smooth(p))
        d.text((W/2,430),f'{n:,}'.replace(',','.'),font=font(150),fill=C('#ffd94d'),anchor='ma')
        d.text((W/2,600),'ANOS DEPOIS...',font=font(64),fill=(255,255,255,255),anchor='ma')
        d.line([140,1080,940,1080],fill=(255,255,255,90),width=8)
        d.line([140,1080,140+800*smooth(p),1080],fill=C('#ffd94d'),width=10)
        jar(img,X(540),Y(1240),0.55*zoom)
    else:
        d.text((W/2,190),'VOCÊ PROVARIA?',font=font(104),fill=(255,255,255,255),anchor='ma',stroke_width=3,stroke_fill=(60,30,50,255))
        jar(img,X(390),Y(1010),0.95*zoom,'PROVA?'); bee(img,X(790),Y(820),1.1*zoom,t)
    for s,e,text,kw in MEL_CUES:
        if s<=t<e: caption(img,text,kw,(t-s)/(e-s))
    return img.convert('RGB')

def house(d,x,y,w,h,wall,roof,lit=True):
    d.rectangle([x,y,x+w,y+h],fill=C(wall))
    d.polygon([(x-25,y),(x+w/2,y-190),(x+w+25,y)],fill=C(roof))
    d.rectangle([x+w/2-55,y+h-210,x+w/2+55,y+h],fill=C('#4a3226'))
    for dx in (45,w-125):
        d.rectangle([x+dx,y+90,x+dx+80,y+210],fill=C('#ffd98a' if lit else '#26304d'))
        d.line([x+dx+40,y+90,x+dx+40,y+210],fill=C('#6b4a2f'),width=6)

def lumi_frame(t):
    total=15.2; img=Image.new('RGBA',(W,H),(13,16,34,255))
    img.alpha_composite(grad((18,24,58),(52,58,96)))
    d=ImageDraw.Draw(img,'RGBA')
    for k in range(45):
        x=(k*173)%W; y=(k*97)%620; d.ellipse([x,y,x+4,y+4],fill=(255,255,255,150))
    d.ellipse([800,120,960,280],fill=C('#f2efff')); d.ellipse([845,150,890,195],fill=(210,205,230,255))
    # exatamente 3 casas
    house(d,55,560,300,520,'#c96f83','#5a3a4d',lit=False)
    house(d,390,520,300,560,'#d9b45c','#6b4a2f',lit=True)
    house(d,725,560,300,520,'#6fae7d','#33503d',lit=True)
    d.rectangle([0,1080,W,1560],fill=C('#dfe8f5'))
    d.polygon([(430,1560),(510,1080),(610,1080),(760,1560)],fill=C('#b9c8dd'))
    # pegadas simples
    for k in range(6):
        yy=1140+k*68; xx=545+((k%2)*56-28)
        if t>2+k*0.7: d.ellipse([xx-22,yy,xx+22,yy+34],fill=(90,220,235,220))
    # sombra de chapéu, fundo direito, sem tapar cena
    sp=smooth((t-7.4)/3.2)
    if sp>0:
        sx=lerp(1010,820,sp); sy=1080; sh=430*sp
        ov=Image.new('RGBA',(W,H),(0,0,0,0)); od=ImageDraw.Draw(ov)
        od.rounded_rectangle([sx-75,sy-sh,sx+75,sy],60,fill=(8,8,20,205))
        od.ellipse([sx-58,sy-sh-105,sx+58,sy-sh+10],fill=(8,8,20,205))
        od.rectangle([sx-105,sy-sh-38,sx+105,sy-sh-8],fill=(8,8,20,205))
        od.rectangle([sx-58,sy-sh-150,sx+58,sy-sh-30],fill=(8,8,20,205))
        for sg in (-1,1): od.ellipse([sx+sg*28-9,sy-sh-72,sx+sg*28+9,sy-sh-54],fill=(255,255,255,235))
        img.alpha_composite(ov); d=ImageDraw.Draw(img,'RGBA')
    # Lumi limpa, centro-esquerda, lanterna mão esquerda (lado esquerdo da tela)
    x=360+math.sin(min(t,8)*1.4)*10; y=1010+abs(math.sin(t*4))*8 if t<8 else 1010
    d.ellipse([x-150,1435,x+150,1490],fill=(60,80,110,90))
    for sg,ph in ((-1,0),(1,math.pi)):
        swing=math.sin(t*4+ph)*34 if t<8 else 0
        d.line([x+sg*55,y+250,x+sg*70+swing,1450],fill=C('#33415e'),width=42)
        d.ellipse([x+sg*70+swing-42,1435,x+sg*70+swing+42,1480],fill=C('#5a3a26'))
    d.rounded_rectangle([x-125,y-40,x+125,y+300],55,fill=C('#1f7a78'))
    d.rectangle([x-125,y+205,x+125,y+255],fill=C('#6b4a2f'))
    d.ellipse([x-28,y+212,x+28,y+268],outline=C('#ffd94d'),width=9)  # chave
    # braço esquerdo + lanterna
    d.line([x-110,y+40,x-215,y+190],fill=C('#1f7a78'),width=44)
    d.ellipse([x-245,y+165,x-185,y+225],fill=C('#f2b183'))
    glow=Image.new('RGBA',(W,H),(0,0,0,0)); gd=ImageDraw.Draw(glow)
    gd.ellipse([x-360,y+130,x-40,y+450],fill=(255,190,80,70)); img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(45)))
    d=ImageDraw.Draw(img,'RGBA')
    d.rounded_rectangle([x-270,y+215,x-160,y+365],18,fill=C('#3a2c20'))
    d.rectangle([x-248,y+240,x-182,y+340],fill=C('#ffd98a'))
    d.line([x-215,y+190,x-215,y+215],fill=C('#3a2c20'),width=10)
    # braço direito
    d.line([x+110,y+40,x+205,y+180],fill=C('#1f7a78'),width=44)
    d.ellipse([x+175,y+155,x+235,y+215],fill=C('#f2b183'))
    # cabeça + ushanka simples
    d.ellipse([x-115,y-255,x+115,y-25],fill=C('#ffd9ad'))
    d.pieslice([x-135,y-330,x+135,y-80],180,360,fill=C('#7a4a2e'))
    for sg in (-1,1): d.rounded_rectangle([x+sg*135-28,y-245,x+sg*135+28,y-80],24,fill=C('#7a4a2e'))
    fear=smooth((t-8.6)/1.2)
    for sg in (-1,1):
        d.ellipse([x+sg*46-20,y-175-14*fear,x+sg*46+20,y-125+14*fear],fill=(255,255,255,255))
        d.ellipse([x+sg*46+10*fear-9,y-159,x+sg*46+10*fear+9,y-141],fill=C('#241a12'))
        d.line([x+sg*70,y-205+18*fear,x+sg*24,y-192-8*fear],fill=C('#5a3a26'),width=8)
        d.ellipse([x+sg*78-20,y-112,x+sg*78+20,y-84],fill=(255,140,110,110))
    if fear>0.4: d.ellipse([x-18,y-105,x+18,y-62],fill=C('#7a3b1e'))
    else: d.arc([x-36,y-118,x+36,y-66],15,165,fill=C('#7a3b1e'),width=7)
    cues=[(0.4,3.9,'Na vila onde a noite nunca acabava','noite'),(4.0,7.5,'Lumi seguia pegadas que brilhavam','pegadas'),(7.6,12.1,'A sombra de chapéu parou... e olhou','sombra'),(12.2,15.2,'Entra... ou tranca a porta? Comenta!','tranca')]
    for s,e,text,kw in cues:
        if s<=t<e: caption(img,text,kw,(t-s)/(e-s))
    return img.convert('RGB')

def build_audio(kind,total,placements,seed):
    """Voz na frente; música -~20dB abaixo, ducking forte (fator 0.22 na voz)."""
    narr=np.zeros(int(total*SR),np.float32)
    for path,at in placements:
        a,sr=load_audio(path)
        if a.ndim>1: a=a.mean(1)
        if sr!=SR:
            idx=np.linspace(0,len(a)-1,int(len(a)*SR/sr)); a=np.interp(idx,np.arange(len(a)),a)
        a=a.astype(np.float32); a/=max(np.max(np.abs(a)),1e-6); a*=0.82
        st=int(at*SR); en=min(len(narr),st+len(a)); narr[st:en]+=a[:en-st]
    music=synth_music(total,seed=seed).astype(np.float32)
    music/=max(np.max(np.abs(music)),1e-6)
    env=np.abs(narr).reshape(-1,480).max(1) if len(narr)%480==0 else np.pad(np.abs(narr),(0,480-len(narr)%480)).reshape(-1,480).max(1)
    k=np.ones(31)/31; env=np.convolve(env,k,'same')
    duck=1-0.78*np.clip(env*2.2,0,1)
    duck=np.repeat(duck,480)[:len(music)]
    if len(duck)<len(music): duck=np.pad(duck,(0,len(music)-len(duck)),constant_values=1)
    music=music*duck[:,None]*0.085   # bem abaixo da voz
    mix=np.stack([narr,narr],1)+music
    mix=np.tanh(mix*1.02)*0.94
    # métricas relativas voz x música (durante voz)
    vm=np.sqrt(np.mean(narr[narr!=0]**2)); mm=np.sqrt(np.mean(music[np.abs(narr)>0.05]**2)) if np.any(np.abs(narr)>0.05) else 0
    print(kind,'voz RMS',round(float(vm),4),'musica RMS sob voz',round(float(mm),4),'diff dB',round(float(20*np.log10(vm/max(mm,1e-9))),1))
    out=f'/tmp/{kind}-v3-mix.wav'; write_wav(out,mix); return out

def render(name,total,frame_fn,audio):
    out=os.path.expanduser(f'~/workspace/your_files/{name}.mp4')
    cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',audio,
         '-c:v','libx264','-profile:v','high','-pix_fmt','yuv420p','-crf','17','-maxrate','16M','-bufsize','32M','-g','120',
         '-af','loudnorm=I=-14:TP=-1.5:LRA=11','-c:a','aac','-b:a','192k','-ar','48000','-shortest','-movflags','+faststart',out]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    n=int(total*FPS)
    for i in range(n):
        # transição simples: fade curto entre cenas do mel
        fr=frame_fn(i/FPS)
        p.stdin.write(fr.tobytes())
        if i%300==0: print(name,i,'/',n,flush=True)
    p.stdin.close(); p.wait(); print('OK',out,p.returncode)
    frame_fn(min(1.2,total-0.1)).save(out.replace('.mp4','-capa.png'))
    # contact sheet
    subprocess.run(['ffmpeg','-v','error','-y','-i',out,'-vf','fps=1/2,scale=180:320,tile=5x3:margin=4:padding=4','-frames:v','1',out.replace('.mp4','-contact-sheet.png')],check=False)

if __name__=='__main__':
    mel_pl=[(os.path.expanduser(f'~/workspace/nz-engine/build/narr/line{i+1}_fast.mp3'),STARTS[i]+0.14) for i in range(7)]
    render('nz-engine-prototipo-mel-v3',TOTAL,mel_frame,build_audio('mel',TOTAL,mel_pl,7))
    if '--lumi' in sys.argv:
        lumi_pl=[(os.path.expanduser(f'~/workspace/nz-engine/build/lumi/line{i+1}.wav'),[0.4,4.0,7.6,12.2][i]) for i in range(4)]
        render('nz-engine-lumi-remaster-v3',15.2,lumi_frame,build_audio('lumi',15.2,lumi_pl,11))
