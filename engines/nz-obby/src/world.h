#include "cast.h"
float speed(float a,float b,float x){return max(0.f,x-a)-max(0.f,x-b);}
void motion(){
 nx=3.25f*min(t,8.65f)+3.25f*(speed(8.65,9.55,t)-sq(speed(8.65,9.55,t))/.9f*.5f);
 ny=0;jump=0;
 for(auto [begin,end,h]:{array<float,3>{2.12f,3.3f,2.32f},{4.36f,5.66f,2.63f},{6.22f,7.46f,2.47f}}){
  float f=span(begin,end,t);ny+=4*f*(1-f)*h;jump+=smooth(0,.26,f)*smooth(1,.71,f);
 }
 run=(1-jump)*smooth(9.55,8.78,t);
 level=-3.8f+2.22f*smooth(1.54,6.68,t)+.095f*sinf(4*t);
 float d=span(10.8,13.6,t);dx=32.47f+8.98f*(d*d*(2-d));dz=2.20f*smooth(11.22,12.92,t);
 dy=1.01f*sin(PI*span(10.76,11.4,t))+.094f*smooth(14,13.41,t)*sq(sinf(13.4f*t))*smooth(11.11,11.42,t);
 float g=ny*.6f;
 if(t<2.07)look({nx,1.73f,0},{4.35f-.72f*t,1.28f-.82f*t,2.43f+.33f*t},.733f,.043f*sinf(t*2.2f));
 else if(t<4.1)look({nx+.6f,1.1f+g,0},{-5.52f,6.56f-1.33f*(t-2.07f),4.67f},.734f,-.075f);
 else if(t<5.95)look({nx+.12f,1.65f+.50f*ny,0},{2.94f-1.88f*(t-4.1f),1.03f,6.13f},.76f,.12f-.12f*(t-4.1f));
 else if(t<7.18)look({nx+1.58f,1.53f+.52f*ny,0},{-3.87f,3.33f,6.11f},.8f,-.042f);
 else if(t<8.08)look({nx,1.9f+.77f*ny,0},{3.58f,.22f,2.53f},.739f,-.105f+.09f*(t-7.18f));
 else if(t<9.89)look({nx+2.13f,1.7f,-.02f},{-6.12f+.71f*(t-8),2.0f,3.18f},.854f,.02f);
 else if(t<10.99)look({dx,1.766f+dy*.8f,0},{-2.56f+.32f*(t-9.89f),.55f,-1.04f},.586f,-.05f);
 else if(t<12.72)look({dx+.23f,1.51f+.71f*dy,dz},{-3.61f,.91f,4.67f+.38f*(t-11)},.82f,.09f*sinf((t-11)*3.61f));
 else if(t<13.92)look({nx+.09f,2.565f,0},{1.09f,.413f,3.52f-.5f*(t-12.72f)},.786f,.06f);
 else look({32.26f+.56f*(t-13.92f),1.46f,0},{-8.82f+.29f*(t-13.92f),4.91f-.16f*(t-13.92f),.24f+.41f*sinf(t*2)},.974f);
}
void door(){
 float leg=smooth(9.99,10.41,t),runaway=smooth(10.76,11.14,t)*smooth(14.03,13.41,t),swing=sinf(13.4f*t)*runaway;
 float y=.716f*leg-.231f*expf(-sq((t-10.64f)/.108f));
 float yaw=-1.57f+.08f+.39f*runaway+.16f*swing;
 T g=T{{dx,dy+y,dz}}.Y(yaw).Z(.097f*swing+.04f*sinf(16*t)*leg).X(-.2f*runaway);
 for(float s:{-1.f,1.f}){
  T a=g.at({s*.488f,.08,0}).X(s*swing*1.07f);
  if(leg>.012){
   box(a,{0,-.30f*leg,0},{.28f,.74f*leg,.287f},0x201c48,.041);
   T shoe=a.at({0,-.593f*leg,-.07});
   shoe.o.y=max(dy+.144f,shoe.o.y);
   box(shoe,{},{.514,.345,.843},0xec2e49,.062);
   box(shoe,{0,-.127,0},{.541,.13,.885},0xfff6de,.043);
   box(shoe,{0,.036,-.267},{.531,.14,.221},0xffb835,.04);
  }
 }
 box(g,{0,1.424,0},{2.148,2.917,.578},0x582046,.108);
 box(g,{0,1.427,.245},{2.048,2.787,.218},0xff9d19,.079);
 box(g,{0,1.41,.349},{1.751,2.553,.121},0x872332,.045);
 for(int i=-2;i<=2;i++)box(g,{i*.328f,1.436f,.422f},{.332,2.41,.102},i%2?0xd4491b:0xea571a,.022);
 for(float h:{.467f,2.356f}){
  box(g,{0,h,.517},{1.98,.204,.148},0xffb729,.033);
  for(float s:{-1.f,1.f})box(g,{s*.82f,h,.6f},{.117,.119,.042},0x914018,.012);
 }
 float awake=smooth(9.9,10.11,t);
 for(float s:{-1.f,1.f}){
  if(awake>0){
   T eye=g.at({s*.36f,1.88,.527});
   box(eye,{},{.4f,.514f*awake,.155f},0xfff9eb,.077,.46);
   box(eye,{.053f,.01f,.079f},{.21f,.349f*awake,.098f},navy,.047);
   box(eye,{.079,.084,.125},{.066,.072,.018},0xffffff,0,1);
   box(eye.at({0,.316,.084}).Z(-s*.28f),{},{.467,.077,.096},0x321231,.023);
  }
 }
 T lock=g.at({0,1.165,.565});
 box(lock,{},{.72,.716,.189},0xffb120,.093,.35);
 box(lock,{0,.055,.115},{.248,.244,.079},0x3c1229,.036);
 box(lock,{0,-.066,.112},{.141,.24,.084},0x3c1229,.023);
 box(g,{.723,1.263,.623},{.218,.216,.217},0xffd42e,.067,.42);
}
void portal(){
 float p=smooth(13.84,14.46,t);if(p==0)return;
 T a=T{{37.44,1.749,-2.46}}.Y(-1.45).scale(p);
 ring(a,1.553,.391,.492,0x321353,0,12);
 ring(a.at({0,0,.25}),1.53,.173,.172,0xd678ff,1.33,12);
 ring(a.at({0,0,.19}),1.353,.1,.13,0x98fcff,1.3,12);
 for(int i=0;i<12;i++){
  float r=1.36f-i*.114f;
  ring(a.at({0,0,.051f-.04f*i}).Z(t*1.7f+i*.138f),r,.328,.181,i%3==0?0x5438ff:i%3==1?0x7221e4:0x311679,1,12);
 }
 for(int i=0;i<19;i++){
  float w=1.7f*t+6.28f*i/19;V q=a({cosf(w)*1.74f,sinf(w)*1.74f,.316f});
  if(i%3==0)sparkle(q,.138,0xffffff);glow(q,1.01*p,{25,5,56});
 }
}
void action(){
 for(float hit:{3.3f,5.66f,7.46f,9.34f,11.41f}){
  float u=span(hit,hit+.433,t);if(u<=0||u>=1)continue;
  for(int i=0;i<17;i++){
   float a=2*PI*i/17;
   V k=V{hit==11.41f?dx:hit>9?nx:3.25f*hit,.01f,0}+V{cosf(a)*1.7f,(1-u)*(1+rnd(i+71)*2.3f),sinf(a)*1.37f}*u;
   float r=.18f*(1-u);box(T{k}.Z(i+u*3),{},{r,r,r},i%3==0?0x4afafa:0xe0edff,0,.81);
  }
 }
 for(int i=0;i<8;i++){
  float w=frac(2.52f*t+i*.14f);
  if(run>.45f)box(T{{nx-w*1.52f,ny+.038f+.24f*w,sinf(8*t+i)*.41f}}.Z(w*3),{},{.088,.095,.114},0x85e5ec,0,.68);
  if(t>11.14&&t<13)box(T{{dx-w*2-.23f,.076f+.24f*w,dz+.44f*cosf(i+2*t)}}.Z(i+t*8),{},{.21,.18,.17},0xffe99e,0,.74);
 }
}
void world(){
 fill(zbuf.begin(),zbuf.end(),0);glows.clear();motion();background();city();course();
 shadow({nx,0,0},.98f+ny*.28f,1.24f+ny*.13f,.75f-ny*.14f);
 shadow({dx,0,dz},.93f,1.56f,.68f);
 if(t<7.08)shadow({23.44,0,0},.63,.63,.58);
 action();pickup();portal();door();nick();bloom();
}
