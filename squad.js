// Đội và các nhân vật cùng chạy trên một máy. Mỗi nhân vật đi cùng giữ một kết nối riêng,
// máy chủ tự đánh hộ nên máy khách chỉ dựng hình một lần.
import { make, guestKey } from "./gate.js";
const CREW = "lac-van-ky-doi";
export function createSquad({
  $,
  connect,
  gate,
  notify,
  // seat() là chỗ đang điều khiển: { ws, id, account, hero }
  seat,
  sit,
  rules,
  habits,
}) {
  let mates = [],
    invited = null,
    last = null,
    asked = 0,
    // Chỗ đang chọn nhân vật để thêm vào đội
    pick = null,
    drawn = "";
  const say = (ws, m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
  const order = (m) => say(seat().ws, m);
  const mine = (id) => mates.find((a) => a.id === id);
  const label = (name) => name || "Khách trên máy này";
  const key = (account) => {
    const known = account && gate.find(account);
    if (account) return known ? { token: known.token } : null;
    return { account: seat().ws.account || guestKey() };
  };
  // Mở kết nối thứ hai và vào một tài khoản, dừng ở màn hình chọn nhân vật
  function open(hello) {
    return new Promise((resolve) => {
      const ws = connect(),
        mate = { ws, id: 0, account: "", heroes: [], hero: "" };
      const fail = (text) => {
        clearTimeout(late);
        ws.onclose = ws.onmessage = null;
        ws.close();
        resolve({ denied: text });
      };
      const late = setTimeout(() => fail("Máy chủ không trả lời."), 20000);
      ws.onclose = () => fail("Mất kết nối.");
      ws.onmessage = (e) => {
        const f = JSON.parse(e.data);
        if (f.id) {
          mate.id = f.id;
          return say(ws, hello);
        }
        if (f.denied) return fail(f.denied);
        if (!f.heroes) return;
        clearTimeout(late);
        Object.assign(mate, { heroes: f.heroes, account: f.login || "" });
        listen(mate);
        resolve({ mate, token: f.token });
      };
    });
  }
  function listen(mate) {
    mate.ws.onmessage = (e) => {
      const f = JSON.parse(e.data);
      if (f.invite) {
        // Chỉ tự nhận lời mời từ chính các nhân vật của máy này
        const own = f.invite.id === seat().id || !!mine(f.invite.id);
        return say(mate.ws, { party: own ? "yes" : "no" });
      }
      // Bị đội trưởng khác mời ra thì thôi, không tự xin lại đội đó
      if (f.kicked) mate.barred = f.kicked;
      if (f.heroes) mate.heroes = f.heroes;
      if (f.heroes && f.notice) mate.refused?.(f.notice);
    };
    mate.ws.onclose = () => {
      if (!mates.includes(mate)) return;
      mates = mates.filter((a) => a !== mate);
      notify(mate.hero + " đã mất kết nối.");
      keep();
      refresh();
    };
  }
  // Cho nhân vật thứ i của tài khoản đã mở vào chơi
  function join(mate, i) {
    mate.hero = mate.heroes[i].name;
    mate.refused = (text) => {
      close(mate);
      notify(mate.hero + ": " + text);
    };
    mates.push(mate);
    say(mate.ws, { play: i });
    say(mate.ws, { quiet: true, auto: true });
    keep();
  }
  function close(mate) {
    mates = mates.filter((a) => a !== mate);
    mate.ws.onclose = mate.ws.onmessage = null;
    // Rời nhân vật trước để máy chủ lưu ngay, rồi mới đóng
    say(mate.ws, { leave: 1 });
    mate.ws.close();
    keep();
  }
  // Nhớ đội hình để lần sau gọi lại một chạm; chỉ có tên tài khoản và tên nhân vật
  function keep() {
    if (!mates.length) return;
    try {
      localStorage.setItem(
        CREW,
        JSON.stringify(mates.map(({ account, hero }) => [account, hero])),
      );
    } catch {}
  }
  function crew() {
    try {
      const list = JSON.parse(localStorage.getItem(CREW));
      return (Array.isArray(list) ? list : []).filter(
        ([account, hero]) =>
          !(account === seat().account && hero === seat().hero) &&
          !mates.some((a) => a.account === account && a.hero === hero) &&
          (!account || gate.find(account)),
      );
    } catch {
      return [];
    }
  }
  async function recall() {
    for (const [account, hero] of crew()) {
      const got = await open(key(account)),
        i = got.mate?.heroes.findIndex((h) => h.name === hero) ?? -1;
      if (i >= 0) join(got.mate, i);
      else {
        got.mate?.ws.close();
        notify("Không gọi được " + hero + ". " + (got.denied || ""));
      }
    }
    refresh();
  }
  // Đổi sang điều khiển một nhân vật đi cùng; nhân vật cũ tự đánh tiếp trong đội
  function takeOver(mate) {
    const old = seat();
    mates = mates.map((a) => (a === mate ? old : a));
    if (state(old.id)?.party?.[1]) say(old.ws, { party: "lead", who: mate.id });
    say(old.ws, { quiet: true, auto: true });
    listen(old);
    sit(mate);
    say(mate.ws, { quiet: false });
    keep();
    $("team").close();
  }
  const state = (id) => last?.ps.find((p) => p.id === id);
  // Mỗi khung mạng: mời nhân vật đi cùng còn ở ngoài đội, vẽ lại thanh đội
  function update(f) {
    last = f;
    const me = state(seat().id);
    if (!me) return;
    if (performance.now() > asked) {
      asked = performance.now() + 1500;
      for (const a of mates) {
        const p = state(a.id);
        if (p && !p.party && !(me.party && a.barred === me.party[0]))
          order({ party: "invite", who: a.id, hush: true });
      }
    }
    if (invited && performance.now() > invited.until) welcome(null);
    drawStrip(me);
    if ($("team").open && !pick) draw();
  }
  const members = (me) =>
    me.party
      ? last.ps
          .filter((p) => p.party?.[0] === me.party[0])
          .sort((a, b) => b.party[1] - a.party[1] || a.id - b.id)
      : [];
  function drawStrip(me) {
    const list = members(me).filter((p) => p !== me),
      box = $("strip");
    while (box.children.length > list.length) box.lastChild.remove();
    list.forEach((p, i) => {
      let el = box.children[i];
      if (!el) {
        el = make("button", "", { className: "mate" });
        el.append(make("b"), make("i"), make("i"));
        el.onclick = () => show();
        box.append(el);
      }
      const text =
        (p.party[1] ? "♛ " : "") + p.name + (p.dead ? " · gục" : " · " + p.lv);
      if (el.firstChild.textContent !== text) el.firstChild.textContent = text;
      el.classList.toggle("down", !!p.dead);
      el.children[1].style.setProperty("--part", Math.max(0, p.hp / p.max));
      el.children[2].style.setProperty("--part", p.mp / p.maxmp);
    });
  }
  function button(text, act, on) {
    const b = make("button", text, { type: "button" });
    if (on !== undefined) b.setAttribute("aria-pressed", String(on));
    b.onclick = act;
    return b;
  }
  const heroLine = (p) =>
    rules().roles[p.role].name +
    " · Cấp " +
    p.lv +
    (p.dead ? " · đang gục" : "");
  function row(name, detail, ...actions) {
    const el = make("div", "", { className: "crew" }),
      text = make("div"),
      acts = make("div", "", { className: "acts" });
    text.append(make("b", name), make("span", detail));
    acts.append(...actions);
    el.append(text, acts);
    return el;
  }
  function draw() {
    const me = state(seat().id);
    if (!me) return;
    const group = members(me),
      boss = !!me.party?.[1],
      strangers = last.ps.filter(
        (p) =>
          p !== me &&
          !mine(p.id) &&
          !(me.party && p.party?.[0] === me.party[0]),
      ),
      old = crew();
    // Chỉ dựng lại khi có gì đổi, để nút không mất giữa lúc đang chạm
    const print = JSON.stringify([
      seat().id,
      group.map((p) => [p.id, p.lv, p.party, p.auto, !!p.dead]),
      strangers.map((p) => [p.id, p.lv, !!p.party]),
      mates.map((a) => a.id),
      old,
      habits()?.call,
      habits()?.join,
      habits()?.floor,
    ]);
    if (print === drawn) return;
    drawn = print;
    const out = [];
    if (group.length) {
      out.push(make("h3", "Trong đội · " + group.length + "/" + rules().party));
      for (const p of group) {
        const mate = mine(p.id),
          acts = [];
        if (mate)
          acts.push(
            button("Điều khiển", () => takeOver(mate)),
            button("Tự đánh", () => say(mate.ws, { auto: !p.auto }), !!p.auto),
          );
        if (boss && p !== me && !mate)
          acts.push(
            button("Nhường trưởng", () => order({ party: "lead", who: p.id })),
            button("Mời ra", () => order({ party: "kick", who: p.id })),
          );
        if (mate)
          acts.push(
            button("Cho nghỉ", () => {
              close(mate);
              refresh();
            }),
          );
        out.push(
          row(
            (p.party[1] ? "♛ " : "") + p.name + (p === me ? " (bạn)" : ""),
            heroLine(p),
            ...acts,
          ),
        );
      }
      if (!boss)
        out.push(
          button(
            "Bám theo đội trưởng khi tự đánh",
            () => order({ follow: !me.party[2] }),
            !!me.party[2],
          ),
        );
      if (group.some((p) => p !== me && !mine(p.id)))
        out.push(
          button("Rời đội", () => {
            // Nhân vật đi cùng rời theo rồi tự vào lại đội của bạn
            for (const a of mates) say(a.ws, { party: "leave" });
            order({ party: "leave" });
          }),
        );
    } else
      out.push(
        make(
          "p",
          "Đánh chung đội thì cùng nhận kinh nghiệm trong tầm 30 m, mỗi đồng đội ở gần cộng thêm 10%. Nhân vật tự đánh sẽ bám theo đội trưởng và dồn vào cùng mục tiêu.",
        ),
      );
    out.push(...habit());
    out.push(make("h3", "Nhân vật của tôi trên máy này"));
    if (old.length)
      out.push(
        button("Gọi lại đội cũ: " + old.map((a) => a[1]).join(", "), recall),
      );
    out.push(button("＋ Thêm nhân vật vào đội", accounts));
    if (strangers.length) {
      out.push(make("h3", "Người trong phòng"));
      for (const p of strangers)
        out.push(
          row(
            p.name,
            heroLine(p) + (p.party ? " · đã có đội" : ""),
            ...(p.party
              ? []
              : [button("Mời", () => order({ party: "invite", who: p.id }))]),
          ),
        );
    }
    $("teamBody").replaceChildren(...out);
  }
  // Đội tự động: tự mời, tự vào, và cấp thấp nhất của người được nhận
  function habit() {
    const now = habits();
    if (!now) return [];
    const set = (tactics) => order({ tactics }),
      floor = make("select", "", { id: "partyFloor" }),
      line = make("label", "", { className: "floor" });
    for (const n of [
      ...new Set([0, 10, 20, 40, 60, 80, 100, 150, now.floor]),
    ].sort((a, b) => a - b))
      floor.append(
        make("option", n ? "Từ cấp " + n + " trở lên" : "Tất cả mọi người", {
          value: n,
          selected: n === now.floor,
        }),
      );
    floor.onchange = () => set({ floor: +floor.value });
    line.append(make("span", "Nhận vào đội"), floor);
    return [
      make("h3", "Đội tự động"),
      button("Tự mời người cùng khu", () => set({ call: !now.call }), now.call),
      button(
        "Tự vào đội khi được mời",
        () => set({ join: !now.join }),
        now.join,
      ),
      line,
    ];
  }
  function refresh() {
    drawn = "";
    if ($("team").open && !pick) draw();
  }
  function back() {
    pick?.mate?.ws.close();
    pick = null;
    refresh();
  }
  // Bước 1: chọn tài khoản
  function accounts() {
    pick = {};
    const enter = async (account) => {
      $("teamBody").replaceChildren(make("p", "Đang mở tài khoản…"));
      const got = await open(key(account));
      if (got.denied) {
        notify(got.denied);
        if (pick) accounts();
      } else heroes(got.mate);
    };
    const rows = [
      seat().account,
      "",
      ...gate.accounts().map((a) => a.name),
    ].filter(
      (name, i, all) => all.indexOf(name) === i && (!name || gate.find(name)),
    );
    $("teamBody").replaceChildren(
      make("h3", "Chọn tài khoản"),
      ...rows.map((name) => button(label(name), () => enter(name))),
      make("h3", "Tài khoản khác"),
      gate.form(async (m, remember) => {
        const got = await open(m);
        if (got.denied) return got.denied;
        gate.add(got.mate.account, got.token, remember);
        heroes(got.mate);
        return "";
      }),
    );
  }
  // Bước 2: chọn nhân vật
  function heroes(mate) {
    if (!$("team").open || !pick) return mate.ws.close();
    pick.mate = mate;
    const busy = (h) =>
      [seat(), ...mates].some(
        (a) => a.account === mate.account && a.hero === h.name,
      );
    $("teamBody").replaceChildren(
      make("h3", label(mate.account)),
      ...(mate.heroes.length
        ? mate.heroes.map((h, i) =>
            row(
              h.name,
              heroLine(h),
              ...(busy(h)
                ? [make("span", "Đang chơi")]
                : [
                    button("Vào đội", () => {
                      pick = null;
                      join(mate, i);
                      refresh();
                    }),
                  ]),
            ),
          )
        : [
            make(
              "p",
              "Tài khoản này chưa có nhân vật. Hãy đổi nhân vật ở Cài đặt, vào tài khoản này và tạo trước.",
            ),
          ]),
    );
  }
  function show() {
    drawn = "";
    pick = null;
    draw();
    if (!$("team").open) $("team").showModal();
  }
  // Lời mời từ người khác
  function welcome(from) {
    invited = from && { ...from, until: performance.now() + 28000 };
    $("invite").hidden = !from;
    if (from) $("inviteText").textContent = from.name + " mời bạn vào đội";
  }
  $("inviteYes").onclick = () => {
    order({ party: "yes" });
    welcome(null);
  };
  $("inviteNo").onclick = () => {
    order({ party: "no" });
    welcome(null);
  };
  // Đang chọn tài khoản hay nhân vật thì X lùi một bước, còn lại thì đóng bảng
  $("teamClose").onclick = () => {
    if (pick?.mate) {
      pick.mate.ws.close();
      accounts();
    } else if (pick) back();
    else $("team").close();
  };
  $("team").onclose = () => {
    pick?.mate?.ws.close();
    pick = null;
  };
  return {
    show,
    update,
    welcome,
    // Màu trên bản đồ: đồng đội khác người lạ
    ally: (p) => {
      const me = state(seat().id);
      return !!me?.party && p.party?.[0] === me.party[0];
    },
    // Về màn hình đầu: mọi nhân vật đi cùng cũng nghỉ
    dismiss() {
      for (const a of [...mates]) close(a);
      last = null;
      welcome(null);
      $("strip").replaceChildren();
      $("team").close();
    },
  };
}
