"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  Cpu,
  Eye,
  Layers,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Battery } from "@/lib/types";
import { formatTHB } from "@/lib/utils";

type ModuleKey = "overview" | "terminals" | "cells" | "hydrometer" | "casing";

interface ModuleSpec {
  key: ModuleKey;
  titleTh: string;
  subtitleEn: string;
  detailTh: string;
  metric: string;
}

const MODULE_SPECS: ModuleSpec[] = [
  {
    key: "overview",
    titleTh: "โครงสร้างแบตเตอรี่รวม",
    subtitleEn: "Complete 12V Automotive Module",
    detailTh:
      "โครงสร้างแบตเตอรี่รถยนต์ 12 โวลต์ มาตรฐาน 6 เซลล์ต่ออนุกรม ออกแบบให้จ่ายกระแสสตาร์ท (CCA) สูงสุดและทนแรงสั่นสะเทือนบนถนนเมืองไทย",
    metric: "12.6V Full Charge",
  },
  {
    key: "terminals",
    titleTh: "ขั้วแบต (+/-) & บัสบาร์",
    subtitleEn: "Forged Terminals & Inter-Cell Busbar",
    detailTh:
      "ขั้วตะกั่วหล่อขึ้นรูปความนำไฟฟ้าสูง ลดความต้านทานหน้าสัมผัส พร้อมสะพานไฟ (Busbar) เชื่อม 6 เซลล์ รองรับการจ่ายกระแสพีคขณะสตาร์ท",
    metric: "Low Resistance Lead-Alloy",
  },
  {
    key: "cells",
    titleTh: "แผ่นธาตุ 6 เซลล์ & แผ่นกั้น",
    subtitleEn: "6-Cell Grid Plates & Micro-Separator",
    detailTh:
      "แผ่นธาตุตะกั่ว-แคลเซียม / ซิลเวอร์อัลลอยด์ (หรือใยแก้ว AGM / EFB) 6 ชุด ชุดละ 2.1V รวมเป็น 12.6V กักเก็บประจุนิ่ง ชาร์จไฟกลับไว",
    metric: "6 × 2.1V = 12.6V",
  },
  {
    key: "hydrometer",
    titleTh: "ตาแมว & ฝาปิดระบบปิด",
    subtitleEn: "State-of-Charge Magic Eye & Labryinth Lid",
    detailTh:
      "ตาแมววัดความถ่วงจำเพาะแสดงสถานะไฟพร้อมใช้ (สีเขียว = ปกติ) ผสานฝาปิด 2 ชั้นช่วยควบแน่นไอน้ำกรดกลับคืน ลดการสูญเสียน้ำกลั่น",
    metric: "Green = Ready / SMF",
  },
  {
    key: "casing",
    titleTh: "เคสโพลีโพรพีลีนกันความร้อน",
    subtitleEn: "Reinforced Heat-Shield Polypropylene Case",
    detailTh:
      "เปลือกนอกเสริมซี่โครงกันกระแทกและทนอุณหภูมิห้องเครื่องสูง พร้อมฐานล็อก (Hold-down) มาตรฐานรถญี่ปุ่น (JIS) และรถยุโรป (DIN)",
    metric: "Heat & Vibration Shield",
  },
];

function createLabelTexture(battery?: Partial<Battery> | null): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 512);
    grad.addColorStop(0, "#0b1120");
    grad.addColorStop(1, "#1e293b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    const accent = battery?.top_color || "#f59e0b";
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 1024, 24);
    ctx.fillRect(0, 488, 1024, 24);

    // Top brand header
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 54px sans-serif";
    ctx.fillText(battery?.brand || "TANAPAT BATTERY", 48, 110);

    // Badge pill
    ctx.fillStyle = accent;
    ctx.fillRect(720, 56, 256, 62);
    ctx.fillStyle = "#090b10";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText(battery?.battery_type || "SMF / AGM", 756, 99);

    // Model
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText(battery?.model_name || "PRO SERIES 12V AUTOMOTIVE", 48, 178);

    // Spec boxes
    const specs = [
      { label: "VOLTAGE", value: `${battery?.voltage ?? 12}V` },
      { label: "CAPACITY", value: `${battery?.capacity_ah ?? 65} Ah` },
      { label: "COLD CRANK", value: `${battery?.cca ?? 620} CCA` },
      { label: "WARRANTY", value: `${battery?.warranty_months ?? 12} MO` },
    ];

    specs.forEach((item, idx) => {
      const x = 48 + idx * 238;
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x, 224, 218, 150);
      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 224, 218, 150);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(item.label, x + 20, 268);

      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 44px sans-serif";
      ctx.fillText(item.value, x + 20, 338);
    });

    ctx.fillStyle = "#94a3b8";
    ctx.font = "28px sans-serif";
    ctx.fillText(
      `SKU: ${battery?.sku || "TNP-PRO-12V"}   |   ธนพัฒน์แบตเตอรี่ (TanapatBattery)`,
      48,
      448
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

interface Battery3DViewerProps {
  battery?: Partial<Battery> | null;
  heightClassName?: string;
  onBookSelected?: () => void;
  compact?: boolean;
}

export function Battery3DViewer({
  battery,
  heightClassName = "h-[410px] sm:h-[460px]",
  onBookSelected,
  compact = false,
}: Battery3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [exploded, setExploded] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [activeModule, setActiveModule] = useState<ModuleKey>("overview");
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    exploded: false,
    autoRotate: true,
    activeModule: "overview" as ModuleKey,
    targetRotY: -0.52,
    targetRotX: 0.28,
    resetTrigger: 0,
  });

  useEffect(() => {
    stateRef.current.exploded = exploded;
  }, [exploded]);

  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    stateRef.current.activeModule = activeModule;
    if (activeModule === "cells") {
      setExploded(true);
    }
  }, [activeModule]);

  const batteryBrand = battery?.brand;
  const batteryModelName = battery?.model_name;
  const batteryType = battery?.battery_type;
  const batteryCapacityAh = battery?.capacity_ah;
  const batteryCca = battery?.cca;
  const batteryVoltage = battery?.voltage;
  const batteryWarrantyMonths = battery?.warranty_months;
  const batterySku = battery?.sku;
  const batteryCaseColor = battery?.case_color;
  const batteryTopColor = battery?.top_color;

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
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 1.8, 6.4);
    camera.lookAt(0, 0.25, 0);

    // Studio Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.2);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const bottomFill = new THREE.PointLight(0xf59e0b, 1.1, 14);
    bottomFill.position.set(0, -2.2, 3);
    scene.add(bottomFill);

    // Subtle reflective technical grid platform
    const gridHelper = new THREE.GridHelper(10, 20, 0x334155, 0x1e293b);
    gridHelper.position.y = -1.32;
    scene.add(gridHelper);

    // Root battery assembly
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const caseColor = batteryCaseColor || "#18181b";
    const topColor = batteryTopColor || "#f59e0b";

    // 1. OUTER CASING GROUP
    const casingGroup = new THREE.Group();
    rootGroup.add(casingGroup);

    const caseMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(caseColor),
      roughness: 0.45,
      metalness: 0.2,
      transparent: true,
      opacity: 1,
    });

    const bodyGeo = new THREE.BoxGeometry(3.2, 1.95, 1.85);
    const bodyMesh = new THREE.Mesh(bodyGeo, caseMaterial);
    bodyMesh.position.y = -0.1;
    casingGroup.add(bodyMesh);

    // Base hold-down flange
    const baseGeo = new THREE.BoxGeometry(3.42, 0.18, 2.02);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.6,
      metalness: 0.15,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -1.06;
    casingGroup.add(baseMesh);

    // Side structural ribs
    const ribGeo = new THREE.BoxGeometry(0.08, 1.72, 1.92);
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(ribGeo, caseMaterial);
      rib.position.set(i * 0.56, -0.1, 0);
      casingGroup.add(rib);
    }

    // Front technical label plate
    const labelTexture = createLabelTexture({
      brand: batteryBrand,
      model_name: batteryModelName,
      battery_type: batteryType,
      capacity_ah: batteryCapacityAh,
      cca: batteryCca,
      voltage: batteryVoltage,
      warranty_months: batteryWarrantyMonths,
      sku: batterySku,
      case_color: batteryCaseColor,
      top_color: batteryTopColor,
    });
    const labelGeo = new THREE.PlaneGeometry(2.75, 1.38);
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTexture,
      roughness: 0.3,
      metalness: 0.08,
    });
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.position.set(0, -0.08, 0.94);
    casingGroup.add(labelMesh);

    // 2. INTERNAL 6-CELL PLATE MODULES GROUP
    const cellsGroup = new THREE.Group();
    rootGroup.add(cellsGroup);

    const plateMatPos = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.35,
      metalness: 0.8,
    });
    const plateMatNeg = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.35,
      metalness: 0.55,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.2,
    });
    const separatorMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.85,
      metalness: 0.05,
    });

    const cellPlateGeo = new THREE.BoxGeometry(0.36, 1.35, 1.42);
    const sepGeo = new THREE.BoxGeometry(0.04, 1.38, 1.46);

    for (let c = 0; c < 6; c++) {
      const x = -1.2 + c * 0.48;
      const cellChamber = new THREE.Group();
      cellChamber.position.set(x, -0.08, 0);

      const core = new THREE.Mesh(
        cellPlateGeo,
        c % 2 === 0 ? plateMatPos : plateMatNeg
      );
      cellChamber.add(core);

      const sepLeft = new THREE.Mesh(sepGeo, separatorMat);
      sepLeft.position.x = -0.21;
      cellChamber.add(sepLeft);

      const sepRight = new THREE.Mesh(sepGeo, separatorMat);
      sepRight.position.x = 0.21;
      cellChamber.add(sepRight);

      cellsGroup.add(cellChamber);
    }

    // 3. INTER-CELL BUSBAR & TOP COVER GROUP
    const topLidGroup = new THREE.Group();
    rootGroup.add(topLidGroup);

    const lidMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(topColor),
      roughness: 0.32,
      metalness: 0.25,
    });

    const lidGeo = new THREE.BoxGeometry(3.26, 0.28, 1.9);
    const lidMesh = new THREE.Mesh(lidGeo, lidMat);
    lidMesh.position.y = 0.96;
    topLidGroup.add(lidMesh);

    // Vent manifold bar
    const ventMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4,
      metalness: 0.3,
    });
    const ventBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.09, 0.46),
      ventMat
    );
    ventBar.position.set(0, 1.13, -0.18);
    topLidGroup.add(ventBar);

    // 6 sealed cell vent caps
    const capGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 20);
    for (let c = 0; c < 6; c++) {
      const cap = new THREE.Mesh(capGeo, lidMat);
      cap.position.set(-0.88 + c * 0.352, 1.18, -0.18);
      topLidGroup.add(cap);
    }

    // Carry handle arch
    const handleMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.3,
    });
    const handleBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.08, 0.14),
      handleMat
    );
    handleBar.position.set(0, 1.15, 0.62);
    topLidGroup.add(handleBar);

    // 4. HYDROMETER ("MAGIC EYE") INDICATOR
    const hydrometerGroup = new THREE.Group();
    topLidGroup.add(hydrometerGroup);

    const hydroRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.08, 24),
      ventMat
    );
    hydroRing.position.set(0.75, 1.12, 0.38);
    hydrometerGroup.add(hydroRing);

    const hydroEyeMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.2,
    });
    const hydroEye = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.1, 24),
      hydroEyeMat
    );
    hydroEye.position.set(0.75, 1.13, 0.38);
    hydrometerGroup.add(hydroEye);

    // 5. TERMINALS & BUSBAR GROUP
    const terminalsGroup = new THREE.Group();
    topLidGroup.add(terminalsGroup);

    const copperBusMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.9,
    });
    const busbar = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.07, 0.18),
      copperBusMat
    );
    busbar.position.set(0, 0.78, 0.35);
    terminalsGroup.add(busbar);

    const leadMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.92,
    });

    // Positive terminal (+)
    const posCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.24, 0.1, 24),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.4,
      })
    );
    posCollar.position.set(-1.18, 1.13, 0.42);
    terminalsGroup.add(posCollar);

    const posPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.145, 0.34, 24),
      leadMat
    );
    posPost.position.set(-1.18, 1.29, 0.42);
    terminalsGroup.add(posPost);

    // Negative terminal (-)
    const negCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.24, 0.1, 24),
      new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        emissive: 0x1e3a8a,
        emissiveIntensity: 0.4,
      })
    );
    negCollar.position.set(1.18, 1.13, 0.42);
    terminalsGroup.add(negCollar);

    const negPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.135, 0.34, 24),
      leadMat
    );
    negPost.position.set(1.18, 1.29, 0.42);
    terminalsGroup.add(negPost);

    // Pointer interaction for smooth orbit rotation
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      renderer.domElement.style.cursor = "grabbing";
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      stateRef.current.targetRotY += dx * 0.0085;
      stateRef.current.targetRotX = Math.max(
        -0.45,
        Math.min(0.85, stateRef.current.targetRotX + dy * 0.006)
      );
    };
    const onPointerUp = () => {
      isDragging = false;
      renderer.domElement.style.cursor = "grab";
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (stateRef.current.autoRotate && !isDragging) {
        stateRef.current.targetRotY += 0.0042;
      }

      rootGroup.rotation.y += (stateRef.current.targetRotY - rootGroup.rotation.y) * 0.08;
      rootGroup.rotation.x += (stateRef.current.targetRotX - rootGroup.rotation.x) * 0.08;
      rootGroup.position.y = Math.sin(t * 1.4) * 0.05;

      const isExploded = stateRef.current.exploded;
      const mod = stateRef.current.activeModule;

      // Exploded view interpolation
      const targetLidY = isExploded ? 0.92 : 0;
      const targetCellsY = isExploded ? 0.25 : 0;
      const targetCaseOpacity = isExploded ? 0.28 : 1;

      topLidGroup.position.y += (targetLidY - topLidGroup.position.y) * 0.08;
      cellsGroup.position.y += (targetCellsY - cellsGroup.position.y) * 0.08;
      caseMaterial.opacity += (targetCaseOpacity - caseMaterial.opacity) * 0.08;
      caseMaterial.depthWrite = caseMaterial.opacity > 0.8;

      // Module highlight pulse
      const pulse = 0.45 + Math.sin(t * 4) * 0.35;
      copperBusMat.emissive.setHex(mod === "terminals" ? 0xd97706 : 0x000000);
      copperBusMat.emissiveIntensity = mod === "terminals" ? pulse : 0;

      plateMatNeg.emissiveIntensity = mod === "cells" ? 0.75 + pulse * 0.5 : 0.2;
      hydroEyeMat.emissiveIntensity = mod === "hydrometer" ? 2.4 + pulse : 1.4;
      caseMaterial.emissive.setHex(mod === "casing" ? 0x92400e : 0x000000);
      caseMaterial.emissiveIntensity = mod === "casing" ? 0.35 + pulse * 0.25 : 0;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      labelTexture.dispose();
      renderer.dispose();
    };
  }, [
    batteryBrand,
    batteryModelName,
    batteryType,
    batteryCapacityAh,
    batteryCca,
    batteryVoltage,
    batteryWarrantyMonths,
    batterySku,
    batteryCaseColor,
    batteryTopColor,
  ]);

  const currentSpec =
    MODULE_SPECS.find((m) => m.key === activeModule) || MODULE_SPECS[0];

  const handleResetView = () => {
    stateRef.current.targetRotY = -0.52;
    stateRef.current.targetRotX = 0.28;
    setExploded(false);
    setActiveModule("overview");
  };

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-gradient-to-b from-slate-900/95 via-slate-950 to-slate-950 overflow-hidden shadow-2xl">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3 bg-slate-900/80">
        <div className="flex items-center gap-2">
          <Badge variant="default" className="font-semibold">
            <Sparkles className="w-3 h-3" /> Three.js 3D Interactive
          </Badge>
          <span className="text-xs text-slate-400 hidden sm:inline">
            ลากเมาส์เพื่อหมุนดูรอบทิศ 360°
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={exploded ? "default" : "outline"}
            onClick={() => setExploded((v) => !v)}
          >
            <Layers className="w-3.5 h-3.5" />
            {exploded ? "ประกอบกลับ" : "แยกชิ้นส่วน (Exploded)"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={autoRotate ? "secondary" : "outline"}
            onClick={() => setAutoRotate((v) => !v)}
          >
            <Eye className="w-3.5 h-3.5" />
            {autoRotate ? "หมุนอัตโนมัติ" : "หยุดหมุน"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleResetView}
            title="รีเซ็ตมุมมอง"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* 3D Viewport */}
      <div className={`relative w-full ${heightClassName} bg-grid-pattern`}>
        {webglError ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-slate-400">
            <div>
              <Zap className="mx-auto mb-2 h-10 w-10 text-amber-400" />
              <p className="font-medium text-slate-200">
                เบราว์เซอร์ไม่รองรับ WebGL 3D
              </p>
              <p className="text-xs mt-1">
                สามารถดูสเปกเทคนิคและรายละเอียดโมดูลแบตเตอรี่ได้ด้านล่าง
              </p>
            </div>
          </div>
        ) : (
          <div ref={containerRef} className="h-full w-full" />
        )}

        {/* Floating Live Telemetry Overlay */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5">
          <div className="rounded-xl border border-slate-700/70 bg-slate-950/80 px-3 py-2 backdrop-blur-md">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              {battery?.brand || "TanapatBattery Pro"} • {battery?.battery_type || "SMF"}
            </div>
            <div className="text-sm font-bold text-white">
              {battery?.model_name || "12V Automotive Module"}
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <div className="rounded-lg border border-amber-500/30 bg-slate-950/85 px-2.5 py-1 text-xs backdrop-blur-md">
              <span className="text-slate-400">กำลังไฟ: </span>
              <span className="font-semibold text-amber-300">
                {battery?.voltage ?? 12}V / {battery?.capacity_ah ?? 65}Ah
              </span>
            </div>
            <div className="rounded-lg border border-sky-500/30 bg-slate-950/85 px-2.5 py-1 text-xs backdrop-blur-md">
              <span className="text-slate-400">CCA: </span>
              <span className="font-semibold text-sky-300">
                {battery?.cca ?? 620} A
              </span>
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-slate-950/85 px-2.5 py-1 text-xs backdrop-blur-md">
              <span className="text-slate-400">รับประกัน: </span>
              <span className="font-semibold text-emerald-300">
                {battery?.warranty_months ?? 12} เดือน
              </span>
            </div>
          </div>

          {battery?.price_thb ? (
            <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-amber-500/40 bg-slate-950/90 px-3 py-1.5 backdrop-blur-md">
              <div>
                <div className="text-[10px] text-slate-400">ราคาเริ่มต้น (หลังเทิร์น)</div>
                <div className="text-base font-bold text-amber-400">
                  {formatTHB(
                    Math.max(
                      0,
                      battery.price_thb - (battery.trade_in_discount_thb ?? 0)
                    )
                  )}
                </div>
              </div>
              {onBookSelected && (
                <Button size="sm" onClick={onBookSelected}>
                  จองเปลี่ยนรุ่นนี้
                </Button>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Interactive Technical Module Selector */}
      {!compact && (
        <div className="border-t border-slate-800/80 bg-slate-900/60 p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {MODULE_SPECS.map((mod) => (
              <button
                key={mod.key}
                type="button"
                onClick={() => setActiveModule(mod.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer border ${
                  activeModule === mod.key
                    ? "border-amber-500/70 bg-amber-500/15 text-amber-300"
                    : "border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                {mod.titleTh}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-semibold text-white">
                  {currentSpec.titleTh}
                </span>
                <span className="text-xs text-slate-500">
                  ({currentSpec.subtitleEn})
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {currentSpec.detailTh}
              </p>
            </div>
            <div className="shrink-0">
              <Badge variant="success" className="py-1 px-3">
                <ShieldCheck className="w-3.5 h-3.5" />
                {currentSpec.metric}
              </Badge>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

