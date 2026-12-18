import React, { useState } from 'react';

export default function App() {
  const [type, setType] = useState('Arsa');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [area, setArea] = useState('');
  const [block, setBlock] = useState('');
  const [parcel, setParcel] = useState('');

  return (
    <main className="app">
      <header>
        <div className="logo">P<span>◆</span></div>
        <div>
          <h1>PARSELIX</h1>
          <small>GAYRİMENKUL ZEKÂSI</small>
        </div>
        <div className="free">ÜCRETSİZ</div>
      </header>

      <section className="hero">
        <div className="eyebrow">AKILLI GAYRİMENKUL ANALİZİ</div>
        <h2>Gayrimenkulünün<br/><span>gerçek değerini</span> keşfet.</h2>
        <p>Konumunu gir, piyasa değerini ve satış potansiyelini analiz et.</p>
      </section>

      <section className="panel">
        <h3>Yeni değerleme</h3>
        <p className="muted">Gayrimenkul bilgilerini girerek başla.</p>

        <label>Gayrimenkul türü</label>
        <div className="types">
          {['Arsa','Tarla','Daire','Villa','Bina'].map(x =>
            <button key={x} className={type===x?'selected':''}
              onClick={()=>setType(x)}>{x}</button>
          )}
        </div>

        <label>İl</label>
        <input value={city} onChange={e=>setCity(e.target.value)} placeholder="Örn. İzmir"/>

        <label>İlçe / Mahalle</label>
        <input value={district} onChange={e=>setDistrict(e.target.value)} placeholder="Örn. Karabağlar"/>

        <div className="two">
          <div>
            <label>Ada</label>
            <input value={block} onChange={e=>setBlock(e.target.value)} placeholder="Ada no"/>
          </div>
          <div>
            <label>Parsel</label>
            <input value={parcel} onChange={e=>setParcel(e.target.value)} placeholder="Parsel no"/>
          </div>
        </div>

        <label>Alan (m²)</label>
        <input type="number" value={area} onChange={e=>setArea(e.target.value)} placeholder="Örn. 500"/>

        <button className="analyze" onClick={()=>{
          if(!city || !district) return alert('İl ve ilçe bilgilerini girin.');
          alert('Gayrimenkul bilgileri alındı. Analiz motoru sonraki geliştirme aşamasında bağlanacak.');
        }}>Gayrimenkulü analiz et →</button>
      </section>

      <section className="features">
        <h3>PARSELIX ile neler yapabilirsin?</h3>
        <div className="feature">⌖ <div><b>Konum analizi</b><small>Adres ve parsel bilgileri</small></div></div>
        <div className="feature">₺ <div><b>Akıllı değerleme</b><small>Piyasa fiyatı tahmini</small></div></div>
        <div className="feature">◷ <div><b>Satış potansiyeli</b><small>Hızlı, normal ve beklemeli satış</small></div></div>
        <div className="feature">▤ <div><b>PDF raporlama</b><small>Profesyonel değerleme raporu</small></div></div>
      </section>

      <footer>PARSELIX © 2026 · Gayrimenkul Zekâsı</footer>
    </main>
  );
}
