import React, { useMemo, useState } from "react";
import "./style.css";

const TYPES = ["Arsa", "Tarla", "Daire", "Villa", "Bina"];
const money = n => new Intl.NumberFormat("tr-TR", {
  style: "currency", currency: "TRY", maximumFractionDigits: 0
}).format(n || 0);

const initial = {
  type: "Arsa", city: "", district: "", neighborhood: "",
  ada: "", parcel: "", area: "", zoning: "", notes: "",
  comps: "", rooms: "", age: "", floor: ""
};

export default function App() {
  const [form, setForm] = useState(initial);
  const [portfolio, setPortfolio] = useState(() => {
    try { return JSON.parse(localStorage.getItem("parselix_portfolio") || "[]"); }
    catch { return []; }
  });
  const [result, setResult] = useState(null);
  const [tab, setTab] = useState("analysis");

  const update = (key, value) => setForm(p => ({ ...p, [key]: value }));

  const comparablePrices = useMemo(() =>
    form.comps.split(/[,\s;]+/)
      .map(x => Number(x.replace(/\./g, "").replace(",", ".")))
      .filter(x => Number.isFinite(x) && x > 0),
    [form.comps]
  );

  function analyze(e) {
    e.preventDefault();
    const area = Number(form.area);
    if (!form.city || !form.district || !area || area <= 0) {
      alert("Lütfen il, ilçe ve geçerli alan bilgilerini gir.");
      return;
    }
    if (comparablePrices.length === 0) {
      alert("Henüz emsal m² fiyatı girmedin. Bölgedeki benzer ilanları araştırıp m² fiyatlarını virgülle ayırarak gir.");
      return;
    }
    const sorted = [...comparablePrices].sort((a,b) => a-b);
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 ? sorted[mid] : (sorted[mid-1] + sorted[mid]) / 2;
    const base = median * area;
    const confidence = sorted.length >= 6 ? "Orta" : sorted.length >= 3 ? "Düşük-Orta" : "Düşük";
    const output = {
      ...form, area, median, base,
      quick: base * 0.92,
      normal: base,
      patient: base * 1.08,
      count: sorted.length,
      confidence,
      date: new Date().toLocaleDateString("tr-TR")
    };
    setResult(output);
    setTab("result");
  }

  function save() {
    if (!result) return;
    const next = [{ ...result, id: Date.now() }, ...portfolio];
    setPortfolio(next);
    localStorage.setItem("parselix_portfolio", JSON.stringify(next));
    alert("Değerleme portföyüne kaydedildi.");
  }

  function remove(id) {
    const next = portfolio.filter(x => x.id !== id);
    setPortfolio(next);
    localStorage.setItem("parselix_portfolio", JSON.stringify(next));
  }

  function officialParcel() {
    window.open("https://parselsorgu.tkgm.gov.tr/", "_blank");
  }

  function mapSearch(item = form) {
    const q = encodeURIComponent([
      item.neighborhood, item.district, item.city
    ].filter(Boolean).join(", "));
    if (!q) return alert("Önce konum bilgilerini gir.");
    window.open("https://www.openstreetmap.org/search?query=" + q, "_blank");
  }

  function listingSearch() {
    const q = encodeURIComponent([form.type, form.neighborhood, form.district, form.city].filter(Boolean).join(" "));
    window.open("https://www.google.com/search?q=" + q + "+satılık+gayrimenkul+ilanları", "_blank");
  }

  function pdf() {
    if (!result) return;
    window.print();
  }

  return (
    <main className="app">
      <header className="top">
        <div className="brand">
          <div className="logo">P<span>◆</span></div>
          <div><strong>PARSELIX</strong><small>GAYRİMENKUL ZEKÂSI</small></div>
        </div>
        <span className="free">ÜCRETSİZ</span>
      </header>

      <section className="hero">
        <div className="eyebrow">AKILLI GAYRİMENKUL ANALİZİ</div>
        <h1>Gayrimenkulünün <em>gerçek değerini</em> keşfet.</h1>
        <p>Konumunu, emsal fiyatları ve taşınmaz özelliklerini analiz et.</p>
      </section>

      <nav className="tabs">
        <button className={tab==="analysis"?"active":""} onClick={()=>setTab("analysis")}>Yeni analiz</button>
        <button className={tab==="result"?"active":""} onClick={()=>setTab("result")} disabled={!result}>Sonuç</button>
        <button className={tab==="portfolio"?"active":""} onClick={()=>setTab("portfolio")}>Portföy ({portfolio.length})</button>
      </nav>

      {tab === "analysis" && <form className="panel" onSubmit={analyze}>
        <h2>Yeni değerleme</h2>
        <p className="muted">Gayrimenkul bilgilerini girerek başla.</p>

        <label>Gayrimenkul türü</label>
        <div className="types">
          {TYPES.map(t=><button type="button" key={t} className={form.type===t?"selected":""} onClick={()=>update("type",t)}>{t}</button>)}
        </div>

        <div className="field"><label>İl</label><input value={form.city} onChange={e=>update("city",e.target.value)} placeholder="Örn. İzmir" required /></div>
        <div className="field"><label>İlçe</label><input value={form.district} onChange={e=>update("district",e.target.value)} placeholder="Örn. Karabağlar" required /></div>
        <div className="field"><label>Mahalle / Köy</label><input value={form.neighborhood} onChange={e=>update("neighborhood",e.target.value)} placeholder="Mahalle veya köy adı" /></div>

        <div className="two">
          <div className="field"><label>Ada</label><input value={form.ada} onChange={e=>update("ada",e.target.value)} placeholder="Ada no" /></div>
          <div className="field"><label>Parsel</label><input value={form.parcel} onChange={e=>update("parcel",e.target.value)} placeholder="Parsel no" /></div>
        </div>
        <div className="field"><label>Alan (m²)</label><input type="number" min="1" value={form.area} onChange={e=>update("area",e.target.value)} placeholder="Örn. 500" required /></div>
        <div className="field"><label>İmar / kullanım durumu</label><input value={form.zoning} onChange={e=>update("zoning",e.target.value)} placeholder="Örn. Konut imarlı, tarla, bilinmiyor" /></div>

        {(form.type==="Daire" || form.type==="Villa" || form.type==="Bina") && <div className="two">
          <div className="field"><label>Oda sayısı</label><input value={form.rooms} onChange={e=>update("rooms",e.target.value)} placeholder="3+1" /></div>
          <div className="field"><label>Bina yaşı</label><input value={form.age} onChange={e=>update("age",e.target.value)} placeholder="Örn. 10" /></div>
        </div>}
        {(form.type==="Daire" || form.type==="Villa") && <div className="field"><label>Bulunduğu kat</label><input value={form.floor} onChange={e=>update("floor",e.target.value)} placeholder="Örn. 2" /></div>}

        <div className="field">
          <label>Emsal m² fiyatları (TL)</label>
          <textarea value={form.comps} onChange={e=>update("comps",e.target.value)} placeholder="Örn. 12500, 13200, 11800, 14000" rows="3" />
          <small>Benzer taşınmazların ilan fiyatlarından m² değerlerini gir. Birden fazla değeri virgülle ayır.</small>
        </div>
        <div className="field"><label>Ek notlar</label><textarea value={form.notes} onChange={e=>update("notes",e.target.value)} placeholder="Yola cephe, manzara, altyapı, hisseli tapu vb." rows="2" /></div>

        <button className="primary" type="submit">Gayrimenkulü analiz et →</button>
        <div className="buttonrow">
          <button type="button" className="secondary" onClick={officialParcel}>Resmî parsel sorgula ↗</button>
          <button type="button" className="secondary" onClick={()=>mapSearch()}>Haritada ara ↗</button>
        </div>
        <button type="button" className="secondary full" onClick={listingSearch}>Bölgedeki emsal ilanları araştır ↗</button>
      </form>}

      {tab === "result" && result && <section className="panel report" id="report">
        <div className="eyebrow">DEĞERLEME RAPORU · {result.date}</div>
        <h2>{result.city} / {result.district}</h2>
        <p className="muted">{result.neighborhood} · {result.type} · {result.area.toLocaleString("tr-TR")} m²</p>
        <div className="estimate">
          <small>EMSAL MEDYAN m² FİYATI</small>
          <strong>{money(result.median)}</strong>
          <small>{result.count} adet kullanıcı tarafından girilmiş emsal fiyat</small>
        </div>
        <h3>Satış fiyatı senaryoları</h3>
        <div className="price"><span>Hızlı satış</span><strong>{money(result.quick)}</strong></div>
        <div className="price featured"><span>Normal satış</span><strong>{money(result.normal)}</strong></div>
        <div className="price"><span>Bekleyerek satış</span><strong>{money(result.patient)}</strong></div>
        <p className="muted">Bu senaryolar, girilen emsal medyanına uygulanan yaklaşık %8 düşük / %8 yüksek fiyat varsayımlarıdır; gerçekleşmiş satış verisi değildir.</p>
        <div className="notice"><strong>Veri güven seviyesi: {result.confidence}</strong><br/>Hesaplama yalnızca senin girdiğin emsal m² fiyatlarının medyanına dayanır. İlanların doğruluğu bağımsız olarak teyit edilmemiştir.</div>
        <h3>Taşınmaz bilgileri</h3>
        <p>Ada: {result.ada || "Belirtilmedi"} · Parsel: {result.parcel || "Belirtilmedi"}</p>
        <p>İmar: {result.zoning || "Belirtilmedi"}</p>
        <p>Notlar: {result.notes || "Yok"}</p>
        <div className="buttonrow">
          <button className="primary" onClick={save}>Portföye kaydet</button>
          <button className="secondary" onClick={pdf}>PDF / Yazdır</button>
        </div>
        <button className="secondary full" onClick={()=>mapSearch(result)}>Haritada görüntüle ↗</button>
      </section>}

      {tab === "portfolio" && <section className="panel">
        <h2>Kayıtlı portföy</h2>
        {portfolio.length===0 ? <p className="muted">Henüz kayıtlı değerleme yok. İlk analizini yapıp portföyüne kaydedebilirsin.</p> :
          portfolio.map(item=><article className="saved" key={item.id}>
            <strong>{item.city} / {item.district}</strong>
            <p>{item.type} · {item.area} m² · {item.date}</p>
            <b>{money(item.normal)}</b>
            <div className="buttonrow">
              <button className="secondary" onClick={()=>{setResult(item);setTab("result");}}>Raporu aç</button>
              <button className="secondary danger" onClick={()=>remove(item.id)}>Sil</button>
            </div>
          </article>)}
      </section>}

      <section className="panel links">
        <h2>Resmî ve araştırma kaynakları</h2>
        <a href="https://parselsorgu.tkgm.gov.tr/" target="_blank" rel="noreferrer">TKGM Parsel Sorgu ↗</a>
        <a href="https://e-plan.gov.tr/" target="_blank" rel="noreferrer">e-Plan imar planları ↗</a>
        <a href="https://www.openstreetmap.org/" target="_blank" rel="noreferrer">OpenStreetMap ↗</a>
        <p className="muted">Kaynak bağlantıları dış hizmetleri açar. Bu sürümde resmî kayıtlar otomatik çekilmez.</p>
      </section>

      <footer>PARSELIX · Gayrimenkul Zekâsı<br/>Ücretsiz · Reklamsız</footer>
    </main>
  );
}
