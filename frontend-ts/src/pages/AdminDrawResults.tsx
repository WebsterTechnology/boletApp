import {useState, type FormEvent} from "react";
import {Link} from "react-router-dom";
import {drawLocations,easternDate,isDrawLocation,validDrawInput,publishDrawResult,displayDrawDate,displayDrawTime,type DrawInput,type DrawResult} from "../api/drawResults";
import DrawNumbers from "../components/DrawNumbers";
import styles from "./DrawResults.module.css";

const emptyForm=():DrawInput=>({location:"New York",drawDate:easternDate(),drawTime:"",firstLo:"",secondLo:"",thirdLo:""});
export default function AdminDrawResults(){
  const [form,setForm]=useState<DrawInput>(emptyForm);
  const [review,setReview]=useState<DrawInput|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [saved,setSaved]=useState<DrawResult|null>(null);
  const valid=validDrawInput(form);
  function update<K extends keyof DrawInput>(key:K,value:DrawInput[K]){
    setForm(previous=>({...previous,[key]:value}));setReview(null);setError("");setSaved(null);
  }
  function prepare(event:FormEvent){
    event.preventDefault();setError("");setSaved(null);
    if(!valid){setError("Verifye tout chan yo anvan ou kontinye.");return;}
    setReview({...form});
  }
  async function publish(){
    if(!review||busy)return;
    setBusy(true);setError("");
    try{
      const result=await publishDrawResult(review);
      setSaved(result);setReview(null);
      setForm(previous=>({...previous,firstLo:"",secondLo:"",thirdLo:""}));
    }catch(err){setError(err instanceof Error?err.message:"Rezilta a pa pibliye. Eseye ankò.");}
    finally{setBusy(false);}
  }
  return <main className={styles.page}>
    <div className={styles.content}>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Admin · Rezilta Bòlèt</p>
        <h1>Ajoute rezilta</h1>
        <p>Antre rezilta tiraj verifye yo. Sa sèlman pibliye rezilta pou kliyan yo wè.</p>
      </header>
      <div className={styles.adminLinks}><Link to="/admin/dashboard">← Dashboard</Link><Link to={"/rezilta?location="+encodeURIComponent(form.location)}>Gade rezilta yo →</Link></div>
      <form className={styles.formCard} onSubmit={prepare}>
        <div className={styles.formGrid}>
          <label>Kote<select value={form.location} disabled={busy} onChange={e=>{if(isDrawLocation(e.target.value))update("location",e.target.value);}}>
            {drawLocations.map(item=><option key={item}>{item}</option>)}
          </select></label>
          <label>Dat tiraj<input type="date" required value={form.drawDate} max={easternDate()} disabled={busy} onChange={e=>update("drawDate",e.target.value)}/></label>
          <label>Lè tiraj (ET)<input type="time" required value={form.drawTime} disabled={busy} onChange={e=>update("drawTime",e.target.value)}/></label>
        </div>
        <div className={styles.formGrid}>
          <label>Premye Lò <span>3 chif (669 → 6 69)</span><input required type="text" inputMode="numeric" pattern="[0-9]{3}" maxLength={3} value={form.firstLo} disabled={busy} onChange={e=>update("firstLo",e.target.value.replace(/\D/g,"").slice(0,3))} placeholder="000"/></label>
          <label>Dezyèm Lò <span>2 chif</span><input required type="text" inputMode="numeric" pattern="[0-9]{2}" maxLength={2} value={form.secondLo} disabled={busy} onChange={e=>update("secondLo",e.target.value.replace(/\D/g,"").slice(0,2))} placeholder="00"/></label>
          <label>Twazyèm Lò <span>2 chif</span><input required type="text" inputMode="numeric" pattern="[0-9]{2}" maxLength={2} value={form.thirdLo} disabled={busy} onChange={e=>update("thirdLo",e.target.value.replace(/\D/g,"").slice(0,2))} placeholder="00"/></label>
        </div>
        {valid&&<div className={styles.preview}>
          <h2>Aperçu</h2><p>{form.location} · {displayDrawDate(form.drawDate)} · {displayDrawTime(form.drawTime)}</p>
          <div className={styles.previewBalls}><DrawNumbers firstLo={form.firstLo} secondLo={form.secondLo} thirdLo={form.thirdLo}/></div>
        </div>}
        {error&&<p className={styles.error} role="alert">{error}</p>}
        {saved&&<p className={styles.success} role="status">Rezilta a pibliye avèk siksè pou {saved.location}. <Link to={"/rezilta?location="+encodeURIComponent(saved.location)}>Gade rezilta a →</Link></p>}
        {!review&&<button className={styles.primary} type="submit" disabled={!valid||busy}>Verifye rezilta a</button>}
        {review&&<div className={styles.review} role="group" aria-label="Konfime rezilta">
          <p>Èske twa Lò yo ak dat/lè tiraj la kòrèk? Yon fwa pibliye, kliyan yo ap wè rezilta sa a.</p>
          <button type="button" className={styles.primary} disabled={busy} onClick={()=>void publish()}>{busy?"Ap pibliye…":"Pibliye rezilta"}</button>
          <button type="button" className={styles.refresh} disabled={busy} onClick={()=>setReview(null)}>Retounen</button>
        </div>}
      </form>
    </div>
  </main>;
}
