// Lưới đi được và độ cao mặt sàn phía máy khách, giống san.js của máy chủ.
const WIDE = 232,
  DEEP = 300,
  tiles = new Map(),
  rooms = [];
let ready = false;
const unpack = (text) => {
  const raw = atob(text),
    grid = new Uint8Array(WIDE * DEEP);
  for (let i = 0, at = 0; i < raw.length; i += 2) {
    const n = raw.charCodeAt(i);
    grid.fill(raw.charCodeAt(i + 1), at, at + n);
    at += n;
  }
  // Tệp ghi chênh lệch với cột bên trái
  for (let c = DEEP; c < grid.length; c++) grid[c] += grid[c - DEEP];
  return grid;
};
export async function loadGround(islands) {
  const res = await fetch("./dia-do/san.json");
  if (!res.ok) throw Error("HTTP " + res.status);
  const packed = await res.json();
  for (const i of islands) {
    const tile = { x: i.x, z: i.z, grid: unpack(packed[i.code]) };
    if (i.out) tiles.set((i.x / 116) * 100 + i.z / 150, tile);
    else rooms.push(tile);
  }
  ready = true;
}
const tileAt = (x, z) =>
  x < 464
    ? tiles.get(Math.floor((x + 58) / 116) * 100 + Math.floor((z + 75) / 150))
    : rooms.find((o) => Math.abs(x - o.x) <= 58 && Math.abs(z - o.z) <= 75);
function worth(x, z) {
  const o = tileAt(x, z);
  if (!o) return 0;
  const i = Math.min(WIDE - 1, Math.floor((x - o.x + 58) * 2)),
    j = Math.min(DEEP - 1, Math.floor((z - o.z + 75) * 2));
  return o.grid[i * DEEP + j];
}
// Chưa tải xong lưới thì để máy chủ quyết định, máy khách không đoán trước
export const footing = (x, z) => ready && worth(x, z) > 1;
// Độ cao trộn từ bốn ô quanh điểm đó, bỏ ô không có sàn; near là độ cao đang đứng khi mọi ô đều trống
export function heightAt(x, z, near = 0) {
  if (!ready) return near;
  const u = x * 2 - 0.5,
    w = z * 2 - 0.5,
    i = Math.floor(u),
    j = Math.floor(w);
  let sum = 0,
    all = 0;
  for (const [a, b] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]) {
    const v = worth((i + a) / 2 + 0.25, (j + b) / 2 + 0.25),
      k = Math.abs(1 - a - (u - i)) * Math.abs(1 - b - (w - j));
    if (v < 2) continue;
    sum += ((v - 2) * 0.05 - 5) * k;
    all += k;
  }
  return all > 0.001 ? sum / all : near;
}
