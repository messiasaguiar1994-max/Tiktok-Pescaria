// Pescaria ao Vivo - apresentador no barco ("Capitao Pescador")
// Fala com o chat usando a IA do servidor (OpenAI). Sem IA, usa falas prontas e a voz do celular.
(function () {
  const CENTRO = new T.Vector3(0, 0, -24), RAIO = 11.5, VEL = 0.07; // volta no lago
  const cfg = {
    ligado: () => { try { return localStorage.getItem('pesc_apresentador') !== '0'; } catch (e) { return true; } }
  };

  // ---------- barco ----------
  const barco = new T.Group();
  const madeira = M(0x8a5530), madeiraClara = M(0xb07a45), branco = M(0xf4f1ea), vermelho = M(0xd8402f);
  const casco = new T.Mesh(new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), madeira);
  madeira.side = 2; casco.scale.set(1.15, 0.55, 2.4); casco.position.y = 0.4;
  const borda = new T.Mesh(new T.TorusGeometry(1, 0.07, 6, 28), madeiraClara); borda.scale.set(1.15, 2.4, 1); borda.rotation.x = Math.PI / 2; borda.position.y = 0.4;
  const banco1 = new T.Mesh(new T.BoxGeometry(2.0, 0.1, 0.45), madeiraClara); banco1.position.set(0, 0.42, 0.7);
  const banco2 = new T.Mesh(new T.BoxGeometry(2.0, 0.1, 0.45), madeiraClara); banco2.position.set(0, 0.42, -1.1);
  const mastro = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 2.2, 6), madeiraClara); mastro.position.set(0, 1.4, 1.6);
  const bandeira = new T.Mesh(new T.PlaneGeometry(0.8, 0.5), vermelho); bandeira.material.side = 2; bandeira.position.set(0.4, 2.25, 1.6);
  const boia = new T.Mesh(new T.TorusGeometry(0.28, 0.09, 8, 16), branco); boia.position.set(1.12, 0.62, -0.2); boia.rotation.y = Math.PI / 2;
  barco.add(casco, borda, banco1, banco2, mastro, bandeira, boia);
  barco.traverse(o => { if (o.isMesh) { o.castShadow = true; } });

  // personagem provisorio (trocado pelo modelo "apresentador.glb" quando ele existir)
  const lugar = new T.Group(); lugar.position.set(0, 0.47, -0.6); barco.add(lugar);
  function provisorio() {
    const g = new T.Group(), pele = M(0xf2c9a0), roupa = M(0x2f6fd6), chapeu = M(0xffffff);
    const corpo = new T.Mesh(new T.CylinderGeometry(0.3, 0.36, 0.8, 12), roupa); corpo.position.y = 0.45;
    const cab = new T.Mesh(new T.SphereGeometry(0.3, 16, 12), pele); cab.position.y = 1.12;
    const aba = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.05, 16), chapeu); aba.position.y = 1.36;
    const topo = new T.Mesh(new T.CylinderGeometry(0.26, 0.3, 0.26, 16), chapeu); topo.position.y = 1.5;
    const faixa = new T.Mesh(new T.CylinderGeometry(0.305, 0.305, 0.06, 16), M(0x14223d)); faixa.position.y = 1.4;
    const olho = new T.SphereGeometry(0.04, 8, 6), preto = M(0x111111);
    const o1 = new T.Mesh(olho, preto), o2 = new T.Mesh(olho, preto); o1.position.set(-0.1, 1.16, 0.27); o2.position.set(0.1, 1.16, 0.27);
    const boca = new T.Mesh(new T.SphereGeometry(0.07, 10, 6), M(0x7a2020)); boca.scale.set(1.3, 0.35, 0.5); boca.position.set(0, 1.0, 0.27);
    const bracoG = new T.CylinderGeometry(0.08, 0.08, 0.6, 8);
    const bE = new T.Group(), bD = new T.Group();
    const mE = new T.Mesh(bracoG, roupa), mD = new T.Mesh(bracoG, roupa); mE.position.y = -0.3; mD.position.y = -0.3;
    bE.add(mE); bD.add(mD); bE.position.set(-0.36, 0.78, 0); bD.position.set(0.36, 0.78, 0);
    const mic = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), M(0x222222)); mic.position.set(0, -0.62, 0.05); bD.add(mic);
    g.add(corpo, cab, aba, topo, faixa, o1, o2, boca, bE, bD);
    g.userData = { boca, bE, bD, cab };
    return g;
  }
  let pessoa = provisorio(); lugar.add(pessoa);
  let mixer = null, acoes = {};
  barco.scale.setScalar(1.7);
  barco.position.set(CENTRO.x + RAIO, -0.15, CENTRO.z);
  sc.add(barco); window.BARCO = barco;

  // modelo 3D do apresentador (arquivo com "apresentador" no nome)
  window.onModeloApresentador = g => {
    const m = prep(g.scene, 1.75, 1, skinBox(g.scene));
    m.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    lugar.remove(pessoa); pessoa = m; lugar.add(m);
    m.traverse(o => { if (o.isMesh) o.castShadow = true; });
    if (g.animations && g.animations.length) {
      mixer = new T.AnimationMixer(g.scene);
      g.animations.forEach(a => { acoes[nz(a.name)] = mixer.clipAction(a); });
      const parado = Object.keys(acoes).find(k => /idle|parad|respir|stand/.test(k)) || Object.keys(acoes)[0];
      if (parado) acoes[parado].play();
      acoes._parado = acoes[parado];
      acoes._fala = acoes[Object.keys(acoes).find(k => /talk|fala|wave|acen|gesto/.test(k))] || null;
    }
  };

  // barco 3D (arquivo com "barco" no nome): troca o barquinho simples
  window.onModeloBarco = g => {
    [casco, borda, banco1, banco2, mastro, bandeira, boia].forEach(o => o.visible = false);
    const B = skinBox(g.scene), comp = B[3] - B[0] >= B[5] - B[2];
    const m = prep(g.scene, 4.6, 0, B); if (comp) m.rotation.y = Math.PI / 2; // deixa o comprimento no sentido do movimento
    const B2 = skinBox(m); m.position.y += -B2[1] - 0.25; // fundo do casco um pouco abaixo da agua
    barco.scale.setScalar(1.25); barco.add(m); barco.updateMatrixWorld(true);
    // acha a altura do convés na parte de trás do barco (raio de cima para baixo)
    const rc = new T.Raycaster(), alvo = [], z = -0.25 * 4.6 / 1;
    m.traverse(o => { if (o.isMesh) alvo.push(o); });
    let deck = 0.4;
    for (const zz of [z, z * 0.6, z * 1.3]) {
      const o = barco.localToWorld(new T.Vector3(0, 6, zz)); rc.set(o, new T.Vector3(0, -1, 0));
      const h = rc.intersectObjects(alvo, false)[0]; if (h) { deck = barco.worldToLocal(h.point.clone()).y; lugar.position.set(0, deck, zz); break; }
    }
  };

  // ---------- balao de fala ----------
  const css = document.createElement('style');
  css.textContent = `#fala{position:fixed;left:0;top:0;width:max-content;max-width:250px;box-sizing:border-box;
    padding:6px 9px 7px;border-radius:14px;background:#fffef5;border:2px solid #1d1d2b;color:#1d1d2b;
    font:700 11.5px/1.28 system-ui,Roboto,sans-serif;text-align:left;opacity:0;transition:opacity .25s;pointer-events:none;
    box-shadow:0 3px 8px rgba(0,0,0,.35);transform:translate(-50%,-100%);z-index:5}
    #fala.on{opacity:1}
    #fala:after{content:'';position:absolute;left:var(--rabo,50%);bottom:-9px;margin-left:-8px;border:8px solid transparent;border-top:9px solid #1d1d2b;border-bottom:0}
    #fala:before{content:'';position:absolute;left:var(--rabo,50%);bottom:-6px;margin-left:-6px;border:6px solid transparent;border-top:7px solid #fffef5;border-bottom:0;z-index:1}
    #fala b{display:block;color:#c0392b;font-size:9px;letter-spacing:.4px;margin-bottom:1px}`;
  document.head.appendChild(css);
  const balao = document.createElement('div'); balao.id = 'fala'; balao.innerHTML = '<b>CAPITÃO PESCADOR</b><span></span>';
  document.getElementById('st').appendChild(balao);
  const txt = balao.querySelector('span');

  // ---------- estado da live (para a IA saber o que esta acontecendo) ----------
  const chat = []; // ultimos comentarios
  let lider = null, ultimaFala = 0, falando = false, ocupado = false;
  const fila = [];
  // falas prontas de acontecimentos do lago (voz gravada uma vez e guardada; nao gasta IA)
  window.dizPronto = (texto, prio) => { if (!cfg.ligado()) return; if (fila.length > 10) return; fila.push({ tipo: 'parado', texto, prio: prio || 6, t: Date.now(), nomes: [] }); };
  const agora = () => Date.now();
  function contexto() {
    const r = [...P].sort((a, b) => b.pts - a.pts).slice(0, 3).map((p, i) => (i + 1) + 'o ' + p.name + ' (' + p.pts + ' pontos)').join(', ');
    const c = chat.slice(-4).map(x => x.nome + ' disse: ' + x.texto).join(' | ');
    return (P.length ? P.length + ' pessoas sentadas no lago. Ranking: ' + r + '.' : 'Ninguem sentou ainda.') + (c ? ' Ultimos comentarios: ' + c : '');
  }

  // prioridade: maior = mais importante. Eventos velhos sao descartados.
  function poe(tipo, evento, prio, extra) {
    if (!cfg.ligado()) return;
    // junta eventos repetidos do mesmo tipo (ex.: varias pessoas chegando)
    const igual = fila.find(f => f.tipo === tipo && (tipo === 'chegou' || tipo === 'sentou' || tipo === 'chat'));
    if (igual) { igual.evento = evento; igual.t = agora(); igual.nomes = (igual.nomes || []).concat(extra && extra.nome ? [extra.nome] : []); if (extra && 'novo' in extra) igual.novo = extra.novo; return; }
    fila.push({ tipo, evento, prio, t: agora(), nomes: extra && extra.nome ? [extra.nome] : [], ...(extra || {}) });
    if (fila.length > 12) { fila.sort((a, b) => b.prio - a.prio); fila.length = 12; }
  }

  // ---------- balaozinho com o comentario do espectador, em cima da cabeca dele ----------
  const cssE = document.createElement('style');
  cssE.textContent = `.bal-esp{position:fixed;left:0;top:0;max-width:150px;width:max-content;padding:4px 8px;border-radius:12px;background:#fff;border:2px solid #2a6fd6;
    color:#14223d;font:600 10.5px/1.25 system-ui,Roboto,sans-serif;transform:translate(-50%,-100%);pointer-events:none;opacity:0;transition:opacity .25s;z-index:4;word-break:break-word}
    .bal-esp.on{opacity:1}body.captura .bal-esp,body.captura #fala{opacity:0!important;transition:opacity .15s}.bal-esp:after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-6px;border:6px solid transparent;border-top:7px solid #2a6fd6;border-bottom:0}`;
  document.head.appendChild(cssE);
  const balEsp = [], V = new T.Vector3();
  function posEsp(b) {
    const p = b.p; if (!p || !p.g.parent) { b.el.classList.remove('on'); return; }
    p.g.localToWorld(V.set(0, 3.2, 0)); V.project(cam);
    const fora = V.z > 1 || V.x < -1.1 || V.x > 1.1 || V.y < -1.1 || V.y > 1.1;
    b.el.style.visibility = fora ? 'hidden' : 'visible';
    const hw = (b.el.offsetWidth || 120) / 2 + 4; b.el.style.left = Math.min(Math.max((V.x + 1) / 2 * 405, hw), 405 - hw) + "px";
    b.el.style.top = Math.max((1 - V.y) / 2 * 720, 150) + 'px';
  }
  const limpa = t => String(t).replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/\s+/g, ' ').trim().slice(0, 70);
  function mostraComentario(d, tentativa) {
    const p = P.find(x => x.id === d.id);
    if (!p) { if (!tentativa) setTimeout(() => mostraComentario(d, 1), 1500); return; } // quem acabou de entrar ainda esta sentando
    const txt = limpa(d.texto); if (!txt) return;
    let b = balEsp.find(x => x.p === p);
    if (!b) {
      if (balEsp.length >= 4) { const v = balEsp.shift(); v.el.remove(); clearTimeout(v.tm); }
      b = { p, el: document.createElement('div') }; b.el.className = 'bal-esp'; document.getElementById('st').appendChild(b.el); balEsp.push(b);
    }
    b.el.textContent = txt; posEsp(b); setTimeout(() => b.el.classList.add('on'), 30);
    clearTimeout(b.tm); b.tm = setTimeout(() => { b.el.classList.remove('on'); setTimeout(() => { b.el.remove(); const i = balEsp.indexOf(b); if (i >= 0) balEsp.splice(i, 1); }, 300); }, 7000);
  }

  // ganchos do jogo
  let ultTep = 0;
  window.onPesca = (p, peixe, pontos, nivel, rapida) => {
    if (nivel === 0) { // peixinho de tep tep: parabeniza com frase pronta (sem IA)
      if (agora() - ultTep > 12000) { ultTep = agora(); const n = p.name;
        const fr = [n + ' fisgou um peixinho! Boa pescaria!', 'Olha o peixinho do ' + n + '! Parabéns!', 'Mandou bem, ' + n + '! Mais um no balde!', 'É peixe! ' + n + ' tá pegando o jeito!', n + ' pescou mais um! Quem será o próximo?', 'Que capricho, ' + n + '! Peixinho fresquinho!'];
        fila.push({ tipo: 'parado', texto: fr[Math.random() * fr.length | 0], semCache: true, prio: 6, t: agora(), nomes: [n] }); }
    } else if (!rapida) poe('pesca', p.name + ' acabou de pescar: ' + peixe + ' (vale ' + pontos + ' pontos). Elogie e comente o peixe.', 5 + nivel, { nome: p.name });
    const top = [...P].sort((a, b) => b.pts - a.pts)[0];
    if (top && lider && top !== lider) poe('lider', top.name + ' passou ' + lider.name + ' e agora e o primeiro do ranking! Provoque o pessoal a reagir.', 9);
    if (top) lider = top;
  };
  window.apresentadorBarco = p => { poe('barco', p.name + ' chegou a 500 pontos e SUBIU NO BARCO para pescar junto com voce, o capitao! De as boas-vindas a bordo com muita festa e desafie os outros a chegarem a 500.', 9, { nome: p.name }); };
  window.apresentadorMergulho = p => { poe('mergulho', p.name + ' chegou a ' + (p.mgN * 100) + ' pontos e vai dar um MERGULHO comemorativo no lago! Narre a comemoracao e desafie os outros a chegarem a 100 pontos tambem.', 8, { nome: p.name }); };
  window.onSentou = p => {}; // sem boas-vindas individuais (economiza credito)
  window.apresentadorTrono = p => { poe('trono', p.name + ' chegou a 200 pontos e ganhou o banco gigante, acima de todo mundo! Comemore curtinho.', 8, { nome: p.name }); };
  const jaFalou = new Set();
  window.apresentadorEvento = d => {
    if (d.tipo === 'comentario' && d.texto) {
      chat.push({ nome: d.nome, texto: String(d.texto).slice(0, 120) }); if (chat.length > 8) chat.shift();
      try { mostraComentario(d); } catch (e) {}
      const novo = !jaFalou.has(d.nome); jaFalou.add(d.nome);
      poe('chat', novo
        ? d.nome + ' acabou de entrar no jogo comentando: "' + String(d.texto).slice(0, 120) + '". Chame pelo nome, de as boas-vindas ao lago e responda o comentario, bem curtinho.'
        : 'Responda pelo nome o comentario de ' + d.nome + ': "' + String(d.texto).slice(0, 120) + '"', 4, { nome: d.nome, novo });
    } // quem chega na live nao e cumprimentado (economiza credito)
  };

  // ---------- falas prontas (quando a IA nao esta disponivel) ----------
  const pick = a => a[Math.random() * a.length | 0];
  function falaPronta(f) {
    const n = f.nomes && f.nomes.length ? f.nomes[f.nomes.length - 1] : 'galera';
    switch (f.tipo) {
      case 'pesca': return pick(['OLHA ISSO! ' + n + ' fisgou um peixão! Que pescaria!', 'É PEIXE! ' + n + ' tá on fire hoje!', 'Segura que vem! ' + n + ' puxou mais um!']);
      case 'lider': { const t = [...P].sort((a, b) => b.pts - a.pts)[0]; return pick(['Mudou o ranking! ' + (t ? t.name : n) + ' assumiu a liderança!', 'Olha só, ' + (t ? t.name : n) + ' tá em primeiro agora!']); }
      case 'barco': return pick(['Bem-vindo a bordo, ' + n + '! Agora pesca comigo no barco!', 'Olha quem subiu no barco! ' + n + ', 500 pontos!']);
      case 'trono': return pick([n + ' chegou nos 200 e ganhou o banco gigante!', 'Olha o trono do ' + n + '! 200 pontos!']);
      case 'mergulho': return pick(['OLHA O MERGULHO! ' + n + ' bateu 100 pontos!', 'Que mergulho, ' + n + '! Cem pontos!']);
      case 'chat': return f.novo ? pick(['Bem-vindo ao lago, ' + n + '! Pega a vara e boa pescaria!', 'Olha quem chegou! Seja bem-vindo, ' + n + '!', 'Opa, ' + n + ' chegou no lago! Boa pescaria!']) : pick(['É isso aí, ' + n + '! O peixe tá mordendo!', 'Boa, ' + n + '! Que lago animado hoje!', 'Valeu, ' + n + '! Tamo junto nessa pescaria!']);
      default: return pick(['Dá um tep tep na telinha que o peixe vem!', 'Que pescaria boa hoje, hein, galera!', 'Olha o ranking, galera, tá pegando fogo!']);
    }
  }

  // ---------- voz ----------
  function vozCelular(texto) {
    return new Promise(ok => {
      try {
        const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR'; u.rate = 1.3; u.pitch = 1.08;
        const v = speechSynthesis.getVoices().find(x => /pt[-_]BR/i.test(x.lang)) || speechSynthesis.getVoices().find(x => /^pt/i.test(x.lang));
        if (!v) { setTimeout(ok, 1500 + texto.length * 60); return; } // sem voz em portugues: nao fala em outra lingua
        u.voice = v;
        u.onend = ok; u.onerror = ok; speechSynthesis.speak(u);
        setTimeout(ok, 1500 + texto.length * 90);
      } catch (e) { setTimeout(ok, 1500 + texto.length * 60); }
    });
  }
  // voz mais alta sem estourar: ganho + limitador (?voz=1..6 na URL muda o volume)
  function ganhoVoz() { const q = parseFloat(new URLSearchParams(location.search).get('voz')); return (q > 0 && q <= 8) ? q : 3.5; }
  let LIMV = null;
  function limitadorVoz() {
    if (LIMV && LIMV.context === AC) return LIMV;
    const c = AC.createDynamicsCompressor();
    c.threshold.value = -14; c.knee.value = 4; c.ratio.value = 20; c.attack.value = 0.002; c.release.value = 0.2;
    c.connect(AC.destination); LIMV = c; return c;
  }
  async function vozIA(b64) {
    try { snd(); } catch (e) {}
    const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const buf = await AC.decodeAudioData(u8.buffer);
    return new Promise(ok => {
      const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = ganhoVoz(); s.buffer = buf; s.connect(g); g.connect(limitadorVoz());
      s.onended = ok; s.start(); setTimeout(ok, buf.duration * 1000 + 500);
    });
  }

  // musica de fundo fica bem mais baixa enquanto o capitao fala
  function abaixaMusica(sim) {
    const g = window.MUSICA_GAIN; if (!g || !AC) return;
    const v = window.VOL_MUSICA || .22;
    try { g.gain.setTargetAtTime(sim ? v * 0.3 : v, AC.currentTime, sim ? 0.15 : 0.6); } catch (e) {}
  }
  let inicioFala = 0, nSlot = 0;
  async function falar(f) {
    ocupado = true; inicioFala = agora();
    let texto = '', audio = '';
    const srv = window.SERVIDOR, usu = (localStorage.getItem('pesc_usuario') || 'teste');
    if (f.tipo === 'parado' && f.texto) { texto = f.texto; if (f.semCache) { if (iaLigada()) { const j = await pedeVoz(texto); audio = j.audio || ''; } } else audio = await vozGuardada(texto, iaLigada()) || ''; } // frase pronta: voz guardada
    else if (srv && (f.teste || podeIA())) {
      try {
        const c = new AbortController(), tm = setTimeout(() => c.abort(), 12000);
        const r = await fetch(srv + '/apresentador', { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ usuario: usu, evento: f.evento, contexto: contexto(), vozNome: localStorage.getItem('pesc_voz') || '', teste: !!f.teste }) });
        clearTimeout(tm);
        const j = await r.json();
        if (j.texto) { texto = j.texto; audio = j.audio || ''; }
        else if (j.erro === 'sem_chave' || j.erro === 'chave_invalida' || j.erro === 'sem_credito') { window.apresentadorIA = false; window.apresentadorAviso && apresentadorAviso(j.erro); }
      } catch (e) {}
    }
    if (!texto) texto = falaPronta(f);
    if (!audio && iaLigada()) { const j = await pedeVoz(texto); if (j.audio) audio = j.audio; }
    window.ultimaVoz = audio ? 'ia' : 'celular';
    abaixaMusica(true);
    txt.textContent = texto; balao.classList.add('on'); falando = true; closeBarco = true; nFalas++;
    if (acoes._fala) { acoes._fala.reset().fadeIn(.3).play(); }
    try { if (audio) await vozIA(audio); else await vozCelular(texto); } catch (e) { await new Promise(r => setTimeout(r, 2500)); }
    falando = false; if (acoes._fala) acoes._fala.fadeOut(.4);
    abaixaMusica(false);
    setTimeout(() => balao.classList.remove('on'), 1200);
    ultimaFala = agora(); ocupado = false;
  }

  // assuntos para animar a live quando ninguem esta fazendo nada
  let nAssunto = 0;
  const lider1 = () => [...P].sort((a, b) => b.pts - a.pts)[0];
  // explicacoes das legendas: frases prontas (a voz de cada uma e gravada 1 vez e guardada no celular)
  const FRASES = [
    ['Bem-vindos à Pescaria ao Vivo, o lago mais animado do TikTok!', 'Que tarde linda pra pescar, hein, galera!', 'Aqui é o Capitão Pescador, direto do meu barquinho!'],
    ['Dá aquele tep tep na telinha que o peixinho vem!', 'Tep tep na tela, galera, que o lago esquenta!'],
    ['Quem vai ser o rei do ranking hoje, hein?', 'O primeiro lugar tá aí, quem vai tomar?', 'Olha o ranking, galera! Tá pegando fogo!'],
    ['Esse lago tá cheio de peixe hoje, que beleza!', 'Ouvi dizer que tem uma baleia escondida nesse lago!'],
    ['Chegou nos 100 pontos? É mergulho no lago!', 'Cem pontos e o pescador pula na água, que festa!'],
    ['Com 200 pontos o pescador ganha o banco gigante!', 'Banco gigante, lá no alto, pra quem chegar nos 200!'],
    ['Com 500 pontos o pescador vem pescar no meu barco!', 'Quinhentos pontos e tem lugar pra você aqui no barco!'],
    ['Pescador que é pescador tem paciência, viu?', 'Contam que já pescaram um peixe do tamanho desse barco aqui!'],
    ['Eita modão bom, hein!', 'Êta música boa pra afogar as mágoas!', 'Essa música combina demais com pescaria!', 'Ô musiquinha boa pra pescar, sô!']
  ];

  const vozAtual = () => localStorage.getItem('pesc_voz') || 'cedar';
  const chaveVoz = t => vozAtual() + '|' + t;
  const lerVoz = k => window.abreBanco ? abreBanco().then(db => new Promise(ok => { const q = db.transaction('vozes').objectStore('vozes').get(k); q.onsuccess = () => ok(q.result ? q.result.a : null); q.onerror = () => ok(null); })).catch(() => null) : Promise.resolve(null);
  const salvaVoz = (k, a) => window.abreBanco ? abreBanco().then(db => new Promise(ok => { const tx = db.transaction('vozes', 'readwrite'); tx.objectStore('vozes').put({ k, a }); tx.oncomplete = ok; tx.onerror = ok; })).catch(() => {}) : Promise.resolve();
  async function pedeVoz(texto) {
    const c = new AbortController(), tm = setTimeout(() => c.abort(), 15000);
    try {
      const r = await fetch(window.SERVIDOR + '/voz', { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ texto, vozNome: vozAtual() }) });
      const j = await r.json(); clearTimeout(tm); return j;
    } catch (e) { clearTimeout(tm); return { erro: 'sem resposta do servidor' }; }
  }
  // voz de uma frase pronta: usa a guardada; se nao tiver, grava (so se a IA puder ser usada agora)
  async function vozGuardada(texto, podeGravar) {
    const k = chaveVoz(texto), a = await lerVoz(k); if (a) return a;
    if (!podeGravar || !window.SERVIDOR) return null;
    const j = await pedeVoz(texto); if (j.audio) { await salvaVoz(k, j.audio); return j.audio; }
    if (j.erro === 'sem_chave' || j.erro === 'chave_invalida' || j.erro === 'sem_credito') window.apresentadorAviso && apresentadorAviso(j.erro);
    return null;
  }
  window.gravarFalasProntas = async (prog) => {
    if (!window.SERVIDOR) return { erro: 'sem servidor' };
    const todas = FRASES.flat(); let novas = 0, i = 0;
    for (const t of todas) {
      i++; prog && prog(i, todas.length);
      if (await lerVoz(chaveVoz(t))) continue;
      const j = await pedeVoz(t); if (!j.audio) return { erro: j.erro || 'falhou', novas, total: i - 1 };
      await salvaVoz(chaveVoz(t), j.audio); novas++;
    }
    return { novas, total: todas.length };
  };
  // a IA (que gasta credito) so e usada com a chave ligada e a live conectada
  const iaLigada = () => localStorage.getItem('pesc_ia') !== '0' && window.apresentadorIA !== false && !!window.SERVIDOR;
  const podeIA = () => localStorage.getItem('pesc_ia') !== '0' && !!window.LIVE_CONECTADA && window.apresentadorIA !== false && !!window.SERVIDOR;


  window.testarVoz = () => { if (ocupado) return false; window.apresentadorIA = undefined; falar({ tipo: 'parado', teste: true, evento: 'Teste de voz: se apresente rapidinho para a live e chame o pessoal pra pescar.', prio: 1, nomes: [] }); return true; };
  // escolhe o proximo assunto
  setInterval(() => {
    if (ocupado || !cfg.ligado()) return;
    const menu = document.getElementById('menu'); if (menu && !menu.classList.contains('fora')) { ultimaFala = Math.max(ultimaFala, agora() - 25000); return; } // so fala com o jogo na tela
    const t = agora();
    // regras para economizar credito:
    // - presente (peixe de presente, mergulho, barco, troca de lider): ele comenta logo (no maximo 1 fala a cada 8s)
    // - fora isso, ele so fala 1 vez a cada 20 segundos: responde o que tiver de mais recente (comentario, quem chegou) ou puxa assunto
    for (let i = fila.length - 1; i >= 0; i--) if (t - fila[i].t > (fila[i].prio >= 6 ? 40000 : 25000)) fila.splice(i, 1);
    if (t - ultimaFala < 1500) return;
    const presente = fila.filter(f => f.prio >= 6).sort((a, b) => b.prio - a.prio || b.t - a.t)[0];
    if (presente && t - inicioFala >= 8000) { fila.splice(fila.indexOf(presente), 1); return falar(presente); }
    // quem comenta: o capitao responde pelo nome (no maximo 1 fala a cada 9s)
    const com = fila.filter(f => f.tipo === 'chat').sort((a, b) => b.t - a.t)[0];
    if (com && t - inicioFala >= 9000) { fila.splice(fila.indexOf(com), 1); return falar(com); }
    if (t - inicioFala < 20000) return;
    nSlot++;
    if (fila.length && podeIA()) { fila.sort((a, b) => b.prio - a.prio || b.t - a.t); return falar(fila.shift()); }
    const op = FRASES[nAssunto++ % FRASES.length];
    falar({ tipo: 'parado', texto: op[Math.random() * op.length | 0], prio: 1, nomes: [] });
  }, 600);
  ultimaFala = agora() - 12000; // primeira fala uns 8s depois de abrir

  // ---------- camera: de vez em quando mostra o barco enquanto ele fala ----------
  let closeBarco = false, nFalas = 0;
  const idleOrig = idleCam;
  idleCam = function (t) {
    idleOrig(t);
    if (falando && closeBarco && !cur) {
      const fx = Math.cos(ang) * 6.5, fz = Math.sin(ang) * 6.5;
      want.set(barco.position.x - fx * 0.2 + 5.5, 3.6, barco.position.z + 6.5);
      lt.set(barco.position.x, 1.6, barco.position.z);
    }
  };

  // ---------- o capitao tambem pesca do barco ----------
  const vara = new T.Group(); vara.position.set(0.35, 1.1, 0.2); lugar.add(vara);
  const varaM = new T.Mesh(new T.CylinderGeometry(0.02, 0.035, 2.4, 6), M(0x5a3a1e)); varaM.position.y = 1.1; vara.add(varaM);
  vara.rotation.order = 'YXZ'; vara.rotation.y = Math.PI / 2; vara.rotation.x = 0.9;
  const ponta = new T.Object3D(); ponta.position.y = 2.3; vara.add(ponta);
  const linhaG = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]);
  const linhaC = new T.Line(linhaG, new T.LineBasicMaterial({ color: 0xffffff })); linhaC.frustumCulled = false; linhaC.visible = false; sc.add(linhaC);
  const boiaC = new T.Mesh(new T.SphereGeometry(0.1, 10, 8), M(0xe23a2e)); boiaC.visible = false; sc.add(boiaC);
  const ACHADOS = [
    { tipo: 'peixe', peso: 5, frases: ['Olha o peixinho do capitão!', 'Pesquei um! O capitão ainda tá em forma!', 'Esse vai pro jantar do capitão!'] },
    { tipo: 'bota', peso: 2, frases: ['Uma bota velha? De novo?!', 'Achei a bota que perdi ano passado!'] },
    { tipo: 'pneu', peso: 1, frases: ['Um pneu! Quem jogou isso no meu lago?!', 'Pneu no anzol, que vergonha, capitão!'] },
    { tipo: 'galocha', peso: 1, frases: ['Uma galocha amarela, que pescaria chique!', 'Galocha! Agora só falta achar o par!'] }
  ];
  function mkAchado(tipo) {
    if (tipo === 'peixe') { try { const f = mkFish(F[R() < 0.7 ? 0 : 1]); f.scale.multiplyScalar(0.9); return f; } catch (e) {} }
    const g = new T.Group();
    if (tipo === 'pneu') { const t = new T.Mesh(new T.TorusGeometry(0.32, 0.13, 10, 20), M(0x1b1b1b)); g.add(t); }
    else {
      const cor = tipo === 'galocha' ? 0xf2c230 : 0x5b3a22;
      const cano = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.5, 10), M(cor)); cano.position.y = 0.25;
      const pe = new T.Mesh(new T.BoxGeometry(0.26, 0.16, 0.42), M(cor)); pe.position.set(0, 0.02, 0.1);
      g.add(cano, pe);
    }
    return g;
  }
  let pesca = null, proxPesca = 25;
  function capitaoPesca(t) {
    if (!pesca) {
      if (t < proxPesca || falando || cur || window.MERGULHO) { vara.rotation.x += (0.9 - vara.rotation.x) * 0.1; return; }
      pesca = { t0: t, fase: 0 };
    }
    const e = t - pesca.t0, pt = ponta.getWorldPosition(new T.Vector3());
    if (e < 0.6) { vara.rotation.x = 0.9 - 1.2 * Math.sin(Math.PI * e / 0.6); }
    else if (e < 6) { // linha na agua, esperando
      if (pesca.fase < 1) { pesca.fase = 1; const lado = barco.localToWorld(new T.Vector3(4.5, 0, 0)); pesca.b = new T.Vector3(lado.x, 0.08, lado.z); }
      vara.rotation.x = 1.1 + (e > 4.6 ? Math.sin(e * 30) * 0.08 : 0);
      boiaC.visible = linhaC.visible = true; boiaC.position.copy(pesca.b); boiaC.position.y = 0.08 + (e > 4.6 ? Math.sin(e * 25) * 0.08 : Math.sin(e * 2) * 0.02);
    } else if (e < 7.6) { // puxa
      if (pesca.fase < 2) {
        pesca.fase = 2; let s = R() * ACHADOS.reduce((a, x) => a + x.peso, 0); pesca.a = ACHADOS.find(x => (s -= x.peso) < 0) || ACHADOS[0];
        pesca.o = mkAchado(pesca.a.tipo); sc.add(pesca.o); try { splash(); } catch (x) {}
      }
      const u = (e - 6) / 1.6; vara.rotation.x = 1.1 - 1.4 * Math.min(1, u * 1.5);
      const dst = barco.localToWorld(new T.Vector3(0, 1.4, 0)); pesca.o.position.lerpVectors(pesca.b, dst, u); pesca.o.position.y += Math.sin(Math.PI * u) * 2.2; pesca.o.rotation.z = Math.sin(u * 10) * 0.6;
      boiaC.position.copy(pesca.o.position);
    } else if (e < 9.5) {
      if (pesca.fase < 3) { pesca.fase = 3; const fr = pesca.a.frases; try { dizPronto(fr[R() * fr.length | 0], 6); } catch (x) {} }
      const dst = barco.localToWorld(new T.Vector3(0, 1.4 + Math.sin(e * 3) * 0.1, 0)); pesca.o.position.copy(dst); pesca.o.rotation.y += 0.05;
    } else {
      sc.remove(pesca.o); boiaC.visible = linhaC.visible = false; pesca = null; proxPesca = t + 50 + R() * 40; return;
    }
    if (linhaC.visible) { const a = linhaG.attributes.position; a.setXYZ(0, pt.x, pt.y, pt.z); a.setXYZ(1, boiaC.position.x, boiaC.position.y, boiaC.position.z); a.needsUpdate = true; }
  }

  // ---------- movimento ----------
  let ang = 0;
  const CAB = new T.Vector3();
  function posBalao() {
    if (!balao.classList.contains('on')) return;
    lugar.localToWorld(CAB.set(0, mixer ? 2.0 : 1.75, 0)); // um pouco acima da cabeca
    CAB.project(cam);
    const W = 405, H = 720, bw = balao.offsetWidth || 160, bh = balao.offsetHeight || 50;
    let x = (CAB.x + 1) / 2 * W, y = (1 - CAB.y) / 2 * H - 6;
    if (CAB.z > 1) { x = W / 2; y = H * 0.55; } // atras da camera: deixa no meio
    const xmin = bw / 2 + 6, xmax = W - bw / 2 - 6, ymin = bh + 140, ymax = H - 20; // nao cobre o ranking/legenda
    const xc = Math.min(Math.max(x, xmin), xmax), yc = Math.min(Math.max(y, ymin), ymax);
    balao.style.left = xc + 'px'; balao.style.top = yc + 'px';
    balao.style.setProperty('--rabo', Math.min(Math.max(50 + (x - xc) / bw * 100, 12), 88) + '%');
  }
  window.onQuadro = (dt, t) => {
    document.body.classList.toggle('captura', !!cur); // na hora da captura do peixe, esconde os baloes
    posBalao(); try { capitaoPesca(t); } catch (e) {}
    if (mixer) mixer.update(dt);
    ang += VEL * dt;
    const x = CENTRO.x + Math.cos(ang) * RAIO, z = CENTRO.z + Math.sin(ang) * RAIO * 0.75;
    barco.position.set(x, -0.15 + Math.sin(t * 1.6) * 0.06, z);
    barco.rotation.y = Math.atan2(-Math.sin(ang) * RAIO, Math.cos(ang) * RAIO * 0.75) + Math.PI / 2 + Math.PI;
    barco.rotation.z = Math.sin(t * 1.3) * 0.04; barco.rotation.x = Math.sin(t * 1.1) * 0.03;
    bandeira.rotation.y = Math.sin(t * 4) * 0.25;
    // apresentador vira para a camera e mexe a boca/braco quando fala
    const alvo = new T.Vector3().copy(cam.position); lugar.updateWorldMatrix(true, false);
    const local = lugar.worldToLocal(alvo); pessoa && (pessoa.rotation.y = Math.atan2(local.x, local.z));
    const u = pessoa.userData || {};
    if (u.boca) u.boca.scale.y = falando ? 0.35 + Math.abs(Math.sin(t * 14)) * 0.9 : 0.35;
    if (u.bD) u.bD.rotation.x = falando ? -1.2 + Math.sin(t * 3) * 0.15 : -0.2;
    if (u.bE) u.bE.rotation.z = falando ? 0.5 + Math.sin(t * 5) * 0.5 : 0.1;
    if (u.cab) u.cab.rotation.z = falando ? Math.sin(t * 6) * 0.08 : 0;
    if (mixer && pessoa) { // balanca o corpo e "gesticula" enquanto fala
      pessoa.rotation.z = falando ? Math.sin(t * 3.2) * 0.06 : pessoa.rotation.z * 0.9;
      pessoa.position.y = falando ? Math.abs(Math.sin(t * 6.5)) * 0.04 : 0;
      if (acoes._fala == null && acoes._parado) acoes._parado.timeScale = falando ? 1.8 : 1;
    }
    balEsp.forEach(posEsp);
    if (!mixer && pessoa) pessoa.position.y = falando ? Math.abs(Math.sin(t * 7)) * 0.05 : 0;
  };
})();
