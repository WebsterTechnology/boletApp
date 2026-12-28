import {useEffect, useRef, useState} from "react";
import {useSearchParams} from "react-router-dom";
import {drawLocations, isDrawLocation, listDrawResults, displayDrawDate, type DrawResult} from "../api/drawResults";
import {brasiliaDrawStamp} from "../utils/drawTimeZone";
import DrawNumbers from "../components/DrawNumbers";
import styles from "./DrawResults.module.css";

export default function DrawResults(){
  const [params,setParams]=useSearchParams();
  const requested=params.get("location");
  const location=isDrawLocation(requested)?requested:"New York";
  const [rows,setRows]=useState<DrawResult[]>([]);
  const [loading,setLoading]=useState(true);
  const [hasMore,setHasMore]=useState(false);
  const [error,setError]=useState("");
  const [refresh,setRefresh]=useState(0);
  const request=useRef<AbortController|null>(null);

  async function load(offset: number, replace: boolean){
    request.current?.abort();
    const controller=new AbortController();
    request.current=controller;
    setLoading(true);setError("");
    try{
      const data=await listDrawResults(location,offset,controller.signal);
      if(controller.signal.aborted)return;
      setRows(previous=>replace?data.items:[...previous,...data.items.filter(row=>!previous.some(old=>old.id===row.id))]);
      setHasMore(data.hasMore);
    }catch(err){
      if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Rezilta yo pa disponib.");
    }finally{
      if(request.current===controller){request.current=null;setLoading(false);}
    }
  }

  useEffect(()=>{
    setRows([]);setHasMore(false);void load(0,true);
    return ()=>request.current?.abort();
    // Refresh and location determine the result query. The active request is
    // aborted before a different location is loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[location,refresh]);

  const groups=rows.reduce<Map<string,DrawResult[]>>((map,row)=>{
    const local=brasiliaDrawStamp(row.drawDate,row.drawTime);
    const [date,time]=local?.split("T")??["",""];
    const group=map.get(date)??[];group.push({...row,drawDate:date,drawTime:time});map.set(date,group);return map;
  },new Map());

  return <main className={styles.page}>
    <div className={styles.content}>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>HTNovaTech</p>
        <h1>Rezilta Bòlèt</h1>
        <p>Gade rezilta yo pa kote, dat ak lè tiraj.</p>
      </header>
      <div className={styles.locations} role="group" aria-label="Chwazi kote">
        {drawLocations.map(item=><button key={item} type="button" aria-pressed={location===item} onClick={()=>setParams({location:item})}>{item}</button>)}
      </div>
      <div className={styles.historyHeader}>
        <h2>{location}</h2><button className={styles.refresh} type="button" disabled={loading} onClick={()=>setRefresh(n=>n+1)}>↻ Rafrechi</button>
      </div>
      <p className={styles.timeZone}>Lè Brasília (Brezil)</p>
      {error&&<p role="alert" className={styles.error}>{error}</p>}
      {loading&&!rows.length&&<p role="status" className={styles.empty}>Ap chaje rezilta yo…</p>}
      {!loading&&!error&&!rows.length&&<p className={styles.empty}>Pa gen rezilta ki pibliye pou {location} pou kounye a.</p>}
      {[...groups].map(([date,items])=><section key={date} className={styles.day} aria-label={date?displayDrawDate(date):"Dat pa klè"}>
        <h3>{date?displayDrawDate(date):"Dat pa klè"}</h3>
        <div className={styles.dayCard}>
          <div className={styles.resultRow+" "+styles.columnLabels} aria-hidden="true"><span>Lè</span><span>1ye Lò</span><span>2yèm</span><span>3yèm</span></div>
          {items.map(row=><div key={row.id} className={styles.resultRow}>
            <time dateTime={row.drawDate?`${row.drawDate}T${row.drawTime}`:undefined}>{row.drawTime||"Lè pa klè"}</time>
            <DrawNumbers firstLo={row.firstLo} secondLo={row.secondLo} thirdLo={row.thirdLo}/>
            <div className={styles.loto4Result+ " "+styles.publicLoto4}>Loto 4: <strong>{row.loto4||"Poko disponib"}</strong></div>
          </div>)}
        </div>
      </section>)}
      {hasMore&&<button className={styles.loadMore} type="button" disabled={loading} onClick={()=>void load(rows.length,false)}>{loading?"Ap chaje…":"Gade plis rezilta"}</button>}
    </div>
  </main>;
}
