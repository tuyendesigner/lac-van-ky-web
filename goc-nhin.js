// Máy quay lúc chơi: thu phóng ở mọi góc nhìn, xoay và nghiêng chỉ ở góc nhìn 3D (bật trong Cài đặt).
import * as T from "three";

// Góc nhìn 2D: đúng chỗ đặt máy quay từ trước tới nay, cao 23 m và lùi 21 m so với điểm nhìn
const HIGH = Math.atan2(23, 21),
  FAR = Math.hypot(23, 21),
  // Góc nhìn 3D: đứng gần hơn, thấp hơn; pitch là góc nâng của máy quay
  NEAR = 25,
  LOW = 0.56,
  PITCH = [0.2, 1.3],
  // Kéo quá chừng này điểm ảnh mới là vuốt, chưa quá thì vẫn là chạm
  SLOP = 10;
export const ZOOM = [40, 140];
const clamp = T.MathUtils.clamp;

// Hướng máy quay quanh trục đứng; các hình luôn quay về người xem đọc số này. 2D thì bằng 0
export const eye = { turn: 0 };
// Mặt nạ phím đi (1 trái, 2 phải, 4 lên, 8 xuống) thành hướng trên bản đồ, chưa chuẩn hóa độ dài
export function heading(mask) {
  const x = ((mask >> 1) & 1) - (mask & 1),
    z = ((mask >> 3) & 1) - ((mask >> 2) & 1),
    c = Math.cos(eye.turn),
    s = Math.sin(eye.turn);
  return [x * c + z * s, z * c - x * s];
}

export function createEye({ camera, scene, canvas, view, heightAt, playing }) {
  const { options } = view,
    fingers = new Map(),
    frustum = new T.Frustum(),
    ball = new T.Sphere(),
    beam = new T.Matrix4(),
    haze = scene.fog.density;
  let solid = options.camera === "3d" ? 1 : 0,
    zoom = options.zoom / 100,
    turn = 0,
    pitch = LOW,
    lean = pitch,
    swiped = false,
    // Lúc hai ngón vừa chạm: khoảng cách giữa hai ngón và mức thu phóng
    pinch = null,
    saving = 0;
  const free = () => options.camera === "3d";
  // Bầu trời cho góc thấp: chân trời trùng màu sương để cảnh xa tan vào đó
  const sky = new T.Mesh(
    new T.SphereGeometry(100, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        low: { value: scene.fog.color },
        high: { value: scene.background },
      },
      vertexShader: `varying float up;
        void main() { up = position.y / 100.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 low, high; varying float up;
        void main() {
          gl_FragColor = vec4(mix(low, high, smoothstep(0.02, 0.4, up)), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  function setZoom(value) {
    options.zoom = Math.round(clamp(value, ...ZOOM));
    clearTimeout(saving);
    saving = setTimeout(view.save, 300);
  }
  const gap = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (!playing()) return;
    if (e.isPrimary) fingers.clear();
    if (!fingers.size) swiped = false;
    const at = view.at(e);
    fingers.set(e.pointerId, [...at, ...at]);
    if (fingers.size === 2) {
      pinch = [gap(), options.zoom];
      swiped = true;
    }
  });
  addEventListener("pointermove", (e) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    const [x, y] = view.at(e),
      dx = x - finger[0],
      dy = y - finger[1];
    finger[0] = x;
    finger[1] = y;
    if (fingers.size === 2) {
      setZoom((pinch[1] * pinch[0]) / Math.max(1, gap()));
      return;
    }
    if (!free() || fingers.size > 1) return;
    if (!swiped && Math.hypot(x - finger[2], y - finger[3]) < SLOP) return;
    swiped = true;
    turn -= dx * 0.0075;
    pitch = clamp(pitch + dy * 0.005, ...PITCH);
  });
  for (const type of ["pointerup", "pointercancel"])
    addEventListener(type, (e) => fingers.delete(e.pointerId), true);
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!playing()) return;
      e.preventDefault();
      const lines = e.deltaMode === 1 ? 30 : 1;
      setZoom(
        options.zoom * Math.exp(clamp(e.deltaY * lines, -150, 150) * 0.0012),
      );
    },
    { passive: false },
  );

  return {
    setZoom,
    // Cú chạm vừa rồi là vuốt hoặc chụm ngón, không phải lệnh đi hay đánh
    get swiped() {
      return swiped;
    },
    // Tầm dựng cảnh rộng thêm khi nhìn ngang hoặc lùi xa
    get reach() {
      return Math.max(1, zoom) + solid * 0.6;
    },
    // jolt: độ rung màn hình [ngang, cao]
    place(focus, floor, dt, jolt) {
      const k = 1 - Math.exp(-dt / 110),
        aim = free() ? 1 : 0;
      solid += (aim - solid) * k;
      if (Math.abs(aim - solid) < 0.002) solid = aim;
      zoom += (options.zoom / 100 - zoom) * k;
      if (!aim) {
        // Về 2D theo vòng gần nhất, rồi đứng yên đúng hướng Bắc
        turn = 0;
        pitch = LOW;
        eye.turn = Math.atan2(Math.sin(eye.turn), Math.cos(eye.turn));
      }
      eye.turn += (turn - eye.turn) * (1 - Math.exp(-dt / 45));
      if (Math.abs(turn - eye.turn) < 0.0005) eye.turn = turn;
      lean += (pitch - lean) * (1 - Math.exp(-dt / 45));
      const up = HIGH + (lean - HIGH) * solid,
        long = (FAR + (NEAR - FAR) * solid) * zoom,
        s = Math.sin(eye.turn),
        c = Math.cos(eye.turn),
        // Lại gần hoặc nhìn ngang thì ngắm vào thân người thay vì dưới chân
        x = focus.x - s * (1 - solid),
        y = floor + Math.max(solid * 1.3, (1 - Math.min(1, zoom)) * 1.8),
        z = focus.z - c * (1 - solid);
      camera.position.set(
        x + s * Math.cos(up) * long,
        y + Math.sin(up) * long,
        z + c * Math.cos(up) * long,
      );
      if (solid) {
        const { position: p } = camera;
        p.y = Math.max(p.y, heightAt(p.x, p.z, floor) + 1);
      }
      camera.position.x += jolt[0];
      camera.position.y += jolt[1];
      camera.lookAt(x, y, z);
      sky.visible = solid > 0;
      sky.position.copy(camera.position);
      // Lùi xa thì sương loãng bớt để cảnh không bị trắng
      scene.fog.density = (haze + (0.018 - haze) * solid) / Math.max(1, zoom);
    },
    // Gọi sau khi máy quay đã đứng yên chỗ trong khung hình này
    settle() {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        beam.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
    },
    // Chỗ cách nhân vật dx, dz có thể thấy trên màn hình không; wide là bề rộng của vật
    sees(me, x, z, wide = 4) {
      const dx = Math.abs(x - me.x),
        dz = Math.abs(z - me.z);
      if (solid) {
        if (Math.hypot(dx, dz) < 6) return true;
        ball.center.set(x, heightAt(x, z) + 1, z);
        ball.radius = wide;
        return frustum.intersectsSphere(ball);
      }
      const more = Math.max(1, zoom);
      return dx < camera.aspect * 21 * more + 4 && dz < 36 * more;
    },
  };
}
