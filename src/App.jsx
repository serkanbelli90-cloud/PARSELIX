import React, { useEffect, useState } from "react";
import "./style.css";

const API = "https://api.turkiyeapi.dev/v2";
const TYPES = ["Arsa", "Tarla", "Daire", "Villa", "Bina"];

export default function App() {
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [type, setType] = useState("Arsa");
  const [ada, setAda] = useState("");
  const [parcel, setParcel] = useState("");
  const [loading, setLoading] = useState(false);
  const [districtLoading, setDistrictLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState("search");
  const [records, setRecords] = useState(() => {
    try { return JSON.parse(localStorage.getItem("parselix_records") || "[]"); }
    catch { return []; }
  });

  useEffect(() => {
    fetch(`${API}/provinces?limit=100`)
      .then(r => {
        if (!r.ok) throw new Error("İl listesi alınamadı");
        return r.json();
      })
      .then(data => setProvinces(data.data || []))
      .catch(() => setMessage("İl listesi yüklenemedi. İnternet bağlantınızı kontrol edin."));
  }, []);

  useEffect(() => {
    if (!province) {
      setDistricts([]);
      setDistrict("");
      return;
    }
    let cancelled = false;
    setDistrictLoading(true);
    setDistrict("");
    fetch(`${API}/provinces/${province}/districts?limit=1000`)
      .then(r => {
        if (!r.ok) throw new Error("İlçe listesi alınamadı");
        return r.json();
      })
      .then(data => {
        if (!cancelled) setDistricts(data.data || []);
      })
      .catch(() => {
        if (!cancelled) setMessage("İlçe listesi alınamadı. Tekrar deneyin.");
      })
      .finally(() => {
        if (!cancelled) setDistrictLoading(false);
      });
    return () => { cancelled = true; };
  }, [province]);

  function saveRecord(item) {
    const next = [item, ...records];
    setRecords(next);
    localStorage.setItem("parselix_records", JSON.stringify(next));
  }

  function searchParcel(e) {
    e.preventDefault();
    if (!province || !district || !ada.trim() || !parcel.trim()) {
      setMessage("Lütfen il, ilçe, ada ve parsel bilgilerini tamamlayın.");
      return;
    }

    const p = provinces.find(x => String(x.id) === String(province));
    const d = districts.find(x => String(x.id) === String(district));
    const item = {
      id: Date.now(),
      type,
      province: p?.name || "",
      district: d?.name || "",
      ada: ada.trim(),
      parcel: parcel.trim(),
      date: new Date().toLocaleDateString("tr-TR")
    };

    saveRecord(item);
    setLoading(true);
    setMessage("Seçiminiz kaydedildi. TKGM resmî parsel sorgusu açılıyor.");

    // TKGM'nin herkese açık resmî sorgu ekranı.
    // Yetkisiz web servis çağrısı veya veri kazıma yapılmaz.
    window.open("https://parselsorgu.tkgm.gov.tr/", "_blank");

    setTimeout(() => {
      setLoading(false);
      setMessage(
        "Taşınmaz aramanız kaydedildi. Parsel alanı, nitelik ve konum bilgileri için TKGM ekranından doğrulama gerekir. PARSELIX'e otomatik resmî veri bağlantısı henüz tanımlı değil."
      );
    }, 800);
  }

  function removeRecord(id) {
    const next = records.filter(x => x.id !== id);
    setRecords(next);
    localStorage.setItem("parselix_records", JSON.stringify(next));
  }

  return (
    <main className="app">
      <header className="top">
        <div className="brand">
          <div className="logo">P</div>
          <div>
            <strong>PARSELIX</strong>
            <small>GAYRİMENKUL ZEKÂSI</small>
          </div>
        </div>
        <span className="free">ÜCRETSİZ</span>
      </header>

      <section className="hero">
        <div className="eyebrow">AKILLI GAYRİMENKUL PLATFORMU</div>
        <h1>Taşınmazını bul.<br/><em>Değerini öğren.</em></h1>
        <p>İlini, ilçeni ve ada parsel bilgilerini seç. Gerisini PARSELIX'e bırak.</p>
      </section>

      <nav className="tabs">
        <button className={tab === "search" ? "active" : ""} onClick={() => setTab("search")}>Yeni sorgu</button>
        <button className={tab === "records" ? "active" : ""} onClick={() => setTab("records")}>Sorgularım ({records.length})</button>
      </nav>

      {tab === "search" && (
        <form className="panel" onSubmit={searchParcel}>
          <h2>Taşınmaz bilgileri</h2>
          <p className="muted">Listeden konumunu seç, ada ve parsel numaranı gir.</p>

          <label>Gayrimenkul türü</label>
          <div className="types">
            {TYPES.map(t => (
              <button type="button" key={t}
                className={type === t ? "selected" : ""}
                onClick={() => setType(t)}>{t}</button>
            ))}
          </div>

          <label>İl seç</label>
          <select value={province} onChange={e => setProvince(e.target.value)}>
            <option value="">İl seçiniz</option>
            {provinces.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <label>İlçe seç</label>
          <select value={district} onChange={e => setDistrict(e.target.value)}
            disabled={!province || districtLoading}>
            <option value="">
              {!province ? "Önce il seçiniz" :
                districtLoading ? "İlçeler yükleniyor..." : "İlçe seçiniz"}
            </option>
            {districts.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <div className="two">
            <div>
              <label>Ada numarası</label>
              <input value={ada} onChange={e => setAda(e.target.value)}
                placeholder="Ada" inputMode="numeric"/>
            </div>
            <div>
              <label>Parsel numarası</label>
              <input value={parcel} onChange={e => setParcel(e.target.value)}
                placeholder="Parsel" inputMode="numeric"/>
            </div>
          </div>

          <button className="primary" type="submit" disabled={loading}>
            {loading ? "Açılıyor..." : "Taşınmazı sorgula →"}
          </button>

          {message && <div className="notice">{message}</div>}

          <div className="automatic">
            <div className="autoTitle">PARSELIX otomatik analiz hedefi</div>
            {[
              "Parsel alanı ve taşınmaz niteliği",
              "Harita konumu ve parsel sınırları",
              "İmar ve yapılaşma bilgileri",
              "Bölgedeki emsal ilan ve satış verileri",
              "Tahmini piyasa değeri ve satış senaryoları"
            ].map(x => <div className="autoRow" key={x}><span>◇</span>{x}</div>)}
            <p>Bu bilgiler, ilgili resmî ve ticari veri kaynaklarına yetkili erişim sağlandıkça otomatik doldurulacaktır.</p>
          </div>
        </form>
      )}

      {tab === "records" && (
        <section className="panel">
          <h2>Sorgularım</h2>
          {!records.length && <p className="muted">Henüz sorgu kaydınız yok.</p>}
          {records.map(r => (
            <article className="record" key={r.id}>
              <strong>{r.province} / {r.district}</strong>
              <p>{r.type} · Ada {r.ada} · Parsel {r.parcel}</p>
              <small>{r.date}</small>
              <button className="secondary danger" onClick={() => removeRecord(r.id)}>Kaydı sil</button>
            </article>
          ))}
        </section>
      )}

      <section className="panel sources">
        <h2>Resmî kaynaklar</h2>
        <a href="https://parselsorgu.tkgm.gov.tr/" target="_blank" rel="noreferrer">TKGM Parsel Sorgu ↗</a>
        <a href="https://e-plan.gov.tr/" target="_blank" rel="noreferrer">e-Plan İmar Sistemi ↗</a>
      </section>

      <footer>PARSELIX · Gayrimenkul Zekâsı<br/>Ücretsiz · Reklamsız</footer>
    </main>
  );
}
