// JalanLah 3D scene v1. Uses three.js r170 (MIT licence).
import * as THREE from './three-r170.min.js';
const {BoxGeometry,Vector3}=THREE;

const _tempNormal = new Vector3();

function getUv( faceDirVector, normal, uvAxis, projectionAxis, radius, sideLength ) {

	const totArcLength = 2 * Math.PI * radius / 4;

	// length of the planes between the arcs on each axis
	const centerLength = Math.max( sideLength - 2 * radius, 0 );
	const halfArc = Math.PI / 4;

	// Get the vector projected onto the Y plane
	_tempNormal.copy( normal );
	_tempNormal[ projectionAxis ] = 0;
	_tempNormal.normalize();

	// total amount of UV space alloted to a single arc
	const arcUvRatio = 0.5 * totArcLength / ( totArcLength + centerLength );

	// the distance along one arc the point is at
	const arcAngleRatio = 1.0 - ( _tempNormal.angleTo( faceDirVector ) / halfArc );

	if ( Math.sign( _tempNormal[ uvAxis ] ) === 1 ) {

		return arcAngleRatio * arcUvRatio;

	} else {

		// total amount of UV space alloted to the plane between the arcs
		const lenUv = centerLength / ( totArcLength + centerLength );
		return lenUv + arcUvRatio + arcUvRatio * ( 1.0 - arcAngleRatio );

	}

}

class RoundedBoxGeometry extends BoxGeometry {

	constructor( width = 1, height = 1, depth = 1, segments = 2, radius = 0.1 ) {

		// ensure segments is odd so we have a plane connecting the rounded corners
		segments = segments * 2 + 1;

		// ensure radius isn't bigger than shortest side
		radius = Math.min( width / 2, height / 2, depth / 2, radius );

		super( 1, 1, 1, segments, segments, segments );

		// if we just have one segment we're the same as a regular box
		if ( segments === 1 ) return;

		const geometry2 = this.toNonIndexed();

		this.index = null;
		this.attributes.position = geometry2.attributes.position;
		this.attributes.normal = geometry2.attributes.normal;
		this.attributes.uv = geometry2.attributes.uv;

		//

		const position = new Vector3();
		const normal = new Vector3();

		const box = new Vector3( width, height, depth ).divideScalar( 2 ).subScalar( radius );

		const positions = this.attributes.position.array;
		const normals = this.attributes.normal.array;
		const uvs = this.attributes.uv.array;

		const faceTris = positions.length / 6;
		const faceDirVector = new Vector3();
		const halfSegmentSize = 0.5 / segments;

		for ( let i = 0, j = 0; i < positions.length; i += 3, j += 2 ) {

			position.fromArray( positions, i );
			normal.copy( position );
			normal.x -= Math.sign( normal.x ) * halfSegmentSize;
			normal.y -= Math.sign( normal.y ) * halfSegmentSize;
			normal.z -= Math.sign( normal.z ) * halfSegmentSize;
			normal.normalize();

			positions[ i + 0 ] = box.x * Math.sign( position.x ) + normal.x * radius;
			positions[ i + 1 ] = box.y * Math.sign( position.y ) + normal.y * radius;
			positions[ i + 2 ] = box.z * Math.sign( position.z ) + normal.z * radius;

			normals[ i + 0 ] = normal.x;
			normals[ i + 1 ] = normal.y;
			normals[ i + 2 ] = normal.z;

			const side = Math.floor( i / faceTris );

			switch ( side ) {

				case 0: // right

					// generate UVs along Z then Y
					faceDirVector.set( 1, 0, 0 );
					uvs[ j + 0 ] = getUv( faceDirVector, normal, 'z', 'y', radius, depth );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
					break;

				case 1: // left

					// generate UVs along Z then Y
					faceDirVector.set( - 1, 0, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'y', radius, depth );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
					break;

				case 2: // top

					// generate UVs along X then Z
					faceDirVector.set( 0, 1, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
					uvs[ j + 1 ] = getUv( faceDirVector, normal, 'z', 'x', radius, depth );
					break;

				case 3: // bottom

					// generate UVs along X then Z
					faceDirVector.set( 0, - 1, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'x', radius, depth );
					break;

				case 4: // front

					// generate UVs along X then Y
					faceDirVector.set( 0, 0, 1 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'y', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
					break;

				case 5: // back

					// generate UVs along X then Y
					faceDirVector.set( 0, 0, - 1 );
					uvs[ j + 0 ] = getUv( faceDirVector, normal, 'x', 'y', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
					break;

			}

		}

	}

}



// ---------------- JalanLah 3D bus scene ----------------
// create(canvas, opts) -> { update(data), depart(), dispose() }
// data: {bp, dir, cp, stopName, routes, queue:[{id,look,you}], extraQ, seats:[{id,look,you}], me, wx, lang, says:[...]}
const SPECIES=["cat","bear","rabbit","chick","frog","penguin"];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const io=t=>t<.5?2*t*t:1-(-2*t+2)**2/2,oc=t=>1-(1-t)**3,seg=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const back=t=>{const c=1.70158,c3=c+1;return 1+c3*(t-1)**3+c*(t-1)**2};
function rnd(seed){let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,2246822507)^Math.imul(s^s>>>13,3266489909),(s^=s>>>16)>>>0)/4294967296)}

export function create(cv,opts={}){
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:"low-power"});
  R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
  const S=new THREE.Scene(),CAM=new THREE.PerspectiveCamera(30,2.25,.1,500);
  const RM=matchMedia("(prefers-reduced-motion: reduce)");
  const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,metalness:0,...o});
  const mesh=(g,m,x=0,y=0,z=0,cast=true,recv=true)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=recv;return o};
  const box=(w,h,d,m,x,y,z,c,r)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,c,r);
  function canvasTex(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.userData.c=c;t.userData.draw=draw;draw(c.getContext("2d"),w,h);return t}
  function redraw(t,draw){const c=t.userData.c,g=c.getContext("2d");g.clearRect(0,0,c.width,c.height);(draw||t.userData.draw)(g,c.width,c.height);t.needsUpdate=true}
  const FONT="Inter,Arial,sans-serif";

  // ---------- sky + light (follows the weather) ----------
  const SKY={fair:["#5fa8e6","#bfe0f5","#f3efe2"],night:["#141a3a","#2b3566","#4a4a66"],cloudy:["#9fb0c2","#cfd8e2","#e6e8ea"],
             rain:["#7b8a9c","#aab6c4","#cfd5dc"],thunder:["#59636f","#8c96a3","#b9bec4"],haze:["#d7c7a3","#e6dcc4","#efe8d8"]};
  let wx="fair";
  const skyT=canvasTex(4,256,(g,w,h)=>{const c=SKY[wx]||SKY.fair,gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,c[0]);gr.addColorStop(.55,c[1]);gr.addColorStop(1,c[2]);g.fillStyle=gr;g.fillRect(0,0,w,h)});
  S.background=skyT;S.fog=new THREE.Fog(0xd4e6f1,40,150);
  const HEMI=new THREE.HemisphereLight(0xdcefff,0x8a7a5a,1.1);S.add(HEMI);
  const SUN=new THREE.DirectionalLight(0xfff1d6,2.6);SUN.castShadow=true;SUN.shadow.mapSize.set(1024,1024);
  Object.assign(SUN.shadow.camera,{left:-16,right:16,top:12,bottom:-12,near:1,far:80});SUN.shadow.bias=-.0004;SUN.shadow.normalBias=.03;S.add(SUN,SUN.target);
  const LAMPMAT=new THREE.MeshStandardMaterial({color:0xfff6d8,emissive:0xfff2c0,emissiveIntensity:.4});

  // ---------- ground, roads ----------
  const ROAD=M(0x4a4f57,{roughness:.9}),PAVE=M(0xd9d2c3,{roughness:.95}),KERB=M(0xffc400,{roughness:.6}),GRASS=M(0x79b35b,{roughness:1}),CONC=M(0xc9c6bf,{roughness:.9});
  S.add(box(300,.3,6,ROAD,70,-.15,-1));
  for(let x=-40;x<30;x+=5)S.add(box(2.2,.02,.18,M(0xf4f4f0),x,.01,-1,false,true));
  for(let x=120;x<175;x+=5)S.add(box(2.2,.02,.18,M(0xf4f4f0),x,.01,-1,false,true));
  S.add(box(75,.6,60,GRASS,-12.5,-.6,-10,false,true));S.add(box(70,.6,60,GRASS,158,-.6,-10,false,true));
  S.add(box(40,.25,4,PAVE,2,.12,4));S.add(box(40,.25,4,PAVE,150,.12,4));
  S.add(box(40,.12,.22,KERB,2,.27,2.05,false));S.add(box(40,.12,.22,KERB,150,.27,2.05,false));
  // causeway: deck + barriers; moving parts (dashes, lamps) scroll while you ride
  S.add(box(98,1.6,10,CONC,74,-.95,0,false,true));for(const z of[-4.6,3.2])S.add(box(98,.8,.35,CONC,74,.4,z));
  const DASHES=new THREE.Group();S.add(DASHES);for(let x=0;x<100;x+=5)DASHES.add(box(2.2,.02,.18,M(0xf4f4f0),x,.01,-1,false,true));
  const LAMPS=new THREE.Group();S.add(LAMPS);
  for(let x=0;x<99;x+=9){const g=new THREE.Group();g.position.x=x;const pm=M(0x9aa3ad,{metalness:.5,roughness:.4});
    g.add(box(.18,5,.18,pm,0,2.5,3.2));g.add(box(1.4,.12,.3,pm,-.6,5,3.2));g.add(box(.5,.12,.32,LAMPMAT,-1.1,4.93,3.2,false));LAMPS.add(g)}
  const WG=new THREE.PlaneGeometry(360,200,90,45);WG.rotateX(-Math.PI/2);
  const WATER=mesh(WG,new THREE.MeshStandardMaterial({color:0x2f7fa3,roughness:.18,metalness:.25}),75,-1.2,-40,false,true);S.add(WATER);
  const WP=WG.attributes.position,W0=WP.array.slice();
  const tr=rnd(7);
  function tree(x,z,s=1){const g=new THREE.Group();g.add(mesh(new THREE.CylinderGeometry(.15*s,.22*s,1.6*s,8),M(0x7a5a3c),0,.8*s,0));
    g.add(mesh(new THREE.IcosahedronGeometry(1.2*s,1),M(0x4f9a45,{flatShading:true}),0,2.2*s,0));g.position.set(x,0,z);S.add(g)}
  for(let i=0;i<22;i++){tree(-45+tr()*68,-6-tr()*18,.8+tr()*.6);tree(128+tr()*55,-6-tr()*18,.8+tr()*.6)}
  for(let x=-14;x<20;x+=6)tree(x+tr()*2,-5.5,.9);for(let x=136;x<170;x+=6)tree(x+tr()*2,-5.5,.9);
  const winTex=canvasTex(64,128,(g,w,h)=>{g.fillStyle="#f2efe8";g.fillRect(0,0,w,h);g.fillStyle="#7f98ad";for(let y=6;y<h;y+=12)for(let x=6;x<w;x+=14)g.fillRect(x,y,8,6)});
  winTex.wrapS=winTex.wrapT=THREE.RepeatWrapping;
  const br=rnd(11),BLD=[];
  function bldg(x,z,w,h,d,tint){const t=winTex.clone();t.needsUpdate=true;t.repeat.set(w/4,h/6);
    const m=new THREE.MeshStandardMaterial({map:t,color:tint,roughness:.85,emissive:0xffd98a,emissiveIntensity:0,emissiveMap:t});BLD.push(m);S.add(box(w,h,d,m,x,h/2,z,true,false))}
  for(let i=0;i<9;i++)bldg(-40+i*7.5,-32-br()*10,5,10+br()*14,5,0xffffff);
  for(let i=0;i<11;i++)bldg(122+i*8,-36-br()*14,5+br()*3,12+br()*30,5,i%3?0xe8eef5:0xf5e6d6);

  // ---------- bus stop ----------
  const stop=new THREE.Group();S.add(stop);stop.position.set(2.9,.25,4.7);
  const SH=M(0x2f6f5a,{roughness:.5});
  for(const x of[-2.3,2.3])for(const z of[-.9,.9])stop.add(box(.12,2.9,.12,SH,x,1.45,z));
  stop.add(box(5.2,.14,2.3,SH,0,2.95,0));
  stop.add(box(4.4,1.9,.05,new THREE.MeshStandardMaterial({color:0xcfe8f2,transparent:true,opacity:.3,roughness:.1,depthWrite:false}),0,1.4,.95,false));
  stop.add(box(3,.12,.6,M(0x8b6a4a),0,.75,.55));
  let signTxt=["",""];
  const signT=canvasTex(512,200,(g,w,h)=>{g.fillStyle="#141414";g.beginPath();g.roundRect(0,0,w,h,26);g.fill();g.textAlign="center";
    g.fillStyle="#fff";g.font=`700 72px ${FONT}`;g.fillText(signTxt[0],w/2,88,w-36);g.fillStyle="#ffc400";g.font=`700 50px ${FONT}`;g.fillText(signTxt[1],w/2,160,w-36)});
  stop.add(mesh(new THREE.PlaneGeometry(2.6,1.02),new THREE.MeshBasicMaterial({map:signT,transparent:true,toneMapped:false}),-1.0,3.62,.95,false,false));

  // ---------- checkpoint + plaza ----------
  const CIQX=131;
  const canopy=new THREE.Group();S.add(canopy);canopy.position.set(CIQX,0,0);
  const WHITE=M(0xf3f3f1,{roughness:.5});
  for(const x of[-6,6])for(const z of[-4.6,3.2])canopy.add(box(.5,6.5,.5,WHITE,x,3.25,z));
  canopy.add(mesh(new RoundedBoxGeometry(14,.7,9.5,3,.3),WHITE,0,6.7,-.7));
  let ciqTxt="",welTxt=["",""];
  const ciqT=canvasTex(1024,128,(g,w,h)=>{g.fillStyle="#0d3b66";g.fillRect(0,0,w,h);g.fillStyle="#fff";g.font=`800 64px ${FONT}`;g.textAlign="center";g.fillText(ciqTxt,w/2,88,w-40)});
  canopy.add(mesh(new THREE.PlaneGeometry(13,1.6),new THREE.MeshBasicMaterial({map:ciqT,toneMapped:false}),0,5.6,4.1,false,false));
  canopy.add(box(1.8,2.4,1.6,M(0xe6e1d6),-1.2,1.2,-3.5));canopy.add(box(2,.15,1.8,M(0x0d3b66),-1.2,2.5,-3.5));
  const arm=new THREE.Group();arm.position.set(1.4,1.2,2.4);canopy.add(arm);arm.add(box(.16,.16,4.6,M(0xe23b3b),0,0,-2.3));
  for(let i=0;i<5;i++)arm.add(box(.17,.17,.45,M(0xffffff),0,0,-.5-i*.95,false));canopy.add(box(.3,1.3,.3,M(0x333333),1.4,.65,2.4));
  const welT=canvasTex(512,180,(g,w,h)=>{g.fillStyle="#0f9d58";g.beginPath();g.roundRect(0,0,w,h,26);g.fill();g.fillStyle="#fff";g.textAlign="center";
    g.font=`800 62px ${FONT}`;g.fillText(welTxt[0],w/2,80,w-30);g.font=`600 44px ${FONT}`;g.fillText(welTxt[1],w/2,144,w-30)});
  S.add(mesh(new THREE.PlaneGeometry(3.6,1.27),new THREE.MeshBasicMaterial({map:welT,transparent:true,toneMapped:false}),157.5,3.4,3.2,false,false));
  S.add(box(.12,3,.12,M(0x333333),157.5,1.5,3.1));

  // ---------- bus ----------
  const bus=new THREE.Group();S.add(bus);
  const BL=9.2,BW=2.7,BODY=M(0x3f63d8,{roughness:.35,metalness:.15});
  bus.add(mesh(new RoundedBoxGeometry(BL,1.55,BW,4,.3),BODY,0,1.3,0));
  bus.add(mesh(new RoundedBoxGeometry(BL,.5,BW,4,.22),BODY,0,3.2,0));
  bus.add(box(.35,1.2,BW-.02,BODY,-BL/2+.18,2.5,0));
  bus.add(box(BL-.6,.05,BW-.3,M(0x56607a),0,2.08,0,false));
  for(const z of[-1,1])bus.add(box(BL-1.4,.55,.08,M(0x8f2f3f),-.4,2.15,z*.55,false));
  const GLASS=new THREE.MeshPhysicalMaterial({color:0xbfe3f5,roughness:.05,metalness:0,transparent:true,opacity:.18,clearcoat:1,depthWrite:false});
  bus.add(box(8.4,1.1,.03,GLASS,-.2,2.5,BW/2-.03,false));bus.add(box(8.4,1.1,.03,GLASS,-.2,2.5,-BW/2+.03,false));bus.add(box(.04,1.2,2.4,GLASS,BL/2-.05,2.5,0,false));
  for(const x of[-3.1,-1.3,.5,2.3,4.4])for(const z of[-1,1])bus.add(box(.14,1.2,.1,BODY,x,2.5,z*(BW/2-.05),false));
  let busTxt="JALANLAH RIDERS";const strT=canvasTex(1024,64,(g,w,h)=>{g.fillStyle="#ffc400";g.fillRect(0,0,w,h);g.fillStyle="#111";g.font=`800 40px ${FONT}`;g.textAlign="center";g.fillText(busTxt,w/2,46,w-30)});
  bus.add(mesh(new THREE.PlaneGeometry(8.6,.42),new THREE.MeshStandardMaterial({map:strT,roughness:.5}),0,1.6,BW/2+.02,false,false));
  const door=box(1.1,2.1,.05,new THREE.MeshStandardMaterial({color:0x22324a,transparent:true,opacity:.75,roughness:.1}),3.45,1.65,BW/2+.03,false);bus.add(door);
  const HEAD=new THREE.MeshStandardMaterial({color:0xfff7d6,emissive:0xfff0b0,emissiveIntensity:.9});
  for(const z of[-1,1])bus.add(box(.06,.32,.5,HEAD,BL/2+.02,1.05,z*.85,false));
  const wheels=[];for(const x of[-2.9,2.9])for(const z of[-1,1]){const w=new THREE.Group();w.position.set(x,.55,z*(BW/2-.05));
    const ty=mesh(new THREE.CylinderGeometry(.55,.55,.42,24),M(0x1b1b1b,{roughness:.9}));ty.rotation.x=Math.PI/2;w.add(ty);
    const hb=mesh(new THREE.CylinderGeometry(.27,.27,.44,12),M(0xb8bec6,{metalness:.7,roughness:.3}));hb.rotation.x=Math.PI/2;w.add(hb);
    w.add(box(.42,.08,.45,M(0x777777),0,0,0,false));bus.add(w);wheels.push(w)}
  const SEATS=[[-2.9,.5],[-1.1,.5],[.7,.5],[2.5,.5],[-2.0,-.5],[-.2,-.5],[1.6,-.5],[-3.6,-.5]];
  const DOOR=3.45;

  // ---------- characters ----------
  const geo={};const G=(k,f)=>geo[k]||(geo[k]=f());
  const matC={};const MC=(c,o)=>{const k=c+JSON.stringify(o||{});return matC[k]||(matC[k]=M(c,o))};
  function animal(look,you){
    const kind=SPECIES[look.sp]||"cat",fur=look.fur||"#f4b26b",g=new THREE.Group(),skin=MC(fur,{roughness:.6});
    const legs=[];for(const x of[-.16,.16]){const l=mesh(G("leg",()=>new THREE.CapsuleGeometry(.11,.22,4,8)),MC("#2a2f3a"),x,.22,0);g.add(l);legs.push(l)}
    g.add(mesh(G("torso",()=>new THREE.CapsuleGeometry(.3,.28,6,14)),MC(you?"#ffc400":look.shirt||"#4d96ff",{roughness:.6}),0,.68,0));
    for(const x of[-.36,.36])g.add(mesh(G("arm",()=>new THREE.CapsuleGeometry(.08,.22,4,8)),skin,x,.68,0));
    const head=new THREE.Group();head.position.y=1.32;g.add(head);
    head.add(mesh(G("head",()=>new THREE.SphereGeometry(.42,22,16)),skin));
    const eyes=new THREE.Group();head.add(eyes);
    const eye=(x,y,z,s=1)=>{const e=new THREE.Group();e.position.set(x,y,z);e.add(mesh(G("eyeb",()=>new THREE.SphereGeometry(.075,12,10)),MC("#15151a",{roughness:.15}),0,0,0,false));
      e.add(mesh(G("eyew",()=>new THREE.SphereGeometry(.025,8,6)),MC("#ffffff",{roughness:.2}),.02,.03,.06,false));e.scale.setScalar(s);eyes.add(e)};
    const sph=(r,c,x,y,z,sx=1,sy=1,sz=1)=>{const m=mesh(G("s"+r,()=>new THREE.SphereGeometry(r,14,10)),MC(c),x,y,z,false);m.scale.set(sx,sy,sz);head.add(m);return m};
    if(kind==="frog"){for(const x of[-.2,.2]){head.add(mesh(G("fe",()=>new THREE.SphereGeometry(.17,16,12)),skin,x,.33,.12));eye(x,.36,.27,1.1)}
      const sm=mesh(G("smile",()=>new THREE.TorusGeometry(.13,.02,6,16,Math.PI)),MC("#2f6b2a"),0,-.05,.4,false);sm.rotation.z=Math.PI;head.add(sm)}
    else{
      if(kind==="penguin")sph(.3,"#ffffff",0,-.04,.2,1,.9,.75);
      eye(-.15,.06,.36);eye(.15,.06,.36);
      if(kind==="chick"||kind==="penguin"){const bk=mesh(G("beak",()=>new THREE.ConeGeometry(.07,.16,8)),MC("#ff9f1c"),0,-.06,.44,false);bk.rotation.x=Math.PI/2;head.add(bk)}
      else sph(.06,kind==="bear"?"#3b2a20":"#ff8aa0",0,-.05,.41);
      if(kind==="bear")sph(.13,"#f3e3cf",0,-.1,.34,1,.75,.6);
      if(kind==="cat")for(const x of[-1,1]){const e=mesh(G("catear",()=>new THREE.ConeGeometry(.13,.28,4)),skin,x*.24,.38,0);e.rotation.z=-x*.35;head.add(e)}
      if(kind==="bear")for(const x of[-1,1])head.add(mesh(G("bearear",()=>new THREE.SphereGeometry(.13,12,10)),skin,x*.3,.33,0));
      if(kind==="rabbit")for(const x of[-1,1]){const e=mesh(G("rabear",()=>new THREE.CapsuleGeometry(.08,.42,4,10)),skin,x*.13,.6,0);e.rotation.z=-x*.12;head.add(e)}
      if(kind==="chick"){const tf=mesh(G("tuft",()=>new THREE.ConeGeometry(.06,.2,6)),MC("#f2b705"),0,.47,0,false);head.add(tf)}
    }
    for(const x of[-.25,.25])sph(.06,"#ff9aa8",x,-.08,.35);
    if(look.acc===1&&kind!=="rabbit"&&kind!=="frog"){const cp=mesh(G("cap",()=>new THREE.SphereGeometry(.44,18,10,0,Math.PI*2,0,Math.PI/2.4)),MC(look.cap||"#ff6b6b"),0,.08,0,false);head.add(cp);
      const brim=mesh(G("brim",()=>new THREE.CylinderGeometry(.26,.26,.04,16)),MC(look.cap||"#ff6b6b"),0,.17,.36,false);brim.scale.set(1,1,.8);head.add(brim)}
    if(look.acc===2){for(const s of[-1,1]){const b=mesh(G("bow",()=>new THREE.ConeGeometry(.08,.16,8)),MC(look.cap||"#ff8fab"),-.3+s*.08,.32,.12,false);b.rotation.z=s*Math.PI/2;head.add(b)}}
    g.userData={legs,head,eyes,kind};return g}
  function tagSprite(text,bg,fg){const t=canvasTex(192,80,(g,w,h)=>{g.fillStyle=bg;g.beginPath();g.roundRect(4,4,w-8,h-8,24);g.fill();g.fillStyle=fg;g.font=`800 42px ${FONT}`;g.textAlign="center";g.fillText(text,w/2,55,w-20)});
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,toneMapped:false}));s.scale.set(.95,.4,1);s.renderOrder=9;return s}
  const ring=mesh(new THREE.TorusGeometry(.45,.06,8,32),new THREE.MeshStandardMaterial({color:0xffc400,emissive:0xffb300,emissiveIntensity:.6}),0,.3,0,false,false);ring.rotation.x=Math.PI/2;S.add(ring);
  let youTag=tagSprite("YOU","#161616","#ffc400");S.add(youTag);
  let moreTag=null;
  // speech bubble
  let bubbleTxt="";const bubT=canvasTex(320,96,(g,w,h)=>{if(!bubbleTxt)return;g.font=`600 34px ${FONT}`;const tw=Math.min(w-16,g.measureText(bubbleTxt).width+40);
    g.fillStyle="#fff";g.strokeStyle="rgba(0,0,0,.15)";g.lineWidth=3;g.beginPath();g.roundRect((w-tw)/2,6,tw,62,30);g.fill();g.stroke();
    g.beginPath();g.moveTo(w/2-10,66);g.lineTo(w/2,84);g.lineTo(w/2+10,66);g.fill();g.fillStyle="#161616";g.textAlign="center";g.fillText(bubbleTxt,w/2,49,w-30)});
  const bubble=new THREE.Sprite(new THREE.SpriteMaterial({map:bubT,depthTest:false,toneMapped:false,transparent:true}));bubble.scale.set(1.9,.57,1);bubble.renderOrder=10;bubble.visible=false;S.add(bubble);
  let bub={who:null,t0:-99};

  // ---------- rain ----------
  const RN=500,rg=new THREE.BufferGeometry(),rp=new Float32Array(RN*6),rs=[];const rr=rnd(5);
  for(let i=0;i<RN;i++)rs.push([rr()*34-17,rr()*14,rr()*16-9,10+rr()*8]);
  rg.setAttribute("position",new THREE.BufferAttribute(rp,3));
  const RAIN=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xc8d6e6,transparent:true,opacity:.55}));RAIN.frustumCulled=false;RAIN.visible=false;S.add(RAIN);

  // ---------- confetti ----------
  const CONF=[],cr=rnd(99),CC=[0xffc400,0x0f9d58,0x3f63d8,0xf05d8c,0xffffff];
  for(let i=0;i<70;i++){const p=mesh(new THREE.PlaneGeometry(.14,.22),new THREE.MeshBasicMaterial({color:CC[i%5],side:THREE.DoubleSide}),0,0,0,false,false);
    p.userData={x:cr()*9-2,z:2+cr()*4,vy:4+cr()*5,vx:(cr()-.5)*3,sp:cr()*10,d:cr()*.5};p.visible=false;S.add(p);CONF.push(p)}

  // ---------- state ----------
  const QX=k=>8.9-k*1.15,QZ=4.35;          // queue spots, front first
  const BUS_STOP=7.6,BUS_RIDE=66,BUS_CIQ=CIQX-3.9,BUS_END=146;
  let D=null,people=new Map(),mode="stop",modeT=0,anim=null,dist=0,clock=0,last=performance.now(),raf=0,visible=true,dirty=true;
  function texts(){
    const toMY=D.dir==="sg2my",tu=D.cp==="tuas";
    signTxt=[D.stopName||"",D.routes||""];redraw(signT);
    ciqTxt=toMY?(tu?"KOMPLEKS SULTAN ABU BAKAR · 2ND LINK":"JB CIQ · BANGUNAN SULTAN ISKANDAR"):(tu?"TUAS CHECKPOINT":"WOODLANDS CHECKPOINT");redraw(ciqT);
    welTxt=toMY?["Selamat Datang","Welcome to Johor"]:["Welcome to","Singapore"];redraw(welT)}
  function setWx(w){w=SKY[w]?w:"fair";if(w===wx)return;wx=w;redraw(skyT);
    const night=w==="night",dim={fair:1,night:.35,cloudy:.75,rain:.6,thunder:.45,haze:.8}[w];
    HEMI.intensity=1.1*dim+.25;SUN.intensity=2.6*dim;SUN.color.set(night?0x9fb3ff:0xfff1d6);
    S.fog.color.set(new THREE.Color(SKY[w][2]));LAMPMAT.emissiveIntensity=night?2.2:.4;HEAD.emissiveIntensity=night?2:.9;
    BLD.forEach(m=>m.emissiveIntensity=night?.55:0);RAIN.visible=w==="rain"||w==="thunder";dirty=true}

  // characters are kept by id so newcomers can pop in and others stay put
  function sync(){
    const want=new Map();
    if(D.view!=="ride")D.queue.forEach((p,k)=>want.set(p.id,{...p,where:"q",k}));
    D.seats.forEach((p,k)=>want.set(p.id,{...p,where:"b",k}));
    for(const [id,o] of people)if(!want.has(id)){o.leave=clock;o.gone=true}
    for(const [id,w] of want){let o=people.get(id);
      if(!o||o.gone&&o.obj.parent===null){const obj=animal(w.look,w.you);S.add(obj);o={obj,born:clock};people.set(id,o)}
      o.gone=false;o.leave=null;
      if(o.where&&o.where!==w.where&&w.you&&w.where==="b"&&o.where==="q"){o.walk={t0:clock,from:o.obj.position.clone()}}
      Object.assign(o,{where:w.where,k:w.k,you:w.you,phase:(hash(id)%100)/10})}
    if(moreTag){S.remove(moreTag);moreTag=null}
    if(D.view!=="ride"&&D.extraQ>0){moreTag=tagSprite("+"+D.extraQ,"#161616","#ffffff");moreTag.scale.set(.8,.34,1);S.add(moreTag);moreTag.position.set(QX(D.queue.length)+.2,1.2,QZ)}
    dirty=true}
  function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}

  function place(o,t,bx,riding){
    const a=o.obj,{legs,head,eyes}=a.userData;a.rotation.set(0,0,0);head.rotation.set(0,0,0);legs.forEach(l=>{l.rotation.x=0;l.visible=true});
    let s=1;const age=t-o.born;if(age<.5)s=Math.max(.01,back(seg(age,0,.5)));
    if(o.gone){const k=seg(t-o.leave,0,.35);s=1-k;if(k>=1){S.remove(a);people.delete([...people].find(e=>e[1]===o)[0]);return}}
    const blink=(Math.sin(t*.9+o.phase*3)>.985)?.15:1;eyes.scale.y=blink;
    if(o.where==="q"){const x=QX(o.k);a.position.set(x,.25,QZ);a.rotation.y=-.45;
      if(!RM.matches){a.position.y+=Math.abs(Math.sin(t*2.2+o.phase))*.05;head.rotation.z=Math.sin(t*1.3+o.phase*2)*.08;head.rotation.y=Math.sin(t*.4+o.phase)*.35}}
    else{const [sx,sz]=SEATS[o.k%SEATS.length];
      if(o.walk&&t-o.walk.t0<1.1){const k=seg(t-o.walk.t0,0,1.1),dx=bus.position.x+DOOR;
        a.position.set(lerp(o.walk.from.x,dx,k),.25+k*.3,lerp(o.walk.from.z,1.7,k));a.rotation.y=Math.PI/2*.4;
        legs[0].rotation.x=Math.sin(t*14)*.6;legs[1].rotation.x=-Math.sin(t*14)*.6}
      else{o.walk=null;a.position.set(bx+sx,1.22+(riding&&!RM.matches?Math.abs(Math.sin(t*7+o.phase))*.025:0),bus.position.z+sz);a.rotation.y=Math.PI/2*.35;legs.forEach(l=>l.visible=false);
        if(!RM.matches)head.rotation.z=Math.sin(t*1.5+o.phase*2)*.06}}
    a.scale.setScalar(s*(o.where==="b"&&!o.walk?.95:1))}

  function frame(t){
    const D0=D;if(!D0)return;
    // bus position by mode
    let bx=BUS_STOP,riding=false,camMode="stop";
    if(mode==="board"){const k=io(seg(t-modeT,1.1,3.4));bx=lerp(BUS_STOP,BUS_RIDE,k);riding=k>0&&k<1;camMode=k<.02?"stop":"follow";if(t-modeT>3.4){mode="ride";modeT=t}}
    if(mode==="ride"){bx=BUS_RIDE;riding=!RM.matches;camMode="ride";if(riding)dist+=(t-(frame.lt||t))*14}
    if(mode==="arrive"){const e=t-modeT;
      if(e<3)bx=lerp(BUS_RIDE,BUS_CIQ,io(seg(e,0,3)));else if(e<4.4)bx=BUS_CIQ;else bx=lerp(BUS_CIQ,BUS_END,io(seg(e,4.4,6)));
      riding=e<3||(e>4.4&&e<6);camMode="follow";if(e>11){mode=D.me==="bus"?"ride":"stop";modeT=t;D.view=mode==="ride"?"ride":"stop";sync()}}
    frame.lt=t;
    bus.position.set(bx,0,-.2);
    const spin=(mode==="ride"?dist:bx);wheels.forEach(w=>w.rotation.z=-spin/.55);
    bus.position.y=riding?Math.sin(t*9)*.015:0;
    // scrolling causeway parts while riding (bus stays, world moves)
    DASHES.position.x=26-(mode==="ride"?dist%5:0);LAMPS.position.x=26-(mode==="ride"?dist%9:0);
    // arrival: barrier, getting off, confetti
    const e=mode==="arrive"?t-modeT:-1;
    arm.rotation.x=-lerp(0,1.35,oc(seg(e,3.2,4.1)))*(e<9?1:1-seg(e,9,10));
    const open=mode==="stop"||(mode==="board"&&t-modeT<1.1)||(e>6.1&&e<9);door.position.x=DOOR-(open?.85:0);
    for(const [id,o] of people){
      if(e>6.2&&o.where==="b"){const k0=6.2+o.k*.35,k=seg(e,k0,k0+.8),a=o.obj,{legs,head}=a.userData;
        if(e<k0){place(o,t,bx,false);continue}
        legs.forEach(l=>l.visible=true);a.scale.setScalar(1);const tx=BUS_END+4.2+o.k*1.25,tz=3.5+(o.k%2)*1.2;
        if(k<1){a.position.set(lerp(bx+DOOR,tx,k),.25+Math.sin(k*Math.PI)*.4,lerp(1.6,tz,k));a.rotation.y=.6;legs[0].rotation.x=Math.sin(t*14)*.6;legs[1].rotation.x=-Math.sin(t*14)*.6}
        else{a.position.set(tx,.25,tz);a.rotation.y=.25;const j=Math.max(0,Math.sin((e-k0)*7+o.k));a.position.y+=j*.5;head.rotation.z=Math.sin(t*5+o.k)*.12}
        continue}
      place(o,t,bx,riding)}
    CONF.forEach(p=>{const u=p.userData,dt=e-9-u.d;p.visible=e>0&&dt>0&&dt<2.4;if(!p.visible)return;
      p.position.set(BUS_END+5+u.x+u.vx*dt,Math.max(.3,.4+u.vy*dt-2.7*dt*dt),u.z);p.rotation.set(u.sp*dt,u.sp*dt*.7,0)});
    // YOU markers
    const me=[...people.values()].find(o=>o.you&&!o.gone);
    youTag.visible=!!me;ring.visible=!!me&&(me.where==="q"||e>6.2);
    if(me){const p=me.obj.position;ring.position.set(p.x,.3,p.z);youTag.position.set(p.x,p.y+(me.where==="b"&&!me.walk&&e<6.2?2.25:2.3),p.z+(me.where==="b"&&!me.walk&&e<6.2?1:0))}
    // bubble
    if(bubble.visible){const o=bub.who;if(!o||o.gone||t-bub.t0>2.6||o.where!=="q")bubble.visible=false;else bubble.position.set(o.obj.position.x,o.obj.position.y+2.35,o.obj.position.z)}
    // water + rain
    if(!RM.matches||dirty){const off=mode==="ride"?dist:0;
      for(let i=0;i<WP.count;i++){const x=W0[i*3]+off,z=W0[i*3+2];WP.array[i*3+1]=Math.sin(x*.35+t*1.6)*.12+Math.sin(z*.5-t*1.2)*.1}
      WP.needsUpdate=true;WG.computeVertexNormals()}
    if(RAIN.visible){const st=wx==="thunder",cxp=CAM.position.x;
      for(let i=0;i<RN;i++){const r=rs[i],y=((r[1]-t*r[3]*(st?1.3:1))%14+14)%14,x=cxp+r[0]+(st?-.25:-.12)*y;
        rp.set([x,y,r[2],x+(st?.12:.06),y+.55,r[2]],i*6)}rg.attributes.position.needsUpdate=true}
    // camera
    let cx,cy,cz,lx,ly;
    if(camMode==="stop"){cx=5.9;cy=5.4;cz=16.5;lx=5.9;ly=1.6}
    else if(camMode==="ride"){cx=BUS_RIDE-1.5;cy=5.6;cz=17;lx=BUS_RIDE+.5;ly=1.7}
    else{const cw=seg(bx,BUS_STOP+6,BUS_STOP+30)*(1-seg(bx,BUS_CIQ-26,BUS_CIQ-4)),ciq=seg(bx,BUS_CIQ-20,BUS_CIQ-2),end=mode==="arrive"?seg(t-modeT,4.4,6.5):0;
      const fx=Math.max(5.9,bx-1.7)+end*5;cx=fx-cw*1.5-ciq*.5;cy=5.4+ciq*.6;cz=16.5+ciq*1.5;lx=fx+cw*.5+ciq*1.5;ly=1.6+ciq*.6}
    CAM.position.set(cx,cy,cz);CAM.lookAt(lx,ly,0);
    SUN.position.set(lx-16,28,20);SUN.target.position.set(lx,0,0);
    R.render(S,CAM);dirty=false}

  function loop(){raf=requestAnimationFrame(loop);const now=performance.now();if(now-last<33)return;last=now;clock=now/1000;
    if(!visible||document.hidden)return;
    // a speech bubble from someone waiting every few seconds
    if(D&&!RM.matches&&D.says&&D.says.length&&clock-bub.t0>4.2){const qs=[...people.values()].filter(o=>o.where==="q"&&!o.you&&!o.gone);
      if(qs.length>=2){bub.who=qs[Math.floor(Math.random()*qs.length)];bub.t0=clock;bubbleTxt=D.says[Math.floor(Math.random()*D.says.length)];redraw(bubT);bubble.visible=true}else bub.t0=clock}
    frame(clock)}
  function size(){const w=cv.clientWidth||360,h=cv.clientHeight||160;R.setSize(w,h,false);CAM.aspect=w/h;CAM.fov=w/h<1.9?36:30;CAM.updateProjectionMatrix();dirty=true}
  const ro=new ResizeObserver(()=>{size();if(RM.matches)frame(clock)});ro.observe(cv);
  const vo=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible&&D){clock=performance.now()/1000;frame(clock)}});vo.observe(cv);
  size();
  if(!RM.matches)raf=requestAnimationFrame(loop);

  const K={};
  return{
    update(d){const prevMe=D&&D.me,prevBp=D&&D.bp;D=d;clock=performance.now()/1000;
      const tk=[d.bp,d.dir,d.cp,d.stopName,d.routes].join("|");if(tk!==K.tk){K.tk=tk;texts()}
      setWx(d.wx);
      if(d.youTxt&&d.youTxt!==K.yt){K.yt=d.youTxt;S.remove(youTag);youTag=tagSprite(d.youTxt,"#161616","#ffc400");S.add(youTag)}
      if(d.busTxt&&d.busTxt!==K.bt){K.bt=d.busTxt;busTxt=d.busTxt;redraw(strT)}
      if(mode==="arrive"){d.view="ride";return}   // finish the arrival first; the new state is applied after it
      // your own state decides where the camera is
      if(mode!=="arrive"){
        if(d.me==="bus"&&prevMe==="queue"&&prevBp===d.bp&&!RM.matches){mode="board";modeT=clock}
        else if(d.me==="bus"&&mode!=="board"){mode="ride";modeT=clock}
        else if(d.me!=="bus"&&(mode==="ride"||mode==="board")){mode="stop";modeT=clock}}
      d.view=mode==="ride"?"ride":"stop";sync();if(RM.matches)frame(clock)},
    depart(){if(RM.matches||!D)return;if(mode!=="ride"&&mode!=="board"){mode="ride"}mode="arrive";modeT=performance.now()/1000;
      // keep the riders on board for the arrival
      for(const o of people.values())if(o.where==="b")o.gone=false},
    busy(){return mode==="arrive"||mode==="board"},
    render(t){clock=t;frame(t)},   // for tests
    dispose(){cancelAnimationFrame(raf);ro.disconnect();vo.disconnect();R.dispose()}
  }}
