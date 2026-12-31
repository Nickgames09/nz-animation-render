#include "stage.h"
void key3(T a){
 int g=0xffab0c;
 ring(a.at({0,.33,0}).Z(.39),.272,.13,.176,g,.52,8);
 ring(a.at({0,.33,.095}).Z(.39),.272,.06,.016,0xffea69,1.16,8);
 box(a,{0,-.34,0},{.15,.85,.16},g,.026,.58);
 box(a,{-.032,-.34,.088},{.044,.82,.025},0xfff598,.01,1);
 for(int j=0;j<2;j++)box(a,{.11f,-.67f+j*.21f,0},{.32f,.105f,.145f},0xffbf0b,.02,.66);
}
void sparkle(V p,float a,int c){
 if(a<.001)return;
 T b{p,R,U,-D};
 box(b,{},{a*.27f,a*1.8f,.03},c,0,1.7);
 box(b,{},{a*1.35f,a*.28f,.03},c,0,1.7);glow(p,a*2.4,{52,40,4});
}
void pickup(){
 float u=smooth(7.025,7.19,t);
 V p{23.43f,2.8f+.15f*cosf(t*4),0};
 if(t<7.19){
  T a=T{p}.Y(-.52f+.54f*sinf(4.5f*t)).Z(-.47f).scale(1.34f*(1-u));key3(a);
  glow(p,1.55,{105,60,4});glow(p,.87,{62,36,2});
  for(int i=0;i<9;i++){float w=2*PI*i/9+1.6f*t;sparkle(p+V{cosf(w),sinf(w),.28f}*1.01f,.08f+.049f*sinf(t*8+i),0xffe94d);}
 }
 if(t>=7.04&&t<7.82)for(int i=0;i<35;i++){
  float q=span(7.04,7.82,t),a=i*6.28f/35;
  V f=p+V{cosf(a),sinf(a),rnd(i+78)*2-1}*((.36f+sqrt(q)*2.6f)*(.65f+rnd(i+63)*.62f));
  f.y-=q*q*1.3f;sparkle(f,(1-q)*(.1f+.14f*rnd(i+39)),0xffcf23);
 }
}
void nick(){
 int skin=0xf4a36a,dark=0x241529,hair=COR_CABELO,teal=COR_CAMISA,coat=COR_JAQUETA;
 float ph=t*9.45f,step=sinf(ph),fall=smooth(9.57,9.89,t),shock=smooth(9.7,10.25,t);
 float wait=smooth(11.3,12.82,t),turn=smooth(13.81,14.54,t);
 #ifdef OBBY_PROOF
 fall=0;shock=0;wait=0;turn=0;
#endif
 float yaw=1.57f-.23f*run-.23f*fall-.54f*wait+.94f*turn+.07f*sinf(3*t);
 float bounce=.076f*sq(step)*run+.03f*sinf(5*t)*(1-run)-.12f*expf(-sq((t-9.37f)/.15f));
 V hip={nx,ny+1.078f+bounce,0};
 T root=T{hip}.Y(yaw),body=root.X(.16f*run-.125f*shock+.045f*sinf(4.2f*t)).Y(-step*.13f*run);
 for(float s:{-1.f,1.f}){
  float cycle=frac(ph/(2*PI)+(s>0?-.25f:.25f)),lift=span(.40f,1,cycle);
  float z=(cycle<.4f?.432f-2.16f*cycle:-.432f+.864f*smooth(0,1,lift)-.246f*sinf(6.283f*lift))*run;
  float h=.18f+.37f*sq(sinf(PI*lift))*run;
  z+=jump*(s>0?.727f:-.622f);h+=jump*(s>0?.32f:.46f);
  float rise=hip.y-ny-h,ang=atan2f(z,rise),joint=acosf(sat(sqrtf(z*z+rise*rise)/1.068f));
  T a=root.at({s*.28f,0,0}).X(-ang-joint);
  box(a,{0,-.238,0},{.49,.584,.535},0x233053,.065);
  T b=a.at({0,-.534,0}).X(2*joint);
  box(b,{0,-.207,0},{.47,.547,.50},0x1c203f,.055);
  box(b,{0,-.273,0},{.475,.105,.515},purple,.02);
  T foot=root.at({s*.28f,-rise,z+.07f}).X((s>0?-.28f:.71f)*jump+.49f*run*sinf(PI*lift*1.37f));
  foot.o.y=max(ny+.178f,foot.o.y);
  box(foot,{0,0,0},{.54,.32,.79},0x1c274f,.065);
  box(foot,{0,-.1,0},{.565,.145,.83},0xd1edff,.04);
  box(foot,{0,.024,.29},{.54,.168,.297},teal,.04);
  box(foot,{0,.017,-.31},{.55,.14,.18},gold,.03);
  box(foot,{s*.268f,.025,.005},{.033,.102,.31},cyan,.01,.36);
 }
 box(body,{0,.52,0},{1.1,1.13,.71},coat,.105);
 box(body,{0,.59,.045},{1.055,.92,.72},teal,.055);
 box(body,{0,.74,-.317},{1.043,.68,.216},0x075277,.08);
 box(body,{0,.055,0},{1.126,.172,.761},0xda7310,.038);
 box(body,{0,.059,.382},{.325,.25,.11},gold,.04);
 box(body,{0,.066,.44},{.15,.1,.024},0x843708);
 box(body,{0,.28,.02},{1.098,.098,.795},purple,.021);
 for(int s:{-1,1}){
  T gem=body.at({0,.638,s*.429f}).Z(.785);
  box(gem,{},{.362,.362,.055},0x184475,.035);
  box(gem,{0,0,s*.025f},{.29,.29,.061},0xffc736,.03,.29);
  box(gem,{0,0,s*.061f},{.14,.14,.026},0xffffb3,.015,.6);
 }
 for(float s:{-1.f,1.f}){
  float angle=-s*step*run*1.06f+s*1.14f*jump+.19f*(1-run)+.14f;
  #ifdef OBBY_PROOF
  float hold=0;float cheer=smooth(8.6f,8.95f,t);
  angle=mix(angle,1.95f+.25f*sinf(t*8+s),cheer);
#else
  float hold=(s<0?smooth(7.03,7.38,t):0);
#endif
  angle=mix(angle,.72f+.18f*sinf(5*t),hold);
  T arm=body.at({s*.737f,.953,0}).Z(s*(.11f+.47f*jump+.15f*shock)).X(-angle);
  box(arm,{0,-.238,0},{.448,.6,.554},teal,.068);
  box(arm,{0,-.417,0},{.464,.135,.563},0x05678b,.032);
  T b=arm.at({0,-.496,0}).X(-.38f-.42f*run-.3f*jump-.4f*hold);
  box(b,{0,-.18,0},{.396,.45,.453},0x132047,.048);
  box(b,{0,-.266,0},{.42,.115,.476},0xffb223,.024);
  T hand=b.at({0,-.5,.02});
  box(hand,{},{.41,.393,.464},skin,.079);
  box(hand,{-s*.181f,-.02,.113},{.139,.215,.255},0xf79657,.04);
#ifndef OBBY_PROOF
  if(s<0&&t>=7.15){
   T k=T{hand.o}.Y(.45).Z(.12f+.23f*sinf(7*t)).scale(.84f*smooth(7.15,7.39,t));
   key3(k.at({0,.28,.04}));glow(k({0,.64,0}),.43,{40,23,2});
  }
#endif
 }
 // Neck wrap and two scarf tails.
 for(int i=0;i<2;i++){
  T scarf=body.at({0,1.055f+i*.14f,0}).Z(.05f-i*.125f);
  box(scarf,{},{1.265f-i*.08f,.231f,.984f},i?0xa356ff:purple,.073);
 }
 V last=body({.31f,1.18f,-.322f});
 for(int i=0;i<6;i++){
  float a=(i+1)/6.f;V m=body({.32f+.14f*a*sinf(t*9-i*.6f),1.17f+a*(.15f*run-.91f*(1-run)-.06f)+.122f*sinf(i*1.28f-t*14)*a,-.45f-a*(1.21f*run+.46f)});
  beam(last,m,.198f,i==4?0xffb429:0x9833ee,0,.092f);last=m;
 }
 float rx=.025f+.068f*sinf(5.6f*t)+.064f*run-.15f*shock+.124f*wait;
 float ry=-.41f*run-.15f*(1-run)+.24f*turn+.056f*sinf(t*5)+.26f*shock-.54f*wait+.42f*turn;
 T head=T{body({0,1.76,0})}.Y(yaw+ry).X(rx).Z(.028f*sinf(6*t)+.135f*wait-.146f*turn);
 box(head,{},{1.427,1.246,1.155},skin,.169);
 box(head,{0,.41,-.118},{1.545,.794,1.151},hair,.113);
 box(head,{0,.053,-.43},{1.438,.91,.42},0x35182b,.092);
 for(int i=0;i<6;i++){
  float a=rnd(119+i);
  T comb=head.at({-.65f+.246f*i,.655f+.1f*sinf(4*i),.301f}).Z(-.29f-.36f*a).X(-.22f-.45f*a);
  box(comb,{},{.384f,.675f+.18f*a,.57f},i%3==1?0x632937:0x4c202d,.083);
  box(comb,{-.042f,.068f,.281f},{.19,.379,.025},i%3==1?0x803738:0x632937,.012);
 }
 for(int i=0;i<4;i++)box(head.at({-.574f+.33f*i,.521f+.093f*i,.545f}).Z(-.54f),{},{.378,.543,.259},i%2?0x562130:hair,.047);
 float blink=1-.95f*max({expf(-sq((t-1.44f)/.058f)),expf(-sq((t-5.6f)/.06f)),expf(-sq((t-12.96f)/.054f)),expf(-sq((t-9.44f)/.061f))});
 for(float s:{-1.f,1.f}){
  box(head,{s*.738f,.234,-.225},{.14,.856,.207},0x151633,.04);
  T ear=head.at({s*.754f,-.059f,-.049f}).Y(s*1.571);
  box(ear,{},{.573,.662,.256},0x1a1532,.088);
  box(ear,{0,0,.122},{.48,.533,.153},0xffad16,.065);
  box(ear,{0,0,.192},{.361,.406,.099},0x332052,.056);
  box(ear.at({0,0,.25}).Z(.79),{},{.17,.17,.042},cyan,.024,.94);
  float x=s*.283f;
  box(head,{x,-.065,.584},{.14f+.035f*shock,(.237f+.093f*shock)*blink,.067f},0x1d1329,.034);
  if(blink>.45)box(head,{x-.018f,.003f+.034f*shock,.621f},{.049,.059,.017},0xfff5e1,.007,1);
  box(head.at({x,.142f+.066f*shock,.596}).Z(s*(.31f-.49f*shock)),{},{.301,.066,.077},hair,.019);
  box(head,{s*.424f,-.213f,.582},{.144,.049,.018},0xe5754a,.007);
 }
 if(shock>.5){
  box(head,{0,-.344,.587},{.211,.231,.067},0x34102c,.033);
  box(head,{0,-.403,.623},{.145,.08,.017},0xfb5e68,.007);
 }else if(t>6.6&&t<9.65){
  for(float s:{-1.f,1.f})beam(head({0,-.351,.596}),head({s*.17f,-.281,.596}),.058,dark);
 }else{
  box(head.at({0,-.314,.589}).Z(.04),{},{.277,.066,.054},dark,.017);
  box(head,{.03,-.305,.62},{.142,.03,.017},0xffefdb,0,.5);
 }
}
