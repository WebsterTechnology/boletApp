import {useEffect, useRef, useState, type FormEvent} from "react";
import {Link} from "react-router-dom";
import {drawLocations,isDrawLocation,validDrawInput,publishDrawResult,updateDrawResult,deleteDrawResult,listDrawResults,displayDrawDate,displayDrawTime,type DrawInput,type DrawResult} from "../api/drawResults";
import DrawNumbers from "../components/DrawNumbers";
import {EASTERN,BRASILIA,zoneLabel,zoneShort,isDrawTimeZone,preferredDrawTimeZone,saveDrawTimeZone,todayInZone,convertDrawForm,type DrawTimeZone} from "../utils/drawTimeZone";
import styles from "./DrawResults.module.css";

const emptyForm=(zone:DrawTimeZone):DrawInput=>({location:"New York",drawDate:todayInZone(zone),drawTime:"",firstLo:"",secondLo:"",thirdLo:"",receiptStart:null});
export default function AdminDrawResults(){
  const [zone,setZone]=useState<DrawTimeZone>(preferredDrawTimeZone);
  const [form,setForm]=useState<DrawInput>(()=>emptyForm(zone));
  const [review,setReview]=useState<DrawInput|null>(null);
  const [historyOnly,setHistoryOnly]=useState(false);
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
  const canonical=convertDrawForm(form,zone,EASTERN);
  const valid=canonical!==null&&validDrawInput(canonical);
  const ready=valid&&(historyOnly||Boolean(canonical?.receiptStart));
  const [startDate,startTime]=(form.receiptStart||form.drawDate+"T").split("T");
  const localLabel=zoneShort(zone);
  function changeZone(next:DrawTimeZone){
    if(next===zone)return;
    const converted=convertDrawForm(form,zone,next);
    if(!converted){setError("Lè sa a pa klè nan nouvo zòn lè a. Verifye dat ak lè yo anvan ou chanje.");return;}
    setZone(next);saveDrawTimeZone(next);setForm(converted);setReview(null);setError("");setSaved(null);
  }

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
    setEditingId(null);setReview(null);setError("");setHistoryOnly(false);
    setForm(previous=>({...emptyForm(zone),location:previous.location,drawDate:previous.drawDate}));
  }
  function edit(row:DrawResult){
    const {location,drawDate,drawTime,firstLo,secondLo,thirdLo,receiptStart}=row;
    const original={location,drawDate,drawTime,firstLo,secondLo,thirdLo,receiptStart:receiptStart??null};
    const converted=convertDrawForm(original,EASTERN,zone);
    // An old ambiguous Eastern hour cannot be safely translated.
    // Keep it in ET and let the admin correct the original time explicitly.
    if(!converted){setZone(EASTERN);saveDrawTimeZone(EASTERN);}
    setForm(converted??original);
    setHistoryOnly(false);setEditingId(row.id);setReview(null);setError("");setSaved(null);setDeleting(null);setDeletionNotice("");
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function prepare(event:FormEvent){
    event.preventDefault();setError("");setSaved(null);
    if(!ready||!canonical){setError("Verifye tout chan yo, sitou dat ak lè kòmansman fich yo.");return;}
    setReview({...canonical});
  }
  async function publish(){
    if(!review||mutation.current)return;
    mutation.current=true;setBusy(true);setError("");
    const edited=editingId!==null;
    try{
      const row=edited?await updateDrawResult(editingId!,review):await publishDrawResult(review);
      if ((row.receiptStart??null)!==(review.receiptStart??null)) {
        setEditingId(row.id);setReview(null);setRefresh(n=>n+1);
        setError("Peryòd fich la pa anrejistre. Verifye li epi mete rezilta a ajou.");
        return;
      }
      setSaved({row,edited});setReview(null);setEditingId(null);setHistoryOnly(false);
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
        <div className={styles.receiptWindow}>
          <label>Zòn lè pou antre rezilta
            <select value={zone} disabled={busy} onChange={e=>{if(isDrawTimeZone(e.target.value))changeZone(e.target.value);}}>
              <option value={EASTERN}>New York (ET)</option>
              <option value={BRASILIA}>Brezil (Brasília)</option>
            </select>
          </label>
          <p>Antre dat ak lè nan zòn ou chwazi a. Sistèm nan ap konvèti yo otomatikman an lè New York (ET).</p>
        </div>
        <div className={styles.formGrid}>
          <label>Kote<select value={form.location} disabled={busy} onChange={e=>{if(isDrawLocation(e.target.value))update("location",e.target.value);}}>
            {drawLocations.map(item=><option key={item}>{item}</option>)}
          </select></label>
          <label>Dat tiraj<input type="date" required value={form.drawDate} max={todayInZone(zone)} disabled={busy} onChange={e=>update("drawDate",e.target.value)}/></label>
          <label>Lè tiraj ({localLabel})<input type="time" required value={form.drawTime} disabled={busy} onChange={e=>update("drawTime",e.target.value)}/></label>
        </div>
        <section className={styles.receiptWindow+" "+styles.requiredWindow} aria-label="Fich ki konsène tiraj la">
          <h2>Fich ki konsène tiraj la</h2>
          <p>Chwazi dat ak lè kòmansman peryòd fich la. Fich yo dwe fèt nan peryòd sa a, anvan tiraj la.</p>
          <div className={styles.windowFields}>
            <label>Dat kòmansman fich
              <input type="date" required={!historyOnly} value={startDate||""} disabled={busy||historyOnly}
                onChange={e=>update("receiptStart",e.target.value+"T"+(startTime||""))}/>
            </label>
            <label>Lè kòmansman fich ({localLabel})
              <input type="time" required={!historyOnly} value={startTime||""} disabled={busy||historyOnly}
                onChange={e=>update("receiptStart",(startDate||form.drawDate)+"T"+e.target.value)}/>
            </label>
          </div>
          {!historyOnly&&!startTime&&<p className={styles.windowWarning}>Obligatwa pou rezilta a parèt sou fich yo.</p>}
          <label className={styles.historyOnly}><input type="checkbox" checked={historyOnly} disabled={busy} onChange={e=>{
            setHistoryOnly(e.target.checked);setReview(null);setError("");setSaved(null);
            if(e.target.checked)setForm(previous=>({...previous,receiptStart:null}));
          }}/> Pibliye nan lis rezilta a sèlman (pa konekte ak fich)</label>
        </section>
        <div className={styles.formGrid}>
          <label>Premye Lò <span>3 chif (669 → 6 69)</span><input required type="text" inputMode="numeric" pattern="[0-9]{3}" maxLength={3} value={form.firstLo} disabled={busy} onChange={e=>update("firstLo",e.target.value.replace(/\D/g,"").slice(0,3))} placeholder="000"/></label>
          <label>Dezyèm Lò <span>2 chif</span><input required type="text" inputMode="numeric" pattern="[0-9]{2}" maxLength={2} value={form.secondLo} disabled={busy} onChange={e=>update("secondLo",e.target.value.replace(/\D/g,"").slice(0,2))} placeholder="00"/></label>
          <label>Twazyèm Lò <span>2 chif</span><input required type="text" inputMode="numeric" pattern="[0-9]{2}" maxLength={2} value={form.thirdLo} disabled={busy} onChange={e=>update("thirdLo",e.target.value.replace(/\D/g,"").slice(0,2))} placeholder="00"/></label>
        </div>
        {form.drawDate&&form.drawTime&&!canonical&&(!form.receiptStart||Boolean(startDate&&startTime))&&<p className={styles.error} role="alert">Dat oswa lè sa a pa valab nan zòn {zoneLabel(zone)}.</p>}
        {valid&&canonical&&<div className={styles.preview}>
          <h2>Aperçu</h2><p>{form.location} · {displayDrawDate(form.drawDate)} · {displayDrawTime(form.drawTime)} ({localLabel})</p>
          {zone!==EASTERN&&<p className={styles.conversion}>Lè New York (ET): {canonical.drawDate} · {canonical.drawTime}</p>}
          {zone!==EASTERN&&canonical.receiptStart&&<p className={styles.conversion}>Peryòd fich (ET): {canonical.receiptStart.replace("T"," ")} → {canonical.drawDate} {canonical.drawTime}</p>}
          <div className={styles.previewBalls}><DrawNumbers firstLo={form.firstLo} secondLo={form.secondLo} thirdLo={form.thirdLo}/></div>
        </div>}
        {error&&<p className={styles.error} role="alert">{error}</p>}
        {saved&&<p className={styles.success} role="status">{saved.edited?"Rezilta a modifye avèk siksè pou ":"Rezilta a pibliye avèk siksè pou "}{saved.row.location}. <Link to={"/rezilta?location="+encodeURIComponent(saved.row.location)}>Gade rezilta a →</Link>{saved.row.receiptStart&&<> · Peryòd fich anrejistre: {saved.row.receiptStart.replace("T"," ")} (ET)</>}</p>}
        {!review&&<button className={styles.primary} type="submit" disabled={!ready||busy}>Verifye rezilta a</button>}
        {review&&<div className={styles.review} role="group" aria-label="Konfime rezilta">
          <p>Èske twa Lò yo ak dat/lè tiraj la kòrèk? Yon fwa {editingId===null?"pibliye":"modifye"}, kliyan yo ap wè rezilta sa a.</p>
          {zone!==EASTERN&&<p>Antre nan lè {zoneLabel(zone)}: {form.drawDate} {form.drawTime}. Anrejistre nan lè New York (ET): {review.drawDate} {review.drawTime}.</p>}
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
          <p className={styles.adminResultDate}>{displayDrawDate(row.drawDate)} · {displayDrawTime(row.drawTime)} ET</p>
          {zone!==EASTERN&&(()=>{const local=convertDrawForm(row,EASTERN,zone);return local?<p className={styles.timeZone}>{zoneLabel(zone)}: {local.drawDate} · {local.drawTime}{local.receiptStart?` · Fich depi ${local.receiptStart.replace("T"," ")}`:""}</p>:null;})()}
          <div className={styles.previewBalls}><DrawNumbers firstLo={row.firstLo} secondLo={row.secondLo} thirdLo={row.thirdLo}/></div>
          {row.receiptStart?<p className={styles.timeZone}>Fich depi {row.receiptStart.replace("T"," ")} (ET)</p>:<p className={styles.error}>Peryòd fich manke. Klike Modifye pou konfime dat ak lè kòmansman an.</p>}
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
