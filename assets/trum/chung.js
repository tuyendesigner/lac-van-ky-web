// Đồ nghề chung cho hiệu ứng trùm: nhiễu, đường cong thời gian, vật liệu shader, bảng quay về máy quay.
export const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*n(p)+.3*n(p*2.1+7.)+.2*n(p*4.3+3.);}`;
export const ramp = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
export const pulse = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const rnd = (s) => { const x = Math.sin(s * 91.7) * 47453.5; return x - Math.floor(x); };
export { rnd };
// đường gấp khúc kiểu sét từ a tới b (mảng xyz)
export const zig = (a, b, n, amp, seed) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, m = Math.sin(u * Math.PI) * amp; return [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * u + (rnd(seed + i * 3.1 + j * 7.7) - .5) * (j === 1 ? .7 : 2) * m); });
export function kit(T, model, name) {
  const group = new T.Group(), time = { value: 0 }, rage = { value: 0 }, own = []; group.name = name; model.add(group);
  const uv = "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
  const shader = (frag, extra = {}, vert = uv, add = true) => { const m = new T.ShaderMaterial({ uniforms: { t: time, rage, k: { value: 0 }, ...extra }, vertexShader: vert, fragmentShader: NOISE + "varying vec2 vUv;uniform float t,k,rage;" + frag, transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending }); own.push(m); return m; };
  const mesh = (geo, mat, order = 2) => { const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.visible = false; own.push(geo); group.add(m); return m; };
  const set = (m, k) => { m.material.uniforms.k.value = k; m.visible = k > .003; };
  const flat = (s) => new T.PlaneGeometry(s, s).rotateX(-Math.PI / 2);
  // n bảng luôn quay về máy quay; dat: xyz + cỡ, tint: rgb + hạt giống. Đổi dat xong gọi done().
  function boards(count, frag, order = 3, add = true) {
    const b = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; g.instanceCount = count;
    const dat = new Float32Array(count * 4), tint = new Float32Array(count * 4), a = new T.InstancedBufferAttribute(dat, 4), c = new T.InstancedBufferAttribute(tint, 4); g.setAttribute("dat", a); g.setAttribute("tint", c);
    const m = mesh(g, shader("varying vec4 c;" + frag, {}, "attribute vec4 dat,tint;varying vec2 vUv;varying vec4 c;void main(){vUv=uv;c=tint;vec4 m=modelViewMatrix*vec4(dat.xyz,1.);m.xy+=position.xy*dat.w*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*m;}", add), order);
    return { mesh: m, dat, tint, done() { a.needsUpdate = c.needsUpdate = true; } };
  }
  // dải sáng tự do, mỗi đoạn hai mặt chéo nhau: begin(), path(điểm, rộng(u), sáng(u)), end()
  function lines(max, frag, add = true, order = 4) {
    const p = new Float32Array(max * 36), u = new Float32Array(max * 24), g = new T.BufferGeometry(), A = new T.BufferAttribute(p, 3), B = new T.BufferAttribute(u, 2), C = new T.BufferAttribute(new Float32Array(max * 12), 1); g.setAttribute("position", A); g.setAttribute("uv", B); g.setAttribute("lit", C); let o = 0;
    const m = mesh(g, shader("varying float vL;" + frag, {}, "attribute float lit;varying float vL;varying vec2 vUv;void main(){vUv=uv;vL=lit;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", add), order);
    const put = (q, x, z, s, w, v, l) => { p[o * 3] = q[0] + x * w * s; p[o * 3 + 1] = q[1]; p[o * 3 + 2] = q[2] + z * w * s; u[o * 2] = (s + 1) / 2; u[o * 2 + 1] = v; C.array[o] = l; o++; };
    return { mesh: m, begin() { o = 0; }, path(P, w, l) { const n = P.length - 1; for (let i = 0; i < n && o < max * 12; i++) for (const [x, z] of [[1, 0], [0, 1]]) for (const [j, s] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]]) { const f = (i + j) / n; put(P[i + j], x, z, s, w(f), f, l(f)); } }, end() { g.setDrawRange(0, o); A.needsUpdate = B.needsUpdate = C.needsUpdate = true; } };
  }
  const v = new T.Vector3(), at = (o, out = v) => group.worldToLocal(o.getWorldPosition(out));
  const skins = []; model.traverse((o) => { if (o.isMesh && o.parent !== group && o.material.emissive) { o.material.emissiveMap = o.material.map; o.material.needsUpdate = true; if (!skins.includes(o.material)) skins.push(o.material); } });
  return { group, time, rage, shader, mesh, set, flat, boards, lines, at, skins, dispose() { group.removeFromParent(); own.forEach((o) => o.dispose()); } };
}
