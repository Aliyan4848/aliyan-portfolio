"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Hero3DStyle } from "@/types/portfolio";

interface Hero3DCanvasProps {
  accentColor?: string;
  styleVariant?: Hero3DStyle;
}

export default function Hero3DCanvas({
  accentColor = "#FF4D4D",
  styleVariant = "neural-core",
}: Hero3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 480;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5.5;

    const accent = new THREE.Color(accentColor);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(accent, 4, 20);
    pointLight1.position.set(4, 3, 4);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x60a5fa, 2.5, 20);
    pointLight2.position.set(-4, -3, 3);
    scene.add(pointLight2);

    const group = new THREE.Group();
    scene.add(group);

    // Primary 3D centerpiece based on styleVariant
    let coreMesh: THREE.Mesh;
    let wireMesh: THREE.Mesh;
    const extraMeshes: THREE.Object3D[] = [];

    if (styleVariant === "cyber-cube") {
      const boxGeo = new THREE.BoxGeometry(1.9, 1.9, 1.9, 2, 2, 2);
      coreMesh = new THREE.Mesh(
        boxGeo,
        new THREE.MeshStandardMaterial({
          color: 0x11131c,
          metalness: 0.85,
          roughness: 0.2,
        })
      );
      wireMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 2.15, 2.15, 3, 3, 3),
        new THREE.MeshBasicMaterial({
          color: accent,
          wireframe: true,
          transparent: true,
          opacity: 0.45,
        })
      );
      group.add(coreMesh, wireMesh);
    } else if (styleVariant === "orbital-rings") {
      coreMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.15, 1),
        new THREE.MeshStandardMaterial({
          color: 0x141622,
          metalness: 0.8,
          roughness: 0.2,
        })
      );
      wireMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.22, 1),
        new THREE.MeshBasicMaterial({
          color: accent,
          wireframe: true,
          transparent: true,
          opacity: 0.55,
        })
      );
      group.add(coreMesh, wireMesh);

      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.75 + i * 0.28, 0.018, 16, 100),
          new THREE.MeshBasicMaterial({
            color: i === 0 ? accent : 0x71717a,
            transparent: true,
            opacity: i === 0 ? 0.75 : 0.35,
          })
        );
        ring.rotation.x = Math.PI / (2.2 + i * 0.6);
        ring.rotation.y = i * 0.8;
        group.add(ring);
        extraMeshes.push(ring);
      }
    } else {
      // neural-core (default)
      const icoGeo = new THREE.IcosahedronGeometry(1.55, 1);
      coreMesh = new THREE.Mesh(
        icoGeo,
        new THREE.MeshStandardMaterial({
          color: 0x12141f,
          metalness: 0.82,
          roughness: 0.18,
          flatShading: true,
        })
      );
      wireMesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.72, 2),
        new THREE.MeshBasicMaterial({
          color: accent,
          wireframe: true,
          transparent: true,
          opacity: 0.32,
        })
      );
      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.15, 0.016, 16, 96),
        new THREE.MeshBasicMaterial({
          color: accent,
          transparent: true,
          opacity: 0.5,
        })
      );
      innerRing.rotation.x = Math.PI / 2.6;
      group.add(coreMesh, wireMesh, innerRing);
      extraMeshes.push(innerRing);
    }

    // Floating particle field
    const particleCount = 180;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 2.4 + Math.random() * 2.1;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({
        color: accent,
        size: 0.035,
        transparent: true,
        opacity: 0.75,
      })
    );
    scene.add(particles);

    // Interactive pointer tracking
    let targetX = 0;
    let targetY = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetX = nx * 0.55;
      targetY = ny * 0.45;
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      group.rotation.y += (targetX - group.rotation.y * 0.35) * 0.04 + 0.004;
      group.rotation.x += (-targetY - group.rotation.x * 0.35) * 0.04;
      group.position.y = Math.sin(elapsed * 1.4) * 0.1;

      wireMesh.rotation.y -= 0.003;
      wireMesh.rotation.z += 0.002;
      particles.rotation.y = elapsed * 0.06;

      extraMeshes.forEach((mesh, idx) => {
        mesh.rotation.z += 0.003 * (idx % 2 === 0 ? 1 : -1);
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      renderer.dispose();
    };
  }, [accentColor, styleVariant]);

  return (
    <div className="relative h-[340px] w-full sm:h-[420px] lg:h-[480px]">
      <div
        className="pointer-events-none absolute inset-10 rounded-full opacity-35 blur-3xl"
        style={{
          background: `radial-gradient(circle, ${accentColor}, transparent 70%)`,
        }}
      />
      <div
        ref={containerRef}
        className="relative h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D geometric centerpiece"
      />
    </div>
  );
}
