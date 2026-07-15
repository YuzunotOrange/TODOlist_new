"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Screen } from "@/lib/domain";

type SceneMode = Screen | "login";
type SceneAnimator = (time: number) => void;

type Props = {
  mode: SceneMode;
  approvedCount?: number;
};

const INK = 0x2b2622;
const PAPER = 0xfdf8f7;
const METAL = 0xb7b7b1;
const DARK = 0x111615;

export function PhysicalScene({ mode, approvedCount = 3 }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 6.8, 8.4);
    camera.lookAt(0, 0.35, 0);

    const ambient = new THREE.HemisphereLight(0xffffff, 0x9b948b, 2.2);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 3.8);
    key.position.set(-5, 9, 7);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 1.2);
    rim.position.set(5, 3, -4);
    scene.add(rim);

    const root = new THREE.Group();
    scene.add(root);

    const animators = buildScene(root, mode, approvedCount);

    const resize = () => {
      const rect = host.getBoundingClientRect();
      renderer.setSize(rect.width, rect.height, false);
      const aspect = Math.max(rect.width, 1) / Math.max(rect.height, 1);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    let frame = 0;
    let raf = 0;
    const animate = () => {
      if (!reduced) {
        frame += 0.01;
        root.rotation.z = Math.sin(frame) * 0.002;
        animators.forEach((animateObject) => animateObject(frame));
      }
      renderer.render(scene, camera);
      raf = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      host.removeChild(renderer.domElement);
      renderer.dispose();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const material = mesh.material;
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material?.dispose?.();
      });
    };
  }, [mode, approvedCount]);

  return <div className="physical-scene" ref={hostRef} aria-hidden="true" />;
}

function buildScene(root: THREE.Group, mode: SceneMode, approvedCount: number): SceneAnimator[] {
  const animators: SceneAnimator[] = [];
  root.clear();

  if (mode === "roadmap") {
    addLedger(root);
    return animators;
  }

  if (mode === "profile") {
    addSidePaper(root, 3.7, 0.2, -0.04);
    return animators;
  }

  if (mode === "archive") {
    addMonthSheet(root, -3.8, 0.35);
    addSpindle(root, approvedCount, 2.35, -0.15, false, animators);
  }

  return animators;
}

function metalMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0xc9c7c1,
    metalness: 0.86,
    roughness: 0.25,
    envMapIntensity: 1.4,
  });
}

function paperMaterial() {
  return new THREE.MeshStandardMaterial({
    color: PAPER,
    roughness: 0.82,
    metalness: 0,
  });
}

function darkMaterial() {
  return new THREE.MeshStandardMaterial({
    color: DARK,
    roughness: 0.62,
    metalness: 0.15,
  });
}

function addSpindle(
  root: THREE.Group,
  count: number,
  x: number,
  z: number,
  compact: boolean,
  animators: SceneAnimator[],
) {
  const group = new THREE.Group();
  group.position.set(x, 0.02, z);
  group.rotation.y = -0.18;
  root.add(group);

  const scale = compact ? 0.68 : 1;
  group.scale.setScalar(scale);

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.22, 64), metalMaterial());
  plate.position.y = 0.05;
  group.add(plate);

  const visibleReceipts = Math.max(Math.min(count, compact ? 3 : 6), compact ? 1 : 2);
  for (let i = 0; i < visibleReceipts; i += 1) {
    const sheet = createPiercedReceipt(1.8, 2.25, i);
    sheet.position.set(0, 0.2 + i * 0.07, 0.08);
    sheet.rotation.y = 0.05 - i * 0.025;
    sheet.rotation.z = -0.09 + i * 0.03;
    group.add(sheet);
  }

  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 3.2, 32), metalMaterial());
  needle.position.y = 1.75;
  group.add(needle);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 32), metalMaterial());
  tip.position.y = 3.52;
  group.add(tip);

  const fallingReceipt = createPiercedReceipt(1.75, 2.2, 9);
  fallingReceipt.position.set(-0.08, compact ? 3.0 : 3.8, 0.03);
  fallingReceipt.rotation.z = compact ? 0.12 : -0.16;
  fallingReceipt.visible = !compact;
  group.add(fallingReceipt);

  animators.push((time) => {
    if (compact) return;
    const cycle = (time * 0.55) % 1;
    const eased = cycle < 0.82 ? easeOutCubic(cycle / 0.82) : 1;
    fallingReceipt.position.y = THREE.MathUtils.lerp(3.7, 0.68 + visibleReceipts * 0.06, eased);
    fallingReceipt.rotation.z = -0.16 + Math.sin(time * 2.1) * (1 - eased) * 0.12;
    fallingReceipt.rotation.x = Math.sin(time * 1.4) * (1 - eased) * 0.07;
  });
}

function createPiercedReceipt(width: number, depth: number, offset: number) {
  const geometry = new THREE.PlaneGeometry(width, depth, 12, 12);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const distance = Math.sqrt(x * x + y * y);
    if (distance < 0.22) {
      positions.setZ(i, 0.11 - distance * 0.18);
    } else if (distance < 0.55) {
      positions.setZ(i, Math.max(0, 0.035 - distance * 0.03));
    }
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();

  const receipt = new THREE.Mesh(geometry, paperMaterial());
  receipt.rotation.x = -Math.PI / 2;
  receipt.rotation.z = (offset % 2 === 0 ? 0.03 : -0.025) + offset * 0.003;
  return receipt;
}

function easeOutCubic(value: number) {
  return 1 - (1 - value) ** 3;
}

function addMonthSheet(root: THREE.Group, x: number, z: number) {
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.035, 4.4), paperMaterial());
  sheet.position.set(x, 0.18, z);
  sheet.rotation.x = -0.02;
  sheet.rotation.z = -0.01;
  root.add(sheet);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.018, 0.2),
    new THREE.MeshBasicMaterial({ color: INK }),
  );
  frame.position.set(x, 0.23, z + 0.12);
  root.add(frame);
}

function addSidePaper(root: THREE.Group, x: number, z: number, rotation: number) {
  const paper = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.035, 3.05), paperMaterial());
  paper.position.set(x, 0.34, z);
  paper.rotation.z = rotation;
  root.add(paper);
}

function addLedger(root: THREE.Group) {
  const slab = roundedBox(8.9, 0.22, 5.2, 0.18);
  slab.position.y = -0.08;
  slab.material = metalMaterial();
  root.add(slab);

  const cover = roundedBox(7.4, 0.18, 4.1, 0.12);
  cover.position.set(0, 0.06, 0.1);
  cover.material = darkMaterial();
  root.add(cover);

  const pageBlock = new THREE.Mesh(
    new THREE.BoxGeometry(7.05, 0.42, 3.88),
    new THREE.MeshStandardMaterial({ color: 0xeee9e2, roughness: 0.92 }),
  );
  pageBlock.position.set(0, 0.24, 0.02);
  root.add(pageBlock);

  const leftPages = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.1, 3.78), paperMaterial());
  leftPages.position.set(-1.82, 0.5, 0.02);
  leftPages.rotation.z = -0.025;
  root.add(leftPages);

  const rightPages = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.1, 3.78), paperMaterial());
  rightPages.position.set(1.82, 0.5, 0.02);
  rightPages.rotation.z = 0.025;
  root.add(rightPages);

  const fold = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.12, 3.85),
    new THREE.MeshStandardMaterial({ color: 0xe7e0da, roughness: 0.9 }),
  );
  fold.position.set(0, 0.58, 0);
  root.add(fold);

  for (let i = 0; i < 18; i += 1) {
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.012, 3.55),
      new THREE.MeshBasicMaterial({ color: 0xc9c3bc, transparent: true, opacity: 0.65 }),
    );
    edge.position.set(-3.55 + i * 0.035, 0.64, 0.05);
    root.add(edge);
  }

  for (let i = 0; i < 22; i += 1) {
    const pageLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.01, 3.45),
      new THREE.MeshBasicMaterial({ color: 0xbcb5ad, transparent: true, opacity: 0.28 }),
    );
    pageLine.position.set(3.28 - i * 0.018, 0.44 - i * 0.004, 0.04);
    root.add(pageLine);
  }

  root.rotation.x = -0.02;
}

function roundedBox(width: number, height: number, depth: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -depth / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + depth - radius);
  shape.quadraticCurveTo(x + width, y + depth, x + width - radius, y + depth);
  shape.lineTo(x + radius, y + depth);
  shape.quadraticCurveTo(x, y + depth, x, y + depth - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelSize: Math.min(radius * 0.45, 0.08),
    bevelThickness: Math.min(radius * 0.28, 0.06),
    bevelSegments: 5,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, height / 2, 0);
  return new THREE.Mesh(geometry, metalMaterial());
}
