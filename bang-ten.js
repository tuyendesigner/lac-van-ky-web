import * as T from "three";

// Bảng tên trên đầu quái và trùm
export function nameTag(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 72;
  const c = canvas.getContext("2d");
  c.font = "600 34px system-ui";
  c.textAlign = "center";
  c.lineWidth = 7;
  c.strokeStyle = "#0b1118";
  c.strokeText(text, 256, 47);
  c.fillStyle = "#ffdc92";
  c.fillText(text, 256, 47);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const tag = new T.Sprite(
    new T.SpriteMaterial({ map, transparent: true, depthTest: false }),
  );
  tag.scale.set(4.1, 0.576, 1);
  tag.renderOrder = 5;
  return tag;
}
