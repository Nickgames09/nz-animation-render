#include "episode.h"
#ifdef OBBY_PROOF
#include "proof_world.h"
#else
#include "world.h"
#endif
void finish(){
 int s=max(1,W/320);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  int i=y*W+x;
  V c=img[i];float iz=zbuf[i];
  float oc=0; bool inner=x>s*5&&x<W-s*5&&y>s*5&&y<H-s*5;
  if(iz>.036f&&inner){
   float e=iz*iz*.022f;
   for(int j:{s,s*4}){
    for(int f:{j,-j,j*W,-j*W}){
     float d=zbuf[i+f]-iz;
     oc+=sat(d/e-.13f)*sat(1.09f-d/(e*20));
    }
   }
  }
  float dx=x/float(W)-.5f,dy=y/float(H)-.5f;
  float f=1.069f-.39f*(dx*dx+dy*dy)-.033f*oc;
  c=c*f-V{4,5,3};
  auto val=[](float x){return clamp(int(x+.5f),0,255);};
  out[i]=(255u<<24)|(val(c.x)<<16)|(val(c.y)<<8)|val(c.z);
 }
}
#ifdef UI
#include "ui.h"
#endif
int main(int argc,char **argv){
 W=atoi(argv[1]);H=W*16/9;int N=W*H;zbuf.resize(N);img.resize(N);out.resize(N);
 for(int a=2;a<argc;a++){
  t=atof(argv[a]);world();finish();
#ifdef UI
  ui();
#endif
  if(fwrite(out.data(),4,N,stdout)!=N)return 1;
 }
}
