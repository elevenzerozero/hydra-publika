(function () {
  if (window.__pub && window.__pub.v === 3) {
    s0.init({ src: window.__pub.cv, dynamic: true })
    if (!document.body.contains(window.__pub.qr)) document.body.appendChild(window.__pub.qr)
    return
  }
  if (window.__pub) {
    cancelAnimationFrame(window.__pub.raf)
    if (window.__pub.es) window.__pub.es.close()
    if (window.__pub.qr) window.__pub.qr.remove()
    if (window.__pub.ov) window.__pub.ov.remove()
    window.__pub.dead = true
  }

  const TOPIC = "hydra-publika-e6e5bd54"

  let qrUrl = "https://ntfy.sh/" + TOPIC
  const me = document.currentScript && document.currentScript.src
  if (me) qrUrl = new URL("poslji.html", me).href

  window.T = Object.assign({ size: 0.07, speed: 0.04 }, window.T || {})
  const CENTER = 0.6, FADE = 1, MAX = 60, MAXCHARS = 80

  const cv = document.createElement("canvas")
  const qr = document.createElement("canvas")
  qr.style.cssText = "position:fixed;top:20px;right:20px;z-index:9999;pointer-events:none;image-rendering:pixelated"
  document.body.appendChild(qr)
  const P = window.__pub = { v: 3, words: [], cv, qr, es: null, raf: 0 }

  function drawQR() {
    if (!window.qrcode) return
    const q = qrcode(0, "M"); q.addData(qrUrl); q.make()
    const n = q.getModuleCount(), px = Math.max(2, Math.floor(innerHeight * 0.2 / (n + 4)))
    qr.width = qr.height = (n + 4) * px
    const c = qr.getContext("2d")
    c.fillStyle = "#fff"; c.fillRect(0, 0, qr.width, qr.height); c.fillStyle = "#000"
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++)
      if (q.isDark(r, k)) c.fillRect((k + 2) * px, (r + 2) * px, px, px)
  }
  const resize = () => { cv.width = innerWidth; cv.height = innerHeight; drawQR() }

  const lib = document.createElement("script")
  lib.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"
  lib.onload = drawQR
  document.head.appendChild(lib)

  resize()
  addEventListener("resize", resize)
  s0.init({ src: cv, dynamic: true })

  T.say = (txt) => {
    txt = String(txt).replace(/\s+/g, " ").trim()
    if (!txt) return
    if (txt.length > MAXCHARS) txt = txt.slice(0, MAXCHARS) + "..."
    const a = Math.random() * Math.PI * 2
    P.words.push({ txt, u: 0.5 + (Math.random() - 0.5) * CENTER, v: 0.5 + (Math.random() - 0.5) * CENTER,
                   dx: Math.cos(a), dy: Math.sin(a), age: 0 })
    while (P.words.length > MAX) P.words.shift()
  }

  let last = performance.now()
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now
    const W = cv.width, H = cv.height, c = cv.getContext("2d")
    const fs = Math.round(T.size * H)
    c.clearRect(0, 0, W, H)
    c.font = `bold ${fs}px Helvetica, Arial, sans-serif`
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"
    P.words = P.words.filter(w => {
      w.age += dt
      w.u += w.dx * T.speed * H / W * dt
      w.v += w.dy * T.speed * dt
      const x = w.u * W, y = w.v * H, hw = c.measureText(w.txt).width / 2
      if (x + hw < 0 || x - hw > W || y + fs < 0 || y - fs > H) return false
      c.globalAlpha = Math.min(1, w.age / FADE)
      c.fillText(w.txt, x, y)
      return true
    })
    c.globalAlpha = 1
    if (!P.dead) P.raf = requestAnimationFrame(loop)
  }
  P.raf = requestAnimationFrame(loop)

  P.es = new EventSource("https://ntfy.sh/" + TOPIC + "/sse")
  P.es.onmessage = (e) => {
    try { const d = JSON.parse(e.data); if (d.event === "message" && d.message) T.say(d.message) } catch (_) {}
  }
})()
