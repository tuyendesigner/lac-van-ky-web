async function boot() {
  const res = await fetch("./endpoint.json", { cache: "no-store" });
  if (!res.ok) throw Error("Chưa tải được địa chỉ máy chủ.");
  const { socket } = await res.json();
  if (!socket)
    throw Error(
      "Máy chủ Internet chưa mở. Tiến độ của bạn vẫn được giữ trên máy chủ tại nhà.",
    );
  const endpoint = new URL(socket);
  if (
    endpoint.protocol !== "wss:" ||
    endpoint.pathname !== "/game" ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  )
    throw Error("Địa chỉ máy chủ không hợp lệ.");
  globalThis.gameSocket = endpoint.href;
  await import("./game.js");
}
boot().catch((e) => {
  const box = document.createElement("div");
  box.style.cssText =
    "position:fixed;inset:0;z-index:9999;background:linear-gradient(#071b29a8,#071b29 85%),url(./assets/bia.jpg) center/cover;display:grid;place-content:center;padding:24px;text-align:center;color:#fff3d5;font:16px/1.6 system-ui";
  const title = document.createElement("h1"),
    hint = document.createElement("p"),
    retry = document.createElement("button");
  title.textContent = "Lạc Vân Ký";
  title.style.cssText =
    "font:700 clamp(38px,7vw,72px) Georgia;margin:0;color:#ffda98";
  hint.textContent = e.message;
  hint.style.cssText = "white-space:normal;max-width:380px;color:#fff";
  retry.textContent = "Kết nối lại";
  retry.style.cssText =
    "text-align:center;background:#ffd18a;color:#12212e;font-weight:700";
  retry.onclick = () => location.reload();
  box.append(title, hint, retry);
  document.body.replaceChildren(box);
});
