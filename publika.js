(function () {
  if (window.__pub && window.__pub.v === 6) {
    s0.init({ src: window.__pub.cv, dynamic: true })
    s1.init({ src: window.__pub.ci, dynamic: true })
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

  window.T = Object.assign({ size: 0.07, speed: 0.04, imgSize: 0.3 }, window.T || {})
  const CENTER = 0.6, FADE = 1, MAX = 60, MAXCHARS = 80

  const cv = document.createElement("canvas")
  const ci = document.createElement("canvas")
  const qr = document.createElement("canvas")
  qr.id = "hydra-qr"
  const QRCSS = "position:fixed !important;top:20px !important;right:20px !important;z-index:99999 !important;pointer-events:none;image-rendering:pixelated;display:block !important;visibility:visible !important;opacity:1 !important"
  qr.style.cssText = QRCSS
  document.body.appendChild(qr)
  const P = window.__pub = { v: 6, words: [], cv, ci, qr, es: null, raf: 0 }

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
  const resize = () => { cv.width = ci.width = innerWidth; cv.height = ci.height = innerHeight; drawQR() }

  const lib = document.createElement("script")
  lib.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"
  lib.onload = drawQR
  document.head.appendChild(lib)

  resize()
  addEventListener("resize", resize)
  s0.init({ src: cv, dynamic: true })
  s1.init({ src: ci, dynamic: true })

  T.say = (txt) => {
    txt = String(txt).replace(/\s+/g, " ").trim()
    if (!txt) return
    if (txt.length > MAXCHARS) txt = txt.slice(0, MAXCHARS) + "..."
    const a = Math.random() * Math.PI * 2
    P.words.push({ txt, u: 0.5 + (Math.random() - 0.5) * CENTER, v: 0.5 + (Math.random() - 0.5) * CENTER,
                   dx: Math.cos(a), dy: Math.sin(a), age: 0 })
    while (P.words.length > MAX) P.words.shift()
  }

  T.img = (url) => {
    const im = new Image()
    im.crossOrigin = "anonymous"
    im.onload = () => {
      const a = Math.random() * Math.PI * 2
      P.words.push({ img: im, u: 0.5 + (Math.random() - 0.5) * CENTER, v: 0.5 + (Math.random() - 0.5) * CENTER,
                     dx: Math.cos(a), dy: Math.sin(a), age: 0 })
      while (P.words.length > MAX) P.words.shift()
    }
    im.onerror = () => console.log("publika: fotke ni bilo mogoce naloziti", url)
    im.src = url
  }

  let last = performance.now()
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now
    const W = cv.width, H = cv.height, c = cv.getContext("2d"), ic = ci.getContext("2d")
    const fs = Math.round(T.size * H)
    c.clearRect(0, 0, W, H)
    ic.clearRect(0, 0, W, H)
    c.font = `bold ${fs}px Helvetica, Arial, sans-serif`
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"
    P.words = P.words.filter(w => {
      w.age += dt
      w.u += w.dx * T.speed * H / W * dt
      w.v += w.dy * T.speed * dt
      const x = w.u * W, y = w.v * H
      let hw, hh
      if (w.img) {
        const k = T.imgSize * H / Math.max(w.img.width, w.img.height)
        hw = w.img.width * k / 2; hh = w.img.height * k / 2
      } else {
        hw = c.measureText(w.txt).width / 2; hh = fs
      }
      if (x + hw < 0 || x - hw > W || y + hh < 0 || y - hh > H) return false
      const al = Math.min(1, w.age / FADE)
      if (w.img) { ic.globalAlpha = al; ic.drawImage(w.img, x - hw, y - hh, hw * 2, hh * 2) }
      else { c.globalAlpha = al; c.fillText(w.txt, x, y) }
      return true
    })
    c.globalAlpha = 1; ic.globalAlpha = 1
    if (qr.style.cssText !== QRCSS) qr.style.cssText = QRCSS
    if (qr.parentNode !== document.body) document.body.appendChild(qr)
    if (!P.dead) P.raf = requestAnimationFrame(loop)
  }
  P.raf = requestAnimationFrame(loop)

  P.es = new EventSource("https://ntfy.sh/" + TOPIC + "/sse")
  P.es.onmessage = (e) => {
    try {
      const d = JSON.parse(e.data)
      if (d.event !== "message") return
      if (d.attachment) {
        const at = d.attachment
        if (/^image\//.test(at.type || "") || /\.(jpe?g|png|gif|webp|heic)$/i.test(at.name || "")) T.img(at.url)
        return
      }
      if (d.message) T.say(d.message)
    } catch (_) {}
  }
})()
