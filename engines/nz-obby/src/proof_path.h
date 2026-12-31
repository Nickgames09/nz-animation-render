#pragma once
#include <algorithm>
#include <array>
#include <cmath>
struct ProofFrame {float x,y,jump,run;bool checkpoint;};
constexpr std::array<std::array<float,2>,4> PROOF_PLATFORM={{{0.f,6.f},{6.25f,4.f},{11.3f,4.f},{17.f,4.6f}}};
inline bool proof_support(float x){for(auto p:PROOF_PLATFORM)if(std::abs(x-p[0])<=p[1]*.5f-.23f)return true;return false;}
inline float proof_lerp(float a,float b,float u){return a+(b-a)*u;}
inline ProofFrame proof_path(float s){
 constexpr std::array<float,8> ts={0,1.8f,3.05f,4.1f,5.35f,6.5f,7.8f,8.6f};
 constexpr std::array<float,8> xs={-1.5f,2.0f,5.6f,6.8f,10.3f,12.5f,16.1f,17.35f};
 constexpr std::array<float,3> heights={1.6f,1.75f,1.65f};
 if(s>=ts.back()) return {xs.back(),0,0,0,true};
 int i=0;while(i<6&&s>=ts[i+1])++i;
 float u=std::clamp((s-ts[i])/(ts[i+1]-ts[i]),0.f,1.f);
 float x=proof_lerp(xs[i],xs[i+1],u), y=0,j=0,run=1;
 if(i%2==1){float h=heights[i/2];y=4*u*(1-u)*h;j=std::min(1.f,std::sin(3.14159265f*u)*1.7f);run=1-j;}
 else if(i==6){x=proof_lerp(xs[i],xs[i+1],1-(1-u)*(1-u));run=1-u;}
 return {x,y,j,run,false};
}
