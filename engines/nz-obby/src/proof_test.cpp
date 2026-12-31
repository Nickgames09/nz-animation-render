#include <cassert>
#include <cmath>
#include <iostream>
#include "proof_path.h"
int main(){
 int airborne=0, transitions=0;
 float lastX=-2.0f,lastY=0; bool wasAir=false;
 for(int f=0;f<300;f++){
   auto p=proof_path(f/30.f);
   assert(std::isfinite(p.x)&&std::isfinite(p.y));
   assert(p.x+0.003f>=lastX);
   assert(p.y>=0);
   assert(std::fabs(p.x-lastX)<.17f || f==0);
   assert(std::fabs(p.y-lastY)<.33f || f==0);
   if(p.y>.03f) airborne++;
   else assert(proof_support(p.x));
   if(p.y>.03f&&!wasAir) transitions++;
   if(p.checkpoint) assert(p.x>=16.9f&&p.y==0);
   wasAir=p.y>.03f;lastX=p.x;lastY=p.y;
 }
 assert(airborne>80&&transitions==3);
 assert(proof_path(9.9f).checkpoint);
 assert(!proof_path(7.7f).checkpoint);
 std::cout<<"300 frames; three jumps; ground support; checkpoint contact OK\n";
}
