import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

/**
 * Mô hình 3D tổng thể khuôn viên Trường ĐH Kỹ thuật – Công nghệ Cần Thơ (CTUT)
 * Bám sát sa bàn thực tế và Sơ đồ khuôn viên trường, định vị theo hệ tọa độ của building_6F.glb:
 *   +X = Đông (hướng đi CMT8), -X = Tây (đường Võ Trường Toản)
 *   +Z = Nam (đường Nguyễn Văn Cừ), -Z = Bắc (Khu E, Khu D)
 */

export const CAMPUS_BUILDINGS_DATA = [
  {
    id: 'khu-c-nam',
    code: 'Khu C (Nam) ★',
    name: 'Tòa nhà C — Mặt tiền Nam (IFC4 chi tiết)',
    floors: 'Trệt + 6 Lầu + Mái PV (7 tầng)',
    heightM: 26.3,
    role: 'Mô hình IFC4 V7 chi tiết: 90 IfcSpace, 969 thiết bị điện, 7 tủ DB (89,76 kW), 108 tấm PV 77,76 kWp.',
    isHero: true,
    camOffset: [38, 24, 44],
    center: [27.5, 13, -4.8],
    labelPos: [27.5, 31.2, 2.0],
  },
  {
    id: 'khu-c-dong-bac',
    code: 'Khu C (Đông & Bắc)',
    name: 'Khu C — Cánh Đông & Cánh Bắc',
    floors: 'Cánh Đông: 7 tầng · Cánh Bắc: 3 tầng',
    heightM: 25.0,
    role: 'Khối chữ U mở rộng của Khu C: cánh Đông 7 tầng cùng tông xanh ngọc và cánh Bắc 3 tầng (phòng học & thí nghiệm).',
    parts: [
      // Cánh Đông 7 tầng nối sát mặt Bắc khối Nam (Z = -12.1 .. -36.1, không chồng lấn)
      { pos: [49.4, 0, -24.1], size: [12.0, 24.4, 24.0], wall: 'cyan', roof: 'red', floors: 6, roofH: 2.8 },
      // Khối thang / tum kỹ thuật phía Đông cánh Đông (thấy rõ trên sa bàn)
      { pos: [54.2, 24.4, -18.5], size: [3.2, 2.4, 4.2], wall: 'cyan', roof: 'red', floors: 1, roofH: 0.7 },
      // Khối nối góc Đông Bắc
      { pos: [49.0, 0, -37.8], size: [9.4, 12.0, 3.2], wall: 'cream', roof: 'red', floors: 3, roofH: 1.3 },
      // Cánh Bắc 3 tầng (Trệt + Lầu 1 + Lầu 2)
      { pos: [34.2, 0, -44.2], size: [35.4, 11.4, 9.4], wall: 'cream', roof: 'red', floors: 3, roofH: 2.1 },
    ],
    camOffset: [34, 24, -24],
    center: [44, 10, -29],
  },
  {
    id: 'cong-chinh',
    code: 'Cổng Chính',
    name: 'Cổng Chính — Đường Nguyễn Văn Cừ',
    floors: 'Cổng trường & Nhà bảo vệ',
    heightM: 5.8,
    role: 'Lối vào chính từ đường Nguyễn Văn Cừ giữa Khu B và Khu C, kèm bồn hoa, bảng thông tin và nhà bảo vệ góc Đông Nam.',
    parts: [
      { pos: [58.0, 0, -0.4], size: [3.6, 3.6, 4.4], wall: 'cream', roof: 'red', floors: 1, roofH: 1.1 },
    ],
    camOffset: [-12, 14, 26],
    center: [-8.5, 2.5, 3.2],
  },
  {
    id: 'khu-b',
    code: 'Khu B & HT B',
    name: 'Khu B & Hội trường B',
    floors: 'Trệt + 2 Lầu (2–3 tầng)',
    heightM: 11.8,
    role: 'Hội trường B mặt tiền Tây Nam, khối hành chính – phòng ban (Tài chính, Kế toán, Đào tạo) và cánh Tây dọc Võ Trường Toản.',
    parts: [
      // Khối Hội trường B (góc Tây Nam cao hơn)
      { pos: [-47.2, 0, -4.0], size: [25.6, 11.4, 11.2], wall: 'cream', roof: 'red', floors: 3, roofH: 2.4 },
      // Khối hành chính Khu B giáp Cổng Chính (thấp hơn nhẹ như sa bàn)
      { pos: [-25.6, 0, -3.5], size: [17.4, 8.8, 10.2], wall: 'cream', roof: 'red', floors: 2, roofH: 2.0 },
      // Cánh Tây đoạn Nam
      { pos: [-53.8, 0, -21.0], size: [12.0, 11.0, 21.8], wall: 'cream', roof: 'red', floors: 3, roofH: 2.3 },
      // Cánh Tây đoạn Bắc (tách nhẹ tạo 2 mái ngói nối tiếp đúng sa bàn)
      { pos: [-53.8, 0, -43.2], size: [12.0, 11.0, 21.4], wall: 'cream', roof: 'red', floors: 3, roofH: 2.3 },
    ],
    camOffset: [-34, 24, 34],
    center: [-43, 6, -15],
  },
  {
    id: 'nha-da-nang',
    code: 'Nhà Đa Năng',
    name: 'Nhà Đa Năng (Tây Bắc)',
    floors: 'Trệt + Lầu 1 (nhịp lớn)',
    heightM: 12.2,
    role: 'Nhà thi đấu / sinh hoạt thể chất và hội thảo đa năng tại góc Tây Bắc, giáp Cổng C đường Võ Trường Toản.',
    parts: [
      { pos: [-53.4, 0, -66.8], size: [13.4, 11.8, 24.6], wall: 'cream', roof: 'red', floors: 2, roofH: 2.8 },
    ],
    camOffset: [-32, 22, 24],
    center: [-53.4, 6, -66.8],
  },
  {
    id: 'khu-e',
    code: 'Khu E',
    name: 'Khu E — Giảng đường & Thực hành Bắc',
    floors: 'Trệt + 3 Lầu (4 tầng)',
    heightM: 15.6,
    role: 'Dãy giảng đường và phòng thực hành CNTT – Ngoại ngữ dọc ranh Bắc khuôn viên, nổi bật khối sảnh kính xanh trung tâm.',
    parts: [
      { pos: [-30.0, 0, -85.8], size: [52.6, 15.0, 11.4], wall: 'cream', roof: 'red', floors: 4, roofH: 2.6 },
    ],
    hasCenterGlassCore: true,
    camOffset: [16, 26, 40],
    center: [-30, 8, -85.8],
  },
  {
    id: 'khu-d',
    code: 'Khu D & Nhà ăn',
    name: 'Khu D & Nhà ăn · Nhà nghỉ GV',
    floors: 'Khu D: 3 tầng · Nhà ăn/nghỉ: 1–2 tầng',
    heightM: 12.0,
    role: 'Khối giảng đường – thực hành Khu D phía Đông Bắc cùng Nhà ăn giáo viên và Nhà nghỉ giáo viên.',
    parts: [
      { pos: [17.0, 0, -84.4], size: [30.6, 11.8, 12.4], wall: 'white', roof: 'red', floors: 3, roofH: 2.4 },
      { pos: [47.5, 0, -84.6], size: [15.2, 6.4, 11.0], wall: 'cream', roof: 'brown', floors: 2, roofH: 1.8 },
      { pos: [48.5, 0, -70.6], size: [13.8, 4.6, 8.4], wall: 'cream', roof: 'brown', floors: 1, roofH: 1.4 },
    ],
    camOffset: [26, 22, 34],
    center: [24, 6, -82],
  },
  {
    id: 'khu-a',
    code: 'Khu A',
    name: 'Khu A — Hội trường A & Văn phòng',
    floors: 'Trệt + Lầu 1 (tháp thang trụ kính)',
    heightM: 11.2,
    role: 'Hội trường A trung tâm, Thư viện và Văn phòng Đoàn – Hội – Trung tâm đào tạo, có tháp thang cong góc Tây Nam.',
    parts: [
      { pos: [-23.8, 0, -34.8], size: [24.4, 10.4, 21.4], wall: 'white', roof: 'red', floors: 2, roofH: 2.5 },
    ],
    hasCornerTower: [-35.8, 0, -24.2],
    camOffset: [-24, 20, 26],
    center: [-23.8, 5.5, -34.8],
  },
  {
    id: 'can-tin',
    code: 'Căn Tin',
    name: 'Căn Tin & Giàn cây sân giữa',
    floors: '1 tầng + mái hiên & bồn hoa dài',
    heightM: 5.2,
    role: 'Khu căn tin sinh viên và dải bồn cây xanh cảnh quan nổi bật ở sân giữa khuôn viên.',
    parts: [
      { pos: [-23.2, 0, -53.2], size: [24.0, 4.8, 8.4], wall: 'cream', roof: 'brown', floors: 1, roofH: 1.5 },
    ],
    camOffset: [-22, 16, 22],
    center: [-23.2, 3, -53.2],
  },
  {
    id: 'nha-xe-gv',
    code: 'Nhà xe GV',
    name: 'Nhà xe GV & Khối Mái vòm trung tâm',
    floors: '3 tầng + mái vòm bạc lấy sáng',
    heightM: 11.2,
    role: 'Nhà xe giáo viên, khối văn phòng 3 tầng và nhà cầu mái vòm cong màu bạc nằm giữa sân Khu A và Khu C.',
    parts: [
      { pos: [1.5, 0, -34.2], size: [14.0, 10.6, 19.4], wall: 'cream', roof: 'red', floors: 3, roofH: 2.1 },
    ],
    hasBarrelVault: [0.5, 0, -50.6],
    camOffset: [22, 18, 26],
    center: [1.0, 5.5, -40],
  },
];

function createHipRoof(w, h, d, material) {
  const rx = w * 0.5 + 0.42;
  const rz = d * 0.5 + 0.42;
  const inset = Math.min(rx, rz) * 0.88;
  const ridgeHalfX = Math.max(0.25, rx - inset);
  const ridgeHalfZ = Math.max(0.25, rz - inset);

  const verts = new Float32Array([
    -rx, 0, -rz,   rx, 0, -rz,   rx, 0, rz,   -rx, 0, rz,
    -ridgeHalfX, h, -ridgeHalfZ,  ridgeHalfX, h, -ridgeHalfZ,
    ridgeHalfX, h, ridgeHalfZ,   -ridgeHalfX, h, ridgeHalfZ,
  ]);
  const indices = [
    1, 0, 4,  1, 4, 5,
    2, 1, 5,  2, 5, 6,
    3, 2, 6,  3, 6, 7,
    0, 3, 7,  0, 7, 4,
    4, 7, 6,  4, 6, 5,
    0, 1, 2,  0, 2, 3,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeBuildingLabel(text, isHero = false) {
  const div = document.createElement('div');
  div.className = isHero ? 'lbl-3d lbl-campus-hero' : 'lbl-3d lbl-campus';
  div.textContent = text;
  return new CSS2DObject(div);
}

function makeSignTexture(bgHex, textHex, text, fontPx = 38) {
  const cvs = document.createElement('canvas');
  cvs.width = 1024;
  cvs.height = 128;
  const ctx = cvs.getContext('2d');
  if (bgHex) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 1024, 128);
  }
  ctx.fillStyle = textHex;
  ctx.font = `700 ${fontPx}px "Be Vietnam Pro", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, 64);
  return new THREE.CanvasTexture(cvs);
}

export function buildCampusEnvironment(floorY) {
  const campusGroup = new THREE.Group();
  const pickableObjects = [];
  const labelObjs = [];
  const outlineMap = new Map();

  const mats = {
    cream: new THREE.MeshStandardMaterial({ color: 0xe9dbc0, roughness: 0.8 }),
    white: new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.76 }),
    cyan: new THREE.MeshStandardMaterial({ color: 0xaed4dc, roughness: 0.72 }),
    red: new THREE.MeshStandardMaterial({ color: 0x842c2c, roughness: 0.76 }),
    brown: new THREE.MeshStandardMaterial({ color: 0x623b2f, roughness: 0.84 }),
    slab: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 }),
    vault: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45, metalness: 0.28 }),
    fence: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.94 }),
    courtyard: new THREE.MeshStandardMaterial({ color: 0x435066, roughness: 0.92 }),
    walkway: new THREE.MeshStandardMaterial({ color: 0x607089, roughness: 0.88 }),
    lawn: new THREE.MeshStandardMaterial({ color: 0x2b6b4c, roughness: 0.95 }),
    planter: new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 }),
    sidewalk: new THREE.MeshStandardMaterial({ color: 0x526077, roughness: 0.88 }),
  };

  const campusWinMat = new THREE.MeshStandardMaterial({
    color: 0x3b6a8a,
    roughness: 0.25,
    metalness: 0.22,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const glassTowerMat = new THREE.MeshStandardMaterial({
    color: 0x67b7dc,
    roughness: 0.2,
    metalness: 0.25,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  // 1. Nền sân khuôn viên, trục đường nội bộ, vỉa hè & 2 tuyến đường phố
  const courtyardMesh = new THREE.Mesh(new THREE.BoxGeometry(125, 0.14, 98), mats.courtyard);
  courtyardMesh.position.set(-1, floorY + 0.03, -46.5);
  courtyardMesh.receiveShadow = true;
  campusGroup.add(courtyardMesh);

  // Lối trục chính từ Cổng Chính vào sân giữa + đường vòng quanh Khu A
  const plazaDrive = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.04, 78), mats.walkway);
  plazaDrive.position.set(-8.5, floorY + 0.09, -35.0);
  plazaDrive.receiveShadow = true;
  const plazaCrossS = new THREE.Mesh(new THREE.BoxGeometry(92, 0.04, 7.5), mats.walkway);
  plazaCrossS.position.set(-5, floorY + 0.09, -17.0);
  plazaCrossS.receiveShadow = true;
  const plazaCrossN = new THREE.Mesh(new THREE.BoxGeometry(92, 0.04, 6.5), mats.walkway);
  plazaCrossN.position.set(-5, floorY + 0.09, -73.0);
  plazaCrossN.receiveShadow = true;
  campusGroup.add(plazaDrive, plazaCrossS, plazaCrossN);

  // Bồn cỏ mặt tiền Nam & dọc Tây
  const lawnSouthLeft = new THREE.Mesh(new THREE.BoxGeometry(45, 0.18, 2.2), mats.lawn);
  lawnSouthLeft.position.set(-38.5, floorY + 0.05, 3.3);
  const lawnSouthRight = new THREE.Mesh(new THREE.BoxGeometry(61, 0.18, 2.2), mats.lawn);
  lawnSouthRight.position.set(29.5, floorY + 0.05, 3.3);
  campusGroup.add(lawnSouthLeft, lawnSouthRight);

  // Vỉa hè Nam & Tây
  const sidewalkS = new THREE.Mesh(new THREE.BoxGeometry(156, 0.14, 3.4), mats.sidewalk);
  sidewalkS.position.set(-4, floorY + 0.03, 4.5);
  sidewalkS.receiveShadow = true;
  const sidewalkW = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 110.2), mats.sidewalk);
  sidewalkW.position.set(-65.0, floorY + 0.03, -48.9);
  sidewalkW.receiveShadow = true;
  campusGroup.add(sidewalkS, sidewalkW);

  // Đường Nguyễn Văn Cừ (Z = +6.2 .. +16.2)
  const roadNVC = new THREE.Mesh(new THREE.PlaneGeometry(184, 10.0), mats.asphalt);
  roadNVC.rotation.x = -Math.PI / 2;
  roadNVC.position.set(-6, floorY + 0.008, 11.2);
  roadNVC.receiveShadow = true;
  campusGroup.add(roadNVC);

  // Đường Võ Trường Toản dừng sát mép Bắc Nguyễn Văn Cừ (Z = -104 .. +6.2, hết chồng lấn)
  const roadVTT = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 110.2), mats.asphalt);
  roadVTT.rotation.x = -Math.PI / 2;
  roadVTT.position.set(-71.4, floorY + 0.008, -48.9);
  roadVTT.receiveShadow = true;
  campusGroup.add(roadVTT);

  // Vạch kẻ đường & vạch qua đường trước Cổng Chính
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
  const dummy = new THREE.Object3D();
  const dashesS = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2, 0.22), dashMat, 25);
  for (let i = 0; i < 25; i++) {
    dummy.position.set(-90 + i * 7.0, floorY + 0.018, 11.2);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashesS.setMatrixAt(i, dummy.matrix);
  }
  const dashesW = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 3.2), dashMat, 15);
  for (let i = 0; i < 15; i++) {
    dummy.position.set(-71.4, floorY + 0.018, -98 + i * 7.0);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashesW.setMatrixAt(i, dummy.matrix);
  }
  // Vạch qua đường tại Cổng Chính
  const crosswalk = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 3.8), dashMat, 7);
  for (let i = 0; i < 7; i++) {
    dummy.position.set(-12.7 + i * 1.4, floorY + 0.019, 8.2);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    crosswalk.setMatrixAt(i, dummy.matrix);
  }
  campusGroup.add(dashesS, dashesW, crosswalk);

  // Biển chữ tên đường
  const nvcDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 4.2),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(null, 'rgba(226, 232, 240, 0.8)', 'ĐƯỜNG NGUYỄN VĂN CỪ (MẶT TIỀN NAM)'),
      transparent: true,
      depthWrite: false,
    })
  );
  nvcDecal.rotation.x = -Math.PI / 2;
  nvcDecal.position.set(14, floorY + 0.025, 14.0);
  const vttDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 3.6),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(null, 'rgba(226, 232, 240, 0.8)', 'ĐƯỜNG VÕ TRƯỜNG TOẢN'),
      transparent: true,
      depthWrite: false,
    })
  );
  vttDecal.rotation.x = -Math.PI / 2;
  vttDecal.rotation.z = Math.PI / 2;
  vttDecal.position.set(-73.9, floorY + 0.025, -45);
  campusGroup.add(nvcDecal, vttDecal);

  // Hàng rào trắng bao quanh mặt tiền Nam & Tây
  for (const [[x0, x1], z] of [[[-62.5, -15.5], 2.3], [[-1.8, 60.5], 2.3]]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1.1, 0.16), mats.fence);
    rail.position.set((x0 + x1) * 0.5, floorY + 0.62, z);
    rail.castShadow = true;
    campusGroup.add(rail);
  }
  for (const [z0, z1] of [[-8.0, 2.3], [-61.5, -13.5], [-95.0, -68.0]]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, z1 - z0), mats.fence);
    rail.position.set(-62.8, floorY + 0.62, (z0 + z1) * 0.5);
    rail.castShadow = true;
    campusGroup.add(rail);
  }

  // Cụm Cổng Chính + Bảng tên trường & 4 tiểu cảnh bảng đón trước mặt tiền (giống sa bàn)
  const gateGroup = new THREE.Group();
  const pillarGeo = new THREE.BoxGeometry(1.15, 4.7, 1.15);
  const pLeft = new THREE.Mesh(pillarGeo, mats.white);
  pLeft.position.set(-14.6, floorY + 2.35, 2.6);
  const pRight = new THREE.Mesh(pillarGeo, mats.white);
  pRight.position.set(-2.4, floorY + 2.35, 2.6);
  const gateSignMat = new THREE.MeshStandardMaterial({
    map: makeSignTexture('#1e3a8a', '#f8fafc', 'ĐH KỸ THUẬT - CÔNG NGHỆ CẦN THƠ', 44),
    roughness: 0.4,
  });
  const gateTop = new THREE.Mesh(new THREE.BoxGeometry(13.8, 1.15, 0.9), gateSignMat);
  gateTop.position.set(-8.5, floorY + 5.05, 2.6);
  gateGroup.add(pLeft, pRight, gateTop);

  // 4 bảng thông tin đặt xéo trên sân gạch ngoài hàng rào (giống ảnh sa bàn)
  const boardGeo = new THREE.BoxGeometry(3.6, 0.25, 1.2);
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.5 });
  for (const [bx, bz, ry] of [[-12.5, 6.0, 0.3], [-6.5, 5.8, -0.35], [14.0, 5.4, 0.15], [27.0, 6.2, 0.85]]) {
    const bd = new THREE.Mesh(boardGeo, boardMat);
    bd.position.set(bx, floorY + 0.25, bz);
    bd.rotation.y = ry;
    gateGroup.add(bd);
  }
  campusGroup.add(gateGroup);

  // Bảng hiệu trên mép mái mặt tiền Nam của Tòa nhà C (giống chữ trên ảnh 2 sa bàn)
  const roofSign = new THREE.Mesh(
    new THREE.BoxGeometry(24.0, 0.85, 0.3),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('#0f4c81', '#fef08a', 'TRƯỜNG ĐẠI HỌC KỸ THUẬT - CÔNG NGHỆ CẦN THƠ', 34),
      roughness: 0.45,
    })
  );
  roofSign.position.set(27.5, floorY + 25.4, 2.15);
  campusGroup.add(roofSign);

  // Bồn hoa cây cảnh dài phía Bắc Căn Tin (thấy rõ ở giữa sân sa bàn)
  const longPlanter = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.55, 3.6), mats.planter);
  longPlanter.position.set(-23.2, floorY + 0.35, -63.0);
  longPlanter.castShadow = true;
  longPlanter.receiveShadow = true;
  campusGroup.add(longPlanter);

  // 2. Dựng từng tòa nhà theo CAMPUS_BUILDINGS_DATA
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.22 });

  for (const b of CAMPUS_BUILDINGS_DATA) {
    const bGroup = new THREE.Group();
    bGroup.userData = { buildingId: b.id };

    if (b.parts?.length) {
      for (const part of b.parts) {
        const [px, py, pz] = part.pos;
        const [w, h, d] = part.size;
        const wallMat = mats[part.wall] || mats.cream;

        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
        body.position.set(px, floorY + py + h * 0.5, pz);
        body.castShadow = true;
        body.receiveShadow = true;
        body.userData = { buildingId: b.id };
        bGroup.add(body);
        pickableObjects.push(body);

        const outline = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry, 35), edgeMat);
        body.add(outline);

        // Cột đứng bo 4 góc tạo hình khối sắc nét, giữ băng cửa sổ gọn trong mặt tường
        if (part.floors >= 2) {
          const fh = h / part.floors;
          for (let f = 0; f < part.floors; f++) {
            const bandY = floorY + py + f * fh + fh * 0.56;
            const winBand = new THREE.Mesh(
              new THREE.BoxGeometry(w + 0.06, fh * 0.4, d + 0.06),
              campusWinMat
            );
            winBand.position.set(px, bandY, pz);
            bGroup.add(winBand);

            if (f > 0) {
              const ledge = new THREE.Mesh(
                new THREE.BoxGeometry(w + 0.22, 0.18, d + 0.22),
                mats.slab
              );
              ledge.position.set(px, floorY + py + f * fh, pz);
              bGroup.add(ledge);
            }
          }

          // 4 trụ cột góc giữ nét đứng mạch lạc xuyên qua các dải cửa sổ
          const colGeo = new THREE.BoxGeometry(0.45, h + 0.04, 0.45);
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              const col = new THREE.Mesh(colGeo, wallMat);
              col.position.set(px + sx * (w * 0.5 - 0.12), floorY + py + h * 0.5, pz + sz * (d * 0.5 - 0.12));
              bGroup.add(col);
            }
          }
        }

        const roof = createHipRoof(w, part.roofH || 2.2, d, mats[part.roof] || mats.red);
        roof.position.set(px, floorY + py + h, pz);
        bGroup.add(roof);
      }
    }

    if (b.hasCenterGlassCore) {
      const core = new THREE.Mesh(new THREE.BoxGeometry(7.2, 16.0, 12.0), glassTowerMat);
      core.position.set(-30.0, floorY + 8.0, -85.8);
      core.castShadow = true;
      bGroup.add(core);
    }

    if (b.hasCornerTower) {
      const [tx, ty, tz] = b.hasCornerTower;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 12.6, 18), mats.white);
      tower.position.set(tx, floorY + ty + 6.3, tz);
      tower.castShadow = true;
      const towerGlass = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 8.2, 18), glassTowerMat);
      towerGlass.position.set(tx, floorY + ty + 6.4, tz);
      bGroup.add(tower, towerGlass);
    }

    if (b.hasBarrelVault) {
      const [vx, vy, vz] = b.hasBarrelVault;
      const base = new THREE.Mesh(new THREE.BoxGeometry(11.6, 5.2, 12.5), mats.cream);
      base.position.set(vx, floorY + vy + 2.6, vz);
      base.castShadow = true;
      base.userData = { buildingId: b.id };
      pickableObjects.push(base);

      const arch = new THREE.Mesh(
        new THREE.CylinderGeometry(5.8, 5.8, 12.8, 20, 1, false, -Math.PI / 2, Math.PI),
        mats.vault
      );
      arch.rotation.set(-Math.PI / 2, 0, 0);
      arch.position.set(vx, floorY + vy + 5.2, vz);
      arch.castShadow = true;
      bGroup.add(base, arch);
    }

    const selBox = new THREE.Box3().setFromObject(bGroup);
    if (!selBox.isEmpty()) {
      const sz = selBox.getSize(new THREE.Vector3());
      const ct = selBox.getCenter(new THREE.Vector3());
      const hl = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x + 0.8, sz.y + 0.8, sz.z + 0.8)),
        new THREE.LineBasicMaterial({ color: 0xfacc15 })
      );
      hl.position.copy(ct);
      hl.visible = false;
      campusGroup.add(hl);
      outlineMap.set(b.id, hl);
    }

    campusGroup.add(bGroup);

    const lbl = makeBuildingLabel(b.code, Boolean(b.isHero));
    const lp = b.labelPos || [b.center[0], b.heightM + 3.0, b.center[2]];
    lbl.position.set(lp[0], floorY + lp[1], lp[2]);
    campusGroup.add(lbl);
    labelObjs.push(lbl);
  }

  // 3. Hàng cây xanh & cọ cảnh sân trường
  const treeCoords = [
    [4, 4.3], [14, 4.3], [24, 4.3], [34, 4.3], [44, 4.3], [54, 4.3],
    [-22, 4.3], [-32, 4.3], [-44, 4.3], [-54, 4.3],
    [-40, -75], [-18, -75], [-32, -63], [-23.2, -63], [-14.5, -63],
    [20, -24], [32, -24], [24, -33], [38, -28],
    [-42, -24], [-42, -40], [-42, -55], [-40, -14],
  ];
  const trunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.22, 2.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.9 }),
    treeCoords.length
  );
  const crownMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1.6, 1),
    new THREE.MeshStandardMaterial({ color: 0x2f7552, roughness: 0.85, transparent: true, opacity: 0.94 }),
    treeCoords.length
  );
  trunkMesh.castShadow = true;
  crownMesh.castShadow = true;
  treeCoords.forEach(([tx, tz], i) => {
    const s = 0.85 + (i % 3) * 0.14;
    dummy.position.set(tx, floorY + 1.1 * s, tz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, floorY + 3.0 * s, tz);
    dummy.scale.set(s * 1.1, s * 0.92, s * 1.1);
    dummy.updateMatrix();
    crownMesh.setMatrixAt(i, dummy.matrix);
  });
  campusGroup.add(trunkMesh, crownMesh);

  // 4. La bàn định hướng đặt ở góc ngã tư Tây Nam
  const cmpCvs = document.createElement('canvas');
  cmpCvs.width = 512;
  cmpCvs.height = 512;
  const ctx = cmpCvs.getContext('2d');
  ctx.translate(256, 256);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, 0, 170, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -190); ctx.lineTo(0, 190); ctx.moveTo(-190, 0); ctx.lineTo(190, 0); ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath(); ctx.moveTo(0, -175); ctx.lineTo(-20, -118); ctx.lineTo(20, -118); ctx.closePath(); ctx.fill();
  ctx.font = '700 34px "JetBrains Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#38bdf8'; ctx.fillText('BẮC (N)', 0, -218);
  ctx.fillStyle = '#94a3b8'; ctx.fillText('NAM (S)', 0, 218);
  ctx.fillStyle = '#fde047'; ctx.fillText('ĐÔNG (E)', 182, -26);
  ctx.fillStyle = '#94a3b8'; ctx.fillText('TÂY (W)', -182, -26);

  const compass = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 13),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cmpCvs), transparent: true, depthWrite: false })
  );
  compass.rotation.x = -Math.PI / 2;
  compass.position.set(-79, floorY + 0.04, 11.2);
  campusGroup.add(compass);

  return {
    campusGroup,
    pickableObjects,
    setLabelsVisible(show) {
      for (const l of labelObjs) l.visible = show;
    },
    setNightGlow(isNightOrDusk) {
      campusWinMat.emissive.setHex(isNightOrDusk ? 0xfbbf24 : 0x000000);
      campusWinMat.emissiveIntensity = isNightOrDusk ? 0.38 : 0;
      glassTowerMat.emissive.setHex(isNightOrDusk ? 0x38bdf8 : 0x000000);
      glassTowerMat.emissiveIntensity = isNightOrDusk ? 0.25 : 0;
    },
    highlightBuilding(buildingId) {
      for (const [id, hl] of outlineMap.entries()) {
        hl.visible = id === buildingId;
      }
    },
  };
}
