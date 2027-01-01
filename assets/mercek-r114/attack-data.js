/* Original tactical hypotheses, not match tracking. Attack always left to right. */
(function(root){
'use strict';
function set(title,idea,base,changes,ball,notes){
 let last=base,frames=[base];for(const delta of changes){last={...last,...delta};frames.push(last)}
 return {title,idea,frames,ball,notes}
}
const mid={
 c:'Sol stoper',l:'Sağ stoper',p:'Kislyak',m:'Merkez',t:'On numara',w:'Sol kanat',v:'Sağ kanat',
 a:'Sol bek',b:'Sağ bek',d:'Rakip 8',e:'Rakip 10',f:'Rakip 6',g:'Rakip bek'
};
const mid0={c:[18,23],l:[18,48],p:[35,34],m:[39,47],t:[57,35],w:[68,8],v:[67,60],a:[36,8],b:[38,60],d:[42,33],e:[29,26],f:[55,38],g:[65,14]};
const k=[
 set('Derine gel, üçüncü adamı bul','Kislyak stoperin önüne iner. Rakip sekiz onu izlerse arkasındaki on numaraya üçüncü adam bağlantısı açılır.',
  mid0,[{p:[27,29],d:[34,30],t:[53,35],w:[72,8]},
   {p:[29,30],d:[32,30],t:[51,36],m:[41,47]},
   {p:[36,31],t:[58,35],w:[78,9],f:[54,37],a:[42,12]}],
  ['c','p','p','t'],['Stoper topu taşırken Kislyak çaprazdan geriye gelir.','Rakip sekiz öne çıkar; on numara onun arkasında bekler.','Kislyak tekte bağlantıyı kurar, merkez oyuncusu emniyeti tutar.','On numara ikinci bölgede yüzünü döner; sol kanat üçüncü bölgede genişliği korur.']),
 set('Baskıyı çek, ters kanadı bul','Bir tarafta toplanan baskıdan sonra yönü değiştirmek, uzak kanadı daha ileride ve daha az yakın rakiple buluşturabilir.',
  {...mid0,c:[19,17],p:[34,22],d:[40,24],e:[28,19],m:[39,43],l:[19,47],v:[66,61],b:[43,60]},
  [{p:[28,22],d:[34,23],e:[26,18],v:[73,61],b:[48,60]},
   {p:[31,24],m:[40,44],d:[35,26],f:[49,34],v:[77,61]},
   {m:[48,45],v:[80,60],b:[58,62],g:[67,16],f:[48,34]}],
  ['c','p','m','v'],['Sol taraftaki pas baskıyı yakına çağırır.','Kislyak topu karşılar; merkezdeki eşleşme yer değiştirir.','Ara bağlantı yönü değiştirirken uzak kanat yükselir.','Sağ kanat üçüncü bölgede topla buluşur; bek arkadan destek verir.']),
 set('Merkez eşleşmesini çıkar','Kislyak ilk baskı çizgisinin önüne gelir. Rakip altı numara öne çıkarsa boşalan koridora ikinci koşu hazırlanır.',
  {...mid0,t:[59,32],f:[54,34],g:[64,12],p:[36,34],w:[63,9]},
  [{p:[25,33],e:[26,26],f:[49,33],t:[53,33],w:[68,10]},
   {p:[34,34],f:[46,32],t:[56,33],w:[73,11],m:[41,47]},
   {p:[43,34],f:[44,32],t:[61,33],w:[80,13],g:[68,15]}],
  ['c','p','p','t'],['Kislyak ilk hattın arkasına değil, önüne inerek ek istasyon olur.','Rakip altı numara adım atarsa arkasında alan bırakır.','Kislyak topu taşıyarak eşleşmeyi sabitler.','On numara boşalan aralığa gelir; kanat savunma arkasını zorlar.'])
];
const fw0={p:[65,34],s:[42,34],t:[55,37],w:[60,61],v:[60,8],m:[43,48],d:[70,34],e:[69,47],f:[55,38],g:[69,14]};
const fw={p:'Boteli',s:'Pasör',t:'On numara',w:'Sağ kanat',v:'Sol kanat',m:'Merkez',d:'Stoper',e:'İkinci stoper',f:'Rakip 8',g:'Bek'};
const bot=[
 set('Karşıla, ikinci koşucuya bırak','Boteli ilk topu karşılar. Yakın destek yüzünü kaleye dönerek alır; Boteli yeniden savunma arkasına gider.',
 fw0,[{p:[60,34],t:[56,37],d:[65,34],w:[67,59]},
  {p:[64,31],t:[59,37],d:[64,34],f:[57,39]},
  {p:[78,27],t:[62,35],d:[70,32],e:[72,46],w:[72,58]}],
 ['s','p','t','t'],['Pas Boteli’ye gelirken on numara ikinci top için yaklaşır.','Boteli karşılamak için geriler; stoperi beraberinde çekebilir.','Tek pasla destek oyuncusu yüzünü kaleye döner.','Boteli tekrar derinliğe gider; ikinci koşu ileri oyunu hızlandırır.']),
 set('Çift forvet, ters omuz','İkinci forvetin ters omuz koşusu iki stoperin görevini ayırır. Boteli ilk topu karşıladıktan sonra ön direğe döner.',
 {...fw0,t:[66,46],p:[66,30],w:[59,60],d:[70,30],e:[71,45]},
 [{p:[61,31],t:[71,45],d:[66,31],e:[72,45]},
  {p:[65,29],t:[75,43],d:[66,31],e:[74,43]},
  {p:[81,28],t:[81,41],d:[76,30],e:[78,43],w:[73,60]}],
 ['s','p','p','w'],['İki forvet aynı çizgide başlamaz; pas Boteli’ye gelir.','İkinci forvet ters omuzdan stoperin kör noktasına gider.','Boteli dönmek için alan arar, kanat dışarıdan yetişir.','Kanat topu alırken iki forvet ceza alanında farklı direkleri tehdit eder.']),
 set('Kör noktadan ceza alanına','Savunmacının bakışı topa döndüğünde Boteli koşu yönünü değiştirir; ilk hareket değil, savunmacının tepkisi belirleyicidir.',
 {...fw0,p:[68,42],d:[73,35],e:[75,47],w:[58,61],t:[57,34]},
 [{p:[71,44],d:[72,37],e:[75,46],w:[66,60]},
  {p:[77,38],d:[74,39],e:[76,45],w:[72,57]},
  {p:[84,32],d:[79,38],e:[80,45],w:[78,53]}],
 ['s','t','w','p'],['Pasör merkezi kullanarak savunmanın dikkatini topa çeker.','Boteli rakibin görüşü dışında kalmak için omuz değiştirir.','Kanat ikinci bölgede topu alır; koşu yönü değişir.','Boteli savunmacının önüne geçip ceza alanında bitiriş seçeneği olur.'])
];
const wg0={p:[60,61],b:[47,64],t:[57,41],s:[77,34],m:[43,35],w:[65,8],c:[26,40],d:[65,58],e:[62,49],f:[79,34],g:[54,38]};
const wing={p:'Hadj Moussa',b:'Sağ bek',t:'On numara',s:'Santrfor',m:'Merkez',w:'Sol kanat',c:'Stoper',d:'Sol bek',e:'Yardımcı',f:'Stoper',g:'Rakip 8'};
const hadj=[
 set('Çizgiden içeri, bek dışarı','Hadj Moussa içeri döndüğünde sağ bekin dış koşusu ikinci savunmacıya iki ayrı karar sunar.',
 wg0,[{p:[65,57],b:[59,65],t:[62,41],d:[66,57],e:[62,49]},
 {p:[70,52],b:[70,64],d:[70,56],e:[67,49],s:[80,34]},
 {p:[74,48],b:[79,63],s:[84,35],d:[73,54],e:[70,48]}],
 ['t','p','p','b'],['On numara sağ kanadı çizgide bulur.','Bek dış koridorda bindirirken kanat içeri taşır.','Yardımcı içeri kapanırsa dış pas belirir.','Bek çizgiden ilerler; santrfor ön direği zorlar.']),
 set('İç koridoru boşalt, bire biri koru','On numara içeri değil geriye destek verir. Hadj Moussa ilk savunmacıyla bire bir kalıp iç koridora yönelir.',
 {...wg0,t:[49,39],b:[46,62],d:[65,58],e:[59,42]},
 [{p:[65,59],t:[51,39],b:[49,64],d:[66,58],e:[60,42]},
 {p:[70,55],d:[69,58],e:[62,43],s:[80,34]},
 {p:[77,49],d:[73,55],e:[67,43],s:[84,34],t:[57,40]}],
 ['t','p','p','p'],['İç koridor boş bırakılır, sağ çizgide bire bir hazırlanır.','Kanat ilk dokunuşta savunmacının yaklaşma yönünü okur.','İçeri taşıma şut ve son pas ihtimalini aynı anda açar.','Santrfor stoperi tutarken kanat ceza alanı çevresine girer.']),
 set('Uzak taraftan hızlı aktarım','Top sol taraftayken Hadj Moussa sağ çizgide genişliği korur; yön değiştiğinde ilk savunmacı yetişmeden hücum başlar.',
 {...wg0,p:[64,61],w:[45,9],m:[41,34],t:[54,39],d:[68,58],e:[61,48]},
 [{w:[51,10],m:[44,33],p:[68,61],d:[70,57],e:[63,47]},
 {p:[73,59],b:[60,63],t:[63,41],d:[72,56],e:[65,46]},
 {p:[79,54],b:[72,64],s:[85,34],d:[77,57],e:[72,45]}],
 ['w','m','p','p'],['Sol taraftaki dolaşım rakibin blok kaymasını başlatır.','Merkez yön değiştirirken Hadj Moussa genişliğini korur.','Kanat topu çizgide alır; bek gecikmeli destek verir.','İlk rakip geçilirse santrfora servis açısı oluşur.'])
];
const cbRoles={p:'Seçili stoper',l:'Dış stoper',c:'Partner',m:'Altı numara',t:'On numara',w:'Sol kanat',a:'Sol bek',b:'Sağ bek',d:'Forvet',e:'Rakip 8',f:'Koşucu'};
function cbSets(name,type){
 const base={p:[23,31],c:[22,47],m:[36,35],t:[54,34],w:[60,9],a:[34,10],b:[35,62],d:[32,32],e:[45,36],f:[35,49]};
 const defs={
  r:[['İlk top, ikinci top','Rrahmani ilk teması alırken partneri derinliği, altı numara ikinci topu korur.','p',[27,32],[31,32]],
     ['Merkezden güvenli çıkış','İlk baskı yönü kapalıysa Rrahmani merkez bağlantısını bekler; bek genişliği açar.','m',[25,32],[28,34]],
     ['Bek yükselirken denge','Bek ilerlediğinde stoper, kayıp halinde merkezi koruyarak pas yönünü değiştirir.','b',[25,33],[27,36]]],
  m:[['Merkezi tut, dışarı aç','Milenković merkez güvenliğini korurken dış stoper veya bek üzerinden çıkış aranır.','b',[24,32],[26,34]],
     ['İkinci top, merkez bağlantısı','İlk topa çıkışın ardından merkez oyuncusu seken topu alır; stoper tekrar konumlanır.','m',[28,32],[26,34]],
     ['Üçlüden orta sahaya','Üçlü savunmanın merkezinden pas açısı açılır; dış stoper yükselirken merkez sabit kalır.','t',[27,32],[29,34]]],
  l:[['Sol ayakla iç koridor','Pereira sol iç koridora açılarak bek ve merkez arasında iki pas hattı yaratır.','a',[25,20],[28,18]],
     ['Bekin arkasından çıkış','Sol bek yükselirken Pereira topu iç koridordan ileri bağlantıya taşır.','w',[27,23],[31,20]],
     ['Merkezden ters yön','Rakip sol tarafa kaydığında Pereira merkez bağlantısıyla oyunu uzak tarafa taşır.','b',[25,23],[28,26]]],
  o:[['Topla ilk hattı geç','Solet ilk rakibi top sürerek karşılar; rakip çıkarsa merkezdeki istasyonu bulur.','m',[35,30],[43,30]],
     ['Taşı, beki serbest bırak','Solet taşıyarak rakip sekizi kendine çeker, dış koridordaki bek açılır.','b',[34,35],[42,36]],
     ['Merkez kapalıysa devam','Merkez pası kapanınca Solet ikinci hatta kadar taşır, on numaranın hareketiyle karar verir.','t',[33,31],[44,32]]]
 };
 return defs[type].map(([title,idea,to,mid,end])=>{
  const first={...base,...(type==='m'?{l:[22,18],a:[36,8],b:[36,60]}:{}),p:type==='l'?[23,22]:base.p};
  const d1={p:mid,d:[mid[0]+5,mid[1]+1],m:[39,36],a:[42,10],b:[43,62],t:[56,34]};
  if(type==='m'){d1.a=[44,8];d1.b=[43,60];d1.l=[26,17]}
  const d2={p:end,d:[end[0]+4,end[1]+2],e:[46,35],m:[42,36],w:[68,10]};
  if(type==='m')d2.l=[30,16];
  const d3={p:[end[0]+2,end[1]],c:[25,47],f:[37,49],t:[61,34],b:[52,62]};
  const notes={
   r:['Rrahmani ilk baskının karşısında topu kontrol eder.','Partner derinliği tutarken altı numara yakın pas açısı açar.','Bek yükselir; Rrahmani topu koruyarak rakibin yönünü bekler.','Pas bağlantısı seçilir, merkez geçişe hazır kalır.'],
   m:['Milenković merkezde topu alır; forvetin koşu yönü izlenir.','Dış stoper açılırken merkez savunma güvenliği korunur.','Altı numara ikinci topa yaklaşır; pas açısı belirir.','Top dışarı ya da merkeze çıkar, stoper merkezde kalır.'],
   l:['Pereira sol tarafta topu alır.','Sol bek çizgiye yükselir, iç koridor bağlantısı ayrılır.','Pereira sol ayakla pas açısını genişletir.','Top seçilen hatta gider; arkasındaki alanı partner korur.'],
   o:['Solet topu alır ve ilk baskı yönünü görür.','Topla öne çıkar; rakip sekiz ona doğru yaklaşır.','Solet taşıyarak pas açısını değiştirir.','Seçenek açıldığında top merkeze veya beke aktarılır.']
  }[type];
  return set(title,idea,first,[d1,d2,d3],['p','p','p',to],notes)
 });
}
const db={
 kislyak:{focus:'Kislyak',roles:mid,sets:k,regionPrior:{counts:[189,452,155],source:'SportsBase · 1.567 dk · müdahalesiz pas alışları'}},
 boteli:{focus:'Boteli',roles:fw,sets:bot},
 hadj:{focus:'Hadj Moussa',roles:wing,sets:hadj},
 cb:{roles:cbRoles,players:{r:'Rrahmani',m:'Milenković',l:'Léo Pereira',o:'Solet'},setsByPlayer:{}}
};
for(const [k,n] of Object.entries(db.cb.players))db.cb.setsByPlayer[k]=cbSets(n,k);
root.HPAAttackData=db;
})(globalThis);
