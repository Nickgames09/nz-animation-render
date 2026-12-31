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
C c; int ink=0x16303b,white=0xfffdf3,yellow=0xffda58;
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

void ui(){
 C surf=cairo_image_surface_create_for_data((unsigned char*)out.data(),0,W,H,W*4);
 c=cairo_create(surf);cairo_scale(c,W/1080.0,H/1920.0);
 cairo_select_font_face(c,"DejaVu Sans",0,1);
 rect(64,248,952,95,18,ink,.93);
 txt("MINA DO VALE",268,295,46,white,0,390);
 float q= (mined(t)+placed(t)+(t>=9.55f))/5.f;
 rect(521,274,445,40,12,0x324a50,.96);
 rect(526,279,max(3.0f,435*q),30,9,0x74e3ae);
 txt(t>=9.55f?"CONCLUÍDO":to_string(int(q*100))+"%",742,294,31,white,0,220);
 rect(383,1313,314,92,16,ink,.92);
 for(int i=0;i<2;i++){
  float x=401+i*143;
  rect(x,1325,127,67,8,inventory(t)>i?0x267d79:0x314650);
  if(inventory(t)>i){rect(x+18,1335,39,39,4,0x93c6b5);rect(x+24,1341,7,7,0,0xe1ffe0);}
 }
 txt(to_string(inventory(t))+" / 2",540,1440,38,white,10);
 string a=t<2.12f?"A TRAVESSIA":t<5?"MINERE O CRISTAL":t<7.83?"MONTE A PONTE":t<9.55?"ATRAVESSE!":"VALE LIVRE!";
 string b=t<2.12f?"ESTÁ BLOQUEADA":t<5?"+"+to_string(mined(t))+(mined(t)==1?" BLOCO":" BLOCOS"):t<7.83?to_string(placed(t))+" / 2 COLOCADOS":t<9.55?"PONTE COMPLETA":"+50 XP";
 txt(a,540,1522,70,white,14,930);txt(b,540,1614,78,yellow,16,930);
 cairo_surface_flush(surf);cairo_destroy(c);cairo_surface_destroy(surf);
}

