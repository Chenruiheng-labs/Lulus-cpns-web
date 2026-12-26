
/* ── 📤 Kartu Hasil — shareable 9:16 score card (canvas over branded template) ── */
const SHARE = {drawId:0, bgReady:new Promise(resolve => {
  const im = new Image();
  im.onload = () => resolve(im);
  im.onerror = () => resolve(null);
  im.src = '/assets/share-bg.jpg';
})};

async function showShareCard(res){
  let overlay = document.getElementById('shareOverlay');
  if(!overlay){
    overlay = document.createElement('dialog');
    overlay.id = 'shareOverlay';
    overlay.className = 'shareOverlay';
    overlay.setAttribute('aria-label', 'Kartu hasil tryout');
    overlay.innerHTML = `<canvas id="shareCanvas" width="1080" height="1920" role="img"></canvas>
      <p id="shareMsg" role="status"></p>
      <div class="actions">
        <button class="primary gold" data-export disabled onclick="downloadShareCard()">Simpan PNG</button>
        <button class="primary" data-export disabled onclick="nativeShareCard()">Bagikan</button>
        <button class="primary" aria-label="Tutup kartu hasil" onclick="document.getElementById('shareOverlay').close()">×</button>
      </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if(e.target === overlay) overlay.close(); });
  }
  const message = byId('shareMsg');
  const buttons = overlay.querySelectorAll('[data-export]');
  buttons.forEach(button => button.disabled = true);
  message.textContent = 'Menyiapkan kartu hasil…';
  const canvas = byId('shareCanvas');
  canvas.hidden = true;
  canvas.setAttribute('aria-label', `Skor SKD ${res.total}, TWK ${res.twk}, TIU ${res.tiu}, TKP ${res.tkp}. Terjawab ${resultCount(res)} soal.`);
  if (!overlay.open) overlay.showModal();
  try {
    if (!await drawShareCard(res)) return;
    canvas.hidden = false;
    buttons.forEach(button => button.disabled = false);
    message.textContent = '';
  } catch {
    message.textContent = 'Kartu belum bisa dibuat. Tutup lalu buka lagi kartu hasilnya, ya.';
  }
}

function _roundRect(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }

async function drawShareCard(res){
  const drawId = ++SHARE.drawId;
  const [bg] = await Promise.all([SHARE.bgReady, document.fonts?.ready]);
  // The dialog may have been closed and reopened for another result while loading.
  if (drawId !== SHARE.drawId || !byId('shareOverlay').open) return false;
  const cv = document.getElementById('shareCanvas'), ctx = cv.getContext('2d');
  const F = (w,s)=>`${w} ${s}px "Baloo 2","Plus Jakarta Sans",sans-serif`;
  const fit = (text, weight, start, min, max) => {
    let size = start;
    while(size > min){
      ctx.font = F(weight, size);
      if(ctx.measureText(text).width <= max) return size;
      size -= 2;
    }
    return min;
  };
  const tokens = getComputedStyle(cv);
  const [navy, white, gold, blue, gray, muted, line] = ['navy','panel','gold','blue','ice','mut','line']
    .map(name => tokens.getPropertyValue('--' + name).trim());
  if(bg) ctx.drawImage(bg, 0, 0, 1080, 1920);
  else { const g = ctx.createLinearGradient(0,0,0,1920); g.addColorStop(0,navy); g.addColorStop(1,blue); ctx.fillStyle=g; ctx.fillRect(0,0,1080,1920); }
  const {pass, sections, maximum, short, needed, pg} = skdResult(res);

  /* speech bubble text */
  ctx.fillStyle = bg ? navy : white; ctx.font = F(800,42); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const msg = pass ? 'Pertahankan' : 'Lanjutkan',
        msg2 = pass ? 'progres Anda!' : 'latihan Anda!';
  ctx.fillText(msg, 760, 322); ctx.fillText(msg2, 760, 382);

  /* Center the visible glyphs in the glow, including on fallback fonts. */
  function scoreLine(text, y, color, weight, size, width, outline){
    ctx.font = F(weight, fit(text,weight,size,18,width));
    const bounds = ctx.measureText(text);
    const cy = y + (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2;
    ctx.lineJoin = 'round'; ctx.lineWidth = outline; ctx.strokeStyle = navy;
    ctx.strokeText(text,540,cy);
    ctx.fillStyle = color; ctx.fillText(text,540,cy);
  }
  scoreLine('HASIL TRY OUT',762,white,800,63,525,12);
  scoreLine(String(res.total),913.5,gold,800,247.5,480,21);
  const tgl = new Date(T?.finishedAt || Date.now()).toLocaleDateString('id-ID',{
    day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Jakarta'
  });
  scoreLine(`dari ${maximum} · ${tgl}`,1108,white,700,48,615,9);

  /* Match the measured Python card zones scaled from 1440×2560 to 1080×1920. */
  ctx.fillStyle = white;
  _roundRect(ctx, 88.5, 1254, 909, 552, 45);
  ctx.fill();
  const badge = short ? 'Sesi singkat' : pass ? (res.total > pg ? 'Di atas passing grade' : 'Tepat di passing grade') : `Tinggal ${needed} poin lagi`;
  const badgeSize = fit(badge, 700, 34.5, 18, 450);
  ctx.font = F(700,badgeSize);
  const badgeWidth = ctx.measureText(badge).width;
  const check = pass ? 25.5 : 0;
  const bw = badgeWidth + 54 + check;
  const bx1 = 958.5, hdrCy = 1338;
  ctx.fillStyle = pass ? gold : blue;
  _roundRect(ctx, bx1 - bw, hdrCy - 39, bw, 78, 36); ctx.fill();
  ctx.fillStyle = pass ? navy : white;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const badgeCenter = bx1 - bw / 2 - check / 2;
  ctx.fillText(badge, badgeCenter, hdrCy);
  if(pass){
    const cx = badgeCenter + badgeWidth / 2 + 13.5;
    ctx.strokeStyle = navy; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx,1340); ctx.lineTo(cx+8,1350); ctx.lineTo(cx+24,1326); ctx.stroke();
  }
  /* Title occupies the measured space to the left of the verdict pill. */
  const titleX = 127.5, title = short ? 'Latihan SKD' : 'Simulasi Penuh';
  const titleSize = fit(title,800,60,18,Math.max(60,bx1-bw-titleX-45));
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = navy; ctx.font = F(800,titleSize);
  ctx.fillText(title,titleX,hdrCy);
  /* Freeze the duration at submit time, even when the card is reopened. */
  const usedMinutes = (T?.finishedAt && T.startedAt)
    ? Math.floor((T.finishedAt - T.startedAt)/60000) : null;
  const dur = usedMinutes!==null ? `${String(Math.floor(usedMinutes/60)).padStart(2,'0')}:${String(usedMinutes%60).padStart(2,'0')} · ` : '';
  const countLine = dur + resultCount(res) + ' soal terjawab';
  const countSize = fit(countLine,600,43.5,18,810);
  ctx.fillStyle = muted;
  ctx.font = F(600,countSize);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(countLine,127.5,1422);

  /* Three-column section breakdown and passing markers. */
  const innerX0=127.5, innerX1=958.5, colw=(innerX1-innerX0)/3;
  const barY=1671, barH=25.5;
  sections.forEach(([name, val, max, thr], i) => {
    const cx=innerX0+colw*(i+.5), trackW=colw*.8, x0=cx-trackW/2;
    ctx.textBaseline='middle';ctx.textAlign='center';
    ctx.fillStyle=navy;ctx.font=F(800,54);ctx.fillText(name,cx,1556.25);
    ctx.font=F(800,63);ctx.fillText(String(val),cx,1620);
    _roundRect(ctx,x0,barY,trackW,barH,10.5);ctx.fillStyle=gray;ctx.fill();
    const frac = max ? Math.max(0, Math.min(1, val / max)) : 0;
    ctx.fillStyle = blue; if(frac > 0){ _roundRect(ctx,x0,barY,Math.max(21,frac*trackW),barH,10.5);ctx.fill(); }
    if(max >= thr){
      const tx=x0+(thr/max)*trackW;
      ctx.fillStyle=gold;ctx.fillRect(tx-5.25,barY-10.5,10.5,46.5);
    }
    if(i<2){const dx=innerX0+colw*(i+1);ctx.beginPath();ctx.moveTo(dx,1515);ctx.lineTo(dx,1702.5);ctx.strokeStyle=line;ctx.lineWidth=3;ctx.stroke();}
  });

  /* footer */
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = gold; ctx.font = F(800,48); ctx.fillText('Berapa skor Anda?', 540, 1845);
  ctx.fillStyle = white; ctx.font = F(700,36); ctx.fillText('luluscpns.biz.id', 540, 1895);
  return true;
}

function downloadShareCard(){
  if (byId('shareCanvas').hidden) return;
  try {
    const a = document.createElement('a');
    a.download = 'kartu-hasil-luluscpns.png';
    a.href = byId('shareCanvas').toDataURL('image/png');
    a.click();
  } catch {
    byId('shareMsg').textContent = 'Kartu belum tersimpan. Coba lagi atau ambil tangkapan layar, ya.';
  }
}
async function nativeShareCard(){
  if (byId('shareCanvas').hidden) return;
  if (!navigator.share || !navigator.canShare) return downloadShareCard();
  try{
    const blob = await new Promise(r => document.getElementById('shareCanvas').toBlob(r, 'image/png'));
    if (!blob) return downloadShareCard();
    const file = new File([blob], 'kartu-hasil-luluscpns.png', {type:'image/png'});
    if(navigator.canShare({files:[file]})) await navigator.share({files:[file], title:'Hasil Tryout — Lulus CPNS'});
    else downloadShareCard();
  }catch(e){ if(e.name !== 'AbortError') downloadShareCard(); }
}

/* ── 📚 Bank Soal card (live counts, updated daily by the workers) ── */
async function loadBankStats(){
  const el = document.getElementById('bankStats');
  if(!el) return;
  try{
    const d = await api('/bank/stats');
    const f = n => n.toLocaleString('id-ID');
    const skb = Object.entries(d.skb).map(([b,n])=>`<div class="row">${escT(b)} <b>${f(n)}</b></div>`).join('');
    el.innerHTML = `<div class="bankCounts">
        <div class="stat"><b>${f(d.skd)}</b><span>soal SKD</span></div>
        <div class="stat"><b>${f(d.total)}</b><span>total</span></div>
      </div><div class="bankList">${skb || '<p class="empty">Bank SKB sedang ditambah — coba lagi nanti.</p>'}</div>`;
  }catch(e){ showError(el, e, loadBankStats); }
}
loadBankStats();

boot();
