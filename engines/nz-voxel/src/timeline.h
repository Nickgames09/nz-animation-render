#pragma once
#include <algorithm>
#include <cmath>
inline float sat01(float x){return std::clamp(x,0.f,1.f);}
inline float phase(float a,float b,float t){return sat01((t-a)/(b-a));}
inline float ease(float a,float b,float t){float k=phase(a,b,t);return k*k*(3-2*k);}
inline int mined(float t){return (t>=3.17f)+(t>=4.63f);}
inline int placed(float t){return (t>=6.83f)+(t>=7.53f);}
inline int inventory(float t){return mined(t)-placed(t);}
inline float actor_x(float t){return -5.4f+3.55f*ease(0,1.95,t)+2.14f*ease(5.0,6.57,t)+4.12f*ease(7.83,9.72,t);}

