// Pescaria ao Vivo - clima do lago: a cada 5 minutos o cenario muda
// ordem: sol (abertura) -> chuva -> arco-iris -> sol -> neve -> neblina -> noite -> chuva ...
(function () {
  const TROCA = 300;                 // segundos em cada clima (5 minutos)
  const ORDEM = ['chuva', 'arco', 'sol', 'neve', 'neblina', 'noite'];
  const C = new T.Vector3(LC[0], 0, LC[1]);
  const hemi = sc.children.find(o => o.isHemisphereLight);
  const cor = h => new T.Color(h);

  // como cada clima deixa o ceu, a nevoa e as luzes
  const BASE = {
    ceu: sc.background.clone(), nevoa: sc.fog.color.clone(), perto: sc.fog.near, longe: sc.fog.far,
    hemi: hemi ? hemi.intensity : 1, hemiCor: hemi ? hemi.color.clone() : cor(0xffffff), hemiChao: hemi ? hemi.groundColor.clone() : cor(0x4a7a3a),
    sol: sun.intensity, solCor: sun.color.clone()
  };
  const CLIMA = {
    sol: {},
    chuva: { ceu: cor(0x7d8b9b), nevoa: cor(0x95a2b0), perto: 25, longe: 95, hemi: 0.75, sol: 0.55, chuva: 1,
      frases: ['Xi, chegou uma chuvinha! Pescador de verdade não liga!', 'Chuva no lago, o peixe adora!', 'Molhou, mas a pescaria continua!'] },
    arco: { ceu: cor(0x8fd0ff), nevoa: cor(0xc4e6ff), sol: 1.35, arco: 1,
      frases: ['Que lindo, um arco-íris em cima do lago!', 'Olha o arco-íris, galera! Que vista!'] },
    neve: { ceu: cor(0xb9c8d8), nevoa: cor(0xdde6ef), perto: 25, longe: 100, hemi: 1.05, hemiCor: cor(0xe8f2ff), hemiChao: cor(0xc9d6e6), sol: 0.8, solCor: cor(0xe6efff), neve: 1,
      frases: ['Nevando no lago! Que frio, galera!', 'Neve na pescaria, quem diria!', 'Brrr! Até o peixe tá de casaco hoje!'] },
    neblina: { ceu: cor(0xc3cbd3), nevoa: cor(0xc3cbd3), perto: 4, longe: 38, hemi: 0.9, sol: 0.6,
      frases: ['Baixou uma neblina no lago, olha só!', 'Com essa neblina, nem dá pra ver o outro lado do lago!'] },
    noite: { ceu: cor(0x0a1430), nevoa: cor(0x0d1a38), perto: 30, longe: 110, hemi: 0.35, hemiCor: cor(0x6d82c4), hemiChao: cor(0x1b2a3a), sol: 0.45, solCor: cor(0xa9bfff), estrelas: 1,
      frases: ['Anoiteceu no lago! Pescaria noturna, que delícia!', 'Olha as estrelas, galera! Noite linda pra pescar!'] },
  };
  const alvo = n => {
    const c = CLIMA[n] || {};
    return {
      ceu: c.ceu || BASE.ceu, nevoa: c.nevoa || BASE.nevoa, perto: c.perto ?? BASE.perto, longe: c.longe ?? BASE.longe,
      hemi: c.hemi ?? BASE.hemi, hemiCor: c.hemiCor || BASE.hemiCor, hemiChao: c.hemiChao || BASE.hemiChao,
      sol: c.sol ?? BASE.sol, solCor: c.solCor || BASE.solCor,
      chuva: c.chuva || 0, neve: c.neve || 0, arco: c.arco || 0, estrelas: c.estrelas || 0
    };
  };

  // ---------- particulas (chuva e neve), arco-iris e estrelas ----------
  function pontos(n, cor0, tam) {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = C.x + (Math.random() - 0.5) * 80; pos[i * 3 + 1] = Math.random() * 25; pos[i * 3 + 2] = C.z + 10 + (Math.random() - 0.5) * 80; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const o = new T.Points(g, new T.PointsMaterial({ color: cor0, size: tam, transparent: true, opacity: 0, depthWrite: false }));
    o.frustumCulled = false; o.visible = false; sc.add(o); return o;
  }
  const N = window.LEVE ? 600 : 1500;
  const CHUVA = pontos(N, 0xcfe6ff, 0.14), NEVE = pontos(N, 0xffffff, 0.3);
  const ARCO = new T.Group();
  [0xff3b30, 0xff9500, 0xffcc00, 0x34c759, 0x00a2ff, 0x5856d6, 0xaf52de].forEach((c, i) => {
    ARCO.add(new T.Mesh(new T.TorusGeometry(30 - i * 0.9, 0.45, 6, 64, Math.PI), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, fog: false })));
  });
  ARCO.position.set(C.x, -2, C.z - 38); ARCO.visible = false; sc.add(ARCO);
  const EST = (() => {
    const n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, y = 0.08 + Math.random() * 0.9, r = 150, h = Math.sqrt(1 - y * y); pos[i * 3] = Math.cos(a) * h * r; pos[i * 3 + 1] = y * r; pos[i * 3 + 2] = C.z + Math.sin(a) * h * r; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const o = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 1.3, transparent: true, opacity: 0, fog: false, depthWrite: false, sizeAttenuation: true }));
    o.frustumCulled = false; o.visible = false; sc.add(o); return o;
  })();
  const LUA = new T.Mesh(new T.SphereGeometry(5, 20, 14), new T.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0, fog: false }));
  LUA.position.set(-45, 60, C.z - 110); LUA.visible = false; sc.add(LUA);

  // ---------- estado atual (vai mudando devagar ate o alvo) ----------
  const agora = alvo('sol');
  const now = { ceu: BASE.ceu.clone(), nevoa: BASE.nevoa.clone(), perto: BASE.perto, longe: BASE.longe, hemi: BASE.hemi, hemiCor: BASE.hemiCor.clone(), hemiChao: BASE.hemiChao.clone(), sol: BASE.sol, solCor: BASE.solCor.clone(), chuva: 0, neve: 0, arco: 0, estrelas: 0 };
  let meta = agora, nome = 'sol', idx = ORDEM.indexOf('sol'), prox = TROCA;

  function muda(n) {
    nome = n; meta = alvo(n); window.CLIMA_ATUAL = n;
    const fr = (CLIMA[n] || {}).frases;
    if (fr) try { window.dizPronto && dizPronto(fr[Math.random() * fr.length | 0], 6); } catch (e) {}
  }

  function anda(dt, t) {
    if (t >= prox) { idx = (idx + 1) % ORDEM.length; muda(ORDEM[idx]); prox = t + TROCA; }
    const k = 1 - Math.exp(-dt / 2.2); // transicao suave (uns 6 segundos)
    now.ceu.lerp(meta.ceu, k); now.nevoa.lerp(meta.nevoa, k); now.hemiCor.lerp(meta.hemiCor, k); now.hemiChao.lerp(meta.hemiChao, k); now.solCor.lerp(meta.solCor, k);
    ['perto', 'longe', 'hemi', 'sol', 'chuva', 'neve', 'arco', 'estrelas'].forEach(c => { now[c] += (meta[c] - now[c]) * k; });
    sc.background.copy(now.ceu); sc.fog.color.copy(now.nevoa); sc.fog.near = now.perto; sc.fog.far = now.longe;
    if (hemi) { hemi.intensity = now.hemi; hemi.color.copy(now.hemiCor); hemi.groundColor.copy(now.hemiChao); }
    sun.intensity = now.sol; sun.color.copy(now.solCor);

    // chuva caindo rapido
    CHUVA.visible = now.chuva > 0.01; CHUVA.material.opacity = 0.7 * now.chuva;
    if (CHUVA.visible) {
      const a = CHUVA.geometry.attributes.position, arr = a.array;
      for (let i = 1; i < arr.length; i += 3) { arr[i] -= dt * 22; if (arr[i] < 0) arr[i] = 25; }
      a.needsUpdate = true;
    }
    // neve caindo devagar, balancando
    NEVE.visible = now.neve > 0.01; NEVE.material.opacity = 0.9 * now.neve;
    if (NEVE.visible) {
      const a = NEVE.geometry.attributes.position, arr = a.array;
      for (let i = 0; i < arr.length; i += 3) { arr[i + 1] -= dt * 2.2; arr[i] += Math.sin(t * 1.3 + i) * dt * 0.6; if (arr[i + 1] < 0) arr[i + 1] = 25; }
      a.needsUpdate = true;
    }
    ARCO.visible = now.arco > 0.01; ARCO.children.forEach(m => m.material.opacity = 0.45 * now.arco);
    EST.visible = LUA.visible = now.estrelas > 0.01; EST.material.opacity = now.estrelas; LUA.material.opacity = now.estrelas;
  }

  const quadroAntes = window.onQuadro;
  window.onQuadro = function (dt, t) {
    try { quadroAntes && quadroAntes(dt, t); } catch (e) {}
    try { anda(Math.min(dt, 0.1), t); } catch (e) { console.error(e); }
  };
  window.CLIMA_ATUAL = 'sol';
  // para testar: no console, testeClima('noite')
  window.testeClima = n => { const i = ORDEM.indexOf(n); if (i >= 0) { idx = i; muda(n); prox = clk.elapsedTime + TROCA; } };
})();
