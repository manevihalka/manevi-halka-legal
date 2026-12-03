#!/usr/bin/env node
/**
 * Ortak Okuma paylasim kartlari (og:image, 1200x630), bes dil.
 * Cikti: kokte og-ortak-okuma-{tr,en,de,fr,ar}.jpg
 * Kullanim: node _gen/og-ortak-okuma.mjs [dil ...]   (bos: hepsi)
 *
 * 3 Ara 2026 (kullanici): Ortak Okuma X'te paylasilacak; genel uygulama kapagi yerine sayfaya ozel
 * kart. Solda baslik ve iki satir, sagda Fatiha'nin yazili oldugu mushaf sayfasi ve "Bu sayfayi al"
 * dugmesi (sitedeki oneri kartinin dugmesiyle ayni soz, js/ortak-hatim.js takePage).
 * Kullanildigi yer: _gen/build-ortak.mjs (dil sayfalari, kabuklar, /oku).
 *
 * ⚠️ Kurallar: Fatiha'nin tamami gorunur, dugme ayetin USTUNE BINMEZ. Sol alt kose bos kalir (X basligi
 * oraya bindirir). Tire ayrac yok, emoji yok. "Hesap ve uygulama gerekmez" satiri kullanici istegiyle YOK.
 * Yazi tipleri sitenin kendi dosyalari (fonts/), Arapca arayuz yazisi sitedeki gibi sistem yazi tipi.
 * Ekran goruntusunu Chrome (headless) alir; CHROME degiskeniyle yol degistirilebilir.
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const KOK = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// Baslik sitedeki pageTitle, dugme takePage ile ayni (js/ortak-hatim.js).
const T = {
  tr: { title: "Ortak Okuma", gold: "Dünyayla aynı hatimde buluş.", body: "Bir sayfa al, tarayıcında hemen oku.", btn: "Bu sayfayı al" },
  en: { title: "Shared Reading", gold: "Join the world in one khatm.", body: "Take a page and read it right in your browser.", btn: "Take this page" },
  de: { title: "Gemeinsames Lesen", gold: "Mit der ganzen Welt in einer Chatma.", body: "Nimm eine Seite und lies sie direkt im Browser.", btn: "Diese Seite nehmen" },
  fr: { title: "Lecture commune", gold: "Une même khatma avec le monde entier.", body: "Prends une page et lis-la dans ton navigateur.", btn: "Prendre cette page" },
  ar: { title: "القراءة المشتركة", gold: "اجتمع مع العالم في ختمة واحدة.", body: "خذ صفحة واقرأها مباشرة في متصفحك.", btn: "خذ هذه الصفحة" },
};

const b64 = (p) => readFileSync(join(KOK, p)).toString("base64");
const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const EXT = "U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";
const FONTS = `
@font-face{font-family:Marcellus;src:url(data:font/woff2;base64,${b64("fonts/marcellus-latin.woff2")}) format('woff2');unicode-range:${LATIN}}
@font-face{font-family:Marcellus;src:url(data:font/woff2;base64,${b64("fonts/marcellus-latin-ext.woff2")}) format('woff2');unicode-range:${EXT}}
@font-face{font-family:Onest;font-weight:400 700;src:url(data:font/woff2;base64,${b64("fonts/onest-latin.woff2")}) format('woff2');unicode-range:${LATIN}}
@font-face{font-family:Onest;font-weight:400 700;src:url(data:font/woff2;base64,${b64("fonts/onest-latin-ext.woff2")}) format('woff2');unicode-range:${EXT}}
@font-face{font-family:MushafAr;src:url(data:font/ttf;base64,${b64("fonts/mushaf-ar.ttf")}) format('truetype')}`;
const ICON = b64("apple-touch-icon.png");

// Fatiha: sitenin mushaf verisinden (data/mushaf/ar/00.json, sayfa 1), elle yazilmaz.
const SAYFA1 = JSON.parse(readFileSync(join(KOK, "data/mushaf/ar/00.json"), "utf8")).p["1"];
const FATIHA = SAYFA1.filter((a) => a[0].startsWith("1:"));
if (FATIHA.length !== 7) throw new Error("Fatiha 7 ayet degil");
const AD = "٠١٢٣٤٥٦٧٨٩";
const arNum = (n) => String(n).split("").map((c) => AD[+c]).join("");
const kacir = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const AYAT = FATIHA.slice(1).map(([k, t]) => `${t} <span class="am">${arNum(k.split(":")[1])}</span> `).join("");

function html(dil) {
  const t = T[dil], rtl = dil === "ar";
  const bas = rtl ? "right" : "left", karsi = rtl ? "left" : "right";
  // Arapca arayuz yazisi: sitedeki gibi sistem yazi tipi (Marcellus/Onest'te Arapca yok).
  const serif = rtl ? `-apple-system,"SF Arabic","Geeza Pro","Noto Sans Arabic",sans-serif` : "Marcellus,serif";
  const sans = rtl ? `-apple-system,"SF Arabic","Geeza Pro","Noto Sans Arabic",sans-serif` : "Onest,sans-serif";
  return `<!DOCTYPE html><html lang="${dil}" dir="${rtl ? "rtl" : "ltr"}"><head><meta charset="utf-8"><style>${FONTS}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{background:radial-gradient(120% 140% at ${rtl ? "15%" : "85%"} 10%,#24583f 0%,#1b4632 45%,#143726 100%);color:#f4efe2;font-family:${sans};position:relative}
.ring{position:absolute;border-radius:50%}
.r1{width:760px;height:760px;${karsi}:-170px;top:-120px;border:2px dotted rgba(217,183,122,.28)}
.r2{width:560px;height:560px;${karsi}:-70px;top:-20px;border:1px solid rgba(217,183,122,.16)}
.l{position:absolute;${bas}:80px;top:84px;width:560px}
.brand{display:flex;align-items:center;gap:16px;font-family:Marcellus,serif;font-size:30px;color:#efe9da;direction:ltr;${rtl ? "justify-content:flex-end" : ""}}
.brand img{width:58px;height:58px;border-radius:14px}
h1{font-family:${serif};font-weight:${rtl ? 600 : 400};font-size:88px;line-height:1.04;margin-top:64px;letter-spacing:${rtl ? "0" : "-.01em"}}
.gold{font-family:${serif};font-size:40px;color:#d9b77a;margin-top:18px;line-height:1.22;font-weight:${rtl ? 500 : 400}}
.body{font-size:25px;line-height:1.45;color:#d7e3db;margin-top:26px}
.card{position:absolute;${karsi}:78px;top:60px;width:420px;height:510px;background:#fbf7ec;border-radius:22px;box-shadow:0 30px 60px rgba(0,0,0,.35);padding:18px}
.frame{border:2px solid #c9a86a;outline:1px solid rgba(201,168,106,.5);outline-offset:4px;border-radius:12px;height:100%;padding:22px 22px 0;direction:rtl;text-align:center;overflow:hidden;position:relative}
.sura{display:inline-block;font-family:MushafAr;font-size:24px;color:#1e4d35;border:1.5px solid #c9a86a;border-radius:999px;padding:2px 26px 6px;background:#f1ead6}
.bsm{font-family:MushafAr;font-size:26px;color:#173a29;margin-top:12px}
.ay{font-family:MushafAr;font-size:23.5px;line-height:2;color:#173a29;margin-top:4px;text-align:justify;text-align-last:center}
.am{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border:1.5px solid #c9a86a;border-radius:50%;font-size:15px;color:#8a6a2c;font-family:MushafAr;vertical-align:middle;line-height:1}
.btn{position:absolute;left:50%;transform:translateX(-50%);bottom:20px;background:#1e4d35;color:#fff;font-family:${sans};font-weight:650;font-size:23px;padding:15px 34px;border-radius:999px;white-space:nowrap;box-shadow:0 10px 24px rgba(20,55,38,.35);direction:${rtl ? "rtl" : "ltr"}}
</style></head><body>
<div class="ring r1"></div><div class="ring r2"></div>
<div class="l">
 <div class="brand"><img src="data:image/png;base64,${ICON}" alt="">Manevi Halka</div>
 <h1>${kacir(t.title)}</h1>
 <div class="gold">${kacir(t.gold)}</div>
 <div class="body">${kacir(t.body)}</div>
</div>
<div class="card"><div class="frame">
 <div class="sura">سُورَةُ الْفَاتِحَةِ</div>
 <div class="bsm">${FATIHA[0][1]}</div>
 <div class="ay">${AYAT}</div>
 <div class="btn">${kacir(t.btn)}</div>
</div></div>
<script>
// Uzun baslik (Gemeinsames Lesen) iki satira iner; metin alt sinira tasarsa baslik kuculur.
document.fonts.ready.then(function () {
  var h = document.querySelector("h1"), l = document.querySelector(".l"), s = 88;
  while (s > 56 && (l.getBoundingClientRect().bottom > 540 || h.scrollWidth > 560)) { s -= 4; h.style.fontSize = s + "px"; }
  var b = document.querySelector(".btn").getBoundingClientRect(), last = document.querySelector(".ay").getBoundingClientRect();
  window.__olcu = { h1: s, solAlt: Math.round(l.getBoundingClientRect().bottom), ayetAlt: Math.round(last.bottom), dugmeUst: Math.round(b.top) };
});
</script>
</body></html>`;
}

async function cek(dosyalar) {
  const port = 9300 + Math.floor(Math.random() * 500);
  const prof = mkdtempSync(join(tmpdir(), "mh-og-"));
  const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  let hedef;
  for (let i = 0; i < 80 && !hedef; i++) {
    try { hedef = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === "page"); } catch {}
    if (!hedef) await bekle(150);
  }
  if (!hedef) throw new Error("Chrome acilmadi");
  const ws = new WebSocket(hedef.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0; const bekleyen = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && bekleyen.has(m.id)) { bekleyen.get(m.id)(m); bekleyen.delete(m.id); } });
  const gonder = (method, params = {}) => new Promise((r) => { const i = ++id; bekleyen.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await gonder("Page.enable"); await gonder("Runtime.enable");
  await gonder("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  try {
    for (const [dil, yol] of dosyalar) {
      await gonder("Page.navigate", { url: "file://" + yol }); await bekle(1200);
      const o = await gonder("Runtime.evaluate", { expression: "document.fonts.ready.then(()=>new Promise(r=>setTimeout(()=>r(window.__olcu),300)))", awaitPromise: true, returnByValue: true });
      const olcu = o.result?.result?.value || {};
      if (!(olcu.ayetAlt < olcu.dugmeUst)) throw new Error(`${dil}: dugme son ayete biniyor ${JSON.stringify(olcu)}`);
      if (!(olcu.solAlt <= 540)) throw new Error(`${dil}: sol metin alt koseye tasiyor ${JSON.stringify(olcu)}`);
      const r = await gonder("Page.captureScreenshot", { format: "jpeg", quality: 88 });
      const cikti = join(KOK, `og-ortak-okuma-${dil}.jpg`);
      writeFileSync(cikti, Buffer.from(r.result.data, "base64"));
      console.log(`yazildi: og-ortak-okuma-${dil}.jpg  ${JSON.stringify(olcu)}`);
    }
  } finally { ws.close(); chrome.kill(); }
}

const istenen = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(T);
const gecici = mkdtempSync(join(tmpdir(), "mh-og-html-"));
const dosyalar = istenen.map((d) => {
  if (!T[d]) throw new Error(`bilinmeyen dil: ${d}`);
  if (/[—–]/.test(Object.values(T[d]).join(" "))) throw new Error(`${d}: tire ayrac`);
  const yol = join(gecici, `${d}.html`); writeFileSync(yol, html(d)); return [d, yol];
});
await cek(dosyalar);
rmSync(gecici, { recursive: true, force: true });
