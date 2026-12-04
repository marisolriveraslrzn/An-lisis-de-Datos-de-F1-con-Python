import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Layers,
  Play,
  Pause,
  RotateCcw,
  Check,
  Copy,
  Terminal,
  Compass,
  Wind,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Code2,
  Wrench,
  Activity,
  Camera,
  Eye,
  Cpu
} from 'lucide-react';

// ============================================================================
// MOTOR DE ANIMACIÓN TWEEN COMPATIBLE CON GSAP (SIN DEPENDENCIA EXTERNA)
// ============================================================================
const EASINGS = {
  'power2.out': (t) => 1 - Math.pow(1 - t, 2),
  'power3.out': (t) => 1 - Math.pow(1 - t, 3),
  'power3.inOut': (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  'back.out(1.6)': (t) => {
    const c1 = 1.6;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
};

const activeTweens = new Map();
let tweenLoopActive = false;

function runTweenLoop(now) {
  if (activeTweens.size === 0) {
    tweenLoopActive = false;
    return;
  }
  activeTweens.forEach((tween, key) => {
    const rawProgress = Math.min((now - tween.startTime) / tween.durationMs, 1);
    const eased = tween.easeFn(rawProgress);
    for (const prop of tween.props) {
      tween.target[prop.name] = prop.start + (prop.end - prop.start) * eased;
    }
    if (rawProgress >= 1) {
      activeTweens.delete(key);
    }
  });
  requestAnimationFrame(runTweenLoop);
}

const gsap = {
  to(target, config) {
    if (!target) return;
    const { duration = 0.5, ease = 'power2.out', ...endProps } = config;
    const easeFn = EASINGS[ease] || EASINGS['power2.out'];
    const props = [];

    for (const [name, endVal] of Object.entries(endProps)) {
      if (typeof target[name] === 'number' && typeof endVal === 'number') {
        props.push({ name, start: target[name], end: endVal });
      }
    }

    if (props.length === 0) return;

    const existing = activeTweens.get(target);
    if (existing) {
      const mergedMap = new Map(existing.props.map((p) => [p.name, p]));
      props.forEach((p) => mergedMap.set(p.name, p));
      activeTweens.set(target, {
        target,
        startTime: performance.now(),
        durationMs: Math.max(duration * 1000, 16),
        easeFn,
        props: Array.from(mergedMap.values())
      });
    } else {
      activeTweens.set(target, {
        target,
        startTime: performance.now(),
        durationMs: Math.max(duration * 1000, 16),
        easeFn,
        props
      });
    }

    if (!tweenLoopActive) {
      tweenLoopActive = true;
      requestAnimationFrame(runTweenLoop);
    }
  }
};

// ============================================================================
// 1. CONFIGURACIÓN DE ESCUDERÍAS OFICIALES (PBR COLORS & ACCENTS)
// ============================================================================
const TEAMS = {
  mclaren: {
    id: 'mclaren',
    name: 'McLaren F1 Team',
    chassis: 'MCL38 · PAPAYA & ICE BLUE',
    primaryHex: '#E89560',
    secondaryHex: '#84B6C8',
    rimHex: '#D4AF37',
    accent: '#FF8700',
    badge: '#FF8700',
    number: '47'
  },
  ferrari: {
    id: 'ferrari',
    name: 'Scuderia Ferrari',
    chassis: 'SF-24 · ROSSO CORSA',
    primaryHex: '#D91E2A',
    secondaryHex: '#FACC15',
    rimHex: '#1E293B',
    accent: '#EF4444',
    badge: '#DC0000',
    number: '16'
  },
  redbull: {
    id: 'redbull',
    name: 'Oracle Red Bull Racing',
    chassis: 'RB20 · MATTE NAVY',
    primaryHex: '#182B68',
    secondaryHex: '#D91E48',
    rimHex: '#FACC15',
    accent: '#3B82F6',
    badge: '#1E41FF',
    number: '01'
  },
  mercedes: {
    id: 'mercedes',
    name: 'Mercedes-AMG PETRONAS',
    chassis: 'W15 · SILVER & PETRONAS',
    primaryHex: '#94A3B8',
    secondaryHex: '#00D2BE',
    rimHex: '#00D2BE',
    accent: '#00D2BE',
    badge: '#00D2BE',
    number: '44'
  },
  aston: {
    id: 'aston',
    name: 'Aston Martin Aramco',
    chassis: 'AMR24 · RACING GREEN',
    primaryHex: '#005F54',
    secondaryHex: '#C5D800',
    rimHex: '#C5D800',
    accent: '#CEDC00',
    badge: '#006F62',
    number: '14'
  }
};

// ============================================================================
// 2. CATÁLOGO DE 7 SUBCONJUNTOS 3D (PYTHON DATA TYPES + INGENIERÍA F1)
// ============================================================================
const CAR_SYSTEMS = [
  {
    id: 'frontWing',
    keyNum: '1',
    name: 'Alerón Delantero',
    shortName: 'Front Wing',
    zoneCode: 'AERO-FRONT · Z01',
    anchorLocal: [0, 0.35, 2.35],
    hudOffset: { x: -135, y: -90 },
    explodeDelta: [0, 0.08, 0.95],
    cameraView: { pos: [-2.6, 1.35, 3.8], target: [0, 0.25, 2.1] },
    python: {
      typeBadge: 'INT / FLOAT',
      hudHeader: 'INTEGER / FLOAT',
      hudSub: 'flaps: int = 4 | downforce: float = 412.8',
      description:
        'En telemetría de F1, los enteros (int) cuantifican elementos discretos como los 4 planos del alerón o la marcha engranada, mientras que los flotantes (float) miden con precisión decimal la carga aerodinámica (kg) y el ángulo de ataque (°).',
      metrics: [
        { label: 'Tipo Python', value: 'int & float' },
        { label: 'Flaps Activos', value: '4 (int)' },
        { label: 'Carga Frontal', value: '412.85 kg' },
        { label: 'Balance Aero', value: '32.51 %' }
      ],
      fileName: 'front_wing_types.py',
      code: `# Tipos numéricos en ajuste de alerón delantero
flaps_activos: int = 4
angulo_flap_deg: float = 18.75
carga_delantera_kg: float = 412.85
carga_total_kg: float = 1270.0

# División estándar en Python siempre retorna float
balance_aero: float = (carga_delantera_kg / carga_total_kg) * 100
print(f"Elementos: {flaps_activos} ({type(flaps_activos).__name__})")
print(f"Balance Delantero: {balance_aero:.2f}% ({type(balance_aero).__name__})")`,
      defaultOutput: `Elementos: 4 (int)\nBalance Delantero: 32.51% (float)`
    },
    engineering: {
      badge: 'AERODINÁMICA · OUTWASH',
      hudHeader: '4-ELEMENT FRONT WING',
      hudSub: '32.5% Downforce | Outwash Y250',
      description:
        'Primer componente en contactar el flujo laminar. Genera hasta el 32.5% de la carga aerodinámica total y desvía la estela turbulenta (outwash) alrededor de los neumáticos delanteros.',
      bars: [
        { label: 'Carga Vertical Generada', pct: 84, val: '412.8 kg' },
        { label: 'Eficiencia Outwash', pct: 91, val: '91.0%' },
        { label: 'Rigidez Flexión FIA', pct: 96, val: '< 10 mm' }
      ],
      specs: [
        { label: 'Material', value: 'Carbono T1100G' },
        { label: 'Rango Flap', value: '12.0° – 24.5°' },
        { label: 'Peso Conjunto', value: '9.4 kg' },
        { label: 'Sensores', value: '16 Taps Presión' }
      ]
    }
  },
  {
    id: 'suspensionWheels',
    keyNum: '2',
    name: 'Neumáticos y Suspensión',
    shortName: 'Neumáticos',
    zoneCode: 'DYNAMICS · Z02',
    anchorLocal: [-0.88, 0.38, 1.45],
    hudOffset: { x: -165, y: 80 },
    explodeDelta: [0, 0.05, 0.25], // Sus ruedas se expanden lateralmente en X
    cameraView: { pos: [-2.8, 1.15, 2.2], target: [-0.7, 0.35, 1.35] },
    python: {
      typeBadge: 'LIST [ ]',
      hudHeader: 'LIST LAP TIMES',
      hudSub: 'lap_times = [78.412, 77.985, 77.640]',
      description:
        'Las listas (list) almacenan colecciones ordenadas y mutables, ideales para registrar tiempos por vuelta consecutivos, temperaturas de los 4 neumáticos Pirelli [FL, FR, RL, RR] o degradación por stint.',
      metrics: [
        { label: 'Estructura', value: 'list (mutable)' },
        { label: 'Longitud len()', value: '4 vueltas' },
        { label: 'Mejor Vuelta', value: '77.318 s' },
        { label: 'Presión PSI', value: '[23.5, 23.6, 20.4, 20.5]' }
      ],
      fileName: 'list_lap_times.py',
      code: `# Lista mutable de tiempos de vuelta (segundos)
lap_times: list[float] = [78.412, 77.985, 77.640]

# Añadir nueva vuelta rápida al stint (.append)
lap_times.append(77.318)

mejor_vuelta = min(lap_times)
delta = lap_times[0] - mejor_vuelta
print(f"Historial ({len(lap_times)} vueltas): {lap_times}")
print(f"Récord Stint: {mejor_vuelta:.3f}s (-{delta:.3f}s)")`,
      defaultOutput: `Historial (4 vueltas): [78.412, 77.985, 77.64, 77.318]\nRécord Stint: 77.318s (-1.094s)`
    },
    engineering: {
      badge: 'DINÁMICA · PIRELLI 18"',
      hudHeader: 'PUSH-ROD & PIRELLI P-ZERO',
      hudSub: 'Ventana Térmica: 95°C – 105°C',
      description:
        'Suspensión de doble horquilla en fibra de carbono (Push-Rod delantero / Pull-Rod trasero) con discos carbono-cerámicos ventilados y llantas BBS de 18 pulgadas.',
      bars: [
        { label: 'Agarre Lateral Pico', pct: 95, val: '5.2 G' },
        { label: 'Estabilidad Anti-Dive', pct: 89, val: '42.0%' },
        { label: 'Temperatura Óptima', pct: 92, val: '101.4 °C' }
      ],
      specs: [
        { label: 'Delantera', value: 'Push-Rod Carbono' },
        { label: 'Frenos', value: 'Carbono 328x32mm' },
        { label: 'Llantas', value: '18" Magnesio BBS' },
        { label: 'Compuesto', value: 'Pirelli C3 Medium' }
      ]
    }
  },
  {
    id: 'chassis',
    keyNum: '3',
    name: 'Chasis y Monocasco',
    shortName: 'Monocasco',
    zoneCode: 'STRUCTURAL · Z03',
    anchorLocal: [0, 0.52, 0.95],
    hudOffset: { x: -155, y: -115 },
    explodeDelta: [0, 0.25, 0.15],
    cameraView: { pos: [-2.7, 1.65, 1.5], target: [0, 0.45, 0.7] },
    python: {
      typeBadge: 'STR (STRING)',
      hudHeader: 'STRING OPERATIONS',
      hudSub: 'telemetry_id = "2026_MCL_MONZA_Q3"',
      description:
        'Las cadenas de texto (str) identifican códigos de piloto ("NOR", "VER"), nombres de circuitos, mensajes de radio y etiquetas de paquetes de telemetría mediante slicing y métodos de formato.',
      metrics: [
        { label: 'Tipo Python', value: 'str (inmutable)' },
        { label: 'Código Piloto', value: "'NOR' (len=3)" },
        { label: 'Método .upper()', value: "'MONZA_GP'" },
        { label: 'Slicing [:3]', value: "'MCL'" }
      ],
      fileName: 'string_operations.py',
      code: `# Procesamiento de etiquetas de telemetría con Strings
raw_radio: str = "  box box, mode push lap 47  "
clean_msg: str = raw_radio.strip().upper()

chasis_code: str = "MCL38-47-MONZA"
escuderia: str = chasis_code[:3]
circuito: str = chasis_code.split("-")[-1]

print(f"Radio: '{clean_msg}'")
print(f"Equipo: {escuderia} | Trazado: {circuito}")`,
      defaultOutput: `Radio: 'BOX BOX, MODE PUSH LAP 47'\nEquipo: MCL | Trazado: MONZA`
    },
    engineering: {
      badge: 'CÉLULA DE SUPERVIVENCIA',
      hudHeader: 'CARBON-KEVLAR MONOCOQUE',
      hudSub: 'Homologación FIA > 45G | 798 kg Min',
      description:
        'Célula de supervivencia construida en sándwich de fibra de carbono y panel de abeja (honeycomb) de Kevlar/Nomex. Integra el depósito de combustible y soporta el motor V6.',
      bars: [
        { label: 'Rigidez Torsional', pct: 98, val: '68,000 Nm/°' },
        { label: 'Absorción Impacto', pct: 100, val: '> 45 G FIA' },
        { label: 'Distribución Peso', pct: 86, val: '45.8% / 54.2%' }
      ],
      specs: [
        { label: 'Peso Mínimo FIA', value: '798.0 kg' },
        { label: 'Núcleo', value: 'Nomex Honeycomb' },
        { label: 'Tanque Fuel', value: '110 kg Kevlar' },
        { label: 'Tubo Pitot', value: 'Láser / Presión' }
      ]
    }
  },
  {
    id: 'haloCockpit',
    keyNum: '4',
    name: 'Halo y Cockpit ECU',
    shortName: 'Halo & ECU',
    zoneCode: 'SAFETY · Z04',
    anchorLocal: [0, 0.88, 0.25],
    hudOffset: { x: -45, y: -140 },
    explodeDelta: [0, 0.85, 0.05],
    cameraView: { pos: [-1.85, 1.85, 1.15], target: [0, 0.72, 0.2] },
    python: {
      typeBadge: 'DICT { : }',
      hudHeader: 'DICTIONARY · ECU STATE',
      hudSub: '{"gear": 8, "rpm": 11850, "ers": "HOTLAP"}',
      description:
        'Los diccionarios (dict) asocian claves únicas con valores instantáneos. La centralita ECU del volante actualiza un diccionario cada milisegundo con marcha, RPM, reparto de frenada y mapa eléctrico.',
      metrics: [
        { label: 'Estructura', value: 'dict (hash map)' },
        { label: 'Acceso Clave', value: "ecu['gear'] -> 8" },
        { label: 'Brake Bias', value: '56.4 %' },
        { label: 'Mapa ERS', value: "'OVERTAKE'" }
      ],
      fileName: 'cockpit_ecu_dict.py',
      code: `# Diccionario de estado en tiempo real de la ECU del volante
ecu_state: dict = {
    "gear": 8,
    "rpm": 11850,
    "brake_bias": 56.4,
    "ers_mode": "OVERTAKE"
}

# Actualización dinámica en curva lenta
ecu_state["gear"] = 3
ecu_state["brake_bias"] = 57.2
print("Telemetría Volante:", ecu_state)`,
      defaultOutput: `Telemetría Volante: {'gear': 3, 'rpm': 11850, 'brake_bias': 57.2, 'ers_mode': 'OVERTAKE'}`
    },
    engineering: {
      badge: 'SEGURIDAD · TITANIO GRADO 5',
      hudHeader: 'TITANIUM HALO · 125 kN LOAD',
      hudSub: 'Resistencia: 12 Toneladas | Peso: 7.0 kg',
      description:
        'Arco de titanio Grado 5 aeroespacial de 7 kg capaz de resistir cargas de 125 kN (12 toneladas), coronado por la toma de aire Airbox y la cámara T-Cam FIA.',
      bars: [
        { label: 'Resistencia Estructural', pct: 100, val: '125 kN (12 T)' },
        { label: 'Relación Peso/Fuerza', pct: 97, val: '7.0 kg Ti-6Al-4V' },
        { label: 'Canales Volante ECU', pct: 90, val: '300+ Sensores' }
      ],
      specs: [
        { label: 'Aleación', value: 'Titanio Ti-6Al-4V' },
        { label: 'Peso Arco', value: '7.0 kg' },
        { label: 'Display', value: 'PCU-8D OLED' },
        { label: 'Cámara FIA', value: 'T-Cam 4K HDR' }
      ]
    }
  },
  {
    id: 'sidepods',
    keyNum: '5',
    name: 'Pontones y Suelo Venturi',
    shortName: 'Suelo Venturi',
    zoneCode: 'GROUND-EFFECT · Z05',
    anchorLocal: [-0.62, 0.45, -0.35],
    hudOffset: { x: -120, y: 110 },
    explodeDelta: [0, -0.18, -0.05], // Los pontones además se abren en X
    cameraView: { pos: [-2.9, 1.35, -0.35], target: [0, 0.4, -0.35] },
    python: {
      typeBadge: 'SET { }',
      hudHeader: 'SET · UNIQUE SENSORS',
      hudSub: 'alerts = {"WATER_TEMP", "VENTURI_SEAL"}',
      description:
        'Los conjuntos (set) almacenan elementos únicos sin duplicados y permiten operaciones de teoría de conjuntos (intersección &, unión |) para detectar alertas persistentes entre sectores.',
      metrics: [
        { label: 'Estructura', value: 'set (sin duplicados)' },
        { label: 'Operación', value: 'Intersección (&)' },
        { label: 'Carga Suelo', value: '60.0 % Total' },
        { label: 'Temp. Radiador', value: '108.2 °C' }
      ],
      fileName: 'sensor_alerts_set.py',
      code: `# Filtrado de alertas únicas por sector usando Sets
alertas_sector_1: set[str] = {"WATER_TEMP", "ERS_DERATE", "WATER_TEMP"}
alertas_sector_2: set[str] = {"WATER_TEMP", "FLOOR_STALL"}

# Elementos únicos en S1 y persistentes en ambos sectores
persistentes = alertas_sector_1 & alertas_sector_2
print(f"Únicas S1 ({len(alertas_sector_1)}): {alertas_sector_1}")
print(f"Críticas persistentes: {persistentes}")`,
      defaultOutput: `Únicas S1 (2): {'WATER_TEMP', 'ERS_DERATE'}\nCríticas persistentes: {'WATER_TEMP'}`
    },
    engineering: {
      badge: 'EFECTO SUELO · BERNOULLI',
      hudHeader: 'VENTURI TUNNELS & SIDEPODS',
      hudSub: '60% Carga Total | Downwash Ramp',
      description:
        'Los túneles Venturi bajo el suelo aceleran el flujo de aire succionando el monoplaza al asfalto (~60% de la carga total), mientras los pontones evacúan el calor de los radiadores.',
      bars: [
        { label: 'Contribución Carga Total', pct: 94, val: '~60.0%' },
        { label: 'Eficiencia Refrigeración', pct: 88, val: '940 kW Disip.' },
        { label: 'Sellado Vórtice Borde', pct: 91, val: 'Edge Wing' }
      ],
      specs: [
        { label: 'Principio', value: 'Efecto Venturi' },
        { label: 'Perfil Pontón', value: 'Rampa Downwash' },
        { label: 'Intercoolers', value: 'Aire-Agua / Aceite' },
        { label: 'Patín Fondo', value: 'Plancha Titanio' }
      ]
    }
  },
  {
    id: 'powerUnit',
    keyNum: '6',
    name: 'Unidad de Potencia V6',
    shortName: 'Motor V6',
    zoneCode: 'POWERTRAIN · Z06',
    anchorLocal: [0, 0.65, -0.95],
    hudOffset: { x: 130, y: -115 },
    explodeDelta: [0, 0.55, -0.25], // El capó motor se eleva revelando el V6 interno
    cameraView: { pos: [-2.65, 1.75, -1.65], target: [0, 0.55, -0.95] },
    python: {
      typeBadge: 'TUPLE ( , )',
      hudHeader: 'IMMUTABLE TUPLE',
      hudSub: 'pu_fia = ("1.6L V6 Turbo", 15000, 120)',
      description:
        'Las tuplas (tuple) son secuencias inmutables. Representan parámetros técnicos congelados por reglamento FIA que no pueden alterarse en carrera: cilindrada (1.6L), límite de 15,000 RPM y potencia MGU-K (120 kW).',
      metrics: [
        { label: 'Estructura', value: 'tuple (inmutable)' },
        { label: 'Arquitectura', value: "'1.6L V6 90°'" },
        { label: 'Límite FIA', value: '15,000 RPM' },
        { label: 'MGU-K', value: '120 kW (163 HP)' }
      ],
      fileName: 'immutable_tuple.py',
      code: `# Tupla inmutable: especificaciones congeladas por reglamento FIA
pu_homologacion: tuple = ("1.6L V6 Turbo", 15000, 120, 52.4)

# Desempaquetado (Unpacking) de la tupla
motor, max_rpm, mgu_k_kw, eficiencia = pu_homologacion
print(f"Motor: {motor} | Corte: {max_rpm} RPM")
print(f"Híbrido MGU-K: {mgu_k_kw} kW | Eficiencia Térmica: {eficiencia}%")`,
      defaultOutput: `Motor: 1.6L V6 Turbo | Corte: 15000 RPM\nHíbrido MGU-K: 120 kW | Eficiencia Térmica: 52.4%`
    },
    engineering: {
      badge: 'V6 TURBO HÍBRIDO · 1000+ HP',
      hudHeader: '1.6L V6 + MGU-K / MGU-H',
      hudSub: 'Eficiencia Térmica > 52% | 15,000 RPM',
      description:
        'Motor de combustión interna V6 a 90° con turbocompresor y doble generador eléctrico (MGU-K cinético y MGU-H térmico). Supera los 1,000 HP con una eficiencia térmica récord superior al 52%.',
      bars: [
        { label: 'Potencia Combinada', pct: 98, val: '~1,020 HP' },
        { label: 'Eficiencia Térmica', pct: 95, val: '52.4 % Récord' },
        { label: 'Despliegue ERS', pct: 92, val: '4 MJ / Vuelta' }
      ],
      specs: [
        { label: 'Cilindrada', value: '1,600 cc V6 90°' },
        { label: 'Flujo Combustible', value: '100 kg/h Máx' },
        { label: 'MGU-K Boost', value: '120 kW (163 HP)' },
        { label: 'Peso Mínimo PU', value: '151 kg FIA' }
      ]
    }
  },
  {
    id: 'rearWing',
    keyNum: '7',
    name: 'Alerón Trasero y DRS',
    shortName: 'Alerón DRS',
    zoneCode: 'AERO-REAR · Z07',
    anchorLocal: [0, 0.92, -2.18],
    hudOffset: { x: 145, y: -75 },
    explodeDelta: [0, 0.22, -0.95],
    cameraView: { pos: [-2.45, 1.55, -3.45], target: [0, 0.72, -2.0] },
    python: {
      typeBadge: 'BOOLEAN (True/False)',
      hudHeader: 'BOOLEAN · TRUE / FALSE',
      hudSub: 'drs_open = True | gap < 1.0s',
      description:
        'Los booleanos (bool) evalúan condiciones binarias: True o False. El sistema DRS solo abre el flap trasero (True) si el piloto está en zona DRS, a menos de 1.0 segundo del coche precedente y sin bandera amarilla.',
      metrics: [
        { label: 'Tipo Python', value: 'bool (True / False)' },
        { label: 'Estado DRS', value: 'Dinámico (Interactivo)' },
        { label: 'Ganancia Punta', value: '+18.5 km/h' },
        { label: 'Apertura Slot', value: '85 mm FIA' }
      ],
      fileName: 'boolean_drs.py',
      code: `# Evaluación Booleana para apertura del alerón DRS
gap_delantero: float = 0.72
en_zona_drs: bool = True
bandera_amarilla: bool = False

drs_open: bool = (gap_delantero < 1.0) and en_zona_drs and not bandera_amarilla
print(f"Gap: {gap_delantero}s | DRS Abierto: {drs_open} ({type(drs_open).__name__})")`,
      defaultOutput: `Gap: 0.72s | DRS Abierto: True (bool)`
    },
    engineering: {
      badge: 'DRAG REDUCTION SYSTEM',
      hudHeader: 'REAR WING & DRS ACTUATOR',
      hudSub: '-24% Drag | +18 km/h Top Speed',
      description:
        'Genera carga aerodinámica crítica sobre el eje motriz trasero. Al activarse el DRS hidráulico, el plano superior pivota abriendo una ranura de 85 mm que reduce la resistencia aerodinámica hasta un 24%.',
      bars: [
        { label: 'Reducción de Drag (DRS)', pct: 88, val: '-24.0 %' },
        { label: 'Ganancia Velocidad Punta', pct: 93, val: '+18.5 km/h' },
        { label: 'Tiempo Actuación', pct: 97, val: '65 ms Hidráulico' }
      ],
      specs: [
        { label: 'Apertura Máx.', value: '85 mm (FIA)' },
        { label: 'Actuador', value: 'Hidráulico Central' },
        { label: 'Beam Wing', value: 'Doble Elemento' },
        { label: 'Cierre Auto', value: 'Al pisar freno' }
      ]
    }
  }
];

// Presets de cámara rápida
const CAMERA_PRESETS = [
  { id: 'iso', label: 'Isométrica 3/4', pos: [-3.9, 2.35, 3.85], target: [0, 0.45, 0.1] },
  { id: 'front', label: 'Frontal', pos: [0, 1.05, 4.9], target: [0, 0.45, 0.2] },
  { id: 'side', label: 'Lateral', pos: [-5.2, 1.15, 0], target: [0, 0.45, 0] },
  { id: 'top', label: 'Superior', pos: [-0.01, 5.8, 0.1], target: [0, 0.3, 0] }
];

// ============================================================================
// 3. GENERADORES DE TEXTURAS PROCEDURALES (FIBRA DE CARBONO Y DORSAL)
// ============================================================================
function createCarbonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, 64, 64);

  // Patrón trenzado diagonal tipo sarga de carbono
  ctx.fillStyle = '#222733';
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      if ((x + y) % 16 === 0) {
        ctx.fillRect(x, y, 4, 4);
        ctx.fillRect(x + 4, y + 4, 4, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function createNumberDecalTexture(numberStr, bgColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 132px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numberStr, 128, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// 4. COMPONENTE PRINCIPAL REACT + THREE.JS + GSAP
// ============================================================================
export default function App() {
  // Estados de UI y lógica de negocio
  const [selectedTeamKey, setSelectedTeamKey] = useState('mclaren');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hoveredPartId, setHoveredPartId] = useState(null);
  const [mode, setMode] = useState('python'); // 'python' | 'engineering'
  const [explodePct, setExplodePct] = useState(0); // 0 - 100
  const [drsOpen, setDrsOpen] = useState(true);
  const [windTunnel, setWindTunnel] = useState(true);
  const [autoTour, setAutoTour] = useState(false);

  // Estados de HUD proyectado 3D -> 2D
  const [projectedHuds, setProjectedHuds] = useState([]);

  // Estados de consola Python
  const [consoleOutput, setConsoleOutput] = useState(CAR_SYSTEMS[0].python.defaultOutput);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Referencias Three.js
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);

  // Referencias a los 7 grupos 3D y sub-elementos animados
  const groupsRef = useRef({});
  const anchorsRef = useRef({});
  const wheelsRef = useRef([]);
  const wheelMeshesExplodeRef = useRef([]);
  const sidepodWingsExplodeRef = useRef([]);
  const drsFlapRef = useRef(null);
  const drsLedMatRef = useRef(null);
  const engineCoverRef = useRef(null);
  const windParticlesRef = useRef(null);
  const materialsRef = useRef({});

  // Refs mutables para el bucle requestAnimationFrame sin re-renders innecesarios
  const windTunnelRef = useRef(windTunnel);
  const hoveredPartIdRef = useRef(hoveredPartId);
  const selectedIndexRef = useRef(selectedIndex);
  const modeRef = useRef(mode);

  useEffect(() => {
    windTunnelRef.current = windTunnel;
  }, [windTunnel]);

  useEffect(() => {
    hoveredPartIdRef.current = hoveredPartId;
  }, [hoveredPartId]);

  useEffect(() => {
    selectedIndexRef.current = selectedIndex;
  }, [selectedIndex]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const currentTeam = TEAMS[selectedTeamKey];
  const currentSystem = CAR_SYSTEMS[selectedIndex];

  // ==========================================================================
  // INICIALIZACIÓN DE ESCENA THREE.JS + MODELO PROCEDURAL DE F1
  // ==========================================================================
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // 1. Escena y Niebla Atmosférica Oscura
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080B12');
    scene.fog = new THREE.FogExp2('#080B12', 0.055);
    sceneRef.current = scene;

    // 2. Cámara Perspectiva con encuadre isométrico 3/4 inicial
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(-3.9, 2.35, 3.85);
    cameraRef.current = camera;

    // 3. Renderer WebGL Antialias + Sombras Suaves
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. OrbitControls Suavizado
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.0;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(0, 0.45, 0.1);
    controls.update();
    controlsRef.current = controls;

    // 5. Iluminación de Estudio Automotriz (Key + Rim + Fill + Hemisphere)
    const hemiLight = new THREE.HemisphereLight('#cbd5e1', '#0f172a', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.2);
    keyLight.position.set(-5, 8, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    const d = 4.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    scene.add(keyLight);

    const rimLightCyan = new THREE.DirectionalLight('#38bdf8', 1.35);
    rimLightCyan.position.set(5, 3.5, -5);
    scene.add(rimLightCyan);

    const warmAccentLight = new THREE.PointLight('#ff8700', 1.4, 9);
    warmAccentLight.position.set(0, 2.2, 2.5);
    scene.add(warmAccentLight);

    // 6. Grilla Técnica Isométrica de Ingeniería en el Piso
    const gridHelper = new THREE.GridHelper(24, 36, '#334155', '#151c2c');
    gridHelper.position.y = 0.001;
    scene.add(gridHelper);

    // Plano receptor de sombras sutil
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#070a10',
      roughness: 0.85,
      metalness: 0.2
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Anillo técnico circular bajo el monoplaza (estilo plataforma CAD)
    const ringGeo = new THREE.RingGeometry(2.75, 2.79, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28
    });
    const platformRing = new THREE.Mesh(ringGeo, ringMat);
    platformRing.rotation.x = -Math.PI / 2;
    platformRing.position.y = 0.005;
    scene.add(platformRing);

    // 7. Materiales PBR Compartidos
    const carbonTex = createCarbonTexture();
    const primaryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(TEAMS.mclaren.primaryHex),
      metalness: 0.28,
      roughness: 0.26,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14
    });

    const secondaryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(TEAMS.mclaren.secondaryHex),
      metalness: 0.35,
      roughness: 0.28,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18
    });

    const carbonMat = new THREE.MeshStandardMaterial({
      color: '#1b202b',
      map: carbonTex,
      metalness: 0.45,
      roughness: 0.42
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.88,
      roughness: 0.22
    });

    const tireMat = new THREE.MeshStandardMaterial({
      color: '#16181d',
      roughness: 0.78,
      metalness: 0.08
    });

    const pirelliStripeMat = new THREE.MeshBasicMaterial({
      color: '#facc15' // Banda amarilla Pirelli Medium
    });

    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(TEAMS.mclaren.rimHex),
      metalness: 0.82,
      roughness: 0.25
    });

    const brakeGlowMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      emissive: '#ff4500',
      emissiveIntensity: 0.45,
      metalness: 0.8,
      roughness: 0.3
    });

    const drsLedMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#10b981',
      emissiveIntensity: 1.6
    });
    drsLedMatRef.current = drsLedMat;

    const finDecalTex = createNumberDecalTexture(
      TEAMS.mclaren.number,
      TEAMS.mclaren.primaryHex
    );
    const finDecalMat = new THREE.MeshPhysicalMaterial({
      map: finDecalTex,
      metalness: 0.25,
      roughness: 0.28,
      clearcoat: 0.8
    });

    materialsRef.current = {
      primaryMat,
      secondaryMat,
      rimMat,
      finDecalMat,
      warmAccentLight
    };

    // Contenedor maestro del Monoplaza F1 (Eje +Z = Frente / Morro, -Z = Trasera)
    const carRoot = new THREE.Group();
    scene.add(carRoot);

    // Helper para registrar grupo interactivo y ancla HUD
    const registerSystemGroup = (id, anchorCoords) => {
      const grp = new THREE.Group();
      grp.userData.systemId = id;
      carRoot.add(grp);
      groupsRef.current[id] = grp;

      const anchorObj = new THREE.Object3D();
      anchorObj.position.set(...anchorCoords);
      grp.add(anchorObj);
      anchorsRef.current[id] = anchorObj;
      return grp;
    };

    // ========================================================================
    // GRUPO 1: ALERÓN DELANTERO MULTI-PLANO (frontWing)
    // ========================================================================
    const frontWingGrp = registerSystemGroup('frontWing', [0, 0.32, 2.35]);

    // Plano principal curvo + 3 flaps escalonados
    for (let i = 0; i < 4; i++) {
      const w = 1.72 - i * 0.04;
      const flapGeo = new THREE.BoxGeometry(w, 0.022, 0.13);
      const flapMesh = new THREE.Mesh(
        flapGeo,
        i === 0 ? carbonMat : secondaryMat
      );
      flapMesh.position.set(0, 0.13 + i * 0.036, 2.46 - i * 0.11);
      flapMesh.rotation.x = 0.16 + i * 0.06;
      flapMesh.castShadow = true;
      frontWingGrp.add(flapMesh);
    }

    // Pilares centrales de unión con el morro
    [-0.14, 0.14].forEach((xPos) => {
      const pylon = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.16, 0.24),
        carbonMat
      );
      pylon.position.set(xPos, 0.24, 2.28);
      frontWingGrp.add(pylon);

      // Endplates laterales esculpidos
      const endplate = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.28, 0.56),
        secondaryMat
      );
      endplate.position.set(xPos > 0 ? 0.87 : -0.87, 0.24, 2.28);
      endplate.rotation.y = xPos > 0 ? -0.08 : 0.08;
      endplate.castShadow = true;
      frontWingGrp.add(endplate);
    });

    // ========================================================================
    // GRUPO 2: NEUMÁTICOS PIRELLI 18" Y SUSPENSIÓN PUSH-ROD (suspensionWheels)
    // ========================================================================
    const suspGrp = registerSystemGroup('suspensionWheels', [-0.88, 0.38, 1.45]);
    wheelsRef.current = [];
    wheelMeshesExplodeRef.current = [];

    const wheelPositions = [
      { name: 'FL', x: 0.84, y: 0.36, z: 1.48, width: 0.32, radius: 0.36 },
      { name: 'FR', x: -0.84, y: 0.36, z: 1.48, width: 0.32, radius: 0.36 },
      { name: 'RL', x: 0.86, y: 0.38, z: -1.42, width: 0.4, radius: 0.38 },
      { name: 'RR', x: -0.86, y: 0.38, z: -1.42, width: 0.4, radius: 0.38 }
    ];

    wheelPositions.forEach((wp) => {
      const wheelHolder = new THREE.Group();
      wheelHolder.position.set(wp.x, wp.y, wp.z);
      wheelHolder.userData.baseX = wp.x;
      suspGrp.add(wheelHolder);
      wheelMeshesExplodeRef.current.push(wheelHolder);

      const spinAssembly = new THREE.Group();
      wheelHolder.add(spinAssembly);
      wheelsRef.current.push(spinAssembly);

      // Neumático de goma Pirelli
      const tireGeo = new THREE.CylinderGeometry(
        wp.radius,
        wp.radius,
        wp.width,
        36
      );
      tireGeo.rotateZ(Math.PI / 2);
      const tireMesh = new THREE.Mesh(tireGeo, tireMat);
      tireMesh.castShadow = true;
      spinAssembly.add(tireMesh);

      // Banda lateral amarilla Pirelli P-Zero
      const stripeGeo = new THREE.TorusGeometry(
        wp.radius * 0.72,
        0.012,
        12,
        48
      );
      stripeGeo.rotateY(Math.PI / 2);
      const stripeOuter = new THREE.Mesh(stripeGeo, pirelliStripeMat);
      stripeOuter.position.x = (wp.x > 0 ? 1 : -1) * (wp.width * 0.505);
      spinAssembly.add(stripeOuter);

      // Llanta metálica BBS 18"
      const rimGeo = new THREE.CylinderGeometry(
        wp.radius * 0.58,
        wp.radius * 0.58,
        wp.width * 1.02,
        24
      );
      rimGeo.rotateZ(Math.PI / 2);
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      spinAssembly.add(rimMesh);

      // Tuerca central aerodinámica
      const hubGeo = new THREE.CylinderGeometry(0.06, 0.06, wp.width * 1.08, 16);
      hubGeo.rotateZ(Math.PI / 2);
      const hubMesh = new THREE.Mesh(hubGeo, carbonMat);
      spinAssembly.add(hubMesh);

      // Disco de freno carbono incandescente (visible al despiezar)
      const brakeGeo = new THREE.CylinderGeometry(
        wp.radius * 0.48,
        wp.radius * 0.48,
        0.05,
        24
      );
      brakeGeo.rotateZ(Math.PI / 2);
      const brakeMesh = new THREE.Mesh(brakeGeo, brakeGlowMat);
      brakeMesh.position.x = (wp.x > 0 ? -1 : 1) * 0.08;
      wheelHolder.add(brakeMesh);

      // Brazos de suspensión de fibra de carbono (Double Wishbone + Push-rod)
      const sideSign = wp.x > 0 ? 1 : -1;
      const armLengths = [
        { yOff: 0.08, zOff: 0.12, rotY: 0.25 },
        { yOff: 0.08, zOff: -0.12, rotY: -0.25 },
        { yOff: -0.07, zOff: 0.08, rotY: 0.18 },
        { yOff: -0.07, zOff: -0.08, rotY: -0.18 }
      ];
      armLengths.forEach((al) => {
        const arm = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.022, 0.032),
          carbonMat
        );
        arm.position.set(
          sideSign * 0.48,
          wp.y + al.yOff,
          wp.z + al.zOff
        );
        arm.rotation.y = sideSign * al.rotY;
        suspGrp.add(arm);
      });
    });

    // ========================================================================
    // GRUPO 3: CHASIS MONOCASCO, MORRO Y SUELO VENTURI (chassis)
    // ========================================================================
    const chassisGrp = registerSystemGroup('chassis', [0, 0.52, 0.95]);

    // Morro delantero afilado (Nose Cone)
    const noseGeo = new THREE.BoxGeometry(0.36, 0.22, 1.55);
    const noseMesh = new THREE.Mesh(noseGeo, primaryMat);
    noseMesh.position.set(0, 0.34, 1.55);
    noseMesh.rotation.x = 0.08;
    noseMesh.castShadow = true;
    chassisGrp.add(noseMesh);

    // Punta redondeada del morro
    const noseTipGeo = new THREE.CylinderGeometry(0.11, 0.17, 0.45, 20);
    noseTipGeo.rotateX(Math.PI / 2);
    const noseTip = new THREE.Mesh(noseTipGeo, primaryMat);
    noseTip.position.set(0, 0.27, 2.38);
    noseTip.scale.set(1.15, 0.65, 1);
    chassisGrp.add(noseTip);

    // Tubo Pitot sobre el morro
    const pitotMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8),
      titaniumMat
    );
    pitotMesh.position.set(0, 0.51, 1.38);
    pitotMesh.rotation.x = -0.2;
    chassisGrp.add(pitotMesh);

    // Monocasco central (Survival Cell)
    const tubGeo = new THREE.BoxGeometry(0.56, 0.38, 1.45);
    const tubMesh = new THREE.Mesh(tubGeo, primaryMat);
    tubMesh.position.set(0, 0.45, 0.32);
    tubMesh.castShadow = true;
    chassisGrp.add(tubMesh);

    // Suelo aerodinámico Venturi de fibra de carbono (Floor)
    const floorAeroGeo = new THREE.BoxGeometry(1.42, 0.035, 2.55);
    const floorAeroMesh = new THREE.Mesh(floorAeroGeo, carbonMat);
    floorAeroMesh.position.set(0, 0.14, -0.15);
    floorAeroMesh.castShadow = true;
    floorAeroMesh.receiveShadow = true;
    chassisGrp.add(floorAeroMesh);

    // Difusor trasero elevado
    const diffuserMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.18, 0.55),
      carbonMat
    );
    diffuserMesh.position.set(0, 0.24, -1.55);
    diffuserMesh.rotation.x = 0.32;
    chassisGrp.add(diffuserMesh);

    // ========================================================================
    // GRUPO 4: HALO DE TITANIO, COCKPIT Y AIRBOX (haloCockpit)
    // ========================================================================
    const haloGrp = registerSystemGroup('haloCockpit', [0, 0.88, 0.25]);

    // Cavidad del cockpit oscura
    const cockpitPit = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.15, 0.78),
      carbonMat
    );
    cockpitPit.position.set(0, 0.61, 0.22);
    haloGrp.add(cockpitPit);

    // Volante F1 con pantalla OLED luminosa
    const steeringWheel = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.04),
      carbonMat
    );
    steeringWheel.position.set(0, 0.66, 0.52);
    steeringWheel.rotation.x = -0.35;
    haloGrp.add(steeringWheel);

    const oledScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 0.055),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    oledScreen.position.set(0, 0.68, 0.498);
    oledScreen.rotation.x = -0.35;
    haloGrp.add(oledScreen);

    // Arco de Titanio HALO
    const haloArcGeo = new THREE.TorusGeometry(0.27, 0.028, 16, 36, Math.PI);
    haloArcGeo.rotateX(Math.PI / 2 + 0.18);
    const haloArc = new THREE.Mesh(haloArcGeo, primaryMat);
    haloArc.position.set(0, 0.77, 0.34);
    haloArc.castShadow = true;
    haloGrp.add(haloArc);

    // Pilar frontal central del Halo
    const haloPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.026, 0.22, 12),
      titaniumMat
    );
    haloPillar.position.set(0, 0.7, 0.61);
    haloPillar.rotation.x = -0.28;
    haloGrp.add(haloPillar);

    // Toma de aire superior (Airbox) y cámara T-Cam
    const airbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.26, 0.45),
      primaryMat
    );
    airbox.position.set(0, 0.84, -0.15);
    airbox.castShadow = true;
    haloGrp.add(airbox);

    const airboxInlet = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.16, 0.06),
      new THREE.MeshBasicMaterial({ color: '#05070a' })
    );
    airboxInlet.position.set(0, 0.86, 0.08);
    haloGrp.add(airboxInlet);

    const tCam = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.035, 0.08),
      carbonMat
    );
    tCam.position.set(0, 1.02, -0.12);
    haloGrp.add(tCam);

    // ========================================================================
    // GRUPO 5: PONTONES LATERALES DOWNWASH Y RADIADORES (sidepods)
    // ========================================================================
    const sidepodsGrp = registerSystemGroup('sidepods', [-0.62, 0.45, -0.35]);
    sidepodWingsExplodeRef.current = [];

    [-1, 1].forEach((side) => {
      const podContainer = new THREE.Group();
      podContainer.userData.side = side;
      sidepodsGrp.add(podContainer);
      sidepodWingsExplodeRef.current.push(podContainer);

      // Cuerpo esculpido del pontón (Sidepod)
      const podBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.32, 1.45),
        primaryMat
      );
      podBody.position.set(side * 0.48, 0.38, -0.35);
      podBody.rotation.y = side * -0.06;
      podBody.castShadow = true;
      podContainer.add(podBody);

      // Rampa trasera downwash
      const podRamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.22, 0.72),
        primaryMat
      );
      podRamp.position.set(side * 0.42, 0.32, -1.15);
      podRamp.rotation.x = 0.24;
      podContainer.add(podRamp);

      // Boca de refrigeración frontal oscura
      const podInlet = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.18, 0.08),
        new THREE.MeshBasicMaterial({ color: '#06080c' })
      );
      podInlet.position.set(side * 0.49, 0.43, 0.38);
      podContainer.add(podInlet);

      // Deflector lateral / Bargeboard secundario
      const bargeboard = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.34, 0.38),
        secondaryMat
      );
      bargeboard.position.set(side * 0.71, 0.35, 0.32);
      podContainer.add(bargeboard);

      // Radiador interno metálico (visible al despiezar en vista explotada)
      const radiator = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.22, 0.65),
        titaniumMat
      );
      radiator.position.set(side * 0.38, 0.36, -0.25);
      podContainer.add(radiator);
    });

    // ========================================================================
    // GRUPO 6: UNIDAD DE POTENCIA V6 TURBO HÍBRIDA & CAPÓ MOTOR (powerUnit)
    // ========================================================================
    const powerUnitGrp = registerSystemGroup('powerUnit', [0, 0.65, -0.95]);

    // Núcleo interno V6 Turbo Híbrido (permanece en el chasis al elevarse el capó)
    const engineCore = new THREE.Group();
    powerUnitGrp.add(engineCore);

    const v6Block = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.32, 0.78),
      titaniumMat
    );
    v6Block.position.set(0, 0.44, -0.82);
    engineCore.add(v6Block);

    // Bancadas de cilindros rojas/anodizadas
    [-0.14, 0.14].forEach((xOff) => {
      const bank = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.14, 0.64),
        new THREE.MeshStandardMaterial({
          color: '#dc2626',
          metalness: 0.7,
          roughness: 0.25
        })
      );
      bank.position.set(xOff, 0.61, -0.82);
      bank.rotation.z = xOff > 0 ? -0.45 : 0.45;
      engineCore.add(bank);
    });

    // Tubo de escape central cromado
    const exhaustPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 0.65, 16),
      titaniumMat
    );
    exhaustPipe.rotation.x = Math.PI / 2;
    exhaustPipe.position.set(0, 0.48, -1.55);
    engineCore.add(exhaustPipe);

    // Cubierta externa del motor + Aleta de tiburón (Shark Fin) que se eleva al explotar
    const engineCover = new THREE.Group();
    powerUnitGrp.add(engineCover);
    engineCoverRef.current = engineCover;

    const cowlBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.42, 1.32),
      primaryMat
    );
    cowlBody.position.set(0, 0.66, -0.92);
    cowlBody.rotation.x = 0.12;
    cowlBody.castShadow = true;
    engineCover.add(cowlBody);

    // Aleta dorsal con dorsal numérico
    const sharkFin = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.28, 0.95),
      finDecalMat
    );
    sharkFin.position.set(0, 0.94, -0.95);
    sharkFin.castShadow = true;
    engineCover.add(sharkFin);

    // ========================================================================
    // GRUPO 7: ALERÓN TRASERO Y FLAP DRS ARTICULADO (rearWing)
    // ========================================================================
    const rearWingGrp = registerSystemGroup('rearWing', [0, 0.92, -2.18]);

    // Pilón central de soporte
    const rearPylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.44, 0.28),
      carbonMat
    );
    rearPylon.position.set(0, 0.68, -2.08);
    rearPylon.rotation.x = -0.22;
    rearWingGrp.add(rearPylon);

    // Plano principal inferior fijo
    const mainRearPlane = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.035, 0.26),
      carbonMat
    );
    mainRearPlane.position.set(0, 0.88, -2.16);
    mainRearPlane.rotation.x = 0.28;
    mainRearPlane.castShadow = true;
    rearWingGrp.add(mainRearPlane);

    // Endplates laterales traseros
    [-0.54, 0.54].forEach((xSide) => {
      const rEndplate = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.46, 0.44),
        secondaryMat
      );
      rEndplate.position.set(xSide, 0.88, -2.18);
      rEndplate.castShadow = true;
      rearWingGrp.add(rEndplate);
    });

    // Flap superior DRS articulado (pivota alrededor de su borde trasero)
    const drsPivot = new THREE.Group();
    drsPivot.position.set(0, 1.03, -2.26);
    rearWingGrp.add(drsPivot);
    drsFlapRef.current = drsPivot;

    const drsFlapMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 0.028, 0.16),
      secondaryMat
    );
    drsFlapMesh.position.set(0, 0, 0.07);
    drsFlapMesh.rotation.x = 0.35; // Posición inicial cerrada
    drsFlapMesh.castShadow = true;
    drsPivot.add(drsFlapMesh);

    // Luz LED trasera FIA (verde si DRS abierto, roja si cerrado)
    const rearLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, 0.04),
      drsLedMat
    );
    rearLed.position.set(0, 0.32, -2.22);
    rearWingGrp.add(rearLed);

    // Estado inicial DRS (abierto por defecto)
    drsPivot.rotation.x = -0.48;

    // ========================================================================
    // 8. PARTÍCULAS DE TÚNEL DE VIENTO AERODINÁMICO (STREAMLINES)
    // ========================================================================
    const particleCount = 140;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 2.4;
      pPositions[i * 3 + 1] = 0.15 + Math.random() * 1.15;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 7.5;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#38bdf8',
      size: 0.032,
      transparent: true,
      opacity: 0.55
    });
    const windParticles = new THREE.Points(pGeo, pMat);
    scene.add(windParticles);
    windParticlesRef.current = windParticles;

    // ========================================================================
    // 9. RAYCASTER PARA HOVER Y CLIC EN PIEZAS 3D
    // ========================================================================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const findSystemFromObject = (obj) => {
      let curr = obj;
      while (curr) {
        if (curr.userData && curr.userData.systemId) {
          return curr.userData.systemId;
        }
        curr = curr.parent;
      }
      return null;
    };

    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(carRoot.children, true);
      if (intersects.length > 0) {
        const sysId = findSystemFromObject(intersects[0].object);
        setHoveredPartId(sysId);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredPartId(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return; // Fue arrastre de órbita, no clic

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(carRoot.children, true);
      if (intersects.length > 0) {
        const sysId = findSystemFromObject(intersects[0].object);
        const foundIdx = CAR_SYSTEMS.findIndex((s) => s.id === sysId);
        if (foundIdx !== -1) {
          setAutoTour(false);
          setSelectedIndex(foundIdx);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ========================================================================
    // 10. RESIZE OBSERVER RESPONSIVO
    // ========================================================================
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // ========================================================================
    // 11. BUCLE DE ANIMACIÓN (60 FPS) + PROYECCIÓN HUD 3D -> 2D
    // ========================================================================
    let animFrameId;
    const tempVec = new THREE.Vector3();
    let frameCounter = 0;

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      controls.update();

      // Rotación de ruedas y flujo aerodinámico en modo Túnel de Viento
      if (windTunnelRef.current) {
        wheelsRef.current.forEach((w) => {
          w.rotation.x += 0.14;
        });

        if (windParticlesRef.current) {
          windParticlesRef.current.visible = true;
          const posAttr = windParticlesRef.current.geometry.attributes.position;
          for (let i = 0; i < particleCount; i++) {
            let z = posAttr.getZ(i) - 0.16;
            if (z < -3.8) z = 3.8;
            posAttr.setZ(i, z);
          }
          posAttr.needsUpdate = true;
        }
      } else if (windParticlesRef.current) {
        windParticlesRef.current.visible = false;
      }

      // Actualizar proyección 2D de los 7 nodos HUD (cada 2 frames para máxima fluidez)
      frameCounter++;
      if (frameCounter % 2 === 0 && container) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const projectedList = CAR_SYSTEMS.map((sys, idx) => {
          const anchorObj = anchorsRef.current[sys.id];
          if (!anchorObj) return null;
          anchorObj.getWorldPosition(tempVec);
          tempVec.project(camera);

          const x2d = (tempVec.x * 0.5 + 0.5) * w;
          const y2d = (-tempVec.y * 0.5 + 0.5) * h;
          const isVisible = tempVec.z < 1;

          return {
            id: sys.id,
            index: idx,
            x: x2d,
            y: y2d,
            visible: isVisible,
            offset: sys.hudOffset,
            header:
              modeRef.current === 'python'
                ? sys.python.hudHeader
                : sys.engineering.hudHeader,
            sub:
              modeRef.current === 'python'
                ? sys.python.hudSub
                : sys.engineering.hudSub
          };
        }).filter(Boolean);

        setProjectedHuds(projectedList);
      }

      renderer.render(scene, camera);
    };

    animate();

    // Limpieza completa al desmontar
    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // ==========================================================================
  // ANIMACIONES GSAP REACTIVAS
  // ==========================================================================

  // A) Cambio suave de colores PBR al seleccionar escudería
  useEffect(() => {
    const mats = materialsRef.current;
    if (!mats.primaryMat) return;

    const pColor = new THREE.Color(currentTeam.primaryHex);
    const sColor = new THREE.Color(currentTeam.secondaryHex);
    const rColor = new THREE.Color(currentTeam.rimHex);
    const aColor = new THREE.Color(currentTeam.accent);

    gsap.to(mats.primaryMat.color, {
      r: pColor.r,
      g: pColor.g,
      b: pColor.b,
      duration: 0.65,
      ease: 'power2.out'
    });
    gsap.to(mats.secondaryMat.color, {
      r: sColor.r,
      g: sColor.g,
      b: sColor.b,
      duration: 0.65,
      ease: 'power2.out'
    });
    gsap.to(mats.rimMat.color, {
      r: rColor.r,
      g: rColor.g,
      b: rColor.b,
      duration: 0.65,
      ease: 'power2.out'
    });
    if (mats.warmAccentLight) {
      gsap.to(mats.warmAccentLight.color, {
        r: aColor.r,
        g: aColor.g,
        b: aColor.b,
        duration: 0.65
      });
    }

    // Actualizar textura del dorsal en la aleta de tiburón
    if (mats.finDecalMat) {
      const oldMap = mats.finDecalMat.map;
      mats.finDecalMat.map = createNumberDecalTexture(
        currentTeam.number,
        currentTeam.primaryHex
      );
      mats.finDecalMat.needsUpdate = true;
      if (oldMap) oldMap.dispose();
    }
  }, [selectedTeamKey, currentTeam]);

  // B) Vista Explotada 3D fluida con GSAP
  useEffect(() => {
    const factor = explodePct / 100;

    CAR_SYSTEMS.forEach((sys) => {
      const grp = groupsRef.current[sys.id];
      if (!grp) return;
      gsap.to(grp.position, {
        x: sys.explodeDelta[0] * factor,
        y: sys.explodeDelta[1] * factor,
        z: sys.explodeDelta[2] * factor,
        duration: 0.7,
        ease: 'power3.out'
      });
    });

    // Expansión lateral de las 4 ruedas para revelar discos de freno
    wheelMeshesExplodeRef.current.forEach((wh) => {
      const baseX = wh.userData.baseX || 0;
      const sign = baseX > 0 ? 1 : -1;
      gsap.to(wh.position, {
        x: baseX + sign * 0.42 * factor,
        duration: 0.7,
        ease: 'power3.out'
      });
    });

    // Apertura lateral de pontones para mostrar radiadores internos
    sidepodWingsExplodeRef.current.forEach((pod) => {
      const side = pod.userData.side || 1;
      gsap.to(pod.position, {
        x: side * 0.36 * factor,
        duration: 0.7,
        ease: 'power3.out'
      });
    });

    // Elevación del capó motor para descubrir el bloque V6 Turbo Híbrido
    if (engineCoverRef.current) {
      gsap.to(engineCoverRef.current.position, {
        y: 0.52 * factor,
        duration: 0.75,
        ease: 'power3.out'
      });
    }
  }, [explodePct]);

  // C) Animación mecánica del flap DRS con GSAP
  useEffect(() => {
    if (!drsFlapRef.current) return;
    gsap.to(drsFlapRef.current.rotation, {
      x: drsOpen ? -0.48 : 0.02,
      duration: 0.45,
      ease: 'back.out(1.6)'
    });

    if (drsLedMatRef.current) {
      const ledColor = new THREE.Color(drsOpen ? '#10b981' : '#ef4444');
      gsap.to(drsLedMatRef.current.color, {
        r: ledColor.r,
        g: ledColor.g,
        b: ledColor.b,
        duration: 0.3
      });
      gsap.to(drsLedMatRef.current.emissive, {
        r: ledColor.r,
        g: ledColor.g,
        b: ledColor.b,
        duration: 0.3
      });
    }
  }, [drsOpen]);

  // D) Enfoque cinematográfico de cámara al seleccionar una pieza
  const focusCameraOnSystem = (sysIndex) => {
    const sys = CAR_SYSTEMS[sysIndex];
    if (!sys || !cameraRef.current || !controlsRef.current) return;

    gsap.to(cameraRef.current.position, {
      x: sys.cameraView.pos[0],
      y: sys.cameraView.pos[1],
      z: sys.cameraView.pos[2],
      duration: 1.05,
      ease: 'power3.inOut'
    });

    gsap.to(controlsRef.current.target, {
      x: sys.cameraView.target[0],
      y: sys.cameraView.target[1],
      z: sys.cameraView.target[2],
      duration: 1.05,
      ease: 'power3.inOut'
    });
  };

  const handleSelectSystem = (idx, moveCamera = true) => {
    setSelectedIndex(idx);
    if (moveCamera) {
      focusCameraOnSystem(idx);
    }
  };

  const applyCameraPreset = (preset) => {
    setAutoTour(false);
    if (!cameraRef.current || !controlsRef.current) return;
    gsap.to(cameraRef.current.position, {
      x: preset.pos[0],
      y: preset.pos[1],
      z: preset.pos[2],
      duration: 0.95,
      ease: 'power3.inOut'
    });
    gsap.to(controlsRef.current.target, {
      x: preset.target[0],
      y: preset.target[1],
      z: preset.target[2],
      duration: 0.95,
      ease: 'power3.inOut'
    });
  };

  // Sincronizar salida de consola Python
  useEffect(() => {
    if (currentSystem.id === 'rearWing') {
      const gap = drsOpen ? '0.72' : '1.45';
      setConsoleOutput(
        `Gap: ${gap}s | DRS Abierto: ${drsOpen ? 'True' : 'False'} (bool)`
      );
    } else {
      setConsoleOutput(currentSystem.python.defaultOutput);
    }
  }, [selectedIndex, drsOpen, currentSystem]);

  // Auto-Tour cinematográfico
  useEffect(() => {
    if (!autoTour) return;
    const timer = setInterval(() => {
      setSelectedIndex((prev) => {
        const next = (prev + 1) % CAR_SYSTEMS.length;
        focusCameraOnSystem(next);
        return next;
      });
    }, 3800);
    return () => clearInterval(timer);
  }, [autoTour]);

  // Atajos de teclado (1-7 y flechas)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key >= '1' && e.key <= '7') {
        setAutoTour(false);
        handleSelectSystem(Number(e.key) - 1, true);
      } else if (e.key === 'ArrowRight') {
        setAutoTour(false);
        handleSelectSystem((selectedIndexRef.current + 1) % CAR_SYSTEMS.length, true);
      } else if (e.key === 'ArrowLeft') {
        setAutoTour(false);
        handleSelectSystem(
          (selectedIndexRef.current - 1 + CAR_SYSTEMS.length) % CAR_SYSTEMS.length,
          true
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Ejecutar código Python simulado en vivo
  const handleRunPython = () => {
    setIsRunningCode(true);
    setTimeout(() => {
      if (currentSystem.id === 'rearWing') {
        const nextDrs = !drsOpen;
        setDrsOpen(nextDrs);
        setConsoleOutput(
          `>>> Ejecutando boolean_drs.py...\nGap: ${
            nextDrs ? '0.72' : '1.45'
          }s | DRS Abierto: ${nextDrs ? 'True' : 'False'} (bool)`
        );
      } else if (currentSystem.id === 'suspensionWheels') {
        const newLap = (76.85 + Math.random() * 0.45).toFixed(3);
        setConsoleOutput(
          `>>> Ejecutando list_lap_times.py...\nHistorial (4 vueltas): [78.412, 77.985, 77.64, ${newLap}]\nRécord Stint: ${newLap}s`
        );
      } else {
        setConsoleOutput(
          `>>> Ejecutando ${currentSystem.python.fileName}...\n${currentSystem.python.defaultOutput}`
        );
      }
      setIsRunningCode(false);
    }, 200);
  };

  // Copiar fragmento de código
  const handleCopyCode = () => {
    const codeText =
      currentSystem.id === 'rearWing'
        ? currentSystem.python.code.replace('0.72', drsOpen ? '0.72' : '1.45')
        : currentSystem.python.code;

    const textarea = document.createElement('textarea');
    textarea.value = codeText;
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch (err) {
      // Silencioso
    }
    document.body.removeChild(textarea);
  };

  const displayedPythonCode = useMemo(() => {
    if (currentSystem.id === 'rearWing') {
      return currentSystem.python.code.replace('0.72', drsOpen ? '0.72' : '1.45');
    }
    return currentSystem.python.code;
  }, [currentSystem, drsOpen]);

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex flex-col justify-between overflow-x-hidden selection:bg-orange-500/30">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700;800&display=swap');
        body { font-family: 'Inter', system-ui, sans-serif; }
        .font-mono-cad { font-family: 'JetBrains Mono', monospace; }
        @keyframes dashFlow {
          to { stroke-dashoffset: -120; }
        }
        .hud-dash-line {
          stroke-dasharray: 5 4;
          animation: dashFlow 10s linear infinite;
        }
      `}</style>

      {/* ===================================================================== */}
      {/* BARRA SUPERIOR DE COMANDO (PIT WALL HEADER)                           */}
      {/* ===================================================================== */}
      <header className="w-full border-b border-slate-800/80 bg-[#080B12]/90 backdrop-blur-xl px-4 sm:px-8 py-3 z-30">
        <div className="max-w-[1460px] mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Título estilo plano técnico */}
          <div className="flex items-center gap-3.5">
            <div
              className="w-1.5 h-10 rounded-full transition-colors duration-300"
              style={{ backgroundColor: currentTeam.accent }}
            />
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono-cad uppercase tracking-widest text-slate-400">
                <span>
                  {mode === 'python'
                    ? 'CHAPTER 2 · PYTHON DATA TYPES WITH F1'
                    : 'FIA 3D CAD · AERODYNAMICS & POWERTRAIN'}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-400 border border-slate-700/80">
                  WEBGL · THREE.JS
                </span>
              </div>
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-wider text-white uppercase">
                {mode === 'python' ? (
                  <>
                    PYTHON DATA TYPES WITH{' '}
                    <span style={{ color: currentTeam.accent }}>F1</span>
                  </>
                ) : (
                  <>
                    F1 3D TELEMETRY BLUEPRINT{' '}
                    <span style={{ color: currentTeam.accent }}>2026</span>
                  </>
                )}
              </h1>
            </div>
          </div>

          {/* Controles Principales */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Switch Modo Python vs Ingeniería */}
            <div className="inline-flex p-1 rounded-xl bg-slate-900/95 border border-slate-800">
              <button
                onClick={() => setMode('python')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  mode === 'python'
                    ? 'bg-slate-700 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Code2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Python + F1</span>
              </button>
              <button
                onClick={() => setMode('engineering')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  mode === 'engineering'
                    ? 'bg-slate-700 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Wrench className="w-3.5 h-3.5 text-cyan-400" />
                <span>Ingeniería F1</span>
              </button>
            </div>

            {/* Despiece 3D Continuo (0% - 100%) */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/95 border border-slate-800">
              <button
                onClick={() => setExplodePct((p) => (p > 0 ? 0 : 100))}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-cyan-400 transition-colors"
                title="Alternar Vista Explotada 3D"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Despiece 3D:</span>
              </button>
              <input
                type="range"
                min="0"
                max="100"
                value={explodePct}
                onChange={(e) => setExplodePct(Number(e.target.value))}
                className="w-20 sm:w-24 accent-cyan-400 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
              />
              <span className="text-[11px] font-mono-cad text-cyan-400 w-8 text-right">
                {explodePct}%
              </span>
            </div>

            {/* Botón Túnel de Viento */}
            <button
              onClick={() => setWindTunnel((w) => !w)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                windTunnel
                  ? 'bg-sky-500/20 border-sky-500/50 text-sky-300'
                  : 'bg-slate-900/95 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Túnel Viento</span>
            </button>

            {/* Botón Auto-Tour */}
            <button
              onClick={() => setAutoTour((a) => !a)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                autoTour
                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                  : 'bg-slate-900/95 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {autoTour ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Auto-Tour</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* ÁREA CENTRAL: ESCENA 3D THREE.JS (IZQ) + PANEL TELEMETRÍA (DER)       */}
      {/* ===================================================================== */}
      <main className="flex-1 w-full max-w-[1460px] mx-auto px-4 sm:px-8 py-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* COLUMNA IZQUIERDA (7-8 COLS): VIEWPORT WEBGL 3D + HUD HOLOGRÁFICO */}
        <div className="lg:col-span-7 xl:col-span-8 relative h-[480px] sm:h-[620px] rounded-2xl border border-slate-800/90 bg-[#080B12] overflow-hidden shadow-2xl">
          {/* Contenedor Canvas Three.js */}
          <div ref={mountRef} className="w-full h-full" />

          {/* CAPA HOLOGRÁFICA HUD PROYECTADA DESDE 3D A 2D */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
            {projectedHuds.map((hud) => {
              if (!hud.visible) return null;
              const isSelected = hud.index === selectedIndex;
              const isHovered = hud.id === hoveredPartId;
              const active = isSelected || isHovered;

              const endX = Math.min(Math.max(hud.x + hud.offset.x, 90), 760);
              const endY = Math.min(Math.max(hud.y + hud.offset.y, 65), 540);

              return (
                <g key={hud.id}>
                  {/* Línea de cota CAD quebrada */}
                  <polyline
                    points={`${hud.x},${hud.y} ${hud.x},${endY} ${endX},${endY}`}
                    fill="none"
                    stroke={active ? '#38BDF8' : 'rgba(148, 163, 184, 0.28)'}
                    strokeWidth={active ? 1.8 : 1}
                    className={active ? 'hud-dash-line' : ''}
                  />
                  {/* Punto de anclaje 3D */}
                  <circle
                    cx={hud.x}
                    cy={hud.y}
                    r={active ? 5.5 : 3.5}
                    fill={active ? '#38BDF8' : '#e2e8f0'}
                    stroke="#070A10"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </svg>

          {/* Tarjetas HTML holográficas interactivas sobre las cotas 3D */}
          <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
            {projectedHuds.map((hud) => {
              if (!hud.visible) return null;
              const isSelected = hud.index === selectedIndex;
              const isHovered = hud.id === hoveredPartId;
              const active = isSelected || isHovered;

              const endX = Math.min(Math.max(hud.x + hud.offset.x, 90), 760);
              const endY = Math.min(Math.max(hud.y + hud.offset.y, 65), 540);

              return (
                <button
                  key={hud.id}
                  onClick={() => {
                    setAutoTour(false);
                    handleSelectSystem(hud.index, true);
                  }}
                  style={{
                    transform: `translate(${endX - 78}px, ${endY - 22}px)`
                  }}
                  className={`pointer-events-auto absolute top-0 left-0 w-[164px] text-left px-2.5 py-1.5 rounded-lg backdrop-blur-md border transition-all duration-150 ${
                    active
                      ? 'bg-slate-900/90 border-cyan-400/80 shadow-[0_0_20px_rgba(56,189,248,0.35)] scale-105 z-20'
                      : 'bg-slate-950/65 border-slate-800/80 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div
                    className={`text-[9.5px] font-mono-cad font-bold truncate ${
                      active ? 'text-cyan-400' : 'text-slate-200'
                    }`}
                  >
                    {hud.header}
                  </div>
                  <div className="text-[8.5px] font-mono-cad text-slate-400 truncate mt-0.5">
                    {hud.sub}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Barra Superior Flotante dentro del Visor 3D */}
          <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="flex items-center gap-2">
              <div className="px-3 py-1.5 rounded-lg bg-slate-950/85 border border-slate-800/90 flex items-center gap-2 text-[11px] font-mono-cad">
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: currentTeam.accent }}
                />
                <span className="text-slate-200 font-bold">{currentTeam.chassis}</span>
              </div>

              <button
                onClick={() => {
                  setSelectedIndex(6);
                  setDrsOpen((d) => !d);
                }}
                className={`pointer-events-auto px-2.5 py-1.5 rounded-lg border text-[11px] font-mono-cad font-bold transition-all flex items-center gap-1.5 ${
                  drsOpen
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                }`}
              >
                <Wind className="w-3 h-3" />
                <span>DRS: {drsOpen ? 'TRUE (OPEN)' : 'FALSE (CLOSED)'}</span>
              </button>
            </div>

            {/* Presets de Cámara 3D */}
            <div className="pointer-events-auto flex items-center gap-1 bg-slate-950/85 p-1 rounded-xl border border-slate-800/90">
              <Camera className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-1 hidden sm:block" />
              {CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => applyCameraPreset(preset)}
                  className="px-2 py-1 rounded-lg text-[10.5px] font-mono-cad text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Barra Inferior Flotante de Controles OrbitControls */}
          <div className="absolute bottom-3 left-3.5 right-3.5 z-20 flex items-center justify-between text-[11px] font-mono-cad text-slate-400 pointer-events-none">
            <span className="bg-slate-950/85 px-2.5 py-1 rounded-lg border border-slate-800/80">
              🖱️ Orbita 360° · Rueda Zoom · Clic derecho Pan · Clic en pieza 3D para enfocar
            </span>
            {hoveredPartId && (
              <span className="hidden sm:inline-flex items-center gap-1.5 bg-cyan-950/90 text-cyan-300 px-2.5 py-1 rounded-lg border border-cyan-500/40">
                <Eye className="w-3 h-3" />
                <span>
                  {CAR_SYSTEMS.find((s) => s.id === hoveredPartId)?.name}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* =================================================================== */}
        {/* COLUMNA DERECHA (4-5 COLS): PANEL DE TELEMETRÍA Y CONSOLA PYTHON    */}
        {/* =================================================================== */}
        <aside className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4 z-20">
          {/* Tarjeta Principal de Inspección */}
          <div className="rounded-2xl bg-[#0D121D]/95 backdrop-blur-xl border border-slate-800/90 p-5 shadow-2xl flex flex-col gap-4">
            {/* Cabecera del Sistema Seleccionado */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-800/90 pb-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-0.5 rounded text-[11px] font-mono-cad font-bold uppercase border"
                    style={{
                      backgroundColor: `${currentTeam.accent}20`,
                      borderColor: `${currentTeam.accent}60`,
                      color: currentTeam.accent
                    }}
                  >
                    {mode === 'python'
                      ? currentSystem.python.typeBadge
                      : currentSystem.engineering.badge}
                  </span>
                  <span className="text-[11px] font-mono-cad text-slate-400">
                    {currentSystem.zoneCode}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white mt-1.5">
                  {currentSystem.name}
                </h2>
              </div>

              {/* Navegación Anterior / Siguiente */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setAutoTour(false);
                    handleSelectSystem(
                      (selectedIndex - 1 + CAR_SYSTEMS.length) % CAR_SYSTEMS.length,
                      true
                    );
                  }}
                  className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-colors"
                  title="Anterior (←)"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setAutoTour(false);
                    handleSelectSystem((selectedIndex + 1) % CAR_SYSTEMS.length, true);
                  }}
                  className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-colors"
                  title="Siguiente (→)"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* CONTENIDO DINÁMICO SEGÚN MODO (PYTHON VS INGENIERÍA) */}
            {mode === 'python' ? (
              <>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {currentSystem.python.description}
                </p>

                {/* Grid de Métricas Python */}
                <div className="grid grid-cols-2 gap-2.5">
                  {currentSystem.python.metrics.map((m, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80"
                    >
                      <div className="text-[10px] font-mono-cad uppercase text-slate-400">
                        {m.label}
                      </div>
                      <div className="text-xs sm:text-sm font-mono-cad font-bold text-slate-100 mt-0.5">
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Editor de Código Python + Consola Ejecutable */}
                <div className="rounded-xl bg-[#06080E] border border-slate-800 overflow-hidden">
                  <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900/95 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      <span className="text-[11px] font-mono-cad text-cyan-400 font-semibold">
                        {currentSystem.python.fileName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyCode}
                        className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono-cad text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                      <button
                        onClick={handleRunPython}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 text-[11px] font-mono-cad font-bold transition-all"
                      >
                        <Play className="w-3 h-3" />
                        <span>{isRunningCode ? '...' : 'Ejecutar'}</span>
                      </button>
                    </div>
                  </div>

                  <pre className="p-3.5 text-xs font-mono-cad text-slate-200 overflow-x-auto leading-relaxed">
                    {displayedPythonCode}
                  </pre>

                  {/* Mini Consola de Salida en Vivo */}
                  <div className="border-t border-slate-800/90 bg-slate-950 px-3.5 py-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono-cad uppercase text-slate-500 mb-1">
                      <Terminal className="w-3 h-3 text-emerald-400" />
                      <span>Python 3.12 · Telemetría Output</span>
                    </div>
                    <pre className="text-xs font-mono-cad text-emerald-300 whitespace-pre-wrap leading-snug">
                      {consoleOutput}
                    </pre>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* MODO INGENIERÍA F1 */}
                <p className="text-sm text-slate-300 leading-relaxed">
                  {currentSystem.engineering.description}
                </p>

                {/* Barras de Rendimiento Aerodinámico / Mecánico */}
                <div className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
                  <div className="text-[10px] font-mono-cad uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Análisis de Rendimiento CAD</span>
                  </div>
                  {currentSystem.engineering.bars.map((bar, idx) => (
                    <div key={idx} className="flex flex-col gap-1">
                      <div className="flex justify-between text-xs font-mono-cad">
                        <span className="text-slate-300">{bar.label}</span>
                        <span className="text-cyan-400 font-bold">{bar.val}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${bar.pct}%`,
                            backgroundColor: currentTeam.accent
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Especificaciones Técnicas */}
                <div className="grid grid-cols-2 gap-2.5">
                  {currentSystem.engineering.specs.map((spec, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80"
                    >
                      <div className="text-[10px] font-mono-cad uppercase text-slate-400">
                        {spec.label}
                      </div>
                      <div className="text-xs sm:text-sm font-mono-cad font-bold text-white mt-0.5">
                        {spec.value}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Selector Rápido de los 7 Subconjuntos 3D */}
          <div className="rounded-2xl bg-[#0D121D]/95 backdrop-blur-xl border border-slate-800/90 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-mono-cad uppercase text-slate-400 mb-2">
              <span className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span>Subconjuntos 3D del Monoplaza</span>
              </span>
              <span>{selectedIndex + 1} / 7</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CAR_SYSTEMS.map((sys, idx) => {
                const active = idx === selectedIndex;
                return (
                  <button
                    key={sys.id}
                    onClick={() => {
                      setAutoTour(false);
                      handleSelectSystem(idx, true);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono-cad font-medium transition-all border ${
                      active
                        ? 'bg-slate-800 text-white border-cyan-400/70 shadow'
                        : 'bg-slate-950/75 text-slate-400 border-slate-800/90 hover:text-slate-200'
                    }`}
                  >
                    <span className="text-slate-500 mr-1">{sys.keyNum}.</span>
                    {sys.shortName}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </main>

      {/* ===================================================================== */}
      {/* BARRA INFERIOR: SELECTOR DE ESCUDERÍAS PBR                            */}
      {/* ===================================================================== */}
      <footer className="w-full border-t border-slate-800/80 bg-[#080B12]/90 backdrop-blur-xl px-4 sm:px-8 py-3 z-30">
        <div className="max-w-[1460px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono-cad text-slate-400 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Librea PBR Oficial:</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {Object.values(TEAMS).map((team) => {
              const isSelected = selectedTeamKey === team.id;
              return (
                <button
                  key={team.id}
                  onClick={() => setSelectedTeamKey(team.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 border ${
                    isSelected
                      ? 'bg-slate-800 text-white border-slate-500 shadow-lg scale-105'
                      : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: team.badge }}
                  />
                  <span>{team.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </footer>
    </div>
  );
}
