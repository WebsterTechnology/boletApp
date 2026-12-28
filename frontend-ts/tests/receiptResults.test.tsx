import {render,screen,within,waitFor,fireEvent} from "@testing-library/react";
import axios from "axios";
import {beforeEach,describe,it,expect,vi} from "vitest";
import Fich from "../src/pages/Fich";
import type {DrawResult} from "../src/api/drawResults";
import {matchedBolet} from "../src/utils/receiptResults";
const result:DrawResult={id:1,location:"Georgia",drawDate:"2026-12-24",drawTime:"22:00",receiptStart:"2026-12-24T15:00",firstLo:"611",secondLo:"44",thirdLo:"77"};
const fixture=(location:DrawResult["location"],id:number)=>["99","88","77","66","55","44","33","22","11","00"].map((numbers,i)=>({
 id:id*100+i,receiptId:"sample-"+id,type:"dechif",numbers,pwen:10,draw:location,status:"pending",createdAt:"2026-12-25T02:39:00Z",
 publishedDraw:{...result,id,location}
}));
beforeEach(()=>{localStorage.setItem("token","test");});
describe("published results on the user's receipt",()=>{
 it("highlights only winning two-digit numbers in all three locations, leaving stake and nonmatching game values unchanged",async()=>{
    const items=[...fixture("Georgia",1),...fixture("Florida",2),...fixture("New York",3),
      {...fixture("Georgia",4)[0],type:"maryaj",numbers:"11-45",pwen:10},
      {...fixture("Florida",5)[8],publishedDraw:undefined}];
    vi.spyOn(axios,"get").mockResolvedValue({data:{items,totalPwen:320}});
    render(<Fich/>);
    await screen.findAllByText("10 × 60 = 600");
    expect(screen.getAllByText("10 × 60 = 600")).toHaveLength(3);
    expect(screen.getAllByText("10 × 20 = 200")).toHaveLength(3);
    expect(screen.getAllByText("10 × 10 = 100")).toHaveLength(3);
    expect(screen.getAllByText("900 p")).toHaveLength(3);
    expect(screen.getAllByText("23:39 Brasília")).toHaveLength(5);
    expect(screen.getAllByText("Tiraj: 2026-12-25 00:00 (Brasília)")).toHaveLength(4);
    expect(screen.getAllByText("100",{exact:true,selector:"strong"})).toHaveLength(3);
    expect(screen.getAllByText("ANNATANT")).toHaveLength(5);
    for(const position of ["Premye Lò","Dezyèm Lò","Twazyèm Lò"])expect(screen.getAllByText(position,{exact:true})).toHaveLength(3);
 });
 it("preserves leading zeros and ignores wrong draw, other game, invalid amount, cancelled or lost status",()=>{
    const row={type:"dechif",numbers:"06",pwen:10,status:"pending",publishedDraw:{...result,firstLo:"006"}};
    expect(matchedBolet(row,"Georgia")).toEqual([{position:"Premye Lò",multiplier:60,gain:600}]);
    for(const changed of [{...row,type:"twachif"},{...row,status:"cancelled"},{...row,status:"lost"},{...row,pwen:-1},{...row,publishedDraw:undefined},{...row,publishedDraw:{...result,firstLo:"006",receiptStart:null}}])expect(matchedBolet(changed,"Georgia")).toEqual([]);
    expect(matchedBolet(row,"New York")).toEqual([]);
 });
 it("removes highlights when an administrator correction removes the match",async()=>{
    const get=vi.spyOn(axios,"get");
    get.mockResolvedValueOnce({data:{items:fixture("Georgia",1),totalPwen:100}});
    get.mockResolvedValue({data:{items:fixture("Georgia",1).map(row=>({...row,publishedDraw:undefined})),totalPwen:100}});
    render(<Fich/>);await screen.findByText("900 p");
    fireEvent.click(screen.getByRole("button",{name:/Rafrechi/}));
    await waitFor(()=>expect(screen.queryByText("900 p")).toBeNull());
    expect(screen.queryByText("10 × 60 = 600")).toBeNull();
 });
});

describe("mixed-game receipt matching",()=>{
 const draw:DrawResult={...result,firstLo:"113",secondLo:"11",thirdLo:"12",loto4:"1112"};
 const sample=(type:string,numbers:string,pwen:number,id:number)=>({
   id,receiptId:"mixed",type,numbers,pwen,draw:"Georgia",status:"pending",
   createdAt:"2026-12-25T02:39:00Z",publishedDraw:draw
 });
 it("matches the reference receipt without altering the original stake or status",async()=>{
   const items=[sample("dechif","13",10,1),sample("dechif","12",10,2),
    sample("dechif","11",10,3),sample("dechif","10",1,4),
    sample("twachif","113",1,5),sample("maryaj","1113",1,6),
    sample("maryaj","1112",1,7),sample("katchif","1112",1,8)];
   vi.spyOn(axios,"get").mockResolvedValue({data:{items,totalPwen:35}});
   render(<Fich/>);
   expect(await screen.findByText("5300 p")).toBeInTheDocument();
   expect(screen.getByText("1 × 500 = 500")).toBeInTheDocument();
   expect(screen.getAllByText("1 × 700 = 700")).toHaveLength(2);
   expect(screen.getByText("1 × 2500 = 2500")).toBeInTheDocument();
   expect(screen.getByText("11 x 13")).toBeInTheDocument();
   expect(screen.getByText("11 x 12")).toBeInTheDocument();
   expect(screen.getByText("35",{selector:"strong"})).toBeInTheDocument();
   expect(screen.getByText("ANNATANT")).toBeInTheDocument();
 });
 it("requires exact numbers, treats Maryaj as unordered, and preserves leading zeros",()=>{
   const match=(type:string,numbers:string,d=draw)=>matchedBolet({...sample(type,numbers,1,1),publishedDraw:d},"Georgia");
   expect(match("twachif","113")[0].gain).toBe(500);
   expect(match("twachif","13")).toEqual([]);
   expect(match("twachif","013",{...draw,firstLo:"013"})[0].gain).toBe(500);
   expect(match("maryaj","1311")[0].gain).toBe(700);
   expect(match("maryaj","12-13")[0].gain).toBe(700);
   expect(match("maryaj","0011",{...draw,firstLo:"000"})[0].gain).toBe(700);
   expect(match("maryaj","1313")).toEqual([]);
   expect(match("maryaj","1310")).toEqual([]);
   expect(match("maryaj","1113",{...draw,thirdLo:"13"})).toHaveLength(2);
   expect(match("katchif","1112")[0].gain).toBe(2500);
   expect(match("katchif","1211")).toEqual([]);
   expect(match("katchif","0012",{...draw,loto4:"0012"})[0].gain).toBe(2500);
   expect(match("katchif","1112",{...draw,loto4:"9999"})).toEqual([]);
   expect(match("katchif","1112",{...draw,loto4:null})).toEqual([]);
   expect(match("katchif","9999",{...draw,loto4:"9999"})[0].gain).toBe(2500);
   expect(match("yonchif","1")).toEqual([]);
 });
});

it("shows a partial gain rather than guessing an unpublished Loto 4",async()=>{
 const items=fixture("Georgia",1);
 items.push({...items[0],id:999,numbers:"4477",type:"katchif",pwen:1});
 vi.spyOn(axios,"get").mockResolvedValue({data:{items,totalPwen:101}});
 render(<Fich/>);
 expect(await screen.findByText("Rezilta Loto 4 poko disponib.")).toBeInTheDocument();
 expect(screen.getByText("Gain pasyèl",{exact:false})).toBeInTheDocument();
 expect(screen.queryByText(/2500/)).toBeNull();
});
