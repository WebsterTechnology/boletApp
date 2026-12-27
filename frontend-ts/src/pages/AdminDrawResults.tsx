import {useEffect, useRef, useState, type FormEvent} from "react";
import {Link} from "react-router-dom";
import {drawLocations,easternDate,isDrawLocation,validDrawInput,publishDrawResult,updateDrawResult,deleteDrawResult,listDrawResults,displayDrawDate,displayDrawTime,type DrawInput,type DrawResult} from "../api/drawResults";
import DrawNumbers from "../components/DrawNumbers";
import styles from "./DrawResults.module.css";

const emptyForm=():DrawInput=>({location:"New York",drawDate:easternDate(),drawTime:"",firstLo:"",secondLo:"",thirdLo:"",receiptStart:null});
export default function AdminDrawResults(){
  const [form,setForm]=useState<DrawInput>(emptyForm);
  const [review,setReview]=useState<DrawInput|null>(null);
  const [editingId,setEditingId]=useState<number|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [saved,setSaved]=useState<{row:DrawResult;edited:boolean}|null>(null);
  const [history,setHistory]=useState<DrawResult[]>([]);
  const [historyBusy,setHistoryBusy]=useState(true);
  const [historyError,setHistoryError]=useState("");
  const [hasMore,setHasMore]=useState(false);
  const [refresh,setRefresh]=useState(0);
  const [deleting,setDeleting]=useState<DrawResult|null>(null);
  const [deletionNotice,setDeletionNotice]=useState("");
  const request=useRef<AbortController|null>(null);
  const mutation=useRef(false);
  const valid=validDrawInput(form);

  async function loadHistory(offset:number,replace:boolean){
    request.current?.abort();
    const controller=new AbortController();request.current=controller;
    setHistoryBusy(true);setHistoryError("");
    try{
      const data=await listDrawResults(form.location,offset,controller.signal);
      if(controller.signal.aborted)return;
      setHistory(previous=>replace?data.items:[...previous,...data.items.filter(row=>!previous.some(existing=>existing.id===row.id))]);
      setHasMore(data.hasMore);
    }catch(err){if(!controller.signal.aborted)setHistoryError(err instanceof Error?err.message:"Rezilta yo pa disponib.");}
    finally{if(request.current===controller){request.current=null;setHistoryBusy(false);}}
  }
  useEffect(()=>{
    setHistory([]);setHasMore(false);setDeleting(null);void loadHistory(0,true);
    return ()=>request.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[form.location,refresh]);

  function update<K extends keyof DrawInput>(key:K,value:DrawInput[K]){
    setForm(previous=>({...previous,[key]:value}));setReview(null);setError("");setSaved(null);
  }
  function resetForm(){
    setEditingId(null);setReview(null);setError("");
    setForm(previous=>({...emptyForm(),location:previous.location,drawDate:previous.drawDate}));
  }
  function edit(row:DrawResult){
    const {location,drawDate,drawTime,firstLo,secondLo,thirdLo,receiptStart}=row;
    setForm({location,drawDate,drawTime,firstLo,secondLo,thirdLo,receiptStart:receiptStart??null});
    setEditingId(row.id);setReview(null);setError("");setSaved(null);setDeleting(null);setDeletionNotice("");
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function prepare(event:FormEvent){
    event.preventDefault();setError("");setSaved(null);
    if(!valid){setError("Verifye tout chan yo anvan ou kontinye.");return;}
    setReview({...form});
  }
  async function publish(){
    if(!review||mutation.current)return;
    mutation.current=true;setBusy(true);setError("");
    const edited=editingId!==null;
    try{
      const row=edited?await updateDrawResult(editingId!,review):await publishDrawResult(review);
      setSaved({row,edited});setReview(null);setEditingId(null);
      setForm(previous=>({...previous,firstLo:"",secondLo:"",thirdLo:"",receiptStart:null}));
      setRefresh(n=>n+1);
    }catch(err){setError(err instanceof Error?err.message:"Rezilta a pa pibliye. Eseye ankò.");}
    finally{mutation.current=false;setBusy(false);}
  }
  async function confirmDelete(){
    if(!deleting||mutation.current)return;
    mutation.current=true;setBusy(true);setHistoryError("");
    try{
      await deleteDrawResult(deleting.id);
      if(editingId===deleting.id)resetForm();
      if(saved?.row.id===deleting.id)setSaved(null);
      setDeleting(null);setDeletionNotice("Rezilta a efase nan lis piblik la.");
      setRefresh(n=>n+1);
    }catch(err){setHistoryError(err instanceof Error?err.message:"Rezilta a pa efase.");}
    finally{mutation.current=false;setBusy(false);}
  }
  return <main className={styles.page}>
    <div className={styles.content}>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Admin · Rezilta Bòlèt</p>
        <h1>{editingId===null?"Ajoute rezilta":"Modifye rezilta"}</h1>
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
        <div className={styles.receiptWindow}>
          <label>Fich ki konsène tiraj la <span>Dat ak lè kòmansman (ET)</span>
            <input type="datetime-local" value={form.receiptStart??""} disabled={busy}
              onChange={e=>update("receiptStart",e.target.value||null)}/>
          </label>
          <p>Fich ki fèt depi dat/lè sa a jouk avan lè tiraj la ap ka montre gain Bòlèt yo. Kite li vid si peryòd la poko verifye.</p>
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
        {saved&&<p className={styles.success} role="status">{saved.edited?"Rezilta a modifye avèk siksè pou ":"Rezilta a pibliye avèk siksè pou "}{saved.row.location}. <Link to={"/rezilta?location="+encodeURIComponent(saved.row.location)}>Gade rezilta a →</Link></p>}
        {!review&&<button className={styles.primary} type="submit" disabled={!valid||busy}>Verifye rezilta a</button>}
        {review&&<div className={styles.review} role="group" aria-label="Konfime rezilta">
          <p>Èske twa Lò yo ak dat/lè tiraj la kòrèk? Yon fwa {editingId===null?"pibliye":"modifye"}, kliyan yo ap wè rezilta sa a.</p>
          {review.receiptStart?<p>Peryòd fich: {review.receiptStart.replace("T"," ")} → {review.drawDate} {review.drawTime} (ET).</p>:<p>Pa gen peryòd fich konfime; rezilta a ap parèt sèlman nan Rezilta Bòlèt.</p>}
          <button type="button" className={styles.primary} disabled={busy} onClick={()=>void publish()}>{busy?"Ap anrejistre…":editingId===null?"Pibliye rezilta":"Mete ajou rezilta"}</button>
          <button type="button" className={styles.refresh} disabled={busy} onClick={()=>setReview(null)}>Retounen</button>
        </div>}
        {editingId!==null&&<button type="button" className={styles.refresh} disabled={busy} onClick={resetForm}>Anile modifikasyon</button>}
      </form>
      <section className={styles.adminHistory} aria-label="Rezilta ki deja pibliye">
        <div className={styles.historyHeader}><h2>Rezilta ki deja pibliye</h2><button type="button" className={styles.refresh} disabled={historyBusy||busy} onClick={()=>setRefresh(n=>n+1)}>↻ Rafrechi</button></div>
        <p className={styles.timeZone}>{form.location} · Lè New York (ET)</p>
        <div className={styles.locations} role="group" aria-label="Filtre rezilta pa kote">
          {drawLocations.map(item=><button type="button" key={item} aria-pressed={form.location===item} disabled={busy} onClick={()=>{resetForm();update("location",item);}}>{item}</button>)}
        </div>
        {historyError&&<p role="alert" className={styles.error}>{historyError}</p>}
        {deletionNotice&&<p role="status" className={styles.success}>{deletionNotice}</p>}
        {historyBusy&&!history.length&&<p role="status" className={styles.empty}>Ap chaje rezilta yo…</p>}
        {!historyBusy&&!historyError&&!history.length&&<p className={styles.empty}>Pa gen rezilta pibliye pou kote sa a.</p>}
        {history.map(row=><article className={styles.adminResult} key={row.id}>
          <p className={styles.adminResultDate}>{displayDrawDate(row.drawDate)} · {displayDrawTime(row.drawTime)}</p>
          <div className={styles.previewBalls}><DrawNumbers firstLo={row.firstLo} secondLo={row.secondLo} thirdLo={row.thirdLo}/></div>
          {row.receiptStart&&<p className={styles.timeZone}>Fich depi {row.receiptStart.replace("T"," ")} (ET)</p>}
          <div className={styles.adminResultActions}>
            <button type="button" className={styles.refresh} disabled={busy} onClick={()=>edit(row)}>Modifye</button>
            <button type="button" className={styles.danger} disabled={busy} onClick={()=>{setDeleting(row);setDeletionNotice("");setHistoryError("");}}>Efase</button>
          </div>
          {deleting?.id===row.id&&<div className={styles.review} role="group" aria-label="Konfime efase rezilta">
            <p>Èske ou sèten ou vle retire rezilta {row.location} sa a nan lis piblik la?</p>
            <button type="button" className={styles.danger} disabled={busy} onClick={()=>void confirmDelete()}>{busy?"Ap efase…":"Wi, efase rezilta a"}</button>
            <button type="button" className={styles.refresh} disabled={busy} onClick={()=>setDeleting(null)}>Anile</button>
          </div>}
        </article>)}
        {hasMore&&<button type="button" className={styles.loadMore} disabled={historyBusy||busy} onClick={()=>void loadHistory(history.length,false)}>Gade plis rezilta</button>}
      </section>
    </div>
  </main>;
}
