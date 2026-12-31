#include "../../nz-obby/src/base.h"
#include "timeline.h"
const int dirt=0x7c5e48, rock=0x657a81, grass=0x559750, moss=0x78ae60, copper=0xdc721f, cream=0xffce89, teal=0x196b73;
void backdrop(){
 for(int y=0;y<H;y++){
  for(int x=0;x<W;x++){
   V ray=D+U*((.5f*H-y)/F)+R*((x-.5f*W)/F);
   float h=sat(ray.y*.75f+.42f);
   V c=lerp({206,224,207},{88,162,183},h);
   float sd=1-ray.norm().dot(V{.42,.64,-.45}.norm());
   c=c+V{45,37,11}*sq(sat(1-sd/.17f));
   img[y*W+x]=c;zbuf[y*W+x]=0;
  }
 }
}
void tile(int x,int z,int h=0){
 T a{{float(x),float(h),float(z)}};
 int g=rnd(61*x+313*z)>0.43?grass:moss;
 box(a,{0,-.57f,0},{.99,1.12,.99},dirt,0);
 box(a,{0,-.12f,0},{.99,.24,.99},g,0);
 if(rnd(x*31+z*773)>.63){
  float u=(rnd(23*x+2*z)-.5f)*.55f,v=(rnd(x*27+z*145)-.5f)*.54f;
  box(a,{u,.025f,v},{.23,.045,.22},0x9ebe73,0);
 }
}
void pine(int x,int z,int h){
 T a{{float(x),0,float(z)}};
 box(a,{0,1.4f,0},{.4,2.8,.4},0x624b39);
 for(int j=0;j<3;j++) {
  float y=1.8f+j*.78f;
  box(a,{0,y,0},{2.1f-j*.57f,.76f,2.1f-j*.57f},j?0x377e62:0x24674f);
  box(a,{.15f,y+.34f,-.12f},{1.28f-j*.36f,.12,1.26f-j*.35f},0x5b9b68);
 }
}
void scenery(){
 for(int x=-12;x<13;x++)for(int z=-9;z<10;z++){
  if(x==1||x==2||x==3)continue;
  int h=(abs(z)>4&&abs(x)>4)?((abs(z)+abs(x))%3==0?1:0):0;
  tile(x,z,h);
 }
 // water spans three cells; the bridge makes a contiguous walkway atop it.
 for(int z=-13;z<=13;z++) for(int x=1;x<=3;x++) box(T{}, {float(x),-.62f,float(z)},{.995,.26,.995},0x419ab2,0);
 for(int i=-10;i<=10;i++)for(int j=0;j<3;j++){
  float p=frac(rnd(i*71+j*111)+t*.2f);
  box(T{}, {1.f+j,-.475f,i+.8f*p},{.73f,.018f,.14f+0.14f*p},0x79d2d0,0,.17f);
 }
 for(int i:{-10,-7,-4,0,6,10}){pine(i,-6,0);}
 // stacked silhouettes beyond the river, independently positioned for parallax.
 for(int i=0;i<14;i++){
  float x=-22+i*3.5f, z=-13-rnd(i*43)*5;float y=2.f+rnd(i*13+77)*4.2f;
  box(T{}, {x,y*.5f-.4f,z},{3.5f,y,5.f},0x5c988b,0);
  box(T{}, {x,y-.5f,z},{3.5f,.32f,5.f},0x8cbb89,0);
  if(i%3==0)box(T{},{x,y+.39f,z},{1.7f,1.48f,2.f},0xb1d6ad);
 }
 // flowers and tall ferns do not occlude the walking lane.
 for(int i=0;i<21;i++){
  float x=-11+i,z=(i%2?2.9f:-2.4f);
  if(x>0&&x<4)continue;
  box(T{}, {x,.19f,z},{.07,.36,.07},0x3f884e);
  box(T{}, {x,.38f,z},{.20,.16,.20},i%3?0xf4a65a:0xf7ddd1);
 }
}
void ore(float x,float y,int seed){
 T a{{x,y,0}};
 box(a,{0,0,0},{.94,.94,.94},rock,.025);
 for(int n=0;n<6;n++){
  float u=(rnd(seed+19*n)-.5f)*.67f,v=(rnd(seed+137*n)-.5f)*.67f;
  box(a,{u,v,.477f},{.13,.13,.031},n%2?0x76e7cd:0x298d96,0,.22f);
  box(a,{-.477f,u,v},{.026,.15,.15},0x57c9c0,0,.18f);
  box(a,{u,.477f,v},{.16,.026,.16},0x89f4bd,0,.22f);
 }
}
void bridge(float x,float scale){
 T a{{x,-.5f,0}};
 box(a,{0,.5f*(1-scale),0},{.99f,.99f*scale,.99f},rock,.015);
 box(a,{0,.45f*scale+.5f*(1-scale),0},{.97,.08f*scale,.97},0x9caaa3);
 for(int i=0;i<3;i++) box(a,{-.32f+i*.32f,.5f*(1-scale),.5f},{.25,.12,.015},0x9cd6ca,0,.05f);
}
void particles(float when,V p,int color){
 float dt=t-when;if(dt<0||dt>.49f)return;
 for(int i=0;i<12;i++){
  float a=i*2.399f, v=.5f+rnd(i*341+73)*1.8f;
  V q=p+V{cosf(a)*v*dt,1.75f*dt-dt*dt*3.5f,sinf(a)*v*dt};
  float s=.09f*(1-dt/.5f)+.012f;
  box(T{q}.Y(t*6+i).X(t*5+i),{},{s,s,s},color,0,.3f);
 }
}
void actor(float x){
 float speed=0;
 if(t<1.95f)speed=sin(PI*phase(0,1.95,t));
 else if(t>5.0f&&t<6.57f)speed=sin(PI*phase(5,6.57,t));
 else if(t>7.83f&&t<9.72f)speed=sin(PI*phase(7.83,9.72,t));
 float ph=t*12.4f, step=sin(ph)*speed;
 // On the ground plane: square legs rotate from hip, feet have a closed-floor contact.
 float lift=.025f+.035f*abs(step);
 T root=T{{x,lift,0}}.Y(PI*.5f);
 T body=root.at({0,1.12f,0}).X(-.11f*speed);
 for(float s:{-1.f,1.f}){
  float d=.34f*sin(ph+(s<0?PI:0))*speed;
  float up=.24f*max(0.f,-cos(ph+(s<0?PI:0)))*speed;
  V hip=root({s*.245f,1.08f,0});
  V foot=root({s*.245f,.145f+up,d});
  V knee=lerp(hip,foot,.5f)+root.z*.13f;
  beam(hip,knee,.43,0x304f6b,0,.42);
  beam(knee,foot,.39,0x294058,0,.37);
  T shoe{foot,root.x,root.y,root.z};
  box(shoe,{0,-.015f,.09f},{.46,.30,.69},0x4f3541,.035);
  box(shoe,{0,-.10f,.09f},{.47,.095,.70},0xc69f75,.02);
 }
 box(body,{0,.44f,0},{.99,.91,.62},0xbf672d,.045);
 box(body,{0,.48f,.325f},{.83,.62,.08},teal,.02);
 box(body,{0,.20f,.37f},{.78,.12,.10},0xf7b54e,.01);
 box(body,{0,.44f,-.39f},{.73,.66,.22},0x795340,.025);
 box(body,{0,.84f,0},{.92,.12,.69},0xf2c96f,.025);
 // Angular original helmet, wide luminous amber visor and teal band.
 T head=body.at({0,1.37f,.03f}).Y(.12f*sin(t*2.6f));
 box(head,{0,0,0},{.98,.91,.85},0xe0a251,.045);
 box(head,{0,.37f,0},{1.02,.22,.93},0xf2c264,.018);
 box(head,{0,-.02f,.438f},{.89,.36,.09},0x29505c,.035);
 box(head,{0,-.016f,.495f},{.72,.19,.037},0xffdb86,.02,.46);
 for(float s:{-1.f,1.f})box(head,{s*.50f,.03f,0},{.09,.27,.35},0x384a4b,.025);
 box(head,{0,-.30f,.445f},{.45,.09,.055},0x704831,.015);
 // Active mining or building uses the hands continuously attached to the arm.
 bool mining=t>=1.95f&&t<=4.9f,build=t>=6.57f&&t<=7.79f;
 float swing=0;
 if(mining){float a=t<3.23f?phase(2.12f,3.17f,t):phase(3.4f,4.63f,t);
  swing=sin(PI*a); // high recoil at mid swing
 }
 for(float s:{-1.f,1.f}){
  V sh=body({s*.56f,.80f,0});
  float q=s==1?step:-step;
  V wrist=root({s*.58f, .97f, .40f*q});
  if(mining&&s<0)wrist=root({s*.58f,1.26f+.68f*swing,.72f-.36f*swing});
  if(build)wrist=root({s*.50f,1.23f+.07f*sin(t*8),.61f});
  V elbow=lerp(sh,wrist,.54f)+root.z*.08f;
  beam(sh,elbow,.32,0xb56937,0,.34);
  beam(elbow,wrist,.29,teal,0,.31);
  box(T{wrist,root.x,root.y,root.z},{},{.34,.33,.35},cream,.025);
  if(s<0&&mining){
   float tt=t<3.23f?1.83f:.88f;
   V tip=root({s*.25f,tt+1.05f*swing,1.36f-.48f*swing});
   beam(wrist,tip,.10,0x815238,0,.10);
   T pick{tip}; box(pick,{0,0,0},{.22,.18,.70},0xaed5d0,.025,.17);
   box(pick,{0,-.095f,-.27f},{.15,.31,.13},0x81b9bb,.02);
   box(pick,{0,-.095f,.27f},{.15,.31,.13},0x81b9bb,.02);
  }
 }
 if(build&&inventory(t)>0)box(root,{0,1.24f,.85f},{.45,.45,.45},0x8aa7a4,.015);
}
void world(){
 level=-.6f;float x=actor_x(t);
 if(t<2.12f)look({x+.7f,1.28f,0},{-2.4f,2.2f,4.9f},1.28f);
 else if(t<5.0f)look({-.87f,1.35f,0},{.72f,1.62f,4.55f},1.35f);
 else if(t<7.83f)look({x+1.10f,1.05f,0},{-1.3f,2.85f,5.4f},1.27f);
 else look({x+.45f,1.24f,0},{mix(-2.65f,2.3f,ease(9.02f,9.92f,t)),mix(2.2f,1.75f,ease(9.02f,9.92f,t)),4.9f},1.30f);
 backdrop();scenery();
 // Left-bank two-rock deposit, broken in top-to-bottom order.
 if(mined(t)<2)ore(-.15f,.49f,13);
 if(mined(t)<1)ore(-.15f,1.45f,29);
 particles(3.17f,{-.15f,1.45f,0},0x61ead3);
 particles(4.63f,{-.15f,.50f,0},0x61ead3);
 // The original world has a third block already aligned; fill the other two gaps.
 bridge(3,1);
 if(t>=6.68f)bridge(1,max(.04f,ease(6.68f,6.83f,t)));
 if(t>=7.38f)bridge(2,max(.04f,ease(7.38f,7.53f,t)));
 particles(6.83f,{1,.08f,0},0xa8c6be);
 particles(7.53f,{2,.08f,0},0xa8c6be);
 // Flat contact shadow atop the current block before rendering character.
 T sh{{x,.012f,0}};box(sh,{},{.92,.019,.64},0x3c5745,0);
 actor(x);
}

