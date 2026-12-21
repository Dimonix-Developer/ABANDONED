import * as THREE from "three";

// Firebase загружается отдельно от игрового движка.
// Если сеть не может открыть gstatic.com, одиночная игра всё равно запускается.
const firebaseConfig = {
  apiKey: "AIzaSyD3Er2iVYH6G5vj3YdF6Cj34EJXIXyEiiU",
  authDomain: "chatly-19613.firebaseapp.com",
  projectId: "chatly-19613",
  storageBucket: "chatly-19613.firebasestorage.app",
  messagingSenderId: "1080401916394",
  appId: "1:1080401916394:web:a7fb0c1c5807d0744c8293",
  measurementId: "G-N7J83W8FK7"
};
let chatlyUser = null;
let chatlyUsername = "";
const loginUrl = new URL("https://dimonix-developer.github.io/chatly-id/");
loginUrl.searchParams.set("returnUrl", location.href);
const loginLink = document.querySelector("#chatly-login");
if (loginLink) loginLink.href = loginUrl.href;

async function initializeChatlyAuth() {
  const profileLabel = document.querySelector("#chatly-profile");
  const joinButton = document.querySelector("#join-button");
  try {
    const [appModule, authModule, firestoreModule] = await Promise.all([
      import(/* @vite-ignore */ "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js"),
      import(/* @vite-ignore */ "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js"),
      import(/* @vite-ignore */ "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js")
    ]);
    const firebaseApp = appModule.initializeApp(firebaseConfig);
    const chatlyAuth = authModule.getAuth(firebaseApp);
    const chatlyDb = firestoreModule.getFirestore(firebaseApp);

    authModule.onAuthStateChanged(chatlyAuth, async user => {
      chatlyUser = user;
      chatlyUsername = "";
      if (!user) {
        if (profileLabel) profileLabel.textContent = "Не выполнен вход";
        if (joinButton) joinButton.disabled = true;
        if (loginLink) loginLink.textContent = "Войти через Chatly ID";
        return;
      }
      if (profileLabel) profileLabel.textContent = "Загружаем профиль…";
      try {
        const profileSnap = await firestoreModule.getDoc(
          firestoreModule.doc(chatlyDb, "users", user.uid)
        );
        const username = profileSnap.exists() ? profileSnap.data().username : "";
        if (typeof username === "string" && /^[A-Za-z0-9_]{3,20}$/.test(username)) {
          chatlyUsername = username;
          if (profileLabel) profileLabel.textContent = "@" + username;
          if (loginLink) loginLink.textContent = "Аккаунт Chatly ID подключён";
          if (joinButton) joinButton.disabled = false;
        } else {
          if (profileLabel) profileLabel.textContent = "Профиль Chatly ID не найден";
          if (joinButton) joinButton.disabled = true;
          setHint("Не удалось получить игровой ник из профиля Chatly ID.");
        }
      } catch (error) {
        if (profileLabel) profileLabel.textContent = "Не удалось загрузить Chatly ID";
        if (joinButton) joinButton.disabled = true;
        setHint("Ошибка доступа к профилю Chatly ID. Проверь подключение.");
        console.error("Chatly ID profile error:", error);
      }
    });
  } catch (error) {
    if (profileLabel) profileLabel.textContent = "Chatly ID временно недоступен";
    if (joinButton) joinButton.disabled = true;
    console.warn("Chatly ID не загрузился; одиночная игра доступна:", error);
  }
}
void initializeChatlyAuth();

const root = document.querySelector("#game");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101827);
scene.fog = new THREE.Fog(0x101827, 18, 58);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 120);
// Автовыбор стартовой графики с учётом возможностей устройства.
const deviceCores = navigator.hardwareConcurrency || 4;
const deviceMemory = navigator.deviceMemory || 8;
const coarsePointer = matchMedia("(pointer: coarse)").matches;
let graphicsMode = "auto";
let graphicsLevel = (deviceCores <= 4 || deviceMemory <= 4) ? 0 : (deviceCores <= 6 || deviceMemory <= 6) ? 1 : 2;
const renderer = new THREE.WebGLRenderer({
  antialias: graphicsLevel >= 1,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, graphicsLevel === 0 ? 0.9 : graphicsLevel === 1 ? 1.2 : (coarsePointer ? 1.35 : 1.65)));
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

// Низкая графика отключает самые дорогие эффекты, сохраняя геометрию и освещение.
function applyGraphicsLevel(level, automatic = false) {
  graphicsLevel = THREE.MathUtils.clamp(level, 0, 2);
  const low = graphicsLevel === 0;
  const high = graphicsLevel === 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 0.9 : high ? (coarsePointer ? 1.35 : 1.65) : 1.2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = !low;
  sun.castShadow = !low;
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
  sun.shadow.mapSize.set(high ? 1024 : 512, high ? 1024 : 512);
  sun.shadow.needsUpdate = true;
  scene.traverse(object => {
    if (object.isMesh) {
      object.castShadow = !low;
      object.receiveShadow = !low;
      const mats = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of mats) {
        if (!material) continue;
        if ("bumpMap" in material && material.map) {
          material.bumpMap = low ? null : material.map;
          material.bumpScale = high ? 0.035 : 0.018;
          material.needsUpdate = true;
        }
      }
    }
  });
  const selector = document.querySelector("#graphics-quality");
  if (selector && selector.value !== graphicsMode) selector.value = graphicsMode;
  const names = ["Низкая", "Средняя", "Высокая"];
  const status = document.querySelector("#graphics-status");
  if (status) status.textContent = graphicsMode === "auto" ? `Авто · ${names[graphicsLevel]}` : names[graphicsLevel];
}
function chooseAutomaticGraphics() {
  const suggested = (deviceCores <= 4 || deviceMemory <= 4) ? 0 : (deviceCores <= 6 || deviceMemory <= 6) ? 1 : 2;
  applyGraphicsLevel(suggested);
}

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
let paused = false;
let hidden = false;
let crouched = false;
let hideSpots = [];
let jumpscareActive = false;
let caught = false;
let clueCount = 0;
let storySequence = null;
let storyIndex = 0;
let cutsceneWalking = false;
let doorIntroActive = false;
let schoolExitReady = false;
let endingSequenceActive = false;
let endingScreen = false;
let cameraPitch = 0;
let touchLookPointer = null;
let lastTouchLookX = 0;
let lastTouchLookY = 0;
let companions = [];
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
  joystick.set(x / radius, -y / radius);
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
sphere(-0.115,2.06,0.285,0.035,mat(0x20232b),player);
sphere(0.115,2.06,0.285,0.035,mat(0x20232b),player);
sphere(0,1.98,0.31,0.045,mat(0xc98e72),player);
const armL=capsule(-0.49,1.27,0,0.125,0.58,materials.player);
const armR=capsule(0.49,1.27,0,0.125,0.58,materials.player);
sphere(-0.49,0.91,0,0.13,materials.skin,player);
sphere(0.49,0.91,0,0.13,materials.skin,player);
const legL=capsule(-0.2,0.48,0,0.16,0.52,materials.dark);
const legR=capsule(0.2,0.48,0,0.16,0.52,materials.dark);
const shoeMat=mat(0x171d26,0.72);
const shoeL=sphere(-0.2,0.12,0.09,0.19,shoeMat,player); shoeL.scale.set(0.8,0.55,1.35);
const shoeR=sphere(0.2,0.12,0.09,0.19,shoeMat,player); shoeR.scale.set(0.8,0.55,1.35);
box(0,1.18,-0.29,0.58,0.72,0.22,mat(0x283b50),player);
box(0,1.18,-0.415,0.08,0.58,0.025,materials.metal,player);
player.position.set(0,0,6);

function clearZone() {
  for (const obj of [...scene.children]) if (obj.userData.zoneObject) scene.remove(obj);
  scene.userData.classDoor = null;
  scene.userData.monster = null;
}
function zoneBox(x,y,z,sx,sy,sz,material) { const o=box(x,y,z,sx,sy,sz,material); o.userData.zoneObject=true; return o; }
function makeDesk(x,z) {
  const parts = [
    zoneBox(x,0.85,z,2.1,0.16,1.1,materials.wood),
    zoneBox(x-0.8,0.42,z-0.36,0.12,0.85,0.12,materials.metal),
    zoneBox(x+0.8,0.42,z-0.36,0.12,0.85,0.12,materials.metal),
    zoneBox(x-0.8,0.42,z+0.36,0.12,0.85,0.12,materials.metal),
    zoneBox(x+0.8,0.42,z+0.36,0.12,0.85,0.12,materials.metal),
    // Chair tucked behind every desk.
    zoneBox(x,0.52,z+1.05,0.82,0.12,0.78,materials.wood),
    zoneBox(x,1.02,z+1.38,0.82,0.92,0.12,materials.wood)
  ];
  for (const part of parts) part.userData.solid = true;
  for (const dx of [-0.29,0.29]) for (const dz of [0.78,1.31]) {
    const leg = zoneBox(x+dx,0.26,z+dz,0.09,0.52,0.09,materials.metal);
    leg.userData.solid = true;
  }
}
function createCompanion(x,z,color) {
 const g=new THREE.Group(),shirt=mat(color),pants=mat(0x263344),arms=[],legs=[];
 const part=(geo,material,px,py,pz)=>{const o=new THREE.Mesh(geo,material);o.position.set(px,py,pz);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
 part(new THREE.CapsuleGeometry(.34,.55,4,8),shirt,0,1.12,0);
 part(new THREE.SphereGeometry(.29,14,12),materials.skin,0,1.83,0);
 arms.push(part(new THREE.CapsuleGeometry(.12,.48,4,8),shirt,-.43,1.18,0));
 arms.push(part(new THREE.CapsuleGeometry(.12,.48,4,8),shirt,.43,1.18,0));
 legs.push(part(new THREE.CapsuleGeometry(.15,.48,4,8),pants,-.18,.42,0));
 legs.push(part(new THREE.CapsuleGeometry(.15,.48,4,8),pants,.18,.42,0));
 const backpack=part(new THREE.BoxGeometry(.48,.58,.2),mat(0x263e5c),0,1.18,-.34);
 backpack.visible=false;g.userData.backpack=backpack;
 g.position.set(x,0,z);g.userData.zoneObject=true;g.userData.arms=arms;g.userData.legs=legs;scene.add(g);return g;
}
function spawnCompanions(x,z){companions=[createCompanion(x-1.35,z,0x3e779d),createCompanion(x+1.35,z+.6,0x7d604b)];companions.forEach((g,i)=>{g.userData.npc=true;g.userData.followOffset=new THREE.Vector3(i===0?-1.8:1.8,0,-2.4-i*.5);g.userData.wanderSeed=i*2.7;});}
function buildSchool() {
  clearZone(); scene.background.set(0x9aa9b9); scene.fog = new THREE.Fog(0x9aa9b9,24,65);
  sun.intensity = 2.4; fillLight.intensity = 0.42;
  zoneBox(0,-0.25,0,34,0.5,30,materials.floor);
  // School corridor behind the classroom door.
  zoneBox(0,-0.27,29,34,.5,28,materials.floor);
  zoneBox(-16.8,2.1,29,.4,4.2,28,materials.wall);
  zoneBox(16.8,2.1,29,.4,4.2,28,materials.wall);
  for(const side of [-1,1]){
    for(let z=19;z<=35;z+=3.2){
      const locker=zoneBox(side*15.95,1.35,z,1.05,2.7,2.55,materials.metal);
      locker.material=mat(side<0?0x526d83:0x687b86,.62);
    }
    zoneBox(side*13.9,.48,26,2.2,.18,4.2,materials.wood);
  }
  // Doors to adjacent classrooms are visible from the main corridor.
  for(const side of [-1,1]){
    for(const z of [22.5,29.5,36.5]){
      const roomDoor=zoneBox(side*16.48,1.55,z,.14,2.9,2.15,materials.wood);
      roomDoor.rotation.y=side<0?Math.PI/2:-Math.PI/2;
      const sign=zoneBox(side*16.36,3.18,z,.09,.38,1.35,materials.dark);
      sign.rotation.y=side<0?Math.PI/2:-Math.PI/2;
    }
  }
  // Benches, bags and a changing area with privacy screens.
  for(const [x,z,c] of [[-10.7,25,0x354c70],[10.7,27,0x704c37],[-10.7,32,0x354c70]]){
    const bag=zoneBox(x,.95,z,.72,.92,.35,mat(c,.75));bag.rotation.y=x<0?.12:-.12;
  }
  // Changing booths on the right side of the corridor.
  const boothWalls = [
    zoneBox(5.2,1.55,24.5,.16,3.1,7.2,materials.wood),
    zoneBox(10.2,1.55,24.5,.16,3.1,7.2,materials.wood),
    zoneBox(7.7,1.55,28.1,5.1,3.1,.16,materials.wood),
    zoneBox(6.1,1.55,20.9,1.8,3.1,.16,materials.wood),
    zoneBox(9.3,1.55,20.9,1.8,3.1,.16,materials.wood)
  ];
  boothWalls.forEach(w => w.userData.solid = true);
  zoneBox(7.7,.52,25,3.6,.18,1.05,materials.wood);
  for(const x of [6.4,7.7,9]) {
    zoneBox(x,2.25,21.02,.08,.42,.08,materials.metal);
    zoneBox(x,2.25,21.14,.42,.06,.12,materials.glow);
  }
  // A corridor ceiling and lit signs make the passage read as a separate space.
  zoneBox(0,4.35,29,33,.22,27,materials.wall);
  for(const z of [20,29,38]){
    const panel=zoneBox(0,4.18,z,3.2,.06,.65,materials.glow);
    panel.material=new THREE.MeshStandardMaterial({color:0xe9f3ff,emissive:0x9ccfff,emissiveIntensity:.75});
  }
  const exitFrame = [
    zoneBox(-3.2,2.2,42.2,.22,4.4,.22,materials.wall),
    zoneBox(3.2,2.2,42.2,.22,4.4,.22,materials.wall),
    zoneBox(0,4.3,42.2,6.6,.22,.22,materials.wall)
  ];
  exitFrame.forEach(w => w.userData.solid = true);
  zoneBox(0,1.5,42.05,3.8,3,.12,materials.glow);
  zoneBox(-2.2,1.05,39,1.1,1.9,1.1,materials.wood);
  zoneBox(2.2,1.05,39,1.1,1.9,1.1,materials.wood);
  for(const x of [-2.4,2.4]){
    const guard=new THREE.Group();
    const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.72,4,9),mat(0x26384b));body.position.y=1.1;guard.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.29,14,12),materials.skin);head.position.y=1.9;guard.add(head);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.12,14),mat(0x172333));cap.position.y=2.18;guard.add(cap);
    guard.position.set(x,0,35.8);guard.userData.zoneObject=true;scene.add(guard);
  }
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
  const leftDoorWall=zoneBox(-10,4,15,14,8,0.5,materials.wall);
  const rightDoorWall=zoneBox(10,4,15,14,8,0.5,materials.wall);
  leftDoorWall.userData.solid=true; rightDoorWall.userData.solid=true;
  zoneBox(0,3.8,-14.7,7,0.3,0.1,materials.dark);
  for (const z of [-5,0,5]) for (const x of [-7,0,7]) makeDesk(x,z);
  zoneBox(0,1.5,-14.5,2.5,3,0.25,materials.wood);
  // Chalkboard, chalk tray, clock and teacher's desk details.
  zoneBox(0,4.7,-14.68,9.5,2.15,0.12,mat(0x173b36));
  zoneBox(0,3.58,-14.55,9.8,0.12,0.32,materials.metal);
  sphere(0,6.35,-14.55,0.42,mat(0xd7d5c9));
  zoneBox(-3.15,2.1,14.72,.35,4.2,.55,materials.wood);
  zoneBox(3.15,2.1,14.72,.35,4.2,.55,materials.wood);
  zoneBox(0,4.15,14.72,6.6,.35,.55,materials.wood);
  const doorPivot=new THREE.Group();doorPivot.position.set(-2.82,0,14.68);doorPivot.userData.zoneObject=true;doorPivot.userData.isOpen=false;doorPivot.userData.targetRotation=0;
  const door=new THREE.Mesh(new THREE.BoxGeometry(5.64,3.8,.16),new THREE.MeshStandardMaterial({color:0x68452e,roughness:.72}));
  door.position.set(2.82,2,.02);door.castShadow=true;door.receiveShadow=true;doorPivot.add(door);scene.add(doorPivot);scene.userData.classDoor=doorPivot;
  const doorGlow=zoneBox(0,.08,13.7,2.8,.06,.22,materials.glow);
  doorGlow.material=new THREE.MeshStandardMaterial({color:0x8bd0ff,emissive:0x3b9bdb,emissiveIntensity:1.4});
  // Scattered school supplies on the nearest desks.
  for (const [x,z] of [[-7,-5],[0,0],[7,5]]) {
    zoneBox(x-0.35,0.98,z,0.38,0.06,0.48,mat(0x314d70));
    zoneBox(x+0.32,0.99,z-0.12,0.18,0.08,0.18,mat(0xb7a36d));
  }
  lamp.intensity=0;
  player.position.set(0,0,7);
  spawnCompanions(-2.2,7.8);
  schoolExitReady=false;
  setObjective("Задача: выйди из класса и пройди по коридору к выходу школы.");
}
function buildExterior(){
 clearZone();scene.background.set(0x9bb7cb);scene.fog=new THREE.Fog(0x9bb7cb,45,145);sun.intensity=2.8;fillLight.intensity=.7;lamp.intensity=0;
 const grass=mat(0x526b4c),asphalt=mat(0x343b43),concrete=mat(0x777b7b);
 zoneBox(0,-.28,38,100,.55,112,grass);zoneBox(0,-.02,23,9,.12,90,asphalt);
 for(const x of [-4.7,4.7])zoneBox(x,.02,23,.16,.03,90,mat(0xe4d9a8));
 zoneBox(0,5,-12,34,10,1.2,materials.wall);zoneBox(0,10.1,-12,35,.45,1.5,materials.wood);
 for(const x of [-13,-8,-3,3,8,13]){
  const win=zoneBox(x,5.8,-11.35,2.7,2.6,.12,materials.glow);win.material=new THREE.MeshPhysicalMaterial({color:0x9dc9e8,roughness:.2,transparent:true,opacity:.48});
  zoneBox(x,5.8,-11.25,.12,2.8,.18,materials.metal);zoneBox(x,5.8,-11.25,2.8,.12,.18,materials.metal);
 }
 zoneBox(0,1.25,-11,5.2,2.5,.7,materials.wood);for(let i=0;i<4;i++)zoneBox(0,.18+i*.22,-8.7+i*.65,7-i*.5,.25,.8,concrete);
 for(const side of [-1,1]){
  for(let z=-2;z<76;z+=8){zoneBox(side*12,1.05,z,.18,2.1,.18,materials.metal);zoneBox(side*12,1.9,z,.22,.12,.22,materials.wood);}
  for(let z=2;z<74;z+=8)zoneBox(side*12,1.15,z+4,.18,.16,8,materials.wood);
  for(let z=5;z<70;z+=13){
   zoneBox(side*7,.55,z,2.6,.18,.65,materials.wood);zoneBox(side*7,.95,z-.25,2.6,.75,.14,materials.wood);
   zoneBox(side*(17+Math.random()*3),1.5,z,.42,3,.42,materials.wood);
   const crown=sphere(side*(17+Math.random()*3),4,z,2.1,mat(0x36563b));crown.scale.set(1,1.25,1);
  }
  for(let z=0;z<66;z+=18){zoneBox(side*9,2.2,z,.12,4.4,.12,materials.metal);sphere(side*9,4.45,z,.34,materials.glow);}
 }
 for(const [x,z,r] of [[-25,74,13],[25,82,16],[0,92,18]]){const hill=sphere(x,2,z,r,mat(0x4c5946));hill.scale.set(1,.65,1.3);}
 zoneBox(-3.4,2.3,88,.8,4.6,1.2,materials.rock);zoneBox(3.4,2.3,88,.8,4.6,1.2,materials.rock);zoneBox(0,4.55,88,7.6,.7,1.4,materials.rock);
 const darkness=zoneBox(0,2.1,88,5.8,3.8,.15,materials.dark);darkness.material=new THREE.MeshBasicMaterial({color:0x05070a});
 player.position.set(0,0,-4);player.rotation.y=0;cameraPitch=0;spawnCompanions(-2,-7);setObjective("Задача: пройди через школьный двор, выйди на дорогу и доберись до входа в пещеру.");
}
function buildCave() {
 clearZone();companions=[];scene.background.set(0x080b12);scene.fog=new THREE.Fog(0x080b12,8,52);
 sun.intensity=.1;fillLight.intensity=.06;
 zoneBox(0,-.3,35,28,.6,170,materials.rock);
 for(const x of [-14,14]){const w=zoneBox(x,4,35,.6,8,170,materials.rock);w.userData.solid=true;}
 zoneBox(0,7,-50,28,1,.6,materials.rock);
 for(let i=0;i<100;i++){const x=(Math.random()-.5)*24,z=-42+Math.random()*112,r=.55+Math.random()*1.25;const rock=sphere(x,6.1+Math.random()*.8,z,r,materials.rock);rock.scale.set(1.3,.72,1.1);rock.userData.zoneObject=true;}
 for(let i=0;i<55;i++){const x=(Math.random()-.5)*23,z=-40+Math.random()*108,h=.7+Math.random()*1.9;const spike=new THREE.Mesh(new THREE.ConeGeometry(.3+Math.random()*.35,h,7),materials.rock);spike.position.set(x,7.05-h/2,z);spike.rotation.z=(Math.random()-.5)*.18;spike.castShadow=true;spike.receiveShadow=true;spike.userData.zoneObject=true;scene.add(spike);}
 // Alternating walls create a real winding labyrinth with narrow passages.
 const mazeWalls=[[-9,-3,10,1],[7,-3,12,1],[-7,10,14,1],[9,10,10,1],[-9,24,10,1],[7,24,12,1],[-7,38,14,1],[9,38,10,1],[-9,52,10,1],[7,52,12,1]];
 for(const [x,z,w,d] of mazeWalls){const wall=zoneBox(x,2.1,z,w,4.2,d,materials.rock);wall.userData.solid=true;}
 for(const [x,z,w,d] of [[-3,4,1,10],[3,17,1,10],[-3,31,1,10],[3,45,1,10],[-3,59,1,10]]){const wall=zoneBox(x,2.1,z,w,4.2,d,materials.rock);wall.userData.solid=true;}
 for(const [x,z] of [[-10,15],[10,30],[-10,45],[10,60]]){const rock=sphere(x,.9,z,1.4,materials.rock);rock.scale.set(1.4,.8,1.1);rock.userData.zoneObject=true;}
 const wet=new THREE.MeshStandardMaterial({color:0x263e50,metalness:.22,roughness:.16,transparent:true,opacity:.72});
 for(const [x,z,r] of [[-8,3,2],[8,18,1.8],[-8,33,2.2],[8,48,1.8],[-8,63,2.1]]){const pool=new THREE.Mesh(new THREE.CircleGeometry(r,28),wet);pool.rotation.x=-Math.PI/2;pool.position.set(x,.012,z);pool.receiveShadow=true;pool.userData.zoneObject=true;scene.add(pool);}
 for(let i=0;i<10;i++){const rock=zoneBox(-4.5+i,.8+(i%3)*.55,-18,1.1,1.5+(i%3)*.9,1.1,materials.rock);rock.userData.solid=true;}
 hideSpots=[];
 for(const [hx,hz] of [[0,-5],[-8,19],[8,42]]){
   const top=zoneBox(hx,.92,hz,2.7,.18,1.55,materials.wood);top.userData.solid=true;
   for(const dx of [-1.18,1.18])for(const dz of [-.62,.62]){
     const leg=zoneBox(hx+dx,.43,hz+dz,.13,.86,.13,materials.metal);leg.userData.solid=true;
   }
   hideSpots.push({x:hx,z:hz,r:2.1});
 }
 const cluePositions=[[-8,7],[8,29],[-8,51]];
  for(const [x,z] of cluePositions){
    const beacon=zoneBox(x,.9,z,.18,1.8,.18,materials.glow);beacon.material=new THREE.MeshStandardMaterial({color:0x79d9ff,emissive:0x168acb,emissiveIntensity:2.2});
    const crystal=sphere(x,1.9,z,.55,materials.glow);crystal.userData.clue=true;crystal.userData.zoneObject=true;
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.9,.055,8,28),materials.glow);ring.rotation.x=Math.PI/2;ring.position.set(x,.16,z);ring.userData.zoneObject=true;scene.add(ring);
    const beaconLight=new THREE.PointLight(0x58caff,1.8,8);beaconLight.position.set(x,2.1,z);beaconLight.userData.zoneObject=true;scene.add(beaconLight);
  }
 const exitL=zoneBox(-2.9,2.5,68,.65,5,.9,materials.rock);exitL.userData.solid=true;
 const exitR=zoneBox(2.9,2.5,68,.65,5,.9,materials.rock);exitR.userData.solid=true;
 zoneBox(0,5.05,68,6.3,.75,.9,materials.rock);zoneBox(0,-.05,85,5.8,.12,36,materials.floor);
 const outsideGlow=zoneBox(0,3.1,76,5.4,5.8,.08,materials.glow);outsideGlow.material=new THREE.MeshBasicMaterial({color:0xd9eaff});
 const exit=zoneBox(0,1.2,72,5.2,2.2,.15,materials.glow);exit.material=new THREE.MeshBasicMaterial({color:0x8bd0ff,transparent:true,opacity:.12,side:THREE.DoubleSide});exit.userData.exit=true;
 for(const x of [-5,5]){const b=zoneBox(x,2,85,.5,4,36,materials.rock);b.userData.solid=true;}
 const monster=new THREE.Group();
  monster.position.set(1,.72,4);
  monster.rotation.x=Math.PI/2; // initially lying on the cave floor
  monster.userData.zoneObject=true;
  monster.userData.aiState="sleeping";
  monster.userData.sleepElapsed=0;
  monster.userData.standElapsed=0;
  monster.userData.wakeElapsed=0;
  monster.userData.wakeReason="";
  monster.userData.sleepRotation=Math.PI/2;
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,1.65,5,10),materials.monster);body.position.y=1.55;body.castShadow=true;monster.add(body);
 const skull=new THREE.Mesh(new THREE.SphereGeometry(.55,18,14),materials.monster);skull.position.set(0,2.85,.04);skull.scale.set(.78,1.28,.82);skull.castShadow=true;monster.add(skull);
 sphere(-.2,2.95,.49,.115,materials.glow,monster);sphere(.2,2.95,.49,.115,materials.glow,monster);
 const jaw=new THREE.Mesh(new THREE.ConeGeometry(.32,.55,7),materials.dark);jaw.position.set(0,2.38,.42);jaw.rotation.x=Math.PI;monster.add(jaw);
 for(const x of [-.32,.32]){
   const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.82,4,8),materials.monster);leg.position.set(x,.48,0);leg.castShadow=true;monster.add(leg);
   const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.12,1.18,4,8),materials.monster);arm.position.set(x*2,1.55,.02);arm.rotation.z=x<0?-.22:.22;arm.castShadow=true;monster.add(arm);
 }
 const shoulderL=sphere(-.62,2.0,0,.25,materials.monster,monster);shoulderL.scale.set(1,1.5,1);
 const shoulderR=sphere(.62,2.0,0,.25,materials.monster,monster);shoulderR.scale.set(1,1.5,1);
 scene.add(monster);scene.userData.monster=monster;
 player.position.set(0,0,-15);spawnCompanions(-1.6,-14);
 lamp.intensity=2.2;lamp.distance=21;lamp.color.set(0xffb56b);
 setObjective("Задача: пройди длинный лабиринт, найди 3 подсказки и отыщи дальний выход.");
}
function setObjective(text){const el=document.querySelector("#objective");el.textContent=text;el.classList.remove("hidden");}
function setPaused(value){
  paused=Boolean(value);
  document.querySelector("#pause-panel")?.classList.toggle("hidden",!paused);
  document.querySelector("#pause-button")?.classList.toggle("hidden",!started||paused);
  if(paused){keys.clear();joystick.set(0,0);smoothMove.set(0,0);document.exitPointerLock?.();}
  else if(started)setHint("Игра продолжается.");
}
function togglePause(){
  if(!started||storySequence||endingScreen||jumpscareActive)return;
  setPaused(!paused);
}
function showStory(title,text,button="Продолжить"){
  document.querySelector("#story-title").classList.remove("ending-title");
  document.querySelector("#story-text").classList.remove("ending-subtitle");
  document.querySelector("#story-title").textContent=title;
  document.querySelector("#story-text").textContent=text;
  document.querySelector("#start-button").textContent=button;
  document.querySelector("#story").classList.remove("hidden");
}
function hideStory(){document.querySelector("#story").classList.add("hidden");}
function setHint(t){document.querySelector("#hint").textContent=t||"";}
function distanceTo(x,z){return Math.hypot(player.position.x-x,player.position.z-z);}
function toggleCrouch(){
  if(!started||zone!=="cave"||storySequence||jumpscareActive)return;
  if(hidden){hidden=false;crouched=false;setHint("Ты выбрался из-под стола.");return;}
  crouched=!crouched;
  const nearby=hideSpots.find(p=>distanceTo(p.x,p.z)<p.r);
  if(crouched&&nearby){hidden=true;player.position.set(nearby.x,0,nearby.z);setHint("Ты спрятался под столом. Не двигайся, пока монстр рядом.");}
  else if(crouched)setHint("Ты присел. Чтобы спрятаться, подойди к столу и нажми C.");
  else setHint("Ты встал.");
}
function interact(){
  if(!started || storySequence || !document.querySelector("#story").classList.contains("hidden") || !document.querySelector("#menu").classList.contains("hidden"))return;
  if(zone==="school" && schoolExitReady && distanceTo(0,40.5)<3.2){
    cutsceneWalking=true; doorIntroActive=true;
    storySequence=[
      {title:"Пост охраны",text:"Охранник поднимает взгляд от журнала. Даня спокойно здоровается, а Боря ждёт рядом."},
      {title:"Можно идти",text:"Охранник проверяет коридор и открывает проход. Вы направляетесь к школьному выходу."},
      {title:"За дверями школы",text:"Тяжёлая дверь закрывается за спиной. Впереди школьный двор и вечерняя дорога."}
    ];
    storyIndex=0; showStory(storySequence[0].title,storySequence[0].text,"Далее"); return;
  }
  if(zone==="school" && distanceTo(0,11.5)<3){
    const door=scene.userData.classDoor;
    if(door && !door.userData.isOpen){
      door.userData.isOpen=true;
      door.userData.targetRotation=-1.45;
      doorIntroActive=false;
      cutsceneWalking=true;
      storySequence=[
        {title:"Последний звонок",text:"Звенит звонок. Даня тихо говорит: «Ну что, собираемся. Сегодня после школы идём вместе»."},
        {title:"Боря",text:"«Только давайте без шума. Охранник ещё не ушёл, а коридор уже пустой»."},
        {title:"Дверь класса",text:"Даня открывает дверь. За ней тянется длинный коридор: шкафчики, раздевалка, другие кабинеты и пост охраны."},
        {title:"В коридоре",text:"Вы выходите из класса. Теперь можно осмотреться и самим дойти до шкафчиков и выхода."}
      ];
      storyIndex=0;
      showStory(storySequence[0].title,storySequence[0].text,"Далее");
      setHint("Сцена: выход из кабинета.");
    } else {
      setHint("Выйди из класса через открытую дверь.");
    }
    return;
  }
  if(zone==="cave"){
    const cluePositions=[[-8,7],[8,29],[-8,51]];
    for(const [x,z] of cluePositions){
      if(distanceTo(x,z)<2.1){
        const clue=scene.children.find(o=>o.userData.clue && o.position.x===x && o.position.z===z);
        if(clue){scene.remove(clue);clueCount++;setObjective("Подсказки найдены: "+clueCount+"/3. Ищи другой выход.");setHint(["На камне выцарапан странный знак.","Ты нашёл старую метку на стене.","Последняя подсказка указывает на узкий проход."][clueCount-1]||"Подсказка найдена.");}
        return;
      }
    }
    if(distanceTo(0,72)<4 && clueCount>=3){
      endingSequenceActive=true;endingScreen=false;cutsceneWalking=true;
      hidden=false;crouched=false;player.position.set(0,0,68.5);player.rotation.y=0;cameraPitch=0;
      setObjective("Глава 1 · Завершение");
      setHint("Вы нашли выход. Последний шаг — наружу.");
      storySequence=[
        {title:"Последний тоннель",text:"Впереди появляется свет. Вы ускоряете шаг и наконец выбираетесь из пещеры. Позади выходит Боря. Кажется, самое страшное уже позади."},
        {title:"Под открытым небом",text:"Холодный воздух, ветер и звёзды. Боря переводит дыхание и вдруг оглядывается: «Подожди… А где Даня?» Вы смотрите друг на друга. Дани рядом нет."},
        {title:"Мы забыли Даню…",text:"Вы вспоминаете, что Даня шёл последним. Похоже, вы оставили его где-то внутри пещеры. Из темноты доносится едва слышный голос: «Эй… Вы где?» Боря шепчет: «Нам нужно за ним вернуться…»"},
        {title:"Продолжение следует",text:"Вы оборачиваетесь к чёрному входу. На этот раз пещера кажется ещё страшнее. Даня остался там. И ваша история ещё не закончена…"}
      ];
      storyIndex=0;showStory(storySequence[0].title,storySequence[0].text,"Далее");return;
    }
    if(distanceTo(0,72)<4){setHint("Выход найден, но проход не откроется. Осталось подсказок: "+(3-clueCount)+".");return;}
    if(scene.userData.monster && distanceTo(scene.userData.monster.position.x,scene.userData.monster.position.z)<7){setHint("Монстр рядом! Уходи в боковой тоннель и продолжай путь.");return;}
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
  if(endingScreen){
    endingScreen=false;endingSequenceActive=false;storySequence=null;storyIndex=0;
    cutsceneWalking=false;started=false;zone="school";clueCount=0;buildSchool();
    hideStory();document.querySelector("#exit-button")?.classList.add("hidden");document.querySelector("#menu").classList.remove("hidden");
    setHint("Глава 1 завершена. Спасибо за игру!");return;
  }
  if(storySequence){
    storyIndex++;
    if(storyIndex<storySequence.length)showStory(storySequence[storyIndex].title,storySequence[storyIndex].text,"Далее");
    else if(endingSequenceActive){
      endingSequenceActive=false;endingScreen=true;storySequence=null;storyIndex=0;
      cutsceneWalking=false;started=false;
      showStory("ABANDONED","ГЛАВА 1 ЗАВЕРШЕНА · ДАНЯ ОСТАЛСЯ В ПЕЩЕРЕ · ГЛАВА 2 — COMING SOON","В меню");
      document.querySelector("#exit-button")?.classList.remove("hidden");
      document.querySelector("#story-title").classList.add("ending-title");
      document.querySelector("#story-text").classList.add("ending-subtitle");
    }
    else if(doorIntroActive){
      doorIntroActive=false;cutsceneWalking=true;storySequence=null;
      zone="exterior";buildExterior();
      storySequence=[
        {title:"Школьный двор",text:"За спиной остаётся школа. Даня поправляет рюкзак, а Боря оглядывается на окна второго этажа."},
        {title:"Дорога",text:"Вы проходите мимо ограды и фонарей. Вечер становится прохладнее, впереди почти никого нет."},
        {title:"За городом",text:"Даня ведёт вас по старой дороге к склону за деревьями. Боря всё чаще смотрит по сторонам."},
        {title:"Заброшенный вход",text:"Перед вами тёмный проход между скалами. Даня включает фонарь: «Держимся вместе»."}
      ];
      storyIndex=0;showStory(storySequence[0].title,storySequence[0].text,"Далее");
    } else if(zone==="school" && !schoolExitReady){
      cutsceneWalking=false;storySequence=null;hideStory();
      setHint("Теперь сам пройди по коридору к посту охраны и нажми E у выхода.");
    } else if(zone==="school"){
      cutsceneWalking=true;storySequence=null;zone="exterior";buildExterior();
      storySequence=[
       {title:"Школьный двор",text:"Дверь за вами закрывается. На улице уже вечер. Даня ждёт у ступенек, а Боря поправляет рюкзак."},
       {title:"Дорога домой… почти",text:"Вы проходите мимо ограды, скамеек и фонарей. Вместо поворота домой Даня ведёт вас к старой дороге."},
       {title:"За городом",text:"Асфальт сменяется грунтовой дорогой. Впереди виден склон, деревья и тёмный проём в скале."},
       {title:"У входа в пещеру",text:"Вы остановились перед настоящим каменным проходом. Фонарь освещает мокрые стены. Пора заходить."}
      ];storyIndex=0;showStory(storySequence[0].title,storySequence[0].text,"Далее");
    } else if(zone==="exterior"){
      cutsceneWalking=false;storySequence=null;zone="cave";buildCave();
      storySequence=[
        {title:"Грохот позади!",text:"В глубине пещеры раздаётся грохот. Камни обрушились и закрыли вход. Боря: «Мы здесь заперты!»"},
        {title:"Кто-то в темноте",text:"Вдалеке мелькает высокая тень. Даня шепчет: «Это, наверное, просто эхо…» Но из темноты слышатся тяжёлые шаги."},
        {title:"Найти другой выход",text:"Теперь путь только вперёд. Ищите три подсказки, исследуйте боковые проходы и не теряйте друзей из виду."}
      ];storyIndex=0;showStory(storySequence[0].title,storySequence[0].text,"Далее");
    } else {cutsceneWalking=false;storySequence=null;hideStory();setHint("Исследуй лабиринт. Светящиеся маяки показывают места трёх подсказок.");}
    return;
  }
  if(!started){
    if(zone!=="school"){zone="school";clueCount=0;buildSchool();}
    started=true;hideStory();document.querySelector("#menu").classList.remove("hidden");
    touchControls?.classList.remove("hidden");
    setHint("Выбери «Начать одиночную игру» или войди через Chatly ID для онлайна.");
    requestLandscape();
  } else if(zone==="cave"){hideStory();} else {
    zone="school";clueCount=0;buildSchool();hideStory();started=true;requestLandscape();
  }
});
document.querySelector("#exit-button")?.addEventListener("click",()=>{
  if(window.uchiApp?.quit){window.uchiApp.quit();return;}
  // Browsers intentionally prevent ordinary pages from closing their own tabs.
  // Leave fullscreen first and show a clear, accessible exit instruction.
  document.exitFullscreen?.().catch?.(()=>{});
  document.querySelector("#exit-help")?.classList.remove("hidden");
  document.querySelector("#exit-return-button")?.classList.remove("hidden");
  document.querySelector("#exit-button")?.classList.add("hidden");
  setHint("Выход из ABANDONED");
});
document.querySelector("#exit-return-button")?.addEventListener("click",()=>{
  document.querySelector("#exit-help")?.classList.add("hidden");
  document.querySelector("#exit-return-button")?.classList.add("hidden");
  document.querySelector("#exit-button")?.classList.remove("hidden");
  setHint("Можно продолжить игру или закрыть вкладку браузера.");
});
document.querySelector("#join-button").addEventListener("click",()=>{
  if (!chatlyUsername) { setHint("Для онлайн-игры войди через Chatly ID."); return; }
  document.querySelector("#menu").classList.add("hidden");
  connectMultiplayer();
});
const graphicsSelector = document.querySelector("#graphics-quality");
graphicsSelector?.addEventListener("change", () => {
  graphicsMode = graphicsSelector.value;
  if (graphicsMode === "auto") chooseAutomaticGraphics();
  else applyGraphicsLevel(Number(graphicsMode));
});
applyGraphicsLevel(graphicsLevel);
document.querySelector("#solo-button").addEventListener("click",()=>{
  setPaused(false);
  document.querySelector("#menu").classList.add("hidden");
  document.querySelector("#connection").textContent="Одиночная игра";
  touchControls?.classList.remove("hidden");
  requestLandscape();
});
document.querySelector("#interact-touch").addEventListener("click",interact);
addEventListener("keydown",e=>{if(e.code==="Escape"){e.preventDefault();togglePause();return;}if(paused)return;keys.add(e.code);if(e.code==="KeyE")interact();});
addEventListener("keyup",e=>keys.delete(e.code));
addEventListener("keydown",e=>{if(!paused&&e.code==="KeyC"&&!e.repeat)toggleCrouch();});
document.querySelector("#crouch-touch")?.addEventListener("click",toggleCrouch);
document.querySelector("#pause-button")?.addEventListener("click",togglePause);
document.querySelector("#resume-button")?.addEventListener("click",()=>setPaused(false));
document.querySelector("#restart-button")?.addEventListener("click",()=>{
  setPaused(false);started=false;storySequence=null;storyIndex=0;endingScreen=false;endingSequenceActive=false;
  cutsceneWalking=false;doorIntroActive=false;schoolExitReady=false;clueCount=0;zone="school";buildSchool();
  document.querySelector("#pause-button")?.classList.add("hidden");document.querySelector("#menu")?.classList.add("hidden");
  showStory("Заброшенное место","Урок закончился. Друзья собрались после школы и решили проверить старую пещеру за городом.","Начать главу");
});
renderer.domElement.addEventListener("click",()=>{
  if(matchMedia("(pointer:fine)").matches && started) renderer.domElement.requestPointerLock?.();
});
addEventListener("mousemove",e=>{
  if(document.pointerLockElement!==renderer.domElement || !started || cutsceneWalking)return;
  player.rotation.y += e.movementX*.0022;
  cameraPitch=THREE.MathUtils.clamp(cameraPitch-e.movementY*.002,-1,1);
});
renderer.domElement.addEventListener("pointerdown",e=>{
  if(!matchMedia("(pointer:coarse)").matches || !started || e.clientX<innerWidth*.48)return;
  touchLookPointer=e.pointerId;lastTouchLookX=e.clientX;lastTouchLookY=e.clientY;
  renderer.domElement.setPointerCapture?.(e.pointerId);
});
renderer.domElement.addEventListener("pointermove",e=>{
  if(e.pointerId!==touchLookPointer)return;
  const dx=e.clientX-lastTouchLookX,dy=e.clientY-lastTouchLookY;
  lastTouchLookX=e.clientX;lastTouchLookY=e.clientY;
  if(!cutsceneWalking){player.rotation.y+=dx*.0048;cameraPitch=THREE.MathUtils.clamp(cameraPitch-dy*.0035,-1,1);}
});
const stopTouchLook=e=>{if(e.pointerId===touchLookPointer)touchLookPointer=null;};
renderer.domElement.addEventListener("pointerup",stopTouchLook);
renderer.domElement.addEventListener("pointercancel",stopTouchLook);

buildSchool();
function triggerJumpscare(){
  if(jumpscareActive)return;
  jumpscareActive=true;
  const scare=document.querySelector("#jumpscare");
  scare?.classList.remove("hidden");scare?.classList.add("active");
  try{
    const AC=window.AudioContext||window.webkitAudioContext,ac=new AC();
    const osc=ac.createOscillator(),gain=ac.createGain();
    osc.type="sawtooth";osc.frequency.setValueAtTime(105,ac.currentTime);osc.frequency.exponentialRampToValueAtTime(32,ac.currentTime+.5);
    gain.gain.setValueAtTime(.0001,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.28,ac.currentTime+.035);gain.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.72);
    osc.connect(gain);gain.connect(ac.destination);osc.start();osc.stop(ac.currentTime+.74);setTimeout(()=>ac.close(),1000);
  }catch{}
  setTimeout(()=>{
    scare?.classList.remove("active");scare?.classList.add("hidden");
    jumpscareActive=false;caught=false;zone="cave";clueCount=0;buildCave();started=false;
    showStory("Тебя поймали…","Монстр внезапно выскочил из темноты. Попробуй снова: приседай и прячься под столами, когда он приближается.","Начать заново");
  },950);
}
const clock=new THREE.Clock();
let sendTimer=0;
let performanceElapsed=0;
let performanceFrames=0;
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),0.05);
  if(paused){renderer.render(scene,camera);return;}
  const gameMenuOpen = !document.querySelector("#menu").classList.contains("hidden");
  if (graphicsMode === "auto" && started && !gameMenuOpen) {
    performanceElapsed += dt;
    performanceFrames++;
    if (performanceElapsed >= 4) {
      const measuredFps = performanceFrames / performanceElapsed;
      if (measuredFps < 27 && graphicsLevel > 0) {
        applyGraphicsLevel(0);
        setHint("Автооптимизация: включена низкая графика для плавной игры.");
      } else if (measuredFps < 39 && graphicsLevel > 1) {
        applyGraphicsLevel(1);
        setHint("Автооптимизация: графика снижена, чтобы уменьшить лаги.");
      }
      performanceElapsed = 0;
      performanceFrames = 0;
    }
  }
  const keyX = (keys.has("KeyD")||keys.has("ArrowRight")?1:0) - (keys.has("KeyA")||keys.has("ArrowLeft")?1:0);
  const keyY = (keys.has("KeyW")||keys.has("ArrowUp")?1:0) - (keys.has("KeyS")||keys.has("ArrowDown")?1:0);
  const targetMove = new THREE.Vector2(keyX + joystick.x, keyY + joystick.y);
  if (targetMove.length() > 1) targetMove.normalize();
  const smoothing = 1 - Math.exp(-dt * (targetMove.lengthSq() > 0.001 ? 9 : 7));
  smoothMove.lerp(targetMove, smoothing);
  if (smoothMove.lengthSq() < 0.0004 && targetMove.lengthSq() === 0) smoothMove.set(0, 0);
  const menuOpen = !document.querySelector("#menu").classList.contains("hidden");
  const storyOpen = !document.querySelector("#story").classList.contains("hidden");
  const moving = started && !hidden && !menuOpen && !storyOpen && !cutsceneWalking && smoothMove.lengthSq() > 0.0025;
  if (moving) {
    const speed = hidden ? 0 : crouched ? 1.65 : keys.has("ShiftLeft") ? 6.0 : 3.7;
    // First-person controls: screen-right is world -X when facing +Z.
    const forward = new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));
    const right = new THREE.Vector3(-forward.z,0,forward.x);
    const v = right.multiplyScalar(smoothMove.x).add(forward.multiplyScalar(smoothMove.y));
    const nextX=THREE.MathUtils.clamp(player.position.x+v.x*speed*dt,-12,12);
    const schoolMaxZ=scene.userData.classDoor?.userData.isOpen?43:13;
    const nextZ=THREE.MathUtils.clamp(player.position.z+v.z*speed*dt,zone==="school"?-12:zone==="exterior"?-12:-21,zone==="school"?schoolMaxZ:zone==="exterior"?96:104);
    if(zone==="cave"||zone==="school"||zone==="exterior"){
      let blocked=scene.children.some(o=>o.userData.solid && Math.abs(nextX-o.position.x)<((o.geometry?.parameters?.width||1)/2+.55) && Math.abs(nextZ-o.position.z)<((o.geometry?.parameters?.depth||1)/2+.55));
      if(zone==="school"&&!scene.userData.classDoor?.userData.isOpen&&Math.abs(nextZ-14.68)<.72&&Math.abs(nextX)<2.95)blocked=true;
      if(!blocked){player.position.x=nextX;player.position.z=nextZ;}
    } else {player.position.x=nextX;player.position.z=nextZ;}
    // Keep first-person view facing down the corridor; horizontal input strafes.
    const swing = Math.sin(performance.now() * 0.012) * Math.min(0.35, smoothMove.length() * 0.35);
    armL.rotation.x = swing; armR.rotation.x = -swing; legL.rotation.x = -swing; legR.rotation.x = swing;
  } else {
    armL.rotation.x *= 0.82; armR.rotation.x *= 0.82;
    legL.rotation.x *= 0.82; legR.rotation.x *= 0.82;
  }
  if(zone==="school"&&started&&!storySequence&&scene.userData.classDoor?.userData.isOpen&&player.position.z>16&&!schoolExitReady){
    schoolExitReady=true;
    cutsceneWalking=false;
    setObjective("Задача: пройди по коридору мимо шкафчиков и раздевалки к посту охраны и школьному выходу.");
    setHint("Ты вышел из класса. Охранник впереди, выход в конце коридора.");
  }
  document.querySelector("#hud")?.classList.toggle("cinematic",cutsceneWalking);
  const landscapeCamera=innerWidth>innerHeight;
  let target,look;
  if(cutsceneWalking&&storySequence){
    player.visible=true;
    const shot=storyIndex%4,side=shot===0?-1:shot===1?1:shot===2?-.7:.7;
    const distance=shot===0?10:shot===1?7:shot===2?8:6;
    const height=shot===0?6.2:shot===1?3.2:shot===2?4.8:3.5;
    target=new THREE.Vector3(player.position.x+side*distance,height,player.position.z+(shot===0?distance:shot===1?distance*.45:-distance*.8));
    look=new THREE.Vector3(player.position.x,1.25,player.position.z+(shot===0?1:shot===1?-.7:2.4));
    camera.fov=shot===0?58:shot===1?48:54;
  }else{
    const menuVisible = !document.querySelector("#menu").classList.contains("hidden");
    const storyVisible = !document.querySelector("#story").classList.contains("hidden");
    const firstPerson = started && !menuVisible && !storyVisible;
    player.visible = !firstPerson;
    if(firstPerson){
      const forward = new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));
      target = new THREE.Vector3(player.position.x,hidden?0.68:crouched?1.05:1.68,player.position.z);
      look = target.clone().add(forward.multiplyScalar(6));
      look.y += cameraPitch;
      camera.fov = landscapeCamera ? 78 : 82;
    }else{
      target=new THREE.Vector3(player.position.x,landscapeCamera?3.65:4.5,player.position.z-(landscapeCamera?7.5:9.2));
      look=new THREE.Vector3(player.position.x,1.2,player.position.z+1.5);
      camera.fov=landscapeCamera?68:76;
    }
  }
  camera.position.lerp(target,1-Math.pow(0.001,dt));
  camera.updateProjectionMatrix();camera.lookAt(look);
  if(zone==="school"&&started&&distanceTo(0,11.5)<3)setHint(scene.userData.classDoor?.userData.isOpen?"🚪 Дверь открыта — выходи":"🚪 Закрытая дверь — нажми «Действие»");
  else if(zone==="cave"&&started&&!storySequence){
    if(distanceTo(0,72)<4)setHint(clueCount>=3?"🌤️ Выход открыт — нажми E / «Действие», чтобы выбраться":"🚧 Выход впереди закрыт. Подсказки: "+clueCount+"/3");
    else if(clueCount<3){const near=[[-8,7],[8,29],[-8,51]].find(([x,z])=>distanceTo(x,z)<3);if(near)setHint("✨ Подсказка рядом — нажми E / «Действие», чтобы изучить");}
  }
  if (zone === "cave") {
    lamp.position.set(player.position.x, 2.8, player.position.z);
    lamp.intensity = 2.25 + Math.sin(performance.now() * 0.004) * 0.12;
  }
  if(cutsceneWalking&&zone==="school"){
    const pathZ=storyIndex<3?10.2:storyIndex<5?22.5:storyIndex<7?25.5:storyIndex===8?41:35;
    const pathX=storyIndex>=5&&storyIndex<7?7.4:0;
    companions.forEach((friend,i)=>{
      friend.position.lerp(new THREE.Vector3(pathX+(i===0?-1.5:1.5),0,pathZ+i*.65),1-Math.exp(-dt*1.15));
      if(friend.userData.backpack)friend.userData.backpack.visible=storyIndex>=5;
      friend.rotation.y=0;
      const swing=Math.sin(performance.now()*.009+i)*.48;
      friend.userData.arms?.forEach((arm,j)=>arm.rotation.x=j===0?swing:-swing);
      friend.userData.legs?.forEach((leg,j)=>leg.rotation.x=j===0?-swing:swing);
    });
    const playerTargetZ=storyIndex<3?15.7:storyIndex<5?22.2:storyIndex<7?25.5:storyIndex===8?41:35;
    const playerTargetX=storyIndex>=5&&storyIndex<7?6.7:0;
    player.position.x=THREE.MathUtils.damp(player.position.x,playerTargetX,1.05,dt);
    player.position.z=THREE.MathUtils.damp(player.position.z,playerTargetZ,1.05,dt);
    if(storyIndex>=7){
      torso.material=mat(0x456d83);
      armL.material=torso.material;armR.material=torso.material;
      companions.forEach((friend,i)=>{
        const shirt=mat(i===0?0x536d86:0x6a6654);
        friend.children.forEach((part,index)=>{if(index===0||index===2||index===3)part.material=shirt;});
      });
    }
    const walk=Math.sin(performance.now()*.009)*.42;
    armL.rotation.x=walk;armR.rotation.x=-walk;legL.rotation.x=-walk;legR.rotation.x=walk;
  }
  if(scene.userData.classDoor){
    const door=scene.userData.classDoor;
    door.rotation.y=THREE.MathUtils.damp(door.rotation.y,door.userData.targetRotation||0,5,dt);
  }
  if(cutsceneWalking&&zone==="exterior"){
    player.position.z=Math.min(96,player.position.z+dt*1.45);
    const swing=Math.sin(performance.now()*.011)*.48;
    armL.rotation.x=swing;armR.rotation.x=-swing;legL.rotation.x=-swing;legR.rotation.x=swing;
    companions.forEach((friend,i)=>{
      friend.position.lerp(new THREE.Vector3(player.position.x+(i===0?-1.7:1.7),0,player.position.z-1.8-i*.5),1-Math.exp(-dt*1.8));
      const phase=performance.now()*.009+i;
      friend.userData.arms?.forEach((arm,j)=>arm.rotation.x=j===0?Math.sin(phase)*.48:-Math.sin(phase)*.48);
      friend.userData.legs?.forEach((leg,j)=>leg.rotation.x=j===0?-Math.sin(phase)*.48:Math.sin(phase)*.48);
      friend.rotation.y=0;
    });
  }
  if(started&&!cutsceneWalking){
    const monster=zone==="cave"?scene.userData.monster:null;
    companions.forEach((friend,i)=>{
      const offset=friend.userData.followOffset||new THREE.Vector3(i?1.8:-1.8,0,2.5);
      const followPoint=new THREE.Vector3(player.position.x+offset.x,0,player.position.z+offset.z);
      const monsterDistance=monster?friend.position.distanceTo(monster.position):Infinity;
      const monsterAlert=monster?.userData?.aiState==="waking"||monster?.userData?.aiState==="chasing";
      const frightened=monsterAlert&&monsterDistance<15;
      friend.userData.frightened=frightened;
      if(frightened){
        // NPCs notice the creature, turn toward it and run away instead of calmly following.
        const away=new THREE.Vector3(friend.position.x-monster.position.x,0,friend.position.z-monster.position.z).normalize();
        const panicTarget=friend.position.clone().addScaledVector(away,Math.max(4,16-monsterDistance));
        friend.position.lerp(panicTarget,1-Math.exp(-dt*3.4));
        friend.rotation.y=Math.atan2(monster.position.x-friend.position.x,monster.position.z-friend.position.z);
        const panic=performance.now()*.018+i*2;
        friend.userData.arms?.forEach((arm,j)=>{
          arm.rotation.x=Math.sin(panic+j)*.22;
          arm.rotation.z=(j===0?-.95:.95)+Math.sin(panic)*.12;
        });
        friend.userData.legs?.forEach((leg,j)=>leg.rotation.x=(j===0?-1:1)*Math.sin(panic)*.72);
        friend.position.y=Math.abs(Math.sin(panic*1.4))*.07;
      }else{
        const dist=friend.position.distanceTo(followPoint);
        if(dist>1.15){
          friend.position.lerp(followPoint,1-Math.exp(-dt*(dist>7?2.8:1.35)));
          friend.rotation.y=Math.atan2(followPoint.x-friend.position.x,followPoint.z-friend.position.z);
        }else{
          const t=performance.now()*.0007+(friend.userData.wanderSeed||0);
          friend.position.x+=Math.sin(t)*dt*.12;friend.position.z+=Math.cos(t*1.2)*dt*.1;
        }
        const walk=performance.now()*.009+i;
        friend.userData.arms?.forEach((arm,j)=>{arm.rotation.z*=.78;arm.rotation.x=j===0?Math.sin(walk)*.38:-Math.sin(walk)*.38;});
        friend.userData.legs?.forEach((leg,j)=>leg.rotation.x=j===0?-Math.sin(walk)*.42:Math.sin(walk)*.42);
        friend.position.y=Math.sin(performance.now()*.004+(friend.userData.wanderSeed||0))*.025;
      }
    });
  }
  if(zone==="cave"&&scene.userData.monster){
    const m=scene.userData.monster;
    const dx=player.position.x-m.position.x,dz=player.position.z-m.position.z;
    const d=Math.hypot(dx,dz);
    // Обычная ходьба считается осторожной. Монстр реагирует на бег или близость.
    const loudMovement=moving&&!hidden&&!crouched&&keys.has("ShiftLeft");
    const carelessClose=!hidden&&!crouched&&d<6.5;
    if(m.userData.aiState==="sleeping"){
      m.userData.sleepElapsed+=dt;
      if(m.userData.sleepElapsed>=5){
        m.userData.aiState="standing";
        m.userData.standElapsed=0;
        setHint("Монстр начинает медленно подниматься…");
      }
    }
    if(m.userData.aiState==="standing") m.userData.standElapsed+=dt;
    // Бег или опасно близкое приближение запускают пробуждение на 3 секунды.
    if((m.userData.aiState==="sleeping"||m.userData.aiState==="standing")&&(loudMovement||carelessClose)){
      m.userData.aiState="waking";
      m.userData.wakeElapsed=0;
      m.userData.wakeReason=loudMovement?"noise":"nearby";
      setHint("Кажется, монстр услышал тебя… Тише!");
    }
    if(m.userData.aiState==="waking"){
      m.userData.wakeElapsed+=dt;
      if(m.userData.wakeElapsed>=3){
        m.userData.aiState="chasing";
        setHint("Монстр проснулся! Беги и ищи укрытие!");
      }
    }
    if(m.userData.aiState==="sleeping"){
      m.rotation.x=Math.PI/2;
      m.position.y=.72;
      m.rotation.y=0;
    }else if(m.userData.aiState==="standing"||m.userData.aiState==="waking"){
      const rise=m.userData.aiState==="standing"
        ?THREE.MathUtils.clamp(m.userData.standElapsed/1.4,0,1)
        :THREE.MathUtils.clamp(m.userData.wakeElapsed/1.5,0,1);
      m.rotation.x=THREE.MathUtils.lerp(Math.PI/2,0,rise);
      m.position.y=THREE.MathUtils.lerp(.72,0,rise);
      m.rotation.y=Math.atan2(dx,dz);
    }else if(m.userData.aiState==="chasing"){
      m.rotation.x=0;
      m.position.y=Math.abs(Math.sin(performance.now()*.006))*.08;
      m.rotation.y=Math.atan2(dx,dz);
      if(!hidden&&d<34&&d>1.35){
        const chaseSpeed=5.15,nx=m.position.x+dx/d*chaseSpeed*dt,nz=m.position.z+dz/d*chaseSpeed*dt;
        const blockedAt=(x,z)=>scene.children.some(o=>o.userData.solid&&Math.abs(x-o.position.x)<((o.geometry?.parameters?.width||1)/2+.65)&&Math.abs(z-o.position.z)<((o.geometry?.parameters?.depth||1)/2+.65));
        if(!blockedAt(nx,m.position.z))m.position.x=nx;
        if(!blockedAt(m.position.x,nz))m.position.z=nz;
      }
      if(d<1.65&&started&&!storySequence&&!hidden&&!caught){
        caught=true;started=false;cutsceneWalking=false;hidden=false;triggerJumpscare();
      }
    }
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
  addEventListener("load", () => navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(registration => registration.update()).catch(err => console.warn("PWA offline cache:", err)));
}