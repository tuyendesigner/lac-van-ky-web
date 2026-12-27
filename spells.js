// Hiệu ứng của các nghề có bộ kỹ năng chia hạng, trừ Kỵ Sỹ (nằm trong effects.js).
// Mỗi nghề một danh sách theo thứ tự chủ động trong skills.js. Hàm nhận:
// p chỗ trúng, from tay hoặc chỗ xuất phát, body vị trí người dùng, aim() vị trí mục tiêu lúc này,
// life giây tới lúc trúng, long giây tới nhát cuối, hits giây của từng nhát, radius, length, rank,
// blade() trả [mũi, gốc] của vũ khí.
export function spells(kit) {
  const {
    T,
    burst,
    flash,
    ring,
    rune,
    scorch,
    rift,
    ribbon,
    rays,
    blade,
    pillar,
    cluster,
    shards,
    spike,
    rockSet,
    swirl,
    later,
  } = kit;
  const V = (p, y) => new T.Vector3(p.x, y, p.z),
    soon = (t, fn) => later(Math.max(0, t), fn),
    faceTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  // Vệt sáng bám vũ khí suốt đòn
  const trail = (edge, hue, life) => edge && ribbon(edge, hue, life + 0.12);
  // Cú trúng: chớp trắng, quầng màu, tia nhọn, tàn lửa
  function impact(b, [core, hue, warm], big = 1) {
    const low = V(b, 0.9);
    flash(low, 0xffffff, 3 * big, 0.12);
    flash(low, hue, 4.6 * big, 0.28);
    rays(b, core, 2.6 * big, 0.35);
    burst(low, warm, Math.round(18 * big), 7 * big ** 0.5, 0.28, 0.45, 8, 2);
  }
  // Nhát chém trăng khuyết ở chỗ mục tiêu; i đổi hướng nghiêng
  const slash = (b, hue, big, i, extra) =>
    blade(b, hue, big, 0.28, {
      tilt: i % 2 ? -0.9 : 0.9,
      turn: i * 2.1,
      spin: 4.4,
      strength: 1,
      ...extra,
    });
  // Nổ đất: đá trồi, vết cháy, sóng tròn
  function quake(p, [core, hue, warm], radius, rocks = true) {
    const low = V(p, 0.5);
    flash(low, 0xffffff, 3.5 + radius, 0.15);
    flash(low, hue, 5 + radius * 1.4, 0.34);
    rays(p, core, 2 + radius * 0.8, 0.45);
    for (let i = 0; i < 2; i++)
      ring(p, i ? warm : hue, 0.4, radius * (1.1 + i * 0.3), 0.5, i * 0.07);
    burst(low, warm, 30, 5 + radius, 0.34, 0.6, 9, 3.5);
    if (rocks)
      cluster("rock", p, radius * 0.8, 1.2, 0, () =>
        shards(34, spike, rockSet),
      );
    scorch(p, radius * 0.8);
    rift(p, hue, radius * 1.05);
  }
  // Phép bổ trợ: vòng chữ dưới chân, cột sáng, hạt bốc quanh người
  function bless(body, life, [core, hue, warm], far = 3) {
    rune(body, hue, Math.min(far, 6), 1.5);
    swirl(body, [hue, warm], life + 0.2, {
      radius: 2.2,
      inward: 5,
      rise: 1.6,
      rate: 170,
      speed: 4,
    });
    soon(life, () => {
      pillar(body, hue, 1.2, 5.5, 1, 0, body);
      pillar(body, core, 0.5, 7, 0.8, 0.06, body);
      for (let i = 0; i < 3; i++)
        ring(body, [core, hue, warm][i], 0.5, far * 1.2, 0.8, i * 0.14);
      rays(body, warm, 3, 0.6);
      swirl(body, [hue, warm], 1.1, {
        radius: 1.4,
        rise: 4.4,
        rate: 140,
        speed: 5,
      });
    });
  }

  // ---------- Chiến Binh: lửa cam, vàng thau, đỏ máu ----------
  const fire = [0xffe9a0, 0xff6a14, 0xffb02c],
    blood = [0xffc0a0, 0xe8141c, 0xff6a3c],
    gold = [0xfff4c8, 0xf0a010, 0xffd25a],
    iron = [0xe8f6ff, 0x2f8cff, 0x9fdcff];
  const fighter = [
    // Cuồng Loạn: chém loạn, máu bắn từ chính mình
    ({ body, aim, long, hits, blade: edge }) => {
      trail(edge, blood[1], long);
      burst(V(body, 1.1), blood[1], 16, 3, 0.3, 0.5, 6, 1);
      hits.forEach((t, i) =>
        soon(t - 0.04, () => {
          const b = aim();
          slash(b, i % 2 ? blood[2] : blood[1], 2, i);
          impact(b, blood, 0.8);
        }),
      );
    },
    // Mãnh Kích: một nhát bổ nặng
    ({ body, aim, life, blade: edge }) => {
      trail(edge, fire[1], life);
      swirl(body, [fire[1], fire[2]], life, {
        radius: 1.8,
        inward: 5,
        rate: 120,
        speed: 3,
      });
      soon(life - 0.04, () => {
        const b = aim();
        blade(b, fire[2], 2.6, 0.32, {
          tilt: 1.35,
          turn: faceTo(body, b),
          spin: 2.6,
          strength: 1,
        });
        impact(b, fire, 1.35);
        ring(b, fire[1], 0.3, 2.8, 0.4);
        scorch(b, 1.6);
      });
    },
    // Tam Kích: ba vệt cam nối nhau, vệt sau lớn hơn
    ({ aim, long, hits, blade: edge }) => {
      trail(edge, gold[1], long);
      hits.forEach((t, i) =>
        soon(t - 0.04, () => {
          const b = aim();
          for (let k = 0; k < 2; k++)
            slash(b, k ? gold[0] : fire[1], 2 + i * 0.45 - k * 0.3, i, {
              y: 0.7 + i * 0.25,
            });
          impact(b, gold, 0.9 + i * 0.2);
          ring(b, gold[1], 0.3, 2 + i * 0.6, 0.35);
        }),
      );
    },
    // Bạo Trảm: vệt thép xanh hất từ đất lên
    ({ body, aim, life, blade: edge }) => {
      trail(edge, iron[1], life + 0.2);
      soon(life - 0.06, () => {
        const b = aim(),
          turn = faceTo(body, b);
        for (let i = 0; i < 3; i++)
          blade(b, iron[i], 2.4 + i * 0.35, 0.36, {
            y: 0.6 + i * 0.4,
            tilt: -1.2,
            turn: turn - 1.4 + i * 0.2,
            spin: 5,
            strength: 1,
          });
        impact(b, iron, 1.2);
        pillar(b, iron[1], 0.5, 5, 0.4);
        burst(V(b, 0.3), fire[2], 16, 5, 0.26, 0.6, 6, 5);
      });
    },
    // Gầm Vang: sóng âm nhiều lớp
    ({ body, life, radius }) => {
      swirl(body, [gold[1], gold[0]], life, {
        radius: 2.4,
        inward: 8,
        rise: 1,
        rate: 160,
        speed: 1,
      });
      soon(life, () => {
        flash(V(body, 1.9), gold[0], 4, 0.4);
        for (let i = 0; i < 5; i++) {
          ring(body, gold[i % 3], 0.6, radius * 1.15, 0.6, i * 0.1);
          blade(body, gold[(i + 1) % 3], radius * (0.4 + i * 0.16), 0.5, {
            y: 1.7 - i * 0.15,
            turn: i * 1.6,
            spin: 1,
            wait: i * 0.08,
          });
        }
        rays(body, gold[2], radius * 0.9, 0.7);
        burst(V(body, 0.2), 0xc8a878, 34, radius * 2, 0.5, 0.7, 2, 0.6);
      });
    },
    // Chiến Thần Nộ: rìu cháy nổ thành cột lửa
    ({ p, body, life, radius, blade: edge }) => {
      trail(edge, fire[1], life);
      swirl(body, fire, life, {
        radius: 1.6,
        inward: 3,
        rise: 4,
        rate: 220,
        speed: 5,
        big: 0.42,
      });
      soon(life, () => {
        quake(p, fire, radius);
        pillar(p, fire[1], radius * 0.5, 6.5, 0.7);
        pillar(p, fire[0], radius * 0.22, 8, 0.55);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.047;
          pillar(
            {
              x: p.x + Math.cos(a) * radius * 0.75,
              z: p.z + Math.sin(a) * radius * 0.75,
            },
            i % 2 ? fire[2] : fire[1],
            0.35,
            3,
            0.6,
            0.05 + i * 0.03,
          );
        }
        swirl(p, fire, 0.8, {
          radius,
          rise: 4,
          rate: 170,
          speed: 3,
          big: 0.45,
        });
      });
    },
    // Tập Trung: vòng tròn đồng tâm thu vào người
    ({ body, life }) => {
      bless(body, life, gold);
      for (let i = 0; i < 4; i++) ring(body, gold[i % 3], 4, 0.4, 0.5, i * 0.1);
    },
    // Phục Hận: hai lưỡi bắt chéo
    ({ aim, life, long, blade: edge }) => {
      trail(edge, fire[1], long);
      [-1, 1].forEach((side, i) =>
        soon(life - 0.12 + i * 0.12, () => {
          const b = aim();
          blade(b, side < 0 ? blood[1] : iron[0], 2.7, 0.4, {
            tilt: side * 1.1,
            turn: side * 1.2,
            spin: side * 4.2,
            strength: 1,
          });
          impact(b, i ? fire : blood, 1.05);
        }),
      );
      soon(life + 0.06, () => ring(aim(), fire[1], 0.3, 3.2, 0.45));
    },
    // Tốc Phủ: gió xanh lướt quanh người
    ({ body, life }) => {
      bless(body, life, iron);
      for (let i = 0; i < 6; i++)
        blade(body, iron[i % 3], 1.3 + i * 0.12, 0.55, {
          y: 0.3 + i * 0.35,
          turn: i * 1.7,
          spin: 9,
          wait: life * 0.5 + i * 0.07,
          strength: 1,
          follow: body,
        });
    },
    // Toái Cốt: hai nhát nghiền, đá vụn bắn tung
    ({ aim, long, hits, blade: edge }) => {
      trail(edge, fire[1], long);
      hits.forEach((t, i) =>
        soon(t - 0.03, () => {
          const b = aim();
          slash(b, i % 2 ? fire[2] : fire[1], 2.4, i);
          impact(b, fire, 1);
          burst(V(b, 0.8), 0xf4ead0, 12, 6, 0.24, 0.6, 12, 4);
          if (i === hits.length - 1) quake(b, fire, 1.9);
        }),
      );
    },
    // Hủy Diệt: vòng xoắn vàng siết lại rồi nổ
    ({ p, body, life, radius, blade: edge }) => {
      trail(edge, gold[1], life);
      burst(V(body, 0.2), 0xc8a878, 16, 3, 0.35, 0.5);
      for (let i = 0; i < 4; i++)
        blade(p, gold[i % 3], radius * (1.1 - i * 0.18), life, {
          y: 0.4 + i * 0.5,
          tilt: 0.3 * (i % 2 ? 1 : -1),
          turn: i * 1.5,
          spin: 8,
          strength: 0.8,
        });
      soon(life, () => {
        quake(p, gold, radius * 1.15);
        rays(p, fire[1], radius * 2, 0.6);
        pillar(p, gold[1], 0.9, 7, 0.55);
      });
    },
    // Cuồng Chiến
    ({ body, life }) => {
      bless(body, life, fire);
      soon(life, () => burst(V(body, 1), blood[1], 26, 5, 0.4, 0.7, -2, 2));
    },
    // Lốc Rìu: phễu lửa quay quanh người
    ({ body, long, radius }) => {
      for (let t = 0; t < long; t += 0.2)
        soon(t, () => {
          for (let i = 0; i < 4; i++)
            blade(body, fire[(i + 1) % 3], radius * (0.55 + i * 0.16), 0.46, {
              y: 0.35 + i * 0.5,
              tilt: 0.14 * Math.sin(i * 2 + t * 8),
              turn: i * 1.7 + t * 9,
              spin: 10 - i,
              strength: 1,
              follow: body,
            });
        });
      swirl(body, [fire[1], fire[2], 0xc89a70], long, {
        radius,
        inward: 2,
        rise: 3,
        rate: 220,
        speed: 9,
        big: 0.36,
      });
      soon(long, () => ring(body, fire[1], 0.6, radius * 1.25, 0.5));
    },
    // Giáng Địa: vệt sáng thẳng đứng xuyên đất
    ({ p, body, life, radius, blade: edge }) => {
      trail(edge, fire[1], life);
      rune(p, fire[1], radius * 1.1, life + 0.4);
      pillar(p, fire[2], 0.35, 11, life + 0.1);
      soon(life - 0.03, () => {
        blade(p, fire[0], 3.6, 0.4, {
          y: 1.6,
          tilt: 1.45,
          turn: faceTo(body, p),
          spin: 2.4,
          strength: 1,
        });
        quake(p, fire, radius * 1.3);
        pillar(p, 0xffffff, 0.4, 12, 0.4);
        pillar(p, fire[1], 1, 9, 0.6);
        // Vết nứt chạy ra bốn phía
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785,
            far = radius * (0.9 + (i % 2) * 0.5);
          pillar(
            { x: p.x + Math.cos(a) * far, z: p.z + Math.sin(a) * far },
            fire[1 + (i % 2)],
            0.22,
            1.8,
            0.5,
            0.05 + (i % 3) * 0.04,
          );
        }
      });
    },
    // Xung Kích: vệt lửa kéo dài theo đường lao
    ({ from, body, life, radius, aim }) => {
      const a = V(from, 0.6);
      swirl(body, fire, life, {
        radius: 1,
        inward: 2,
        rise: 1.5,
        rate: 260,
        speed: 2,
        big: 0.5,
      });
      soon(life - 0.02, () => {
        const b = aim(),
          steps = 7;
        for (let i = 0; i <= steps; i++) {
          const k = i / steps,
            q = { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
          burst(V(q, 0.4), fire[1 + (i % 2)], 7, 3, 0.42, 0.5, 1, 1);
          ring(q, fire[1], 0.2, 1.5, 0.35, k * 0.08);
        }
        quake(b, fire, Math.min(radius, 3.4), false);
        for (let i = 0; i < 3; i++)
          ring(b, fire[i], 0.5, radius * 1.1, 0.55, i * 0.09);
      });
    },
    // Tử Vong Trảm: bay xoáy, mỗi nhát một vành máu, nhát cuối nổ lớn
    ({ body, life, long, hits, radius, blade: edge }) => {
      trail(edge, blood[1], long);
      rune(body, blood[1], Math.min(radius, 8), long + 0.3);
      swirl(body, [blood[1], blood[2]], life, {
        radius: 3.4,
        inward: 9,
        rise: 2,
        rate: 220,
        speed: 3,
      });
      hits.forEach((t, i) =>
        soon(t - 0.08, () => {
          for (let k = 0; k < 2; k++)
            blade(body, k ? fire[1] : blood[1], radius * (0.7 + k * 0.3), 0.4, {
              y: 0.5 + ((i + k) % 3) * 0.55,
              tilt: 0.22 * ((i % 3) - 1),
              turn: i * 2.2 + k * 3.1,
              spin: 7,
              strength: 1,
              follow: body,
            });
          ring(body, blood[1 + (i % 2)], 0.8, radius, 0.4);
        }),
      );
      soon(long, () => {
        quake(body, blood, radius * 0.55);
        rays(body, fire[2], radius * 1.2, 0.7);
        ring(body, blood[1], 0.6, radius * 1.3, 0.6);
        burst(V(body, 0.6), blood[2], 44, radius * 1.8, 0.4, 0.7, 7, 3);
      });
    },
    // Huyết Cuồng
    ({ body, life }) => {
      bless(body, life, blood, 4);
      soon(life, () => {
        pillar(body, blood[1], 1.8, 8, 1.2, 0, body);
        swirl(body, [blood[1], 0x7a0810, fire[1]], 1.6, {
          radius: 1.7,
          rise: 5,
          rate: 220,
          speed: 6,
          big: 0.46,
        });
      });
    },
  ];
  // ---------- Hiệp Sỹ: thép xanh, thánh quang vàng trắng ----------
  const holy = [0xfffbe0, 0xffc83c, 0xffe9a0],
    azure = [0xf0f8ff, 0x2f7cff, 0x8accff],
    soul = [0xe0f4ff, 0x4a5cff, 0x9a8cff];
  // Thập tự sáng nằm trên đất
  function cross(p, hue, size, life, wait = 0) {
    for (let i = -3; i <= 3; i++)
      for (const [dx, dz] of i
        ? [
            [i, 0],
            [0, i],
          ]
        : [[0, 0]])
        pillar(
          { x: p.x + dx * size * 0.33, z: p.z + dz * size * 0.33 },
          hue,
          size * 0.16,
          1.6 + (3 - Math.abs(i)) * 1.1,
          life,
          wait + Math.abs(i) * 0.03,
        );
  }
  // Kiếm sáng khổng lồ rơi từ trời, cắm xuống lúc wait
  function skySword(p, hue, size, wait, stay = 0.7) {
    const o = kit.take("thanh-kiem", () => {
        const g = new T.Group(),
          look = () => kit.tinted();
        const s = new T.Shape();
        s.moveTo(0, 0);
        s.lineTo(0.22, 0.6);
        s.lineTo(0.17, 3);
        s.lineTo(-0.17, 3);
        s.lineTo(-0.22, 0.6);
        const flat = new T.ShapeGeometry(s),
          hilt = new T.BoxGeometry(1.1, 0.16, 0.16).translate(0, 3.05, 0),
          grip = new T.CylinderGeometry(0.07, 0.07, 0.8).translate(0, 3.5, 0);
        for (const turn of [0, Math.PI / 2]) {
          const m = new T.Mesh(flat, look());
          m.rotation.y = turn;
          g.add(m);
        }
        g.add(new T.Mesh(hilt, look()), new T.Mesh(grip, look()));
        return g;
      }),
      fall = 0.24,
      life = fall + stay;
    o.children.forEach((m, i) => m.material.color.set(i < 2 ? hue : 0xffd060));
    o.scale.setScalar(size);
    kit.run(
      o,
      life,
      (k) => {
        const t = k * life,
          drop = Math.max(0, 1 - t / fall);
        o.position.set(p.x, drop * 9 - 0.25 * size, p.z);
        o.rotation.y = drop * 2;
        for (const m of o.children)
          m.material.opacity = Math.min(1, t * 9, (life - t) * 4);
      },
      null,
      Math.max(0, wait - fall),
    );
  }
  // Vòng khiên sáng dựng quanh người
  function shields(body, hue, life, n = 4) {
    for (let i = 0; i < n; i++) {
      const o = kit.take("tam-khien", () => {
        const s = new T.Shape();
        s.moveTo(0, 0.62);
        s.quadraticCurveTo(0.24, 0.46, 0.46, 0.46);
        s.quadraticCurveTo(0.48, -0.24, 0, -0.66);
        s.quadraticCurveTo(-0.48, -0.24, -0.46, 0.46);
        s.quadraticCurveTo(-0.24, 0.46, 0, 0.62);
        const g = new T.Group(),
          plate = new T.ShapeGeometry(s);
        for (const k of [1, 0.68]) {
          const m = new T.Mesh(plate, kit.tinted());
          m.scale.setScalar(k);
          m.position.z = (1 - k) * 0.1;
          g.add(m);
        }
        return g;
      });
      o.children[0].material.color.set(hue);
      o.children[1].material.color.set(0xffffff);
      kit.run(o, life, (k) => {
        const a = (i / n) * 6.283 + k * 5;
        o.position.set(
          body.x + Math.sin(a) * 1.35,
          1.15,
          body.z + Math.cos(a) * 1.35,
        );
        o.rotation.y = a;
        const show = Math.min(1, k * 8, (1 - k) * 4);
        o.children[0].material.opacity = show * 0.85;
        o.children[1].material.opacity = show * 0.35;
      });
    }
  }
  const knight = [
    // Kiếm Khí
    ({ body, from, p, life, length, blade: edge }) => {
      trail(edge, azure[1], life);
      kit.lance({ from: body, p, life, length }, azure, 1.1);
      soon(life - 0.05, () => {
        for (let i = 0; i < 5; i++) {
          const k = (i + 1) / 5,
            far = Math.hypot(p.x - body.x, p.z - body.z) || 1,
            q = {
              x: body.x + ((p.x - body.x) / far) * length * k,
              z: body.z + ((p.z - body.z) / far) * length * k,
            };
          blade(q, azure[1 + (i % 2)], 1.5, 0.3, {
            y: 0.9,
            tilt: 0.25,
            turn: faceTo(body, p) - 0.6,
            spin: 1.4,
            wait: i * 0.05,
            strength: 1,
          });
        }
      });
    },
    // Thánh Thể
    ({ body, life }) => {
      bless(body, life, holy);
      soon(life, () => cross(body, azure[1], 2, 0.8));
    },
    // Song Trảm
    ({ aim, long, hits, blade: edge }) => {
      trail(edge, azure[1], long);
      hits.forEach((t, i) =>
        soon(t - 0.04, () => {
          const b = aim();
          slash(b, azure[1 + (i % 2)], 2.1, i);
          impact(b, azure, 0.8);
        }),
      );
    },
    // Thánh Dũng: cả đội
    ({ body, life }) => {
      bless(body, life, holy, 6);
      soon(life, () => {
        for (let i = 0; i < 4; i++)
          ring(body, holy[i % 3], 0.8, 14, 1, i * 0.12);
        skySword(body, holy[2], 0.9, 0.1, 0.8);
      });
    },
    // Hoành Tảo
    ({ body, life, radius, blade: edge }) => {
      trail(edge, azure[1], life + 0.1);
      soon(life - 0.12, () => {
        for (let i = 0; i < 3; i++)
          blade(body, azure[(i + 1) % 3], radius * (0.8 + i * 0.12), 0.42, {
            y: 0.6 + i * 0.35,
            turn: i * 2.1,
            spin: 7,
            strength: 1,
            follow: body,
          });
        ring(body, azure[1], 0.6, radius * 1.1, 0.45);
        burst(V(body, 0.4), azure[2], 26, radius * 2, 0.3, 0.45, 5, 1);
      });
    },
    // Xuyên Tâm Kiếm
    ({ body, p, life, length, blade: edge }) => {
      trail(edge, azure[2], life);
      kit.lance(
        { from: body, p, life, length },
        [0xffffff, azure[1], azure[2]],
        0.85,
      );
      soon(life, () => {
        impact(V(p, 0.9), azure, 1);
        for (let i = 0; i < 3; i++)
          ring(p, azure[i], 0.2, 1.6 + i * 0.5, 0.35, i * 0.06);
      });
    },
    // Kiên Tâm
    ({ body, life }) => {
      bless(body, life, azure);
      soon(life, () => shields(body, azure[1], 1.1));
    },
    // Hộ Mệnh Thuẫn
    ({ body, life }) => {
      bless(body, life, holy);
      soon(life, () => {
        shields(body, holy[1], 1.2, 6);
        ring(body, azure[1], 0.5, 3.4, 0.7, 0.1);
      });
    },
    // Thánh Chú: chuỗi vòng chữ quấn mục tiêu
    ({ body, aim, life }) => {
      swirl(body, holy, life, {
        radius: 1.6,
        inward: 3,
        rise: 3,
        rate: 130,
        speed: 3,
      });
      soon(life, () => {
        const b = aim();
        rune(b, holy[1], 2.4, 1.4);
        cross(b, holy[1], 1.4, 0.9);
        swirl(b, [holy[1], 0xff9ad8, holy[0]], 1.2, {
          radius: 1.1,
          rise: 3,
          rate: 150,
          speed: 5,
        });
      });
    },
    // Thập Tự Trảm
    ({ p, aim, life, radius, blade: edge }) => {
      trail(edge, holy[1], life + 0.1);
      soon(life - 0.06, () => {
        const b = aim();
        slash(b, holy[1], 2.6, 0, { tilt: 0, turn: -0.8 });
        slash(b, azure[1], 2.6, 1, { tilt: 1.5, turn: 0 });
        impact(b, holy, 1.2);
        cross(p, holy[1], radius * 0.9, 0.7);
        ring(p, azure[1], 0.4, radius * 1.3, 0.5);
      });
    },
    // Công Lý Kiếm
    ({ p, life, radius, blade: edge }) => {
      trail(edge, azure[1], life);
      rune(p, azure[1], Math.min(radius, 7), life + 0.5);
      skySword(p, azure[0], 1.5, life);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        skySword(
          {
            x: p.x + Math.cos(a) * radius * 0.62,
            z: p.z + Math.sin(a) * radius * 0.62,
          },
          azure[2],
          0.75,
          life + 0.05 + i * 0.04,
          0.5,
        );
      }
      soon(life, () => {
        quake(p, azure, radius * 0.5);
        for (let i = 0; i < 3; i++)
          ring(p, azure[i], 0.6, radius * 1.1, 0.6, i * 0.09);
      });
    },
    // Thiên Thuẫn
    ({ body, life }) => {
      bless(body, life, azure);
      soon(life, () => {
        shields(body, holy[1], 1.3, 8);
        pillar(body, azure[2], 1.6, 4, 1.2, 0, body);
      });
    },
    // Thiên Ân
    ({ body, life }) => {
      bless(body, life, holy);
      skySword(body, holy[2], 0.8, life + 0.05, 0.8);
    },
    // Thần Kiếm Vũ
    ({ body, aim, long, hits, blade: edge }) => {
      trail(edge, holy[1], long);
      hits.forEach((t, i) =>
        soon(t - 0.05, () => {
          const b = aim();
          kit.lance(
            {
              from: body,
              p: b,
              life: 0.12,
              length: Math.hypot(b.x - body.x, b.z - body.z) + 0.8,
            },
            i % 2 ? azure : holy,
            0.6,
          );
          slash(b, i % 2 ? azure[1] : holy[1], 2 + (i % 3) * 0.3, i);
          impact(b, i % 2 ? azure : holy, 0.75);
        }),
      );
      soon(long, () => {
        const b = aim();
        cross(b, holy[1], 1.6, 0.6);
        ring(b, azure[1], 0.4, 3, 0.5);
      });
    },
    // Đoạt Hồn: linh hồn bị rút khỏi quái
    ({ body, aim, life, blade: edge }) => {
      trail(edge, soul[1], life);
      swirl(body, soul, life, {
        radius: 2.2,
        inward: 6,
        rise: 2,
        rate: 190,
        speed: 4,
      });
      soon(life, () => {
        const b = aim();
        blade(b, soul[1], 3.2, 0.45, {
          y: 1.3,
          tilt: 1.3,
          turn: faceTo(body, b),
          spin: 3,
          strength: 1,
        });
        blade(b, soul[0], 2.7, 0.4, {
          y: 1.3,
          tilt: 1.3,
          turn: faceTo(body, b),
          spin: 3,
          strength: 1,
        });
        quake(b, soul, 1.8, false);
        pillar(b, soul[1], 0.8, 7, 0.8);
        swirl(b, [soul[1], soul[2], 0xffffff], 1.2, {
          radius: 0.8,
          rise: 7,
          rate: 220,
          speed: 3,
          big: 0.42,
        });
      });
    },
    // Nguyệt Khuyết: vầng trăng lớn quét ngang
    ({ body, p, aim, life, radius, blade: edge }) => {
      trail(edge, azure[1], life + 0.15);
      swirl(body, azure, life, {
        radius: 1.2,
        inward: 2,
        rise: 1.5,
        rate: 200,
        speed: 3,
      });
      soon(life - 0.08, () => {
        const b = aim(),
          turn = faceTo(p, b);
        for (let i = 0; i < 4; i++)
          blade(b, azure[(i + 1) % 3], radius * (0.55 + i * 0.16), 0.55, {
            y: 0.5 + i * 0.25,
            tilt: 0.08 * i,
            turn: turn - 2 + i * 0.12,
            spin: 4.2,
            strength: 1,
            wait: i * 0.04,
          });
        flash(V(b, 1), azure[1], radius, 0.35);
        ring(b, azure[2], 0.6, radius * 1.1, 0.6);
        burst(V(b, 0.6), azure[0], 34, radius * 1.6, 0.3, 0.6, 4, 2);
      });
    },
    // Thánh Kiếm
    ({ p, body, life, radius }) => {
      swirl(body, holy, life, {
        radius: 1.6,
        inward: 2,
        rise: 5,
        rate: 180,
        speed: 3,
      });
      rune(p, holy[1], radius * 1.5, life + 0.7);
      pillar(p, holy[2], 0.6, 11, life + 0.2);
      skySword(p, holy[0], 1.6, life, 0.9);
      soon(life, () => {
        quake(p, holy, radius);
        cross(p, holy[1], radius * 1.2, 0.9);
        pillar(p, holy[1], 1.3, 10, 0.8);
        rays(p, holy[1], radius * 2.4, 0.7);
      });
    },
    // Thánh Phúc
    ({ body, life }) => {
      bless(body, life, holy, 5);
      soon(life, () => {
        cross(body, holy[1], 3, 1.1);
        for (let i = 0; i < 4; i++) {
          const a = i * 1.571 + 0.78;
          skySword(
            { x: body.x + Math.cos(a) * 2.4, z: body.z + Math.sin(a) * 2.4 },
            holy[2],
            0.7,
            0.2 + i * 0.07,
            0.8,
          );
        }
      });
    },
  ];

  // ---------- Cung Thủ: gió lục, lửa cam, sét xanh, hoa lá ----------
  const wind = [0xf0ffe0, 0x4cc83c, 0xb4f08a],
    storm = [0xf4faff, 0x3a7cff, 0xa8d0ff],
    leaf = [0xf8ffd0, 0x38b048, 0xff9ac8];
  // Bắn một mũi: chớp ở dây cung, vệt sáng theo tên, trúng lúc t
  function shoot(from, aim, t, [core, hue, warm], hit, big = 1, arc = 0.2) {
    const fly = Math.min(0.24, Math.max(0.1, t));
    soon(t - fly, () => {
      flash(from, hue, 1.4 * big, 0.14);
      flash(from, core, 0.7 * big, 0.1);
      const start = from.clone();
      streak(start, aim, fly, hue, 0.16 * big, arc);
      streak(start, aim, fly, core, 0.07 * big, arc);
      kit.arrow(
        start,
        aim,
        fly,
        () => {
          const q = aim();
          impact(q, [core, hue, warm], 0.7 * big);
          hit?.(q);
        },
        0,
        arc,
      );
    });
  }
  // Đuôi sáng kéo sau mũi tên
  function streak(start, aim, life, hue, wide, arc = 0) {
    const o = kit.take("duoi-ten", () => {
        const g = new T.Group();
        // Đầu rộng và đậm, đuôi nhọn và tan dần, hai mép mềm
        const flat = new T.BufferGeometry()
          .setAttribute(
            "position",
            new T.Float32BufferAttribute(
              [-0.5, 0, 0, 0, 0, 0.12, 0.5, 0, 0, 0, 0, -1],
              3,
            ),
          )
          .setAttribute(
            "color",
            new T.Float32BufferAttribute(
              [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0],
              4,
            ),
          )
          .setIndex([0, 1, 3, 1, 2, 3]);
        for (const turn of [0, Math.PI / 2])
          g.add(
            new T.Mesh(
              flat.clone().rotateZ(turn),
              kit.tinted({ vertexColors: true }),
            ),
          );
        return g;
      }),
      goal = new T.Vector3(),
      long = life + 0.18;
    for (const m of o.children) m.material.color.set(hue);
    kit.run(o, long, (k) => {
      const t = Math.min(1, (k * long) / life),
        fade = Math.max(0, (k * long - life) / 0.18);
      goal.copy(aim());
      o.position.lerpVectors(start, goal, t);
      o.position.y += Math.sin(Math.PI * t) * arc;
      // Mặt trước hướng theo đường bay, đuôi kéo về sau
      o.lookAt(goal.sub(start).add(o.position));
      const far = start.distanceTo(o.position);
      o.scale.set(
        wide * 3.4,
        wide * 3.4,
        Math.max(0.01, Math.min(far, 3.2) * (1 - fade)),
      );
      for (const m of o.children) m.material.opacity = 0.9 * (1 - fade);
    });
  }
  // Mưa tên trút xuống vùng quanh p, trúng rải rác quanh lúc life
  function volleyRain(p, radius, life, hues, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = radius * 0.9 * Math.sqrt((i + 0.5) / n),
        to = new T.Vector3(p.x + Math.cos(a) * r, 0.1, p.z + Math.sin(a) * r),
        from = to.clone().add(new T.Vector3(-2, 10, 1.4)),
        wait = Math.max(0, life - 0.24) + (i % 9) * 0.04;
      soon(wait, () => {
        streak(from, () => to, 0.2, hues[1], 0.11);
        streak(from, () => to, 0.2, hues[0], 0.05);
        kit.arrow(
          from,
          () => to,
          0.2,
          () => {
            flash(to, hues[1], 1.8, 0.18);
            burst(to, hues[2], 6, 3.4, 0.24, 0.35, 8, 2);
            if (i % 3 === 0) ring(to, hues[1], 0.1, 1.1, 0.3);
          },
          0,
          0,
        );
      });
    }
  }
  // Chim ưng sáng lượn một vòng quanh người
  function hawk(body, hue, life, wait = 0) {
    const o = kit.take("ung-sang", kit.phoenix);
    kit.run(
      o,
      life,
      (k) => {
        const a = k * 9.4,
          r = 1.9 - k * 0.5;
        o.position.set(
          body.x + Math.cos(a) * r,
          1 + k * 2.6,
          body.z + Math.sin(a) * r,
        );
        o.rotation.set(-0.25, -a, 0);
        o.scale.setScalar(0.5 * Math.min(1, k * 6, (1 - k) * 6));
        const flap = Math.sin(k * 40) * 0.6;
        o.wings[0].rotation.z = -flap;
        o.wings[1].rotation.z = flap;
      },
      null,
      wait,
    );
    swirl(body, [hue, 0xfff0b0], life, {
      radius: 1.8,
      rise: 3,
      rate: 90,
      speed: 5,
    });
  }
  const archer = [
    // Linh Ưng
    ({ body, life }) => {
      bless(body, life, wind);
      hawk(body, wind[1], 1.5);
    },
    // Phong Tiễn
    ({ from, aim, hits }) => {
      hits.forEach((t, i) =>
        shoot(
          from,
          aim,
          t,
          wind,
          (q) => ring(q, wind[1], 0.2, 1.7, 0.3),
          1.1,
          0.1 + (i % 2) * 0.3,
        ),
      );
    },
    // Chuẩn Tâm: vòng ngắm khép lại trên mục tiêu
    ({ body, from, aim, life, hits }) => {
      const b = aim();
      for (let i = 0; i < 3; i++) ring(b, gold[i], 2.6, 0.3, life, i * 0.07);
      swirl(body, [gold[1], gold[0]], life, {
        radius: 1.3,
        inward: 3,
        rate: 120,
        speed: 3,
      });
      for (const t of hits)
        shoot(from, aim, t, gold, (q) => rays(q, gold[1], 2.4, 0.35), 1.3, 0);
    },
    // Mãnh Ưng
    ({ body, life }) => {
      bless(body, life, [0xfff0d8, 0xc8843c, 0xffd8a0]);
      hawk(body, 0xc8843c, 1.5);
    },
    // Nộ Tiễn
    ({ from, p, life, radius }) => {
      const up = from.clone().add(new T.Vector3(0.6, 11, -1));
      for (let i = 0; i < 3; i++)
        soon(life * 0.3 + i * 0.05, () => {
          streak(from, () => up, 0.26, fire[1], 0.13);
          kit.arrow(from, () => up, 0.26, null, 0, 0);
        });
      rune(p, fire[1], radius * 1.1, life + 0.5);
      volleyRain(p, radius, life, fire, 24);
      soon(life, () => {
        quake(p, fire, radius * 0.6, false);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.047;
          pillar(
            {
              x: p.x + Math.cos(a) * radius * 0.6,
              z: p.z + Math.sin(a) * radius * 0.6,
            },
            i % 2 ? fire[1] : fire[2],
            0.5,
            2.6,
            0.6,
            i * 0.04,
          );
        }
      });
    },
    // Tiễn Vũ
    ({ from, aim, hits }) => {
      hits.forEach((t, i) =>
        shoot(from, aim, t, i % 2 ? wind : gold, null, 1, 0.1 + (i % 3) * 0.3),
      );
    },
    // Lôi Hỏa Tiễn: mũi lẻ lửa, mũi chẵn sét
    ({ from, aim, hits }) => {
      hits.forEach((t, i) =>
        shoot(
          from,
          aim,
          t,
          i % 2 ? storm : fire,
          (q) => {
            if (i % 2) kit.thunder(q, 0.16, 1);
            else {
              pillar(q, fire[1], 0.6, 2.8, 0.4);
              ring(q, fire[1], 0.2, 2, 0.35);
            }
          },
          1.2,
          i % 2 ? 0.05 : 0.35,
        ),
      );
    },
    // Kim Ưng
    ({ body, life }) => {
      bless(body, life, gold, 4);
      hawk(body, gold[1], 1.7);
      hawk(body, gold[1], 1.5, 0.25);
    },
    // Bạo Tiễn
    ({ from, p, aim, life, radius }) => {
      shoot(from, aim, life - 0.02, fire, null, 1.5, 0.7);
      soon(life, () => {
        kit.boom(p, [0xfff0c0, 0xff6a14, 0xffb02c], radius);
        quake(p, fire, radius * 0.7);
      });
    },
    // Xuyên Vân Tiễn
    (o) => {
      swirl(o.body, wind, o.life, {
        radius: 1.4,
        inward: 4,
        rate: 150,
        speed: 3,
      });
      kit.lance(o, wind, 1.35);
      soon(o.life, () => {
        const far = Math.hypot(o.p.x - o.from.x, o.p.z - o.from.z) || 1;
        for (let i = 1; i < 7; i++) {
          const d = (o.length * i) / 7 / far;
          ring(
            {
              x: o.from.x + (o.p.x - o.from.x) * d,
              z: o.from.z + (o.p.z - o.from.z) * d,
            },
            wind[i % 2 ? 1 : 2],
            0.2,
            1.7,
            0.4,
            i * 0.03,
          );
        }
        impact(o.aim(), wind, 1.2);
      });
    },
    // Gọi Sói
    ({ body, life }) => {
      bless(body, life, [0xe8f0ff, 0x5a7ab8, 0xb0c8f0]);
      soon(life, () => quake(body, [0xe8f0ff, 0x5a7ab8, 0xb0c8f0], 1.6));
    },
    // Phượng Hoàng Tiễn
    ({ body, from, p, aim, life, radius }) => {
      swirl(body, fire, life * 0.6, {
        radius: 1.6,
        inward: 5,
        rate: 220,
        speed: 4,
      });
      rune(p, fire[1], radius * 1.1, life + 0.4);
      const o = kit.take("phoenix", kit.phoenix),
        start = from.clone(),
        look = new T.Vector3();
      kit.run(
        o,
        life * 0.6,
        (k) => {
          look.copy(aim());
          look.y = 0.8;
          o.position.lerpVectors(start, look, k);
          o.position.y += Math.sin(Math.PI * k) * 1.8;
          o.lookAt(look);
          o.scale.setScalar(0.6 + k * 0.9);
          const flap = Math.sin(k * 26) * 0.6;
          o.wings[0].rotation.z = -flap;
          o.wings[1].rotation.z = flap;
          for (let i = 0; i < 4; i++)
            kit.grain(
              o.position.x + kit.spread(0.8),
              o.position.y + kit.spread(0.3),
              o.position.z + kit.spread(0.8),
              kit.spread(1),
              kit.spread(0.8),
              kit.spread(1),
              i % 3 ? fire[1] : gold[2],
              0.55,
              0.6,
              -1,
            );
        },
        () => {
          kit.boom(p, [0xffe6a0, 0xff6a14, 0xffc050], radius);
          quake(p, fire, radius * 0.7, false);
          for (let i = 0; i < 8; i++) {
            const a = i * 0.785;
            pillar(
              {
                x: p.x + Math.cos(a) * radius * 0.6,
                z: p.z + Math.sin(a) * radius * 0.6,
              },
              i % 2 ? fire[1] : fire[2],
              0.6,
              4,
              0.6,
              i * 0.02,
            );
          }
        },
        life * 0.4,
      );
    },
    // Hòa Thiên
    ({ body, life }) => {
      bless(body, life, leaf, 4);
      soon(life, () => petals(body, 2.6, 30));
    },
    // Thoái Tiễn: bật lên cao, bắn dồn xuống
    ({ body, p, aim, life, radius }) => {
      ring(body, storm[1], 0.3, 2.4, 0.4);
      burst(V(body, 0.2), 0xd8d0c0, 20, 4, 0.3, 0.5, 6, 2);
      for (let i = 0; i < 5; i++)
        soon(life - 0.3 + i * 0.03, () =>
          shoot(V(body, 3), aim, 0.2, storm, null, 0.9, i * 0.12),
        );
      soon(life, () => {
        quake(p, storm, radius * 0.55, false);
        for (let i = 0; i < 3; i++)
          ring(p, storm[i], 0.4, radius * 1.1, 0.55, i * 0.09);
      });
    },
    // Lôi Tiễn
    ({ body, from, aim, life, hits }) => {
      swirl(body, storm, life, {
        radius: 1.6,
        inward: 5,
        rate: 180,
        speed: 5,
      });
      for (let i = 0; i < 3; i++)
        soon(life * (0.3 + i * 0.2), () =>
          kit.bolt(V(body, 2.6), from, storm[1], 0.16, 0.08),
        );
      hits.forEach((t, i) =>
        shoot(
          from,
          aim,
          t,
          storm,
          (q) => {
            kit.thunder(q, 0.34 - i * 0.06, 3);
            pillar(q, storm[1], 0.8, 9, 0.35);
            quake(q, storm, 1.6, !i);
          },
          1.7,
          0,
        ),
      );
    },
    // Tự Nhiên Tiễn
    ({ from, p, aim, life, radius }) => {
      rune(p, leaf[1], radius, life + 0.6);
      shoot(from, aim, life, leaf, null, 1.4, 0.5);
      soon(life, () => {
        quake(p, leaf, radius * 0.6, false);
        petals(p, radius, 60);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4,
            r = radius * 0.85 * Math.sqrt((i + 0.5) / 9);
          pillar(
            { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r },
            leaf[i % 3 ? 1 : 2],
            0.4,
            2.4,
            0.7,
            i * 0.03,
          );
        }
        for (let i = 0; i < 3; i++)
          ring(p, leaf[i], 0.4, radius * 1.1, 0.7, i * 0.1);
      });
    },
    // Khóa Trận
    ({ p, life, radius }) => {
      rune(p, 0x8a4cff, radius, life + 1);
      const hue = [0xf0e0ff, 0x8a4cff, 0xffb84c];
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6,
          to = new T.Vector3(
            p.x + Math.cos(a) * radius * 0.92,
            0.1,
            p.z + Math.sin(a) * radius * 0.92,
          ),
          high = to.clone().setY(9),
          wait = life * 0.35 + i * 0.02;
        soon(wait, () => {
          streak(high, () => to, 0.16, hue[1], 0.12);
          kit.arrow(
            high,
            () => to,
            0.16,
            () => flash(to, hue[1], 1.4, 0.2),
            0,
            0,
          );
        });
        pillar(to, hue[i % 2 ? 1 : 2], 0.3, 3.2, 0.9, life * 0.6 + i * 0.02);
      }
      soon(life, () => {
        quake(p, hue, radius * 0.7);
        for (let i = 0; i < 4; i++)
          ring(p, hue[i % 3], radius, 0.4, 0.5, i * 0.08);
      });
    },
  ];
  // Cánh hoa và lá bay tung lên rồi rơi xuống
  function petals(p, radius, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = radius * Math.sqrt((i + 0.5) / n);
      kit.grain(
        p.x + Math.cos(a) * r * 0.5,
        0.4,
        p.z + Math.sin(a) * r * 0.5,
        Math.cos(a) * 2.4,
        3 + (i % 5) * 0.7,
        Math.sin(a) * 2.4,
        leaf[i % 3],
        0.4,
        1.6,
        2.4,
        0.6,
        kit.FORM.leaf,
      );
    }
  }

  // ---------- Pháp Sư: lửa, nước, hư không ----------
  const water = [0xf0faff, 0x1f7cf0, 0x8ad8ff],
    acid = [0xf4ffd0, 0x58d818, 0xb8ff60],
    hollow = [0xf0e0ff, 0x6a2cd8, 0x2ce0b0],
    earth = [0xfff0c0, 0xd86a14, 0xb08850],
    magma = [0xffffe0, 0xff5208, 0xffc040];
  // Tụ phép ở tay: hạt hút vào rồi lóe
  function gather(body, from, life, hues, big = 1) {
    swirl(body, [hues[1], hues[2]], life, {
      radius: 1.7 * big,
      inward: 5,
      rise: 2,
      rate: 150 * big,
      speed: 4,
    });
    flash(from, hues[1], 1.6 * big, life);
  }
  // Cầu phép bay: vệt màu dày, nổ khi tới
  function comet(from, aim, life, hues, big, end, arc = 0.3) {
    const start = from.clone(),
      at = new T.Vector3(),
      // Lửa và hồn hỏa: thân là lưỡi lửa cháy, không cần quả cầu
      burns = ["lua", "hon"].includes(kit.essence(hues[1]));
    if (!burns) streak(start, aim, life, hues[1], 0.26 * big, arc);
    streak(start, aim, life, hues[0], 0.12 * big, arc);
    const ball = kit.take("cau-phep", () => {
      const g = new T.Group();
      for (const r of [0.24, 0.13])
        g.add(new T.Mesh(new T.IcosahedronGeometry(r, 2), kit.tinted()));
      return g;
    });
    ball.scale.setScalar(big);
    ball.children.forEach((m, i) => {
      m.material.color.set(hues[1 - i]);
      m.material.opacity = burns ? 0 : 0.8;
    });
    kit.run(
      ball,
      life,
      (k) => {
        at.lerpVectors(start, aim(), k);
        at.y += Math.sin(Math.PI * k) * arc;
        ball.position.copy(at);
        flash(at, hues[1], 1.5 * big, 0.12);
        if (burns)
          for (let i = 0; i < 5; i++)
            kit.grain(
              at.x + kit.spread(0.09 * big),
              at.y + kit.spread(0.09 * big),
              at.z + kit.spread(0.09 * big),
              kit.spread(0.3),
              0.4,
              kit.spread(0.3),
              hues[1],
              0.46 * big,
              0.36,
              -1.5,
              1,
              kit.FORM.fire,
            );
        for (let i = 0; i < 3; i++)
          kit.grain(
            at.x + kit.spread(0.2 * big),
            at.y + kit.spread(0.2 * big),
            at.z + kit.spread(0.2 * big),
            kit.spread(0.8),
            0.6,
            kit.spread(0.8),
            hues[1 + (i % 2)],
            0.42 * big,
            0.4,
          );
      },
      () => end?.(aim()),
    );
  }
  // Lửa bốc thành vòng quanh p
  function blaze(p, radius, hues, n = 8, tall = 3) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      pillar(
        { x: p.x + Math.cos(a) * radius, z: p.z + Math.sin(a) * radius },
        hues[1 + (i % 2)],
        0.55,
        tall,
        0.6,
        i * 0.025,
      );
    }
  }
  const mage = [
    // Hoán Huyết: máu đỏ rút lên hóa xanh
    ({ body, life }) => {
      swirl(body, [0xff2030, 0xff7060], life + 0.2, {
        radius: 1.6,
        inward: 4,
        rise: 1,
        rate: 200,
        speed: 4,
      });
      ring(body, 0xe81c2c, 2.4, 0.4, 0.4);
      soon(life, () => {
        pillar(body, water[1], 0.9, 4.5, 0.7, 0, body);
        ring(body, water[1], 0.4, 2.6, 0.5);
        swirl(body, [water[1], water[2]], 0.8, {
          radius: 1.2,
          rise: 5,
          rate: 170,
          speed: 5,
        });
      });
    },
    // Hỏa Đạn
    ({ from, aim, life }) => {
      flash(from, fire[1], 1.8, life * 0.5);
      soon(life * 0.35, () =>
        comet(from, aim, life * 0.65, fire, 0.85, (q) => {
          impact(q, fire, 1);
          ring(q, fire[1], 0.2, 1.9, 0.35);
        }),
      );
    },
    // Thiên Đỉnh: năm màu nguyên tố xoay quanh
    ({ body, life }) => {
      bless(body, life, [0xf8fff0, 0x28b878, 0xa8ffd0]);
      soon(life, () => {
        [0xff6a14, 0x2f8cff, 0xffd23c, 0x58d838, 0xb060ff].forEach((hue, i) =>
          swirl(body, [hue, hue], 1.2, {
            radius: 1.2 + i * 0.22,
            rise: 2.6 + i * 0.5,
            rate: 50,
            speed: 6,
          }),
        );
      });
    },
    // Hỏa Cầu
    ({ body, from, p, aim, life, radius }) => {
      gather(body, from, life * 0.4, fire);
      rune(p, fire[1], radius, life + 0.3);
      soon(life * 0.4, () =>
        comet(from, aim, life * 0.6, fire, 1.7, () => {
          kit.boom(p, [0xfff0c0, 0xff5a10, 0xffc050], radius);
          quake(p, fire, radius * 0.65, false);
          blaze(p, radius * 0.6, fire);
        }),
      );
    },
    // Thủy Trụ
    ({ p, life, long, radius }) => {
      rune(p, water[1], radius, long + 0.5);
      swirl(p, [water[1], water[2]], long + 0.6, {
        radius: radius * 0.7,
        inward: 2,
        rise: 6,
        rate: 260,
        speed: 9,
      });
      soon(life, () => {
        pillar(p, water[1], radius * 0.42, 8, 0.9);
        pillar(p, water[2], radius * 0.28, 9, 0.8, 0.05);
        pillar(p, water[0], radius * 0.12, 9.5, 0.7, 0.1);
        quake(p, water, radius * 0.55, false);
        for (let i = 0; i < 4; i++) {
          blade(p, water[1 + (i % 2)], radius * (0.35 + i * 0.16), 0.75, {
            y: 0.5 + i * 0.9,
            turn: i * 1.7,
            spin: 9,
            strength: 1,
          });
          ring(p, water[i % 3], 0.4, radius * 1.1, 0.6, i * 0.1);
        }
        burst(V(p, 0.4), water[2], 46, radius * 1.8, 0.3, 0.8, 7, 6);
      });
    },
    // Phú Linh
    ({ body, life }) => {
      bless(body, life, [0xf0fff8, 0x20b890, 0xb0ffe0], 5);
      soon(life, () => {
        [fire[1], water[1], 0xffe040].forEach((hue, i) => {
          for (let k = 0; k < 2; k++)
            kit.cog(hue, 1.2, (t) => {
              const a = t * 8 + i * 2.09;
              return [
                body.x + Math.cos(a) * (1.6 - k * 0.3),
                1.2 + k * 0.5,
                body.z + Math.sin(a) * (1.6 - k * 0.3),
                0.3,
              ];
            });
          ring(body, hue, 0.5, 14, 0.9, i * 0.15);
        });
        kit.thunder(body, 0.14, 1);
      });
    },
    // Tử Quang
    (o) => {
      gather(o.body, o.from, o.life, acid, 1.1);
      soon(o.life - 0.05, () => {
        const far = Math.hypot(o.p.x - o.from.x, o.p.z - o.from.z) || 1,
          end = new T.Vector3(
            o.from.x + ((o.p.x - o.from.x) / far) * o.length,
            1.1,
            o.from.z + ((o.p.z - o.from.z) / far) * o.length,
          );
        beam(
          o.from.clone(),
          end,
          acid,
          0.42,
          Math.max(0.45, o.long - o.life + 0.25),
        );
        impact(o.aim(), acid, 1.2);
        for (let i = 1; i < 6; i++) {
          const q = o.from.clone().lerp(end, i / 6);
          ring(q, acid[1], 0.2, 1.8, 0.45, i * 0.03);
        }
      });
    },
    // Linh Thuẫn
    ({ body, life }) => {
      bless(body, life, [0xf0ffe8, 0x30b868, 0xb8ffd0]);
      soon(life, () => dome(body, 0x48e890, 1.9, 1.4));
    },
    // Địa Chấn
    ({ body, life, radius }) => {
      rune(body, earth[1], radius, life + 0.5);
      swirl(body, earth, life, {
        radius: radius * 0.8,
        inward: 5,
        rate: 150,
        speed: 3,
      });
      soon(life, () => {
        quake(body, earth, radius * 0.75);
        for (let i = 0; i < 10; i++) {
          const a = i * 2.4,
            r = radius * 0.9 * Math.sqrt((i + 0.6) / 10),
            q = { x: body.x + Math.cos(a) * r, z: body.z + Math.sin(a) * r };
          cluster("rock", q, 1, 1.1, i * 0.03, () =>
            shards(34, spike, rockSet),
          );
          pillar(q, earth[1], 0.35, 2.8, 0.5, i * 0.03);
        }
        for (let i = 0; i < 3; i++)
          ring(body, earth[i], 0.6, radius * 1.1, 0.6, i * 0.1);
      });
    },
    // Linh Trợ
    ({ body, life }) => {
      bless(body, life, [0xf0fff0, 0x38c878, 0xc8ffe0]);
      soon(life, () => {
        for (let i = 0; i < 6; i++)
          kit.cog(i % 2 ? 0x48e890 : 0xe0fff0, 1.4, (t) => {
            const a = t * 7 + i * 1.047;
            return [
              body.x + Math.cos(a) * (2 - t),
              0.6 + t * 2.6,
              body.z + Math.sin(a) * (2 - t),
              0.24,
            ];
          });
      });
    },
    // Vũ Kiếm
    ({ body, life }) => {
      bless(body, life, [0xf0fff8, 0x28b8a0, 0xffa050]);
      skySword(body, 0x9affd8, 0.7, life + 0.05, 0.6);
    },
    // Hỏa Linh
    ({ body, life }) => {
      bless(body, life, magma, 4);
      soon(life, () => {
        ring(body, magma[1], 0.4, 2.6, 0.6);
        scorch(body, 1.3);
        blaze(body, 2, magma);
      });
    },
    // Hỏa Lãng: sóng lửa chạy dọc
    ({ body, from, p, life, length, radius }) => {
      gather(body, from, life, magma, 1.2);
      const far = Math.hypot(p.x - from.x, p.z - from.z) || 1,
        ux = (p.x - from.x) / far,
        uz = (p.z - from.z) / far;
      for (let i = 1; i <= 7; i++)
        soon(life - 0.1 + i * 0.045, () => {
          const d = (length * i) / 7,
            wide = radius * (0.35 + i * 0.09),
            q = { x: from.x + ux * d, z: from.z + uz * d };
          for (const s of [-1, -0.33, 0.33, 1])
            pillar(
              { x: q.x - uz * wide * s, z: q.z + ux * wide * s },
              s * s < 0.5 ? magma[2] : magma[1],
              0.7,
              2.2 + i * 0.28,
              0.55,
            );
          blade(q, magma[1], wide * 1.3, 0.4, {
            y: 0.6,
            turn: Math.atan2(uz, ux) - 1.4,
            spin: 0.6,
            strength: 1,
          });
          burst(V(q, 0.5), magma[2], 12, 5, 0.34, 0.5, 5, 3);
          scorch(q, wide * 0.7);
        });
    },
    // Hỗn Không: không gian xoáy sụp
    ({ p, life, radius }) => {
      rune(p, hollow[1], radius, life + 1.2);
      swirl(p, [hollow[1], hollow[2]], life + 1, {
        radius,
        inward: 6,
        rise: 0.6,
        rate: 300,
        speed: 9,
      });
      for (let i = 0; i < 5; i++)
        ring(p, hollow[1 + (i % 2)], radius, 0.3, 0.6, life * 0.4 + i * 0.12);
      soon(life, () => {
        dome(p, hollow[1], radius * 0.8, 1);
        flash(V(p, 0.8), hollow[1], radius * 1.6, 0.5);
        for (let i = 0; i < 4; i++)
          blade(p, hollow[1 + (i % 2)], radius * (0.4 + i * 0.18), 0.8, {
            y: 0.4 + i * 0.3,
            turn: i * 1.6,
            spin: -8,
            strength: 1,
          });
      });
    },
    // Thiên Thạch
    ({ p, long, hits, radius }) => {
      rune(p, magma[1], radius, long + 0.4);
      hits.forEach((t, i) => {
        const a = i * 2.4,
          r = i ? radius * 0.72 * Math.sqrt(i / hits.length) : 0,
          q = new T.Vector3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r);
        kit.meteor(q, t);
        soon(t, () => {
          quake(q, magma, 1.7 + (i % 3) * 0.4);
          pillar(q, magma[1], 0.8, 4.5, 0.5);
        });
      });
    },
    // Thánh Quang Giáng
    ({ p, life, long, radius }) => {
      const hue = [0xffffff, 0x8a5cff, 0x5ae0ff];
      rune(p, hue[1], radius, long + 0.7);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        pillar(
          {
            x: p.x + Math.cos(a) * radius * 0.7,
            z: p.z + Math.sin(a) * radius * 0.7,
          },
          hue[1 + (i % 2)],
          0.4,
          10,
          0.8,
          life * (0.3 + i * 0.1),
        );
      }
      soon(life, () => {
        pillar(p, hue[1], radius * 0.5, 13, 1);
        pillar(p, hue[2], radius * 0.34, 13, 0.9, 0.05);
        pillar(p, hue[0], radius * 0.16, 13, 0.8, 0.1);
        quake(p, hue, radius * 0.7, false);
        for (let i = 0; i < 5; i++)
          ring(p, hue[i % 3], 0.5, radius * 1.15, 0.8, i * 0.1);
        rays(p, hue[2], radius * 2, 0.7);
      });
    },
    // Co Rút
    ({ p, life, radius }) => {
      const hue = [0xf4ffe0, 0x78b010, 0xb01848];
      rune(p, hue[1], radius, life + 1);
      swirl(p, [hue[1], hue[2]], life + 0.8, {
        radius,
        inward: 5,
        rise: 3,
        rate: 260,
        speed: 5,
      });
      soon(life, () => {
        dome(p, hue[1], radius * 0.7, 0.8);
        for (let i = 0; i < 5; i++)
          ring(p, hue[1 + (i % 2)], radius * 1.1, 0.3, 0.55, i * 0.1);
        quake(p, hue, radius * 0.4, false);
      });
    },
    // Khởi Hỏa
    ({ body, from, aim, life }) => {
      gather(body, from, life * 0.55, magma, 1.6);
      ring(body, magma[1], 3.4, 0.4, life * 0.5);
      soon(life * 0.55, () =>
        comet(
          from,
          aim,
          life * 0.45,
          magma,
          2.3,
          (q) => {
            kit.boom(q, [0xffffe0, 0xff4a08, 0xffc040], 4.2);
            quake(q, magma, 3);
            pillar(q, magma[1], 1.5, 9, 0.9);
            pillar(q, magma[0], 0.6, 10, 0.8, 0.06);
            blaze(q, 1.9, magma, 8, 4.5);
          },
          0.8,
        ),
      );
    },
    // Tam Hồn: ba ngọn hồn hỏa xoay rồi nhập vào người
    ({ body, life }) => {
      bless(body, life, magma, 5);
      [magma[1], hollow[1], acid[1]].forEach((hue, i) =>
        kit.run(
          kit.take("hon-hoa", () => new T.Group()),
          life + 1.2,
          (k) => {
            const a = i * 2.094 + k * 9,
              r = 2.4 * (1 - k * 0.8),
              q = new T.Vector3(
                body.x + Math.cos(a) * r,
                0.8 + k * 1.6,
                body.z + Math.sin(a) * r,
              );
            flash(q, hue, 2, 0.12);
            for (let n = 0; n < 3; n++)
              kit.grain(
                q.x + kit.spread(0.15),
                q.y,
                q.z + kit.spread(0.15),
                0,
                1.6,
                0,
                hue,
                0.5,
                0.5,
              );
          },
          () => rays(body, hue, 4, 0.6),
        ),
      );
    },
  ];
  // Tia sáng thẳng giữ nguyên trong life giây rồi mảnh dần
  function beam(a, b, [core, hue], wide, life) {
    const o = kit.take("tia-sang", () => {
      const g = new T.Group();
      for (const r of [1, 0.45])
        g.add(
          new T.Mesh(
            new T.CylinderGeometry(r, r, 1, 12, 1, true)
              .rotateX(Math.PI / 2)
              .translate(0, 0, 0.5),
            kit.tinted(),
          ),
        );
      return g;
    });
    o.children[0].material.color.set(hue);
    o.children[1].material.color.set(core);
    kit.run(o, life, (k) => {
      o.position.copy(a);
      o.lookAt(b);
      const w =
        wide * Math.min(1, k * 8) * (1 - k * k) * (1 + Math.sin(k * 60) * 0.12);
      o.scale.set(w, w, a.distanceTo(b) * Math.min(1, k * 7));
      o.children[0].material.opacity = 0.6 * (1 - k * k);
      o.children[1].material.opacity = 1 - k * k;
    });
  }
  // Vòm sáng úp quanh p
  function dome(p, hue, radius, life) {
    const o = kit.take("vom-sang", () => {
      return kit.bubble();
    });
    kit.run(o, life, (k) => {
      o.position.set(p.x, 1, p.z);
      o.scale.setScalar(radius * (0.4 + 0.6 * Math.min(1, k * 5)));
      o.rotation.y = k * 2;
      const show = Math.min(1, k * 8) * (1 - k);
      o.tint(hue, show);
    });
  }

  // ---------- Thánh Nữ: ánh hồng tím, sét xanh, băng ----------
  const grace = [0xfff4ff, 0xd060f0, 0xffb8e8],
    mercy = [0xf4fff0, 0x38d080, 0xffe090],
    spark = [0xf4fbff, 0x4a8cff, 0xb0d8ff],
    frost = [0xf4fdff, 0x48a8f0, 0xc0ecff];
  const { crystal, iceSet } = kit;
  // Điểm thứ i trong n điểm rải đều trong vòng tròn quanh p
  const dot = (p, radius, i, n) => {
    const a = i * 2.4,
      r = radius * Math.sqrt((i + 0.4) / n);
    return new T.Vector3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r);
  };
  // Ánh lành trải ra: vòng chữ, cột sáng, hạt bốc lên khắp vùng
  function heal(body, life, radius, hues) {
    rune(body, hues[1], Math.min(radius, 7), life + 1.1);
    swirl(body, [hues[1], hues[2]], life, {
      radius: 1.8,
      inward: 4,
      rise: 2,
      rate: 130,
      speed: 3,
    });
    soon(life, () => {
      pillar(body, hues[1], 1.3, 6, 1.1, 0, body);
      pillar(body, hues[0], 0.5, 8, 0.9, 0.06, body);
      for (let i = 0; i < 3; i++)
        ring(body, hues[i], 0.5, radius, 0.9, i * 0.16);
      swirl(body, [hues[1], hues[2]], 1.4, {
        radius: Math.min(radius * 0.5, 3.4),
        rise: 3.4,
        rate: 190,
        speed: 2.4,
      });
    });
  }
  // Băng trồi lên khắp vùng
  function freeze(p, radius) {
    cluster("ice", p, radius, 1.4, 0, () => shards(30, crystal, iceSet));
    quake(p, frost, radius * 0.6, false);
    burst(V(p, 0.5), frost[0], 40, radius * 1.7, 0.3, 0.8, 6, 5);
    for (let i = 0; i < 3; i++)
      ring(p, frost[i], 0.4, radius * 1.15, 0.6, i * 0.09);
  }
  const nun = [
    // Trị Thương
    ({ body, life, radius }) => heal(body, life, radius, mercy),
    // Thánh Đạn
    ({ body, from, aim, life, hits }) => {
      gather(body, from, life * 0.5, grace, 0.7);
      hits.forEach((t, i) =>
        soon(t - life * 0.5, () =>
          comet(from, aim, life * 0.5, grace, 0.8, (q) => {
            impact(q, grace, 0.9);
            if (!i) cross(q, grace[1], 0.8, 0.5);
          }),
        ),
      );
    },
    // Đa Quang: tia sáng tỏa thành quạt rồi chụm vào mục tiêu
    ({ from, aim, life, hits }) => {
      flash(from, spark[1], 2, life);
      hits.forEach((t, i) => {
        const side = (i % 2 ? 1 : -1) * (0.8 + i * 0.25),
          fly = Math.min(0.3, life * 0.75);
        soon(t - fly, () => {
          const b = aim(),
            turn = faceTo(from, b),
            mid = from
              .clone()
              .add(
                new T.Vector3(
                  Math.cos(turn) * side,
                  0.9 + (i % 3) * 0.3,
                  -Math.sin(turn) * side,
                ),
              );
          streak(from.clone(), () => mid, fly * 0.4, spark[1], 0.28);
          soon(fly * 0.4, () => {
            streak(mid, aim, fly * 0.6, i % 2 ? grace[1] : spark[1], 0.34);
            streak(mid, aim, fly * 0.6, 0xffffff, 0.15);
          });
        });
        soon(t, () => impact(aim(), i % 2 ? grace : spark, 1));
      });
    },
    // Thánh Tâm: vầng sáng tím úp xuống quái
    ({ p, life, radius }) => {
      rune(p, grace[1], radius, life + 1);
      soon(life, () => {
        dome(p, grace[1], radius * 0.85, 1.1);
        cross(p, grace[2], radius * 0.45, 0.9);
        for (let i = 0; i < 4; i++)
          ring(p, grace[i % 3], radius * 1.1, 0.4, 0.6, i * 0.12);
        flash(V(p, 1), grace[1], radius, 0.4);
      });
    },
    // Thiên Lôi: sét giáng khắp vùng
    ({ p, long, hits, radius }) => {
      rune(p, spark[1], radius, long + 0.4);
      hits.forEach((t, i) =>
        [0, 1, 2].forEach((k) =>
          soon(t + k * 0.05, () => {
            const q = i || k ? dot(p, radius * 0.85, i * 3 + k, 14) : p;
            kit.thunder(q, k ? 0.12 : 0.2, 2);
            ring(q, spark[1], 0.2, 1.8, 0.35);
            burst(V(q, 0.3), spark[2], 12, 5, 0.26, 0.4, 6, 3);
            if (!k) scorch(q, 1.4);
          }),
        ),
      );
    },
    // Phản Thánh: gương sáng bốn phía
    ({ body, life }) => {
      bless(body, life, grace);
      soon(life, () => {
        dome(body, grace[1], 1.9, 1.2);
        shields(body, grace[2], 1.3, 5);
      });
    },
    // Đại Trị Thương: thập tự sáng, vòng lan rất rộng
    ({ body, life, radius }) => {
      heal(body, life, Math.min(radius, 12), mercy);
      soon(life, () => {
        cross(body, mercy[2], 2.6, 1.1);
        for (let i = 0; i < 10; i++)
          pillar(
            dot(body, 6, i + 1, 11),
            mercy[1 + (i % 2)],
            0.3,
            4,
            1,
            i * 0.04,
          );
        rays(body, mercy[2], 7, 0.9);
      });
    },
    // Linh Cầu: hai quả cầu tím nặng
    ({ body, from, aim, life, hits }) => {
      gather(body, from, life * 0.5, grace, 1.1);
      const ball = [0xffffff, 0x9a3cf0, 0xe8a0ff];
      hits.forEach((t, i) => {
        const fly = life * 0.55;
        soon(t - fly, () =>
          comet(
            from,
            aim,
            fly,
            ball,
            1.5,
            (q) => {
              impact(q, ball, 1.3);
              ring(q, ball[1], 0.3, 2.6, 0.4);
            },
            i % 2 ? 0.9 : 0.35,
          ),
        );
      });
    },
    // Hồi Sinh: cột sáng trời, cầu vồng quanh chân
    ({ body, life, radius }) => {
      rune(body, 0xffe090, 6, life + 1.4);
      swirl(body, [0xff90d0, 0x80e8ff], life + 0.8, {
        radius: 3,
        inward: 3,
        rise: 3,
        rate: 240,
        speed: 4,
      });
      soon(life, () => {
        [0xff80c0, 0xffe080, 0x80ffc0, 0x80d0ff].forEach((hue, i) => {
          pillar(body, hue, 1.8 - i * 0.4, 12, 1.4, i * 0.07, body);
          ring(body, hue, 0.5, radius, 1, i * 0.12);
        });
        cross(body, 0xffffff, 2, 1.2);
        rays(body, 0xffe8b0, 8, 1);
      });
    },
    // Diệt Vong: hồn bị kéo bật lên trong cột sáng
    ({ p, life, radius }) => {
      const doom = [0xfff0ff, 0xa020d0, 0xff70d0];
      rune(p, doom[1], radius, life + 1);
      swirl(p, [doom[1], doom[2]], life + 0.9, {
        radius,
        inward: 5,
        rise: 3,
        rate: 280,
        speed: 8,
      });
      soon(life, () => {
        pillar(p, doom[1], radius * 0.4, 11, 1);
        pillar(p, doom[0], radius * 0.14, 12, 0.9, 0.06);
        quake(p, doom, radius * 0.6, false);
        for (let i = 0; i < 7; i++) {
          const q = dot(p, radius * 0.8, i, 7);
          streak(
            V(q, 0.4),
            () => new T.Vector3(q.x, 6, q.z),
            0.7,
            doom[1 + (i % 2)],
            0.22,
          );
        }
      });
    },
    // Sinh Mệnh
    ({ body, life }) => {
      const heart = [0xfff0f4, 0xf02858, 0xffa0b8];
      bless(body, life, heart, 6);
      soon(life, () => {
        // Hạt đỏ xếp thành trái tim trên đầu
        for (let i = 0; i < 34; i++) {
          const a = (i / 34) * 6.283,
            x = 16 * Math.sin(a) ** 3,
            y =
              13 * Math.cos(a) -
              5 * Math.cos(2 * a) -
              2 * Math.cos(3 * a) -
              Math.cos(4 * a);
          kit.grain(
            body.x + x * 0.055,
            3 + y * 0.055,
            body.z,
            0,
            0.25,
            0,
            heart[1 + (i % 2)],
            0.5,
            1.1,
            0,
            0,
            0,
          );
        }
      });
    },
    // Băng Trụ
    ({ p, life, long, radius }) => {
      rune(p, frost[1], radius, long + 0.4);
      swirl(p, [frost[1], frost[2]], life, {
        radius: radius * 0.8,
        inward: 5,
        rate: 180,
        speed: 5,
      });
      soon(life, () => {
        freeze(p, radius);
        pillar(p, frost[1], radius * 0.3, 7, 0.7);
      });
    },
    // Hồi Xuân Trận: trận pháp lớn, cánh hoa rơi
    ({ body, life, radius }) => {
      heal(body, life, Math.min(radius, 12), [0xffffff, 0x30d8a0, 0xffa8e0]);
      soon(life, () => {
        rune(body, 0x30d8a0, 8, 2);
        petals(body, 6, 26);
        for (let i = 0; i < 8; i++)
          pillar(dot(body, 5.5, i + 1, 9), 0x60f0c0, 0.35, 3.2, 1.3, i * 0.06);
      });
    },
    // Lôi Liên: đường sét vẽ trong chain()
    ({ body, from, life }) => {
      gather(body, from, life, spark, 1.2);
      soon(life, () => {
        flash(from, 0x40e8ff, 3.4, 0.3);
        ring(body, spark[1], 0.4, 3, 0.4);
      });
    },
    // Gọi Thánh Linh
    ({ body, life }) => {
      bless(body, life, frost, 4);
      soon(life, () => {
        for (let i = 0; i < 6; i++)
          pillar(
            dot(body, 2.4, i + 1, 7),
            frost[1 + (i % 2)],
            0.4,
            6,
            1,
            i * 0.05,
          );
        petals(body, 3, 12);
      });
    },
    // Chấn Hồn: sóng linh hồn nổ tím
    ({ p, life, radius }) => {
      const soulful = [0xf8f0ff, 0x7a28ff, 0xd090ff];
      rune(p, soulful[1], radius, life + 0.8);
      swirl(p, [soulful[1], soulful[2]], life, {
        radius,
        inward: 7,
        rise: 1,
        rate: 300,
        speed: 6,
      });
      soon(life, () => {
        kit.boom(p, soulful, radius);
        quake(p, soulful, radius * 0.75, false);
        blaze(p, radius * 0.62, soulful, 10, 4.5);
        dome(p, soulful[1], radius * 0.6, 0.7);
        for (let i = 0; i < 4; i++)
          ring(p, soulful[i % 3], 0.5, radius * 1.25, 0.7, i * 0.08);
      });
    },
    // Băng Thương: thương băng từ trên cao đâm xiên xuống
    ({ body, from, aim, life, hits }) => {
      gather(body, from, life * 0.6, frost, 1.3);
      hits.forEach((t, i) => {
        const fly = 0.26;
        soon(t - fly, () => {
          const b = aim(),
            high = new T.Vector3(
              from.x + (b.x - from.x) * 0.2 + kit.spread(2),
              5.5,
              from.z + (b.z - from.z) * 0.2 + kit.spread(2),
            );
          kit.javelin(high, aim, fly, null, 0, 0, frost[1]);
          streak(high, aim, fly, frost[1], 0.34);
          streak(high, aim, fly, 0xffffff, 0.14);
        });
        soon(t, () => {
          const b = aim();
          impact(b, frost, 1.5);
          cluster("ice", b, 1.5 + i * 0.3, 1.2, 0, () =>
            shards(30, crystal, iceSet),
          );
          ring(b, frost[1], 0.3, 3, 0.45);
        });
      });
    },
    // Gọi Lôi Thần
    ({ body, life }) => {
      const jade = [0xf0fff4, 0x20c880, 0xa0ffd0];
      bless(body, life, jade, 4);
      soon(life, () => {
        kit.thunder(body, 0.3, 3);
        for (let i = 0; i < 6; i++)
          soon(i * 0.07, () => kit.thunder(dot(body, 3, i + 1, 7), 0.14, 1));
        rays(body, jade[2], 6, 0.8);
      });
    },
    // Thần Ân: vòng sáng vàng tím chồng lên nhau
    ({ body, life }) => {
      bless(body, life, [0xffffff, 0xc070ff, 0xffe8a0], 4);
      soon(life, () => {
        dome(body, 0xffe8a0, 2, 1.3);
        petals(body, 3.4, 18);
        for (let i = 0; i < 5; i++)
          ring(body, i % 2 ? 0xffe8a0 : 0xc070ff, 2.8, 0.4, 0.7, i * 0.14);
      });
    },
  ];

  // ---------- Phi Lao: lao vàng, gió, sét, băng, lửa ----------
  const amber = [0xfff6d8, 0xf09a18, 0xffd870],
    ghost = [0xf4f0ff, 0x7060a0, 0xc8b8ff];
  // Người đang ra chiêu: spear(cỡ) cho bản sao cây lao đang cầm, loose(lúc ném, lúc trúng) để tay trống
  let holder = {};
  // Phóng một mũi lao tới đúng giây t: thân lao, vệt màu, cú trúng
  function throwAt(from, aim, t, hues, big = 1, arc = 0.2, hit) {
    const fly = Math.min(0.28, Math.max(0.12, t * 0.7)),
      { spear } = holder;
    holder.loose?.(t - fly, t);
    soon(t - fly, () => {
      flash(from, hues[1], 1.5 * big, 0.14);
      kit.javelin(from.clone(), aim, fly, null, 0, arc, hues[1], spear?.(big));
      streak(from.clone(), aim, fly, hues[1], 0.2 * big, arc);
      streak(from.clone(), aim, fly, hues[0], 0.09 * big, arc);
    });
    soon(t, () => {
      const b = aim();
      impact(b, hues, big);
      hit?.(b);
    });
  }
  const above = (b, i) =>
    new T.Vector3(b.x + kit.spread(3), 7 + (i % 3), b.z + kit.spread(3) - 1);
  const lancer = [
    // Phi Thuẫn: khiên xoáy bay
    ({ from, aim, life, hits }) => {
      hits.forEach((t, i) => {
        const fly = life * 0.7,
          start = from.clone();
        soon(t - fly, () => {
          const at = new T.Vector3();
          streak(start, aim, fly, amber[1], 0.28, 0.3);
          const disc = kit.take("khien-bay", () => {
            const g = new T.Group();
            for (const [r, h, hue] of [
              [0.55, 0.07, 0xb87838],
              [0.42, 0.11, 0x6a3c18],
              [0.16, 0.18, 0xffd870],
            ])
              g.add(
                new T.Mesh(
                  new T.CylinderGeometry(r, r, h, 18),
                  new T.MeshLambertMaterial({ color: hue }),
                ),
              );
            return g;
          });
          kit.run(disc, fly, (k) => {
            at.lerpVectors(start, aim(), k);
            at.y += Math.sin(Math.PI * k) * 0.3;
            disc.position.copy(at);
            disc.rotation.set(0.35, k * 26, 0.2);
          });
        });
        soon(t, () => {
          const b = aim();
          impact(b, amber, 1 + i * 0.1);
          ring(b, amber[1], 0.3, 2.2, 0.35);
        });
      });
    },
    // Ảo Lao: một mũi thật, hai bóng vàng
    ({ from, aim, hits }) => {
      hits.forEach((t) =>
        throwAt(from, aim, t, amber, 0.9, 0.1, (b) =>
          rays(b, amber[2], 3, 0.35),
        ),
      );
      for (const s of [-0.5, 0.5])
        soon(hits[0] - 0.2, () =>
          streak(
            from.clone().add(new T.Vector3(s, 0.3, s)),
            aim,
            0.2,
            amber[2],
            0.12,
            0.4,
          ),
        );
    },
    // Đại Lao: mũi lao sáng khổng lồ
    (o) => {
      gather(o.body, o.from, o.life * 0.6, holy, 0.9);
      o.hits.forEach((t, i) =>
        throwAt(o.from, o.aim, t, holy, 1.7, 0.1, (b) => {
          ring(b, holy[1], 0.3, 3, 0.45);
          pillar(b, holy[2], 0.6, 4 + i, 0.45);
        }),
      );
    },
    // Thuận Phong
    ({ body, life }) => {
      bless(body, life, [0xf4fff8, 0x30c8a0, 0xffe890]);
      soon(life, () => gust(body, 1.6, 0x30c8a0, 5));
    },
    // Xoắn Lao: vòng xoáy quấn quanh đường bay
    ({ from, aim, hits }) => {
      hits.forEach((t) => {
        throwAt(from, aim, t, wind, 1.1, 0.05, (b) => {
          for (let i = 0; i < 3; i++)
            blade(b, wind[1], 1 + i * 0.4, 0.4, {
              y: 0.6 + i * 0.4,
              turn: i * 2,
              spin: 12,
              strength: 1,
            });
        });
        for (let i = 1; i < 6; i++)
          soon(t - 0.24 + i * 0.04, () => {
            const q = from.clone().lerp(aim(), i / 6);
            blade(q, wind[1 + (i % 2)], 0.7, 0.34, {
              y: q.y,
              tilt: 1.4,
              turn: faceTo(from, q) + i,
              spin: 10,
              strength: 1,
            });
          });
      });
    },
    // Hút Hồn: hồn tím chảy ngược về tay
    ({ body, from, aim, hits }) => {
      hits.forEach((t) =>
        throwAt(from, aim, t, ghost, 1, 0.2, (b) => {
          ring(b, ghost[1], 2, 0.3, 0.5);
          for (let i = 0; i < 4; i++)
            soon(0.08 + i * 0.07, () =>
              streak(
                V(b, 0.7 + i * 0.35),
                () => V(body, 1.2),
                0.4,
                i % 2 ? ghost[2] : 0xe03060,
                0.18,
                1.1,
              ),
            );
          soon(0.6, () => ring(body, 0xe03060, 1.6, 0.3, 0.4));
        }),
      );
    },
    // Hỏa Lao
    ({ from, aim, hits }) => {
      flash(from, fire[1], 2, hits[0]);
      hits.forEach((t) =>
        throwAt(from, aim, t, fire, 1.2, 0.2, (b) => {
          kit.boom(b, [0xfff0c0, 0xff5a10, 0xffc050], 2.4);
          blaze(b, 0.9, fire, 5, 2.8);
          scorch(b, 1.6);
        }),
      );
    },
    // Liên Lao: ba mũi liền tay
    ({ from, aim, hits }) => {
      hits.forEach((t, i) => {
        const hand = from
          .clone()
          .add(new T.Vector3(kit.spread(0.9), (i % 3) * 0.28, kit.spread(0.9)));
        throwAt(hand, aim, t, amber, 0.85, 0.15 + (i % 3) * 0.2);
      });
    },
    // Khải Hoàn: ánh cam bừng lên, lao dựng quanh người
    ({ body, life }) => {
      bless(body, life, [0xfff4d0, 0xff8a18, 0xffd060], 8);
      soon(life, () => {
        rays(body, 0xffb040, 8, 0.9);
        ringOfSpears(body, 6, 2.2, amber[1]);
      });
    },
    // Lôi Lao
    ({ from, aim, hits }) => {
      flash(from, spark[1], 2, hits[0]);
      hits.forEach((t) =>
        throwAt(from, aim, t, spark, 1.2, 0.1, (b) => {
          kit.thunder(b, 0.3, 3);
          for (let i = 0; i < 4; i++)
            kit.bolt(
              V(b, 0.9),
              V(dot(b, 2.4, i + 1, 5), 0.2),
              spark[1],
              0.3,
              0.1,
            );
          ring(b, spark[1], 0.3, 2.6, 0.4);
        }),
      );
    },
    // Bão Lao: lốc cuốn dọc đường bay
    (o) => {
      const { from, p, life, length, radius } = o,
        far = Math.hypot(p.x - from.x, p.z - from.z) || 1,
        ux = (p.x - from.x) / far,
        uz = (p.z - from.z) / far,
        end = new T.Vector3(from.x + ux * length, 1.1, from.z + uz * length);
      gather(o.body, from, life * 0.8, storm, 1);
      soon(life - 0.08, () => {
        kit.javelin(from.clone(), () => end, 0.36, null, 0, 0, storm[1]);
        streak(from.clone(), () => end, 0.36, storm[1], 0.4);
      });
      for (let i = 1; i <= 7; i++)
        soon(life - 0.08 + i * 0.05, () => {
          const d = (length * i) / 7,
            q = { x: from.x + ux * d, z: from.z + uz * d };
          for (let k = 0; k < 3; k++)
            blade(q, storm[k], radius * (0.55 + k * 0.28), 0.5, {
              y: 0.4 + k * 0.7,
              turn: i + k * 2,
              spin: 11,
              strength: 1,
            });
          pillar(q, storm[1], radius * 0.45, 3.6, 0.5);
          pillar(q, storm[0], radius * 0.18, 4.2, 0.45, 0.04);
          burst(V(q, 0.4), storm[2], 10, 5, 0.28, 0.5, 5, 4);
        });
    },
    // Anh Linh Điện
    ({ body, life }) => {
      bless(body, life, [0xf8ffe0, 0x98b810, 0xe8ff70]);
      soon(life, () => {
        ringOfSpears(body, 5, 1.9, 0x98d020);
        dome(body, 0xc8f040, 1.9, 1.1);
      });
    },
    // Nộ Lao: nhảy lên phóng chùm lao chéo
    ({ p, life, long, radius }) => {
      const rage = [0xfff0d0, 0xf02810, 0xffa030];
      rune(p, rage[1], radius, long + 0.3);
      for (let i = 0; i < 10; i++) {
        const q = dot(p, radius * 0.8, i, 10),
          t = life - 0.1 + i * 0.022;
        soon(t - 0.2, () => {
          const high = new T.Vector3(q.x - 3, 7, q.z - 2);
          kit.javelin(high, () => q, 0.2, null, 0, 0, rage[1]);
          streak(high, () => q, 0.2, rage[1], 0.2);
        });
        soon(t, () => {
          burst(V(q, 0.3), rage[2], 9, 5, 0.3, 0.45, 7, 3);
          ring(q, rage[1], 0.2, 1.4, 0.3);
        });
      }
      soon(life, () => {
        quake(p, rage, radius * 0.75);
        for (const s of [0.785, -0.785])
          blade(p, rage[1], radius * 0.9, 0.45, {
            y: 0.7,
            turn: s,
            spin: 2,
            strength: 1,
          });
      });
    },
    // Băng Lao
    ({ body, life }) => {
      bless(body, life, frost);
      soon(life, () => {
        cluster("ice", body, 2.4, 1.2, 0, () => shards(30, crystal, iceSet));
        burst(V(body, 1), frost[0], 30, 5, 0.3, 0.8, 4, 4);
      });
    },
    // Báo Thù: phóng dồn, vệt đỏ dày
    ({ from, aim, hits }) => {
      hits.forEach((t, i) => {
        const hand = from
          .clone()
          .add(new T.Vector3(kit.spread(1), (i % 2) * 0.4, kit.spread(1)));
        throwAt(hand, aim, t, blood, 0.9 + (i / hits.length) * 0.5, 0.08);
      });
      soon(hits.at(-1), () => ring(aim(), blood[1], 0.3, 2.8, 0.4));
    },
    // Khinh Thân: lốc gió ở chân
    ({ body, life }) => {
      bless(body, life, [0xf0fffc, 0x30b8c8, 0xc0fff0]);
      soon(life, () => {
        gust(body, 1.3, 0x30b8c8, 6);
        petals(body, 1.6, 10);
      });
    },
    // Tinh Hà Giáng: lao sao từ trời rơi xuống theo từng nhát
    ({ p, long, hits, radius }) => {
      const star = [0xffffff, 0x6a50ff, 0xffd070];
      rune(p, star[1], radius, long + 0.5);
      swirl(p, [star[1], star[2]], long, {
        radius,
        rise: 1,
        rate: 160,
        speed: 5,
      });
      hits.forEach((t, i) =>
        [0, 1, 2].forEach((k) => {
          const q = dot(p, radius * 0.85, i * 3 + k, hits.length * 3),
            when = t - 0.06 + k * 0.05;
          soon(when - 0.22, () => {
            const high = above(q, i);
            kit.javelin(high, () => q, 0.22, null, 0, 0, star[1 + (k % 2)]);
            streak(high, () => q, 0.22, star[1 + (k % 2)], 0.24);
          });
          soon(when, () => {
            pillar(q, star[1 + (k % 2)], 0.45, 4, 0.4);
            if (!k) quake(q, star, 1.5);
          });
        }),
      );
      soon(long, () => {
        quake(p, star, radius * 0.7);
        rays(p, star[2], radius * 1.8, 0.7);
      });
    },
    // Gọi Gấu
    ({ body, life }) => {
      bless(body, life, [0xfff0d0, 0xa86020, 0xffc070], 4);
      soon(life, () => quake(body, earth, 2.4));
    },
    // Truy Mệnh Lao: ngắm, rồi một mũi xanh xuyên tâm
    ({ body, from, aim, life, hits }) => {
      const fate = [0xf0fcff, 0x1890f0, 0x90e0ff];
      gather(body, from, life * 0.7, fate, 1.5);
      soon(life * 0.2, () => ring(aim(), fate[1], 3, 0.4, life * 0.7));
      hits.forEach((t, i) =>
        throwAt(from, aim, t, fate, 2, 0.05, (b) => {
          quake(b, fate, 1.8);
          pillar(b, fate[1], 0.9, 8, 0.6);
          pillar(b, fate[0], 0.35, 9, 0.5, 0.05);
          rays(b, fate[2], 5 + i, 0.55);
        }),
      );
    },
  ];
  // Vòng gió xoáy từ chân lên
  function gust(body, radius, hue, n) {
    for (let i = 0; i < n; i++)
      soon(i * 0.09, () =>
        blade(body, i % 2 ? 0xffffff : hue, radius * (0.8 + i * 0.08), 0.6, {
          y: 0.2 + i * 0.35,
          turn: i * 1.9,
          spin: 11,
          strength: 1,
        }),
      );
  }
  // Lao sáng cắm xuống quanh người
  function ringOfSpears(body, n, radius, hue) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283,
        q = new T.Vector3(
          body.x + Math.cos(a) * radius,
          0.2,
          body.z + Math.sin(a) * radius,
        );
      soon(i * 0.05, () => {
        kit.javelin(q.clone().setY(6), () => q, 0.25, null, 0, 0, hue);
        pillar(q, hue, 0.35, 3.4, 0.9, 0.2);
      });
    }
  }

  // ---------- Kỹ Sư Cơ Khí: thép, điện lục, lửa máy ----------
  const volt = [0xf0fff8, 0x18c890, 0x90ffd8],
    metal = [0xf4f8f8, 0x8098a0, 0xffd080],
    lime = [0xf8ffe0, 0x78c818, 0xe0ff70];
  // Ba vệt vuốt song song
  function claws(b, hues, big, i, turn = 0) {
    for (let k = 0; k < 3; k++)
      blade(b, hues[k], big * (0.85 + k * 0.12), 0.32, {
        y: 0.5 + k * 0.36,
        tilt: i % 2 ? -0.65 : 0.65,
        turn: turn - 1 + i * 0.7,
        spin: i % 2 ? -4.6 : 4.6,
        strength: 1,
      });
  }
  // Vòng bánh răng quay quanh người
  function gears(body, hue, n, radius, life = 1.3) {
    for (let i = 0; i < n; i++)
      kit.cog(hue, life, (t) => {
        const a = t * 6 + (i / n) * 6.283;
        return [
          body.x + Math.cos(a) * radius,
          0.5 + t * 1.8,
          body.z + Math.sin(a) * radius,
          0.42,
        ];
      });
  }
  // Tia điện phóng ra quanh tâm
  function arcs(p, radius, hue, n, wait = 0) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + Math.random() * 0.5,
        q = new T.Vector3(
          p.x + Math.cos(a) * radius,
          0.2,
          p.z + Math.sin(a) * radius,
        );
      soon(wait + (i % 3) * 0.05, () => {
        kit.bolt(V(p, 1), q, 0xffffff, 0.24, 0.06);
        kit.bolt(V(p, 1), q, hue, 0.36, 0.16);
        flash(q, hue, 1, 0.2);
      });
    }
  }
  // Ném một quả bom tròn
  function lob(from, q, life, hue) {
    const start = from.clone(),
      at = new T.Vector3();
    const bomb = kit.take("qua-bom", () => {
      const g = new T.Group();
      g.add(
        new T.Mesh(
          new T.CylinderGeometry(0.17, 0.17, 0.4, 10),
          new T.MeshLambertMaterial({ color: 0x5848c0 }),
        ),
        new T.Mesh(
          new T.CylinderGeometry(0.19, 0.19, 0.1, 10),
          new T.MeshBasicMaterial({ color: 0xffd060 }),
        ),
      );
      return g;
    });
    kit.run(bomb, life, (k) => {
      at.lerpVectors(start, q, k);
      at.y += Math.sin(Math.PI * k) * 1.8;
      bomb.position.copy(at);
      bomb.rotation.set(k * 11, k * 5, 0);
      kit.grain(at.x, at.y, at.z, 0, 0.5, 0, hue, 0.3, 0.35);
    });
  }
  const engineer = [
    // Cường Thuẫn
    ({ body, life }) => {
      bless(body, life, [0xfffff0, 0xb0a020, 0xffe890]);
      soon(life, () => shields(body, 0xd8d8c0, 1.3, 4));
    },
    // Cơ Lôi
    ({ from, p, life, hits, radius }) => {
      const q = V(p, 0.3);
      lob(from, q, life, fire[2]);
      hits.forEach((t, i) =>
        soon(t, () => {
          const at = i ? dot(p, radius * 0.6, i, 4) : p;
          kit.boom(at, [0xfff0c0, 0xff6a14, 0xffc050], radius);
          quake(at, fire, radius * 0.6);
        }),
      );
    },
    // Hấp Chấn
    ({ body, life }) => {
      bless(body, life, [0xf0ffff, 0x2090b8, 0xa0f0ff]);
      soon(life, () => {
        dome(body, 0x40b8e0, 1.9, 1.2);
        for (let i = 0; i < 4; i++)
          ring(body, i % 2 ? 0xffffff : 0x2090b8, 3, 0.4, 0.5, i * 0.12);
      });
    },
    // Đại Kích
    ({ body, aim, life, hits, blade: edge }) => {
      trail(edge, lime[1], life);
      hits.forEach((t, i) =>
        soon(t - 0.04, () => {
          const b = aim();
          claws(b, lime, 2.4, i, faceTo(body, b));
          impact(b, lime, 1.3);
          ring(b, lime[1], 0.3, 2.6, 0.4);
          scorch(b, 1.4);
        }),
      );
    },
    // Cực Hạn
    ({ body, life }) => {
      bless(body, life, [0xffffe8, 0xf07818, 0xffd060]);
      soon(life, () => gears(body, 0xffa030, 3, 1.5));
    },
    // Tự Động Hóa
    ({ body, life }) => {
      bless(body, life, volt);
      soon(life, () => {
        gears(body, volt[1], 5, 1.7);
        gust(body, 1.4, volt[1], 4);
      });
    },
    // Tia Điện
    ({ body, life, long, hits, radius }) => {
      rune(body, volt[1], radius, long + 0.3);
      swirl(body, [volt[1], volt[2]], life, {
        radius: 1.6,
        inward: 4,
        rate: 170,
        speed: 6,
      });
      hits.forEach((t) =>
        soon(t, () => {
          arcs(body, radius, volt[1], 9);
          quake(body, volt, radius * 0.5, false);
          ring(body, volt[1], 0.4, radius * 1.2, 0.45);
        }),
      );
    },
    // Thiết Giáp: mảnh thép ghép vào người
    ({ body, life }) => {
      bless(body, life, metal);
      shields(body, metal[1], life + 0.8, 6);
      soon(life, () => {
        rays(body, metal[2], 4, 0.6);
        burst(V(body, 1.1), metal[2], 26, 5, 0.26, 0.5, 9, 3);
      });
    },
    // Cuồng Kích
    ({ body, aim, long, hits, blade: edge }) => {
      trail(edge, 0xff8a20, long);
      const rush = [0xfff4d0, 0xff7a18, 0x90e030];
      hits.forEach((t, i) =>
        soon(t - 0.04, () => {
          const b = aim();
          claws(b, rush, 2 + (i / hits.length) * 0.8, i, faceTo(body, b));
          impact(b, rush, 0.8 + (i / hits.length) * 0.6);
        }),
      );
    },
    // Điện Thuẫn
    ({ body, life }) => {
      bless(body, life, volt);
      soon(life, () => {
        dome(body, volt[1], 2, 1.3);
        shields(body, volt[2], 1.3, 4);
        arcs(body, 2.6, volt[1], 7, 0.05);
      });
    },
    // Xung Điện: đường sét vẽ trong chain()
    ({ body, from, life }) => {
      gather(body, from, life, volt, 1.2);
      soon(life, () => {
        flash(from, volt[1], 3.4, 0.3);
        arcs(body, 1.8, volt[1], 5);
      });
    },
    // Hội Tụ: sóng co vào, đất bụi cuốn theo
    ({ body, life }) => {
      const pull = [0xffffe0, 0xb09818, 0xfff090];
      rune(body, pull[1], 6, life + 0.8);
      swirl(body, [pull[1], pull[2]], life + 0.4, {
        radius: 6.5,
        inward: 9,
        rise: 0.6,
        rate: 320,
        speed: 5,
      });
      for (let i = 0; i < 5; i++)
        ring(body, pull[i % 3], 7.5, 0.5, 0.5, life * 0.3 + i * 0.1);
      soon(life, () => {
        quake(body, pull, 2.6);
        dome(body, pull[1], 1.9, 1);
      });
    },
    // Từ Cầu
    ({ body, life }) => {
      bless(body, life, volt);
      soon(life, () => {
        gears(body, 0x40e8ff, 4, 1.8);
        arcs(body, 2.2, 0x40e8ff, 5);
      });
    },
    // Người Sắt
    ({ body, life }) => {
      bless(body, life, metal, 4);
      soon(life, () => {
        quake(body, metal, 2.6);
        gears(body, 0xff5030, 4, 2);
      });
    },
    // Địa Lôi: mìn rải quanh, nổ lần lượt
    ({ from, p, life, long, hits, radius }) => {
      const mine = [0xf0ffd8, 0x30d058, 0xffc040];
      rune(p, mine[1], radius, long + 0.3);
      hits.forEach((t, i) => {
        const q = dot(p, radius * 0.8, i, hits.length);
        if (i < 8) lob(from, V(q, 0.1), life * 0.8, mine[1]);
        ring(q, mine[1], 0.9, 0.2, 0.4, life * 0.8);
        soon(t, () => {
          kit.boom(q, [0xffffe0, 0xff7a18, 0x80ff70], 2.2);
          quake(q, mine, 1.5);
          pillar(q, mine[1], 0.7, 5, 0.5);
        });
      });
    },
    // Siêu Tốc
    ({ body, life }) => {
      bless(body, life, [0xf0fbff, 0x2888f0, 0xa0e0ff]);
      soon(life, () => {
        gust(body, 1.5, 0x2888f0, 7);
        for (let i = 0; i < 3; i++) ring(body, 0x60c0ff, 0.4, 5, 0.35, i * 0.1);
      });
    },
    // Lăn Kích: bánh xe vuốt quay quanh người
    ({ body, long, hits, radius, blade: edge }) => {
      trail(edge, lime[1], long);
      kit.cog(
        0x5a9a10,
        long + 0.2,
        (t) => [body.x, 0.5, body.z, radius * 0.75 * Math.min(1, t * 6)],
        0,
        12,
        0.3,
      );
      hits.forEach((t, i) =>
        soon(t - 0.03, () => {
          for (let k = 0; k < 3; k++)
            blade(body, lime[k], radius * (0.7 + k * 0.14), 0.36, {
              y: 0.45 + k * 0.4,
              turn: i * 2.1 + k * 0.3,
              spin: 9,
              strength: 1,
            });
          ring(body, lime[1], 0.6, radius * 1.1, 0.35);
          burst(V(body, 0.5), 0xffd070, 14, radius * 1.8, 0.26, 0.4, 8, 2);
        }),
      );
      soon(long, () => quake(body, lime, radius * 0.6, false));
    },
    // Cường Hóa
    ({ body, life }) => {
      const power = [0xf0fcff, 0x2070ff, 0xc0ff60];
      bless(body, life, power, 7);
      soon(life, () => {
        blaze(body, 1.6, power, 8, 4);
        gears(body, power[1], 6, 2.2);
        arcs(body, 3, power[1], 6);
      });
    },
  ];
  return {
    0: knight,
    1: archer,
    2: mage,
    3: nun,
    4: fighter,
    6: lancer.map((spell) => (o) => {
      holder = o;
      spell(o);
    }),
    7: engineer,
  };
}
