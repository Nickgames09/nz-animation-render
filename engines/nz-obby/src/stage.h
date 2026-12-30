#include "base.h"
int cyan=0x31ecff,navy=0x172144,gold=COR_DETALHE,purple=COR_FAIXA;
float nx,ny,dx,dz,dy,jump,run;
void background(){
 float drift=t*.4f,ss=sinf(t*1.9f);
 for(int y=0;y<H;y++){
  V v=D+U*((.5f*H-y)/F)-R*(.5f*W/F);
  for(int x=0;x<W;x++){
   V r=v+R*(x/F);float a=r.y/sqrtf(r.dot(r));
   V k=lerp({255,177,137},{167,102,234},smooth(-.12,.25,a));
   k=lerp(k,{65,55,170},smooth(.15,.64,a));
   float dist=1-r.dot(V{-.954,.193,-.231}.norm())/sqrtf(r.dot(r));if(dist<.14f){k=k+V{79,42,17}*sq(1-dist/.14f);if(dist<.015f) k=lerp({255,139,70},{255,252,181},smooth(-.04,.24,a));}
   if(a<-.005){
    float d=(level-eye.y)/r.y;zbuf[y*W+x]=1.f/d;
    if(d<60){
     float px=(eye.x+d*r.x),pz=(eye.z+d*r.z);
     float f=px*.67f+drift*.37f,h=pz*.68f+drift*.13f;
     int u=int(floorf(f)),w=int(floorf(h));
     float n=rnd(193*u+541*w+412);
     float m=min(.5f-fabsf(frac(f)-.5f),.5f-fabsf(frac(h)-.5f));
     float fire=n*.75f+.25f*sinf(f*1.7f+2*t-h*2.1f);
     V rock=lerp({219,24,60},{255,129,13},sat(.31f+fire*.8f));
     V c=lerp({255,222,64},rock,smooth(.008,.078+.012*ss,m));
     if(m>.11&&n<.16)c=lerp({116,31,69},{214,50,39},fire);
     if(frac(f*4.1+w)<.1f&&frac(h*6-u)<.13f)c={255,202,51};
     k=lerp(c,k,smooth(11,58,d));
    }
   }
   img[y*W+x]=k;
  }
 }
}
void city(){
 for(int j=0;j<140;j++){
  float x=rnd(j*47+5)*114-33,z=(8+rnd(j+731)*26)*(j%2?1:-1);
  if(j%4==1) {x=(j%8==1?54:-12)+rnd(j+919)*8;z=rnd(j+329)*40-20;}
  float w=1.2f+3*rnd(j*7+53),a=rnd(j+58)*12-4;if(abs(z)<13&&x>-8&&x<46)a=min(a,1.2f);
  V c{x,a,z};if((c-eye).dot(D)<1)continue;
  T s{c};int cc=j%3==0?0x524088:j%3==1?0x533787:0x353373;
  box(s,{0,-9,0},{w,18,w},cc,.05);
  box(s,{0,-.25f,0},{w+.2f,.6f,w+.2f},0x372858,.05);
  box(s,{0,-.32f,0},{w+.21f,.12f,w+.21f},j%3?0x50cfee:0xff71ba,0,1.15);
  for(int k=0;k<3;k++){
   int c=j%2?0xf89db4:0x42d6fc;
   box(s,{w*(k-1)*.29f,-2.7f,w*.501f},{w*.078f,3.8f,.04f},c,0,.75);
   box(s,{-w*.501f,-2.7f,w*(k-1)*.29f},{.04f,3.8f,w*.078f},c,0,.75);
  }
  if(j%2==1){
   box(s,{0,.4f,0},{w*.66f,.77f,w*.66f},0x625399);
   box(s,{0,1.6f,0},{.12f,2.4f,.12f},navy);
   box(s,{0,2.8f,0},{.23f,.23f,.23f},0xff375e,0,1.6);
  }
 }
 for(int i=0;i<44;i++){
  float ang=6.2832f*rnd(173*i+51);V p=V{nx*.26f,0,0}+V{cosf(ang)*30,4+rnd(i+418)*17,sinf(ang)*30};
  T g{p};for(int j=0;j<3;j++)box(g,{.1f*j,1.1f*j,0},{9-j*3.f,1.2f,3.f},j?0xffdaea:0xffb2dd,.12,.77);
 }
 for(int j=0;j<310;j++){
  float x=rnd(111+j*2)*60-6,z=rnd(290+j*31)*17-8.5f;
  float up=frac(rnd(j+354)+t*(.21f+.22f*rnd(730+j)));
  V a={x+.25f*sinf(t*3+j),level+up*6,z};if(abs(z)<2&&a.y>-.12)continue;
  float r=(1-up)*(.06f+.12f*rnd(j*89));box(T{a}.Z(j+t*1.4f),{},{r,r*1.4f,r},j%3?0xffb121:0xffec6e,0,1.3);
  if(j%6==0)glow(a,.37f,{65,20,3});
 }
}
void tile(T a,float w,float d,int type){
 if((a.o-eye).dot(D)<-max(w,d))return;
 int g=type==1?0xff455c:type==2?0xffae18:COR_PLATAFORMAS;
 box(a,{0,-.62,0},{w-.23f,.90f,d-.23f},0x292651,.1);
 box(a,{0,-.48,0},{w-.03f,.32f,d-.03f},0x4a498b,.06);
 box(a,{0,-.36,0},{w,.091f,d},g,.02,1.36);
 box(a,{0,-.17,0},{w,.31f,d},0x3a5082,.05);
 box(a,{0,-.034,0},{w-.29f,.071f,d-.29f},type==1?0x953054:type==2?0x595698:0x4876a2,.03);
 for(float s:{-1.f,1.f}){
  box(a,{0,.014f,(d*.5f-.23f)*s},{w-.27f,.045f,.09f},g,.01,1.1);
  box(a,{(w*.5f-.24f)*s,.012,0},{.062f,.034f,d-.45f},0x84a9d9,.005);
  for(float f:{-1.f,1.f}){
   box(a,{(w*.5f-.21f)*s,-.29f,f*(d*.5f-.14f)},{.32f,.66f,.41f},0x222645,.045);
   box(a,{(w*.5f-.21f)*s,.052f,f*(d*.5f-.14f)},{.172f,.024f,.21f},gold,.01,.54);
  }
  if(!type)for(int i=0;i<3;i++)box(a.at({-.32f+.37f*i,.018f,s*(d*.5f-.46f)}).Y(-.47f),{},{.17,.029,.32},0x252651);
 }
 if(type!=1)for(float a1:{-1.f,1.f})box(a.at({0,.011f,a1*.29f}).Y(a1*1.02f),{},{.71f,.019f,.15f},type==2?0xffc649:0x78c4de,0,.46);
 else for(int i=-3;i<=3;i++)box(a.at({i*.21f,.01f,0}).Y(-.22),{},{.085,.022,2.7},0x68224c);
}
void course(){
 for(int i=-3;i<=2;i++)tile(T{{1.4f+2.8f*i,0,0}},2.78,4,0);
 for(int i=0;i<4;i++)tile(T{{11.4f+i*2.8f,0,0}},2.78,4,i==2||i==1?1:0);
 for(int i=0;i<4;i++)tile(T{{25.2f+i*2.75f,0,0}},2.73,4.6,i==0?2:0);
 for(int i=0;i<9;i++)tile(T{{36.1f+i*2.82f,0,2.25f}},2.8,3.87,0);
 for(int i=0;i<2;i++)tile(T{{36.1f+i*2.82f,0,-2.25f}},2.8,3.87,2);
 for(float x:{15.4f,16.95f}){
  float y=x>16?.72f:1.02f;
  for(int i:{-1,1}){
   T h{{x,0,i*1.87f}};box(h,{0,.62,0},{.36,1.34,.38},0x272647,.07);
   box(h,{0,y,0},{.51,.47,.49},0xb90037,.08);box(h,{0,y,0},{.52,.21,.53},0xff3961,.04,1.6);
   box(h,{0,1.36,0},{.27,.1,.24},0xff142b,.03,2);
  }
  box(T{{x,y,0}},{},{.18,.18,3.82},0xff073c,0,1.9);
  box(T{{x,y,0}},{},{.196,.079,3.82},0xffbcc5,0,1.65);
  for(int j=-4;j<=4;j++)glow({x,y,j*.44f},.6,{81,3,9});
 }
}
void shadow(V p,float x,float z,float strength){
 p.y=.043;
 V o=screen(p);if(o.z<=0)return;
 float radius=F*o.z*max(x,z)*1.4f;
 for(int y=max(0,int(o.y-radius));y<=min(H-1,int(o.y+radius));y++)for(int i=max(0,int(o.x-radius));i<=min(W-1,int(o.x+radius));i++){
  int l=y*W+i;V dir=D+U*((.5f*H-y)/F)+R*((i-.5f*W)/F);
  if(dir.y>=0)continue;V a=eye+dir*(-eye.y/dir.y);
  float q=sq((a.x-p.x)/x)+sq((a.z-p.z)/z);
  if(q<1&&fabsf(zbuf[l]+dir.y/eye.y)<.003f)img[l]=img[l]*(1-strength*sq(1-q));
 }
}
