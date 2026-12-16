/**
 * Deterministic 24-hour Electrical Load & Rooftop PV BEMS Simulation Engine.
 * Driven strictly by real IFC V7 installed loads per IfcSpace (lights, fans, outlets)
 * and Trinasolar 77.76 kWp rooftop PV specs.
 */

// Typical hourly demand factors [00..23] per room category (Baseline vs Rule-based BEMS)
const PROFILES = {
  classroom: {
    baseLight: [0.04, 0.04, 0.04, 0.04, 0.04, 0.05, 0.20, 0.85, 0.90, 0.90, 0.85, 0.45, 0.40, 0.85, 0.90, 0.90, 0.80, 0.35, 0.25, 0.20, 0.12, 0.06, 0.04, 0.04],
    optLight:  [0.02, 0.02, 0.02, 0.02, 0.02, 0.03, 0.15, 0.78, 0.82, 0.82, 0.78, 0.12, 0.12, 0.78, 0.82, 0.82, 0.72, 0.15, 0.12, 0.10, 0.04, 0.02, 0.02, 0.02],
    baseOut:   [0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.15, 0.50, 0.55, 0.55, 0.52, 0.35, 0.30, 0.52, 0.55, 0.55, 0.48, 0.25, 0.18, 0.15, 0.10, 0.08, 0.08, 0.08],
    optOut:    [0.03, 0.03, 0.03, 0.03, 0.03, 0.03, 0.10, 0.45, 0.48, 0.48, 0.45, 0.12, 0.12, 0.45, 0.48, 0.48, 0.40, 0.10, 0.08, 0.06, 0.04, 0.03, 0.03, 0.03],
  },
  corridor: {
    baseLight: [0.30, 0.30, 0.30, 0.30, 0.30, 0.35, 0.65, 0.85, 0.85, 0.85, 0.85, 0.80, 0.80, 0.85, 0.85, 0.85, 0.85, 0.80, 0.75, 0.65, 0.50, 0.40, 0.35, 0.30],
    optLight:  [0.15, 0.15, 0.15, 0.15, 0.15, 0.20, 0.45, 0.55, 0.50, 0.45, 0.45, 0.40, 0.40, 0.45, 0.45, 0.50, 0.55, 0.60, 0.55, 0.45, 0.30, 0.20, 0.15, 0.15],
    baseOut:   [0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.10, 0.25, 0.25, 0.25, 0.25, 0.20, 0.20, 0.25, 0.25, 0.25, 0.20, 0.15, 0.10, 0.08, 0.05, 0.05, 0.05, 0.05],
    optOut:    [0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.06, 0.18, 0.18, 0.18, 0.18, 0.10, 0.10, 0.18, 0.18, 0.18, 0.14, 0.08, 0.05, 0.04, 0.02, 0.02, 0.02, 0.02],
  },
  wc: {
    baseLight: [0.15, 0.15, 0.15, 0.15, 0.15, 0.20, 0.45, 0.75, 0.80, 0.80, 0.80, 0.65, 0.60, 0.80, 0.80, 0.80, 0.75, 0.45, 0.30, 0.25, 0.20, 0.15, 0.15, 0.15],
    optLight:  [0.05, 0.05, 0.05, 0.05, 0.05, 0.08, 0.30, 0.55, 0.60, 0.60, 0.60, 0.35, 0.30, 0.60, 0.60, 0.60, 0.50, 0.22, 0.15, 0.10, 0.08, 0.05, 0.05, 0.05],
    baseOut:   [0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.10, 0.20, 0.20, 0.20, 0.20, 0.15, 0.15, 0.20, 0.20, 0.20, 0.20, 0.10, 0.08, 0.05, 0.05, 0.05, 0.05, 0.05],
    optOut:    [0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.05, 0.15, 0.15, 0.15, 0.15, 0.08, 0.08, 0.15, 0.15, 0.15, 0.12, 0.05, 0.04, 0.02, 0.02, 0.02, 0.02, 0.02],
  },
  office: {
    baseLight: [0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.25, 0.85, 0.90, 0.90, 0.90, 0.60, 0.55, 0.90, 0.90, 0.90, 0.85, 0.30, 0.15, 0.10, 0.05, 0.05, 0.05, 0.05],
    optLight:  [0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.20, 0.78, 0.82, 0.82, 0.82, 0.25, 0.25, 0.82, 0.82, 0.82, 0.74, 0.12, 0.06, 0.04, 0.02, 0.02, 0.02, 0.02],
    baseOut:   [0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.25, 0.65, 0.72, 0.72, 0.70, 0.50, 0.45, 0.70, 0.72, 0.72, 0.62, 0.28, 0.18, 0.14, 0.12, 0.12, 0.12, 0.12],
    optOut:    [0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.18, 0.58, 0.65, 0.65, 0.62, 0.22, 0.20, 0.62, 0.65, 0.65, 0.52, 0.12, 0.08, 0.05, 0.04, 0.04, 0.04, 0.04],
  },
};

// Clear-sky normalized PV generation curve for Can Tho (system derating ~0.78 at solar noon)
const PV_CURVE = [
  0.00, 0.00, 0.00, 0.00, 0.00, 0.00,
  0.06, 0.22, 0.44, 0.63, 0.74, 0.78,
  0.77, 0.71, 0.60, 0.43, 0.23, 0.07,
  0.00, 0.00, 0.00, 0.00, 0.00, 0.00,
];

export const OVERLOAD_THRESHOLD_WM2 = 40.0;

export function classifyRoom(space) {
  const txt = `${space.name} ${space.longName} ${space.function}`.toLowerCase();
  if (txt.includes('wc') || txt.includes('vệ sinh') || txt.includes('tiểu')) return 'wc';
  if (txt.includes('hành lang') || txt.includes('sảnh') || txt.includes('thang')) return 'corridor';
  if (txt.includes('bộ môn') || txt.includes('văn phòng') || txt.includes('hội đồng')) return 'office';
  return 'classroom';
}

export function simulateBuilding24h(metadata, { injectOverload = false } = {}) {
  const pvPeakKWp = metadata.solar?.totalCapacityKWp || 77.76;
  const totalAreaM2 = metadata.project?.totalFloorAreaM2 || 4512.774;

  const hours = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    pvKW: +(PV_CURVE[h] * pvPeakKWp).toFixed(2),
    baseLoadKW: 0,
    optLoadKW: 0,
    baseLightingKW: 0,
    baseFanKW: 0,
    baseOutletKW: 0,
    optLightingKW: 0,
    optFanKW: 0,
    optOutletKW: 0,
    alertsBase: [],
    alertsOpt: [],
  }));

  const roomStates = new Map(); // globalId -> array[24] of { baseKW, optKW, baseWm2, optWm2, overload }

  for (const sp of metadata.spaces) {
    const profileKey = classifyRoom(sp);
    const prof = PROFILES[profileKey];
    const el = sp.electrical || {};
    const lKW = (el.lightingPowerW || 0) / 1000;
    const fKW = (el.fanPowerW || 0) / 1000;
    const oKW = (el.outletPowerW || 0) / 1000;
    const area = sp.areaM2 || 1.0;

    // Simulate overload on Tang 3 & Tang 5 classrooms during 13:00-16:00 when toggled
    const isFaultFloor =
      injectOverload &&
      (sp.storeyName.includes('Tang 3') || sp.storeyName.includes('Tang 5')) &&
      profileKey === 'classroom' &&
      (sp.name.includes('PH1') || sp.name.includes('PH2'));

    const perHour = [];
    for (let h = 0; h < 24; h++) {
      const faultMult = isFaultFloor && h >= 13 && h <= 16 ? 2.65 : 1.0;

      const bL = lKW * prof.baseLight[h];
      const bF = fKW * prof.baseLight[h];
      const bO = oKW * prof.baseOut[h] * faultMult;
      const bTot = bL + bF + bO;

      const oL = lKW * prof.optLight[h];
      const oF = fKW * prof.optLight[h];
      const oO = oKW * prof.optOut[h] * faultMult;
      const oTot = oL + oF + oO;

      const bWm2 = (bTot * 1000) / area;
      const oWm2 = (oTot * 1000) / area;
      const isOverloadBase = bWm2 >= OVERLOAD_THRESHOLD_WM2 || (isFaultFloor && h >= 13 && h <= 16);
      const isOverloadOpt = oWm2 >= OVERLOAD_THRESHOLD_WM2 || (isFaultFloor && h >= 13 && h <= 16);

      hours[h].baseLightingKW += bL;
      hours[h].baseFanKW += bF;
      hours[h].baseOutletKW += bO;
      hours[h].baseLoadKW += bTot;

      hours[h].optLightingKW += oL;
      hours[h].optFanKW += oF;
      hours[h].optOutletKW += oO;
      hours[h].optLoadKW += oTot;

      if (isOverloadBase) {
        hours[h].alertsBase.push({
          globalId: sp.globalId,
          name: sp.name,
          storeyName: sp.storeyName,
          kw: +bTot.toFixed(2),
          wm2: +bWm2.toFixed(1),
        });
      }
      if (isOverloadOpt) {
        hours[h].alertsOpt.push({
          globalId: sp.globalId,
          name: sp.name,
          storeyName: sp.storeyName,
          kw: +oTot.toFixed(2),
          wm2: +oWm2.toFixed(1),
        });
      }

      perHour.push({
        baseKW: +bTot.toFixed(3),
        optKW: +oTot.toFixed(3),
        baseWm2: +bWm2.toFixed(2),
        optWm2: +oWm2.toFixed(2),
        overloadBase: isOverloadBase,
        overloadOpt: isOverloadOpt,
      });
    }
    roomStates.set(sp.globalId, perHour);
  }

  let baseKWh = 0;
  let optKWh = 0;
  let pvKWh = 0;
  let peakBaseKW = 0;
  let peakOptKW = 0;

  for (const hr of hours) {
    hr.baseLoadKW = +hr.baseLoadKW.toFixed(2);
    hr.optLoadKW = +hr.optLoadKW.toFixed(2);
    baseKWh += hr.baseLoadKW;
    optKWh += hr.optLoadKW;
    pvKWh += hr.pvKW;
    if (hr.baseLoadKW > peakBaseKW) peakBaseKW = hr.baseLoadKW;
    if (hr.optLoadKW > peakOptKW) peakOptKW = hr.optLoadKW;
  }

  const savingsPct = baseKWh > 0 ? +(((baseKWh - optKWh) / baseKWh) * 100).toFixed(1) : 0;

  return {
    hours,
    roomStates,
    summary: {
      baseKWh: +baseKWh.toFixed(1),
      optKWh: +optKWh.toFixed(1),
      pvKWh: +pvKWh.toFixed(1),
      savingsPct,
      peakBaseKW: +peakBaseKW.toFixed(2),
      peakOptKW: +peakOptKW.toFixed(2),
      euiBaseKWhM2: +(baseKWh / totalAreaM2).toFixed(4),
      euiOptKWhM2: +(optKWh / totalAreaM2).toFixed(4),
    },
  };
}

export function interpolateBuildingAtMinute(sim, totalMinutes, scenario = 'opt') {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const h0 = Math.floor(clamped / 60);
  const h1 = (h0 + 1) % 24;
  const frac = (clamped - h0 * 60) / 60;
  const lerp = (a, b) => a + (b - a) * frac;

  const d0 = sim.hours[h0];
  const d1 = sim.hours[h1];
  const isBase = scenario === 'base';

  const loadKW = +lerp(isBase ? d0.baseLoadKW : d0.optLoadKW, isBase ? d1.baseLoadKW : d1.optLoadKW).toFixed(2);
  const pvKW = +lerp(d0.pvKW, d1.pvKW).toFixed(2);
  const alerts = isBase ? d0.alertsBase : d0.alertsOpt;

  return {
    hourFloat: clamped / 60,
    h0,
    h1,
    frac,
    loadKW,
    pvKW,
    gridKW: +(loadKW - pvKW).toFixed(2),
    alerts,
  };
}
