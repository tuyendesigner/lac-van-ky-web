async function boot() {
  const res = await fetch("./endpoint.json", { cache: "no-store" });
  if (!res.ok) throw Error("Chưa tải được địa chỉ máy chủ.");
  const { socket } = await res.json();
  if (!socket)
    throw Error(
      "Chưa mở kết nối Internet. Khi dùng Wi-Fi tại nhà, hãy mở địa chỉ máy chủ nội bộ để chơi.",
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
  const preview = document.createElement("img");
  preview.src = "./preview-game.png";
  preview.alt = "Ảnh chơi thử tại Ngôi Làng Pháp Thuật";
  preview.style.cssText =
    "height:min(46dvh,460px);max-width:100%;object-fit:contain;margin:8px auto;border-radius:10px";
  const caption = document.createElement("strong");
  caption.textContent = "Ảnh chơi thử · 8 nghề · 49 vùng đất";
  box.style.overflow = "auto";
  box.style.justifyItems = "center";
  box.style.alignContent = "safe center";
  retry.style.padding = "10px 28px";
  box.append(title, preview, caption, hint, retry);
  document.body.replaceChildren(box);
});
