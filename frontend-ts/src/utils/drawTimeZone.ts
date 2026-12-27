import type {DrawInput} from "../api/drawResults";

export const EASTERN="America/New_York";
export const BRASILIA="America/Sao_Paulo";
export type DrawTimeZone=typeof EASTERN|typeof BRASILIA;
export const zoneLabel=(zone:DrawTimeZone)=>zone===BRASILIA?"Brezil (Brasília)":"New York (ET)";
export const zoneShort=(zone:DrawTimeZone)=>zone===BRASILIA?"Brasília":"ET";
export function isDrawTimeZone(value:unknown):value is DrawTimeZone{return value===EASTERN||value===BRASILIA;}
const preferenceKey="htnova-draw-time-zone";

export function preferredDrawTimeZone():DrawTimeZone{
  try{
    const saved=localStorage.getItem(preferenceKey);
    if(isDrawTimeZone(saved))return saved;
  }catch{/* Storage may be disabled. */}
  try{
    const deviceZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
    if(["America/Sao_Paulo","Brazil/East","America/Fortaleza","America/Recife","America/Bahia","America/Belem","America/Maceio"].includes(deviceZone))return BRASILIA;
  }catch{/* Default to existing canonical time. */}
  return EASTERN;
}
export function saveDrawTimeZone(zone:DrawTimeZone){try{localStorage.setItem(preferenceKey,zone);}catch{/* Optional preference. */}}

const formatters=new Map<DrawTimeZone,Intl.DateTimeFormat>();
export function wallTime(epoch:number|Date,zone:DrawTimeZone){
  let fmt=formatters.get(zone);
  if(!fmt){
    fmt=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
    formatters.set(zone,fmt);
  }
  const parts=fmt.formatToParts(epoch);
  const part=(type:Intl.DateTimeFormatPartTypes)=>parts.find(p=>p.type===type)?.value??"";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}
export const todayInZone=(zone:DrawTimeZone,now=new Date())=>wallTime(now,zone).slice(0,10);

function parseWall(value:string){
  if(!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))return null;
  const naive=Date.parse(value+":00Z");
  if(!Number.isFinite(naive)||new Date(naive).toISOString().slice(0,16)!==value)return null;
  return naive;
}

// Resolve the wall clock into a real instant using IANA rules, not a fixed
// two-hour offset. Reject both gaps and duplicate hours at DST boundaries.
function uniqueInstant(value:string,zone:DrawTimeZone):number|null{
  const naive=parseWall(value);if(naive===null)return null;
  const offsets=new Set<number>();
  for(const hours of [-36,-12,0,12,36]){
    const sample=naive+hours*3600000;
    const local=parseWall(wallTime(sample,zone));
    if(local!==null)offsets.add(local-sample);
  }
  const candidates=[...offsets].map(offset=>naive-offset).filter(epoch=>wallTime(epoch,zone)===value);
  return candidates.length===1?candidates[0]:null;
}

export function convertWallTime(value:string,from:DrawTimeZone,to:DrawTimeZone):string|null{
  const instant=uniqueInstant(value,from);
  if(instant===null)return null;
  const converted=wallTime(instant,to);
  // ET storage uses a date and minute without an offset, so a duplicate
  // local hour must not be stored as an ambiguous draw.
  return uniqueInstant(converted,to)===instant?converted:null;
}

export function convertDrawForm(form:DrawInput,from:DrawTimeZone,to:DrawTimeZone):DrawInput|null{
  let drawDate=form.drawDate;let drawTime=form.drawTime;let receiptStart=form.receiptStart??null;
  if(drawDate&&drawTime){
    const converted=convertWallTime(drawDate+"T"+drawTime,from,to);
    if(!converted)return null;
    [drawDate,drawTime]=converted.split("T");
  }else if(from!==to&&drawDate===todayInZone(from))drawDate=todayInZone(to);
  if(receiptStart){
    const converted=convertWallTime(receiptStart,from,to);
    if(!converted)return null;
    receiptStart=converted;
  }
  return {...form,drawDate,drawTime,receiptStart};
}
