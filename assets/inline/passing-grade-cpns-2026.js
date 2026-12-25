
function hitung(){
  var t=+document.getElementById('twk').value||0, i=+document.getElementById('tiu').value||0, k=+document.getElementById('tkp').value||0;
  t=Math.min(Math.max(t,0),30); i=Math.min(Math.max(i,0),35); k=Math.min(Math.max(k,1),5);
  var twk=t*5, tiu=i*5, tkp=Math.round(k*45), tot=twk+tiu+tkp;
  var lulus=(twk>=65&&tiu>=80&&tkp>=166);
  document.getElementById('hasil').innerHTML='TWK '+twk+' • TIU '+tiu+' • TKP '+Math.round(tkp)+' → <b>Total '+tot+'/550</b><br>'+(lulus?'✅ Lolos ambang batas umum! Peringkat terbaik menentukan lolos SKD.':'❌ Belum lolos ambang umum (butuh TWK 65, TIU 80, TKP 166). Latihan lebih lagi!');
}
