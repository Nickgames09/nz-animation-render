extern "C"{
using C=void*;
C cairo_image_surface_create_for_data(unsigned char*,int,int,int,int);
C cairo_create(C);void cairo_destroy(C);void cairo_surface_destroy(C);void cairo_surface_flush(C);
void cairo_scale(C,double,double);void cairo_translate(C,double,double);void cairo_rotate(C,double);void cairo_save(C);void cairo_restore(C);
void cairo_select_font_face(C,const char*,int,int);void cairo_set_font_size(C,double);
void cairo_set_source_rgba(C,double,double,double,double);
void cairo_move_to(C,double,double);void cairo_line_to(C,double,double);void cairo_arc(C,double,double,double,double,double);
void cairo_rectangle(C,double,double,double,double);void cairo_close_path(C);void cairo_new_path(C);void cairo_fill(C);void cairo_stroke(C);
void cairo_set_line_width(C,double);void cairo_set_line_join(C,int);void cairo_set_line_cap(C,int);
void cairo_text_path(C,const char*);void cairo_text_extents(C,const char*,double*);
}
C c; int ink=0x130e2b,white=0xfffdf3,yellow=COR_LEGENDA;
void color(int x,float a=1){cairo_set_source_rgba(c,((x>>16)&255)/255.,((x>>8)&255)/255.,(x&255)/255.,a);}
void rect(float x,float y,float w,float h,float r,int hex,float a=1){
 color(hex,a);cairo_new_path(c);
 if(r==0)cairo_rectangle(c,x,y,w,h);else{
 cairo_arc(c,x+w-r,y+r,r,-PI/2,0);cairo_arc(c,x+w-r,y+h-r,r,0,PI/2);cairo_arc(c,x+r,y+h-r,r,PI/2,PI);cairo_arc(c,x+r,y+r,r,PI,PI*1.5);cairo_close_path(c);}
 cairo_fill(c);
}
void place(float x,float y,float s=1,float ang=0){cairo_save(c);cairo_translate(c,x,y);cairo_scale(c,s,s);cairo_rotate(c,ang);}
void end(){cairo_restore(c);}
void ln(float x,float y,float x1,float y1,int hex,float w,float a=1){
 color(hex,a);cairo_set_line_width(c,w);cairo_move_to(c,x,y);cairo_line_to(c,x1,y1);cairo_stroke(c);
}
void txt(string str,float x,float y,float size,int clr,float stroke=0,float maxw=900){
 double a[6];cairo_set_font_size(c,size);cairo_text_extents(c,str.c_str(),a);
 place(x,y);cairo_scale(c,min(1.,maxw/a[2]),1);
 for(int i=stroke?2:0;i>=0;i--){
  color(i==2?0x0f0824:i?ink:clr);cairo_move_to(c,-a[0]-a[2]/2,-a[1]-a[3]/2+(i==2?stroke*.48:0));
  cairo_text_path(c,str.c_str());
  if(i){cairo_set_line_width(c,stroke);cairo_stroke(c);}else cairo_fill(c);
 }end();
}
void heart(float x,float y,float s,bool full){
 place(x,y,s);const char* a[]={"0110110","1111111","1111111","0111110","0011100","0001000"};
 for(int i=0;i<6;i++)for(int j=0;j<7;j++)if(a[i][j]=='1')rect(-31.5+9*j,-27+9*i,9.6,9.6,0,full?(i>3?0xea2447:0xff4359):0x544568);
 if(full)rect(-22.5,-18,11,10,0,0xffd1df);end();
}
void keyIcon(float x,float y,float a){
 place(x,y,a,PI*.245);color(yellow);cairo_set_line_width(c,10);cairo_arc(c,0,-17,15,0,PI*2);cairo_stroke(c);ln(0,-2,0,31,yellow,10);ln(0,26,14,26,yellow,10);ln(0,11,11,11,yellow,8);end();
}
void HUD(){
 float pulse=1+.112f*powf(sat(sinf(t*11.1f)),6),ping=expf(-sq((t-7.24f)/.18f));
 place(73,145);
 rect(0,6,291,99,26,ink,.93);rect(0,0,291,97,26,0x251c43,.95);
 for(int i=0;i<3;i++)heart(57+i*88,50,i==0?pulse:1,i==0);
 end();
 place(889,193,1+.14f*ping);
 rect(-111,-43,211,98,25,ink,.92);rect(-111,-49,211,98,25,0x251c43,.96);
 if(ping>.02)rect(-111,-49,211,98,25,gold,.48f*ping);
 keyIcon(-51,2,.88);txt(t<7.09?"×0":"×1",35,1,56,t<7.09?white:yellow);end();
}
float pop(float u){return 1-.185f*expf(-u*17)*cosf(u*23);}
void title(float start,string a,string b,float size=89,float y=1398){
 float d=t-start;place(540,y,pop(d),-.011f*expf(-6*d));
 if(a.size())txt(a,0,-54,size,white,18,864);
 txt(b,0,a.size()?49:4,a.size()?size*1.16f:size,yellow,20,870);end();
}
void choice(float x,float y,float a,int colr,string key,string desc){
 if(a<.001)return;
 place(x,y+55*(1-a),(.91+.09*a));
 rect(-218,-67,436,147,30,ink);rect(-209,-58,418,124,24,colr);
 rect(-201,-50,402,108,18,0x251940,.89);rect(-189,-39,84,86,15,colr);
 txt(key,-146,0,59,ink);txt(desc,46,2,51,white,0,266);end();
}
void ui(){
 C surf=cairo_image_surface_create_for_data((unsigned char*)out.data(),0,W,H,W*4);c=cairo_create(surf);
 cairo_scale(c,W/1080.,H/1920.);cairo_select_font_face(c,"Open Sans Extrabold",0,1);cairo_set_line_join(c,1);cairo_set_line_cap(c,1);
#ifdef OBBY_PROOF
 // Reel-style compact HUD in the safe zone, counter follows physical contacts.
 rect(76,263,928,110,27,0x121e36,.86);
 rect(90,277,289,82,20,0x243d57,.96);
 txt("ROTA 03",234,317,42,white,0,260);
 txt("SALTOS  "+to_string(proof_count())+"/3",663,315,49,white,0,520);
 for(int i=0;i<3;i++)rect(517+125*i,343,112,7,3,i<proof_count()?0x78ffcc:0x526481);
 if(t<1.18f) title(0,"ROTA DOS","CRISTAIS",66,1378);
 else if(t<3.05f) title(1.18f,"PRIMEIRO","SALTO!",67,1378);
 else if(t<4.1f) title(3.05f,"","1 / 3",76,1378);
 else if(t<5.35f) title(4.1f,"SEGUE","O RITMO",67,1378);
 else if(t<6.5f) title(5.35f,"","2 / 3",76,1378);
 else if(t<7.8f) title(6.5f,"UM ÚLTIMO","PULO!",67,1378);
 else if(t<8.6f) title(7.8f,"","3 / 3",76,1378);
 else{
  rect(89,1370,902,126,27,0x19364a,.93);rect(96,1377,888,112,22,0x245c51,.9);
  txt("CHECKPOINT",540,1428,58,0x81ffcf,0,810);
  txt("+30 XP",540,1472,40,white,0,760);
 }
#else
 for(int i=0;i<15;i++){
  float f=frac(t*3.1+i*.2424f),r=610+f*491;
  float ang=6.28f*(i+.45f)/15;
  float a=(jump*.8f+expf(-sq((t-7.16f)/.24f))+.71f*expf(-sq((t-12.83f)/.18f)))*.36f;
  if(a>.001)ln(540+cosf(ang)*r,905+sinf(ang)*r,540+cosf(ang)*(r+320),905+sinf(ang)*(r+320),white,i%2?5:11,a);
 }
 HUD();
 if(t<2.07)title(0,FIRST[0],LAST[0]);
 else if(t<4.1)title(2.07,FIRST[1],LAST[1],86);
 else if(t<5.95)title(4.1,FIRST[2],LAST[2],90);
 else if(t<7.14)title(5.95,FIRST[3],LAST[3],105);
 else if(t<8.08)title(7.14,FIRST[4],LAST[4],125);
 else if(t<9.89)title(8.08,FIRST[5],LAST[5],89);
 else if(t<10.99)title(9.89,FIRST[6],LAST[6],132,1496);
 else if(t<12.72)title(10.99,FIRST[7],LAST[7],93);
 else if(t<13.92){
  title(12.72,FIRST[8],LAST[8],107,1455);
  place(819,533+24*sinf(8*t),pop(t-12.72),.24f);txt("?",0,0,156,yellow,19);end();
 }else{
  place(540,386,pop(t-13.92f));txt(QUESTION,0,0,101,yellow,20);end();
  choice(302,1386,smooth(13.98,14.25,t),0xd797ff,"A",OPTION_A);
  choice(778,1386,smooth(14.11,14.38,t),0x64f2f5,"B",OPTION_B);
  if(t>=14.43) {place(540,1559,pop(t-14.43f));txt(CALL_TO_ACTION,0,0,70,white,14,810);end();}
 }
#endif
 cairo_destroy(c);cairo_surface_flush(surf);cairo_surface_destroy(surf);
}
