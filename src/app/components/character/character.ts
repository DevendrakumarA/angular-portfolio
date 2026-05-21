import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';

gsap.registerPlugin(ScrollTrigger);

const typingBoneNames = [
  'thighL',
  'thighR',
  'shinL',
  'shinR',
  'forearmL',
  'forearmR',
  'handL',
  'handR',
  'f_pinky03R',
  'f_pinky02L',
  'f_pinky02R',
  'f_pinky01L',
  'f_pinky01R',
  'palm04L',
  'palm04R',
  'f_ring01L',
  'thumb01L',
  'thumb01R',
  'thumb03L',
  'thumb03R',
  'palm02L',
  'palm02R',
  'palm01L',
  'palm01R',
  'f_index01L',
  'f_index01R',
  'palm03L',
  'palm03R',
  'f_ring02L',
  'f_ring02R',
  'f_ring01R',
  'f_ring03L',
  'f_ring03R',
  'f_middle01L',
  'f_middle02L',
  'f_middle03L',
  'f_middle01R',
  'f_middle02R',
  'f_middle03R',
  'f_index02L',
  'f_index03L',
  'f_index02R',
  'f_index03R',
  'thumb02L',
  'f_pinky03L',
  'upper_armL',
  'upper_armR',
  'thumb02R',
  'toeL',
  'heel02L',
  'toeR',
  'heel02R',
];

const eyebrowBoneNames = ['eyebrow_L', 'eyebrow_R'];

@Component({
  selector: 'app-character',
  imports: [],
  templateUrl: './character.html',
  styleUrl: './character.css',
})
export class Character implements AfterViewInit, OnDestroy {
  @ViewChild('canvasHost') private canvasHost!: ElementRef<HTMLDivElement>;
  @ViewChild('hoverTarget') private hoverTarget!: ElementRef<HTMLDivElement>;

  private animationFrameId = 0;
  private mixer?: THREE.AnimationMixer;
  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;
  private character?: THREE.Object3D;
  private headBone?: THREE.Object3D;
  private screenLight?: THREE.Object3D & { material?: THREE.MeshStandardMaterial };
  private pointLight?: THREE.PointLight;
  private directionalLight?: THREE.DirectionalLight;
  private removeListeners: Array<() => void> = [];
  private objectUrl?: string;
  private mouse = { x: 0, y: 0 };
  private interpolation = { x: 0.1, y: 0.2 };

  constructor(private ngZone: NgZone) {}

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => this.initScene());
  }

  ngOnDestroy(): void {
    this.removeListeners.forEach((removeListener) => removeListener());
    cancelAnimationFrame(this.animationFrameId);
    this.mixer?.stopAllAction();
    this.renderer?.dispose();
    this.scene?.clear();
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());

    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
    }

    const canvas = this.renderer?.domElement;
    if (canvas?.parentElement) {
      canvas.parentElement.removeChild(canvas);
    }
  }

  private initScene(): void {
    const host = this.canvasHost.nativeElement;
    const rect = host.getBoundingClientRect();
    const width = Math.max(rect.width, 1);
    const height = Math.max(rect.height, 1);

    this.scene = new THREE.Scene();
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    host.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(14.5, width / height, 0.1, 1000);
    this.camera.position.set(0, 13.1, 24.7);
    this.camera.zoom = 1.1;
    this.camera.updateProjectionMatrix();

    this.setLighting();
    this.bindPointer();
    this.bindResize();
    void this.loadCharacter();
    this.animate();
  }

  private async loadCharacter(): Promise<void> {
    if (!this.scene || !this.camera || !this.renderer) {
      return;
    }

    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('assets/draco/');
    loader.setDRACOLoader(dracoLoader);

    try {
      const encryptedModel = await this.decryptFile('assets/models/character.enc?v=2', 'MyCharacter12');
      this.objectUrl = URL.createObjectURL(new Blob([encryptedModel]));
      const gltf = await loader.loadAsync(this.objectUrl);
      const character = gltf.scene;

      await this.renderer.compileAsync(character, this.camera, this.scene);
      this.prepareCharacter(character);
      this.scene.add(character);
      this.character = character;
      this.headBone = character.getObjectByName('spine006') ?? undefined;
      this.screenLight = character.getObjectByName('screenlight') as
        | (THREE.Object3D & { material?: THREE.MeshStandardMaterial })
        | undefined;
      this.mixer = this.setAnimations(gltf);
      this.setTimelines(character);

      window.setTimeout(() => {
        this.turnOnLights();
        this.startIntro(gltf);
      }, 800);
    } catch (error) {
      console.error('Character model load failed', error);
    } finally {
      dracoLoader.dispose();
    }
  }

  private prepareCharacter(character: THREE.Object3D): void {
    character.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) {
        return;
      }

      const material = mesh.material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
      if (!Array.isArray(material)) {
        if (mesh.name === 'BODY.SHIRT') {
          const newMaterial = material.clone();
          newMaterial.color = new THREE.Color('#8B4513');
          mesh.material = newMaterial;
        }

        if (mesh.name === 'Pant') {
          const newMaterial = material.clone();
          newMaterial.color = new THREE.Color('#000000');
          mesh.material = newMaterial;
        }
      }

      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = true;
    });

    character.getObjectByName('footR')?.position.setY(3.36);
    character.getObjectByName('footL')?.position.setY(3.36);
  }

  private setLighting(): void {
    if (!this.scene) {
      return;
    }

    this.directionalLight = new THREE.DirectionalLight(0x5eead4, 0);
    this.directionalLight.position.set(-0.47, -0.32, -1);
    this.directionalLight.castShadow = true;
    this.scene.add(this.directionalLight);

    this.pointLight = new THREE.PointLight(0x22d3ee, 0, 100, 3);
    this.pointLight.position.set(3, 12, 4);
    this.pointLight.castShadow = true;
    this.scene.add(this.pointLight);

    new RGBELoader().setPath('assets/models/').load('char_enviorment.hdr?v=2', (texture) => {
      if (!this.scene) {
        return;
      }

      texture.mapping = THREE.EquirectangularReflectionMapping;
      this.scene.environment = texture;
      this.scene.environmentIntensity = 0;
      this.scene.environmentRotation.set(5.76, 85.85, 1);
    });
  }

  private turnOnLights(): void {
    if (!this.scene || !this.directionalLight) {
      return;
    }

    gsap.to(this.scene, { environmentIntensity: 0.64, duration: 2, ease: 'power2.inOut' });
    gsap.to(this.directionalLight, { intensity: 1, duration: 2, ease: 'power2.inOut' });
    gsap.to('.character-rim', { y: '55%', opacity: 1, delay: 0.2, duration: 2 });
  }

  private setAnimations(gltf: GLTF): THREE.AnimationMixer {
    const mixer = new THREE.AnimationMixer(gltf.scene);
    const introClip = THREE.AnimationClip.findByName(gltf.animations, 'introAnimation');

    if (introClip) {
      const introAction = mixer.clipAction(introClip);
      introAction.setLoop(THREE.LoopOnce, 1);
      introAction.clampWhenFinished = true;
      introAction.play();
    }

    ['key1', 'key2', 'key5', 'key6'].forEach((name) => {
      const clip = THREE.AnimationClip.findByName(gltf.animations, name);
      if (clip) {
        const action = mixer.clipAction(clip);
        action.play();
        action.timeScale = 1.2;
      }
    });

    const typingAction = this.createBoneAction(gltf, mixer, 'typing', typingBoneNames);
    typingAction?.play();
    if (typingAction) {
      typingAction.enabled = true;
      typingAction.timeScale = 1.2;
    }

    this.bindHoverAnimation(gltf, mixer);
    return mixer;
  }

  private startIntro(gltf: GLTF): void {
    if (!this.mixer) {
      return;
    }

    const introClip = THREE.AnimationClip.findByName(gltf.animations, 'introAnimation');
    if (introClip) {
      const introAction = this.mixer.clipAction(introClip);
      introAction.clampWhenFinished = true;
      introAction.reset().play();
    }

    window.setTimeout(() => {
      const blink = THREE.AnimationClip.findByName(gltf.animations, 'Blink');
      if (blink) {
        this.mixer?.clipAction(blink).play().fadeIn(0.5);
      }
    }, 2500);
  }

  private bindHoverAnimation(gltf: GLTF, mixer: THREE.AnimationMixer): void {
    const eyebrowAction = this.createBoneAction(gltf, mixer, 'browup', eyebrowBoneNames);
    if (!eyebrowAction) {
      return;
    }

    let isHovering = false;
    eyebrowAction.setLoop(THREE.LoopOnce, 1);
    eyebrowAction.clampWhenFinished = true;
    eyebrowAction.enabled = true;

    const onEnter = () => {
      if (isHovering) {
        return;
      }

      isHovering = true;
      eyebrowAction.reset();
      eyebrowAction.enabled = true;
      eyebrowAction.setEffectiveWeight(4);
      eyebrowAction.fadeIn(0.5).play();
    };

    const onLeave = () => {
      isHovering = false;
      eyebrowAction.fadeOut(0.6);
    };

    const hoverTarget = this.hoverTarget.nativeElement;
    hoverTarget.addEventListener('mouseenter', onEnter);
    hoverTarget.addEventListener('mouseleave', onLeave);
    this.removeListeners.push(() => {
      hoverTarget.removeEventListener('mouseenter', onEnter);
      hoverTarget.removeEventListener('mouseleave', onLeave);
    });
  }

  private createBoneAction(
    gltf: GLTF,
    mixer: THREE.AnimationMixer,
    clipName: string,
    boneNames: string[],
  ): THREE.AnimationAction | null {
    const clip = THREE.AnimationClip.findByName(gltf.animations, clipName);
    if (!clip) {
      return null;
    }

    const filteredTracks = clip.tracks.filter((track) =>
      boneNames.some((boneName) => track.name.includes(boneName)),
    );
    return mixer.clipAction(new THREE.AnimationClip(`${clip.name}_filtered`, clip.duration, filteredTracks));
  }

  private setTimelines(character: THREE.Object3D): void {
    if (!this.camera) {
      return;
    }

    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    const camera = this.camera;
    const neckBone = character.getObjectByName('spine005');
    const monitor = this.findMonitor(character);
    const screenLight = this.screenLight;

    const landingTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: '.landing-section',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    landingTimeline
      .fromTo(character.rotation, { y: 0 }, { y: 0.7, duration: 1 }, 0)
      .to(camera.position, { z: 22 }, 0)
      .fromTo('.character-model', { x: 0 }, { x: '-25%', duration: 1 }, 0)
      .to('.landing-container', { opacity: 0, duration: 0.4 }, 0)
      .to('.landing-container', { y: '40%', duration: 0.8 }, 0)
      .fromTo('.about-me', { y: '-50%' }, { y: '0%' }, 0);

    const aboutTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: '.about-section',
        start: 'center 55%',
        end: 'bottom top',
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    if (window.innerWidth > 1024) {
      aboutTimeline
        .to(camera.position, { z: 75, y: 8.4, duration: 6, delay: 2, ease: 'power3.inOut' }, 0)
        .to('.about-section', { y: '30%', duration: 6 }, 0)
        .to('.about-section', { opacity: 0, delay: 3, duration: 2 }, 0)
        .fromTo('.character-model', { pointerEvents: 'inherit' }, { pointerEvents: 'none', x: '-12%', delay: 2, duration: 5 }, 0)
        .to(character.rotation, { y: 0.92, x: 0.12, delay: 3, duration: 3 }, 0)
        .to(neckBone?.rotation ?? {}, { x: 0.6, delay: 2, duration: 3 }, 0)
        .to(monitor?.material ?? {}, { opacity: 1, duration: 0.8, delay: 3.2 }, 0)
        .to(screenLight?.material ?? {}, { opacity: 1, duration: 0.8, delay: 4.5 }, 0)
        .fromTo('.what-box-in', { display: 'none' }, { display: 'flex', duration: 0.1, delay: 6 }, 0)
        .fromTo(monitor?.position ?? {}, { y: -10, z: 2 }, { y: 0, z: 0, delay: 1.5, duration: 3 }, 0)
        .fromTo('.character-rim', { opacity: 1, scaleX: 1.4 }, { opacity: 0, scale: 0, y: '-70%', duration: 5, delay: 2 }, 0.3);
    } else {
      gsap.timeline({
        scrollTrigger: {
          trigger: '.what-box-in',
          start: 'top 70%',
          end: 'bottom top',
        },
      }).to('.what-box-in', { display: 'flex', duration: 0.1 }, 0);
    }

    gsap.timeline({
      scrollTrigger: {
        trigger: '.whatIDO',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        invalidateOnRefresh: true,
      },
    })
      .fromTo('.character-model', { y: '0%' }, { y: '-100%', duration: 4, ease: 'none', delay: 1 }, 0)
      .fromTo('.whatIDO', { y: 0 }, { y: '15%', duration: 2 }, 0)
      .to(character.rotation, { x: -0.04, duration: 2, delay: 1 }, 0);

    this.setCareerTimeline();
  }

  private setCareerTimeline(): void {
    const careerTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: '.career-section',
        start: 'top 30%',
        end: '100% center',
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    careerTimeline
      .fromTo('.career-timeline', { maxHeight: '10%', opacity: 0 }, { maxHeight: '100%', opacity: 1, duration: 0.5 }, 0)
      .fromTo('.career-info-box', { opacity: 0 }, { opacity: 1, stagger: 0.1, duration: 0.5 }, 0)
      .fromTo('.career-dot', { animationIterationCount: 'infinite' }, { animationIterationCount: '1', delay: 0.3, duration: 0.1 }, 0)
      .fromTo('.career-section', { y: 0 }, { y: window.innerWidth > 1024 ? '20%' : 0, duration: 0.5, delay: 0.2 }, 0);
  }

  private findMonitor(character: THREE.Object3D): (THREE.Mesh & { material: THREE.MeshStandardMaterial }) | null {
    let monitor: (THREE.Mesh & { material: THREE.MeshStandardMaterial }) | null = null;

    character.children.forEach((object) => {
      if (object.name === 'Plane004') {
        object.children.forEach((child) => {
          const mesh = child as THREE.Mesh & { material: THREE.MeshStandardMaterial };
          if (mesh.material) {
            mesh.material.transparent = true;
            mesh.material.opacity = 0;
            if (mesh.material.name === 'Material.018') {
              mesh.material.color.set('#ffffff');
              monitor = mesh;
            }
          }
        });
      }

      if (object.name === 'screenlight') {
        const mesh = object as THREE.Mesh & { material: THREE.MeshStandardMaterial };
        mesh.material.transparent = true;
        mesh.material.opacity = 0;
        mesh.material.emissive.set('#B0F5EA');
        gsap.timeline({ repeat: -1, repeatRefresh: true }).to(mesh.material, {
          emissiveIntensity: () => Math.random() * 8,
          duration: () => Math.random() * 0.6,
          delay: () => Math.random() * 0.1,
        });
      }
    });

    return monitor;
  }

  private bindPointer(): void {
    const onMouseMove = (event: MouseEvent) => {
      this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };
    document.addEventListener('mousemove', onMouseMove);
    this.removeListeners.push(() => document.removeEventListener('mousemove', onMouseMove));
  }

  private bindResize(): void {
    const onResize = () => {
      if (!this.renderer || !this.camera || !this.canvasHost) {
        return;
      }

      const rect = this.canvasHost.nativeElement.getBoundingClientRect();
      const width = Math.max(rect.width, 1);
      const height = Math.max(rect.height, 1);
      this.renderer.setSize(width, height);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      ScrollTrigger.refresh();
    };

    window.addEventListener('resize', onResize);
    this.removeListeners.push(() => window.removeEventListener('resize', onResize));
  }

  private animate(): void {
    const clock = new THREE.Clock();
    const render = () => {
      this.animationFrameId = requestAnimationFrame(render);

      if (this.headBone) {
        this.handleHeadRotation(this.headBone);
      }

      const screenLightMaterial = this.screenLight?.material;
      if (this.pointLight && screenLightMaterial) {
        this.pointLight.intensity =
          screenLightMaterial.opacity > 0.9 ? screenLightMaterial.emissiveIntensity * 20 : 0;
      }

      this.mixer?.update(clock.getDelta());
      if (this.scene && this.camera && this.renderer) {
        this.renderer.render(this.scene, this.camera);
      }
    };

    render();
  }

  private handleHeadRotation(headBone: THREE.Object3D): void {
    if (window.scrollY < 200) {
      const maxRotation = Math.PI / 6;
      headBone.rotation.y = THREE.MathUtils.lerp(
        headBone.rotation.y,
        this.mouse.x * maxRotation,
        this.interpolation.y,
      );

      const minRotationX = -0.3;
      const maxRotationX = 0.4;
      const clampedMouseY = Math.min(Math.max(this.mouse.y, minRotationX), maxRotationX);
      headBone.rotation.x = THREE.MathUtils.lerp(
        headBone.rotation.x,
        -clampedMouseY - 0.5 * maxRotation,
        this.interpolation.x,
      );
    } else if (window.innerWidth > 1024) {
      headBone.rotation.x = THREE.MathUtils.lerp(headBone.rotation.x, -0.4, 0.03);
      headBone.rotation.y = THREE.MathUtils.lerp(headBone.rotation.y, -0.3, 0.03);
    }
  }

  private async decryptFile(url: string, password: string): Promise<ArrayBuffer> {
    const response = await fetch(url);
    const encryptedData = await response.arrayBuffer();
    const iv = new Uint8Array(encryptedData.slice(0, 16));
    const data = encryptedData.slice(16);
    const key = await this.generateAESKey(password);
    return crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, data);
  }

  private async generateAESKey(password: string): Promise<CryptoKey> {
    const passwordBuffer = new TextEncoder().encode(password);
    const hashedPassword = await crypto.subtle.digest('SHA-256', passwordBuffer);
    return crypto.subtle.importKey('raw', hashedPassword.slice(0, 32), { name: 'AES-CBC' }, false, [
      'encrypt',
      'decrypt',
    ]);
  }
}
