const CHAVE = 'som'
const lembrar = (v?: boolean) => { try { if (v !== undefined) localStorage.setItem(CHAVE, v ? 'sim' : 'nao'); return localStorage.getItem(CHAVE) !== 'nao' } catch { return v ?? true } }

/** Todo o som é criado na hora pelo navegador, sem arquivo de áudio: martelo, veludo, papel e o ar do salão. */
export function criarSom() {
  let ligado = lembrar(), ctx: AudioContext | null = null, p: ReturnType<typeof montar> | null = null
  function montar(c: AudioContext) {
    const ganho = (v: number) => { const g = c.createGain(); g.gain.value = v; return g }, filtro = (tipo: BiquadFilterType, f: number, q = 0.7) => { const x = c.createBiquadFilter(); x.type = tipo; x.frequency.value = f; x.Q.value = q; return x }
    const geral = ganho(0); geral.connect(c.createDynamicsCompressor()).connect(c.destination)
    const chiado = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    // Eco de salão de pedra
    const cauda = c.createBuffer(2, c.sampleRate * 2.4, c.sampleRate); for (let k = 0; k < 2; k++) { const x = cauda.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3.6 }
    const eco = c.createConvolver(), eg = ganho(0.42), seco = ganho(1); eco.buffer = cauda; eco.connect(eg).connect(geral); seco.connect(geral); seco.connect(eco)
    const ar = filtro('lowpass', 210, 0.8), ag = ganho(0.05); ar.connect(ag).connect(seco)
    for (const [f, dt] of [[65.4, -4], [98, 5], [130.8, 2]]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = dt; o.connect(ar); o.start() }
    const nota = (f0: number, f1: number, dura: number, vol: number, atraso = 0, tipo: OscillatorType = 'sine') => { const t = c.currentTime + atraso, o = c.createOscillator(), g = ganho(0); o.type = tipo; o.connect(g).connect(seco); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.start(t); o.stop(t + dura + 0.02) }
    const sopro = (f0: number, f1: number, dura: number, vol: number, q = 1, ataque = 0.2, atraso = 0) => { const t = c.currentTime + atraso, s = c.createBufferSource(), f = filtro('bandpass', f0, q), g = ganho(0); s.buffer = chiado; s.connect(f).connect(g).connect(seco); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dura * ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); s.start(t, Math.random() * 1.5, dura + 0.05) }
    return { geral, nota, sopro }
  }
  const volume = () => { if (!ctx || !p) return; const toca = ligado && !document.hidden; if (toca) void ctx.resume(); p.geral.gain.setTargetAtTime(toca ? 0.55 : 0, ctx.currentTime, toca ? 0.05 : 0.06) }
  document.addEventListener('visibilitychange', volume)
  const toca = () => (ligado ? p : null)
  return {
    get ligado() { return ligado },
    /** O navegador só permite som depois de um toque da pessoa. */
    comecar() { if (ctx) return; try { ctx = new AudioContext(); p = montar(ctx); volume() } catch { ctx = null } },
    alternar() { ligado = !ligado; lembrar(ligado); volume(); return ligado },
    /** Madeira maciça contra madeira: estalo seco, corpo oco e um repique leve. */
    martelo(forca = 1) { const q = toca(); if (!q) return; q.sopro(2400, 700, 0.035, 0.75 * forca, 0.8, 0.04); q.nota(410, 285, 0.09, 0.5 * forca, 0, 'triangle'); q.nota(172, 96, 0.17, 0.85 * forca); q.nota(860, 640, 0.045, 0.16 * forca); q.nota(380, 280, 0.06, 0.12 * forca, 0.13, 'triangle'); q.sopro(1900, 700, 0.03, 0.12 * forca, 0.8, 0.05, 0.13) },
    cortina() { const q = toca(); if (!q) return; q.sopro(260, 900, 2.7, 0.24, 0.7, 0.35); q.sopro(1500, 3200, 2.3, 0.05, 0.6, 0.4, 0.1); for (let i = 0; i < 16; i++) q.nota(2300 + Math.random() * 1500, 1900, 0.05, 0.012, 0.15 + i * 0.13 + Math.random() * 0.06) },
    papel() { const q = toca(); if (!q) return; q.sopro(1400, 4800, 0.24, 0.17, 0.9, 0.45); q.sopro(3800, 1300, 0.13, 0.1, 1, 0.2, 0.2) },
    portas() { const q = toca(); if (!q) return; q.nota(62, 41, 1.5, 0.4); q.sopro(170, 420, 1.7, 0.2, 1.6, 0.3); q.nota(196, 230, 0.7, 0.018, 0.2, 'sawtooth') },
  }
}
