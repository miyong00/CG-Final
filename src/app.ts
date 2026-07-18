import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

class ThreeJSContainer {
    private scene!: THREE.Scene;
    private light!: THREE.Light;
    private ices!: THREE.Points;
    private particleVelocity!: { velocity: THREE.Vector3, delay: number }[];
    private targets!: THREE.Vector3[];
    private syrups!: THREE.Points;
    private syrupColor!: THREE.Color;

    constructor() {

    }

    // 画面部分の作成(表示する枠ごとに)*
    public createRendererDOM = (width: number, height: number, cameraPos: THREE.Vector3) => {
        const renderer = new THREE.WebGLRenderer();
        renderer.setSize(width, height);
        renderer.setClearColor(new THREE.Color(0xbfe8ff));
        renderer.shadowMap.enabled = true; //シャドウマップを有効にする

        //カメラの設定
        const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        camera.position.copy(cameraPos);
        camera.position.set(0, 0, 9);
        camera.lookAt(0, 0, 0);

        const orbitControls = new OrbitControls(camera, renderer.domElement);

        this.createScene();
        // 毎フレームのupdateを呼んで，render
        // reqestAnimationFrame により次フレームを呼ぶ
        const render: FrameRequestCallback = (_time) => {
            orbitControls.update();

            renderer.render(this.scene, camera);
            requestAnimationFrame(render);
        }
        requestAnimationFrame(render);

        renderer.domElement.style.cssFloat = "left";
        renderer.domElement.style.margin = "10px";
        return renderer.domElement;
    }

    // シーンの作成(全体で1回)
    private createScene = () => {
        this.scene = new THREE.Scene();
        let minHeight = 0;
        let maxHeight = 1;
        const delayTime = 10;
        this.syrupColor = new THREE.Color();

        //器
        const cupPos: THREE.Vector2[] = [];
        const pointNum = 10;
        const rCup = 3;
        const bottomR = rCup * Math.cos(-Math.PI / 3);
        cupPos.push(new THREE.Vector2(0, rCup * Math.sin(-Math.PI / 3)));
        for (let i = 0; i < pointNum; i++) {
            const theta = Math.PI * 5 / 18 * i / (pointNum - 1) - Math.PI / 3;
            cupPos.push(new THREE.Vector2(rCup * Math.cos(theta), rCup * Math.sin(theta)));
            if (i == 0) {
                minHeight = rCup * Math.sin(theta);
            }
        }
        const cupGeom = new THREE.LatheGeometry(cupPos, 64);
        const cupMat = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.6,
            transmission: 1.0,
            roughness: 0,
            metalness: 0,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const cupMesh = new THREE.Mesh(cupGeom, cupMat);
        const cupOffsetY = -2;
        cupMesh.position.y = cupOffsetY;
        minHeight += cupOffsetY;
        maxHeight += cupOffsetY;
        this.scene.add(cupMesh);

        //かき氷
        const iceGeom = new THREE.BufferGeometry();
        const textureLoader = new THREE.TextureLoader();
        const texture = textureLoader.load('./ice.png');
        const particleSize = 0.7;
        const iceMat = new THREE.PointsMaterial({
            size: particleSize,
            map: texture,
            blending: THREE.AdditiveBlending,
            color: 0xffffff,
            depthWrite: false,
            transparent: true,
            opacity: 0.6
        });
        const particleNum1 = 1500;
        const particleNum2 = 100;
        const particleNum3 = 400;
        const sum = particleNum1 + particleNum2 + particleNum3;
        const positions0 = new Float32Array(sum * 3);
        const startY = 9.27;
        let particleIndex = 0;
        this.particleVelocity = [];
        this.targets = [];
        const createParticles = (num: number, rIce: number) => {
            for (let i = 0; i < num; i++) {
                const r = Math.random() * rIce;
                const x = Math.random() * rIce * 2 - rIce;
                const z = Math.sqrt(r * r - x * x) * Math.pow(-1, i);
                positions0[particleIndex++] = x;
                positions0[particleIndex++] = startY;
                positions0[particleIndex++] = z;
                const speed = Math.random() * (0.3 - 0.15) + 0.3;

                let wallY = minHeight;
                if (r > bottomR) {
                    wallY = -Math.sqrt(rCup * rCup - r * r) + cupOffsetY;
                }
                const top = -r * r * 0.3 - 0.5;
                const y = Math.random() * (top - wallY + 1) + wallY + particleSize / 3;
                const delay = delayTime * (-minHeight - -y) / (-minHeight - -top);
                this.particleVelocity.push({ velocity: new THREE.Vector3(0, -speed, 0), delay: delay });
                this.targets.push(new THREE.Vector3(x, y, z));
            }
        }
        createParticles(particleNum1, rCup * Math.cos(-Math.PI / 9));
        createParticles(particleNum2, rCup * Math.cos(-Math.PI / 4));
        createParticles(particleNum3, rCup * Math.cos(-Math.PI / 3));
        iceGeom.setAttribute('position', new THREE.BufferAttribute(positions0, 3));
        this.ices = new THREE.Points(iceGeom, iceMat);
        this.scene.add(this.ices);

        //シロップ
        const syrupGeom = new THREE.BufferGeometry();
        const syrupMat = new THREE.PointsMaterial({
            size: particleSize,
            map: texture,
            blending: THREE.NormalBlending,
            color: this.syrupColor.setHSL(Math.random(), 1, 0.5),
            depthWrite: false,
            transparent: true,
            opacity: 0
        });
        const syrupParticleNum = 600;
        const syrupPositions = new Float32Array(syrupParticleNum * 3);
        let syrupParticleIndex = 0;
        const rSyrup = rCup * Math.cos(-Math.PI / 8);
        for (let i = 0; i < syrupParticleNum; i++) {
            const r = Math.random() * rSyrup;
            const x = Math.random() * rSyrup * 2 - rSyrup;
            const y = -r * r * 0.3 + 1.0;
            const z = Math.sqrt(r * r - x * x) * Math.pow(-1, i);
            syrupPositions[syrupParticleIndex++] = x;
            syrupPositions[syrupParticleIndex++] = y;
            syrupPositions[syrupParticleIndex++] = z;
        }
        syrupGeom.setAttribute('position', new THREE.BufferAttribute(syrupPositions, 3));
        this.syrups = new THREE.Points(syrupGeom, syrupMat);
        this.scene.add(this.syrups);

        //氷
        const thick = 2;
        const iceBlockGeom = new THREE.CylinderGeometry(rCup, rCup, thick, 32);
        const iceBlockMat = new THREE.MeshPhysicalMaterial({
            color: 0xeaf6ff,
            transparent: true,
            opacity: 0.9,
            transmission: 0.95,
            thickness: 1.5,
            ior: 1.31,
            roughness: 0.15,
            metalness: 0,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            side: THREE.DoubleSide
        });
        const iceBlockMesh = new THREE.Mesh(iceBlockGeom, iceBlockMat);
        iceBlockMesh.position.setY(9.2 + thick/2);
        this.scene.add(iceBlockMesh)

        const iceBlockPGeom = new THREE.BufferGeometry();
        const iceBlockPMat = new THREE.PointsMaterial({
            size: particleSize,
            map: texture,
            blending: THREE.AdditiveBlending,
            color: 0xffffff,
            depthWrite: false,
            transparent: true,
            opacity: 0.6
        });
        const iceBlockPNum = 300;
        const iceBlockPPositions = new Float32Array(iceBlockPNum * 3);
        let iceBlockPIndex = 0;
        for(let i = 0; i < iceBlockPNum; i++) {
            const r = Math.random() * rCup;
            const x = Math.random() * rCup * 2 - rCup;
            const y = Math.random() * thick + 9.2
            const z = Math.sqrt(r * r - x * x) * Math.pow(-1, i);
            iceBlockPPositions[iceBlockPIndex++] = x;
            iceBlockPPositions[iceBlockPIndex++] = y;
            iceBlockPPositions[iceBlockPIndex++] = z;
        }
        iceBlockPGeom.setAttribute('position', new THREE.BufferAttribute(iceBlockPPositions, 3));
        const iceBlockP = new THREE.Points(iceBlockPGeom, iceBlockPMat);
        this.scene.add(iceBlockP);


        //ライトの設定
        this.light = new THREE.DirectionalLight(0xffffff);
        const lvec = new THREE.Vector3(1, 1, 1).normalize();
        this.light.position.set(lvec.x, lvec.y, lvec.z);
        this.scene.add(this.light);
        const keyLight = new THREE.DirectionalLight(0xffffff, 4.0);
        keyLight.position.set(0, 8, 2);
        this.scene.add(keyLight);
        const ambient = new THREE.AmbientLight(0xffffff, 0.08);
        this.scene.add(ambient);

        // 毎フレームのupdateを呼んで，更新
        // reqestAnimationFrame
        const timer = new THREE.Timer();
        let time = 0;
        const update: FrameRequestCallback = (_time) => {
            timer.update();
            const deltaTime = timer.getDelta();
            time += deltaTime;

            const delayPuls = 7.5;
            if (time > delayTime + delayPuls) {
                syrupMat.opacity = Math.min((time - (delayTime + delayPuls)) * 0.2, 0.6);
            }

            const geom = this.ices.geometry as THREE.BufferGeometry;
            const positions = geom.getAttribute('position');
            for (let i = 0; i < positions.count; i++) {
                const p = this.particleVelocity[i];
                if (positions.getY(i) < this.targets[i].y) continue;
                if (p.delay > time) continue;
                positions.setY(i, positions.getY(i) + p.velocity.y);
            }

            if (time > 22) {
                syrupMat.color = this.syrupColor.setHSL(Math.random(), 1, 0.5);
                syrupMat.opacity = 0;
                iceMat.opacity = 0.6;
                for (let i = 0; i < positions.count; i++) {
                    positions.setY(i, startY);
                }
                time = 0;
            } else if (time > 21.5) {
                syrupMat.opacity = 0.2;
                iceMat.opacity = 0.2;
            } else if (time > 21.0) {
                syrupMat.opacity = 0.4;
                iceMat.opacity = 0.4;
            } else if (time < 17.5) {
                iceBlockMesh.rotateY(0.2);
                iceBlockP.rotateY(0.2);
            }

            positions.needsUpdate = true;

            requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }
}

window.addEventListener("DOMContentLoaded", init);

function init() {
    const container = new ThreeJSContainer();

    const viewport = container.createRendererDOM(640, 480, new THREE.Vector3(0, 0, 3));
    document.body.appendChild(viewport);
}