// Hiệu ứng của Cửu Vĩ Hỏa Hồ. const fx = createHoaHoFX(T, model); mỗi khung: fx.update(dt, tênClip, giâyTrongClip, nổiGiận 0..1)
import { kit, ramp, pulse } from "../chung.js";
const MAU = [0xff3a22, 0xff8420, 0xffc832, 0x4fe07c, 0x30d6ee, 0x4a7cff, 0xa05cff, 0xff6aa8, 0xdcecff], TAU = Math.PI * 2;
const LUA = "float fire(vec2 u,float s){u.x+=(fbm(vec2(u.y*2.5-t*2.6,s*9.))-.5)*.55*u.y;float w=.4*(1.-u.y)*smoothstep(0.,.16,u.y)+.02;float f=fbm(vec2(u.x*5.+s*7.,u.y*3.-t*3.2));return smoothstep(w,w*.15,abs(u.x)+(.55-f)*.24*(.4+u.y));}";
export function createHoaHoFX(T, model) {
  const X = kit(T, model, "HoaHoFX"), { set, flat, mesh, shader, rage } = X, col = MAU.map((c) => new T.Color(c)), bone = (n) => model.getObjectByName(n);
  const tails = MAU.map((_, k) => [bone(`Duoi${k}03`), bone(`Duoi${k}04`), bone(`Ngon${k}`)]), paws = ["BanL", "BanR", "ChanL", "ChanR"].map(bone), P = [0, 1, 2].map(() => new T.Vector3()), q = new T.Vector3();
  // lửa ngọn đuôi và bốn chân
  const F = 6, fl = X.boards(9 * F + 12, LUA + "void main(){float a=fire(vec2(vUv.x-.5,vUv.y),c.a);float a2=fire(vec2((vUv.x-.5)*1.7,vUv.y*1.45),c.a);vec3 o=mix(c.rgb,vec3(1.,.72,.3),rage*.35);gl_FragColor=vec4(o*a*.7+mix(o,vec3(1.,.97,.85),.5)*a2*.5,a*k);}", 3);
  // chín quả hồ hỏa, mỗi quả kéo theo đuôi sáng
  const G = 7, orb = X.boards(9 * G, "void main(){vec2 p=vUv*2.-1.;float r=length(p);float f=fbm(p*2.2+vec2(c.a*9.,-t*3.));float b=smoothstep(.55,.12,r+(.5-f)*.3),g=exp(-r*3.6)*.8;gl_FragColor=vec4(c.rgb*(g+b*.7)+vec3(1.,.96,.86)*smoothstep(.3,.05,r+(.5-f)*.12),(g+b)*smoothstep(1.,.8,r)*k);}", 4);
  const boom = X.boards(9, "void main(){vec2 p=vUv*2.-1.;float r=length(p),w=c.a;float f=fbm(p*3.+w*4.);float a=smoothstep(.2,0.,abs(r-w*.85+(f-.5)*.3))*(1.-w)+exp(-r*5.)*(1.-w)*1.4;gl_FragColor=vec4(mix(c.rgb,vec3(1.,.95,.8),exp(-r*4.)),a*k*step(w,.999)*step(.001,w));}", 4);
  const target = (k, out) => out.set((k - 4) * .5, .5 + .3 * ((k * 5) % 3), 7.2 + .5 * ((k * 7) % 3));
  const T0 = (k) => .8 + .09 * ((k * 4) % 9), FLY = .5;
  function orbAt(k, time, clip, ct, out) {
    const a = k / 9 * TAU + time * .8, r = 1.95 + .15 * Math.sin(time * 1.3 + k); out.set(Math.cos(a) * r, 1.75 + .3 * Math.sin(time * 1.7 + k * 2.1), Math.sin(a) * r - .3);
    if (clip === "Cau") { const u = (ct - T0(k)) / FLY, up = ramp(ct, .1, .65), an = Math.PI * (k / 8); q.set(Math.cos(an) * 2.5, 2.2 + Math.sin(an) * 2.2, -.4); out.lerp(q, up); if (u > 0) { const w = Math.min(1, u), e = w * w; target(k, q); const lift = Math.sin(w * Math.PI) * .9, side = Math.sin(w * Math.PI) * (k - 4) * .28; out.lerp(q, e); out.y += lift; out.x += side; return u >= 1 ? 0 : 1.15; } return 1 + .15 * up; }
    if (clip === "Nova") { const c = ramp(ct, .35, 1.1); q.set(0, 2.9, 0); out.lerp(q, c); return ct > 1.3 ? ramp(ct, 2.2, 2.9) * .8 : .8 + .6 * c; }
    return .8;
  }
  const ink = "vec3 hue=mix(vec3(1.,.34,.1),vec3(1.,.72,.3),rage);";
  // vệt lửa cháy trên đất khi vồ
  const streak = mesh(new T.PlaneGeometry(2.3, 5.4).rotateX(-Math.PI / 2).translate(0, .05, .6), shader("uniform float w;void main(){float y=1.-vUv.y,x=abs(vUv.x-.5)*2.;float f=fbm(vec2(vUv.x*6.,y*5.+t*1.5));float a=smoothstep(.75,.2,x+(.5-f)*.9)*smoothstep(1.,.75,y)*smoothstep(1.-w,1.-w+.25,y)*smoothstep(.25,.6,f+.15);" + ink + "gl_FragColor=vec4(mix(hue,vec3(1.,.93,.6),smoothstep(.55,.8,f)*(1.-x)),a*k);}", { w: { value: 0 } }), 1);
  // vết cào: ba vệt cong, hai lượt chéo nhau
  const claws = [.42, .64].map((h, i) => { const m = mesh(new T.PlaneGeometry(3, 3), shader("uniform float w;void main(){vec2 p=vUv-vec2(.05,.1);float a=0.;for(int i=0;i<3;i++){float R=.62+.115*float(i);float an=atan(p.y,p.x)/1.5708;float d=abs(length(p)-R);float th=.03*sin(clamp(an,0.,1.)*3.1416);a+=smoothstep(th,th*.15,d)*smoothstep(1.02-w*1.6,1.3-w*1.6,an)*step(0.,an)*step(an,1.)+.35*smoothstep(th*3.2,0.,d)*smoothstep(1.02-w*1.6,1.3-w*1.6,an)*step(0.,an)*step(an,1.);}float f=fbm(p*9.-t*2.);" + ink + "gl_FragColor=vec4(mix(hue,vec3(1.,.95,.75),smoothstep(.6,1.,a)),a*(.55+.7*f)*k);}", { w: { value: 0 } }), 4); m.position.set(i ? -.15 : .15, 1.5, 2.55); m.rotation.set(-.25, i ? Math.PI : 0, i ? .25 : -.25); m.userData.h = h; return m; });
  // ấn hoa chín cánh
  const seal = mesh(flat(13), shader("float l(float d,float w){return smoothstep(w,0.,abs(d));}void main(){vec2 p=vUv*2.-1.;float r=length(p),a=atan(p.y,p.x)+t*.12;float s9=abs(fract(a*9./6.28318)-.5)*2.;float pet=.42+.4*pow(1.-s9,.7);float s=l(r-pet,.012)+l(r-pet*.72,.008)*.7+l(r-.93,.009)+l(r-.88,.005)+l(r-.24,.008);s+=.16*smoothstep(pet,.1,r)*fbm(vec2(a*4.,r*6.-t));float d=step(.89,r)*step(r,.92)*step(.5,fract(a*45./6.28318));s+=d*.7;" + ink + "gl_FragColor=vec4(hue*1.25,s*k*smoothstep(1.,.95,r));}"), 1); seal.position.y = .04;
  // chín tường lửa tỏa ra
  const wg = new T.BufferGeometry(); { const p = [], u = [], c = [], id = []; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + .175, x = Math.sin(a), z = Math.cos(a), o = p.length / 3; for (let i = 0; i <= 10; i++) for (const y of [0, 1]) { const r = .6 + i * .59, b = Math.sin(i / 10 * 2.4) * .5; p.push(x * r + z * b, y * (3.3 - i * .13), z * r - x * b); u.push(i / 10, y); c.push(col[k].r, col[k].g, col[k].b, k); } for (let i = 0; i < 10; i++) { const s = o + i * 2; id.push(s, s + 2, s + 3, s, s + 3, s + 1); } } wg.setIndex(id); wg.setAttribute("position", new T.Float32BufferAttribute(p, 3)); wg.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); wg.setAttribute("tint", new T.Float32BufferAttribute(c, 4)); }
  const walls = mesh(wg, shader("uniform float w;varying vec4 c;void main(){float x=vUv.x,y=vUv.y;float f=fbm(vec2(x*9.+c.a*5.,y*2.6-t*3.4));float g=smoothstep(w,w-.12,x)*smoothstep(w-1.1,w-.55,x);float hgt=g*(.55+.45*sin(x*3.+1.));float a=smoothstep(hgt,hgt*.35,y+(.5-f)*.85)*g*smoothstep(0.,.05,x);vec3 o=mix(c.rgb,vec3(1.,.66,.25),rage*.4);gl_FragColor=vec4(mix(o,vec3(1.,.9,.6),.75*smoothstep(.35,.0,y+(.55-f)*.9)),a*k*.42*(.35+f));}", { w: { value: 0 } }, "attribute vec4 tint;varying vec2 vUv;varying vec4 c;void main(){vUv=uv;c=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"), 3);
  const wave = mesh(flat(15), shader("uniform float w;void main(){vec2 p=vUv*2.-1.;float r=length(p),f=fbm(p*7.-t);float a=smoothstep(.13,0.,abs(r-w+(f-.5)*.09))*(1.-w);" + ink + "gl_FragColor=vec4(mix(hue,vec3(1.,.9,.6),f),a*k);}", { w: { value: 0 } }), 1); wave.position.y = .07;
  const core = X.boards(1, "void main(){vec2 p=vUv*2.-1.;float r=length(p),a=atan(p.y,p.x);float s=exp(-r*4.5)*1.6+exp(-r*2.)*.35*(.6+.4*sin(a*9.+t*5.));" + ink + "gl_FragColor=vec4(mix(hue,vec3(1.,.95,.8),exp(-r*6.)),s*smoothstep(1.,.5,r)*k);}", 5);
  const em = new T.Color(), hot = new T.Color(1, .3, .06), black = new T.Color(0);
  return { group: X.group, update(dt, clip, ct = 0, angry = 0) {
    X.time.value += dt; const now = X.time.value, is = (c) => c === clip; rage.value = is("Rage") ? Math.max(angry, ramp(ct, .6, 1)) : angry; model.updateWorldMatrix(true, true); const r = rage.value;
    const live = is("Death") ? 1 - ramp(ct, .9, 2) : is("Summon") ? ramp(ct, .3, .9) : 1, burst = is("Rage") ? pulse(ct, .6, .9, 1.5, 2) : is("Nova") ? pulse(ct, 1.25, 1.4, 1.9, 2.6) : is("Cau") ? pulse(ct, .2, .6, 1.5, 2) * .5 : 0;
    let o = 0; const put = (B, p, s, c, a) => { B.dat.set([p.x, p.y, p.z, s], o * 4); B.tint.set([c.r, c.g, c.b, a], o * 4); o++; };
    tails.forEach((b, k) => { b.forEach((x, i) => X.at(x, P[i])); for (let i = 0; i < F; i++) { const u = i / (F - 1) * 1.6 + .4; q.copy(u < 1 ? P[0] : P[1]).lerp(u < 1 ? P[1] : P[2], u < 1 ? u : Math.min(1, u - 1)); const s = (.62 + .32 * Math.sin(u * 1.5)) * (1 + .4 * burst + .15 * r); q.y += s * .3; put(fl, q, s, col[k], (k * 6 + i) * .137 % 1); } });
    paws.forEach((b, k) => { X.at(b, P[0]); for (let i = 0; i < 3; i++) { q.copy(P[0]); q.y += .12 + i * .1; q.z -= i * .08; put(fl, q, Math.max(r, is("Run") || is("Attack") ? .6 : 0) * (.5 - i * .08), col[(k + i) % 3], (k * 3 + i) * .31 % 1); } }); fl.done(); set(fl.mesh, live * (.42 - .08 * r));
    o = 0; for (let k = 0; k < 9; k++) for (let i = 0; i < G; i++) { const lag = i * .013, s = orbAt(k, now - lag * 3, clip, ct - lag, q) * (1 - i / G * .85); put(orb, q, s * .62, col[k], (k * .37 + i * .11) % 1); } orb.done(); set(orb.mesh, live);
    o = 0; for (let k = 0; k < 9; k++) { const w = is("Cau") ? (ct - T0(k) - FLY) / .4 : 0; target(k, q); put(boom, q, 2.4, col[k], Math.min(1, Math.max(0, w))); } boom.done(); set(boom.mesh, is("Cau") ? 1 : 0);
    set(streak, is("Attack") ? pulse(ct, .24, .34, .5, .8) : 0); streak.material.uniforms.w.value = ramp(ct, .22, .4);
    for (const c of claws) { const h = c.userData.h; set(c, is("Attack2") ? pulse(ct, h - .08, h, h + .1, h + .26) : 0); c.material.uniforms.w.value = ramp(ct, h - .08, h + .05); }
    set(seal, is("Nova") ? pulse(ct, .2, .7, 2.2, 2.9) : is("Rage") ? pulse(ct, .4, .85, 1.5, 2) : is("Summon") ? 1 - ramp(ct, .9, 1.5) : is("Cau") ? pulse(ct, .1, .5, 1.6, 2.2) * .6 : 0); seal.scale.setScalar(is("Nova") ? .35 + .65 * ramp(ct, .2, 1.1) : .5);
    const nw = is("Nova") ? (ct - 1.33) / 1.25 : 0; set(walls, nw > 0 && nw < 1 ? 1 - ramp(nw, .75, 1) : 0); walls.material.uniforms.w.value = 1.9 * nw;
    const h0 = is("Nova") ? 1.33 : is("Rage") ? .85 : is("Summon") ? .9 : is("Attack") ? .38 : 99, w = (ct - h0) / .75; set(wave, w > 0 && w < 1 ? is("Attack") ? .6 : 1.4 : 0); wave.material.uniforms.w.value = Math.max(0, w) * (is("Attack") ? .45 : 1);
    const ck = is("Nova") ? pulse(ct, .4, 1.1, 1.3, 1.55) : is("Rage") ? pulse(ct, .6, .9, 1.4, 1.9) * .7 : is("Summon") ? 1 - ramp(ct, .4, 1.1) : 0; X.at(tails[4][0], P[0]); core.dat.set(is("Nova") ? [0, 2.9, 0, 1 + 4.5 * ck] : [0, 1.7, -.2, 5], 0); core.done(); set(core.mesh, ck);
    em.copy(black).lerp(hot, r * (.3 + .1 * Math.sin(now * 6)) + burst * .12); for (const m of X.skins) m.emissive.copy(em);
  }, dispose: X.dispose };
}
