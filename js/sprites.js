(function(){
"use strict";
const palette={k:"#352d42",b:"#584055",d:"#995454",r:"#e86353",p:"#ff9982",s:"#ffc490",y:"#ffbd42",l:"#ffe48a",w:"#fff9de",a:"#c3e5dc",t:"#67c9ae",g:"#22867b",h:"#175363",u:"#619bc5",n:"#43578a",v:"#a77cbe",m:"#b47a58",o:"#e79e62",i:"#91a4b5"};
const names="prod_pain prod_allergy prod_cold prod_stomach prod_vitamin prod_wound prod_mask prod_skincare cust_student cust_office cust_elder cust_parent cust_tourist pharmacist shop_bg counter shelf ev_flu ev_competitor ev_expiry ev_ethics ev_supplier ev_review ev_power ev_community ic_cash ic_heart ic_ethics ic_box ic_trophy ic_day ic_cart ic_tag ic_clock ic_team ic_warn ic_bulb ic_book ic_door ic_flag ic_sun ic_noon ic_moon ic_coach".split(" ");
function size(name){
 const [w,h]=name==="ic_coach"?[24,24]:name==="shop_bg"?[160,90]:name==="counter"?[56,21]:name==="shelf"?[36,42]:names.includes(name)&&name.startsWith("ev_")?[32,32]:names.includes(name)&&(name.startsWith("cust_")||name==="pharmacist")?[16,24]:[16,16];
 return {w,h,width:w,height:h};
}
function draw(ctx,name,x=0,y=0,scale=1,frame=0){
 if(!ctx||typeof ctx.fillRect!=="function")return;
 if(!names.includes(name))name="ic_box";
 if(!Number.isFinite(scale)||scale<=0)scale=1;
 x=Number.isFinite(x)?Math.round(x):0;y=Number.isFinite(y)?Math.round(y):0;
 const old=ctx.fillStyle,step=Number.isFinite(frame)?frame&1:0;
 function R(X,Y,W,H,c){
 ctx.fillStyle=palette[c];
 const q=z=>Math.round(z*scale);
 ctx.fillRect(x+q(X),y+q(Y),q(X+W)-q(X),q(Y+H)-q(Y));
 }
 function B(X,Y,W,H,c,e="k"){R(X,Y,W,H,e);R(X+1,Y+1,W-2,H-2,c)}
 function P(X,Y,rows){rows.split("/").forEach((row,j)=>[...row].forEach((c,i)=>{if(c!==".")R(X+i,Y+j,1,1,c)}))}
 function box(){B(1,5,14,10,"o");B(0,2,16,5,"s");R(6,3,4,6,"l");R(2,13,12,1,"m");R(10,11,3,1,"b")}
 try{
 function cross(X,Y,c,z=2){R(X+z,Y,z,z*3,c);R(X,Y+z,z*3,z,c)}
 function heart(X,Y){P(X,Y,"..kkk...kkk../.krrrk.krrrk./krwprrkrrrrrk/krprrrrrrrrrk/krrrrrrrrrrdk/krrrrrrrrrddk/.krrrrrrrddk./..krrrrrddk../...krrrddk.../....krddk..../.....kdk...../......k......")}
 function star(X,Y){P(X,Y,".....k...../....klk..../....kyk..../kkkklyykkkk/klyyyyyyyyk/.klyyyyyok./..kyyyyok../..kyyyyok../.kyyokyyok./.kyok.kyok./.kkk...kkk.")}
 function shield(X,Y){P(X,Y,".....kkk...../...kktttkk.../kkkttwwtttkkk/ktwwtttttttgk/kwtttttttwtgk/ktttttttwwggk/kttwtttwwgggk/kttwwtwwtgggk/.kttwwwtgggk./.kgttwtggggk./..kgtgggggk../...kkgggkk.../.....kkk.....")}
 function sun(X,Y){P(X,Y,"......k....../.k...kyk...k./.kyk..k..kyk./..k.kkkkk.k../...kllyyyk.../...klyyyyk.../kykkyyyyykkyk/...kyyyyyk.../...kyyyook.../..k.kkkkk.k../.kyk..k..kyk./.k...kyk...k./......k......")}
 function mask(X,Y){B(X,Y+1,16,6,"a");R(X+1,Y+2,14,4,"w");B(X+2,Y,12,9,"a");R(X+3,Y+1,10,1,"w");for(let j of [3,5,7])R(X+4,Y+j,8,1,"u")}
 function person(){
 const [,hair,glint,shirt,shade,skin]=[
 ["student","k","n","w","a","s"],["office","b","m","u","n","s"],["elder","i","w","v","n","s"],["parent","b","m","r","d","o"],["tourist","m","o","t","g","s"],["rx","k","b","w","a","s"]
 ][name==="pharmacist"?5:names.indexOf(name)-8];
 const is=t=>name==="cust_"+t,rx=name==="pharmacist";
 if(is("student")||rx){B(1,5,12,10,hair);B(0,4,4,5,hair)}
 if(is("parent"))B(1,0,6,5,hair);
 B(4,2,9,10,skin);B(3,4,11,6,skin);R(4,4,9,6,skin);
 R(4,1,9,3,"k");R(3,2,11,3,"k");R(5,2,7,2,hair);R(4,3,9,2,hair);R(4,4,2,3,hair);R(6,3,3,1,glint);R(6,5,2,1,hair);
 if(is("office")){R(8,0,4,2,"k");R(7,2,5,1,glint)}
 if(is("tourist")){B(3,0,10,5,"l");R(4,3,8,1,"r");B(0,4,16,3,"y")}
 if(is("elder")||is("tourist")){B(6,6,4,3,is("elder")?"a":"n");B(11,6,4,3,is("elder")?"a":"n");R(10,7,1,1,"k")}
 else{R(7,5,1,1,skin);R(7,6,1,2,"k");R(11,6,1,2,"k")}
 R(5,8,2,1,"p");R(9,9,2,1,"d");R(11,8,1,1,"d");
 for(let j=0;j<2;j++){const X=4+j*5+(j?step:-step),Y=19-(j?step:0);B(X,Y,4,5,"n");R(X,Y+3,5,2,"k");R(X+1,Y+3,3,1,j?"b":"i")}
 B(3,11,10,9,shirt);R(4,18,8,1,shade);R(7,11,3,1,skin);
 B(11,12,4,6,shade);R(12,16,2,1,skin);
 if(is("student")){B(0,11,5,8,"y");R(5,12,1,6,"m");R(3,18,10,2,"n");R(8,12,2,2,"n")}
 if(rx||is("office")){R(8,12,2,5,rx?"g":"r");R(7,12,4,1,rx?"t":"d");if(rx)cross(10,14,"g",1);else B(0,16,6,6,"m")}
 if(is("elder")){R(14,15,2,9,"b");R(12,15,3,1,"m");R(6,12,5,1,"l")}
 if(is("tourist")){B(0,11,5,9,"r");R(7,12,1,4,"k");B(7,14,6,5,"i");R(9,15,2,2,"k")}
 if(is("parent")){B(6,14,9,7,"l");B(7,12,8,5,"s");R(9,13,1,1,"k");R(12,13,1,1,"k");R(9,12,3,1,"b");R(7,17,6,1,"w")}
 B(2+step,12,4,6,shirt);R(3+step,16,2,1,skin);
 }
 if(name.startsWith("cust_")||name==="pharmacist")return person();
 switch(name){
 case "ic_cart":
 P(0,1,"kkkk/.yyk/.kkk/..kkkkkkkkkkkkkk/..ktwwtwwtwwtttk/..kttgtttgtttgk/...ktgtttgtttgk/...kggggggggggk/...kkkkkkkkkkk/...k........../...kkkkkkkkkkk/....kk.....kk/...kakk...kakk/....kk.....kk");break;
 case "ic_tag":
 P(1,1,"......kkkkkkkk/.....klyyyyyyk/....klyyyykkyk/...klyyyykwwkk/..klyyyyykwwkk/.klyyyyyyykkyk/klyykyyyyyyyok/kyykykyyyyook./kykykykyyook../.kykykyyook.../..kykyyook..../...kyyook...../....kook....../.....kk.......");break;
 case "ic_clock":
 P(1,1,"....kkkkkk../..kkttttttkk/.ktgwwwwwwgtk/.kgwwwkkwwwgk/ktwwwwkkwwwwtk/ktwwwwkkwwwwtk/ktwwwwkkwwwwtk/ktwwwwwkkwwwtk/ktwwwwwwkkwwtk/ktwwwwwwwkwwtk/.kgwwwwwwwwgk/.ktgaaaaaagtk/..kkggggggkk/....kkkkkk");break;
 case "ic_team":
 for(const X of [6,0]){
 const Y=X?1:3;B(X,Y+6,10,6,X?"u":"t");B(X+1,Y+1,8,7,"s");
 R(X+2,Y,6,2,"k");R(X+2,Y+1,6,2,X?"m":"b");R(X+3,Y+4,1,2,"k");R(X+6,Y+4,1,2,"k");R(X+4,Y+8,2,2,"w")
 }break;
 case "ic_warn":
 for(let j=0;j<8;j++)R(7-j,1+j*2,2+j*2,j===7?1:2,"k");
 for(let j=0;j<6;j++)R(7-j,3+j*2,2+j*2,2,"y");
 R(3,13,10,1,"y");R(7,6,2,4,"k");R(7,11,2,2,"k");break;
 case "ic_bulb":
 P(0,0,".......kk......./..k...kyyk...k../...k.kkkkkk.k.../....klllyyyk..../...klwwyyyyyk.../...klwyyyyyyyk.../kk.klykyykyyk.kk/...kyyykkyyyk.../....kyykkyyk..../.kk..kyooyk..kk./.....kkkkkk...../.....kaaaak...../.....khhhhk...../.....kaaaak...../......kkkk......");break;
 case "ic_book":
 P(0,2,".kkkkkk..kkkkkk./kwwwwwwkkwwwwwwk/kwwwwwwkkwwwwwwk/kwiiiiwkkwiiiiwk/kwwwwwwkkwwwwwwk/kwiiiiwkkwiiiiwk/kwwwwwwkkwwwwwwk/kwiiwwwkkwwrrwwk/kwwwwwwkkwwrrwwk/kaaaaaakkaarraak/kggggggkkggrrggk/kkkkkkkkkkkrrkkk/...........r.r..");break;
 case "ic_door":
 B(5,1,10,14,"t");B(7,3,6,12,"h");R(11,4,1,9,"g");R(10,8,1,2,"l");R(3,14,13,1,"k");
 P(0,4,".....k/.....kk/kkkkkyyk/kyyyyyyyk/kyyyyyyyk/kkkkkyyk/.....kk/.....k");break;
 case "ic_flag":
 B(2,1,3,14,"m");R(0,14,8,1,"k");
 P(4,1,"kkkkkk/krrrrrkkkkkk/krllrrdddddk/krllrrrrrrk/krrrrrrrrk/krrrrrrrrrk/kkkkkkrrrrrk/......kkkkkk");break;
 case "ic_sun":
 P(0,1,".......kk......./..kk...kk...kk../...kk......kk.../......kkkk....../....kklllykk..../...kllyyyyyyk.../kk.klyyyyyyyk.kk/...kyyyyyyyyk.../..kkyyyyyyyykk../kkkkkkkkkkkkkkkk/..oooooooooooo../.....kkkkkk.....");break;
 case "ic_noon":
 B(2,5,12,10,"s");B(5,9,6,6,"g");R(6,10,2,3,"t");B(0,2,16,6,"r");
 for(let X=1;X<15;X+=3){R(X,3,2,4,"w");R(X,6,2,1,"a")}R(1,1,14,1,"k");break;
 case "ic_moon":
 P(1,1,".....kkkk/....klwk/..kkllk...k/.klllyk..kyk/.klyyyk...k/klyyyyk/klyyyyyk/klyyyyyykk/klyyyyyyyykkkk/kyyyyyyyyyyyok/.kyyyyyyyyook/.koyyyyyyoook/..kkooooookk/....kkkkkk");break;
 case "ic_coach":
 // The pharmacist's side bun, mint collar and white coat.
 B(1,6,7,8,"b");B(3,4,6,12,"k");B(5,3,16,13,"k");B(7,1,12,5,"k");
 R(6,2,14,5,"k");R(7,3,6,2,"b");R(13,2,3,1,"b");R(2,7,2,2,"i");
 B(8,6,14,10,"s");B(9,11,11,7,"s");R(9,9,11,6,"s");
 R(7,6,5,3,"k");R(12,6,3,1,"k");R(8,10,2,3,"s");
 for(const X of [12,18]){
 if(step)R(X-1,11,3,1,"k");
 else{R(X,9,2,3,"k");R(X,9,1,1,"w")}
 R(X-1,12,2,1,"p")
 }
 R(14,14,3,1,"d");R(13,13,1,1,"d");R(17,13,1,1,"d");
 B(5,17,17,7,"w");B(3,19,20,5,"a");R(6,18,15,5,"w");
 P(9,17,"kgsssgk/atgggta/.atgta./..aga../..aga../..aga..");cross(17,19,"g",1);break;
 case "prod_pain":
 B(2,1,12,14,"i");R(3,2,9,11,"a");for(let X of [4,9])for(let Y of [3,7,11])P(X,Y,".hh/hww/hwa");break;
 case "prod_allergy":
 P(1,1,".........kkk./........kpppk/.......kpwprk/......kpwrrrk/.....kprrrrk./....kwkrrrk../...kwwakkk.../..kwwwaak..../.kwwwaak...../kwwwaak....../kwwaak......./kaaak......../.kkk.........");cross(1,1,"g",1);break;
 case "prod_cold":
 B(5,3,6,5,"m");B(4,0,8,5,"u");R(5,1,6,1,"a");B(2,6,12,9,"d");R(3,7,2,6,"o");R(3,8,10,5,"w");cross(6,9,"u",1);break;
 case "prod_stomach":
 B(3,1,10,14,"w");R(4,2,8,2,"t");R(4,12,8,2,"g");P(5,5,"..g.../..g.gg/..gggg/.gggtg/ggttg./g.gg..");break;
 case "prod_vitamin":
 B(4,1,7,14,"y");B(3,0,9,4,"r");R(5,5,5,4,"w");cross(6,5,"g",1);B(9,10,6,5,"o");R(10,11,4,2,"l");break;
 case "prod_wound":
 P(1,1,".........kkkk./........kssssk/.......ksmsssk/......ksssmssk/.....ksswsssk./....ksswwwsk../...ksswwwwk.../..ksswwwwk..../.kssswwwk...../kssmsswk....../ksssssk......./ksmssk......../ksssk........./.kkk..........");break;
 case "prod_mask":mask(0,4);break;
 case "prod_skincare":
 B(3,1,10,6,"p");B(4,6,8,5,"w");R(4,5,8,2,"w");B(5,10,6,5,"v");R(4,2,8,1,"w");cross(7,5,"g",1);break;
 case "ic_heart":heart(1,2);break;
 case "ic_ethics":shield(1,1);break;
 case "ic_day":sun(1,1);break;
 case "ic_cash":B(2,5,14,10,"g");B(0,2,15,10,"t");B(5,3,5,8,"l","g");R(2,6,2,2,"g");R(11,6,2,2,"g");break;
 case "ic_trophy":B(0,3,16,6,"y");R(2,5,12,2,"w");B(6,8,4,6,"o");B(3,1,10,8,"y");R(4,8,8,2,"k");R(5,8,6,1,"o");R(5,2,2,5,"l");B(3,12,10,4,"m");R(6,13,4,2,"y");break;
 case "shop_bg":
 R(0,0,160,90,"w");R(0,0,160,9,"s");R(0,9,160,2,"m");R(0,49,160,10,"t");R(0,57,160,3,"h");
 for(let j=0;j<3;j++)for(let i=0;i<10;i++){R(i*16,60+j*10,16,10,(i+j)%2?"a":"w");R(i*16,60+j*10,16,1,"i")}
 B(5,12,48,49,"h");R(7,14,44,45,"a");R(7,14,44,17,"u");
 for(let i=0;i<6;i++){R(7+i*7,36-i%3*3,8,21,"g");R(7+i*7,39-i%3*3,8,17,"t")}
 R(7,48,44,11,"s");R(27,15,3,44,"h");R(7,28,44,2,"h");B(22,35,4,10,"h");B(31,35,4,10,"h");
 for(let i=0;i<8;i++){let X=1+i*7;R(X,5,7,10,i%2?"w":"r");R(X+1,15,6,2,i%2?"s":"d")}
 B(62,14,21,21,"g");cross(65,17,"w",5);
 // Thai sign: ยา
 B(86,13,27,18,"w","m");P(90,17,".gggg..gg..ggggg./gg..g..gg.ggggggg/.gggg..gg.gg...gg/..gg...gg......gg/.gggg..gg......gg/gg.....gg......gg/gg.....gg......gg/ggggggggg......gg/.ggggggg.......gg");
 for(let X of [66,111,139]){R(X,0,1,6,"k");B(X-5,5,11,4,"y");R(X-3,9,7,1,"w")}
 for(let X of [57,152]){R(X,44,2,17,"h");R(X-4,46,4,7,"g");R(X+1,41,4,8,"t");R(X+2,50,4,5,"g");B(X-4,56,9,8,"r");R(X-3,57,7,1,"l")}
 B(8,64,40,9,"r","d");R(11,66,34,1,"l");R(11,70,34,1,"l");break;
 case "shelf":
 B(0,0,36,42,"m");R(2,2,32,38,"b");
 for(let j=0;j<3;j++){let Y=13+j*13;R(1,Y,34,2,"o");R(1,Y,34,1,"l");
 for(let i=0;i<6;i++){let X=3+i*5,H=6+(i+j)%3,c="truyvp"[(i+2*j)%6];R(X,Y-H,4,H,"w");R(X+3,Y-H,1,H,"a");R(X,Y-H+2,4,2,c);R(X+1,Y-H-2,2,2,c)}}
 break;
 case "counter":
 B(2,5,52,16,"m");R(4,8,48,10,"o");for(let X=6;X<52;X+=6)R(X,8,1,10,"m");B(0,3,56,5,"s");R(1,4,54,1,"w");B(21,7,14,13,"g");cross(24,9,"w",3);B(39,0,12,6,"i");R(41,1,8,2,"h");break;
 case "ic_box":box();break;
 default:
 B(1,2,30,29,"b");B(1,1,30,28,"a");R(2,2,28,2,"w");R(2,23,28,5,"t");
 switch(name){
 case "ev_flu":B(9,5,14,20,"s");B(7,8,18,14,"s");R(11,8,10,15,"s");R(11,11,3,2,"k");R(18,11,3,2,"k");mask(8,15);cross(4,5,"g",1);cross(25,9,"g",1);break;
 case "ev_competitor":for(let X of [3,16]){B(X,10,13,15,"w");B(X+4,16,5,9,"u");B(X,8,13,6,X===3?"g":"r");for(let i of [3,8])R(X+i,9,2,4,"w");cross(X+5,5,"h",1)}break;
 case "ev_expiry":B(5,7,22,19,"w");R(6,8,20,5,"r");for(let i of [9,20])B(i,4,3,6,"i");R(14,14,4,6,"d");R(14,21,4,3,"d");break;
 case "ev_ethics":shield(4,6);heart(15,13);break;
 case "ev_supplier":B(3,7,16,15,"y");B(18,12,10,10,"r");B(19,13,7,5,"w");cross(7,10,"w",3);for(let i of [6,20])B(i,19,6,6,"i");break;
 case "ev_review":B(4,5,24,17,"w");P(8,21,"kwwwwk/kwwwk./kwwk../kwk.../kk....");star(10,8);break;
 case "ev_power":P(10,4,"......kkkkkk/.....klyyyk./....klyyyk../...klyyyk.../..klyyyk..../.klyyyk...../klyyyykkkkkk/kyyyyyyyyyok/kkkkkyyyyok./....kyyyok../...kyyyok.../...kyyok..../..kyyok...../..kyok....../.kyok......./.kok......../kkk.........");P(6,19,"......kkk/.....kyk./....kyk../...kyk.../..kyk..../.kkk.....");break;
 case "ev_community":for(let i of [4,18,11]){let j=i===11?13:8;B(i,j+6,10,7,i===11?"g":"u");B(i+1,j,8,8,"s");R(i+3,j+3,1,2,"k");R(i+6,j+3,1,2,"k")}cross(13,5,"g");break;
 }
 }
 }finally{ctx.fillStyle=old}
}
window.RX_ART={palette,names,draw,size};
})();


