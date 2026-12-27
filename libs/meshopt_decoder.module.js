import { MeshoptDecoder as fast } from "./meshopt_wasm.js";
import { MeshoptDecoder as plain } from "./meshopt_js.js";
const ready = fast.supported
  ? fast.ready.then(
      () => fast,
      () => plain,
    )
  : Promise.resolve(plain);
export const MeshoptDecoder = {
  supported: true,
  ready,
  decodeGltfBufferAsync: async (...a) =>
    (await ready).decodeGltfBufferAsync(...a),
};
