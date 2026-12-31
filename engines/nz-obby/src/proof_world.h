#include "cast.h"
#include "proof_path.h"
int proof_count(){return (t>=3.05f)+(t>=5.35f)+(t>=7.8f);}
bool proof_done(){return proof_path(t).checkpoint;}
void motion(){
 auto p=proof_path(t);nx=p.x;ny=p.y;jump=p.jump;run=p.run;
 level=-3.65f+.48f*smooth(0,8.5f,t)+.04f*sinf(t*4);
 float a=smooth(0,2.3f,t), b=smooth(3.2f,4.15f,t), c=smooth(5.4f,6.6f,t), d=smooth(7.8f,9.05f,t);
 V offset=lerp({-3.15f,2.0f,5.2f},{-6.3f,3.45f,6.4f},a);
 offset=lerp(offset,{-.95f,2.6f,6.4f},b);
 offset=lerp(offset,{-4.8f,3.55f,6.4f},c);
 offset=lerp(offset,{3.45f,1.65f,4.55f},d);
 look({nx+.75f*(1-d),1.5f+ny*.57f,0},offset,mix(.95f,1.035f,d),.012f*sinf(t*1.2f)*(1-d));
}
void proof_course(){
 for(size_t i=0;i<PROOF_PLATFORM.size();i++){auto p=PROOF_PLATFORM[i];tile(T{{p[0],0,0}},p[1],4.2f,i==3?2:0);}
 for(float x:{3.7f,8.78f,13.98f}){
  for(float s:{-1.f,1.f}){
   T a=T{{x,-.55f,s*2.45f}}.Y(.54f).Z(.18f*s);
   box(a,{},{.30f,1.15f,.30f},0x6746bd,.04f,1.04f);
   box(a.at({0,.66f,0}).Z(PI*.25f),{},{.37f,.37f,.37f},0x84f9f0,.035f,1.15f);
   glow(a({0,.66f,0}),.88f,{12,44,54});
  }
 }
 float active=smooth(8.56f,8.90f,t);
 T base{{17.55f,.025f,0}};
 for(float s:{-1.f,1.f}) {
   T arch=base.at({-1.38f,0,s*1.55f});box(arch,{0,1.4f,0},{.26f,2.8f,.28f},0x28294f,.04f);
   box(arch,{0,1.43f,0},{.10f,2.56f,.30f},active>.5f?0x69ffba:0xd99b37,.02f,.75f);
 }
 box(base,{-1.38f,2.84f,0},{.30f,.30f,3.46f},0x353353,.045f);
 box(base,{-1.38f,2.86f,0},{.34f,.10f,3.36f},active>.5f?0x55ff9c:0xffaf33,.02f,1.25f);
 float rad=1.1f+.06f*sinf(t*4);
 for(int i=0;i<24;i++){
   float r=2*PI*i/24;
   V p=base({rad*cosf(r),.07f,rad*sinf(r)});
   box(T{p}.Y(-r),{},{.17f,.065f,.23f},active>.5f?0x52ffc1:0xffb956,.015f,.65f+active);
   if(active>.5f&&i%3==0){V w=p+V{0,.26f+frac(t*1.7f+i*.29f)*2.0f,0};sparkle(w,.10f+.035f*sinf(t*3+i),0x93ffcf);}
 }
 if(active>.01f)glow(base({0,.5,0}),1.8f,{9,52,24});
}
void action(){
 for(float hit:{3.05f,5.35f,7.8f}){
  float u=span(hit,hit+.36f,t);if(u<=0||u>=1)continue;
  float x=proof_path(hit).x;
  for(int i=0;i<13;i++){
   float a=2*PI*i/13,r=.12f*(1-u);
   V k=V{x,.09f,0}+V{cosf(a)*1.3f*u,sinf(u*PI)*(.38f+rnd(i+63)*.65f),sinf(a)*1.18f*u};
   box(T{k}.Z(i+u*2),{},{r,r,r},i%2?0x85ffe9:0xedffff,0,.95f);
  }
 }
}
void world(){
 fill(zbuf.begin(),zbuf.end(),0);glows.clear();motion();background();city();proof_course();
 shadow({nx,0,0},.85f+ny*.22f,1.13f+ny*.14f,.77f-ny*.19f);
 action();nick();bloom();
}
