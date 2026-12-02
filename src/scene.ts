import * as THREE from 'three';

const ACCENT = 0xb9f572;
const CYAN = 0x75d7d0;
const VIOLET = 0x9a8cff;

export class HeroScene {
  private readonly host: HTMLElement;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly root = new THREE.Group();
  private readonly world = new THREE.Group();
  private readonly rings = new THREE.Group();
  private readonly satellites: THREE.Group[] = [];
  private readonly pointer = new THREE.Vector2();
  private readonly pointerGoal = new THREE.Vector2();
  private readonly clock = new THREE.Clock();
  private readonly reduceMotion: boolean;
  private readonly resizeObserver: ResizeObserver;
  private readonly disposables: Array<() => void> = [];
  private frame = 0;
  private visible = true;
  private scroll = 0;

  constructor(host: HTMLElement) {
    this.host = host;
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    try {
      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: window.devicePixelRatio < 2,
        powerPreference: 'high-performance',
      });
    } catch {
      host.classList.add('webgl-fallback');
      throw new Error('WebGL is not available');
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    this.host.appendChild(this.renderer.domElement);

    this.camera.position.set(0, 0, 8);
    this.scene.add(this.world);
    this.world.add(this.root);
    this.root.add(this.rings);

    this.buildCore();
    this.buildParticleField();
    this.buildRings();
    this.buildLights();
    this.buildGlow();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    this.resize();

    const onPointerMove = (event: PointerEvent) => {
      const rect = this.host.getBoundingClientRect();
      this.pointerGoal.set(
        ((event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2,
        -(((event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2),
      );
    };
    const onPointerLeave = () => this.pointerGoal.set(0, 0);
    const onScroll = () => {
      this.scroll = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.5);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    this.host.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    this.disposables.push(
      () => window.removeEventListener('pointermove', onPointerMove),
      () => this.host.removeEventListener('pointerleave', onPointerLeave),
      () => window.removeEventListener('scroll', onScroll),
    );

    const observer = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.clock.getDelta();
    }, { threshold: 0 });
    observer.observe(this.host);
    this.disposables.push(() => observer.disconnect());

    if (this.reduceMotion) this.renderStill();
    else this.animate();
  }

  private buildCore() {
    const coreGeometry = new THREE.IcosahedronGeometry(1.42, 1);
    const coreMaterial = new THREE.MeshStandardMaterial({
      color: 0x101a14,
      emissive: 0x142419,
      metalness: 0.78,
      roughness: 0.34,
      flatShading: true,
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    this.root.add(core);

    const cageGeometry = new THREE.IcosahedronGeometry(1.95, 1);
    const cage = new THREE.LineSegments(
      new THREE.WireframeGeometry(cageGeometry),
      new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.2 }),
    );
    this.root.add(cage);

    const nodes = new THREE.Points(
      new THREE.IcosahedronGeometry(1.97, 2),
      new THREE.PointsMaterial({
        color: ACCENT,
        size: 0.035,
        transparent: true,
        opacity: 0.7,
        sizeAttenuation: true,
      }),
    );
    this.root.add(nodes);

    const inner = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshBasicMaterial({ color: ACCENT, wireframe: true, transparent: true, opacity: 0.28 }),
    );
    inner.name = 'inner';
    this.root.add(inner);
  }

  private buildParticleField() {
    const count = window.innerWidth < 700 ? 450 : 950;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [new THREE.Color(ACCENT), new THREE.Color(CYAN), new THREE.Color(VIOLET)];

    for (let i = 0; i < count; i += 1) {
      const radius = 3.1 + Math.random() * 5.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = radius * Math.cos(phi);
      const color = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const particles = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        size: 0.018,
        vertexColors: true,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    particles.name = 'starfield';
    this.world.add(particles);
  }

  private buildRings() {
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: CYAN,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
    });

    [2.6, 3.05].forEach((radius, index) => {
      const pivot = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.008, 3, 180), ringMaterial.clone());
      ring.rotation.set(index === 0 ? 1.15 : 0.45, index === 0 ? 0.15 : 0.9, index * 0.5);
      pivot.add(ring);

      const satellite = new THREE.Mesh(
        new THREE.SphereGeometry(index === 0 ? 0.06 : 0.045, 12, 12),
        new THREE.MeshBasicMaterial({ color: index === 0 ? ACCENT : VIOLET }),
      );
      satellite.position.set(radius, 0, 0);
      ring.add(satellite);
      this.satellites.push(pivot);
      this.rings.add(pivot);
    });
  }

  private buildLights() {
    this.scene.add(new THREE.AmbientLight(0x9db5a7, 0.65));
    const key = new THREE.DirectionalLight(0xd8ffd0, 3.2);
    key.position.set(3, 4, 5);
    this.scene.add(key);
    const rim = new THREE.PointLight(VIOLET, 18, 15);
    rim.position.set(-3, -2, 3);
    this.scene.add(rim);
    const cyan = new THREE.PointLight(CYAN, 12, 12);
    cyan.position.set(3, -3, 1);
    this.scene.add(cyan);
  }

  private buildGlow() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d')!;
    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(185,245,114,.48)');
    gradient.addColorStop(0.28, 'rgba(117,215,208,.14)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
    const texture = new THREE.CanvasTexture(canvas);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    glow.scale.set(8, 8, 1);
    glow.position.z = -2;
    this.world.add(glow);
  }

  private resize() {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.position.z = width < 650 ? 9.3 : 8;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    if (this.reduceMotion) this.renderStill();
  }

  private animate = () => {
    this.frame = requestAnimationFrame(this.animate);
    if (!this.visible || document.hidden) return;

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;
    this.pointer.lerp(this.pointerGoal, 0.045);

    this.world.rotation.y += (this.pointer.x * 0.15 - this.world.rotation.y) * 0.035;
    this.world.rotation.x += (-this.pointer.y * 0.1 - this.world.rotation.x) * 0.035;
    this.root.rotation.y += delta * 0.085;
    this.root.rotation.x = Math.sin(elapsed * 0.24) * 0.07;
    this.root.position.y = Math.sin(elapsed * 0.55) * 0.08 - this.scroll * 0.32;
    this.root.scale.setScalar(1 - this.scroll * 0.08);

    const inner = this.root.getObjectByName('inner');
    if (inner) {
      inner.rotation.x -= delta * 0.25;
      inner.rotation.y += delta * 0.34;
    }
    const stars = this.world.getObjectByName('starfield');
    if (stars) stars.rotation.y -= delta * 0.007;
    this.satellites.forEach((ring, index) => {
      ring.rotation.z += delta * (index === 0 ? 0.09 : -0.065);
    });

    this.renderer.render(this.scene, this.camera);
  };

  private renderStill() {
    this.root.rotation.set(0.12, 0.42, 0);
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.disposables.forEach((dispose) => dispose());
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(material)) material.forEach((item) => item.dispose());
      else material?.dispose();
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}