/* THREE r128-shaped test double: real math, real geometry data (BoxGeometry UV/group layout matches r128) and a small
   software rasterizer (window.__soft) so first-person views, characters and the HUD can be rendered headlessly.
   Used ONLY by the tests; the shipped game always loads the real three.js from the CDN. */
(function () {
  "use strict";
  const T = {};
  T.REVISION = "128-soft";
  Object.assign(T, { FrontSide: 0, BackSide: 1, DoubleSide: 2, NoBlending: 0, NormalBlending: 1, AdditiveBlending: 2, NearestFilter: 1003, LinearFilter: 1006, NearestMipmapLinearFilter: 1005, LinearMipmapLinearFilter: 1008, PCFSoftShadowMap: 2, PCFShadowMap: 1, BasicShadowMap: 0, RepeatWrapping: 1000, ClampToEdgeWrapping: 1001, MirroredRepeatWrapping: 1002, LinearEncoding: 3000, sRGBEncoding: 3001 });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let uid = 1;

  /* ------------------------------------------------------------ math */
  class Vector3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    setScalar(s) { this.x = this.y = this.z = s; return this; }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
    clone() { return new Vector3(this.x, this.y, this.z); }
    add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
    subVectors(a, b) { this.x = a.x - b.x; this.y = a.y - b.y; this.z = a.z - b.z; return this; }
    addVectors(a, b) { this.x = a.x + b.x; this.y = a.y + b.y; this.z = a.z + b.z; return this; }
    addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
    multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
    divideScalar(s) { return this.multiplyScalar(1 / s); }
    dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
    lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
    length() { return Math.sqrt(this.lengthSq()); }
    normalize() { return this.divideScalar(this.length() || 1); }
    distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
    lerp(v, a) { this.x += (v.x - this.x) * a; this.y += (v.y - this.y) * a; this.z += (v.z - this.z) * a; return this; }
    cross(v) { return this.crossVectors(this, v); }
    crossVectors(a, b) { const x = a.y * b.z - a.z * b.y, y = a.z * b.x - a.x * b.z, z = a.x * b.y - a.y * b.x; return this.set(x, y, z); }
    applyMatrix4(m) { const e = m.elements, x = this.x, y = this.y, z = this.z, w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]); this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; return this; }
    applyQuaternion(q) { const x = this.x, y = this.y, z = this.z, qx = q.x, qy = q.y, qz = q.z, qw = q.w; const ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z; this.x = ix * qw + iw * -qx + iy * -qz - iz * -qy; this.y = iy * qw + iw * -qy + iz * -qx - ix * -qz; this.z = iz * qw + iw * -qz + ix * -qy - iy * -qx; return this; }
    setFromMatrixPosition(m) { const e = m.elements; return this.set(e[12], e[13], e[14]); }
    toArray() { return [this.x, this.y, this.z]; }
  }
  Vector3.prototype.isVector3 = true;
  T.Vector3 = Vector3;

  class Color {
    constructor(c) { this.r = 1; this.g = 1; this.b = 1; if (c !== undefined) this.set(c); }
    set(c) { if (c && c.isColor) return this.copy(c); if (typeof c === "number") return this.setHex(c); if (typeof c === "string") { if (c[0] === "#") return this.setHex(parseInt(c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1, 7), 16)); } return this; }
    setHex(h) { this.r = (h >> 16 & 255) / 255; this.g = (h >> 8 & 255) / 255; this.b = (h & 255) / 255; return this; }
    setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }
    getHex() { return (Math.round(clamp(this.r, 0, 1) * 255) << 16) ^ (Math.round(clamp(this.g, 0, 1) * 255) << 8) ^ Math.round(clamp(this.b, 0, 1) * 255); }
    copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
    clone() { return new Color().copy(this); }
    multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; }
    lerp(c, a) { this.r += (c.r - this.r) * a; this.g += (c.g - this.g) * a; this.b += (c.b - this.b) * a; return this; }
  }
  Color.prototype.isColor = true;
  T.Color = Color;

  /* 3x3 row-major helpers */
  const axisR = (ax, a) => { const c = Math.cos(a), s = Math.sin(a); return ax === 0 ? [1, 0, 0, 0, c, -s, 0, s, c] : ax === 1 ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const mul3 = (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };
  const AXI = { X: 0, Y: 1, Z: 2 };
  const eulerR = e => { const o = e.order || "XYZ", ang = [e.x, e.y, e.z]; let R = axisR(AXI[o[0]], ang[AXI[o[0]]]); R = mul3(R, axisR(AXI[o[1]], ang[AXI[o[1]]])); return mul3(R, axisR(AXI[o[2]], ang[AXI[o[2]]])); };

  class Euler {
    constructor(x = 0, y = 0, z = 0, o = "XYZ") { this.x = x; this.y = y; this.z = z; this.order = o; }
    set(x, y, z, o) { this.x = x; this.y = y; this.z = z; if (o) this.order = o; return this; }
    copy(e) { this.x = e.x; this.y = e.y; this.z = e.z; this.order = e.order || this.order; return this; }
    setFromRotationMatrix(m, order) {
      const te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10], o = order || this.order, e = 0.9999999;
      let x = 0, y = 0, z = 0;
      if (o === "XYZ") { y = Math.asin(clamp(m13, -1, 1)); if (Math.abs(m13) < e) { x = Math.atan2(-m23, m33); z = Math.atan2(-m12, m11); } else { x = Math.atan2(m32, m22); z = 0; } }
      else if (o === "YXZ") { x = Math.asin(-clamp(m23, -1, 1)); if (Math.abs(m23) < e) { y = Math.atan2(m13, m33); z = Math.atan2(m21, m22); } else { y = Math.atan2(-m31, m11); z = 0; } }
      else if (o === "ZXY") { x = Math.asin(clamp(m32, -1, 1)); if (Math.abs(m32) < e) { y = Math.atan2(-m31, m33); z = Math.atan2(-m12, m22); } else { y = 0; z = Math.atan2(m21, m11); } }
      else if (o === "ZYX") { y = Math.asin(-clamp(m31, -1, 1)); if (Math.abs(m31) < e) { x = Math.atan2(m32, m33); z = Math.atan2(m21, m11); } else { x = 0; z = Math.atan2(-m12, m22); } }
      else if (o === "YZX") { z = Math.asin(clamp(m21, -1, 1)); if (Math.abs(m21) < e) { x = Math.atan2(-m23, m22); y = Math.atan2(-m31, m11); } else { x = 0; y = Math.atan2(m13, m33); } }
      else { z = Math.asin(-clamp(m12, -1, 1)); if (Math.abs(m12) < e) { x = Math.atan2(m32, m22); y = Math.atan2(m13, m11); } else { x = Math.atan2(-m23, m33); y = 0; } }
      this.x = x; this.y = y; this.z = z; this.order = o; return this;
    }
  }
  T.Euler = Euler;

  class Quaternion {
    constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
    copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; }
    clone() { return new Quaternion(this.x, this.y, this.z, this.w); }
    setFromRotationMatrix(m) {
      const te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10], tr = m11 + m22 + m33;
      if (tr > 0) { const s = .5 / Math.sqrt(tr + 1); this.w = .25 / s; this.x = (m32 - m23) * s; this.y = (m13 - m31) * s; this.z = (m21 - m12) * s; }
      else if (m11 > m22 && m11 > m33) { const s = 2 * Math.sqrt(1 + m11 - m22 - m33); this.w = (m32 - m23) / s; this.x = .25 * s; this.y = (m12 + m21) / s; this.z = (m13 + m31) / s; }
      else if (m22 > m33) { const s = 2 * Math.sqrt(1 + m22 - m11 - m33); this.w = (m13 - m31) / s; this.x = (m12 + m21) / s; this.y = .25 * s; this.z = (m23 + m32) / s; }
      else { const s = 2 * Math.sqrt(1 + m33 - m11 - m22); this.w = (m21 - m12) / s; this.x = (m13 + m31) / s; this.y = (m23 + m32) / s; this.z = .25 * s; }
      return this;
    }
    setFromEuler(e) { const m = new Matrix4(); m.makeRotationFromEuler(e); return this.setFromRotationMatrix(m); }
  }
  T.Quaternion = Quaternion;

  const inv4 = e => { /* Gauss-Jordan 4x4 inverse on a column-major array */
    const a = [[], [], [], []]; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) a[r][c] = e[c * 4 + r];
    const b = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
    for (let i = 0; i < 4; i++) { let p = i; for (let r = i + 1; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; [b[i], b[p]] = [b[p], b[i]]; const d = a[i][i] || 1e-12; for (let c = 0; c < 4; c++) { a[i][c] /= d; b[i][c] /= d; } for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; if (f) for (let c = 0; c < 4; c++) { a[r][c] -= f * a[i][c]; b[r][c] -= f * b[i][c]; } } }
    const o = new Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = b[r][c]; return o;
  };
  const mulM = (a, b, o) => { o = o || new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };

  class Matrix4 {
    constructor() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
    identity() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; return this; }
    set(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44) { const te = this.elements; te[0] = n11; te[4] = n12; te[8] = n13; te[12] = n14; te[1] = n21; te[5] = n22; te[9] = n23; te[13] = n24; te[2] = n31; te[6] = n32; te[10] = n33; te[14] = n34; te[3] = n41; te[7] = n42; te[11] = n43; te[15] = n44; return this; }
    copy(m) { this.elements = m.elements.slice(); return this; }
    clone() { return new Matrix4().copy(this); }
    multiplyMatrices(a, b) { this.elements = mulM(a.elements, b.elements); return this; }
    multiply(m) { return this.multiplyMatrices(this, m); }
    premultiply(m) { return this.multiplyMatrices(m, this); }
    makeTranslation(x, y, z) { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; return this; }
    makeScale(x, y, z) { this.elements = [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; return this; }
    makeRotationX(a) { return this._r(axisR(0, a)); } makeRotationY(a) { return this._r(axisR(1, a)); } makeRotationZ(a) { return this._r(axisR(2, a)); }
    makeRotationFromEuler(e) { return this._r(eulerR(e)); }
    _r(R) { this.elements = [R[0], R[3], R[6], 0, R[1], R[4], R[7], 0, R[2], R[5], R[8], 0, 0, 0, 0, 1]; return this; }
    makeRotationFromQuaternion(q) { return this.compose(new Vector3(), q, new Vector3(1, 1, 1)); }
    compose(p, q, s) {
      const x = q.x, y = q.y, z = q.z, w = q.w, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
      this.elements = [(1 - (yy + zz)) * s.x, (xy + wz) * s.x, (xz - wy) * s.x, 0, (xy - wz) * s.y, (1 - (xx + zz)) * s.y, (yz + wx) * s.y, 0, (xz + wy) * s.z, (yz - wx) * s.z, (1 - (xx + yy)) * s.z, 0, p.x, p.y, p.z, 1]; return this;
    }
    setPosition(x, y, z) { this.elements[12] = x; this.elements[13] = y; this.elements[14] = z; return this; }
    invert() { this.elements = inv4(this.elements); return this; }
    lookAt(eye, target, up) {
      let zx = eye.x - target.x, zy = eye.y - target.y, zz = eye.z - target.z, zl = Math.hypot(zx, zy, zz); if (!zl) { zz = 1; zl = 1; } zx /= zl; zy /= zl; zz /= zl;
      let xx = up.y * zz - up.z * zy, xy = up.z * zx - up.x * zz, xz = up.x * zy - up.y * zx, xl = Math.hypot(xx, xy, xz);
      if (!xl) { if (Math.abs(up.z) === 1) zx += .0001; else zz += .0001; zl = Math.hypot(zx, zy, zz); zx /= zl; zy /= zl; zz /= zl; xx = up.y * zz - up.z * zy; xy = up.z * zx - up.x * zz; xz = up.x * zy - up.y * zx; xl = Math.hypot(xx, xy, xz); }
      xx /= xl; xy /= xl; xz /= xl; const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx, te = this.elements;
      te[0] = xx; te[4] = yx; te[8] = zx; te[1] = xy; te[5] = yy; te[9] = zy; te[2] = xz; te[6] = yz; te[10] = zz; return this;
    }
  }
  T.Matrix4 = Matrix4;

  /* ------------------------------------------------------------ scene graph */
  class Object3D {
    constructor() {
      this.id = uid++; this.name = ""; this.type = "Object3D";
      this.position = new Vector3(); this.rotation = new Euler(); this.scale = new Vector3(1, 1, 1); this.quaternion = new Quaternion(); this.up = new Vector3(0, 1, 0);
      this.matrix = new Matrix4(); this.matrixWorld = new Matrix4();
      this.children = []; this.parent = null; this.visible = true; this.castShadow = false; this.receiveShadow = false;
      this.frustumCulled = true; this.renderOrder = 0; this.userData = {};
    }
    add(...os) { for (const o of os) { if (o.parent) o.parent.remove(o); o.parent = this; this.children.push(o); } return this; }
    remove(...os) { for (const o of os) { const i = this.children.indexOf(o); if (i >= 0) { this.children.splice(i, 1); o.parent = null; } } return this; }
    clear() { for (const c of this.children) c.parent = null; this.children.length = 0; return this; }
    traverse(f) { f(this); for (const c of this.children.slice()) c.traverse(f); }
    rotateX(a) { this.rotation.x += a; return this; } rotateY(a) { this.rotation.y += a; return this; } rotateZ(a) { this.rotation.z += a; return this; }
    updateMatrix() {
      const p = this.position, s = this.scale, R = eulerR(this.rotation), te = this.matrix.elements;
      te[0] = R[0] * s.x; te[1] = R[3] * s.x; te[2] = R[6] * s.x; te[3] = 0; te[4] = R[1] * s.y; te[5] = R[4] * s.y; te[6] = R[7] * s.y; te[7] = 0; te[8] = R[2] * s.z; te[9] = R[5] * s.z; te[10] = R[8] * s.z; te[11] = 0; te[12] = p.x; te[13] = p.y; te[14] = p.z; te[15] = 1;
    }
    updateMatrixWorld() { this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); for (const c of this.children) c.updateMatrixWorld(); }
    updateWorldMatrix(parents) { if (parents && this.parent) this.parent.updateWorldMatrix(true); this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); }
    getWorldPosition(v) { this.updateWorldMatrix(true); return v.setFromMatrixPosition(this.matrixWorld); }
    getWorldDirection(v) { this.updateWorldMatrix(true); const e = this.matrixWorld.elements, s = this.isCamera ? -1 : 1; return v.set(e[8] * s, e[9] * s, e[10] * s).normalize(); }
    localToWorld(v) { this.updateWorldMatrix(true); return v.applyMatrix4(this.matrixWorld); }
    worldToLocal(v) { this.updateWorldMatrix(true); return v.applyMatrix4(new Matrix4().copy(this.matrixWorld).invert()); }
    lookAt(x, y, z) {
      const tg = x && x.x !== undefined ? x : new Vector3(x, y, z); this._look = [tg.x, tg.y, tg.z];
      this.updateWorldMatrix(true); const pos = new Vector3().setFromMatrixPosition(this.matrixWorld), m = new Matrix4();
      if (this.isCamera || this.isLight) m.lookAt(pos, tg, this.up); else m.lookAt(tg, pos, this.up);
      if (this.parent) { this.parent.updateWorldMatrix(true); const pe = this.parent.matrixWorld.elements.slice(); pe[12] = pe[13] = pe[14] = 0; const sx = Math.hypot(pe[0], pe[1], pe[2]) || 1, sy = Math.hypot(pe[4], pe[5], pe[6]) || 1, sz = Math.hypot(pe[8], pe[9], pe[10]) || 1; for (let i = 0; i < 3; i++) { pe[i] /= sx; pe[4 + i] /= sy; pe[8 + i] /= sz; } m.elements = mulM(inv4(pe), m.elements); }
      this.rotation.setFromRotationMatrix(m, this.rotation.order);
    }
    clone(rec = true) {
      const o = new this.constructor(this.geometry, this.material);
      o.position.copy(this.position); o.rotation.copy(this.rotation); o.scale.copy(this.scale); o.visible = this.visible; o.castShadow = this.castShadow;
      o.name = this.name; o.renderOrder = this.renderOrder; o.userData = Object.assign({}, this.userData);
      if (rec) for (const c of this.children) o.add(c.clone(true));
      return o;
    }
  }
  T.Object3D = Object3D;
  class Group extends Object3D { constructor() { super(); this.type = "Group"; } }
  T.Group = Group;
  class Scene extends Object3D { constructor() { super(); this.type = "Scene"; this.fog = null; this.background = null; } }
  T.Scene = Scene;
  class Mesh extends Object3D { constructor(g, m) { super(); this.type = "Mesh"; this.geometry = g; this.material = m; this.isMesh = true; } }
  T.Mesh = Mesh;
  class InstancedMesh extends Mesh {
    constructor(g, m, n) { super(g, m); this.type = "InstancedMesh"; this.isInstancedMesh = true; this.count = n; this.instanceMatrix = { array: new Float32Array(n * 16), count: n, needsUpdate: false }; this.instanceColor = null; }
    setMatrixAt(i, m) { this.instanceMatrix.array.set(m.elements, i * 16); }
    getMatrixAt(i, m) { m.elements = Array.from(this.instanceMatrix.array.subarray(i * 16, i * 16 + 16)); }
    setColorAt(i, c) { if (!this.instanceColor) this.instanceColor = { array: new Float32Array(this.instanceMatrix.count * 3), needsUpdate: false }; this.instanceColor.array.set([c.r, c.g, c.b], i * 3); }
    clone() { return new InstancedMesh(this.geometry, this.material, this.instanceMatrix.count); }
  }
  T.InstancedMesh = InstancedMesh;
  class Sprite extends Object3D { constructor(m) { super(); this.type = "Sprite"; this.isSprite = true; this.material = m; } }
  T.Sprite = Sprite;
  class LineSegments extends Object3D { constructor(g, m) { super(); this.type = "LineSegments"; this.geometry = g; this.material = m; } }
  T.LineSegments = LineSegments;
  class Points extends Object3D { constructor(g, m) { super(); this.type = "Points"; this.geometry = g; this.material = m; } }
  T.Points = Points;

  class PerspectiveCamera extends Object3D {
    constructor(fov = 50, aspect = 1, near = .1, far = 2000) { super(); this.type = "PerspectiveCamera"; this.isCamera = true; this.fov = fov; this.aspect = aspect; this.near = near; this.far = far; }
    updateProjectionMatrix() {}
  }
  T.PerspectiveCamera = PerspectiveCamera;
  class Fog { constructor(c, n, f) { this.color = new Color(c); this.near = n; this.far = f; } }
  T.Fog = Fog;

  /* ------------------------------------------------------------ geometry */
  class BufferAttribute { constructor(a, n) { this.array = a; this.itemSize = n; this.count = a.length / n; this.needsUpdate = false; } }
  T.BufferAttribute = BufferAttribute;
  T.Float32BufferAttribute = class extends BufferAttribute { constructor(a, n) { super(a instanceof Float32Array ? a : new Float32Array(a), n); } };
  T.InstancedBufferAttribute = BufferAttribute;
  class BufferGeometry {
    constructor() { this.attributes = {}; this.index = null; this.groups = []; this.type = "BufferGeometry"; this.id = uid++; }
    setAttribute(n, a) { this.attributes[n] = a; return this; }
    getAttribute(n) { return this.attributes[n]; }
    setIndex(a) { this.index = a.array ? a : { array: Uint32Array.from(a) }; return this; }
    addGroup(start, count, materialIndex) { this.groups.push({ start, count, materialIndex }); }
    dispose() {}
    computeBoundingSphere() {} computeBoundingBox() {}
    applyMatrix4(m) { const p = this.attributes.position.array, v = new Vector3(); for (let i = 0; i < p.length; i += 3) { v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(m); p[i] = v.x; p[i + 1] = v.y; p[i + 2] = v.z; } const n = this.attributes.normal; if (n) { const e = m.elements.slice(); e[12] = e[13] = e[14] = 0; const mm = new Matrix4(); mm.elements = e; const a = n.array; for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(mm).normalize(); a[i] = v.x; a[i + 1] = v.y; a[i + 2] = v.z; } } return this; }
    translate(x, y, z) { return this.applyMatrix4(new Matrix4().makeTranslation(x, y, z)); }
    scale(x, y, z) { return this.applyMatrix4(new Matrix4().makeScale(x, y, z)); }
    rotateX(a) { return this.applyMatrix4(new Matrix4().makeRotationX(a)); } rotateY(a) { return this.applyMatrix4(new Matrix4().makeRotationY(a)); } rotateZ(a) { return this.applyMatrix4(new Matrix4().makeRotationZ(a)); }
    computeVertexNormals() {
      const p = this.attributes.position.array, idx = this.index ? this.index.array : null, n = new Float32Array(p.length), nt = idx ? idx.length / 3 : p.length / 9;
      for (let t = 0; t < nt; t++) { const i0 = idx ? idx[t * 3] : t * 3, i1 = idx ? idx[t * 3 + 1] : t * 3 + 1, i2 = idx ? idx[t * 3 + 2] : t * 3 + 2; const ax = p[i1 * 3] - p[i0 * 3], ay = p[i1 * 3 + 1] - p[i0 * 3 + 1], az = p[i1 * 3 + 2] - p[i0 * 3 + 2], bx = p[i2 * 3] - p[i0 * 3], by = p[i2 * 3 + 1] - p[i0 * 3 + 1], bz = p[i2 * 3 + 2] - p[i0 * 3 + 2], cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx; for (const i of [i0, i1, i2]) { n[i * 3] += cx; n[i * 3 + 1] += cy; n[i * 3 + 2] += cz; } }
      for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
      this.attributes.normal = new T.Float32BufferAttribute(n, 3);
    }
    clone() { const g = new BufferGeometry(); for (const k in this.attributes) g.attributes[k] = new T.Float32BufferAttribute(this.attributes[k].array.slice(), this.attributes[k].itemSize); if (this.index) g.index = { array: this.index.array.slice() }; g.groups = this.groups.map(x => Object.assign({}, x)); return g; }
  }
  T.BufferGeometry = BufferGeometry;
  const fillGeo = (g, P, N, U, I) => { g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };

  class BoxGeometry extends BufferGeometry {
    constructor(width = 1, height = 1, depth = 1, widthSegments = 1, heightSegments = 1, depthSegments = 1) {
      super(); this.type = "BoxGeometry"; this.parameters = { width, height, depth, widthSegments, heightSegments, depthSegments };
      const indices = [], vertices = [], normals = [], uvs = []; let numberOfVertices = 0, groupStart = 0; const self = this;
      function buildPlane(u, v, w, udir, vdir, width, height, depth, gridX, gridY, materialIndex) {
        const segW = width / gridX, segH = height / gridY, wH = width / 2, hH = height / 2, dH = depth / 2, gridX1 = gridX + 1, gridY1 = gridY + 1; let vc = 0, gc = 0; const vec = [0, 0, 0];
        for (let iy = 0; iy < gridY1; iy++) { const y = iy * segH - hH; for (let ix = 0; ix < gridX1; ix++) { const x = ix * segW - wH; vec[u] = x * udir; vec[v] = y * vdir; vec[w] = dH; vertices.push(vec[0], vec[1], vec[2]); vec[u] = 0; vec[v] = 0; vec[w] = depth > 0 ? 1 : -1; normals.push(vec[0], vec[1], vec[2]); uvs.push(ix / gridX, 1 - iy / gridY); vc++; } }
        for (let iy = 0; iy < gridY; iy++) for (let ix = 0; ix < gridX; ix++) { const a = numberOfVertices + ix + gridX1 * iy, b = numberOfVertices + ix + gridX1 * (iy + 1), c = numberOfVertices + (ix + 1) + gridX1 * (iy + 1), d = numberOfVertices + (ix + 1) + gridX1 * iy; indices.push(a, b, d, b, c, d); gc += 6; }
        self.addGroup(groupStart, gc, materialIndex); groupStart += gc; numberOfVertices += vc;
      }
      buildPlane(2, 1, 0, -1, -1, depth, height, width, depthSegments, heightSegments, 0);
      buildPlane(2, 1, 0, 1, -1, depth, height, -width, depthSegments, heightSegments, 1);
      buildPlane(0, 2, 1, 1, 1, width, depth, height, widthSegments, depthSegments, 2);
      buildPlane(0, 2, 1, 1, -1, width, depth, -height, widthSegments, depthSegments, 3);
      buildPlane(0, 1, 2, 1, -1, width, height, depth, widthSegments, heightSegments, 4);
      buildPlane(0, 1, 2, -1, -1, width, height, -depth, widthSegments, heightSegments, 5);
      fillGeo(this, vertices, normals, uvs, indices);
    }
  }
  T.BoxGeometry = BoxGeometry;
  class PlaneGeometry extends BufferGeometry {
    constructor(width = 1, height = 1, gridX = 1, gridY = 1) {
      super(); this.type = "PlaneGeometry"; const P = [], N = [], U = [], I = [], wH = width / 2, hH = height / 2, sw = width / gridX, sh = height / gridY, g1 = gridX + 1;
      for (let iy = 0; iy <= gridY; iy++) for (let ix = 0; ix <= gridX; ix++) { P.push(ix * sw - wH, -(iy * sh - hH), 0); N.push(0, 0, 1); U.push(ix / gridX, 1 - iy / gridY); }
      for (let iy = 0; iy < gridY; iy++) for (let ix = 0; ix < gridX; ix++) { const a = ix + g1 * iy, b = ix + g1 * (iy + 1), c = ix + 1 + g1 * (iy + 1), d = ix + 1 + g1 * iy; I.push(a, b, d, b, c, d); }
      fillGeo(this, P, N, U, I);
    }
  }
  T.PlaneGeometry = PlaneGeometry;
  class CircleGeometry extends BufferGeometry {
    constructor(radius = 1, segments = 8, ts = 0, tl = Math.PI * 2) {
      super(); this.type = "CircleGeometry"; segments = Math.max(3, segments); const P = [0, 0, 0], N = [0, 0, 1], U = [.5, .5], I = [];
      for (let s = 0, i = 3; s <= segments; s++, i += 3) { const a = ts + s / segments * tl, c = Math.cos(a), sn = Math.sin(a); P.push(radius * c, radius * sn, 0); N.push(0, 0, 1); U.push((c + 1) / 2, (sn + 1) / 2); }
      for (let i = 1; i <= segments; i++) I.push(i, i + 1, 0);
      fillGeo(this, P, N, U, I);
    }
  }
  T.CircleGeometry = CircleGeometry;
  class RingGeometry extends BufferGeometry {
    constructor(inner = .5, outer = 1, thetaSeg = 8, phiSeg = 1, ts = 0, tl = Math.PI * 2) {
      super(); this.type = "RingGeometry"; thetaSeg = Math.max(3, thetaSeg); phiSeg = Math.max(1, phiSeg); const P = [], N = [], U = [], I = []; let radius = inner; const step = (outer - inner) / phiSeg;
      for (let j = 0; j <= phiSeg; j++) { for (let i = 0; i <= thetaSeg; i++) { const a = ts + i / thetaSeg * tl, x = radius * Math.cos(a), y = radius * Math.sin(a); P.push(x, y, 0); N.push(0, 0, 1); U.push((x / outer + 1) / 2, (y / outer + 1) / 2); } radius += step; }
      for (let j = 0; j < phiSeg; j++) { const lv = j * (thetaSeg + 1); for (let i = 0; i < thetaSeg; i++) { const s = i + lv, a = s, b = s + thetaSeg + 1, c = s + thetaSeg + 2, d = s + 1; I.push(a, b, d, b, c, d); } }
      fillGeo(this, P, N, U, I);
    }
  }
  T.RingGeometry = RingGeometry;
  class SphereGeometry extends BufferGeometry {
    constructor(radius = 1, ws = 8, hs = 6) {
      super(); this.type = "SphereGeometry"; ws = Math.max(3, ws | 0); hs = Math.max(2, hs | 0); const P = [], N = [], U = [], I = [], grid = []; let ix, iy, index = 0;
      for (iy = 0; iy <= hs; iy++) { const row = [], v = iy / hs; for (ix = 0; ix <= ws; ix++) { const u = ix / ws, x = -radius * Math.cos(u * Math.PI * 2) * Math.sin(v * Math.PI), y = radius * Math.cos(v * Math.PI), z = radius * Math.sin(u * Math.PI * 2) * Math.sin(v * Math.PI); P.push(x, y, z); const l = Math.hypot(x, y, z) || 1; N.push(x / l, y / l, z / l); U.push(u, 1 - v); row.push(index++); } grid.push(row); }
      for (iy = 0; iy < hs; iy++) for (ix = 0; ix < ws; ix++) { const a = grid[iy][ix + 1], b = grid[iy][ix], c = grid[iy + 1][ix], d = grid[iy + 1][ix + 1]; if (iy !== 0) I.push(a, b, d); if (iy !== hs - 1) I.push(b, c, d); }
      fillGeo(this, P, N, U, I);
    }
  }
  T.SphereGeometry = SphereGeometry;
  class CylinderGeometry extends BufferGeometry {
    constructor(rt = 1, rb = 1, h = 1, rs = 8, hs = 1, open = false) {
      super(); this.type = "CylinderGeometry"; rs = Math.max(3, rs | 0); const P = [], N = [], U = [], I = [], grid = []; let index = 0;
      for (let y = 0; y <= hs; y++) { const row = [], v = y / hs, r = v * (rb - rt) + rt; for (let x = 0; x <= rs; x++) { const u = x / rs, th = u * Math.PI * 2, s = Math.sin(th), c = Math.cos(th); P.push(r * s, -v * h + h / 2, r * c); N.push(s, 0, c); U.push(u, 1 - v); row.push(index++); } grid.push(row); }
      for (let x = 0; x < rs; x++) for (let y = 0; y < hs; y++) { const a = grid[y][x], b = grid[y + 1][x], c = grid[y + 1][x + 1], d = grid[y][x + 1]; I.push(a, b, d, b, c, d); }
      if (!open) for (const [r, yy, sg] of [[rt, h / 2, 1], [rb, -h / 2, -1]]) { if (r <= 0) continue; const c0 = index; P.push(0, yy, 0); N.push(0, sg, 0); U.push(.5, .5); index++; const f = index; for (let x = 0; x <= rs; x++) { const th = x / rs * Math.PI * 2; P.push(r * Math.sin(th), yy, r * Math.cos(th)); N.push(0, sg, 0); U.push(Math.cos(th) * .5 + .5, Math.sin(th) * .5 * sg + .5); index++; } for (let x = 0; x < rs; x++) { if (sg > 0) I.push(f + x, f + x + 1, c0); else I.push(f + x + 1, f + x, c0); } }
      fillGeo(this, P, N, U, I);
    }
  }
  T.CylinderGeometry = CylinderGeometry; T.ConeGeometry = class extends CylinderGeometry { constructor(r = 1, h = 1, rs = 8) { super(0, r, h, rs, 1); this.type = "ConeGeometry"; } };
  class OctahedronGeometry extends BufferGeometry {
    constructor(r = 1) { super(); this.type = "OctahedronGeometry"; const v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], f = [[0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 3], [1, 3, 4], [1, 4, 2]], P = [], N = [], U = [], I = []; let k = 0; for (const t of f) { const a = v[t[0]], b = v[t[1]], c = v[t[2]], nx = (a[0] + b[0] + c[0]) / 3, ny = (a[1] + b[1] + c[1]) / 3, nz = (a[2] + b[2] + c[2]) / 3, l = Math.hypot(nx, ny, nz); for (const q of [a, b, c]) { P.push(q[0] * r, q[1] * r, q[2] * r); N.push(nx / l, ny / l, nz / l); U.push(0, 0); I.push(k++); } } fillGeo(this, P, N, U, I); }
  }
  T.OctahedronGeometry = OctahedronGeometry;
  const stubGeo = name => class extends BufferGeometry { constructor(...a) { super(); this.type = name; this.parameters = a; this.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(9), 3)); } };
  for (const n of ["DodecahedronGeometry", "TetrahedronGeometry", "EdgesGeometry", "IcosahedronGeometry", "TorusGeometry"]) T[n] = stubGeo(n);

  /* ------------------------------------------------------------ materials / textures / lights */
  class Material {
    constructor(p = {}) {
      this.opacity = 1; this.transparent = false; this.depthWrite = true; this.depthTest = true; this.side = 0; this.blending = 1; this.visible = true; this.needsUpdate = false; this.fog = true; this.alphaTest = 0; this.vertexColors = false;
      this.color = new Color(0xffffff);
      for (const k in p) { if (k === "color") this.color = p.color && p.color.isColor ? p.color.clone() : new Color(p.color); else this[k] = p[k]; }
      this.id = uid++;
    }
    clone() { const m = new this.constructor(); Object.assign(m, this); m.color = this.color.clone(); if (this.emissive) m.emissive = this.emissive.clone(); m.id = uid++; return m; }
    dispose() {}
  }
  for (const n of ["MeshBasicMaterial", "LineBasicMaterial", "PointsMaterial"]) T[n] = class extends Material { constructor(p) { super(p); this.type = n; } };
  T.SpriteMaterial = class extends Material { constructor(p) { super(Object.assign({ transparent: true }, p)); this.type = "SpriteMaterial"; } };
  for (const n of ["MeshLambertMaterial", "MeshStandardMaterial", "MeshPhongMaterial"]) T[n] = class extends Material { constructor(p = {}) { super(p); this.type = n; this.emissive = new Color(p.emissive !== undefined ? p.emissive : 0); this.emissiveIntensity = p.emissiveIntensity === undefined ? 1 : p.emissiveIntensity; } };
  class Texture {
    constructor(img) { this.image = img; this._ver = 1; this.magFilter = 1006; this.minFilter = 1008; this.wrapS = this.wrapT = 1001; this.flipY = true; this.repeat = { x: 1, y: 1, set(x, y) { this.x = x; this.y = y; } }; this.offset = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } }; }
    set needsUpdate(v) { if (v) this._ver++; } get needsUpdate() { return false; }
    dispose() {}
  }
  T.Texture = Texture; T.CanvasTexture = class extends Texture { constructor(i) { super(i); this._ver = 1; } };
  const light = n => class extends Object3D {
    constructor(a, b, c) {
      super(); this.type = n; this.isLight = true; this.color = new Color(a); this.intensity = 1;
      if (n === "HemisphereLight") { this.groundColor = new Color(b); if (c !== undefined) this.intensity = c; } else if (b !== undefined) this.intensity = b;
      if (n === "DirectionalLight") this.target = new Object3D();
      this.shadow = { mapSize: { x: 512, y: 512, set(x, y) { this.x = x; this.y = y; } }, camera: { left: 0, right: 0, top: 0, bottom: 0, near: 0, far: 0, updateProjectionMatrix() {} }, bias: 0, map: null }; this.castShadow = false;
    }
  };
  for (const n of ["HemisphereLight", "DirectionalLight", "AmbientLight", "PointLight"]) T[n] = light(n);

  class WebGLRenderer {
    constructor(o) { if (window.__nogl || (window.__noaa && o && o.antialias)) throw new Error(window.__nogl ? "Error creating WebGL context." : "Error creating WebGL context with your selected attributes."); window.__rOpts = o; this.domElement = document.createElement("canvas"); this.shadowMap = { enabled: false, type: 0 }; this.info = { render: { calls: 0 } }; this.frames = 0; this._pr = 1; this.outputEncoding = 3000; this.autoClear = true; }
    setPixelRatio(r) { this._pr = r; } getPixelRatio() { return this._pr; } setSize() {} setClearColor() {} clearDepth() {} clear() {} render(scene) { this.frames++; let n = 0; const walk = o => { if (o.visible === false) return; if (o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position) { const g = o.geometry; n += g.index ? g.index.array.length / 3 : g.attributes.position.array.length / 9; } for (const c of o.children || []) walk(c); }; if (scene) walk(scene); this.info.render.triangles = n; /* like real three: autoReset zeroes the counters at every render() call */ }
  }
  T.WebGLRenderer = WebGLRenderer;
  class Clock { constructor() { this.elapsedTime = 0; } getDelta() { const d = window.__dt || 1 / 60; this.elapsedTime += d; return d; } }
  T.Clock = Clock;
  T.MathUtils = { clamp, lerp: (a, b, t) => a + (b - a) * t, degToRad: d => d * Math.PI / 180 };

  /* ------------------------------------------------------------ software rasterizer */
  const SOFT = {};
  const texInfo = t => {
    if (!t || !t.image || !t.image.getContext) return null;
    let c = t._c; const im = t.image;
    if (!c || c.v !== t._ver || c.w !== im.width || c.h !== im.height) { const d = im.getContext("2d").getImageData(0, 0, im.width, im.height); c = t._c = { w: im.width, h: im.height, d: d.data, v: t._ver, rep: t.wrapS === 1000, repT: t.wrapT === 1000, rx: t.repeat.x, ry: t.repeat.y, ox: t.offset.x, oy: t.offset.y }; }
    return c;
  };
  SOFT.render = function (scene, cam, W, H, o) {
    o = o || {};
    const ss = o.ss || 1, w = Math.round(W * ss), h = Math.round(H * ss);
    scene.updateMatrixWorld(); cam.updateMatrixWorld();
    const V = inv4(cam.matrixWorld.elements), tanH = Math.tan((cam.fov || 75) * Math.PI / 360), fy = 1 / tanH, fx = fy / (w / h), near = cam.near || .05, cull = o.cull || 140;
    const col = o._buf ? o._buf.col : new Float32Array(w * h * 3), zb = o._buf ? o._buf.zb : new Float32Array(w * h);
    const bg = o.bg || (scene.background && scene.background.isColor ? [scene.background.r, scene.background.g, scene.background.b] : [.43, .6, .78]);
    if (!o._buf) for (let i = 0; i < w * h; i++) { col[i * 3] = bg[0]; col[i * 3 + 1] = bg[1]; col[i * 3 + 2] = bg[2]; } else if (o._clearDepth) zb.fill(0);
    const fog = scene.fog, fc = fog ? [fog.color.r, fog.color.g, fog.color.b] : null;
    const Ls = { amb: [], hemi: [], dir: [] };
    scene.traverse(l => { if (l.type === "AmbientLight") Ls.amb.push(l); else if (l.type === "HemisphereLight") Ls.hemi.push(l); else if (l.type === "DirectionalLight") { l.updateWorldMatrix(true); const p = new Vector3().setFromMatrixPosition(l.matrixWorld); l.target.updateWorldMatrix(true); const q = new Vector3().setFromMatrixPosition(l.target.matrixWorld); const d = p.sub(q).normalize(); l._d = [d.x, d.y, d.z]; Ls.dir.push(l); } });
    const lit = (nx, ny, nz, out) => {
      let r = 0, g = 0, b = 0;
      for (const a of Ls.amb) { r += a.color.r * a.intensity; g += a.color.g * a.intensity; b += a.color.b * a.intensity; }
      for (const hm of Ls.hemi) { const k = .5 * ny + .5, gc = hm.groundColor; r += (gc.r + (hm.color.r - gc.r) * k) * hm.intensity; g += (gc.g + (hm.color.g - gc.g) * k) * hm.intensity; b += (gc.b + (hm.color.b - gc.b) * k) * hm.intensity; }
      for (const d of Ls.dir) { const dl = Math.max(0, nx * d._d[0] + ny * d._d[1] + nz * d._d[2]) * d.intensity; r += d.color.r * dl; g += d.color.g * dl; b += d.color.b * dl; }
      out[0] = r; out[1] = g; out[2] = b;
    };
    /* ---- triangle fill ---- */
    const fill = (a, b, c, m, lr, lg, lb) => {
      const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), maxX = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0]))), minY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), maxY = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (!area) return; const ia = 1 / area, tex = m.tex, bc = m.base, em = m.em;
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const px = x + .5, py = y + .5, w0 = ((b[0] - px) * (c[1] - py) - (c[0] - px) * (b[1] - py)) * ia, w1 = ((c[0] - px) * (a[1] - py) - (a[0] - px) * (c[1] - py)) * ia, w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const iw = w0 * a[2] + w1 * b[2] + w2 * c[2], id = y * w + x; if (m.dt && iw <= zb[id]) continue;
        let r = bc[0], g = bc[1], bl = bc[2], al = m.op;
        if (tex) { let u = (w0 * a[3] + w1 * b[3] + w2 * c[3]) / iw, v = (w0 * a[4] + w1 * b[4] + w2 * c[4]) / iw; u = u * tex.rx + tex.ox; v = v * tex.ry + tex.oy; u = tex.rep ? u - Math.floor(u) : clamp(u, 0, 1); v = tex.repT ? v - Math.floor(v) : clamp(v, 0, 1); const tx = Math.min(tex.w - 1, Math.floor(u * tex.w)), ty = Math.min(tex.h - 1, Math.floor((1 - v) * tex.h)), q = (ty * tex.w + tx) * 4, d = tex.d; r *= d[q] / 255; g *= d[q + 1] / 255; bl *= d[q + 2] / 255; if (m.ua) al *= d[q + 3] / 255; }
        if (m.vc) { r *= (w0 * a[5] + w1 * b[5] + w2 * c[5]) / iw; g *= (w0 * a[6] + w1 * b[6] + w2 * c[6]) / iw; bl *= (w0 * a[7] + w1 * b[7] + w2 * c[7]) / iw; }
        r = r * lr + em[0]; g = g * lg + em[1]; bl = bl * lb + em[2];
        if (m.at && al < m.at) continue; if (al <= .004) continue;
        if (fc && m.fog) { const f = clamp(((1 / iw) - fog.near) / (fog.far - fog.near), 0, 1); r += (fc[0] - r) * f; g += (fc[1] - g) * f; bl += (fc[2] - bl) * f; }
        const k = id * 3;
        if (m.add) { col[k] += r * al; col[k + 1] += g * al; col[k + 2] += bl * al; } else if (al < .999) { col[k] += (r - col[k]) * al; col[k + 1] += (g - col[k + 1]) * al; col[k + 2] += (bl - col[k + 2]) * al; } else { col[k] = r; col[k + 1] = g; col[k + 2] = bl; }
        if (m.dw) zb[id] = iw;
      }
    };
    const near_ = -near, tmpL = [0, 0, 0];
    const tri = (A, B, C, m, side, nw) => { /* A,B,C: [x,y,z,u,v,r,g,b] in view space; nw: world normal of the face */
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, dd = nx * A[0] + ny * A[1] + nz * A[2], front = dd < 0;
      if (side === 0 && !front) return; if (side === 1 && front) return;
      let lr = 1, lg = 1, lb = 1;
      if (m.lit) { const s = (side === 2 && !front) ? -1 : 1; lit(nw[0] * s, nw[1] * s, nw[2] * s, tmpL); lr = tmpL[0]; lg = tmpL[1]; lb = tmpL[2]; }
      let poly = [A, B, C];
      if (A[2] > near_ || B[2] > near_ || C[2] > near_) { const out = []; for (let i = 0; i < 3; i++) { const p = poly[i], q = poly[(i + 1) % 3], pin = p[2] <= near_, qin = q[2] <= near_; if (pin) out.push(p); if (pin !== qin) { const t = (near_ - p[2]) / (q[2] - p[2]), r = new Array(8); for (let k = 0; k < 8; k++) r[k] = p[k] + (q[k] - p[k]) * t; r[2] = near_; out.push(r); } } if (out.length < 3) return; poly = out; }
      const sp = poly.map(p => { const iw = 1 / -p[2]; return [(p[0] * fx * iw * .5 + .5) * w, (.5 - p[1] * fy * iw * .5) * h, iw, p[3] * iw, p[4] * iw, p[5] * iw, p[6] * iw, p[7] * iw]; });
      for (let i = 1; i < sp.length - 1; i++) fill(sp[0], sp[i], sp[i + 1], m, lr, lg, lb);
    };
    const matInfo = (mat, inst) => {
      const tex = texInfo(mat.map), lit_ = mat.type === "MeshLambertMaterial" || mat.type === "MeshStandardMaterial" || mat.type === "MeshPhongMaterial", base = [mat.color.r, mat.color.g, mat.color.b];
      if (inst) { base[0] *= inst[0]; base[1] *= inst[1]; base[2] *= inst[2]; }
      const e = mat.emissive ? [mat.emissive.r * (mat.emissiveIntensity || 1), mat.emissive.g * (mat.emissiveIntensity || 1), mat.emissive.b * (mat.emissiveIntensity || 1)] : [0, 0, 0];
      const tr = !!mat.transparent;
      return { tex, lit: lit_, base, em: e, op: tr ? mat.opacity : 1, ua: tr || mat.alphaTest > 0, at: mat.alphaTest || 0, vc: !!mat.vertexColors, fog: mat.fog !== false, add: mat.blending === 2, dt: mat.depthTest !== false, dw: mat.depthWrite !== false, side: mat.side || 0, tr };
    };
    /* ---- collect draw items ---- */
    const items = [], vpos = new Vector3();
    const walk = (obj) => {
      if (!obj.visible) return;
      if ((obj.isMesh || obj.isSprite) && obj.material) { vpos.setFromMatrixPosition(obj.matrixWorld).applyMatrix4({ elements: V }); const mats = Array.isArray(obj.material) ? obj.material : [obj.material]; const tr = mats.some(m => m.transparent || m.blending === 2); items.push({ obj, z: vpos.z, tr, nodepth: mats.every(m => m.depthTest === false) }); }
      for (const c of obj.children) walk(c);
    };
    walk(scene);
    const drawSprite = (obj) => {
      const m = matInfo(obj.material), e = obj.matrixWorld.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]);
      const c = new Vector3(e[12], e[13], e[14]).applyMatrix4({ elements: V }); if (c.z > near_ - .01) return;
      const mk = (dx, dy, u, v) => [c.x + dx * sx, c.y + dy * sy, c.z, u, v, 1, 1, 1];
      const p = [mk(-.5, -.5, 0, 0), mk(.5, -.5, 1, 0), mk(.5, .5, 1, 1), mk(-.5, .5, 0, 1)];
      m.lit = false; m.ua = true; m.op = obj.material.opacity; m.base = [obj.material.color.r, obj.material.color.g, obj.material.color.b];
      tri(p[0], p[1], p[2], m, 2, [0, 0, 1]); tri(p[0], p[2], p[3], m, 2, [0, 0, 1]);
    };
    const drawMesh = (obj) => {
      const g = obj.geometry; if (!g || !g.attributes || !g.attributes.position) return;
      const pos = g.attributes.position.array, uvA = g.attributes.uv && g.attributes.uv.array, colA = g.attributes.color && g.attributes.color.array, idx = g.index ? g.index.array : null, ntri = idx ? idx.length / 3 : pos.length / 9;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material], groups = g.groups && g.groups.length ? g.groups : null;
      const inst = obj.isInstancedMesh ? obj : null, ninst = inst ? inst.count : 1, M = obj.matrixWorld.elements, A = [0, 0, 0, 0, 0, 1, 1, 1], B = [0, 0, 0, 0, 0, 1, 1, 1], C = [0, 0, 0, 0, 0, 1, 1, 1];
      const cache = new Map();
      for (let ii = 0; ii < ninst; ii++) {
        let Mi = M, ic = null;
        if (inst) { Mi = mulM(M, Array.from(inst.instanceMatrix.array.subarray(ii * 16, ii * 16 + 16))); if (inst.instanceColor) ic = [inst.instanceColor.array[ii * 3], inst.instanceColor.array[ii * 3 + 1], inst.instanceColor.array[ii * 3 + 2]];
          const cx = V[0] * Mi[12] + V[4] * Mi[13] + V[8] * Mi[14] + V[12], cy = V[1] * Mi[12] + V[5] * Mi[13] + V[9] * Mi[14] + V[13], cz = V[2] * Mi[12] + V[6] * Mi[13] + V[10] * Mi[14] + V[14];
          if (cz > 1.8 || -cz > cull) continue; const lim = -cz * tanH * (w / h) + 2.2, limy = -cz * tanH + 2.2; if (Math.abs(cx) > lim || Math.abs(cy) > limy) continue; }
        const MV = mulM(V, Mi);
        for (let t = 0; t < ntri; t++) {
          const i0 = idx ? idx[t * 3] : t * 3, i1 = idx ? idx[t * 3 + 1] : t * 3 + 1, i2 = idx ? idx[t * 3 + 2] : t * 3 + 2; let mi = 0;
          if (groups) { const q = t * 3; for (const gr of groups) if (q >= gr.start && q < gr.start + gr.count) { mi = gr.materialIndex; break; } }
          const mat = mats[mi] || mats[0]; if (mat.visible === false) continue;
          const key = mi + "|" + (ic ? ic.join(",") : ""); let m = cache.get(key); if (!m) { m = matInfo(mat, ic); cache.set(key, m); }
          let k = 0; for (const [i, out] of [[i0, A], [i1, B], [i2, C]]) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; out[0] = MV[0] * x + MV[4] * y + MV[8] * z + MV[12]; out[1] = MV[1] * x + MV[5] * y + MV[9] * z + MV[13]; out[2] = MV[2] * x + MV[6] * y + MV[10] * z + MV[14]; if (uvA) { out[3] = uvA[i * 2]; out[4] = uvA[i * 2 + 1]; } else { out[3] = out[4] = 0; } if (colA && m.vc) { out[5] = colA[i * 3]; out[6] = colA[i * 3 + 1]; out[7] = colA[i * 3 + 2]; } else { out[5] = out[6] = out[7] = 1; } k++; }
          if (A[2] > 5 && B[2] > 5 && C[2] > 5) continue;
          let nw = null; if (m.lit) { /* world normal from the model-space triangle */ const ax = pos[i1 * 3] - pos[i0 * 3], ay = pos[i1 * 3 + 1] - pos[i0 * 3 + 1], az = pos[i1 * 3 + 2] - pos[i0 * 3 + 2], bx = pos[i2 * 3] - pos[i0 * 3], by = pos[i2 * 3 + 1] - pos[i0 * 3 + 1], bz = pos[i2 * 3 + 2] - pos[i0 * 3 + 2], cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx; let wx = Mi[0] * cx + Mi[4] * cy + Mi[8] * cz, wy = Mi[1] * cx + Mi[5] * cy + Mi[9] * cz, wz = Mi[2] * cx + Mi[6] * cy + Mi[10] * cz; const l = Math.hypot(wx, wy, wz) || 1; nw = [wx / l, wy / l, wz / l]; /* (assumes near-uniform scale) */ }
          tri(A.slice(), B.slice(), C.slice(), m, m.side, nw);
        }
      }
    };
    const opaque = items.filter(i => !i.tr && !i.nodepth), trans = items.filter(i => i.tr && !i.nodepth).sort((p, q) => p.z - q.z), late = items.filter(i => i.nodepth);
    for (const it of [...opaque, ...trans, ...late]) { if (it.obj.isSprite) drawSprite(it.obj); else drawMesh(it.obj); }
    if (o.overlay) for (const ov of o.overlay) SOFT.render(ov, cam, W, H, Object.assign({}, o, { overlay: null, _buf: { col, zb }, _clearDepth: true, _noOut: true }));
    if (o._noOut) return null;
    /* ---- to canvas (optional supersample) ---- */
    const cvs = document.createElement("canvas"); cvs.width = w; cvs.height = h; const g2 = cvs.getContext("2d"), im = g2.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { im.data[i * 4] = clamp(col[i * 3], 0, 1) * 255; im.data[i * 4 + 1] = clamp(col[i * 3 + 1], 0, 1) * 255; im.data[i * 4 + 2] = clamp(col[i * 3 + 2], 0, 1) * 255; im.data[i * 4 + 3] = 255; }
    g2.putImageData(im, 0, 0);
    return cvs;
  };
  /* draw the scene into a canvas element (the game's renderer canvas), downsampling if ss > 1 */
  SOFT.present = function (scene, cam, canvas, o) {
    o = o || {}; const W = o.W || window.innerWidth, H = o.H || window.innerHeight, q = o.q || 1, ss = o.ss || 1;
    cam.aspect = W / H; const big = SOFT.render(scene, cam, W * q, H * q, Object.assign({}, o, { ss }));
    canvas.width = Math.round(W * q); canvas.height = Math.round(H * q); const g = canvas.getContext("2d"); g.imageSmoothingEnabled = true; g.drawImage(big, 0, 0, canvas.width, canvas.height); return canvas;
  };
  SOFT.png = function (scene, cam, W, H, o) { const c = document.createElement("canvas"); SOFT.present(scene, cam, c, Object.assign({}, o || {}, { W, H })); return c.toDataURL("image/png"); };
  window.__soft = SOFT;
  window.THREE = T;
})();
