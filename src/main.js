import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import rabbitUrl from './assets/bunny-cute.glb?url';
import carrotUrl from './assets/carrot.glb?url';
const scene = new THREE.Scene();
scene.background = new THREE.Color('#91dafa');
scene.fog = new THREE.Fog('#91dafa', 20, 65);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.appendChild(renderer.domElement);

// Lighting
scene.add(new THREE.HemisphereLight(0xffffff, 0x629b52, 2));

const sun = new THREE.DirectionalLight('#fff2df', 1.8);
sun.position.set(-8, 15, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

// Materials
const mat = (color, roughness = 0.8) =>
  new THREE.MeshStandardMaterial({ color, roughness });

const grassMat = mat('#71c95c');
const white = mat('#fff6e9');
const pink = mat('#ef9eae');
const brown = mat('#765039');
const green = mat('#318b42');
const darkGreen = mat('#236d38');

// Ground
const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), grassMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Garden path
const path = new THREE.Mesh(new THREE.PlaneGeometry(5, 100), mat('#e8d19d'));
path.rotation.x = -Math.PI / 2;
path.position.y = 0.025;
scene.add(path);

// Soft cartoon garden trees
// Shared geometry and materials to reduce memory usage
const trunkGeo = new THREE.CylinderGeometry(0.17, 0.3, 1.8, 12);
const canopyGeo = new THREE.SphereGeometry(1, 20, 14);
const blossomGeo = new THREE.SphereGeometry(1, 10, 8);

const trunkMat = new THREE.MeshStandardMaterial({
  color: '#956544',
  roughness: 1,
});

const canopyMats = ['#75bc62', '#8acb70', '#65ae59'].map(
  (color) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 1,
    })
);

const blossomMats = ['#f7b7ca', '#ffd0dd', '#ed9fbc'].map(
  (color) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 1,
    })
);

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function makeTree(x, z, scale = 1, shadows = true) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.9;
  tree.add(trunk);

  // Short branches tucked into the crown
  for (const side of [-1, 1]) {
    const branch = new THREE.Mesh(trunkGeo, trunkMat);
    branch.scale.set(0.48, 0.5, 0.48);
    branch.position.set(side * 0.25, 1.55, 0);
    branch.rotation.z = -side * 0.55;
    tree.add(branch);
  }

  const leafyMaterial = pick(canopyMats);

  // Overlapping rounded shapes instead of sharp low-poly faces
  const puffs = [
    [0, 2.6, 0, 1.35, 1.1, 1.2],
    [-0.85, 2.3, 0.1, 0.85, 0.8, 0.9],
    [0.85, 2.4, 0.05, 0.9, 0.85, 0.9],
    [0.1, 2.35, 0.75, 0.95, 0.85, 0.85],
    [-0.15, 3.05, -0.1, 0.9, 0.75, 0.85],
  ];

  for (const [px, py, pz, sx, sy, sz] of puffs) {
    const puff = new THREE.Mesh(canopyGeo, leafyMaterial);
    puff.position.set(px, py, pz);
    puff.scale.set(sx, sy, sz);
    tree.add(puff);
  }

  // Pink blossom clusters on some foreground trees only
  if (shadows && Math.random() < 0.55) {
    const blossomMaterial = pick(blossomMats);

    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const flower = new THREE.Mesh(blossomGeo, blossomMaterial);

      flower.position.set(
        Math.cos(angle) * 1.15,
        2.7 + Math.sin(angle * 2) * 0.35,
        Math.sin(angle) * 1.05
      );

      flower.scale.set(0.32, 0.25, 0.3);
      tree.add(flower);
    }
  }

  tree.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = shadows;
      object.receiveShadow = shadows;
    }
  });

  tree.position.set(x, 0, z);
  tree.rotation.y = Math.random() * Math.PI * 2;
  tree.scale.setScalar(scale * (0.9 + Math.random() * 0.2));

  scene.add(tree);
}

// Garden trees beside the path
for (let z = -48; z < 24; z += 9) {
  makeTree(-7, z, 1.05);
  makeTree(7, z + 4, 1.15);
}

// Background trees: fewer trees, no shadow casting
for (let z = -56; z < 24; z += 10) {
  makeTree(-12 - Math.random() * 3, z, 1.3, false);
  makeTree(12 + Math.random() * 3, z + 5, 1.4, false);
}

// Bunny character

// Bunny character - Real 3D GLB model
const bunny = new THREE.Group();
scene.add(bunny);

const ears = [];
const feet = [];
let rabbitMixer = null;
const rabbitActions = {};
let currentRabbitAction = null;

function playRabbitAnimation(name) {
  const nextAction = rabbitActions[name];

  if (!nextAction || nextAction === currentRabbitAction) return;

  if (currentRabbitAction) {
    currentRabbitAction.fadeOut(0.2);
  }

  nextAction.reset().fadeIn(0.2).play();
  currentRabbitAction = nextAction;
}

const bunnyLoader = new GLTFLoader();
bunnyLoader.load(
  rabbitUrl,

  (gltf) => {
    const rabbitModel = gltf.scene;
    rabbitModel.traverse((obj) => {
      console.log('Rabbit part:', obj.name, '| Type:', obj.type);
    });
    console.log(
      'Rabbit animations:',
      gltf.animations.map((a) => a.name)
    );

    // ★ NEW: Model size - make the rabbit exactly RABBIT_HEIGHT tall (metres)
    const RABBIT_HEIGHT = 1.3;
    const box = new THREE.Box3().setFromObject(rabbitModel);
    const modelHeight = box.max.y - box.min.y;
    rabbitModel.scale.setScalar(RABBIT_HEIGHT / modelHeight);
    console.log('Rabbit original height:', modelHeight.toFixed(3), 'm');

    // Enable shadows
    rabbitModel.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.frustumCulled = false; // ★ NEW: stops the rabbit disappearing at screen edges
      }
    });

    // Find animated body parts
    const leftEar = rabbitModel.getObjectByName('LeftEar');
    const rightEar = rabbitModel.getObjectByName('RightEar');

    if (leftEar) ears.push(leftEar);
    if (rightEar) ears.push(rightEar);

    // Add real rabbit to game
    bunny.add(rabbitModel);
    // Prepare the animations included in the GLB
    rabbitMixer = new THREE.AnimationMixer(rabbitModel);

    gltf.animations.forEach((clip) => {
      rabbitActions[clip.name] = rabbitMixer.clipAction(clip);
    });

    // Start with the standing animation
    playRabbitAnimation('Idle');

    console.log('Real 3D Rabbit loaded!');
  },

  undefined,

  (error) => {
    console.error('Rabbit loading error:', error);
  }
);

bunny.position.set(0, 0, 2);

// Carrots - loaded from GLB
const carrots = [];
const carrotLoader = new GLTFLoader();

carrotLoader.load(
  carrotUrl,

  (gltf) => {
    const carrotTemplate = gltf.scene;

    // Measure the model before resizing
    carrotTemplate.updateMatrixWorld(true);

    const originalBox = new THREE.Box3().setFromObject(carrotTemplate);
    const originalHeight = originalBox.max.y - originalBox.min.y;

    if (!Number.isFinite(originalHeight) || originalHeight <= 0) {
      console.error('Carrot model has invalid height.');
      return;
    }

    // Suggested size in the game, including the leaves
    const CARROT_HEIGHT = 1.0;
    carrotTemplate.scale.multiplyScalar(CARROT_HEIGHT / originalHeight);

    // Center the model horizontally and place its bottom at ground level
    carrotTemplate.updateMatrixWorld(true);

    const resizedBox = new THREE.Box3().setFromObject(carrotTemplate);
    const center = resizedBox.getCenter(new THREE.Vector3());

    carrotTemplate.position.x -= center.x;
    carrotTemplate.position.z -= center.z;
    carrotTemplate.position.y -= resizedBox.min.y;

    // Preserve the model's original colors and materials
    carrotTemplate.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    function makeCarrot(x, z) {
      // Keep the group structure used by the existing collection code
      const carrot = new THREE.Group();
      const model = carrotTemplate.clone(true);

      carrot.add(model);
      carrot.position.set(x, 0, z);

      scene.add(carrot);
      carrots.push(carrot);
    }

    // Same number and placement pattern as before
    for (let i = 0; i < 12; i++) {
      makeCarrot((Math.random() - 0.5) * 7, -i * 4 - 3);
    }

    console.log('Carrot GLB loaded successfully!');
  },

  undefined,

  (error) => {
    console.error('Carrot loading error:', error);
  }
);

// Flowers
for (let i = 0; i < 90; i++) {
  const flower = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 8, 8),
    mat(['#fff2a0', '#ffb4cf', '#ffffff'][i % 3])
  );
  flower.position.set(
    (Math.random() > 0.5 ? 1 : -1) * (4 + Math.random() * 8),
    0.17,
    Math.random() * -60
  );
  flower.scale.y = 0.65;
  scene.add(flower);
}

// User interface
const ui = document.createElement('div');
ui.innerHTML = `
<div id="score">⭐ 0 / 12</div>
<div id="hint">🐰 اجمع الجزر في الحديقة!</div>
<div id="controls">
  <button data-d="left">⬅️</button>
  <button data-d="up">⬆️</button>
  <button data-d="right">➡️</button>
  <button data-d="down">⬇️</button>
  <button data-jump="true">🐰 JUMP</button>
</div>
`;
document.body.appendChild(ui);

const style = document.createElement('style');
style.textContent = `
#score {
 position:fixed;top:18px;left:15px;
 background:#fff1c9;color:#68441d;
 padding:12px 19px;border-radius:16px;
 font:bold 19px system-ui;
 box-shadow:0 3px 8px #0002;
}
#hint {
 position:fixed;top:18px;right:12px;
 background:#ffffffdf;color:#315e37;
 padding:12px;border-radius:15px;
 font:bold 14px system-ui;
}
#controls {
 position:fixed;bottom:20px;left:50%;
 transform:translateX(-50%);
 display:grid;grid-template-columns:repeat(3,65px);
 gap:8px;
}
#controls button {
 height:58px;border:0;border-radius:17px;
 background:linear-gradient(145deg,#fff2a9,#f0a83c);
 box-shadow:0 5px 0 #bd7927;
 font-size:26px;touch-action:none;
}
#controls button:active {
 transform:translateY(4px);
 box-shadow:0 1px #bd7927;
}
#controls button:nth-child(1){grid-column:1}
#controls button:nth-child(2){grid-column:2;grid-row:1}
#controls button:nth-child(3){grid-column:3;grid-row:1}
#controls button:nth-child(4){grid-column:2;grid-row:2}
#controls button:nth-child(5) {
  grid-column: 1 / 4;
  grid-row: 3;
  justify-self: center;
  width: 110px;
  height: 52px;
  font-size: 14px;
  border-radius: 18px;
}
`;
document.head.appendChild(style);

// Movement
const keys = {};
let score = 0;
let clock = new THREE.Clock();
let walkTime = 0;

function setDirection(d, value) {
  keys[d] = value;
}

document.querySelectorAll('#controls button').forEach((button) => {
  const d = button.dataset.d;

  if (button.dataset.jump === 'true') {
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();

      if (!isJumping) {
        isJumping = true;
        jumpVelocity = jumpPower;
      }
    });
    return;
  }

  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    setDirection(d, true);
  });

  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
    button.addEventListener(ev, () => setDirection(d, false));
  });
});

window.addEventListener('keydown', (e) => {
  const map = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
  };
  if (map[e.key]) {
    e.preventDefault();
    setDirection(map[e.key], true);
  }
});

window.addEventListener('keyup', (e) => {
  const map = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
  };
  if (map[e.key]) setDirection(map[e.key], false);
});

// Game animation
let isJumping = false;
let jumpVelocity = 0;
let jumpHeight = 0;
const jumpPower = 4.5;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.04);

  const speed = 2.0;
  const previousX = bunny.position.x;
  const previousZ = bunny.position.z;

  // Read the direction and keep diagonal movement at the same speed
  const direction = new THREE.Vector2(
    Number(Boolean(keys.right)) - Number(Boolean(keys.left)),
    Number(Boolean(keys.down)) - Number(Boolean(keys.up))
  );

  if (direction.lengthSq() > 0) {
    direction.normalize();

    bunny.position.x += direction.x * speed * dt;
    bunny.position.z += direction.y * speed * dt;
  }

  bunny.position.x = THREE.MathUtils.clamp(bunny.position.x, -4.2, 4.2);
  bunny.position.z = THREE.MathUtils.clamp(bunny.position.z, -55, 12);

  // Use actual movement so the rabbit stops running at the garden boundary
  const movementX = bunny.position.x - previousX;
  const movementZ = bunny.position.z - previousZ;
  const moving = Math.hypot(movementX, movementZ) > 0.00001;

  if (moving) {
    const targetAngle = Math.atan2(movementX, movementZ);

    // Turn smoothly using the shortest direction
    const angleDifference = Math.atan2(
      Math.sin(targetAngle - bunny.rotation.y),
      Math.cos(targetAngle - bunny.rotation.y)
    );

    bunny.rotation.y += angleDifference * (1 - Math.exp(-12 * dt));
  }

  if (moving) walkTime += dt * 12;
  else walkTime += dt * 2;
  // Jump physics
  if (isJumping) {
    jumpVelocity -= 12 * dt;
    jumpHeight += jumpVelocity * dt;

    if (jumpHeight <= 0) {
      jumpHeight = 0;
      jumpVelocity = 0;
      isJumping = false;
    }
  }

  // The animation handles body movement.
  // Only the Jump button moves the whole rabbit vertically.
  bunny.position.y = jumpHeight;

  // Play walking or standing animation
  if (rabbitMixer) {
    playRabbitAnimation(moving ? 'Run' : 'Idle');
    rabbitMixer.update(dt);
  }

  // Avoid adding artificial wobble over the GLB animation.
  bunny.rotation.z = 0;
  bunny.rotation.x = 0;

  // Collect carrots
  for (let i = carrots.length - 1; i >= 0; i--) {
    const carrot = carrots[i];
    carrot.rotation.y += dt;
    carrot.position.y = 0.12 + Math.sin(clock.elapsedTime * 3 + i) * 0.1;

    if (bunny.position.distanceTo(carrot.position) < 1.05) {
      scene.remove(carrot);
      carrots.splice(i, 1);
      score++;
      document.getElementById('score').textContent = `⭐ ${score} / 12`;

      document.getElementById('hint').textContent =
        score === 12 ? '🏆 بطل الحديقة!' : 'رائع! أحسنت! 🥕';
    }
  }

  // Follow camera
  const targetCamera = new THREE.Vector3(
    bunny.position.x * 0.35,
    5.2,
    bunny.position.z + 9
  );

  camera.position.lerp(targetCamera, 0.07);
  camera.lookAt(bunny.position.x, 1.2, bunny.position.z - 3);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

camera.position.set(0, 5.2, 11);
camera.lookAt(0, 1, -3);
animate();
