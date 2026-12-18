import React, { useState } from "react";
import "./style.css";

const TYPES = ["Arsa", "Tarla", "Daire", "Villa", "Bina"];
const money = n => new Intl.NumberFormat("tr-TR", {
  style: "currency", currency: "TRY", maximumFractionDigits: 0
}).format(n || 0);

const empty = {
  type: "Arsa", address: "", city: "", district: "",
  neighborhood: "", ada: "", parcel: "", area: "",
  zoning: "", comps: "", rooms: "", age: "", floor: "",
  lat: "", lon: ""
};

export default function App() {
  const [form, setForm] = useState(empty);
  const [portfolio, setPortfolio] = useState(() => {
    try { return JSON.parse(localStorage.getItem("parselix_portfolio") || "[]"); }
    catch { return []; }
  });
  const [result, setResult] = useState(null);
  const [tab, setTab] = useState("analysis");
  const [mode, setMode] = useState("address");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const update = (key, value) =>
    setForm(old => ({ ...old, [key]: value }));

  async function findAddress(e) {
    e?.preventDefault();
    if (!form.address.trim()) {
      setMessage("Lütfen adres gir.");
      return;
    }
    setLoading(true);
    setMessage("Adres aranıyor...");
    try {
      const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&q=" +
        encodeURIComponent(form.address + ", Türkiye");
      const response = await fetch(url, {
        headers: { "Accept": "application/json" }
      });
      if (!response.ok) throw new Error("Adres servisine ulaşılamadı.");
      const data = await response.json();
      if (!data.length) {
        setMessage("Adres bulunamadı. Daha açık bir adres deneyin.");
        return;
      }
      const p = data[0];
      const a = p.address || {};
      const city = a.province || a.state || a.city || a.town || a.county || "";
      const district = a.city_district || a.district || a.town || a.city || a.county || "";
      const neighborhood = a.neighbourhood || a.suburb || a.village || a.quarter || "";
      setForm(old => ({
        ...old,
        city,
        district,
        neighborhood,
        lat: p.lat || "",
        lon: p.lon || "",
        address: p.display_name || old.address
      }));
      setMessage("Konum bulundu. Harita konumu ve adres bilgileri dolduruldu. Parsel ve imar bilgileri resmî kaynaktan ayrıca doğrulanmalıdır.");
    } catch (err) {
      setMessage(err.message || "Adres aranırken hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  function openParcel() {
    window.open("https://parselsorgu.tkgm.gov.tr/", "_blank");
    setMessage("TKGM resmî parsel sorgusu açıldı. Parsel bilgilerini buradan kontrol edebilirsiniz.");
  }

  function openMap() {
    if (!form.lat || !form.lon) {
      setMessage("Önce adres araması yaparak konumu bulun.");
      return;
    }
    window.open(
      `https://www.openstreetmap.org/?mlat=${encodeURIComponent(form.lat)}&mlon=${encodeURIComponent(form.lon)}#map=17/${encodeURIComponent(form.lat)}/${encodeURIComponent(form.lon)}`,
      "_blank"
    );
  }

  function analyze(e) {
    e.preventDefault();
    const area = Number(form.area);
    const prices = form.comps.split(/[;,]+/)
      .map(x => Number(x.trim().replace(/\s/g, "").replace(/\./g, "").replace(",", ".")))
      .filter(x => Number.isFinite(x) && x > 0);

    if (!form.city || !form.district) {
      setMessage("Önce adres araması yapın veya il ve ilçe bilgilerini girin.");
      return;
    }
    if (!area || area <= 0) {
      setMessage("Alan bilgisini m² olarak girmeniz gerekiyor.");
      return;
    }
    if (!prices.length) {
      setMessage("Henüz doğrulanmış emsal veri bağlantısı yok. Analiz için karşılaştırma m² fiyatlarını girmeniz gerekiyor.");
      return;
    }

    const sorted = [...prices].sort((a,b) => a-b);
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2;
    const base = median * area;

    const output = {
      ...form, area, median, base,
      quick: base * 0.92,
      normal: base,
      patient: base * 1.08,
      count: sorted.length,
      confidence: sorted.length >= 6 ? "Orta" : sorted.length >= 3 ? "Düşük-Orta" : "Düşük",
      date: new Date().toLocaleDateString("tr-TR")
    };
    setResult(output);
    setTab("result");
    setMessage("");
  }

  function save() {
    if (!result) return;
    const next = [{ ...result, id: Date.now() }, ...portfolio];
    setPortfolio(next);
    localStorage.setItem("parselix_portfolio", JSON.stringify(next));
    setMessage("Değerleme portföye kaydedildi.");
  }

  function remove(id) {
    const next = portfolio.filter(x => x.id !== id);
    setPortfolio(next);
    localStorage.setItem("parselix_portfolio", JSON.stringify(next));
  }

  function pdf() {
    if (result) window.print();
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
        <h1>Taşınmazını bul. <em>Değerini öğren.</em></h1>
        <p>Adresini veya parsel bilgilerini gir. Konum bilgilerini otomatik bulalım.</p>
      </section>

      <nav className="tabs">
        <button className={tab === "analysis" ? "active" : ""} onClick={() => setTab("analysis")}>Yeni arama</button>
        <button className={tab === "result" ? "active" : ""} onClick={() => setTab("result")} disabled={!result}>Sonuç</button>
        <button className={tab === "portfolio" ? "active" : ""} onClick={() => setTab("portfolio")}>Portföy ({portfolio.length})</button>
      </nav>

      {tab === "analysis" && (
        <form className="panel" onSubmit={analyze}>
          <h2>Taşınmazını bul</h2>
          <p className="muted">Önce adres veya parsel bilgisiyle arama yap.</p>

          <div className="types">
            {TYPES.map(t => (
              <button type="button" key={t}
                className={form.type === t ? "selected" : ""}
                onClick={() => update("type", t)}>{t}</button>
            ))}
          </div>

          <div className="searchModes">
            <button type="button" className={mode === "address" ? "selected" : ""}
              onClick={() => { setMode("address"); setMessage(""); }}>Adres ile bul</button>
            <button type="button" className={mode === "parcel" ? "selected" : ""}
              onClick={() => { setMode("parcel"); setMessage(""); }}>Ada / Parsel ile bul</button>
          </div>

          {mode === "address" ? (
            <>
              <div className="field">
                <label>Adres veya konum</label>
                <input value={form.address}
                  onChange={e => update("address", e.target.value)}
                  placeholder="Örn. İzmir Karabağlar, mahalle veya sokak" />
              </div>
              <button type="button" className="primary" onClick={findAddress} disabled={loading}>
                {loading ? "Aranıyor..." : "Adresi otomatik bul"}
              </button>
            </>
          ) : (
            <>
              <div className="field">
                <label>İl / İlçe / Mahalle</label>
                <input value={form.address}
                  onChange={e => update("address", e.target.value)}
                  placeholder="Örn. İzmir, Karabağlar, mahalle" />
              </div>
              <div className="two">
                <div className="field">
                  <label>Ada</label>
                  <input value={form.ada} onChange={e => update("ada", e.target.value)} placeholder="Ada no" />
                </div>
                <div className="field">
                  <label>Parsel</label>
                  <input value={form.parcel} onChange={e => update("parcel", e.target.value)} placeholder="Parsel no" />
                </div>
              </div>
              <button type="button" className="primary" onClick={openParcel}>Resmî parsel sorgusunu aç</button>
              <small className="hint">Ada ve parsel numarası tek başına yeterli olmayabilir. TKGM ekranında il, ilçe ve mahalle seçerek doğrulama yapın.</small>
            </>
          )}

          {message && <div className="notice">{message}</div>}

          <h3>Bulunan konum bilgileri</h3>
          <div className="autoInfo">
            <div><small>İl</small><strong>{form.city || "Henüz bulunmadı"}</strong></div>
            <div><small>İlçe</small><strong>{form.district || "Henüz bulunmadı"}</strong></div>
            <div><small>Mahalle / Köy</small><strong>{form.neighborhood || "Henüz bulunmadı"}</strong></div>
            <div><small>Koordinat</small><strong>{form.lat && form.lon ? `${Number(form.lat).toFixed(5)}, ${Number(form.lon).toFixed(5)}` : "Henüz bulunmadı"}</strong></div>
          </div>
          <button type="button" className="secondary full" onClick={openMap}>Haritada görüntüle</button>

          <h3>Değerleme için gerekli bilgiler</h3>
          <div className="field">
            <label>Alan (m²)</label>
            <input type="number" min="1" value={form.area}
              onChange={e => update("area", e.target.value)}
              placeholder="Resmî parsel alanı doğrulanınca girilecek" />
          </div>
          <div className="field">
            <label>İmar / kullanım durumu (varsa)</label>
            <input value={form.zoning} onChange={e => update("zoning", e.target.value)}
              placeholder="Resmî imar verisi henüz bağlı değil" />
          </div>
          {(form.type === "Daire" || form.type === "Villa" || form.type === "Bina") && (
            <div className="two">
              <div className="field"><label>Oda sayısı</label>
                <input value={form.rooms} onChange={e => update("rooms", e.target.value)} placeholder="3+1" /></div>
              <div className="field"><label>Bina yaşı</label>
                <input value={form.age} onChange={e => update("age", e.target.value)} placeholder="Yıl" /></div>
            </div>
          )}
          <div className="field">
            <label>Emsal m² fiyatları (TL)</label>
            <textarea value={form.comps} onChange={e => update("comps", e.target.value)}
              placeholder="Örn. 12500; 13200; 11800" rows="2" />
            <small>Otomatik ilan ve gerçekleşmiş satış verisi entegrasyonu henüz yapılmadı. Bu alana doğruladığınız emsal fiyatları girin.</small>
          </div>
          <button className="primary" type="submit">Değerleme hesapla →</button>
          <div className="notice">
            <strong>Veri şeffaflığı:</strong> Adres araması harita konumunu bulur; resmî tapu alanı, mülkiyet ve imar bilgisi anlamına gelmez. Bu bilgiler yalnızca yetkili veri bağlantısı sağlandığında otomatik doldurulacaktır.
          </div>
        </form>
      )}

      {tab === "result" && result && (
        <section className="panel report">
          <div className="eyebrow">DEĞERLEME RAPORU · {result.date}</div>
          <h2>{result.city} / {result.district}</h2>
          <p className="muted">{result.neighborhood} · {result.type} · {result.area.toLocaleString("tr-TR")} m²</p>
          <div className="estimate">
            <small>GİRİLEN EMSALLERİN MEDYAN m² FİYATI</small>
            <strong>{money(result.median)}</strong>
            <small>{result.count} emsal fiyat</small>
          </div>
          <h3>Satış fiyatı senaryoları</h3>
          <div className="price"><span>Hızlı satış</span><strong>{money(result.quick)}</strong></div>
          <div className="price featured"><span>Normal senaryo</span><strong>{money(result.normal)}</strong></div>
          <div className="price"><span>Bekleyerek satış</span><strong>{money(result.patient)}</strong></div>
          <p className="muted">Bunlar girilen emsal medyanına uygulanan varsayımsal oranlardır; gerçekleşmiş satış fiyatı veya resmî ekspertiz değildir.</p>
          <div className="notice">Veri güven seviyesi: {result.confidence}. Hesaplama girilen emsal fiyatlarına dayanır; ilanlar bağımsız doğrulanmamıştır.</div>
          <p>Ada: {result.ada || "Belirtilmedi"} · Parsel: {result.parcel || "Belirtilmedi"}</p>
          <p>İmar: {result.zoning || "Belirtilmedi"}</p>
          <div className="buttonrow">
            <button className="primary" onClick={save}>Portföye kaydet</button>
            <button className="secondary" onClick={pdf}>PDF / Yazdır</button>
          </div>
        </section>
      )}

      {tab === "portfolio" && (
        <section className="panel">
          <h2>Kayıtlı portföy</h2>
          {!portfolio.length ? <p className="muted">Henüz kayıtlı taşınmaz yok.</p> :
            portfolio.map(item => (
              <article className="saved" key={item.id}>
                <strong>{item.city} / {item.district}</strong>
                <p>{item.type} · {item.area} m² · {item.date}</p>
                <b>{money(item.normal)}</b>
                <div className="buttonrow">
                  <button className="secondary" onClick={() => { setResult(item); setTab("result"); }}>Raporu aç</button>
                  <button className="secondary danger" onClick={() => remove(item.id)}>Sil</button>
                </div>
              </article>
            ))}
        </section>
      )}

      <section className="panel links">
        <h2>Resmî kaynaklar</h2>
        <a href="https://parselsorgu.tkgm.gov.tr/" target="_blank" rel="noreferrer">TKGM Parsel Sorgu ↗</a>
        <a href="https://e-plan.gov.tr/" target="_blank" rel="noreferrer">e-Plan imar planları ↗</a>
        <a href="https://www.openstreetmap.org/" target="_blank" rel="noreferrer">OpenStreetMap ↗</a>
      </section>
      <footer>PARSELIX · Gayrimenkul Zekâsı<br/>Ücretsiz · Reklamsız</footer>
    </main>
  );
}
