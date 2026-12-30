#include<bits/stdc++.h>
using namespace std;
constexpr float PI=3.14159265f;
float sat(float x){return clamp(x,0.f,1.f);}
float rnd(int i){unsigned u=uint32_t(i)*2654435761u;u^=u>>16;u*=2246822519u;u^=u>>13;return float(u&0xffff)/65535.f;}
float frac(float a){return a-floorf(a);}
float mix(float a,float b,float x){return a+(b-a)*x;}
float span(float a,float b,float x){return sat((x-a)/(b-a));}
float smooth(float a,float b,float x){float f=span(a,b,x);return f*f*(3-2*f);}
float sq(float x){return x*x;}
struct V{
 float x=0,y=0,z=0;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};} V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float f)const{return {x*f,y*f,z*f};} V operator*(V f)const{return {x*f.x,y*f.y,z*f.z};}
 V operator-()const{return {-x,-y,-z};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V norm()const{return *this*(1/sqrtf(dot(*this)+1e-15f));}
 float len()const{return sqrtf(dot(*this));}
};
V lerp(V a,V b,float x){return a+(b-a)*x;}
V col(int k){return {float(k>>16&255),float(k>>8&255),float(k&255)};}
V ex{1,0,0},ey{0,1,0},ez{0,0,1};
struct T{
 V o{},x=ex,y=ey,z=ez;
 V operator()(V a)const{return o+x*a.x+y*a.y+z*a.z;}
 T at(V a)const{return {(*this)(a),x,y,z};}
 T X(float a)const{float s=sinf(a),c=cosf(a);return{o,x,y*c+z*s,z*c-y*s};}
 T Y(float a)const{float s=sinf(a),c=cosf(a);return{o,x*c-z*s,y,z*c+x*s};}
 T Z(float a)const{float s=sinf(a),c=cosf(a);return{o,x*c+y*s,y*c-x*s,z};}
 T scale(float a)const{return{o,x*a,y*a,z*a};}
};
int W,H;float F,t,level;V eye,R,U,D;vector<float> zbuf;vector<V> img;vector<unsigned> out;
void look(V target,V delta,float lens,float roll=0){
 eye=target+delta;D=(-delta).norm();V right=D.cross(ey).norm(),up=right.cross(D);R=right*cosf(roll)+up*sinf(roll);U=R.cross(D);F=W*lens;
}
V screen(V p){p=p-eye;float k=1/p.dot(D);return {.5f*W+F*p.dot(R)*k,.5f*H-F*p.dot(U)*k,k};}
void tri(V a,V b,V c,V rgb){
 float ax=b.x-a.x,ay=b.y-a.y,bx=c.x-a.x,by=c.y-a.y;
 float det=ax*by-ay*bx;if(fabsf(det)<.02f)return;
 int l=max(0,(int)ceilf(min({a.x,b.x,c.x}))),h=min(W-1,(int)floorf(max({a.x,b.x,c.x})));
 int k=max(0,(int)ceilf(min({a.y,b.y,c.y}))),j=min(H-1,(int)floorf(max({a.y,b.y,c.y})));if(h<l||j<k)return;
 float du=by/det,dv=-ay/det,dz=du*(b.z-a.z)+dv*(c.z-a.z);
 for(int y=k;y<=j;y++){
  float u=du*(l-a.x)-bx/det*(y-a.y),v=dv*(l-a.x)+ax/det*(y-a.y);
  float iz=a.z+(b.z-a.z)*u+(c.z-a.z)*v;
  int id=y*W+l;
  for(int x=l;x<=h;x++,id++,u+=du,v+=dv,iz+=dz){
   if(u>=-.00004f&&v>=-.00004f&&u+v<1.00004f&&iz>zbuf[id]){img[id]=rgb;zbuf[id]=iz;}
  }
 }
}
void face(V *pts,int n,V rgb){
 V buf[12];int k=0;
 V last=pts[n-1];float pre=(last-eye).dot(D);
 for(int i=0;i<n;i++){V a=pts[i];float w=(a-eye).dot(D);if((w>.22f)!=(pre>.22f))buf[k++]=screen(lerp(last,a,(.22f-pre)/(w-pre)));if(w>.22f)buf[k++]=screen(a);last=a;pre=w;}
 for(int i=2;i<k;i++)tri(buf[0],buf[i-1],buf[i],rgb);
}
V light(V norm,V p,V rgb,float emit){
 V view=(eye-p).norm();float dif=sat(norm.dot({.53,.77,.37})),rim=sq(1-sat(view.dot(norm)));
 float spec=powf(sat(norm.dot((view+V{.53,.77,.37}).norm())),18);
 V v=rgb*(V{.68f,.65f,.82f}+V{.42f,.40f,.28f}*dif+V{.09,.13,.13}*norm.y)+V{17,12,29}*spec
 +V{52,24,48}*rim+V{80,29,8}*(sat(-norm.y+.07f)*sat(1-(p.y-level)/9))
 +V{28,48,76}*(sat(-norm.x*.8f-norm.z*.5f+norm.y*.4f)*(.2f+rim));
 float fog=smooth(9,52,(p-eye).dot(D))*.95f;
 return lerp(lerp(v,rgb*1.15f,sat(emit))+rgb*max(0.f,emit-1),{178,117,217},fog);
}
void box(T tr,V pos,V dim,int color,float bevel=0,float emit=0){
 V p=tr(pos);float s=tr.x.len(),dep=(p-eye).dot(D),radius=dim.len()*.51f*s;
 if(dep+radius<.23||fabsf((p-eye).dot(R))>dep*.5*W/F+radius*1.6||fabsf((p-eye).dot(U))>dep*.5*H/F+radius*2)return;
 V rgb=col(color);float h[3]={dim.x*.5f,dim.y*.5f,dim.z*.5f};
 bevel=min(bevel,.96f*min({h[0],h[1],h[2]}));if(dep>17||radius*F<dep*5)bevel=0;
 V a[]={tr.x,tr.y,tr.z},b[3],l[3];for(int i=0;i<3;i++){b[i]=a[i]*h[i];l[i]=a[i]*(h[i]-bevel);}
 auto quad=[&](V c,V u,V v,V N){
  if(N.dot(eye-c)<=0)return;
  V pp[]={c+u+v,c-u+v,c-u-v,c+u-v};face(pp,4,light(N.norm(),c,rgb,emit));
 };
 for(int i=0;i<3;i++){
  int j=(i+1)%3,k=(i+2)%3;float f=(eye-p).dot(a[i])>0?1:-1;
  quad(p+b[i]*f,l[j],l[k],a[i]*f);
  if(bevel>0)for(float m:{-1.f,1.f})for(float n:{-1.f,1.f}){
   V u=a[i]*m,v=a[j]*n;
   quad(p+b[i]*m+b[j]*n-(u+v)*(bevel*.5f),l[k],(u-v)*(bevel*.5f),u+v);
  }
 }
 if(bevel>0)for(float i:{-1.f,1.f})for(float j:{-1.f,1.f})for(float k:{-1.f,1.f}){
  V cc=p+l[0]*i+l[1]*j+l[2]*k,no=a[0]*i+a[1]*j+a[2]*k;if(no.dot(eye-cc)<=0)continue;
  V pp[]={cc+a[0]*(i*bevel),cc+a[1]*(j*bevel),cc+a[2]*(k*bevel)};face(pp,3,light(no.norm(),cc,rgb,emit));
 }
}
void beam(V a,V b,float w,int c,float e=0,float d=0){
 V y=(b-a).norm(),x=y.cross(fabs(y.z)>.9?ex:ez).norm();box({(a+b)*.5f,x,y,x.cross(y)},{},{w,(b-a).len()+.01f,d?d:w},c,w*.16f,e);
}
void ring(T tr,float radius,float wide,float depth,int c,float emit,int n=16,float fraction=1){
 for(int i=0;i<n*fraction;i++){
 T r=tr.Z(2*PI*i/n);box(r,{0,radius,0},{2*tanf(PI/n)*(radius+wide*.45f),wide,depth},c,wide*.14f,emit);}
}
struct Glow{V p,c;float r;}; vector<Glow> glows;
void glow(V p,float r,V c){glows.push_back({p,c,r});}
void bloom(){
 for(auto &g:glows){
  V m=screen(g.p);if(m.z<0||m.z>2)continue;float r=g.r*F*m.z;
  if(m.x>=0&&m.x<W&&m.y>=0&&m.y<H&&zbuf[(int)m.y*W+(int)m.x]>m.z*1.15)continue;
  for(int y=max(0,int(m.y-r));y<=min(H-1,int(m.y+r));y++)for(int x=max(0,int(m.x-r));x<=min(W-1,int(m.x+r));x++){
   float f=1-(sq(y-m.y)+sq(x-m.x))/sq(r);if(f>0)img[y*W+x]=img[y*W+x]+g.c*(sq(f)*f);
  }
 }
}
