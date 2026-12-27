// Đăng nhập trên máy khách. Máy chỉ nhớ mã phiên của từng tài khoản, không giữ mật khẩu.
const SHELF = "lac-van-ky-dang-nhap",
  LAST = "lac-van-ky-dang-nhap-cuoi",
  GUEST = "lac-van-ky-tai-khoan";
const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
};
// Mã khách nằm trong trình duyệt này, không hiện ra và không gửi đi đâu ngoài máy chủ game
export function guestKey() {
  let key = read(GUEST);
  if (key) return key;
  key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
  write(GUEST, key);
  // Trình duyệt chặn lưu thì chơi như khách qua đường
  return read(GUEST) || "";
}
export function make(tag, text = "", props = {}) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  return Object.assign(el, props);
}
export function createGate() {
  let list = [];
  try {
    const kept = JSON.parse(read(SHELF));
    if (Array.isArray(kept))
      list = kept
        .filter((a) => typeof a?.name === "string" && a.token)
        .map(({ name, token }) => ({ name, token, keep: true }));
  } catch {}
  const store = () =>
    write(
      SHELF,
      JSON.stringify(
        list.filter((a) => a.keep).map(({ name, token }) => ({ name, token })),
      ),
    );
  const find = (name) => list.find((a) => a.name === name);
  return {
    accounts: () => list,
    find,
    // Tài khoản vào lần trước, null là khách
    last: () => find(read(LAST)) || null,
    settle(name) {
      write(LAST, find(name)?.keep ? name : null);
    },
    add(name, token, keep) {
      list = [{ name, token, keep }, ...list.filter((a) => a.name !== name)];
      store();
    },
    drop(name) {
      list = list.filter((a) => a.name !== name);
      if (read(LAST) === name) write(LAST, null);
      store();
    },
    // Biểu mẫu đăng nhập và đăng ký. submit(lệnh, nhớ) trả lời lỗi, hoặc rỗng nếu xong
    form(submit, adopt) {
      let fresh = !list.length && !!adopt;
      const form = make("form", "", { className: "gate" }),
        tabs = make("div", "", { className: "picks" }),
        name = make("input", "", {
          name: "username",
          autocomplete: "username",
          placeholder: "Tên tài khoản",
          maxLength: 24,
          autocapitalize: "none",
          spellcheck: false,
          required: true,
        }),
        pass = make("input", "", {
          name: "password",
          type: "password",
          placeholder: "Mật khẩu",
          maxLength: 128,
          required: true,
        }),
        again = make("input", "", {
          name: "again",
          type: "password",
          placeholder: "Nhập lại mật khẩu",
          autocomplete: "new-password",
          maxLength: 64,
        }),
        keep = make("input", "", { type: "checkbox", checked: true }),
        move = make("input", "", { type: "checkbox", checked: true }),
        note = make("p", "", { className: "gateNote" }),
        go = make("button", "", { type: "submit", className: "main" });
      note.setAttribute("role", "status");
      name.setAttribute("aria-label", "Tên tài khoản");
      pass.setAttribute("aria-label", "Mật khẩu");
      again.setAttribute("aria-label", "Nhập lại mật khẩu");
      const tick = (box, text) => {
        const l = make("label", "", { className: "tick" });
        l.append(box, make("span", text));
        return l;
      };
      const carry = tick(
        move,
        "Chuyển nhân vật khách trên máy này vào tài khoản",
      );
      const draw = () => {
        tabs.replaceChildren(
          ...[
            ["Đăng nhập", false],
            ["Đăng ký", true],
          ].map(([text, value]) => {
            const b = make("button", text, { type: "button" });
            b.setAttribute("aria-pressed", String(value === fresh));
            b.onclick = () => {
              fresh = value;
              note.textContent = "";
              draw();
            };
            return b;
          }),
        );
        again.hidden = !fresh;
        carry.hidden = !fresh || !adopt;
        pass.autocomplete = fresh ? "new-password" : "current-password";
        go.textContent = fresh ? "Tạo tài khoản" : "Đăng nhập";
      };
      draw();
      form.append(
        ...(globalThis.gameSocket ? [] : [tabs]),
        name,
        pass,
        again,
        tick(keep, "Nhớ đăng nhập trên máy này"),
        carry,
        note,
        go,
      );
      form.onsubmit = async (e) => {
        e.preventDefault();
        if (go.disabled) return;
        if (fresh && pass.value !== again.value) {
          note.textContent = "Hai lần nhập mật khẩu chưa giống nhau.";
          return;
        }
        go.disabled = true;
        note.textContent = "Đang kiểm tra…";
        note.textContent = await submit(
          {
            [fresh ? "register" : "login"]: name.value.trim(),
            pass: pass.value,
            ...(fresh && adopt && move.checked ? { adopt } : {}),
          },
          keep.checked,
        );
        go.disabled = false;
        pass.value = again.value = "";
      };
      return form;
    },
  };
}
