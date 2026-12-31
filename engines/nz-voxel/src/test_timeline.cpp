#include <cassert>
#include <cmath>
#include "timeline.h"
int main(){
  assert(mined(0)==0 && mined(3.5)==1 && mined(5)==2);
  assert(placed(6.5)==0 && placed(7.1)==1 && placed(7.8)==2);
  assert(inventory(5)==2 && inventory(7.2)==1 && inventory(8.0)==0);
  assert(actor_x(0)<-4 && actor_x(2.1)<-1.6 && actor_x(5.0)<-1.5);
  assert(actor_x(7.7)<.5 && actor_x(9.9)>3.5);
  for(float t=0;t<10;t+=1.0f/30) {
    if(actor_x(t)>.5f && actor_x(t)<3.5f) assert(placed(t)==2);
    assert(inventory(t)>=0 && inventory(t)<=2 && std::isfinite(actor_x(t)));
  }
}
