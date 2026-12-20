import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {trailX,groundHeight,blocked,riverZ,halfRiver,shore,waterLevel} from './terrain.js';
import {landscape} from './landscape.js';
import {clearance} from './terrain.js';
export {trailX,groundHeight};

export const WORLD = Object.freeze({
    start: new THREE.Vector3(trailX(32), groundHeight(trailX(32), 32), 32),
    riverZ: -264,
    cabin: { x: 17, z: -153 },
    tower: { x: 0, z: -430 },
    bounds: { minX: -490, maxX: 490, minZ: -495, maxZ: 490 }
});

function seededRandom(seed) {
    let state = seed;
    return () => {
        state = (state * 16807) % 2147483647;
        return (state - 1) / 2147483646;
    };
}

function assetUrl(asset, file) {
    return new URL(`../assets/polyhaven/${asset}/${file}`, import.meta.url).href;
}

async function optionalLoad(loader, url) {
    try {
        return await loader.loadAsync(url);
    } catch (error) {
        console.warn(`Optional world asset failed to load: ${url}`, error);
        return null;
    }
}

function addBeam(parent, from, to, radius, material) {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const delta = end.clone().sub(start);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), 6), material);
    mesh.position.copy(start).add(end).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}

function addBox(parent, size, material, position, rotationY = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.rotation.y = rotationY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}

function addWater(scene, materials) {
    const geometry = new THREE.PlaneGeometry(1040, 11, 520, 8);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position;
    const basePositions = new Float32Array(positions.array);
    for (let i = 0; i < positions.count; i += 1) {
        const x=positions.getX(i);
        positions.setZ(i,riverZ(x)-WORLD.riverZ+positions.getZ(i)*(halfRiver(x)+.4)/5.5);
        positions.setY(i,waterLevel(x));
    }
    geometry.computeVertexNormals();
    const water = new THREE.Mesh(geometry, materials.water);
    water.position.set(0, 0, WORLD.riverZ);
    water.receiveShadow = true;
    scene.add(water);

    const bridge = new THREE.Group();
    const centerX = trailX(WORLD.riverZ);
    bridge.position.set(centerX,-1.755,WORLD.riverZ);
    for (let plank = -9; plank <= 9; plank += 1) {
        addBox(bridge, [4.8, .25, .94], materials.planks, [0, 0, plank * 1.03]);
    }
    for(const x of [-2.2,2.2])addBox(bridge,[.3,.45,20],materials.darkWood,[x,-.22,0]);
    for (const x of [-2.15, 2.15]) {
        for (const z of [-9,0,9]) addBox(bridge, [.22, 1.2, .22], materials.planks, [x, .55, z]);
        addBeam(bridge, [x, 1.04, -9], [x, 1.04, 9], .09, materials.planks);
    }
    scene.add(bridge);
    return {
        mesh: water,
        geometry,
        positions,
        basePositions,
        bridge: { x: centerX, z: WORLD.riverZ, halfWidth: 1.96, halfLength: 10 }
    };
}


function makeCabin(scene, materials, lights, colliders) {
    const { x, z } = WORLD.cabin;
    const cabin = new THREE.Group();
    cabin.position.set(x, groundHeight(x, z), z);
    scene.add(cabin);
    const width = 10;
    const depth = 9;
    const wallHeight = 5.5;
    addBox(cabin, [width, wallHeight, depth], materials.planks, [0, wallHeight / 2, 0]);
    for (let y = .4; y < 5.25; y += .48) {
        addBox(cabin, [width + .12, .15, .18], materials.log, [0, y, depth / 2 + .03]);
        addBox(cabin, [width + .12, .15, .18], materials.log, [0, y, -depth / 2 - .03]);
        addBox(cabin, [.18, .15, depth + .1], materials.log, [-width / 2, y, 0]);
        addBox(cabin, [.18, .15, depth + .1], materials.log, [width / 2, y, 0]);
    }
    const doorMat = materials.darkWood.clone();
    doorMat.color.set(0x352920);
    addBox(cabin, [1.4, 2.9, .18], doorMat, [0, 1.5, depth / 2 + .14]);
    const windowMat = new THREE.MeshStandardMaterial({ color: 0xffc475, emissive: 0xd2753a, emissiveIntensity: .38, roughness: .25 });
    addBox(cabin, [1.1, 1, .1], windowMat, [-3.1, 3.1, depth / 2 + .14]);
    addBox(cabin, [1.1, 1, .1], windowMat, [3.1, 3.1, depth / 2 + .14]);
    for (const xOffset of [-3.1, 3.1]) {
        addBox(cabin, [.12, 1.2, .1], materials.darkWood, [xOffset, 3.1, depth / 2 + .22]);
        addBox(cabin, [1.1, .1, .1], materials.darkWood, [xOffset, 3.1, depth / 2 + .22]);
    }
    addBox(cabin, [2.7, .12, .12], materials.darkWood, [-3.1, 3.1, depth / 2 + .23]);
    addBox(cabin, [2.7, .12, .12], materials.darkWood, [3.1, 3.1, depth / 2 + .23]);

    const roofMaterial = materials.darkWood;
    const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(6.5, .28, 10), roofMaterial);
    roofLeft.position.set(-2.2, 6.25, 0);
    roofLeft.rotation.z = .56;
    roofLeft.castShadow = true;
    cabin.add(roofLeft);
    const roofRight = roofLeft.clone();
    roofRight.position.x = 2.2;
    roofRight.rotation.z = -.56;
    cabin.add(roofRight);
    addBox(cabin, [3.8, .28, 10.1], materials.darkWood, [0, 7.95, 0]);

    addBox(cabin, [6.8, .4, 2], materials.darkWood, [0, .2, 5.3]);
    for (const side of [-2.8, 2.8]) addBox(cabin, [.18, 2.8, .18], materials.log, [side, 1.35, 5.9]);
    const porchLight = new THREE.PointLight(0xffad56, 7, 18, 2);
    porchLight.position.set(0, 4, 5.2);
    cabin.add(porchLight);
    lights.push(porchLight);
    colliders.push({ minX: x - 5.7, maxX: x + 5.7, minZ: z - 5, maxZ: z + 4.7, type: 'building' });
    return cabin;
}

function makeFiretower(scene, materials, lights, colliders) {
    const { x, z } = WORLD.tower;
    const base = groundHeight(x, z);
    const tower = new THREE.Group();
    tower.position.set(x, base, z);
    scene.add(tower);
    const foot = 7.8;
    const top = 29;
    for (const px of [-foot / 2, foot / 2]) {
        for (const pz of [-foot / 2, foot / 2]) {
            addBeam(tower, [px * 1.65, 0, pz * 1.65], [px, top, pz], .32, materials.log);
            addBeam(tower, [px * 1.65, 0, pz * 1.65], [px, top, pz], .24, materials.planks);
            colliders.push({ x: x + px * 1.65, z: z + pz * 1.65, radius: .75, type: 'towerLeg' });
        }
    }
    for (let level = 1; level <= 5; level += 1) {
        const y = level * 4.8;
        const half = THREE.MathUtils.lerp(foot * .77, foot / 2, level / 5);
        for (const pz of [-half, half]) addBox(tower, [half * 2, .16, .16], materials.planks, [0, y, pz]);
        for (const px of [-half, half]) addBox(tower, [.16, .16, half * 2], materials.planks, [px, y, 0]);
        for (const side of [-1, 1]) {
            addBeam(tower, [-half, y - 4.8, side * half], [half, y, side * half], .12, materials.brace);
            addBeam(tower, [side * half, y - 4.8, -half], [side * half, y, half], .12, materials.brace);
        }
    }

    const deck = 23.8;
    addBox(tower, [10, .45, 9], materials.planks, [0, deck, 0]);
    addBox(tower, [8, 4.5, 7], materials.cabin, [0, deck + 2.45, -.25]);
    for (const xOffset of [-3, 0, 3]) {
        addBox(tower, [1.15, 1.4, .08], materials.window, [xOffset, deck + 2.7, 3.28]);
        addBox(tower, [.1, 1.6, .1], materials.darkWood, [xOffset, deck + 2.7, 3.35]);
    }
    const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 3.2, 4), materials.darkWood);
    towerRoof.position.set(0, deck + 6.5, -.25);
    towerRoof.rotation.y = Math.PI / 4;
    towerRoof.castShadow = true;
    tower.add(towerRoof);
    const beacon = new THREE.PointLight(0xff4b2f, 18, 38, 2);
    beacon.position.set(0, deck + 7, 0);
    tower.add(beacon);
    lights.push(beacon);
    colliders.push({ minX: x - 8, maxX: x + 8, minZ: z - 8, maxZ: z + 8, type: 'tower' });
    return { group: tower, beacon, position: new THREE.Vector3(x, base, z) };
}

function make1950sSedan(scene, x, z, groundY) {
    const car = new THREE.Group();
    car.position.set(x, groundY, z);
    scene.add(car);

    const paint = new THREE.MeshStandardMaterial({ color: 0x294a4b, metalness: .48, roughness: .34 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xc3b99f, metalness: .82, roughness: .24 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x151819, roughness: .94 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x172b32, metalness: .12, roughness: .18, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide });
    const lamp = new THREE.MeshStandardMaterial({ color: 0xffdca2, emissive: 0xffa747, emissiveIntensity: 1.8, roughness: .22 });
    const addPart = (parent, geometry, material, position, rotation = null) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(...position);
        if (rotation) mesh.rotation.set(...rotation);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    };

    addPart(car, new THREE.BoxGeometry(2.08, .58, 4.65), paint, [0, .66, 0]);
    addPart(car, new THREE.BoxGeometry(2.02, .38, 1.55), paint, [0, .99, -1.48]);
    const lid=new THREE.Group(); lid.position.set(0,1.27,1.18); car.add(lid);
    addBox(lid,[2,.08,1.12],paint,[0,0,.56]);
    for(const x of [-.98,.98]) addBox(car,[.08,.32,1.12],paint,[x,1.1,1.74]);
    addBox(car,[1.9,.04,1.12],rubber,[0,.965,1.74]);
    addPart(car, new THREE.BoxGeometry(1.72, .12, 2.16), paint, [0, 1.83, .02]);

    for (const side of [-1, 1]) {
        const pillarX = side * .78;
        addBeam(car, [pillarX, 1.1, -.92], [side * .68, 1.82, -.52], .055, trim);
        addBeam(car, [side * .78, 1.1, .98], [side * .68, 1.82, .52], .055, trim);
        addPart(car, new THREE.BoxGeometry(.035, .66, .05), trim, [side * .77, 1.46, -.9]);
        addPart(car, new THREE.BoxGeometry(.035, .66, .05), trim, [side * .77, 1.46, .92]);
        addPart(car, new THREE.BoxGeometry(.025, .04, 1.12), trim, [side * .79, 1.45, .02]);
        addPart(car, new THREE.BoxGeometry(.04, .27, 1.04), glass, [side * .7, 1.55, -.04]);
    }
    const windshield=addPart(car, new THREE.BoxGeometry(1.48, .62, .035), glass, [0, 1.48, -1.03], [.3, 0, 0]);
    const blades=[-.31,.4].map(x=>{
        const pivot=new THREE.Group();pivot.position.set(x,-.294,-.032);windshield.add(pivot);
        addPart(pivot,new THREE.BoxGeometry(.012,.33,.012),trim,[0,.155,0]);
        addPart(pivot,new THREE.BoxGeometry(.022,.37,.017),rubber,[0,.34,0]);return pivot;
    });
    const drops=new THREE.InstancedMesh(new THREE.SphereGeometry(.003,5,4),new THREE.MeshBasicMaterial({color:0xbbd5e9,transparent:true,opacity:.3,depthWrite:false}),420);
    windshield.add(drops);
    const bead=new THREE.Object3D(),water=Array.from({length:drops.count},()=>({x:Math.random()*1.48-.74,y:Math.random(),speed:.01+Math.random()*.065,clear:-1}));
    let previous=1.35;
    function wipe(t){
        const angle=t<288?.44+.91*Math.cos(t*3.6):1.35;
        blades.forEach(b=>b.rotation.z=angle);
        drops.visible=t<288;if(!drops.visible)return;
        water.forEach((d,i)=>{
            const y=.305-.61*((1+d.y-(t*d.speed)%1)%1),dy=y+.294;
            for(const b of blades){
                const dx=b.position.x-d.x,r=Math.hypot(dx,dy),a=Math.atan2(dx,dy);
                if(r>.15&&r<.53&&a>=Math.min(previous,angle)-.025&&a<=Math.max(previous,angle)+.025)d.clear=t;
            }
            bead.position.set(d.x,y,-.021);bead.scale.set(1,1+d.speed*24,.6).multiplyScalar(Math.min(1,(t-d.clear)*1.6));
            bead.updateMatrix();drops.setMatrixAt(i,bead.matrix);
        });previous=angle;drops.instanceMatrix.needsUpdate=true;
    }
    addPart(car, new THREE.BoxGeometry(1.48, .54, .035), glass, [0, 1.48, 1.07], [.28, 0, 0]);

    addPart(car, new THREE.BoxGeometry(2.16, .12, .13), trim, [0, .48, -2.31]);
    addPart(car, new THREE.BoxGeometry(2.16, .12, .13), trim, [0, .48, 2.31]);
    addPart(car, new THREE.BoxGeometry(1.42, .25, .055), trim, [0, .69, -2.34]);
    addPart(car, new THREE.BoxGeometry(1.4, .18, .04), trim, [0, .72, 2.34]);
    addPart(car, new THREE.BoxGeometry(1.52, .035, .035), trim, [0, .75, -2.38]);

    const wheels = [];
    for (const side of [-1, 1]) {
        for (const axleZ of [-1.48, 1.48]) {
            const wheel = new THREE.Group();
            wheel.position.set(side * 1.04, .53, axleZ);
            wheel.rotation.z = Math.PI / 2;
            const tire = addPart(wheel, new THREE.CylinderGeometry(.43, .43, .27, 20), rubber, [0, 0, 0]);
            tire.castShadow = true;
            addPart(wheel, new THREE.CylinderGeometry(.2, .2, .29, 16), trim, [0, 0, 0]);
            car.add(wheel);
            wheels.push(wheel);
        }
    }

    for (const side of [-1, 1]) {
        addPart(car, new THREE.SphereGeometry(.19, 16, 10), lamp, [side * .72, .93, -2.22]);
        const headlight = new THREE.SpotLight(0xffd49a, 22, 24, .38, .52, 1.4);
        headlight.position.set(side * .72, .93, -2.2);
        headlight.target.position.set(side * .72, .42, -20);
        car.add(headlight, headlight.target);
        addPart(car, new THREE.BoxGeometry(.24, .16, .05), new THREE.MeshStandardMaterial({ color: 0x792f25, emissive: 0x52140d, emissiveIntensity: .7 }), [side * .73, .9, 2.34]);
    }

    const driverDoor = new THREE.Group();
    driverDoor.position.set(-1.01, .94, -.58);
    addPart(driverDoor, new THREE.BoxGeometry(.08, .75, 1.16), paint, [0, -.02, .52]);
    addPart(driverDoor, new THREE.BoxGeometry(.025, .035, .18), trim, [-.045, .06, .82]);
    addPart(driverDoor, new THREE.BoxGeometry(.035, .05, .2), trim, [0, .43, .52]);
    car.add(driverDoor);

    addPart(car, new THREE.BoxGeometry(1.5, .28, .36), new THREE.MeshStandardMaterial({ color: 0x262b29, roughness: .8 }), [0, 1.04, -.77]);
    addPart(car, new THREE.BoxGeometry(.52, .2, .08), new THREE.MeshStandardMaterial({ color: 0x28251f, roughness: .9 }), [.22, 1.07, -.54]);
    addPart(car, new THREE.BoxGeometry(.29, .09, .018), new THREE.MeshStandardMaterial({ color: 0xd7b16f, emissive: 0x754622, emissiveIntensity: .7 }), [.22, 1.1, -.495]);
    for (const xOffset of [.06, .4]) {
        addPart(car, new THREE.CylinderGeometry(.045, .045, .035, 12), trim, [xOffset, 1.07, -.48], [Math.PI / 2, 0, 0]);
    }

    const steering = new THREE.Group();
    steering.position.set(-.52, 1.14, -.45);
    steering.rotation.x = .18;
    addPart(steering, new THREE.TorusGeometry(.24, .025, 8, 24), trim, [0, 0, 0]);
    addPart(steering, new THREE.CylinderGeometry(.04, .04, .06, 12), trim, [0, 0, .015], [Math.PI / 2, 0, 0]);
    car.add(steering);

    const radioGlow = new THREE.PointLight(0xffad5b, 1.25, 2.2, 2);
    radioGlow.position.set(.22, 1.1, -.38);
    car.add(radioGlow);
    return { group: car, wheels, driverDoor, radioGlow, windshield, lid, steering, lamp, wipe };
}

function makeTerrain(scene, groundMap, groundNormal) {
    // Concentrate samples in the trail and approach corridor. Keep the same
    // world-space UV scale across the transition to coarser hillside cells.
    const geometry = new THREE.PlaneGeometry(1040, 1040, 320, 800);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position;
    const colors = [];
    const low = new THREE.Color(0xa59d87);
    const middle = new THREE.Color(0xbab39b);
    const high = new THREE.Color(0xcdc4b3);
    for (let i = 0; i < positions.count; i += 1) {
        const column=i%321-160,row=Math.floor(i/321);
        const x=Math.sign(column)*(Math.abs(column)<=64?Math.abs(column):64+(Math.abs(column)-64)*4.75);
        const z=row<100?-520+row*.8:row<=600?row-540:60+(row-600)*2.3;
        positions.setX(i,x);positions.setZ(i,z);
        geometry.attributes.uv.setXY(i,.5+x/1040,.5-z/1040);
        const y = groundHeight(x, z);
        positions.setY(i, y);
        const variation = Math.sin(x * .51) * Math.cos(z * .37) * .035;
        const color = low.clone()
            .lerp(middle, THREE.MathUtils.smoothstep(y + variation, -1.5, 2))
            .lerp(high, THREE.MathUtils.smoothstep(y, 1.4, 4.5) * .52);
        colors.push(color.r, color.g, color.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({
        map: groundMap,
        normalMap: groundNormal || null,
        roughness: .96,
        vertexColors: true
    });
    const terrain = new THREE.Mesh(geometry, material);
    terrain.position.z = 0;
    terrain.receiveShadow = true;
    scene.add(terrain);
    return terrain;
}

export async function createWorld(renderer, camera,high=false) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070d16);
    scene.fog = new THREE.FogExp2(0x111923, .0032);
    const textureLoader = new THREE.TextureLoader();
    const load=textureLoader.loadAsync.bind(textureLoader);
    textureLoader.loadAsync=async url=>{
        const texture=await load(url);
        if(!high&&texture.image.width>1024){
            const c=document.createElement('canvas');c.width=1024;c.height=Math.round(texture.image.height*1024/texture.image.width);
            c.getContext('2d').drawImage(texture.image,0,0,c.width,c.height);texture.image=c;
        }
        return texture;
    };
    const gltfLoader = new GLTFLoader();
    const [groundMap, groundNormal, plankMap, plankNormal, plankArm] = await Promise.all([
        optionalLoad(textureLoader, assetUrl('forest_floor','textures/forest_floor_diff_2k.jpg')),
        optionalLoad(textureLoader, assetUrl('forest_floor','textures/forest_floor_nor_gl_2k.jpg')),
        optionalLoad(textureLoader, assetUrl('old_planks_02', 'textures/old_planks_02_diff_1k.jpg')),
        optionalLoad(textureLoader, assetUrl('old_planks_02', 'textures/old_planks_02_nor_gl_1k.jpg')),
        optionalLoad(textureLoader, assetUrl('old_planks_02', 'textures/old_planks_02_rough_1k.jpg'))
    ]);

    
    for (const texture of [groundMap, groundNormal, plankMap, plankNormal, plankArm]) {
        if (!texture) continue;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    for (const map of [groundMap,groundNormal]) map?.repeat.set(260,260);
    for (const map of [plankMap,plankNormal,plankArm]) map?.repeat.set(2,2);
    if (groundMap) groundMap.colorSpace = THREE.SRGBColorSpace;
    if (plankMap) plankMap.colorSpace = THREE.SRGBColorSpace;

    async function surface(id, u=1, v=1, resolution='2k') {
        const maps = {};
        for (const [slot, suffix] of [['map','diff'],['normalMap','nor_gl'],['roughnessMap','rough']]) {
            if((id==='rock_face_03'&&slot==='roughnessMap')||(id==='ganges_river_pebbles'&&slot==='normalMap'))continue;
            const map = await optionalLoad(textureLoader, assetUrl(id, `textures/${id}_${suffix}_${resolution}.jpg`));
            if (!map) continue;
            map.wrapS = map.wrapT = THREE.RepeatWrapping;
            map.repeat.set(u,v);
            map.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
            if (slot === 'map') map.colorSpace = THREE.SRGBColorSpace;
            maps[slot] = map;
        }
        return maps;
    }
    const gravel = await surface('rock_path');
    const concrete = await surface('concrete_floor_02',7,6,'1k');
    const cliffs=await surface('rock_face_03'),pebbles=await surface('ganges_river_pebbles');
    const bark=await optionalLoad(textureLoader,assetUrl('pine_bark','textures/pine_bark_diff_2k.jpg'));
    if(bark)bark.colorSpace=THREE.SRGBColorSpace;

    const materials = {
        log: new THREE.MeshStandardMaterial({ color: 0x5b4535, map: plankMap, normalMap: plankNormal, roughnessMap: plankArm, roughness: .92 }),
        planks: new THREE.MeshStandardMaterial({ color: 0x806344, map: plankMap, normalMap: plankNormal, roughnessMap: plankArm, roughness: .9 }),
        darkWood: new THREE.MeshStandardMaterial({ color: 0x3c3028, map: plankMap, roughness: .94 }),
        brace: new THREE.MeshStandardMaterial({ color: 0x6d5239, map: plankMap, roughness: .92 }),
        cliffs,pebbles,bark,
        concrete: new THREE.MeshStandardMaterial({ ...concrete, color: concrete.map ? 0xdddddf : 0x585650 }),
        trail: new THREE.MeshStandardMaterial({ ...gravel, color: gravel.map ? 0xbab8b7 : 0x62543d, roughness: .82, side: THREE.DoubleSide }),
        cabin: new THREE.MeshStandardMaterial({ color: 0x67432e, map: plankMap, normalMap: plankNormal, roughnessMap: plankArm, roughness: .92 }),
        window: new THREE.MeshStandardMaterial({ color: 0xffc27a, emissive: 0xd87931, emissiveIntensity: .65, roughness: .28 }),
        water: new THREE.MeshStandardMaterial({ color: 0x428083, roughness: .18, metalness: .08, transparent: true, opacity: .71, side: THREE.DoubleSide })
    };

    const colliders = [];
    const lights = [];

    const random = seededRandom(57021);
    const water = addWater(scene, materials);


    const terrain = makeTerrain(scene, groundMap, groundNormal);
    await landscape(scene, materials, colliders, random, textureLoader, high);


    const cabin = makeCabin(scene, materials, lights, colliders);
    const firetower = makeFiretower(scene, materials, lights, colliders);
    const vehicleX = trailX(32) + 1.1;
    const vehicle = make1950sSedan(scene, vehicleX, 62, groundHeight(vehicleX, 62));

    // Each glTF fans out into several large texture and binary requests.
    const firAsset = await optionalLoad(gltfLoader, assetUrl('fir_sapling', 'fir_sapling_1k.gltf'));
    const rocksAsset = await optionalLoad(gltfLoader, assetUrl('rock_moss_set_01', 'rock_moss_set_01_2k.gltf'));
    const stumpAsset = await optionalLoad(gltfLoader, assetUrl('tree_stump_01', 'tree_stump_01_1k.gltf'));

    if (firAsset) {
        for (const [x, z, scale] of [[-13, -62, 3], [14, -116, 3.4], [-17, -210, 3.1], [16, -324, 3.2], [-15, -391, 3.2]]) {
            if(clearance(x,z)<6)continue;
            const fir = firAsset.scene.clone(true);
            fir.position.set(x, groundHeight(x, z), z);
            fir.scale.setScalar(scale);
            fir.rotation.y = x < 0 ? .4 : 2.2;
            fir.traverse((object) => { if (object.isMesh) object.castShadow = true; });
            scene.add(fir);
            colliders.push({ x, z, radius: 1.1 * scale, type: 'tree' });
        }
    }

    if (rocksAsset) {
        for (const [x, z, scale, rotation] of [[18, -67, .65, .3], [-19, -117, .68, 1.2], [18, -206, .72, 2], [-19, -326, .62, -.6], [18, -392, .7, 1.6]]) {
            if(clearance(x,z)<6)continue;
            const rocks = rocksAsset.scene.clone(true);
            rocks.position.set(x, groundHeight(x, z) - .2, z);
            rocks.scale.setScalar(scale);
            rocks.rotation.y = rotation;
            scene.add(rocks);
        }
    }

    if (stumpAsset) {
        for (const [x, z] of [[-6, -34], [9, -178], [-11, -282], [8, -382]]) {
            if(clearance(x,z)<6)continue;
            const stump = stumpAsset.scene.clone(true);
            const bounds = new THREE.Box3().setFromObject(stump);
            stump.position.set(x, groundHeight(x, z) - bounds.min.y, z);
            stump.rotation.y = random() * Math.PI * 2;
            scene.add(stump);
            colliders.push({ x, z, radius: 1.1, type: 'stump' });
        }
    }

    scene.add(camera);
    const bins=new Map();let indexed=0;
    function nearby(x,z){
        // Append-only: property and imported landmarks also contribute colliders.
        while(indexed<colliders.length){
            const c=colliders[indexed++];
            const left=c.minX??c.x-c.radius,right=c.maxX??c.x+c.radius;
            const top=c.minZ??c.z-c.radius,bottom=c.maxZ??c.z+c.radius;
            for(let i=Math.floor((left-1)/8);i<=Math.floor((right+1)/8);i++)
                for(let j=Math.floor((top-1)/8);j<=Math.floor((bottom+1)/8);j++){
                    const id=i*256+j;if(!bins.has(id))bins.set(id,[]);bins.get(id).push(c);
                }
        }
        return bins.get(Math.floor(x/8)*256+Math.floor(z/8))||[];
    }
    return {
        scene,
        camera,
        colliders,
        cabin,
        firetower,
        vehicle,
        terrain, materials, water, lights,
        waterBarrier: water.bridge,

        start: WORLD.start.clone(),
        getGroundHeight: groundHeight,
        getTrailX: trailX,
        isPassable(x, z, radius = .48) {
            if (x < WORLD.bounds.minX + radius || x > WORLD.bounds.maxX - radius || z < WORLD.bounds.minZ + radius || z > WORLD.bounds.maxZ - radius) return false;
            for (const collider of (radius>1?colliders:nearby(x,z))) {
                if (collider.minX !== undefined) {
                    if (x + radius > collider.minX && x - radius < collider.maxX && z + radius > collider.minZ && z - radius < collider.maxZ) return false;
                } else if (Math.hypot(x - collider.x, z - collider.z) < radius + collider.radius) {
                    return false;
                }
            }
            return !blocked(x,z,radius);
        },
        update(delta, seconds) {
            const positions = water.positions;
            const base = water.basePositions;
            for (let i = 0; i < positions.count; i += 1) {
                const x = base[i * 3];
                const localZ = base[i * 3 + 2];
                const z = localZ + WORLD.riverZ;
                const wave = Math.sin(x * .12 + seconds * 1.8) * .08 + Math.cos(z * .7 + seconds * 1.2) * .035;
                positions.setY(i, waterLevel(x)+wave*.55);
            }
            positions.needsUpdate = true;
            water.geometry.computeVertexNormals();


            
        }
    };
}

