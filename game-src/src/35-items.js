
/* ===== 6b. ITEM MODELS + ARM SOLVER (shared by first-person and third-person) =====
   Items are built from boxes in "item space": the grip is the origin, the blade/limbs run along +Y,
   the flat side faces +/-Z and a bow shoots along -Z. vox() merges the boxes into one vertex-coloured mesh. */
function vox(list){const P=[],N=[],C=[],I=[];let n=0;const b=bxg(1,1,1),pa=b.attributes.position.array,na=b.attributes.normal.array,ia=b.index.array;
 for(const q of list){const cx=q[0],cy=q[1],cz=q[2],sx=q[3],sy=q[4],sz=q[5],col=q[6],rx=q[7]||0,r=(col>>16&255)/255,g=(col>>8&255)/255,bl=(col&255)/255,c=Math.cos(rx),s=Math.sin(rx);
  for(let i=0;i<pa.length;i+=3){let x=pa[i]*sx,y=pa[i+1]*sy,z=pa[i+2]*sz,nx=na[i],ny=na[i+1],nz=na[i+2];
   if(rx){const y2=y*c-z*s,z2=y*s+z*c;y=y2;z=z2;const a2=ny*c-nz*s,b2=ny*s+nz*c;ny=a2;nz=b2}
   P.push(x+cx,y+cy,z+cz);N.push(nx,ny,nz);const k=ny>.5?1.16:ny<-.5?.74:Math.abs(nx)>.5?.9:1;C.push(Math.min(1,r*k),Math.min(1,g*k),Math.min(1,bl*k))}
  for(const j of ia)I.push(j+n);n+=pa.length/3}
 const G=new T.BufferGeometry();G.setAttribute("position",new T.Float32BufferAttribute(P,3));G.setAttribute("normal",new T.Float32BufferAttribute(N,3));G.setAttribute("color",new T.Float32BufferAttribute(C,3));G.setIndex(I);return G}
const ITG={};
/* sword tiers: wood, stone, iron, diamond */
const SWT=[{b:0xa87a44,e:0xd2a56a,f:0x6c4724},{b:0x8f9399,e:0xc4c8ce,f:0x5d6166},{b:0xdfe3ea,e:0xffffff,f:0xa0a9b6},{b:0x3de6e6,e:0xc9ffff,f:0x1c9d9d}];
function swordGeo(t){t=cl(t|0,0,3);const k="s"+t;if(ITG[k])return ITG[k];const c=SWT[t],gold=0xd9a93a,gold2=0xa97d1c,B=[
 [0,-.18,0,.08,.06,.08,gold],[0,-.075,0,.05,.17,.05,0x5b3d22],[0,-.12,0,.058,.02,.058,0x33210f],[0,-.07,0,.058,.02,.058,0x33210f],[0,-.02,0,.058,.02,.058,0x33210f],
 [0,.035,0,.26,.05,.1,gold],[-.135,.04,0,.03,.08,.11,gold2],[.135,.04,0,.03,.08,.11,gold2],
 [0,.34,0,.09,.58,.034,c.b],[-.039,.34,0,.014,.58,.038,c.e],[.039,.34,0,.014,.58,.038,c.f],[0,.31,0,.022,.44,.04,c.f],
 [0,.66,0,.07,.06,.034,c.b],[0,.705,0,.045,.045,.034,c.b],[0,.74,0,.022,.04,.034,c.e]];
 return ITG[k]=vox(B)}
/* pickaxe: wooden pick, wooden pick (tier 1), iron, diamond */
const PKC=[0xa87a44,0xa87a44,0xdfe3ea,0x3de6e6];
function pickGeo(t){t=cl(t|0,0,3);const k="p"+t;if(ITG[k])return ITG[k];const h=PKC[t],hl=tint(h,1.18),hd=tint(h,.72),w=0x6b4a2a,B=[
 [0,.23,0,.05,.66,.05,w],[0,-.06,0,.07,.05,.07,0x4a3320],[0,.02,0,.055,.02,.055,0x33210f],[0,.1,0,.055,.02,.055,0x33210f],
 [0,.57,0,.5,.075,.075,h],[0,.612,0,.2,.04,.07,hl],[-.2,.535,0,.1,.09,.07,h],[.2,.535,0,.1,.09,.07,h],[-.245,.5,0,.07,.09,.07,hd],[.245,.5,0,.07,.09,.07,hd],[-.268,.455,0,.04,.08,.06,hd],[.268,.455,0,.04,.08,.06,hd]];
 return ITG[k]=vox(B)}
const ARG=()=>ITG.arrow||(ITG.arrow=vox([[0,0,-.29,.02,.02,.58,0x8a6a3c],[0,0,-.62,.052,.052,.07,0xaab0b8],[0,0,-.665,.026,.026,.04,0xdfe4ea],[0,0,-.04,.075,.012,.09,0xf2f2f2],[0,0,-.04,.012,.075,.09,0xff5a5a],[0,0,-.1,.075,.012,.07,0xf2f2f2],[0,0,-.1,.012,.075,.07,0xff5a5a]]));
const BOWL=.46;
function bowGeo(){if(ITG.bow)return ITG.bow;const wood=0x8a5a2b,wood2=0xb07a42,leather=0x3a2614,n=6,pt=u=>[.07+(BOWL-.07)*u,-.085+.17*u*u],B=[];
 for(const sg of[1,-1])for(let k=0;k<n;k++){const a=pt(k/n),b=pt((k+1)/n),dy=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dy,dz);B.push([0,sg*(a[0]+b[0])/2,(a[1]+b[1])/2,.042,len+.014,.036,k%2?wood:wood2,Math.atan2(dz,sg*dy)]);
  B.push([0,sg*(BOWL+.012),.088,.032,.03,.032,0xd9c7a0])}
 B.push([0,0,-.085,.06,.14,.066,wood],[0,0,-.085,.052,.115,.074,leather],[0,.09,-.085,.05,.02,.07,0xd9c7a0],[0,-.09,-.085,.05,.02,.07,0xd9c7a0]);
 return ITG.bow=vox(B)}
const STRM=new T.MeshBasicMaterial({color:0xf0ece0});
/* a bow with a string that follows the nock, plus a nocked arrow. set(nockZ,arrowVisible) */
function mkBow(){const g=new T.Group(),body=new T.Mesh(bowGeo(),gmat);body.castShadow=true;g.add(body);
 const s1=new T.Mesh(bxg(1,1,1),STRM),s2=new T.Mesh(bxg(1,1,1),STRM),ar=new T.Mesh(ARG(),gmat);g.add(s1,s2,ar);
 const tz=.088,ty=BOWL+.012,seg=(m,y,nz)=>{const dy=-y,dz=nz-tz,len=Math.hypot(dy,dz)||.01;m.position.set(0,y/2,(tz+nz)/2);m.scale.set(.011,.011,len);m.rotation.x=Math.atan2(-dy,dz)};
 const o={g,body,s1,s2,ar,nz:-1,set(nz,arrow){if(nz!==o.nz){o.nz=nz;seg(s1,ty,nz);seg(s2,-ty,nz);ar.position.set(0,.014,nz)}ar.visible=!!arrow}};o.set(tz,false);return o}
/* held consumables (first-person only): small voxel props */
const HOT={};
function heldOther(id,e){let m;
 if(id==="apple")m=new T.Mesh(vox([[0,0,0,.17,.15,.17,0xf2c230],[0,.0,0,.14,.17,.14,0xe8b422],[0,.098,0,.1,.03,.1,0xc99412],[0,.135,0,.022,.06,.022,0x5a3a1c],[.045,.15,.0,.08,.026,.05,0x3fae3f],[-.05,.02,.07,.04,.05,.02,0xfff2a8]]),gmat);
 else if(id==="fire")m=new T.Mesh(vox([[0,0,0,.2,.2,.2,0xff6a10],[0,0,0,.215,.12,.215,0xff9a2a],[0,0,0,.12,.215,.12,0xff8a1a],[0,0,0,.13,.13,.13,0xffe14a]]),new T.MeshLambertMaterial({vertexColors:true,emissive:0x7a2a00}));
 else if(id==="pearl"){m=new T.Mesh(SPG,new T.MeshBasicMaterial({color:0x7a2fd0}));m.scale.setScalar(.105);const gl=new T.Mesh(SPG,PMT.pearlG);gl.scale.setScalar(1.7);m.add(gl)}
 else if(id==="egg"){m=new T.Mesh(SPG,PMT.egg);m.scale.set(.09,.12,.09)}
 else if(id==="speed")m=new T.Mesh(vox([[0,-.02,0,.15,.15,.15,0x55ccff],[0,-.02,0,.16,.1,.16,0x8ee0ff],[0,.085,0,.06,.07,.06,0xcfeaff],[0,.135,0,.07,.035,.07,0x8a5a2b],[0,-.07,0,.11,.04,.11,0x2e9ed8]]),gmat);
 else if(id==="tnt"){if(!HOT.tnt)HOT.tnt=new T.MeshLambertMaterial({map:mkTx(spr("tnt",0))});m=new T.Mesh(bxg(1,1,1),HOT.tnt);m.scale.setScalar(.27)}
 else m=new T.Mesh(bxg(.16,.16,.16),gmat);
 return m}
/* ---- third-person held items: sword / pickaxe / block sit in the right hand, the bow assembly hangs off the torso ---- */
function setHeld(e){const rg=e.rig,ih=rg.ih;ih.clear();e.hk2=e.sw+"|"+e.pk+"|"+e.team;
 const mk=g=>{const m=new T.Mesh(g,gmat);m.castShadow=true;m.rotation.set(-1.2,Math.PI/2,0);m.position.set(0,.02,-.03);ih.add(m);return m};
 e.itS=mk(swordGeo(e.sw));e.itP=mk(pickGeo(e.pk));
 const b=new T.Mesh(bxg(1,1,1),TX["w"+e.team]);b.scale.setScalar(.3);b.position.set(0,-.04,-.17);ih.add(b);e.itB=b}
function ensureBow(e){if(e.itW)return e.itW;const b=mkBow();b.g.visible=false;b.g.rotation.order="YXZ";e.rig.body.add(b.g);return e.itW=b}
/* ---- two-bone arm solver: puts the wrist at Tg (shoulder S), elbow pushed toward `pole`. Works in the parent space of the shoulder
   pivot. Writes [shoulderX,shoulderY,elbowX,elbowY] for pivots that use Euler order YXZ with a limb hanging along -Y. ---- */
const _s1=new T.Vector3(),_s2=new T.Vector3(),_s3=new T.Vector3(),_s4=new T.Vector3(),_s5=new T.Vector3();
function solveArm(S,Tg,l1,l2,pole,out){
 const v=_s1.copy(Tg).sub(S);let d=v.length();if(d<1e-4){v.set(0,-1,0);d=1e-4}else v.multiplyScalar(1/d);
 d=cl(d,Math.abs(l1-l2)+.03,l1+l2-.003);
 const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
 const p=_s2.copy(pole);p.addScaledVector(v,-p.dot(v));if(p.lengthSq()<1e-6)p.set(0,0,1);p.normalize();
 const E=_s3.copy(S).addScaledVector(v,a).addScaledVector(p,h),u=_s4.copy(E).sub(S).multiplyScalar(1/l1),W=_s5.copy(S).addScaledVector(v,d),f=W.sub(E).multiplyScalar(1/l2);
 const al=Math.acos(cl(-u.y,-1,1)),be=Math.atan2(-u.x,-u.z),cb=Math.cos(be),sb=Math.sin(be),x1=f.x*cb-f.z*sb,z1=f.x*sb+f.z*cb,ca=Math.cos(al),sa=Math.sin(al),y2=f.y*ca+z1*sa,z2=-f.y*sa+z1*ca;
 out[0]=al;out[1]=be;out[2]=Math.acos(cl(-y2,-1,1));out[3]=Math.atan2(-x1,-z2);return out}
/* third-person bow stance: chest turns, left arm holds the bow out, right hand pulls the string to the cheek.
   e.bw = how far into the stance, e.dr = draw 0..1, e.rc = release recoil timer */
const _bg=new T.Vector3(),_bn=new T.Vector3(),_bd=new T.Vector3(),SHL=new T.Vector3(-.375,.75,0),SHR=new T.Vector3(.375,.75,0),PLR=new T.Vector3(.7,.35,.8),PLL=new T.Vector3(-.3,-1,.3),_ik=[0,0,0,0],_ik2=[0,0,0,0],ANC=new T.Vector3(.12,.93,-.09);
function bowPose(e,dt,rg,pt){
 const bw=e.bw,B=ensureBow(e),tw=-.62*bw,dr=e.dr||0,rc=e.rc>0?e.rc/.3:0;
 const dA=_bd.set(Math.sin(tw),0,-Math.cos(tw));_bg.copy(ANC).addScaledVector(dA,.58);
 const nz=.088+.5*dr+(rc>0?Math.sin(rc*40)*.03*rc:0);_bn.copy(_bg).addScaledVector(dA,-nz);
 solveArm(SHL,_bg,.4,.35,PLL,_ik);solveArm(SHR,_bn,.4,.35,PLR,_ik2);
 const L=lerp;pt.la.rotation.set(L(pt.la.rotation.x,_ik[0],bw),L(0,_ik[1],bw),L(pt.la.rotation.z,0,bw));pt.laE.rotation.set(L(pt.laE.rotation.x,_ik[2],bw),L(0,_ik[3],bw),0);
 pt.ra.rotation.set(L(pt.ra.rotation.x,_ik2[0],bw),L(0,_ik2[1],bw),L(pt.ra.rotation.z,0,bw));pt.raE.rotation.set(L(pt.raE.rotation.x,_ik2[2],bw),L(0,_ik2[3],bw),0);
 B.g.visible=bw>.06;B.g.position.copy(_bg);B.g.rotation.set(e.pitch*.75,-tw,0);B.set(nz,dr>.02&&!(rc>0));
 return tw}
