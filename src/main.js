import * as THREE from "three";
import "./style.css";
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD3Er2iVYH6G5vj3YdF6Cj34EJXIXyEiiU",
  authDomain: "chatly-19613.firebaseapp.com",
  projectId: "chatly-19613",
  storageBucket: "chatly-19613.firebasestorage.app",
  messagingSenderId: "1080401916394",
  appId: "1:1080401916394:web:a7fb0c1c5807d0744c8293",
  measurementId: "G-N7J83W8FK7"
};
const firebaseApp = initializeApp(firebaseConfig);
const chatlyAuth = getAuth(firebaseApp);
const chatlyDb = getFirestore(firebaseApp);
let chatlyUser = null;
let chatlyUsername = "";
const loginUrl = new URL("https://dimonix-developer.github.io/chatly-id/");
loginUrl.searchParams.set("returnUrl", location.href);
const loginLink = document.querySelector("#chatly-login");
if (loginLink) loginLink.href = loginUrl.href;

onAuthStateChanged(chatlyAuth, async user => {
  chatlyUser = user;
  chatlyUsername = "";
  const profileLabel = document.querySelector("#chatly-profile");
  const joinButton = document.querySelector("#join-button");
  if (!user) {
    profileLabel.textContent = "Не выполнен вход";
    joinButton.disabled = true;
    loginLink.textContent = "Войти через Chatly ID";
    return;
  }
  profileLabel.textContent = "Загружаем профиль…";
  try {
    const profileSnap = await getDoc(doc(chatlyDb, "users", user.uid));
    const username = profileSnap.exists() ? profileSnap.data().username : "";
    if (typeof username === "string" && /^[A-Za-z0-9_]{3,20}$/.test(username)) {
      chatlyUsername = username;
      profileLabel.textContent = "@" + username;
      loginLink.textContent = "Аккаунт Chatly ID подключён";
      joinButton.disabled = false;
    } else {
      profileLabel.textContent = "Профиль Chatly ID не найден";
      joinButton.disabled = true;
      setHint("Не удалось получить игровой ник из профиля Chatly ID.");
    }
  } catch (error) {
    profileLabel.textContent = "Не удалось загрузить Chatly ID";
    joinButton.disabled = true;
    setHint("Ошибка доступа к профилю Chatly ID. Проверь подключение.");
    console.error("Chatly ID profile error:", error);
  }
});

const root = document.querySelector("#game");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101827);
scene.fog = new THREE.Fog(0x101827, 18, 58);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 120);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia("(pointer: coarse)").matches ? 1.35 : 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xc9dcf5, 0x28232a, 1.25));
const sun = new THREE.DirectionalLight(0xffe3c4, 2.4);
sun.position.set(-7, 13, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -24; sun.shadow.camera.right = 24;
sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -24;
sun.shadow.bias = -0.00025;
scene.add(sun);
const fillLight = new THREE.DirectionalLight(0x8dbdff, 0.42);
fillLight.position.set(8, 6, -5); scene.add(fillLight);
const lamp = new THREE.PointLight(0xffb56b, 0, 18, 2);
lamp.position.set(0, 3, 0); scene.add(lamp);

function texturedMaterial(hex, roughness = 0.9, style = "stone") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const base = new THREE.Color(hex);
  ctx.fillStyle = "#" + base.getHexString();
  ctx.fillRect(0, 0, 256, 256);
  const image = ctx.getImageData(0, 0, 256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (Math.random() - 0.5) * (style === "stone" ? 42 : 24);
    image.data[i] = THREE.MathUtils.clamp(image.data[i] + n, 0, 255);
    image.data[i + 1] = THREE.MathUtils.clamp(image.data[i + 1] + n, 0, 255);
    image.data[i + 2] = THREE.MathUtils.clamp(image.data[i + 2] + n, 0, 255);
  }
  ctx.putImageData(image, 0, 0);
  if (style === "wood") {
    ctx.strokeStyle = "rgba(35,19,10,.22)";
    for (let y = 12; y < 256; y += 22) {
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath(); ctx.moveTo(0, y);
      ctx.bezierCurveTo(80, y - 5, 170, y + 6, 256, y - 2); ctx.stroke();
    }
  } else if (style === "stone") {
    ctx.strokeStyle = "rgba(12,14,18,.18)";
    for (let i = 0; i < 18; i++) {
      const x = Math.random() * 256, y = Math.random() * 256;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.random() * 34, y + Math.random() * 24); ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  return new THREE.MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: 0.035, color: 0xffffff, roughness });
}
const mat = (color, roughness=0.9, emissive=0x000000) => new THREE.MeshStandardMaterial({ color, roughness, emissive });
const materials = {
  floor: texturedMaterial(0x45464c, 0.96, "stone"),
  wall: texturedMaterial(0x9b9ba0, 0.92, "stone"),
  dark: mat(0x242833), wood: texturedMaterial(0x76513b, 0.78, "wood"),
  metal: new THREE.MeshStandardMaterial({ color: 0x59616d, metalness: 0.58, roughness: 0.42 }),
  rock: texturedMaterial(0x4b4b50, 0.98, "stone"),
  glow: new THREE.MeshStandardMaterial({ color: 0x73cfff, roughness: 0.28, emissive: 0x1b83bd, emissiveIntensity: 1.6 }),
  player: mat(0x3f82c5), skin: mat(0xe4b18b), monster: mat(0x11151c,1,0x263244)
};
const box = (x,y,z,sx,sy,sz,material, parent=scene) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz), material);
  mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
};
const sphere = (x,y,z,r,material,parent=scene) => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r,16,12),material);
  mesh.position.set(x,y,z); mesh.castShadow=true; parent.add(mesh); return mesh;
};

let zone = "school";
let started = false;
let hidden = false;
let clueCount = 0;
let storySequence = null;
let storyIndex = 0;
let ws = null;
let playerId = "local";
const remotes = new Map();
const keys = new Set();
const touch = new Set();
const joystick = new THREE.Vector2();
const smoothMove = new THREE.Vector2();
const joystickBase = document.querySelector("#joystick");
const joystickKnob = document.querySelector("#joystick-knob");
const touchControls = document.querySelector("#touch-controls");
let joystickPointer = null;
if (touchControls && matchMedia("(pointer: coarse)").matches) touchControls.classList.remove("hidden");
function updateJoystick(e) {
  const rect = joystickBase.getBoundingClientRect();
  const radius = rect.width * 0.34;
  const dx = e.clientX - (rect.left + rect.width / 2);
  const dy = e.clientY - (rect.top + rect.height / 2);
  const length = Math.hypot(dx, dy), scale = length > radius ? radius / length : 1;
  const x = dx * scale, y = dy * scale;
  joystick.set(x / radius, y / radius);
  joystickKnob.style.transform = `translate(${x}px, ${y}px)`;
}
if (joystickBase && joystickKnob) {
joystickBase.addEventListener("contextmenu", e => e.preventDefault());
joystickBase.addEventListener("pointerdown", e => {
  e.preventDefault();
  joystickPointer = e.pointerId;
  joystickBase.classList.add("is-active");
  try { joystickBase.setPointerCapture(e.pointerId); } catch {}
  updateJoystick(e);
});
joystickBase.addEventListener("pointermove", e => { if (e.pointerId === joystickPointer) updateJoystick(e); });
function releaseJoystick(e) {
  if (e.pointerId !== joystickPointer) return;
  joystickPointer = null; joystick.set(0, 0);
  joystickBase?.classList.remove("is-active");
  if (joystickKnob) joystickKnob.style.transform = "translate(0px, 0px)";
}
joystickBase.addEventListener("pointerup", releaseJoystick);
joystickBase.addEventListener("pointercancel", releaseJoystick);
joystickBase.addEventListener("lostpointercapture", releaseJoystick);
}
const player = new THREE.Group();
scene.add(player);
const capsule = (x,y,z,r,length,material,parent=player) => {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r,length,4,10),material);
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
};
const torso = capsule(0,1.18,0,0.39,0.62,materials.player);
capsule(0,1.72,0,0.13,0.18,materials.skin);
sphere(0,2.03,0,0.32,materials.skin,player);
const hair = sphere(0,2.22,0.025,0.31,mat(0x302a27),player); hair.scale.set(1,0.52,1);
sphere(-0.32,2.02,0,0.09,materials.skin,player); sphere(0.32,2.02,0,0.09,materials.skin,player);
sphere(-0.115,2.06,-0.285,0.035,mat(0x20232b),player);
sphere(0.115,2.06,-0.285,0.035,mat(0x20232b),player);
sphere(0,1.98,-0.31,0.045,mat(0xc98e72),player);
const armL=capsule(-0.49,1.27,0,0.125,0.58,materials.player);
const armR=capsule(0.49,1.27,0,0.125,0.58,materials.player);
sphere(-0.49,0.91,0,0.13,materials.skin,player);
sphere(0.49,0.91,0,0.13,materials.skin,player);
const legL=capsule(-0.2,0.48,0,0.16,0.52,materials.dark);
const legR=capsule(0.2,0.48,0,0.16,0.52,materials.dark);
const shoeMat=mat(0x171d26,0.72);
const shoeL=sphere(-0.2,0.12,-0.09,0.19,shoeMat,player); shoeL.scale.set(0.8,0.55,1.35);
const shoeR=sphere(0.2,0.12,-0.09,0.19,shoeMat,player); shoeR.scale.set(0.8,0.55,1.35);
box(0,1.18,0.29,0.58,0.72,0.22,mat(0x283b50),player);
box(0,1.18,0.415,0.08,0.58,0.025,materials.metal,player);
player.position.set(0,0,6);

function clearZone() {
  for (const obj of [...scene.children]) if (obj.userData.zoneObject) scene.remove(obj);
}
function zoneBox(x,y,z,sx,sy,sz,material) { const o=box(x,y,z,sx,sy,sz,material); o.userData.zoneObject=true; return o; }
function makeDesk(x,z) {
  zoneBox(x,0.85,z,2.1,0.16,1.1,materials.wood);
  zoneBox(x-0.8,0.42,z-0.36,0.12,0.85,0.12,materials.metal);
  zoneBox(x+0.8,0.42,z-0.36,0.12,0.85,0.12,materials.metal);
  zoneBox(x-0.8,0.42,z+0.36,0.12,0.85,0.12,materials.metal);
  zoneBox(x+0.8,0.42,z+0.36,0.12,0.85,0.12,materials.metal);
  // A chair tucked behind every desk.
  zoneBox(x,0.52,z+1.05,0.82,0.12,0.78,materials.wood);
  zoneBox(x,1.02,z+1.38,0.82,0.92,0.12,materials.wood);
  for (const dx of [-0.29,0.29]) for (const dz of [0.78,1.31])
    zoneBox(x+dx,0.26,z+dz,0.09,0.52,0.09,materials.metal);
}
function buildSchool() {
  clearZone(); scene.background.set(0x9aa9b9); scene.fog = new THREE.Fog(0x9aa9b9,24,65);
  sun.intensity = 2.4; fillLight.intensity = 0.42;
  zoneBox(0,-0.25,0,34,0.5,30,materials.floor);
  // A complete classroom ceiling, beams and soft ceiling lights.
  zoneBox(0,8.15,0,34,0.45,30,materials.wall);
  for (const z of [-10,-3,4,11]) zoneBox(0,7.88,z,33,0.12,0.18,materials.wood);
  for (const z of [-8,1,9]) {
    const panel = zoneBox(0,7.82,z,5.2,0.08,0.55,materials.glow);
    panel.material = new THREE.MeshStandardMaterial({color:0xe8f5ff,emissive:0xa8d8ff,emissiveIntensity:0.65,roughness:0.35});
  }
  zoneBox(0,4,-15,34,8,0.5,materials.wall);
  zoneBox(-17,4,0,0.5,8,30,materials.wall);
  zoneBox(17,4,0,0.5,8,30,materials.wall);
  // Window frames and glass on both classroom sides.
  for (const side of [-1,1]) for (const z of [-8,1,10]) {
    const pane = zoneBox(side*16.72,4.9,z,0.08,3.0,3.7,materials.glow);
    pane.material = new THREE.MeshPhysicalMaterial({color:0x9dc9e8,roughness:0.18,metalness:0.05,transparent:true,opacity:0.22});
    zoneBox(side*16.65,4.9,z-1.95,0.16,3.2,0.12,materials.wood);
    zoneBox(side*16.65,4.9,z+1.95,0.16,3.2,0.12,materials.wood);
  }
  zoneBox(-10,4,15,14,8,0.5,materials.wall); zoneBox(10,4,15,14,8,0.5,materials.wall);
  zoneBox(0,3.8,-14.7,7,0.3,0.1,materials.dark);
  for (const z of [-5,0,5]) for (const x of [-7,0,7]) makeDesk(x,z);
  zoneBox(0,1.5,-14.5,2.5,3,0.25,materials.wood);
  // Chalkboard, chalk tray, clock and teacher's desk details.
  zoneBox(0,4.7,-14.68,9.5,2.15,0.12,mat(0x173b36));
  zoneBox(0,3.58,-14.55,9.8,0.12,0.32,materials.metal);
  sphere(0,6.35,-14.55,0.42,mat(0xd7d5c9));
  zoneBox(0,0.05,-10.5,3.2,0.1,0.2,materials.glow);
  // Scattered school supplies on the nearest desks.
  for (const [x,z] of [[-7,-5],[0,0],[7,5]]) {
    zoneBox(x-0.35,0.98,z,0.38,0.06,0.48,mat(0x314d70));
    zoneBox(x+0.32,0.99,z-0.12,0.18,0.08,0.18,mat(0xb7a36d));
  }
  lamp.intensity=0;
  player.position.set(0,0,7);
  setObjective("Задача: подойди к двери класса и нажми E.");
}
function buildCave() {
  clearZone(); scene.background.set(0x080b12); scene.fog = new THREE.Fog(0x080b12,7,34);
  sun.intensity = 0.12; fillLight.intensity = 0.08;
  zoneBox(0,-0.3,0,28,0.6,48,materials.rock);
  zoneBox(-14,4,0,0.6,8,48,materials.rock); zoneBox(14,4,0,0.6,8,48,materials.rock);
  zoneBox(0,7,-24,28,1,0.6,materials.rock);
  // Jagged cave ceiling with stalactites and layered rock shelves.
  for(let i=0;i<42;i++){
    const x=(Math.random()-0.5)*23, z=(Math.random()-0.5)*42;
    const r=0.55+Math.random()*1.35;
    const rock=sphere(x,6.15+Math.random()*0.8,z,r,materials.rock);
    rock.scale.set(1.3,0.72,1.1); rock.userData.zoneObject=true;
  }
  for(let i=0;i<19;i++){
    const x=(Math.random()-0.5)*22, z=(Math.random()-0.5)*39;
    const h=0.65+Math.random()*1.7;
    const spike=new THREE.Mesh(new THREE.ConeGeometry(0.35+Math.random()*0.35,h,7),materials.rock);
    spike.position.set(x,7.05-h/2,z); spike.rotation.z=(Math.random()-0.5)*0.18;
    spike.castShadow=true; spike.receiveShadow=true; spike.userData.zoneObject=true; scene.add(spike);
  }
  // Low rock clusters and wet reflective patches on the cave floor.
  for(let i=0;i<22;i++){
    const x=(Math.random()-0.5)*23, z=(Math.random()-0.5)*40;
    const pebble=sphere(x,0.02+Math.random()*0.12,z,0.25+Math.random()*0.55,materials.rock);
    pebble.scale.set(1.5,0.35,0.9); pebble.userData.zoneObject=true;
  }
  const wetMaterial=new THREE.MeshStandardMaterial({color:0x263e50,metalness:0.22,roughness:0.16,transparent:true,opacity:0.72});
  for(const [x,z,r] of [[-8,3,2.2],[7,-9,1.8],[-3,14,2.5],[8,17,1.4]]){
    const pool=new THREE.Mesh(new THREE.CircleGeometry(r,28),wetMaterial);
    pool.rotation.x=-Math.PI/2;pool.position.set(x,0.012,z);pool.receiveShadow=true;pool.userData.zoneObject=true;scene.add(pool);
  }
  for(let i=0;i<12;i++){
    const x=(Math.random()-0.5)*20,z=-16+Math.random()*34;
    const h=1.2+Math.random()*2.2;
    const rock=zoneBox(x,h/2,z,0.7,h,0.7,materials.rock); rock.rotation.z=(Math.random()-0.5)*0.25;
  }
  // Rockfall blocks the way back
  for(let i=0;i<8;i++) zoneBox(-3.2+i*0.9,0.8+(i%3)*0.55,-18,1.1,1.5+(i%3)*0.9,1.1,materials.rock);
  // Three glowing clues
  for(const [x,z] of [[-5,-3],[4,7],[0,16]]) {
    const crystal=sphere(x,0.8,z,0.42,materials.glow); crystal.userData.clue=true; crystal.userData.zoneObject=true;
  }
  zoneBox(0,1.2,22,4,2.4,0.35,materials.glow);
  // A distant, stylized creature silhouette
  const monster=new THREE.Group(); monster.position.set(3,0,-8); monster.userData.zoneObject=true;
  sphere(0,1.8,0,0.7,materials.monster,monster);
  box(0,0.85,0,0.95,1.5,0.55,materials.monster,monster);
  sphere(-0.22,1.9,0.58,0.09,materials.glow,monster); sphere(0.22,1.9,0.58,0.09,materials.glow,monster);
  scene.add(monster); scene.userData.monster=monster;
  player.position.set(0,0,-15);
  lamp.intensity=2.1; lamp.distance=16; lamp.color.set(0xffb56b);
  setObjective("Задача: путь назад закрыт. Найди 3 светящиеся подсказки и другой выход.");
}
function setObjective(text){const el=document.querySelector("#objective");el.textContent=text;el.classList.remove("hidden");}
function showStory(title,text,button="Продолжить"){
  document.querySelector("#story-title").textContent=title;
  document.querySelector("#story-text").textContent=text;
  document.querySelector("#start-button").textContent=button;
  document.querySelector("#story").classList.remove("hidden");
}
function hideStory(){document.querySelector("#story").classList.add("hidden");}
function setHint(t){document.querySelector("#hint").textContent=t||"";}
function distanceTo(x,z){return Math.hypot(player.position.x-x,player.position.z-z);}
function interact(){
  if(!started)return;
  if(zone==="school" && distanceTo(0,-10.5)<3){
    zone="cave"; buildCave();
    storySequence = [
      {title:"45 минут спустя",text:"Даня: «Вот она. Старая пещера. Говорят, здесь есть заброшенный тоннель». Боря: «Мне это место совсем не нравится…»"},
      {title:"У входа в пещеру",text:"Даня: «Да ладно, мы только заглянем внутрь». Вы включаете фонари и осторожно проходите дальше. С потолка сыплется мелкая пыль."},
      {title:"Грохот!",text:"Позади раздаётся сильный грохот. Камни обрушились и перекрыли вход. Бóря: «Назад дороги нет. Нужно найти другой выход и держаться вместе»."}
    ];
    storyIndex=0;
    showStory(storySequence[0].title,storySequence[0].text,"Далее");
    return;
  }
  if(zone==="cave"){
    const cluePositions=[[-5,-3],[4,7],[0,16]];
    for(const [x,z] of cluePositions){
      if(distanceTo(x,z)<2.1){
        const clue=scene.children.find(o=>o.userData.clue && o.position.x===x && o.position.z===z);
        if(clue){scene.remove(clue);clueCount++;setObjective("Подсказки найдены: "+clueCount+"/3. Ищи другой выход.");setHint(["На камне выцарапан странный знак.","Ты нашёл старую метку на стене.","Последняя подсказка указывает на узкий проход."][clueCount-1]||"Подсказка найдена.");}
        return;
      }
    }
    if(distanceTo(0,22)<3 && clueCount>=3){
      showStory("Выход найден","Вы собрали все подсказки и нашли узкий проход наружу. Глава 1 завершена!","Сыграть снова");
      started=false; return;
    }
    if(distanceTo(0,22)<3){setHint("Проход закрыт. Сначала собери все 3 подсказки.");return;}
    if(distanceTo(3,-8)<4){setHint("Кажется, впереди кто-то есть. Держись подальше и двигайся осторожно.");return;}
  }
}
function createRemote(id,nickname){
  const g=new THREE.Group(); g.userData.nickname=nickname;
  const body=new THREE.Mesh(new THREE.BoxGeometry(.75,1.1,.4),mat(0x8c74c8)); body.position.y=1.1;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.3,12,10),materials.skin);head.position.y=1.85;g.add(head);
  scene.add(g);remotes.set(id,g);return g;
}
const MULTIPLAYER_SERVER = "wss://abandoned-game-server-dimonix.onrender.com";
function connectMultiplayer(){
  if (!chatlyUser || !chatlyUsername) {
    setHint("Сначала войди через Chatly ID — игровой ник берётся из профиля.");
    return;
  }
  try{ws=new WebSocket(MULTIPLAYER_SERVER);}catch{setHint("Не удалось открыть онлайн-сервер.");return;}
  ws.onopen=()=>ws.send(JSON.stringify({type:"join",room:document.querySelector("#room").value,nickname:chatlyUsername,uid:chatlyUser.uid}));
  ws.onmessage=e=>{
    let m;try{m=JSON.parse(e.data);}catch{return;}
    if(m.type==="joined"){
      playerId=m.playerId;document.querySelector("#connection").textContent="Онлайн · "+(m.players.length+1)+"/3";
      m.players.forEach(p=>createRemote(p.id,p.nickname));
      document.querySelector("#chat").classList.remove("hidden");
      setHint("Подключено к комнате.");
    } else if(m.type==="player-joined"){createRemote(m.id,m.nickname);document.querySelector("#connection").textContent="Онлайн · "+remotes.size+"/3 + вы";}
    else if(m.type==="state"){
      const g=remotes.get(m.id);if(g){g.position.set(m.position.x,0,m.position.z);g.rotation.y=m.position.rotation;}
    } else if(m.type==="player-left"){const g=remotes.get(m.id);if(g)scene.remove(g);remotes.delete(m.id);}
    else if(m.type==="chat") addChat(m.nickname+": "+m.text);
    else if(m.type==="error") setHint(m.message);
  };
  ws.onerror=()=>setHint("Сервер недоступен. Проверь адрес и запущен ли сервер.");
  ws.onclose=()=>{document.querySelector("#connection").textContent="Нет подключения";};
}
function addChat(text){const log=document.querySelector("#chat-log");const line=document.createElement("div");line.textContent=text;log.append(line);log.scrollTop=log.scrollHeight;}
document.querySelector("#chat-form").addEventListener("submit",e=>{
  e.preventDefault();const input=document.querySelector("#chat-input");const text=input.value.trim();if(!text)return;
  if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"chat",text}));else addChat("Вы: "+text);
  input.value="";
});
async function requestLandscape() {
  try {
    if (screen.orientation?.lock) await screen.orientation.lock("landscape");
  } catch {}
  updateOrientationNotice();
}
function updateOrientationNotice() {
  const notice = document.querySelector("#rotate-screen");
  const needsRotate = started && matchMedia("(pointer: coarse)").matches && innerHeight > innerWidth;
  notice?.classList.toggle("hidden", !needsRotate);
  document.body.classList.toggle("portrait-game", needsRotate);
}
document.querySelector("#start-button").addEventListener("click",()=>{
  if(storySequence){
    storyIndex++;
    if(storyIndex<storySequence.length){
      showStory(storySequence[storyIndex].title,storySequence[storyIndex].text,"Далее");
    } else {
      storySequence=null;hideStory();setHint("Исследуй пещеру. Найди три подсказки и другой выход.");
    }
    return;
  }
  if(!started){
    if(zone!=="school"){zone="school";clueCount=0;buildSchool();}
    started=true;hideStory();document.querySelector("#menu").classList.remove("hidden");
    touchControls?.classList.remove("hidden");
    requestLandscape();
  } else if(zone==="cave"){hideStory();} else {
    zone="school";clueCount=0;buildSchool();hideStory();started=true;requestLandscape();
  }
});
document.querySelector("#join-button").addEventListener("click",()=>{
  if (!chatlyUsername) { setHint("Для онлайн-игры войди через Chatly ID."); return; }
  document.querySelector("#menu").classList.add("hidden");
  connectMultiplayer();
});
document.querySelector("#solo-button").addEventListener("click",()=>{
  document.querySelector("#menu").classList.add("hidden");
  document.querySelector("#connection").textContent="Одиночная игра";
  touchControls?.classList.remove("hidden");
  requestLandscape();
});
document.querySelector("#interact-touch").addEventListener("click",interact);
addEventListener("keydown",e=>{keys.add(e.code);if(e.code==="KeyE")interact();});
addEventListener("keyup",e=>keys.delete(e.code));

buildSchool();
const clock=new THREE.Clock();
let sendTimer=0;
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),0.05);
  const keyX = (keys.has("KeyD")||keys.has("ArrowRight")?1:0) - (keys.has("KeyA")||keys.has("ArrowLeft")?1:0);
  const keyY = (keys.has("KeyS")||keys.has("ArrowDown")?1:0) - (keys.has("KeyW")||keys.has("ArrowUp")?1:0);
  const targetMove = new THREE.Vector2(keyX + joystick.x, keyY + joystick.y);
  if (targetMove.length() > 1) targetMove.normalize();
  const smoothing = 1 - Math.exp(-dt * (targetMove.lengthSq() > 0.001 ? 9 : 7));
  smoothMove.lerp(targetMove, smoothing);
  if (smoothMove.lengthSq() < 0.0004 && targetMove.lengthSq() === 0) smoothMove.set(0, 0);
  const moving = started && !hidden && smoothMove.lengthSq() > 0.0025;
  if (moving) {
    const speed = keys.has("ShiftLeft") ? 6.0 : 3.7;
    const v = new THREE.Vector3(smoothMove.x, 0, smoothMove.y);
    player.position.addScaledVector(v, speed * dt);
    player.position.x = THREE.MathUtils.clamp(player.position.x, -12, 12);
    player.position.z = THREE.MathUtils.clamp(player.position.z, zone === "school" ? -12 : -21, zone === "school" ? 12 : 21);
    player.rotation.y = Math.atan2(v.x, v.z);
    const swing = Math.sin(performance.now() * 0.012) * Math.min(0.35, smoothMove.length() * 0.35);
    armL.rotation.x = swing; armR.rotation.x = -swing; legL.rotation.x = -swing; legR.rotation.x = swing;
  } else {
    armL.rotation.x *= 0.82; armR.rotation.x *= 0.82;
    legL.rotation.x *= 0.82; legR.rotation.x *= 0.82;
  }
  const landscapeCamera = innerWidth > innerHeight;
  const target=new THREE.Vector3(player.position.x, landscapeCamera ? 3.65 : 4.5, player.position.z+(landscapeCamera ? 7.5 : 9.2));
  camera.position.lerp(target,1-Math.pow(0.001,dt));
  camera.fov = landscapeCamera ? 68 : 76;
  camera.updateProjectionMatrix();
  camera.lookAt(player.position.x,1.2,player.position.z-1.5);
  if (zone === "cave") {
    lamp.position.set(player.position.x, 2.8, player.position.z);
    lamp.intensity = 2.25 + Math.sin(performance.now() * 0.004) * 0.12;
  }
  if(zone==="cave"&&scene.userData.monster){
    const m=scene.userData.monster;
    const d=distanceTo(m.position.x,m.position.z);
    if(d<5){m.position.x+=(player.position.x-m.position.x)*dt*0.12;m.position.z+=(player.position.z-m.position.z)*dt*0.12;}
    m.rotation.y=Math.atan2(player.position.x-m.position.x,player.position.z-m.position.z);
  }
  sendTimer+=dt;
  if(ws?.readyState===WebSocket.OPEN&&sendTimer>0.08){
    ws.send(JSON.stringify({type:"state",position:{x:player.position.x,z:player.position.z,rotation:player.rotation.y},action:moving?"walk":"idle"}));sendTimer=0;
  }
  renderer.render(scene,camera);
}
animate();
addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
  updateOrientationNotice();
});
screen.orientation?.addEventListener?.("change", updateOrientationNotice);
addEventListener("orientationchange", updateOrientationNotice);
if(matchMedia("(pointer: coarse)").matches) touchControls?.classList.remove("hidden");

// Installable PWA on Android, Windows, macOS and supported desktop browsers.
let installPrompt = null;
const installButton = document.querySelector("#install-button");
addEventListener("beforeinstallprompt", event => {
  event.preventDefault(); installPrompt = event;
  installButton?.classList.remove("hidden");
});
installButton?.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.classList.add("hidden");
});
addEventListener("appinstalled", () => {
  installButton?.classList.add("hidden");
  setHint("ABANDONED установлена на устройство.");
});
document.querySelector("#fullscreen-button")?.addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  } catch { setHint("Полный экран недоступен в этом браузере."); }
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(err => console.warn("PWA offline cache:", err)));
}