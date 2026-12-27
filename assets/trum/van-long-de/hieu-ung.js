// Hiệu ứng của Vân Long Đế. const fx = createVanLongFX(T, model); mỗi khung: fx.update(dt, tênClip, giâyTrongClip, nổiGiận 0..1)
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*n(p)+.3*n(p*2.1+7.)+.2*n(p*4.3+3.);}`;
const ramp = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
export function createVanLongFX(T, model) {
  const group = new T.Group(), time = { value: 0 }, rage = { value: 0 }; group.name = "VanLongFX"; model.add(group);
  const bones = []; for (let i = 0; i < 15; i++) bones.push(model.getObjectByName("Than" + String(i).padStart(2, "0")));
  const mouth = model.getObjectByName("Mieng"), pos = bones.map(() => new T.Vector3()), v = new T.Vector3(), q = new T.Quaternion(), qg = new T.Quaternion(), mats = [];
  const uv = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const shader = (frag, extra = {}, add = true, vert = uv) => { const m = new T.ShaderMaterial({ uniforms: { t: time, rage, k: { value: 0 }, ...extra }, vertexShader: vert, fragmentShader: NOISE + `varying vec2 vUv;uniform float t,k,rage;` + frag, transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending }); mats.push(m); return m; };
  const add = (geo, mat, order = 2) => { const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; group.add(m); return m; };
  // mây quấn quanh thân: một lưới duy nhất, tâm mây tính trong shader
  const N = 72, seed = new Float32Array(N * 4), base = new T.PlaneGeometry(1, 1), cg = new T.InstancedBufferGeometry(); cg.index = base.index; cg.attributes.position = base.attributes.position; cg.attributes.uv = base.attributes.uv; cg.instanceCount = N;
  for (let i = 0; i < N; i++) seed.set([((i * 7) % 15), i * 2.399, (i * .618) % 1, (i * .377) % 1], i * 4); cg.setAttribute("seed", new T.InstancedBufferAttribute(seed, 4));
  const cloud = shader(`varying vec4 s;void main(){vec2 p=vUv*2.-1.;float r=length(p*vec2(1.,1.35));float f=fbm(vUv*3.2+s.zw*19.+t*.12);float a=smoothstep(.95,.1,r+(.5-f)*1.15);vec3 c=mix(vec3(.62,.83,.88),vec3(1.),smoothstep(.2,.85,vUv.y+f*.5-.2));vec3 d=mix(vec3(.13,.09,.27),vec3(.56,.42,.86),f*vUv.y*1.5);d+=vec3(.9,.75,1.)*step(.985,h(vec2(floor(t*9.),s.x+s.z)))*f;gl_FragColor=vec4(mix(c,d,rage),a*k);}`, { p: { value: pos } }, false,
    `attribute vec4 seed;uniform vec3 p[15];uniform float t,rage;varying vec2 vUv;varying vec4 s;void main(){vUv=uv;s=seed;float a=seed.y+t*(.35+.5*rage)*(seed.z>.5?1.:-1.);float r=mix(.42,.8,seed.w);vec3 c=p[int(seed.x)]+vec3(cos(a)*r,sin(a*1.3)*.32-.12,sin(a)*r);vec4 m=modelViewMatrix*vec4(c,1.);float z=mix(.4,.85,seed.z)*(1.+.12*sin(t+seed.y))*length(modelViewMatrix[0].xyz);m.xy+=position.xy*vec2(z*1.5,z);gl_Position=projectionMatrix*m;}`);
  add(cg, cloud, 1);
  // luồng lốc phun từ miệng: hai lớp phễu xoắn ngược nhau
  const cone = (r0, r1, L) => { const g = new T.CylinderGeometry(r1, r0, L, 36, 20, true); g.translate(0, L / 2, 0); g.rotateX(Math.PI / 2); return g; };
  const breathMat = (dir, wide) => shader(`uniform float grow;void main(){float y=vUv.y;float sp=fbm(vec2(vUv.x*6.+${dir}*(y*5.-t*3.),y*4.-t*5.));sp=mix(sp,fbm(vec2(vUv.x*6.-6.+${dir}*(y*5.-t*3.),y*4.-t*5.)),smoothstep(.85,1.,vUv.x));float st=smoothstep(${wide ? ".42,.72" : ".3,.6"},sp);float a=st*smoothstep(grow,grow-.18,y)*smoothstep(0.,.06,y)*smoothstep(1.,.62,y);vec3 c=mix(mix(vec3(.25,.95,.85),vec3(1.),smoothstep(.55,.8,sp)),mix(vec3(.55,.2,1.),vec3(1.,.9,.6),smoothstep(.55,.8,sp)),rage);gl_FragColor=vec4(c,a*k);}`, { grow: { value: 0 } });
  const breath = [add(cone(.09, .85, 5.2), breathMat("1.", true), 3), add(cone(.05, .48, 5.2), breathMat("-1.", false), 3)];
  // ngọc tụ khí và quầng sáng
  const glow = add(new T.PlaneGeometry(1, 1), shader(`void main(){vec2 p=vUv*2.-1.;float r=length(p),a=atan(p.y,p.x);float s=exp(-r*5.)*1.6+exp(-r*2.2)*.35*(.6+.4*sin(a*7.+t*6.));gl_FragColor=vec4(mix(vec3(.4,1.,.85),vec3(.85,.55,1.),rage),s*smoothstep(1.,.5,r)*k);}`), 4);
  // vòng ấn mây dưới đất và sóng xung kích
  const flat = (s) => { const g = new T.PlaneGeometry(s, s); g.rotateX(-Math.PI / 2); return g; };
  const seal = add(flat(9), shader(`float ring(float r,float c,float w){return smoothstep(w,0.,abs(r-c));}void main(){vec2 p=vUv*2.-1.;float r=length(p),a=atan(p.y,p.x);float s=ring(r,.94,.012)+ring(r,.72,.008)+ring(r,.3,.01);float w=.83+.045*sin((a+t*.25)*18.);s+=ring(r,w,.012);float b=a-t*.4;float arm=abs(fract(b*8./6.2831+.16*sin(r*26.))-.5);s+=smoothstep(.05,.0,arm)*step(.32,r)*step(r,.7)*.8;s+=.12*smoothstep(1.,.2,r);gl_FragColor=vec4(mix(vec3(.3,1.,.8),vec3(.72,.4,1.),rage)*1.2,s*k*smoothstep(1.,.96,r));}`), 1); seal.position.y = .04;
  const wave = add(flat(11), shader(`uniform float w;void main(){vec2 p=vUv*2.-1.;float r=length(p);float f=fbm(p*6.-t);float a=smoothstep(.16,0.,abs(r-w+(f-.5)*.07))*(1.-w);gl_FragColor=vec4(mix(vec3(.75,1.,.95),vec3(.9,.65,1.),rage),a*k*(.5+f));}`, { w: { value: 0 } }), 1); wave.position.y = .07;
  // vệt quét đuôi
  const arcG = new T.RingGeometry(3.2, 5.5, 72, 1); arcG.rotateX(-Math.PI / 2); { const u = arcG.attributes.uv, p = arcG.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i), p.getZ(i)); }
  const arc = add(arcG, shader(`uniform float w;void main(){float y=(length(vUv)-3.2)/2.3,x=atan(vUv.x,-vUv.y)/6.28318+.5;float d=fract(x-w);float f=fbm(vec2(d*22.,y*4.-t*2.));float a=smoothstep(.45,0.,d)*smoothstep(0.,.05,d)*sin(clamp(y,0.,1.)*3.14)*smoothstep(.2,.7,f+.2*y);gl_FragColor=vec4(mix(vec3(.6,1.,.95),vec3(.85,.6,1.),rage),a*k);}`, { w: { value: 0 } }), 3); arc.position.y = 1.3;
  // sét: tám tia, mỗi tia hai dải chéo cùng nhánh rẽ, đổi hình 12 lần mỗi giây
  const B = 8, SEG = 12, BR = 3, verts = B * (SEG + BR * 5) * 2 * 6, bp = new Float32Array(verts * 3), bu = new Float32Array(verts * 2), bg = new T.BufferGeometry(); bg.setAttribute("position", new T.BufferAttribute(bp, 3)); bg.setAttribute("uv", new T.BufferAttribute(bu, 2));
  const bolt = add(bg, shader(`void main(){float x=abs(vUv.x*2.-1.);float c=smoothstep(.22,.0,x),g=pow(1.-x,2.5)*.55;vec3 col=mix(vec3(.45,.9,1.),vec3(.75,.45,1.),rage);gl_FragColor=vec4(col*g+vec3(1.)*c,(c+g)*k*vUv.y);}`), 4);
  const flash = []; for (let i = 0; i < B; i++) { const f = add(flat(1.7), shader(`void main(){float r=length(vUv*2.-1.);gl_FragColor=vec4(mix(vec3(.6,.95,1.),vec3(.8,.6,1.),rage),(exp(-r*4.)*1.5+smoothstep(.06,0.,abs(r-.7))*.5)*smoothstep(1.,.8,r)*k);}`), 1); f.position.y = .08; flash.push(f); }
  const rnd = (s) => { const x = Math.sin(s * 91.7) * 47453.5; return x - Math.floor(x); }; let last = -1;
  function bolts(ct, on) {
    const tick = Math.floor(ct * 12); if (tick === last) return; last = tick; let o = 0;
    const quad = (a, b, w0, w1, l) => { for (const [dx, dz] of [[1, 0], [0, 1]]) for (const [p, w, s] of [[a, w0, -1], [a, w0, 1], [b, w1, 1], [a, w0, -1], [b, w1, 1], [b, w1, -1]]) { bp[o * 3] = p[0] + dx * w * s; bp[o * 3 + 1] = p[1]; bp[o * 3 + 2] = p[2] + dz * w * s; bu[o * 2] = (s + 1) / 2; bu[o * 2 + 1] = l; o++; } };
    for (let i = 0; i < B; i++) {
      const live = on && (tick + i * 3) % 5 < 3, strike = Math.floor((tick + i * 3) / 5), sd = i * 17 + strike * 5.3, a = i / B * 6.283 + rnd(sd) * .7, r = 2.3 + rnd(sd + 1) * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; flash[i].position.x = x; flash[i].position.z = z; flash[i].material.uniforms.k.value = live ? 1 : 0;
      const P = []; for (let j = 0; j <= SEG; j++) { const u = j / SEG, m = Math.sin(u * 3.14) * .75 + .1 * (j < SEG); P.push([x + (rnd(sd + j * 3 + tick) - .5) * m, 8 * (1 - u) + .05, z + (rnd(sd + j * 5 + tick) - .5) * m]); }
      for (let j = 0; j < SEG; j++) quad(P[j], P[j + 1], live ? .16 : 0, live ? .16 : 0, 1);
      for (let b = 0; b < BR; b++) { let p = P[3 + b * 3]; const ax = rnd(sd + b * 9) * 6.28; for (let j = 0; j < 5; j++) { const e = [p[0] + Math.cos(ax) * .28 + (rnd(sd + b + j * 7 + tick) - .5) * .25, p[1] - .27, p[2] + Math.sin(ax) * .28 + (rnd(sd + b + j * 11 + tick) - .5) * .25]; quad(p, e, live ? .08 * (1 - j / 5) : 0, live ? .08 * (1 - (j + 1) / 5) : 0, .8 - j * .14); p = e; } }
    }
    bg.attributes.position.needsUpdate = bg.attributes.uv.needsUpdate = true;
  }
  const skins = []; let pearl; model.traverse((o) => { if (!o.isMesh || group === o.parent) return; if (o.material.name === "Ngoc") pearl = o.material; else if (o.material.emissive) { o.material.emissiveMap = o.material.map; skins.push(o.material); o.material.needsUpdate = true; } }); const dim = new T.Color(0), hot = new T.Color(.62, .22, 1), green = new T.Color(.12, .9, .65);
  model.updateWorldMatrix(true, true); const fwd = new T.Vector3(), rest = new T.Quaternion(); { const d = model.getObjectByName("Dau"); d.getWorldQuaternion(rest); model.getWorldQuaternion(qg); rest.premultiply(qg.invert()).invert(); }
  const key2 = (t) => { const K = [[0, 0], [.22, -38], [.6, 330], [.72, 366], [1, 360]]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * ramp(t, K[i - 1][0], K[i][0]); return 360; };
  const set = (m, k) => { m.material.uniforms.k.value = k; m.visible = k > .003; };
  return { group, update(dt, clip, ct = 0, angry = 0) {
    time.value += dt; const T0 = time.value, is = (c) => clip === c; rage.value = is("Rage") ? Math.max(angry, ramp(ct, .75, 1.3)) : angry; model.updateWorldMatrix(true, true);
    for (let i = 0; i < 15; i++) if (bones[i]) group.worldToLocal(bones[i].getWorldPosition(pos[i]));
    const dead = is("Death") ? 1 - ramp(ct, .8, 2) : 1; cloud.uniforms.k.value = (.5 + .14 * rage.value) * dead * (is("Summon") ? ramp(ct, 0, .7) * 1.3 : 1);
    group.worldToLocal(mouth.getWorldPosition(v)); model.getObjectByName("Dau").getWorldQuaternion(q); group.getWorldQuaternion(qg); q.premultiply(qg.invert());
    const bk = is("Breath") ? ramp(ct, .72, .85) * (1 - ramp(ct, 1.8, 2.05)) : 0; for (const [i, b] of breath.entries()) { set(b, bk * (i ? .95 : .8)); b.position.copy(v); const f = fwd.set(0, 0, 1).applyQuaternion(rest).applyQuaternion(q); f.y -= .32; b.lookAt(group.localToWorld(f.add(b.position))); b.material.uniforms.grow.value = 1.2 * ramp(ct, .7, 1.05); }
    const ch = is("Breath") ? ramp(ct, .1, .65) * (1 - ramp(ct, 1.85, 2.2)) : is("Storm") ? ramp(ct, .2, .8) * (1 - ramp(ct, 2.2, 2.7)) : is("Rage") ? ramp(ct, .3, .9) * (1 - ramp(ct, 1.5, 2)) : .22; set(glow, ch * dead); glow.position.copy(v); glow.scale.setScalar(.7 + 1.5 * ch); glow.onBeforeRender = (r, s, cam) => { group.getWorldQuaternion(qg).invert(); glow.quaternion.copy(cam.quaternion).premultiply(qg); };
    const on = is("Storm") && ct > .85 && ct < 2.25; set(seal, is("Storm") ? ramp(ct, .1, .6) * (1 - ramp(ct, 2.3, 2.8)) : is("Rage") ? ramp(ct, .5, .9) * (1 - ramp(ct, 1.6, 2)) * .8 : is("Summon") ? 1 - ramp(ct, .9, 1.6) : 0); seal.scale.setScalar(is("Storm") ? .3 + .8 * ramp(ct, .1, .7) : 1);
    if (on) bolts(ct, true); set(bolt, on ? 1 : 0); for (const f of flash) f.visible = on;
    const hit = is("Rage") ? .9 : is("Storm") ? .85 : is("Attack2") ? .42 : is("Summon") ? 1.15 : is("Death") ? 1.25 : 9, w = (ct - hit) / .7; set(wave, w > 0 && w < 1 ? 1.3 : 0); wave.material.uniforms.w.value = Math.max(0, w);
    set(arc, is("Attack2") ? ramp(ct, .2, .32) * (1 - ramp(ct, .62, .9)) : 0); arc.material.uniforms.w.value = .5 - key2(ct) / 360;
    const p = rage.value * (.42 + .16 * Math.sin(T0 * 5)); for (const m of skins) m.emissive.copy(dim).lerp(hot, p); if (pearl) { pearl.emissive.copy(green).lerp(hot, rage.value); pearl.emissiveIntensity = 1 + 2 * ch; }
  }, dispose() { group.removeFromParent(); group.traverse((o) => o.geometry?.dispose()); mats.forEach((m) => m.dispose()); base.dispose(); } };
}
