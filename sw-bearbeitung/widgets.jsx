// Interactive widgets for the B&W photography deck
// Widgets: LuminanzPicker, ChannelMixer, ZoneStrip, ZonenAnalyse, FarbfilterSplit, ColorFilter, HighLowKey

const { useState, useEffect, useRef, useMemo } = React;

// ===== Shared utils =====
function hexToRgb(hex) {
  return [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)];
}
function luminance(r,g,b) { return Math.round(0.2126*r + 0.7152*g + 0.0722*b); }
function toHex(r,g,b) {
  return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
}
function hslToRgb(h,s,l) {
  s/=100; l/=100;
  const k = n => (n + h/30) % 12;
  const a = s * Math.min(l, 1-l);
  const f = n => Math.round((l - a*Math.max(-1, Math.min(k(n)-3, Math.min(9-k(n),1)))) * 255);
  return [f(0), f(8), f(4)];
}
function findColorAtLuminance(hue, targetLum) {
  if (targetLum <= 0) return [0,0,0];
  if (targetLum >= 255) return [255,255,255];
  let lo = 0, hi = 100;
  for (let i = 0; i < 25; i++) {
    const mid = (lo+hi)/2;
    const [r,g,b] = hslToRgb(hue, 85, mid);
    if (luminance(r,g,b) < targetLum) lo = mid; else hi = mid;
  }
  return hslToRgb(hue, 85, hi);
}

const ZONES = [
  { num:'0',    pct:0,   name:'Reines Schwarz',    detail:'Absolutes Schwarz, keine Textur. Im Histogramm: Clip links.' },
  { num:'I',    pct:9,   name:'Fast Schwarz',       detail:'Tiefste Schatten mit kaum wahrnehmbarer Textur. Für dramatische Wirkung.' },
  { num:'II',   pct:18,  name:'Tiefe Schatten',     detail:'Das erste Grau mit echter Zeichnung. Dunkler Stoff, tiefe Haarschatten.' },
  { num:'III',  pct:27,  name:'Untere Mitteltöne',  detail:'Dunkle Mitteltöne mit vollständiger Textur. Wichtigster Schattenbereich.' },
  { num:'IV',   pct:36,  name:'Dunklere Mitten',    detail:'Dunkles Laub, nasses Holz, Schatten auf Stein. Anker-Dunkel.' },
  { num:'V',    pct:50,  name:'Mittelgrau',         detail:'Das 18%-Grau — Referenz jedes Belichtungsmessers. Zone V = Ausgangspunkt.' },
  { num:'VI',   pct:61,  name:'Helle Mitten',       detail:'Hautton im Schatten. Im Portrait Ziel für das Hauptlicht auf der Haut.' },
  { num:'VII',  pct:71,  name:'Helles Grau',        detail:'Helle Haut in der Sonne, helles Gras. Obere Grenze des sicheren Bereichs.' },
  { num:'VIII', pct:81,  name:'Sehr helle Töne',    detail:'Schnee im Schatten, weißes Gewand im diffusen Licht. Noch Zeichnung.' },
  { num:'IX',   pct:91,  name:'Fast Weiß',          detail:'Strahlend weiß, kaum Textur. Nahe am rechten Clip.' },
  { num:'X',    pct:100, name:'Reines Weiß',        detail:'Absolutes Weiß — Clipping. Spiegelreflexe, direktes Sonnenlicht.' },
];

// False-color heat map for zones (blue→teal→yellow→orange→red)
const ZONE_HEAT = [
  [15,10,40],   // 0
  [30,20,120],  // I
  [20,80,200],  // II
  [10,160,160], // III
  [20,190,80],  // IV
  [200,200,10], // V  ← yellow midpoint
  [230,130,0],  // VI
  [220,60,0],   // VII
  [190,15,15],  // VIII
  [160,0,120],  // IX
  [245,230,240],// X
];

// ========== 1. LUMINANZ PICKER ==========
function LuminanzPicker() {
  const [hex, setHex] = useState('#e84040');
  const [r, g, b] = hexToRgb(hex);
  const lum = luminance(r, g, b);
  const gray = toHex(lum, lum, lum);
  const hues = [0, 30, 60, 100, 140, 180, 210, 270];
  const items = hues.map(h => {
    const [cr,cg,cb] = findColorAtLuminance(h, lum);
    const cLum = luminance(cr,cg,cb);
    return { color: toHex(cr,cg,cb), gray: toHex(cLum,cLum,cLum), lum: cLum };
  });
  return (
    <div style={{display:'grid', gridTemplateColumns:'1fr 1.3fr', gap:48, width:'100%', alignItems:'stretch'}}>
      <div style={{display:'flex', flexDirection:'column', gap:22}}>
        <div>
          <div className="mono" style={{fontSize:18, letterSpacing:'0.1em', color:'var(--muted)', textTransform:'uppercase', marginBottom:12}}>Farbe wählen</div>
          <input type="color" value={hex} onChange={e=>setHex(e.target.value)}
            style={{width:'100%', height:64, border:'1px solid currentColor', cursor:'pointer', background:'transparent', padding:0}}/>
        </div>
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:20}}>
          {[['Original', hex, `${r} · ${g} · ${b}`, hex.toUpperCase()],
            ['In S/W', gray, `L = ${lum}`, 'von 0–255']].map(([label, bg, val, sub]) => (
            <div key={label}>
              <div className="mono" style={{fontSize:16, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase', marginBottom:8}}>{label}</div>
              <div style={{aspectRatio:'1/1', background:bg, border:'1px solid currentColor'}}/>
              <div className="mono" style={{fontSize:18, marginTop:8}}>{val}</div>
              <div className="mono" style={{fontSize:14, color:'var(--muted)'}}>{sub}</div>
            </div>
          ))}
        </div>
        <div style={{fontFamily:"'JetBrains Mono',monospace", fontSize:18, lineHeight:1.5, padding:'14px 18px', border:'1px solid currentColor'}}>
          L = <span style={{color:'#d14545'}}>0.21·{r}</span> + <span style={{color:'#4a9a4a'}}>0.72·{g}</span> + <span style={{color:'#4a6fa5'}}>0.07·{b}</span> = <strong>{lum}</strong>
        </div>
      </div>
      <div style={{display:'flex', flexDirection:'column', gap:18}}>
        <div className="mono" style={{fontSize:18, letterSpacing:'0.1em', color:'var(--muted)', textTransform:'uppercase'}}>Gleiche Grau-Helligkeit · 8 Farbtöne</div>
        <div style={{flex:1, display:'grid', gridTemplateColumns:'repeat(8,1fr)', gap:8, alignContent:'start'}}>
          {items.map((it,i) => (
            <div key={i} style={{display:'flex', flexDirection:'column', gap:4}}>
              <div style={{aspectRatio:'3/2', background:it.color, border:'1px solid currentColor'}}/>
              <div style={{aspectRatio:'3/2', background:it.gray, border:'1px solid currentColor'}}/>
              <div className="mono" style={{fontSize:11, color:'var(--muted)', textAlign:'center'}}>L {it.lum}</div>
            </div>
          ))}
        </div>
        <div style={{fontSize:21, lineHeight:1.45, color:'var(--muted)'}}>
          Alle oben: verschiedene Farben. Alle unten: <em>identisches Grau</em>. Das ist der Kern der S/W-Umwandlung.
        </div>
      </div>
    </div>
  );
}

// ========== 2. CHANNEL MIXER ==========
const MIX_PATCHES = [
  { label:'Rot',     rgb:[220,40,40]   },
  { label:'Orange',  rgb:[220,120,30]  },
  { label:'Gelb',    rgb:[210,200,40]  },
  { label:'Grün',    rgb:[50,180,60]   },
  { label:'Cyan',    rgb:[40,180,180]  },
  { label:'Blau',    rgb:[50,80,210]   },
  { label:'Violett', rgb:[140,50,200]  },
  { label:'Pink',    rgb:[220,80,140]  },
  { label:'Haut',    rgb:[210,160,120] },
  { label:'Laub',    rgb:[80,130,50]   },
];
const MIX_PRESETS = {
  'Standard':    { r:40,  g:40,  b:20, note:'Ausgewogene Gewichtung — ähnlich der natürlichen Luminanzwahrnehmung.' },
  'Landschaft':  { r:30,  g:60,  b:10, note:'Mehr Grün hebt Laub hervor. Himmel und Wasser bleiben dunkel.' },
  'Portrait':    { r:60,  g:30,  b:10, note:'Rote Töne heller → Haut weicher, Äderchen verschwinden.' },
  'Infrarot':    { r:120, g:-20, b:-20, note:'Laub weiß, Himmel schwarz — surrealer Infrarot-Film-Look.' },
  'High Contrast':{ r:80, g:-10, b:30, note:'Roter Kanal stark erhöht — maximaler Außen-Kontrast.' },
};
function ChannelMixer() {
  const [r, setR] = useState(40);
  const [g, setG] = useState(40);
  const [b, setB] = useState(20);
  const [preset, setPreset] = useState('Standard');

  function applyPreset(name) {
    const p = MIX_PRESETS[name];
    setR(p.r); setG(p.g); setB(p.b); setPreset(name);
  }
  const sum = r+g+b;
  const sumNote = sum===100 ? 'Summe: 100%' : sum>100 ? `Summe: ${sum}% · heller` : `Summe: ${sum}% · dunkler`;
  const note = MIX_PRESETS[preset]?.note || '';

  return (
    <div style={{display:'grid', gridTemplateColumns:'1fr 1.1fr', gap:40, width:'100%', alignItems:'start'}}>
      <div style={{display:'flex', flexDirection:'column', gap:18}}>
        <div style={{display:'flex', flexWrap:'wrap', gap:6}}>
          {Object.keys(MIX_PRESETS).map(k => (
            <button key={k} onClick={()=>applyPreset(k)} style={{
              padding:'6px 12px', background:preset===k?'var(--ink)':'transparent',
              color:preset===k?'var(--paper)':'currentColor', border:'1px solid currentColor',
              fontFamily:"'JetBrains Mono',monospace", fontSize:14, cursor:'pointer', whiteSpace:'nowrap',
            }}>{k}</button>
          ))}
        </div>
        {[{label:'Rot-Kanal',val:r,set:setR,color:'#d14545'},{label:'Grün-Kanal',val:g,set:setG,color:'#4a9a4a'},{label:'Blau-Kanal',val:b,set:setB,color:'#4a6fa5'}].map(({label,val,set,color}) => (
          <div key={label}>
            <div style={{display:'flex', justifyContent:'space-between', fontSize:20, marginBottom:6}}>
              <span style={{color, fontWeight:500}}>{label}</span>
              <span className="mono" style={{color:'var(--muted)'}}>{val>=0?'+':''}{val}</span>
            </div>
            <input type="range" min="-100" max="200" value={val}
              onChange={e=>{set(+e.target.value); setPreset('');}}
              style={{width:'100%', accentColor:color, height:4}}/>
          </div>
        ))}
        <div style={{padding:'14px 16px', border:'1px solid currentColor', fontFamily:"'JetBrains Mono',monospace", fontSize:17, lineHeight:1.5}}>
          <span style={{color:'#d14545'}}>{r}%R</span> + <span style={{color:'#4a9a4a'}}>{g}%G</span> + <span style={{color:'#4a6fa5'}}>{b}%B</span>
          <div style={{fontSize:13, color:'var(--muted)', marginTop:4}}>{sumNote}</div>
        </div>
        {note && <div style={{fontSize:18, lineHeight:1.5, color:'var(--muted)', paddingTop:6, borderTop:'1px solid rgba(128,128,128,0.3)'}}><strong style={{color:'var(--ink)'}}>{preset}:</strong> {note}</div>}
      </div>
      <div style={{display:'flex', flexDirection:'column', gap:12}}>
        <div className="mono" style={{fontSize:16, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase'}}>Farbe ↔ S/W mit aktuellem Mix</div>
        <div style={{display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:10}}>
          {MIX_PATCHES.map((p,i) => {
            const [pr,pg,pb] = p.rgb;
            const bw = Math.max(0,Math.min(255,Math.round((r/100)*pr+(g/100)*pg+(b/100)*pb)));
            return (
              <div key={i} style={{display:'flex', flexDirection:'column', gap:4}}>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:2, aspectRatio:'2/1', border:'1px solid currentColor'}}>
                  <div style={{background:toHex(...p.rgb)}}/>
                  <div style={{background:toHex(bw,bw,bw)}}/>
                </div>
                <div className="mono" style={{fontSize:12, textAlign:'center', lineHeight:1.3}}>
                  {p.label}<br/><span style={{color:'var(--muted)'}}>L {bw}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ========== 3. ZONE STRIP ==========
function ZoneStrip() {
  const [active, setActive] = useState(5);
  const z = ZONES[active];
  const g = Math.round(z.pct * 2.55);
  return (
    <div style={{display:'flex', flexDirection:'column', gap:24, width:'100%'}}>
      <div style={{display:'flex', height:160, border:'1px solid currentColor'}}>
        {ZONES.map((z,i) => {
          const v = Math.round(z.pct*2.55);
          const tc = z.pct>50 ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.7)';
          return (
            <div key={i} onClick={()=>setActive(i)}
              style={{flex:1, background:`rgb(${v},${v},${v})`, position:'relative', cursor:'pointer',
                borderRight:i<10?'1px solid rgba(128,128,128,0.2)':'none',
                outline:i===active?'3px solid #e8b84a':'none', outlineOffset:-3}}>
              <div style={{position:'absolute', left:0, right:0, top:12, textAlign:'center', fontFamily:"'JetBrains Mono',monospace", fontSize:20, color:tc}}>{z.num}</div>
              <div style={{position:'absolute', left:0, right:0, bottom:12, textAlign:'center', fontFamily:"'JetBrains Mono',monospace", fontSize:13, color:tc, opacity:0.75}}>{z.pct}%</div>
            </div>
          );
        })}
      </div>
      <div className="mono" style={{fontSize:16, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase'}}>↑ Klickt auf eine Zone</div>
      <div style={{display:'grid', gridTemplateColumns:'auto 1fr', gap:28, alignItems:'center', padding:'24px 28px', border:'1px solid currentColor'}}>
        <div style={{width:120, height:120, background:`rgb(${g},${g},${g})`, border:'1px solid currentColor',
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:48, color:z.pct>50?'#000':'#fff', fontFamily:"'JetBrains Mono',monospace"}}>{z.num}</div>
        <div>
          <div style={{fontSize:32, fontWeight:500, letterSpacing:'-0.015em'}}>{z.name}</div>
          <div style={{fontSize:20, lineHeight:1.45, marginTop:8, color:'var(--muted)'}}>{z.detail}</div>
        </div>
      </div>
    </div>
  );
}

// ========== 4. ZONEN ANALYSE (full canvas port) ==========
const ZA_IMAGES = [
  { label:'Stadtpanorama', src:'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=900&q=80&fit=crop' },
  { label:'Portrait',      src:'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=900&q=80&fit=crop' },
  { label:'Bergland',      src:'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=900&q=80&fit=crop' },
];

function ZonenAnalyse() {
  const [imgIdx, setImgIdx] = useState(0);
  const [mode, setMode] = useState('bw');
  const [probe, setProbe] = useState(null);
  const [histData, setHistData] = useState(null);
  const [contrast, setContrast] = useState(0);

  const mainRef = useRef(null);
  const stateRef = useRef({ w:0, h:0, origCv:null, bwCv:null, heatCv:null });

  function buildCanvases(imgEl) {
    const MAX = 900;
    const sc = Math.min(1, MAX / Math.max(imgEl.width, imgEl.height));
    const w = Math.round(imgEl.width * sc);
    const h = Math.round(imgEl.height * sc);
    const s = stateRef.current;
    s.w = w; s.h = h;

    // original offscreen
    s.origCv = document.createElement('canvas');
    s.origCv.width = w; s.origCv.height = h;
    const octx = s.origCv.getContext('2d');
    octx.drawImage(imgEl, 0, 0, w, h);
    const raw = octx.getImageData(0, 0, w, h);
    s.raw = raw.data;

    // B&W + heat offscreen
    s.bwCv = document.createElement('canvas');
    s.bwCv.width = w; s.bwCv.height = h;
    s.heatCv = document.createElement('canvas');
    s.heatCv.width = w; s.heatCv.height = h;
    const bwArr = new Uint8ClampedArray(w*h*4);
    const htArr = new Uint8ClampedArray(w*h*4);
    const hist = new Float32Array(256);
    for (let i = 0; i < raw.data.length; i+=4) {
      const r = raw.data[i], g = raw.data[i+1], b = raw.data[i+2];
      const lum = Math.min(255, Math.round(0.2126*r + 0.7152*g + 0.0722*b));
      const zone = Math.min(10, Math.floor(lum/256*11));
      hist[lum]++;
      bwArr[i]=bwArr[i+1]=bwArr[i+2]=lum; bwArr[i+3]=255;
      const hc = ZONE_HEAT[zone];
      htArr[i]=hc[0]; htArr[i+1]=hc[1]; htArr[i+2]=hc[2]; htArr[i+3]=255;
    }
    s.bwCv.getContext('2d').putImageData(new ImageData(bwArr, w, h), 0, 0);
    s.heatCv.getContext('2d').putImageData(new ImageData(htArr, w, h), 0, 0);

    const maxH = Math.max(...hist);
    setHistData(Array.from(hist).map(v => v/maxH));
  }

  useEffect(() => {
    const s = stateRef.current;
    s.origCv = null; s.bwCv = null; s.heatCv = null; s.w = 0; s.h = 0;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { buildCanvases(img); };
    img.onerror = () => {
      // draw a fallback synthetic scene
      const w = 600, h = 400;
      const off = document.createElement('canvas');
      off.width=w; off.height=h;
      const ctx = off.getContext('2d');
      const sky = ctx.createLinearGradient(0,0,0,h*.55);
      sky.addColorStop(0,'#1a3a6a'); sky.addColorStop(1,'#7aaecc');
      ctx.fillStyle=sky; ctx.fillRect(0,0,w,h*.55);
      const gnd = ctx.createLinearGradient(0,h*.55,0,h);
      gnd.addColorStop(0,'#5a8040'); gnd.addColorStop(1,'#3a5a28');
      ctx.fillStyle=gnd; ctx.fillRect(0,h*.55,w,h*.45);
      ctx.fillStyle='rgba(240,240,230,.9)'; ctx.fillRect(80,60,160,50); ctx.fillRect(320,35,140,45);
      buildCanvases(off);
    };
    img.src = ZA_IMAGES[imgIdx].src;
  }, [imgIdx]);

  function drawMain(m, c) {
    const cv = mainRef.current;
    const s = stateRef.current;
    if (!cv || !s.w || !s.origCv) return;
    cv.width = s.w; cv.height = s.h;
    const ctx = cv.getContext('2d');
    const src = m==='color' ? s.origCv : m==='bw' ? s.bwCv : s.heatCv;
    if (!src) return;
    if (m === 'bw' && c !== 0) {
      ctx.filter = `contrast(${100 + c * 2}%)`;
      ctx.drawImage(src, 0, 0);
      ctx.filter = 'none';
    } else {
      ctx.drawImage(src, 0, 0);
    }
  }

  useEffect(() => { drawMain(mode, contrast); }, [mode, histData, contrast]);

  function onMouseMove(e) {
    const cv = mainRef.current;
    const s = stateRef.current;
    if (!cv || !s.raw) return;
    const rect = cv.getBoundingClientRect();
    const px = Math.floor((e.clientX-rect.left) * s.w/rect.width);
    const py = Math.floor((e.clientY-rect.top) * s.h/rect.height);
    if (px<0||py<0||px>=s.w||py>=s.h) { setProbe(null); return; }
    const si = (py*s.w+px)*4;
    const r=s.raw[si], g=s.raw[si+1], b=s.raw[si+2];
    const lum = Math.round(0.2126*r+0.7152*g+0.0722*b);
    const zone = Math.min(10, Math.floor(lum/256*11));
    setProbe({ zone, lum, r, g, b, x: e.clientX-rect.left, y: e.clientY-rect.top });
  }

  const pr = probe;
  return (
    <div style={{display:'grid', gridTemplateColumns:'1.7fr 1fr', gap:24, width:'100%', alignItems:'start'}}>
      {/* LEFT */}
      <div style={{display:'flex', flexDirection:'column', gap:10}}>
        <div style={{display:'flex', gap:8, justifyContent:'space-between', flexWrap:'wrap'}}>
          <div style={{display:'flex', gap:5}}>
            {ZA_IMAGES.map((im,i) => (
              <button key={i} onClick={()=>setImgIdx(i)} style={{
                padding:'5px 10px', background:imgIdx===i?'var(--ink)':'transparent',
                color:imgIdx===i?'var(--paper)':'currentColor', border:'1px solid currentColor',
                fontFamily:"'JetBrains Mono',monospace", fontSize:13, cursor:'pointer'}}>
                {im.label}
              </button>
            ))}
          </div>
          <div style={{display:'flex', gap:4}}>
            {[['Farbe','color'],['S/W','bw'],['Zonen-Map','heat']].map(([label,m]) => (
              <button key={m} onClick={()=>setMode(m)} style={{
                padding:'5px 10px', background:mode===m?'var(--ink)':'transparent',
                color:mode===m?'var(--paper)':'currentColor', border:'1px solid currentColor',
                fontFamily:"'JetBrains Mono',monospace", fontSize:13, cursor:'pointer'}}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {mode === 'bw' && (
          <div style={{display:'grid', gridTemplateColumns:'auto 1fr auto', gap:8, alignItems:'center'}}>
            <span className="mono" style={{fontSize:11, letterSpacing:'0.08em', color:'var(--muted)'}}>KONTRAST</span>
            <input type="range" min="-50" max="100" step="1" value={contrast}
              onChange={e=>setContrast(+e.target.value)} style={{width:'100%', height:4}}/>
            <span className="mono" style={{fontSize:11, minWidth:'4ch', textAlign:'right', color: contrast!==0?'currentColor':'var(--muted)'}}>
              {contrast>0?'+':''}{contrast}
            </span>
          </div>
        )}
        <div style={{position:'relative', border:'1px solid currentColor', lineHeight:0, cursor:'crosshair',
          display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', maxHeight:520, background:'#111'}}>
          <canvas ref={mainRef} style={{maxWidth:'100%', maxHeight:520, width:'auto', height:'auto', display:'block'}}
            onMouseMove={onMouseMove} onMouseLeave={()=>setProbe(null)}/>
          {pr && (
            <div style={{
              position:'absolute', left: Math.min(pr.x+14, '70%'), top: Math.max(pr.y-20, 0),
              background:'rgba(12,12,12,0.9)', border:`2px solid rgb(${ZONE_HEAT[pr.zone].join(',')})`,
              padding:'6px 10px', pointerEvents:'none',
              fontFamily:"'JetBrains Mono',monospace", fontSize:12, color:'#f0ece6', whiteSpace:'nowrap', zIndex:10,
            }}>
              <div style={{fontSize:22, color:`rgb(${ZONE_HEAT[pr.zone].join(',')})`, lineHeight:1}}>{ZONES[pr.zone].num}</div>
              <div style={{opacity:0.75, marginTop:2}}>{ZONES[pr.zone].name}</div>
              <div style={{opacity:0.55}}>L {pr.lum} · {pr.r}·{pr.g}·{pr.b}</div>
            </div>
          )}
        </div>
        {/* histogram */}
        {histData && (
          <div style={{border:'1px solid currentColor', padding:'6px 8px 4px'}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'baseline', marginBottom:4}}>
              <span className="mono" style={{fontSize:11, letterSpacing:'0.1em', color:'var(--muted)'}}>HISTOGRAMM</span>
              {pr && <span className="mono" style={{fontSize:11, color:`rgb(${ZONE_HEAT[pr.zone].join(',')})`, letterSpacing:'0.06em'}}>L {pr.lum}</span>}
            </div>
            <div style={{position:'relative', display:'flex', alignItems:'flex-end', height:52, gap:0.5}}>
              {histData.map((v,i) => {
                const zone = Math.min(10, Math.floor(i/256*11));
                const hc = ZONE_HEAT[zone];
                return (
                  <div key={i} style={{
                    flex:1, height:`${Math.max(2,v*100)}%`,
                    background:`rgb(${hc.join(',')})`,
                    opacity: pr && Math.abs(i-pr.lum)<4 ? 1 : 0.65,
                    transition:'opacity 0.05s',
                  }}/>
                );
              })}
              {pr && (
                <div style={{
                  position:'absolute',
                  left:`${(pr.lum/255)*100}%`,
                  top:0, bottom:0, width:2,
                  background:`rgb(${ZONE_HEAT[pr.zone].join(',')})`,
                  boxShadow:`0 0 6px rgb(${ZONE_HEAT[pr.zone].join(',')})`,
                  pointerEvents:'none', borderRadius:1,
                  transform:'translateX(-50%)',
                }}/>
              )}
            </div>
          </div>
        )}
      </div>
      {/* RIGHT */}
      <div style={{display:'flex', flexDirection:'column', gap:12}}>
        <div className="mono" style={{fontSize:14, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase'}}>
          {pr ? 'Zone unter Cursor' : '← Fahrt über das Bild'}
        </div>
        {pr ? (
          <div>
            <div style={{background:`rgb(${ZONE_HEAT[pr.zone].join(',')})`, border:'1px solid currentColor',
              padding:'14px', display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:56, fontFamily:"'JetBrains Mono',monospace",
              color:pr.lum>128?'rgba(0,0,0,0.7)':'rgba(255,255,255,0.85)', marginBottom:12}}>
              {ZONES[pr.zone].num}
            </div>
            <div style={{fontSize:26, fontWeight:500, marginBottom:6}}>{ZONES[pr.zone].name}</div>
            <div style={{fontSize:16, lineHeight:1.5, color:'var(--muted)', marginBottom:10}}>{ZONES[pr.zone].detail}</div>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, fontFamily:"'JetBrains Mono',monospace", fontSize:13}}>
              {[['LUM', pr.lum], ['RGB', `${pr.r}·${pr.g}·${pr.b}`]].map(([k,v]) => (
                <div key={k} style={{padding:'8px 10px', border:'1px solid currentColor'}}>
                  <div style={{color:'var(--muted)', fontSize:10, marginBottom:2}}>{k}</div>
                  <div>{v}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{display:'flex', flexDirection:'column', gap:5}}>
            {ZONES.map((z,i) => {
              const v = Math.round(z.pct*2.55);
              const hc = ZONE_HEAT[i];
              return (
                <div key={i} style={{display:'flex', alignItems:'center', gap:8, fontSize:13}}>
                  <div style={{width:16, height:16, background:`rgb(${hc.join(',')})`, border:'1px solid currentColor', flexShrink:0}}/>
                  <div style={{width:16, height:16, background:`rgb(${v},${v},${v})`, border:'1px solid currentColor', flexShrink:0}}/>
                  <div className="mono" style={{width:20, color:'var(--muted)', fontSize:12}}>{z.num}</div>
                  <div style={{color:'var(--muted)', fontSize:12, lineHeight:1.2}}>{z.name}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ========== 5. FARBFILTER SPLIT (full canvas port) ==========
const FF_FILTERS = [
  { id:'none',   name:'Kein Filter',   r:0.2126, g:0.7152, b:0.0722, color:'#888',    note:'Standard-Luminanz BT.709. Auge am empfindlichsten für Grün.' },
  { id:'yellow', name:'Gelbfilter',    r:0.50,   g:0.42,   b:0.08,   color:'#e8c800', note:'Himmel leicht abgedunkelt, Wolken betont. Klassiker — mild und natürlich.' },
  { id:'orange', name:'Orangefilter',  r:0.65,   g:0.28,   b:0.07,   color:'#e07020', note:'Himmel deutlich dunkler, Wolken weiß. Haut heller — ideal für Portrait.' },
  { id:'red',    name:'Rotfilter',     r:0.88,   g:0.09,   b:0.03,   color:'#c01818', note:'Dramatisch. Blauer Himmel fast schwarz. Ansel Adams Favorit.' },
  { id:'green',  name:'Grünfilter',    r:0.08,   g:0.84,   b:0.08,   color:'#28a828', note:'Laub aufgehellt, Rotes verdunkelt. Für Vegetation und Wald.' },
  { id:'blue',   name:'Blaufilter',    r:0.06,   g:0.10,   b:0.84,   color:'#2850d0', note:'Selten. Dunstiger Look. Haut sehr rau — alle Texturen betont.' },
  { id:'ir',     name:'Infrarot',      r:0.96,   g:0.03,   b:0.01,   color:'#601010', note:'Surreal. Laub fast weiß, Himmel schwarz. Simuliert Kodak HIE.' },
];
const FF_IMAGES = [
  { label:'Bergland', src:'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1000&q=80&fit=crop' },
  { label:'Meer',     src:'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=1000&q=80&fit=crop' },
  { label:'Stadt',    src:'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1000&q=80&fit=crop' },
];

function FarbfilterSplit() {
  const [imgIdx, setImgIdx] = useState(0);
  const [filterIdx, setFilterIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [splitPct, setSplitPct] = useState(50);

  const cvRef = useRef(null);
  const stRef = useRef({ w:0, h:0, origCv:null, filtCv:null });
  const fiRef = useRef(0);
  const spRef = useRef(0.5);
  const dragRef = useRef(false);

  function computeFilt(fi) {
    const s = stRef.current;
    if (!s.origCv) return;
    const f = FF_FILTERS[fi];
    const w=s.w, h=s.h;
    const src = s.origCv.getContext('2d').getImageData(0, 0, w, h);
    const arr = new Uint8ClampedArray(w*h*4);
    for (let i=0; i<src.data.length; i+=4) {
      const r=src.data[i], g=src.data[i+1], b=src.data[i+2];
      const lum = Math.max(0,Math.min(255,Math.round(f.r*r+f.g*g+f.b*b)));
      arr[i]=arr[i+1]=arr[i+2]=lum; arr[i+3]=255;
    }
    s.filtCv = document.createElement('canvas');
    s.filtCv.width=w; s.filtCv.height=h;
    s.filtCv.getContext('2d').putImageData(new ImageData(arr,w,h), 0, 0);
  }

  function drawCV() {
    const cv = cvRef.current;
    const s = stRef.current;
    if (!cv || !s.origCv || !s.filtCv) return;
    const w=s.w, h=s.h;
    cv.width=w; cv.height=h;
    const ctx = cv.getContext('2d');
    const sp = Math.round(w * spRef.current);
    ctx.drawImage(s.origCv, 0,0,sp,h, 0,0,sp,h);
    ctx.drawImage(s.filtCv, sp,0,w-sp,h, sp,0,w-sp,h);
    ctx.strokeStyle='rgba(255,255,255,0.9)';
    ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(sp,0); ctx.lineTo(sp,h); ctx.stroke();
    ctx.font='bold 11px "DM Mono",monospace';
    ctx.textBaseline='middle';
    // left badge
    ctx.fillStyle='rgba(0,0,0,0.55)';
    ctx.fillRect(6,6,74,20);
    ctx.fillStyle='rgba(255,255,255,0.85)';
    ctx.textAlign='left';
    ctx.fillText('ORIGINAL', 12, 16);
    // right badge
    const fname = FF_FILTERS[fiRef.current].name.toUpperCase();
    const tw = ctx.measureText(fname).width;
    ctx.fillStyle='rgba(0,0,0,0.55)';
    ctx.fillRect(w-tw-18, 6, tw+12, 20);
    ctx.fillStyle='rgba(255,255,255,0.85)';
    ctx.textAlign='right';
    ctx.fillText(fname, w-10, 16);
  }

  function loadImg(idx) {
    setLoading(true);
    const s = stRef.current;
    s.origCv=null; s.filtCv=null; s.w=0; s.h=0;
    const img = new Image();
    img.crossOrigin='anonymous';
    const process = (el, w, h) => {
      s.origCv=document.createElement('canvas'); s.origCv.width=w; s.origCv.height=h;
      s.origCv.getContext('2d').drawImage(el,0,0,w,h);
      s.w=w; s.h=h;
      computeFilt(fiRef.current);
      setLoading(false);
      requestAnimationFrame(drawCV);
    };
    img.onload = () => {
      const MAX=900, sc=Math.min(1,MAX/Math.max(img.width,img.height));
      process(img, Math.round(img.width*sc), Math.round(img.height*sc));
    };
    img.onerror = () => {
      const w=800,h=450;
      const off=document.createElement('canvas'); off.width=w; off.height=h;
      const ctx=off.getContext('2d');
      const sky=ctx.createLinearGradient(0,0,0,h*.55);
      sky.addColorStop(0,'#1a4080'); sky.addColorStop(1,'#5090b0');
      ctx.fillStyle=sky; ctx.fillRect(0,0,w,h*.55);
      ctx.fillStyle='rgba(240,240,230,.9)';
      ctx.fillRect(80,55,180,55); ctx.fillRect(340,30,160,50);
      const gnd=ctx.createLinearGradient(0,h*.55,0,h);
      gnd.addColorStop(0,'#4a7830'); gnd.addColorStop(1,'#2a4820');
      ctx.fillStyle=gnd; ctx.fillRect(0,h*.55,w,h*.45);
      ctx.fillStyle='#8b4513'; ctx.fillRect(380,h*.42,160,h*.45);
      ctx.fillStyle='#6b3010';
      ctx.beginPath(); ctx.moveTo(380,h*.42); ctx.lineTo(460,h*.26); ctx.lineTo(540,h*.42); ctx.fill();
      process(off, w, h);
    };
    img.src = FF_IMAGES[idx].src;
  }

  useEffect(() => { loadImg(imgIdx); }, [imgIdx]);

  function changeFilter(fi) {
    fiRef.current = fi;
    setFilterIdx(fi);
    if (stRef.current.origCv) { computeFilt(fi); requestAnimationFrame(drawCV); }
  }

  function getSplit(e) {
    const cv = cvRef.current;
    if (!cv) return 0.5;
    const rect = cv.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    return Math.max(0.02, Math.min(0.98, (cx-rect.left)/rect.width));
  }
  function onDown(e) { dragRef.current=true; const sp=getSplit(e); spRef.current=sp; setSplitPct(Math.round(sp*100)); drawCV(); }
  function onMove(e) { if (!dragRef.current) return; const sp=getSplit(e); spRef.current=sp; setSplitPct(Math.round(sp*100)); requestAnimationFrame(drawCV); }
  function onUp() { dragRef.current=false; }

  const f = FF_FILTERS[filterIdx];
  return (
    <div style={{display:'flex', flexDirection:'column', gap:14, width:'100%'}}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:8}}>
        <div style={{display:'flex', flexWrap:'wrap', gap:5}}>
          {FF_FILTERS.map((sf,i) => (
            <button key={i} onClick={()=>changeFilter(i)} style={{
              padding:'6px 11px',
              background: filterIdx===i ? sf.color : 'transparent',
              color: filterIdx===i ? (i===0||i===5?'#fff':'#000') : 'currentColor',
              border:`1px solid ${filterIdx===i ? sf.color : 'currentColor'}`,
              fontFamily:"'JetBrains Mono',monospace", fontSize:13, cursor:'pointer',
            }}>{sf.name}</button>
          ))}
        </div>
        <div style={{display:'flex', gap:5}}>
          {FF_IMAGES.map((im,i) => (
            <button key={i} onClick={()=>setImgIdx(i)} style={{
              padding:'5px 9px', background:imgIdx===i?'var(--ink)':'transparent',
              color:imgIdx===i?'var(--paper)':'currentColor', border:'1px solid currentColor',
              fontFamily:"'JetBrains Mono',monospace", fontSize:13, cursor:'pointer'}}>
              {im.label}
            </button>
          ))}
        </div>
      </div>
      <div style={{position:'relative', border:'1px solid currentColor', lineHeight:0, cursor:'col-resize',
        display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', maxHeight:520, background:'#111'}}>
        {loading && (
          <div style={{position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center',
            background:'rgba(0,0,0,0.45)', color:'rgba(255,255,255,0.7)',
            fontFamily:"'JetBrains Mono',monospace", fontSize:14, zIndex:5}}>
            LADE BILD…
          </div>
        )}
        <canvas ref={cvRef} style={{maxWidth:'100%', maxHeight:520, width:'auto', height:'auto', display:'block'}}
          onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}
          onTouchStart={onDown} onTouchMove={onMove} onTouchEnd={onUp}/>
        <div style={{position:'absolute', bottom:8, left:'50%', transform:'translateX(-50%)',
          fontFamily:"'JetBrains Mono',monospace", fontSize:11, color:'rgba(255,255,255,0.65)',
          pointerEvents:'none', background:'rgba(0,0,0,0.35)', padding:'2px 8px', borderRadius:2}}>
          ← Teiler ziehen →
        </div>
      </div>
      <div style={{display:'grid', gridTemplateColumns:'1fr auto', gap:16, alignItems:'center'}}>
        <div style={{fontSize:19, lineHeight:1.4, color:'var(--muted)'}}>
          <strong style={{color:'var(--ink)'}}>{f.name}:</strong> {f.note}
        </div>
        <div style={{fontFamily:"'JetBrains Mono',monospace", fontSize:13, textAlign:'right', lineHeight:1.9}}>
          <div><span style={{color:'#d14545'}}>R</span> {Math.round(f.r*100)}%</div>
          <div><span style={{color:'#4a9a4a'}}>G</span> {Math.round(f.g*100)}%</div>
          <div><span style={{color:'#4a6fa5'}}>B</span> {Math.round(f.b*100)}%</div>
        </div>
      </div>
    </div>
  );
}

// ========== 6. COLOR FILTER (synthetic SVG scene - kept for slides that use it) ==========
const CF_FILTERS = {
  'Kein Filter':   { r:1.00, g:1.00, b:1.00, note:'Normale panchromatische Umsetzung.' },
  'Gelb':          { r:1.20, g:1.10, b:0.40, note:'Himmel leicht abgedunkelt, Wolken betont. Unauffällig.' },
  'Orange':        { r:1.40, g:0.90, b:0.20, note:'Himmel deutlich dunkler. Stein und Haut wärmer.' },
  'Rot':           { r:1.80, g:0.50, b:0.00, note:'Dramatisch. Himmel fast schwarz, grünes Laub dunkel.' },
  'Grün':          { r:0.50, g:1.60, b:0.40, note:'Laub und Gras hervor. Haut matter.' },
  'Blau':          { r:0.20, g:0.60, b:1.60, note:'Dunst & Atmosphäre verstärkt. Haut flau.' },
  'Infrarot':      { r:2.20, g:0.30, b:-0.10, note:'Laub weiß, Himmel schwarz — surrealer Look.' },
};
const CF_SCENE = [
  { type:'rect',    x:0,y:0,w:800,h:340,   color:[70,140,220]  },
  { type:'ellipse', cx:180,cy:140,rx:90,ry:40, color:[235,235,235] },
  { type:'ellipse', cx:560,cy:180,rx:130,ry:50,color:[245,245,245]},
  { type:'rect',    x:0,y:340,w:800,h:180, color:[90,140,60]   },
  { type:'circle',  cx:250,cy:400,r:80,    color:[55,110,45]   },
  { type:'rect',    x:480,y:360,w:180,h:130,color:[175,90,60]  },
  { type:'polygon', points:'480,360 570,300 660,360', color:[140,70,50] },
  { type:'circle',  cx:700,cy:80,r:30,     color:[250,220,100] },
];
function ColorFilter() {
  const [filter, setFilter] = useState('Kein Filter');
  const f = CF_FILTERS[filter];
  function grayFor(rgb) {
    const lum = Math.max(0,Math.min(255,Math.round(0.2126*rgb[0]*f.r+0.7152*rgb[1]*f.g+0.0722*rgb[2]*f.b)));
    return `rgb(${lum},${lum},${lum})`;
  }
  function colorStr(rgb) { return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`; }
  function renderShape(s,i,fill) {
    if (s.type==='rect') return <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} fill={fill}/>;
    if (s.type==='ellipse') return <ellipse key={i} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={fill}/>;
    if (s.type==='circle') return <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={fill}/>;
    if (s.type==='polygon') return <polygon key={i} points={s.points} fill={fill}/>;
    return null;
  }
  return (
    <div style={{display:'flex', flexDirection:'column', gap:24, width:'100%'}}>
      <div style={{display:'flex', flexWrap:'wrap', gap:8}}>
        {Object.keys(CF_FILTERS).map(k => (
          <button key={k} onClick={()=>setFilter(k)} style={{
            padding:'8px 14px', background:filter===k?'currentColor':'transparent',
            color:filter===k?'var(--paper)':'currentColor', border:'1px solid currentColor',
            fontFamily:"'JetBrains Mono',monospace", fontSize:15, cursor:'pointer'}}>{k}</button>
        ))}
      </div>
      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:24}}>
        {[['Szene · Farbe', s=>colorStr(s.color)],['Mit Filter · S/W', s=>grayFor(s.color)]].map(([label, fillFn]) => (
          <div key={label}>
            <div className="mono" style={{fontSize:16, letterSpacing:'0.08em', color:'var(--muted)', marginBottom:8}}>{label}</div>
            <svg viewBox="0 0 800 520" style={{width:'100%', border:'1px solid currentColor', display:'block'}}>
              {CF_SCENE.map((s,i) => renderShape(s,i,fillFn(s)))}
            </svg>
          </div>
        ))}
      </div>
      <div style={{fontSize:20, color:'var(--muted)'}}><strong style={{color:'var(--ink)'}}>{filter}:</strong> {f.note}</div>
    </div>
  );
}

// ========== 7. HIGH KEY / LOW KEY ==========
const HLK_ZONES = [
  {
    id: 'low-key',
    label: 'Low Key',
    desc: 'Tiefe Schatten dominieren — geheimnisvoll, dramatisch.',
    labelColor: '#6a6a6a',
    photos: [
      { id: 'photo-1499428665502-503f6c608263', short: '5GwLlb-_UYk' },
      { id: 'photo-1500412830877-c77d92c33203', short: 'YE6iUShVcps' },
      { id: 'photo-1459278558918-f94278c0f022', short: 'Flxl7OUuO1M' },
    ],
  },
  {
    id: 'low-key-leaning',
    label: 'Tendenz zu Low Key',
    desc: 'Überwiegend dunkle Töne, subtile Schattenzeichnung.',
    labelColor: '#888',
    photos: [
      { id: 'photo-1465869185982-5a1a7522cbcb', short: 'oGSxaXK-dVw' },
      { id: 'photo-1542887800-faca0261c9e1', short: '-S4OsO0c6Ts' },
      { id: 'photo-1589785148112-83debe32a7ff', short: '8zvgJMD0pTg' },
    ],
  },
  {
    id: 'normal',
    label: 'Normal',
    desc: 'Volle Tonwertpalette, Histogramm über die ganze Breite.',
    labelColor: 'var(--muted)',
    photos: [
      { id: 'photo-1464423163665-75e82891f301', short: '5DJqsjAYlmk' },
      { id: 'photo-1532517308734-0565178471d2', short: 'I5kafgqt85w' },
      { id: 'photo-1496672254107-b07a26403885', short: 'A6O7pgc7vHg' },
    ],
  },
  {
    id: 'high-key-leaning',
    label: 'Tendenz zu High Key',
    desc: 'Überwiegend helle Töne, zarte Lichtzeichnung.',
    labelColor: '#b8b4a8',
    photos: [
      { id: 'photo-1571028634586-ae87c1a42432', short: 'hy8y0Wp_Lp0' },
      { id: 'photo-1500491460312-c32fc2dbc751', short: '7Oq9r2CiTLg' },
      { id: 'photo-1635248677595-17a15f7a1972', short: '3WtduI8PxAQ' },
    ],
  },
  {
    id: 'high-key',
    label: 'High Key',
    desc: 'Lichter dominieren, kaum Schatten — luftig, zerbrechlich.',
    labelColor: '#d8d4c8',
    photos: [
      { id: 'photo-1487260211189-670c54da558d', short: 'R9OueKOtGGU' },
      { id: 'photo-1524230572899-a752b3835840', short: '7y4858E8PfA' },
      { id: 'photo-1495045197504-5128e3c8469f', short: 'RiWvn39cZSQ' },
    ],
  },
];

function HighLowKey() {
  const [tone, setTone] = useState(0);
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);
  const [photoHistograms, setPhotoHistograms] = useState({});
  const bins = 40;

  function measurePhoto(id, image) {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const counts = Array(bins).fill(0);
    for (let i = 0; i < data.length; i += 4) {
      const value = luminance(data[i], data[i + 1], data[i + 2]);
      counts[Math.floor(value * bins / 256)]++;
    }
    const peak = Math.max(...counts);
    setPhotoHistograms(previous => ({ ...previous, [id]: counts.map(count => count / peak) }));
  }
  const hist = useMemo(() => {
    const h = new Array(bins).fill(0);
    const shift = tone * 0.9;
    const mean = (bins-1)/2 + (shift/100)*(bins/2 - 2);
    const sigma = 5 + Math.abs(tone)/25;
    for (let i=0; i<bins; i++) { const x=i-mean; h[i]=Math.exp(-(x*x)/(2*sigma*sigma)); }
    const mx = Math.max(...h);
    return h.map(v=>v/mx);
  }, [tone]);
  const sampleGradient = useMemo(() => {
    const stops = [];
    for (let i=0; i<=10; i++) {
      const t = i/10;
      const s = tone/100;
      let v = s>=0 ? Math.pow(t,1-s*.7)*(1-s*.15)+s*.25 : Math.pow(t,1+(-s)*1.2)*(1+s*.2);
      v = Math.max(0,Math.min(1,v));
      stops.push(`rgb(${Math.round(v*255)},${Math.round(v*255)},${Math.round(v*255)}) ${i*10}%`);
    }
    return `linear-gradient(90deg, ${stops.join(',')})`;
  }, [tone]);

  // Zone: ≤-60 → 0, -60..-20 → 1, -20..20 → 2, 20..60 → 3, ≥60 → 4
  const zoneIdx = tone <= -60 ? 0 : tone <= -20 ? 1 : tone < 20 ? 2 : tone < 60 ? 3 : 4;
  const zone = HLK_ZONES[zoneIdx];
  const activeIdx = zone.photos.findIndex(p => p.id === (hovered ?? focused));
  const measured = activeIdx >= 0 ? photoHistograms[zone.photos[activeIdx].id] : null;

  return (
    <div style={{display:'flex', flexDirection:'column', gap:20, width:'100%'}}>
      {/* slider */}
      <div style={{display:'grid', gridTemplateColumns:'auto 1fr auto', gap:20, alignItems:'center'}}>
        <div className="mono" style={{fontSize:16, letterSpacing:'0.08em', color:'var(--muted)'}}>LOW KEY</div>
        <input type="range" min="-100" max="100" step="1" value={tone} onChange={e=>setTone(+e.target.value)} style={{width:'100%', height:4}}/>
        <div className="mono" style={{fontSize:16, letterSpacing:'0.08em', color:'var(--muted)'}}>HIGH KEY</div>
      </div>

      {/* main content: histogram + gradient | photo grid */}
      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:32, alignItems:'start'}}>
        {/* left: histogram + gradient */}
        <div style={{display:'flex', flexDirection:'column', gap:16}}>
          <div>
            <div className="mono" style={{fontSize:14, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase', marginBottom:8}} aria-live="polite">{measured ? `Histogramm · Beispiel ${activeIdx + 1}` : 'Histogramm'}</div>
            <div style={{display:'flex', alignItems:'flex-end', height:240, border:'1px solid currentColor', padding:'10px 8px', gap:1.5}}>
              {(measured || hist).map((v,i) => {
                const g = Math.round((i/(bins-1))*255);
                return <div key={i} style={{flex:1, height:`${v*100}%`, background:`rgb(${g},${g},${g})`, minHeight:measured ? 0 : 2, border:v > 0 && g>200?'1px solid rgba(0,0,0,0.2)':'none'}}/>;
              })}
            </div>
            <div style={{display:'flex', justifyContent:'space-between', marginTop:5}}>
              <span className="mono" style={{fontSize:12, color:'var(--muted)'}}>Schwarz</span>
              <span className="mono" style={{fontSize:12, color:'var(--muted)'}}>Weiß</span>
            </div>
          </div>
          <div>
            <div className="mono" style={{fontSize:14, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase', marginBottom:8}}>Tonwert-Vorschau</div>
            <div style={{height:60, border:'1px solid currentColor', background:sampleGradient}}/>
            <div style={{display:'flex', justifyContent:'space-between', marginTop:5}}>
              <span className="mono" style={{fontSize:12, color:'var(--muted)'}}>Schatten</span>
              <span className="mono" style={{fontSize:12, color:'var(--muted)'}}>Lichter</span>
            </div>
          </div>
        </div>

        {/* right: photo examples + label */}
        <div>
          <div className="mono" style={{fontSize:14, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase', marginBottom:8}}>Beispiele</div>
          <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8}}>
            {zone.photos.map((p, i) => (
              <a key={p.short} href={`https://unsplash.com/photos/${p.short}`} target="_blank" rel="noopener noreferrer"
                aria-label={`Beispiel ${i + 1} · ${zone.label} · Foto öffnen`}
                onMouseEnter={()=>setHovered(p.id)} onMouseLeave={()=>setHovered(null)}
                onFocus={()=>setFocused(p.id)} onBlur={()=>setFocused(null)}
                style={{display:'block', aspectRatio:'1/1', overflow:'hidden', borderRadius:4, position:'relative', outline:activeIdx===i ? '3px solid var(--ink)' : undefined, outlineOffset:2}}>
                <img
                  src={`https://images.unsplash.com/${p.id}?w=400&h=400&fit=crop&crop=entropy&q=80&fm=jpg`}
                  alt=""
                  loading="lazy"
                  crossOrigin="anonymous"
                  onLoad={event=>measurePhoto(p.id, event.currentTarget)}
                  style={{width:'100%', height:'100%', objectFit:'cover', display:'block', transition:'transform 0.2s'}}
                  onMouseEnter={e=>e.currentTarget.style.transform='scale(1.05)'}
                  onMouseLeave={e=>e.currentTarget.style.transform='scale(1)'}
                />
              </a>
            ))}
          </div>
          {/* zone indicator strip */}
          <div style={{display:'flex', gap:4, marginTop:12}}>
            {HLK_ZONES.map((z,i) => (
              <div key={z.id} title={z.label} style={{
                flex:1, height:4, borderRadius:2,
                background: i===zoneIdx ? zone.labelColor : 'rgba(128,128,128,0.25)',
                transition:'background 0.3s'
              }}/>
            ))}
          </div>
          {/* label + description below photos */}
          <div style={{marginTop:14, paddingTop:14, borderTop:'1px solid rgba(128,128,128,0.3)'}}>
            <div style={{fontSize:28, fontWeight:500, letterSpacing:'-0.02em', color:zone.labelColor, lineHeight:1.1}}>{zone.label}</div>
            <div style={{fontSize:15, lineHeight:1.5, color:'var(--muted)', marginTop:6}}>{zone.desc}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ========== 8. B/W CHANNEL MIXER ==========
const BWMIX_IMAGES = [
  { label:'Portrait',      src:'../slides/img/example/muri.jpeg' },
  { label:'Stadtpanorama', src:'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1200&q=80' },
  { label:'Bergland',      src:'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80' },
];
const BWMIX_HUE_ZONES = [
  { key:'rot',     label:'Rot',       center:0,   width:60, color:'#c83030' },
  { key:'orange',  label:'Orange',    center:30,  width:40, color:'#d06020' },
  { key:'gelb',    label:'Gelb',      center:60,  width:40, color:'#b09000' },
  { key:'gruen',   label:'Grün',      center:120, width:80, color:'#30a030' },
  { key:'aqua',    label:'Aquamarin', center:180, width:60, color:'#20a0a0' },
  { key:'blau',    label:'Blau',      center:240, width:80, color:'#3060c0' },
  { key:'lila',    label:'Lila',      center:285, width:60, color:'#8040c0' },
  { key:'magenta', label:'Magenta',   center:330, width:60, color:'#c02080' },
];
const BWMIX_ZERO = { rot:0, orange:0, gelb:0, gruen:0, aqua:0, blau:0, lila:0, magenta:0 };
const BWMIX_PRESETS = [
  { label:'Neutral',    v:{...BWMIX_ZERO},                                                                     note:'Basis-Luminanz' },
  { label:'Portrait',   v:{rot:30,orange:25,gelb:10,gruen:-10,aqua:0, blau:-5, lila:0, magenta:10},            note:'Haut heller' },
  { label:'Landschaft', v:{rot:0, orange:0, gelb:20,gruen:40, aqua:10,blau:-10,lila:0, magenta:0 },            note:'Grün betont' },
  { label:'Dramatisch', v:{rot:60,orange:20,gelb:0, gruen:-20,aqua:-10,blau:-40,lila:0,magenta:20},            note:'Roter Filter' },
  { label:'Infrarot',   v:{rot:20,orange:10,gelb:80,gruen:100,aqua:30,blau:-40,lila:-10,magenta:0},            note:'Foliage weiß' },
];

function hueDiff(a, b) { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
function hueZoneWeight(h, center, width) { return Math.max(0, 1 - (2 * hueDiff(h, center)) / width); }
function rgbToHueSat(r, g, b) {
  const rn=r/255, gn=g/255, bn=b/255;
  const max=Math.max(rn,gn,bn), min=Math.min(rn,gn,bn), d=max-min;
  if (d < 0.001) return [0, 0];
  const s = d / (max+min < 1 ? max+min : 2-max-min);
  let h;
  if (max===rn)      h = ((gn-bn)/d + (gn<bn?6:0)) / 6;
  else if (max===gn) h = ((bn-rn)/d + 2) / 6;
  else               h = ((rn-gn)/d + 4) / 6;
  return [h * 360, s];
}

function BwMixer() {
  const [sliders, setSliders] = useState({...BWMIX_ZERO});
  const [activePreset, setActivePreset] = useState('Neutral');
  const [imgIdx, setImgIdx] = useState(0);
  const [split, setSplit] = useState(0.5);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(true);

  const origRef = useRef(null);
  const preRef  = useRef(null); // Float32Array: [hue, sat, baseLum, w0..w7] per pixel
  const cvRef   = useRef(null);
  const dimRef  = useRef({ w:0, h:0 });

  useEffect(() => {
    setLoading(true);
    origRef.current = null; preRef.current = null;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = BWMIX_IMAGES[imgIdx].src;
    img.onload = () => {
      const MAX = 1200;
      const sc = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * sc);
      const h = Math.round(img.naturalHeight * sc);
      dimRef.current = { w, h };
      const oc = document.createElement('canvas');
      oc.width = w; oc.height = h;
      const ctx = oc.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const idata = ctx.getImageData(0, 0, w, h);
      origRef.current = idata;
      // Precompute per-pixel: [hue, sat, baseLum, w0..w7] — 11 floats/pixel
      const src = idata.data, n = w * h;
      const pre = new Float32Array(n * 11);
      for (let p = 0; p < n; p++) {
        const ii = p * 4;
        const r = src[ii], g = src[ii+1], b = src[ii+2];
        const [hue, sat] = rgbToHueSat(r, g, b);
        const baseLum = 0.2126*r + 0.7152*g + 0.0722*b;
        const pi = p * 11;
        pre[pi] = hue; pre[pi+1] = sat; pre[pi+2] = baseLum;
        let totalW = 0;
        for (let zi = 0; zi < 8; zi++) {
          const z = BWMIX_HUE_ZONES[zi];
          const w_ = hueZoneWeight(hue, z.center, z.width);
          pre[pi+3+zi] = w_; totalW += w_;
        }
        if (totalW > 0) for (let zi = 0; zi < 8; zi++) pre[pi+3+zi] /= totalW;
      }
      preRef.current = pre;
      setLoading(false);
    };
    img.onerror = () => setLoading(false);
  }, [imgIdx]);

  useEffect(() => { renderCanvas(); }, [sliders, split, loading]);

  function renderCanvas() {
    const cv = cvRef.current, orig = origRef.current, pre = preRef.current;
    if (!cv || !orig || !pre) return;
    const { w, h } = dimRef.current;
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    const out = ctx.createImageData(w, h);
    const src = orig.data, dst = out.data;
    const sx = Math.round(w * split);
    const zv = BWMIX_HUE_ZONES.map(z => sliders[z.key]);
    for (let p = 0, n = w*h; p < n; p++) {
      const ii = p*4;
      if ((p % w) < sx) {
        dst[ii]=src[ii]; dst[ii+1]=src[ii+1]; dst[ii+2]=src[ii+2];
      } else {
        const pi = p*11;
        const sat=pre[pi+1], baseLum=pre[pi+2];
        let adj = 0;
        for (let zi = 0; zi < 8; zi++) adj += pre[pi+3+zi] * zv[zi];
        const lum = Math.max(0, Math.min(255, baseLum + sat * 2.55 * adj));
        dst[ii]=dst[ii+1]=dst[ii+2]=lum;
      }
      dst[ii+3] = 255;
    }
    ctx.putImageData(out, 0, 0);
    ctx.save();
    ctx.strokeStyle='rgba(255,255,255,0.85)'; ctx.lineWidth=2;
    ctx.setLineDash([10,7]);
    ctx.beginPath(); ctx.moveTo(sx,0); ctx.lineTo(sx,h); ctx.stroke();
    ctx.restore();
  }

  function getRelX(e) {
    const cv = cvRef.current; if (!cv) return 0.5;
    const rect = cv.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    return Math.max(0, Math.min(1, (cx - rect.left) / rect.width));
  }
  function onDown(e) { e.preventDefault(); setDragging(true); setSplit(getRelX(e)); }
  function onMove(e) { if (!dragging) return; e.preventDefault(); setSplit(getRelX(e)); }
  function onUp() { setDragging(false); }
  function applyPreset(p) { setSliders({...p.v}); setActivePreset(p.label); }
  function setSlider(key, val) { setSliders(prev => ({...prev, [key]:val})); setActivePreset(null); }

  return (
    <div style={{display:'grid', gridTemplateColumns:'1.7fr 1fr', gap:24, width:'100%', alignItems:'start'}}>
      {/* LEFT */}
      <div style={{display:'flex', flexDirection:'column', gap:10}}>
        <div style={{display:'flex', gap:5}}>
          {BWMIX_IMAGES.map((im,i) => (
            <button key={i} onClick={()=>setImgIdx(i)} style={{
              padding:'5px 10px', background:imgIdx===i?'var(--ink)':'transparent',
              color:imgIdx===i?'var(--paper)':'currentColor', border:'1px solid currentColor',
              fontFamily:"'JetBrains Mono',monospace", fontSize:13, cursor:'pointer'}}>
              {im.label}
            </button>
          ))}
        </div>
        <div style={{position:'relative', border:'1px solid currentColor', lineHeight:0, cursor:'col-resize',
          display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', maxHeight:500, background:'#111'}}>
          {loading && (
            <div style={{position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center',
              background:'rgba(0,0,0,0.55)', color:'rgba(255,255,255,0.7)',
              fontFamily:"'JetBrains Mono',monospace", fontSize:14, zIndex:5}}>LADE BILD…</div>
          )}
          <canvas ref={cvRef} style={{maxWidth:'100%', maxHeight:500, width:'auto', height:'auto', display:'block'}}
            onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}
            onTouchStart={onDown} onTouchMove={onMove} onTouchEnd={onUp}/>
          <div style={{position:'absolute', bottom:8, left:'50%', transform:'translateX(-50%)',
            fontFamily:"'JetBrains Mono',monospace", fontSize:11, color:'rgba(255,255,255,0.6)',
            pointerEvents:'none', background:'rgba(0,0,0,0.4)', padding:'2px 8px', borderRadius:2}}>
            ← Teiler ziehen →
          </div>
        </div>
      </div>

      {/* RIGHT */}
      <div style={{display:'flex', flexDirection:'column', gap:16}}>
        <div>
          <div className="mono" style={{fontSize:12, letterSpacing:'0.1em', color:'var(--muted)', marginBottom:8}}>PRESETS</div>
          <div style={{display:'flex', flexDirection:'column', gap:4}}>
            {BWMIX_PRESETS.map(p => {
              const active = activePreset === p.label;
              return (
                <button key={p.label} onClick={()=>applyPreset(p)} style={{
                  display:'flex', justifyContent:'space-between', alignItems:'center',
                  padding:'7px 10px', border:'1px solid currentColor',
                  background: active ? 'var(--ink)' : 'transparent',
                  color: active ? 'var(--paper)' : 'currentColor',
                  fontFamily:"'JetBrains Mono',monospace", fontSize:13, cursor:'pointer'}}>
                  <span>{p.label}</span>
                  <span style={{fontSize:11, opacity: active ? 0.6 : 0.5}}>{p.note}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mono" style={{fontSize:12, letterSpacing:'0.1em', color:'var(--muted)', marginBottom:10}}>FARB-BEREICHE</div>
          {BWMIX_HUE_ZONES.map(z => (
            <div key={z.key} style={{marginBottom:9}}>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:3}}>
                <div style={{display:'flex', alignItems:'center', gap:6}}>
                  <div style={{width:8, height:8, borderRadius:'50%', background:z.color, flexShrink:0}}/>
                  <span style={{fontFamily:"'JetBrains Mono',monospace", fontSize:12}}>{z.label}</span>
                </div>
                <span style={{fontFamily:"'JetBrains Mono',monospace", fontSize:12,
                  color: sliders[z.key]>0 ? '#50a050' : sliders[z.key]<0 ? '#c05050' : 'var(--muted)'}}>
                  {sliders[z.key]>0?'+':''}{sliders[z.key]}
                </span>
              </div>
              <input type="range" min="-100" max="100" step="1" value={sliders[z.key]}
                onChange={e=>setSlider(z.key, +e.target.value)}
                style={{width:'100%', height:3, accentColor:z.color}}/>
            </div>
          ))}
          <button onClick={()=>{setSliders({...BWMIX_ZERO}); setActivePreset('Neutral');}} style={{
            marginTop:6, padding:'5px 10px', background:'transparent', border:'1px solid currentColor',
            fontFamily:"'JetBrains Mono',monospace", fontSize:11, cursor:'pointer',
            color:'var(--muted)', width:'100%'}}>
            Zurücksetzen
          </button>
        </div>
      </div>
    </div>
  );
}

// ========== 9. GRAUWERT INSPEKTOR ==========
function GrauwertInspector() {
  const [probe, setProbe] = useState(null);
  const cvRef = useRef(null);
  const dimRef = useRef({ w:0, h:0 });
  const rawRef = useRef(null);

  useEffect(() => {
    const img = new window.Image();
    img.src = '../slides/img/example/Grauwerte.jpg';
    img.onload = () => {
      const cv = cvRef.current; if (!cv) return;
      cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      dimRef.current = { w: img.naturalWidth, h: img.naturalHeight };
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0);
      rawRef.current = ctx.getImageData(0, 0, cv.width, cv.height).data;
    };
  }, []);

  function onMouseMove(e) {
    const cv = cvRef.current;
    if (!cv || !rawRef.current) return;
    const rect = cv.getBoundingClientRect();
    const { w, h } = dimRef.current;
    const px = Math.floor((e.clientX - rect.left) * w / rect.width);
    const py = Math.floor((e.clientY - rect.top) * h / rect.height);
    if (px < 0 || py < 0 || px >= w || py >= h) { setProbe(null); return; }
    const si = (py * w + px) * 4;
    const raw = rawRef.current;
    const lum = Math.round(0.2126*raw[si] + 0.7152*raw[si+1] + 0.0722*raw[si+2]);
    setProbe({ lum, x: e.clientX - rect.left, y: e.clientY - rect.top });
  }

  const pr = probe;
  return (
    <div style={{position:'relative', display:'inline-block', lineHeight:0, cursor:'crosshair', width:'100%'}}>
      <canvas ref={cvRef}
        style={{maxWidth:'100%', height:'auto', display:'block', filter:'none'}}
        onMouseMove={onMouseMove} onMouseLeave={()=>setProbe(null)}/>
      {pr && (
        <div style={{
          position:'absolute',
          left: Math.min(pr.x + 16, '75%'),
          top: Math.max(pr.y - 56, 4),
          background:'rgba(10,10,10,0.92)',
          border:`2px solid rgb(${pr.lum},${pr.lum},${pr.lum})`,
          padding:'8px 14px', pointerEvents:'none', zIndex:10,
          fontFamily:"'JetBrains Mono',monospace", color:'#f0ece6',
          display:'flex', alignItems:'center', gap:12,
        }}>
          <div style={{width:32, height:32, background:`rgb(${pr.lum},${pr.lum},${pr.lum})`,
            border:'1px solid rgba(255,255,255,0.2)', flexShrink:0}}/>
          <div>
            <div style={{fontSize:28, fontWeight:600, lineHeight:1}}>{pr.lum}</div>
            <div style={{fontSize:12, color:'rgba(255,255,255,0.5)', marginTop:2}}>
              L · {Math.round(pr.lum/255*100)}%
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ========== MOUNT HELPERS ==========
window.mountWidget = function(id, name) {
  const el = document.getElementById(id);
  if (!el) return;
  const Comp = { LuminanzPicker, ChannelMixer, ZoneStrip, ZonenAnalyse, FarbfilterSplit, ColorFilter, HighLowKey, BwMixer, GrauwertInspector }[name];
  if (!Comp) { console.warn('unknown widget:', name); return; }
  ReactDOM.createRoot(el).render(<Comp/>);
};

function mountAll() {
  document.querySelectorAll('[data-widget]:not([data-mounted])').forEach(el => {
    el.setAttribute('data-mounted','1');
    const name = el.getAttribute('data-widget');
    const id = el.id || ('w-'+Math.random().toString(36).slice(2));
    el.id = id;
    window.mountWidget(id, name);
  });
}
if (document.readyState==='loading') { document.addEventListener('DOMContentLoaded', mountAll); }
else { mountAll(); }
setTimeout(mountAll, 50);
setTimeout(mountAll, 300);
