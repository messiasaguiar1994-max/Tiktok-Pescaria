// Pescaria ao Vivo - o lago tem vida propria: pescadores do lago (personagens do jogo) e acontecimentos surpresa.
// Nada disso pede nada a ninguem; as falas sao prontas (voz gravada uma vez), sem gastar IA.
(function () {
  const pick = a => a[Math.random() * a.length | 0];
  const diz = (t, pr) => { try { window.dizPronto && dizPronto(t, pr); } catch (e) {} };
  const livre = () => !cur && !window.MERGULHO && !window.PULO_BARCO && !window.SUBINDO_TRONO;

  // ================= pescadores do lago =================
  const NOMES = ['Tio Zé do Lago', 'Dona Cota', 'Seu Bené', 'Vó Lurdes', 'Mestre Tião'];
  const MAX_NPC = 3;
  let idN = 0, proxEntra = 6, proxSai = 0, proxPesca = 14;
  const npcs = () => P.filter(p => p.npc);
  const reais = () => P.filter(p => !p.npc);
  function entraNpc() {
    const usados = npcs().map(p => p.name), nome = NOMES.find(n => !usados.includes(n)); if (!nome) return;
    const p = join(nome, null, null, 'npc_' + (idN++)); if (!p) return;
    p.npc = true; renderRank();
  }
  const FR_NPC = [
    n => n + ' fisgou mais um, olha a experiência!',
    n => 'Ninguém pesca igual ' + n + ' nesse lago!',
    n => n + ' tá pescando desde cedo, que disposição!',
    n => 'Olha o peixe do ' + n + ', que capricho!'
  ];
  window.onPescaNpc = (p) => { if (Math.random() < 0.6) diz(pick(FR_NPC)(p.name), 6); };

  function cuidaNpcs(t) {
    if (!MD.chars.length) return; // espera os personagens carregarem
    const r = reais().length, n = npcs().length;
    // gente de verdade chegando: os do lago vao dando lugar, um de cada vez
    const alvo = r >= 4 ? 0 : r >= 2 ? 1 : MAX_NPC;
    if (n > alvo && t > proxSai && !cur) {
      const p = npcs()[0]; removeP(p); proxSai = t + 15;
      if (Math.random() < 0.5) diz(pick([p.name + ' foi descansar, até mais!', 'Tchau, ' + p.name + ', volta logo!']), 6);
    } else if (n < alvo && t > proxEntra) { entraNpc(); proxEntra = t + 12; }
    // os do lago pescam de vez em quando (com a camera mostrando), so quando nao tem fila de gente de verdade
    if (n && t > proxPesca && livre() && !Q.length && !ev) {
      const p = pick(npcs()); if (p && p.g.parent) Q.push({ p, tier: Math.random() < 0.8 ? 0 : 1 });
      proxPesca = t + (r ? 40 : 18) + Math.random() * 10;
    }
  }

  // ================= acontecimentos surpresa =================
  const C = new T.Vector3(LC[0], 0, LC[1]);
  const pontoLago = (rmax) => { const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * (rmax || 12); return new T.Vector3(C.x + Math.cos(a) * r, 0, C.z + Math.sin(a) * r * 0.8); };
  const FX = [];
  function anel(pos, tam) {
    const m = new T.Mesh(new T.RingGeometry(0.5, 0.75, 28), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: 2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.09, pos.z); sc.add(m); FX.push({ o: m, t0: clk.elapsedTime, vida: 1.3, k: 'anel', tam: tam || 1 });
  }
  const gotaG = new T.SphereGeometry(0.07, 6, 4);
  function gotas(pos, n, f, cor) {
    for (let i = 0; i < n; i++) {
      const g = new T.Mesh(gotaG, new T.MeshBasicMaterial({ color: cor || 0xd6f1ff, transparent: true })); g.position.copy(pos);
      const a = Math.random() * 6.28, v = f * (0.3 + Math.random() * 0.7);
      g.userData.v = new T.Vector3(Math.cos(a) * v * 0.5, f * (1.2 + Math.random()), Math.sin(a) * v * 0.5); sc.add(g); FX.push({ o: g, t0: clk.elapsedTime, vida: 1.3, k: 'gota' });
    }
  }
  function fx(dt, t) {
    for (let i = FX.length - 1; i >= 0; i--) {
      const f = FX[i], u = (t - f.t0) / f.vida;
      if (u >= 1) { sc.remove(f.o); FX.splice(i, 1); continue; }
      if (f.k === 'anel') { f.o.scale.setScalar(1 + u * 4 * f.tam); f.o.material.opacity = 0.85 * (1 - u); }
      else { f.o.userData.v.y -= 9.8 * dt; f.o.position.addScaledVector(f.o.userData.v, dt); f.o.material.opacity = 1 - u; }
    }
  }
  const VZ = new T.Vector3();
  function peixeReal(i) {
    const L = window.CARDUME || []; if (!L.length) return null;
    const g = L[i % L.length]; const raw = T.SkeletonUtils.clone(g.scene);
    raw.updateMatrixWorld(true); const K = skinBox(raw), sz = VZ.set(K[3] - K[0], K[4] - K[1], K[5] - K[2]), comp = Math.max(sz.x, sz.z) || 1;
    const longoX = sz.x >= sz.z; raw.position.sub(new T.Vector3((K[0] + K[3]) / 2, (K[1] + K[4]) / 2, (K[2] + K[5]) / 2));
    const w = new T.Group(), inner = new T.Group(); inner.add(raw); if (!longoX) inner.rotation.y = Math.PI / 2; // comprimento no eixo X
    w.add(inner); w.scale.setScalar((1.1 + Math.random() * 0.5) / comp);
    w.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; const ms = Array.isArray(o.material) ? o.material : [o.material]; o.material = ms.map(m => { const c = m.clone(); if ('metalness' in c) { c.metalness = 0; c.roughness = 0.5; } if (c.emissive) c.emissive.setRGB(0.22, 0.22, 0.2); return c; }); if (o.material.length === 1) o.material = o.material[0]; } });
    if (g.animations && g.animations.length) { const mx = new T.AnimationMixer(raw); const a = mx.clipAction(g.animations[0]); a.timeScale = 1.6; a.time = Math.random(); a.play(); w.userData.mx = mx; }
    return w;
  }
  let ev = null, proxEv = 45;
  let foco = null; // camera olha o acontecimento
  const EVENTOS = {
    cardume: {
      dur: 5, frases: ['Olha o cardume pulando! Esse lago tá vivo!', 'Eita, um cardume inteiro saltando ali!', 'Viram isso? Peixe pulando pra todo lado!'],
      ini(e) { e.p = pontoLago(10); e.f = []; for (let i = 0; i < 7; i++) { const o = peixeReal(i) || mkFish0({ c: [0xc9d6e3, 0xffb347, 0x9fd3ff][i % 3], s: 0.7 }); o.visible = false; sc.add(o); e.f.push({ o, d: i * 0.35 + Math.random() * 0.2, a: Math.random() * 6.28, s: 1.2 + Math.random() }); } foco = e.p; },
      anda(e, k) { e.f.forEach(f => { const u = (k - f.d) / 0.9; if (u < 0 || u > 1) { f.o.visible = false; if (u > 1 && !f.fim) { f.fim = 1; } return; } if (!f.ok) { f.ok = 1; const q = e.p.clone().add(new T.Vector3(Math.cos(f.a) * 1.5, 0, Math.sin(f.a) * 1.5)); f.q = q; anel(q, 0.6); gotas(q, 8, 2); try { splash(); } catch (x) {} } f.o.visible = true; f.o.position.copy(f.q).add(new T.Vector3(Math.cos(f.a) * u * f.s, Math.sin(Math.PI * u) * 2.2, Math.sin(f.a) * u * f.s)); f.o.rotation.y = -f.a; f.o.rotation.z = (0.5 - u) * 1.6; if (f.o.userData.mx) f.o.userData.mx.update(0.016); if (u > 0.95 && !f.mergulhou) { f.mergulhou = 1; anel(f.o.position, 0.5); } }); },
      fim(e) { e.f.forEach(f => sc.remove(f.o)); }
    },
    baleia: {
      dur: 9, frases: ['Gente, a BALEIA apareceu no lago!', 'Olha o tamanho dessa baleia! Que espetáculo!', 'Eu sabia que tinha baleia aqui!'],
      ini(e) { e.p = pontoLago(8); try { e.o = mkFish(F[4]); } catch (x) { e.o = mkFish0(F[4]); } e.o.scale.multiplyScalar(2.6); e.o.position.set(e.p.x, -4, e.p.z); e.o.rotation.y = Math.random() * 6.28; sc.add(e.o); foco = e.p; },
      anda(e, k, dt) {
        if (e.o.userData.mx) e.o.userData.mx.update(dt);
        const sob = k < 1.5 ? k / 1.5 : k < 7 ? 1 : Math.max(0, 1 - (k - 7) / 2);
        e.o.position.y = -4 + sob * 3.7; e.o.rotation.z = Math.sin(k * 1.5) * 0.05;
        if (k > 1.2 && !e.a) { e.a = 1; anel(e.p, 2); gotas(e.p, 30, 3); try { splash(); } catch (x) {} }
        if (k > 2.5 && k < 5.5 && (!e.j || k - e.j > 0.08)) { e.j = k; const topo = e.p.clone(); topo.y = 1.6; gotas(topo, 4, 5); }
        if (k > 7.2 && !e.b) { e.b = 1; anel(e.p, 1.6); }
      },
      fim(e) { sc.remove(e.o); }
    },
    barco: {
      dur: 6, frases: ['Opa! Os peixes tão pulando por cima do meu barco!', 'Olha isso, pularam por cima do barco!', 'Até os peixes querem pescar comigo!'],
      ini(e) { if (!window.BARCO) { e.f = []; return; } e.f = []; for (let i = 0; i < 5; i++) { const o = peixeReal(i) || mkFish0({ c: 0xc9d6e3, s: 0.7 }); o.visible = false; sc.add(o); e.f.push({ o, d: i * 0.45 }); } foco = BARCO.position.clone(); },
      anda(e, k) {
        const B = window.BARCO; if (!B) return;
        e.f.forEach((f, i) => {
          const u = (k - f.d) / 1.1; if (u < 0 || u > 1) { f.o.visible = false; return; }
          B.updateMatrixWorld(true);
          const lado = i % 2 ? 1 : -1, de = B.localToWorld(new T.Vector3(3.2 * lado, 0, (i - 2) * 0.6)), para = B.localToWorld(new T.Vector3(-3.2 * lado, 0, (i - 2) * 0.6 + 0.4));
          if (!f.ok) { f.ok = 1; de.y = 0; anel(de, 0.5); gotas(de, 8, 2); try { splash(); } catch (x) {} }
          f.o.visible = true; f.o.position.lerpVectors(de, para, u); f.o.position.y = Math.sin(Math.PI * u) * 4.2;
          f.o.rotation.set(0, Math.atan2(-(para.z - de.z), para.x - de.x), (0.5 - u) * 1.8);
          if (f.o.userData.mx) f.o.userData.mx.update(0.016);
          if (u > 0.96 && !f.fim) { f.fim = 1; para.y = 0; anel(para, 0.5); gotas(para, 6, 1.6); }
        });
        foco = B.position.clone();
      },
      fim(e) { e.f.forEach(f => sc.remove(f.o)); }
    },
    chuva: {
      dur: 22, frases: ['Xi, chegou uma chuvinha! Pescador de verdade não liga!', 'Chuva no lago, o peixe adora!', 'Molhou, mas a pescaria continua!'],
      ini(e) {
        const n = window.LEVE ? 600 : 1500, pos = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { pos[i * 3] = C.x + (Math.random() - 0.5) * 80; pos[i * 3 + 1] = Math.random() * 25; pos[i * 3 + 2] = C.z + 10 + (Math.random() - 0.5) * 80; }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
        e.o = new T.Points(g, new T.PointsMaterial({ color: 0xcfe6ff, size: 0.14, transparent: true, opacity: 0 })); sc.add(e.o); e.luz = sun.intensity;
      },
      anda(e, k, dt) {
        const a = e.o.geometry.attributes.position, arr = a.array;
        for (let i = 1; i < arr.length; i += 3) { arr[i] -= dt * 22; if (arr[i] < 0) { arr[i] = 25; if (Math.random() < 0.02) anel(new T.Vector3(arr[i - 1], 0, arr[i + 1]), 0.15); } }
        a.needsUpdate = true;
        const op = Math.min(1, k / 2, (e.dur - k) / 2); e.o.material.opacity = 0.7 * op; sun.intensity = e.luz * (1 - 0.35 * op);
      },
      fim(e) { sc.remove(e.o); sun.intensity = e.luz; }
    },
    arco: {
      dur: 18, frases: ['Que lindo, um arco-íris em cima do lago!', 'Olha o arco-íris, galera! Que vista!'],
      ini(e) {
        e.o = new T.Group(); const cores = [0xff3b30, 0xff9500, 0xffcc00, 0x34c759, 0x00a2ff, 0x5856d6, 0xaf52de];
        cores.forEach((c, i) => { const m = new T.Mesh(new T.TorusGeometry(30 - i * 0.9, 0.45, 6, 64, Math.PI), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false })); e.o.add(m); });
        e.o.position.set(C.x, -2, C.z - 38); sc.add(e.o);
      },
      anda(e, k) { const op = Math.min(1, k / 2, (e.dur - k) / 2) * 0.45; e.o.children.forEach(m => m.material.opacity = op); },
      fim(e) { sc.remove(e.o); }
    }
  };
  const ORDEM = ['cardume', 'barco', 'baleia', 'cardume', 'barco']; // chuva e arco-iris agora fazem parte do clima (clima.js)
  let nEv = 0;
  function cuidaEventos(t, dt) {
    if (!ev) {
      if (t < proxEv || !livre()) return;
      const nome = ORDEM[nEv++ % ORDEM.length], d = EVENTOS[nome];
      ev = { nome, d, t0: t, dur: d.dur }; d.ini(ev); if (foco) ev.pre = 2.5; diz(pick(d.frases), 7);
      return;
    }
    const k = t - ev.t0 - (ev.pre || 0); // espera a camera chegar
    if (k >= 0) { try { ev.d.anda(ev, k, dt); } catch (e) { console.error(e); } }
    if (k >= ev.dur) { try { ev.d.fim(ev); } catch (e) {} ev = null; foco = null; proxEv = t + 70 + Math.random() * 50; }

  }

  // camera mostra o acontecimento (cardume e baleia) se nao tiver pescaria com zoom
  const idleAntes = idleCam;
  idleCam = function (t) {
    idleAntes(t);
    if (!foco || cur) return;
    want.set(foco.x + 9, 5, foco.z + 11); lt.set(foco.x, 0.8, foco.z);
  };

  const quadroAntes = window.onQuadro;
  window.onQuadro = function (dt, t) {
    try { quadroAntes && quadroAntes(dt, t); } catch (e) {}
    fx(dt, t);
    try { cuidaNpcs(t); } catch (e) { console.error(e); }
    try { cuidaEventos(t, dt); } catch (e) { console.error(e); }
  };
  window.eventoObj = () => ev;
  window.eventoAgora = () => ev && (ev.nome + ' ' + (clk.elapsedTime - ev.t0).toFixed(1));
  window.testeEvento = nome => { proxEv = 0; if (nome) { const i = ORDEM.indexOf(nome); if (i >= 0) nEv = i; } };
})();
