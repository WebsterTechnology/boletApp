// @vitest-environment jsdom
import { describe,it,expect,vi,beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { drawBalls, displayDrawDate, displayDrawTime, validDrawInput } from "../src/api/drawResults";
import DrawResults from "../src/pages/DrawResults";
import AdminDrawResults from "../src/pages/AdminDrawResults";

const result = {id:1, location:"Florida",drawDate:"2026-12-26",drawTime:"23:45",firstLo:"669",secondLo:"12",thirdLo:"37"} as const;
const fetchMock=vi.fn();
beforeEach(()=>{
 vi.stubGlobal("fetch",fetchMock);
 fetchMock.mockReset();
 localStorage.clear();
});
describe("Rezilta Bòlèt",()=>{
 it("separates the first Lò, preserves zeros, and formats the date and draw time",()=>{
   expect(drawBalls("669","12","37")).toEqual(["6","69","12","37"]);
   expect(drawBalls("006","09","00")).toEqual(["0","06","09","00"]);
   expect(displayDrawDate("2026-12-26")).toBe("Samdi 26 Desanm 2026");
   expect(displayDrawTime("23:45")).toBe("11:45 PM");
   expect(validDrawInput(result)).toBe(true);
 });
 it("shows each result by location, date and time; switching states loads new history",async()=>{
   fetchMock.mockImplementation(async(url:string)=>{
      const location=new URL(url).searchParams.get("location");
      return new Response(JSON.stringify({items:location==="Florida"?[result]:location==="Georgia"?[{...result,id:2,location:"Georgia",firstLo:"006",secondLo:"09",thirdLo:"00"}]:[],hasMore:false}),{status:200});
   });
   render(<MemoryRouter initialEntries={["/rezilta?location=Florida"]}><DrawResults/></MemoryRouter>);
   await screen.findByText("Dimanch 27 Desanm 2026");
   expect(screen.getByText("Lè Brasília (Brezil)")).toBeTruthy();
   expect(screen.getByText("01:45")).toBeTruthy();
   for(const ball of ["6","69","12","37"])expect(screen.getByText(ball)).toBeTruthy();
   fireEvent.click(screen.getByRole("button",{name:"Georgia"}));
   await screen.findByText("06");
   expect(screen.getByText("09")).toBeTruthy();expect(screen.getByText("00")).toBeTruthy();
   expect(screen.queryByText("69")).toBeNull();
   fireEvent.click(screen.getByRole("button",{name:"New York"}));
   await screen.findByText(/Pa gen rezilta ki pibliye pou New York/);
 });
 it("admin previews numbers and explicitly confirms before the display-only publish",async()=>{
   localStorage.setItem("token","test-admin");
   fetchMock.mockImplementation(async(url:string,init?:RequestInit)=>new Response(
     JSON.stringify(init?.method==="POST"?result:{items:[],hasMore:false}),{status:init?.method==="POST"?201:200}));
   render(<MemoryRouter><AdminDrawResults/></MemoryRouter>);
   fireEvent.change(screen.getByLabelText("Kote"),{target:{value:"Florida"}});
   fireEvent.change(screen.getByLabelText("Dat tiraj"),{target:{value:"2026-12-27"}});
   fireEvent.change(screen.getByLabelText("Lè tiraj (Brasília)"),{target:{value:"01:45"}});
   fireEvent.change(screen.getByRole('textbox',{name:/Premye Lò/}),{target:{value:"669"}});
   fireEvent.change(screen.getByRole('textbox',{name:/Dezyèm Lò/}),{target:{value:"12"}});
   fireEvent.change(screen.getByRole('textbox',{name:/Twazyèm Lò/}),{target:{value:"37"}});
   expect(screen.getByText("69")).toBeTruthy();
   expect(screen.getByRole("button",{name:"Verifye rezilta a"})).toBeDisabled();
   fireEvent.click(screen.getByRole("checkbox",{name:/Pibliye nan lis rezilta a sèlman/}));
   fireEvent.click(screen.getByRole("button",{name:"Verifye rezilta a"}));
   expect(fetchMock.mock.calls.filter(([,init])=>init?.method==="POST")).toHaveLength(0);
   const review=screen.getByRole("group",{name:"Konfime rezilta"});
   fireEvent.click(within(review).getByRole("button",{name:"Pibliye rezilta"}));
   await waitFor(()=>expect(screen.getByText(/Rezilta a pibliye avèk siksè/)).toBeTruthy());
   const posts=fetchMock.mock.calls.filter(([,init])=>init?.method==="POST");
   expect(posts).toHaveLength(1);
   const [,init]=posts[0];
   expect(init.headers.Authorization).toBe("Bearer test-admin");
   expect(JSON.parse(init.body)).toEqual({location:"Florida",drawDate:"2026-12-26",drawTime:"23:45",firstLo:"669",secondLo:"12",thirdLo:"37",receiptStart:null});
 });
});

it("administrator can edit or delete a published result only after explicit review",async()=>{
 localStorage.setItem("token","test-admin");
 vi.spyOn(window,"scrollTo").mockImplementation(()=>{});
 let records=[result];
 fetchMock.mockImplementation(async(url:string,init?:RequestInit)=>{
   if(init?.method==="PATCH"){
     const row={...JSON.parse(String(init.body)),id:1};
     records=[row];
     return new Response(JSON.stringify(row),{status:200});
   }
   if(init?.method==="DELETE"){
     records=[];
     return new Response(null,{status:204});
   }
   const location=new URL(url).searchParams.get("location");
   return new Response(JSON.stringify({items:records.filter(r=>r.location===location),hasMore:false}),{status:200});
 });
 render(<MemoryRouter><AdminDrawResults/></MemoryRouter>);
 fireEvent.change(screen.getByLabelText("Kote"),{target:{value:"Florida"}});
 await screen.findByRole("button",{name:"Modifye"});
 fireEvent.click(screen.getByRole("button",{name:"Modifye"}));
 expect(screen.getByRole("heading",{name:"Modifye rezilta"})).toBeTruthy();
 expect(screen.getByRole('textbox',{name:/Premye Lò/})).toHaveValue("669");
 fireEvent.change(screen.getByRole('textbox',{name:/Premye Lò/}),{target:{value:"006"}});
 expect(screen.getByRole("button",{name:"Verifye rezilta a"})).toBeDisabled();
 fireEvent.click(screen.getByRole("checkbox",{name:/Pibliye nan lis rezilta a sèlman/}));
 fireEvent.click(screen.getByRole("button",{name:"Verifye rezilta a"}));
 expect(fetchMock.mock.calls.filter(([,init])=>init?.method==="PATCH")).toHaveLength(0);
 fireEvent.click(screen.getByRole("button",{name:"Mete ajou rezilta"}));
 await screen.findByText(/Rezilta a modifye avèk siksè/);
 await waitFor(()=>expect(screen.getByText("06",{exact:true})).toBeTruthy());
 const patches=fetchMock.mock.calls.filter(([,init])=>init?.method==="PATCH");
 expect(patches).toHaveLength(1);
 expect(JSON.parse(patches[0][1].body).firstLo).toBe("006");
 fireEvent.click(screen.getByRole("button",{name:"Efase"}));
 expect(fetchMock.mock.calls.filter(([,init])=>init?.method==="DELETE")).toHaveLength(0);
 fireEvent.click(within(screen.getByRole("group",{name:"Konfime efase rezilta"})).getByRole("button",{name:"Anile"}));
 expect(fetchMock.mock.calls.filter(([,init])=>init?.method==="DELETE")).toHaveLength(0);
 fireEvent.click(screen.getByRole("button",{name:"Efase"}));
 fireEvent.click(screen.getByRole("button",{name:"Wi, efase rezilta a"}));
 await screen.findByText("Rezilta a efase nan lis piblik la.");
 await screen.findByText("Pa gen rezilta pibliye pou kote sa a.");
 expect(fetchMock.mock.calls.filter(([,init])=>init?.method==="DELETE")).toHaveLength(1);
});

it("includes a verified receipt start only when the administrator explicitly sets it",async()=>{
 localStorage.setItem("token","test-admin");
 const configured={...result,receiptStart:"2026-12-26T15:30"};
 fetchMock.mockImplementation(async(_url:string,init?:RequestInit)=>new Response(JSON.stringify(
   init?.method==="POST"?configured:{items:[],hasMore:false}),{status:init?.method==="POST"?201:200}));
 render(<MemoryRouter><AdminDrawResults/></MemoryRouter>);
 fireEvent.change(screen.getByLabelText("Kote"),{target:{value:"Florida"}});
 fireEvent.change(screen.getByLabelText("Dat tiraj"),{target:{value:"2026-12-27"}});
 fireEvent.change(screen.getByLabelText("Lè tiraj (Brasília)"),{target:{value:"01:45"}});
 fireEvent.change(screen.getByLabelText("Dat kòmansman fich"),{target:{value:"2026-12-26"}});
 fireEvent.change(screen.getByLabelText("Lè kòmansman fich (Brasília)"),{target:{value:"17:30"}});
 fireEvent.change(screen.getByRole('textbox',{name:/Premye Lò/}),{target:{value:"669"}});
 fireEvent.change(screen.getByRole('textbox',{name:/Dezyèm Lò/}),{target:{value:"12"}});
 fireEvent.change(screen.getByRole('textbox',{name:/Twazyèm Lò/}),{target:{value:"37"}});
 fireEvent.click(screen.getByRole("button",{name:"Verifye rezilta a"}));
 expect(screen.getByText(/Peryòd fich: 2026-12-26 17:30/)).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:"Pibliye rezilta"}));
 await screen.findByText(/Rezilta a pibliye avèk siksè/);
 const post=fetchMock.mock.calls.find(([,init])=>init?.method==="POST");
 expect(JSON.parse(post![1].body).receiptStart).toBe(configured.receiptStart);
});

it("publishes Brasília times in canonical ET and preserves existing results during edits",async()=>{
 localStorage.setItem("token","test-admin");
 vi.spyOn(window,"scrollTo").mockImplementation(()=>{});
 const old={...result,location:"Georgia",drawDate:"2026-12-27",drawTime:"13:00",receiptStart:"2026-12-27T12:30"};
 let records=[old];
 fetchMock.mockImplementation(async(url:string,init?:RequestInit)=>{
   if(init?.method==="PATCH"){
      const row={...JSON.parse(String(init.body)),id:1};records=[row];return new Response(JSON.stringify(row),{status:200});
   }
   if(init?.method==="POST"){return new Response(JSON.stringify({...JSON.parse(String(init.body)),id:2}),{status:201});}
   const location=new URL(url).searchParams.get("location");return new Response(JSON.stringify({items:records.filter(r=>r.location===location),hasMore:false}),{status:200});
 });
 render(<MemoryRouter><AdminDrawResults/></MemoryRouter>);
 expect(screen.getByText("Zòn lè: Brezil (Brasília)")).toBeInTheDocument();
 fireEvent.change(screen.getByLabelText("Kote"),{target:{value:"Georgia"}});
 await screen.findByRole("button",{name:"Modifye"});
 fireEvent.click(screen.getByRole("button",{name:"Modifye"}));
 expect(screen.getByLabelText("Lè tiraj (Brasília)")).toHaveValue("15:00");
 expect(screen.getByLabelText("Dat kòmansman fich")).toHaveValue("2026-12-27");
 expect(screen.getByLabelText("Lè kòmansman fich (Brasília)")).toHaveValue("14:30");
 fireEvent.click(screen.getByRole("button",{name:"Verifye rezilta a"}));
 expect(screen.getByText(/Lè Brasília: 2026-12-27 15:00/)).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:"Mete ajou rezilta"}));
 await screen.findByText(/Rezilta a modifye avèk siksè/);
 const patch=fetchMock.mock.calls.find(([,init])=>init?.method==="PATCH");
 expect(JSON.parse(patch![1].body)).toEqual({location:"Georgia",drawDate:"2026-12-27",drawTime:"13:00",firstLo:"669",secondLo:"12",thirdLo:"37",receiptStart:"2026-12-27T12:30"});
 fireEvent.change(screen.getByLabelText("Dat tiraj"),{target:{value:"2026-12-27"}});
 fireEvent.change(screen.getByLabelText("Lè tiraj (Brasília)"),{target:{value:"15:10"}});
 fireEvent.change(screen.getByLabelText("Dat kòmansman fich"),{target:{value:"2026-12-27"}});
 fireEvent.change(screen.getByLabelText("Lè kòmansman fich (Brasília)"),{target:{value:"15:00"}});
 fireEvent.change(screen.getByRole('textbox',{name:/Premye Lò/}),{target:{value:"103"}});
 fireEvent.change(screen.getByRole('textbox',{name:/Dezyèm Lò/}),{target:{value:"04"}});
 fireEvent.change(screen.getByRole('textbox',{name:/Twazyèm Lò/}),{target:{value:"06"}});
 fireEvent.click(screen.getByRole("button",{name:"Verifye rezilta a"}));
 fireEvent.click(screen.getByRole("button",{name:"Pibliye rezilta"}));
 await screen.findByText(/Rezilta a pibliye avèk siksè/);
 const post=fetchMock.mock.calls.find(([,init])=>init?.method==="POST");
 expect(JSON.parse(post![1].body)).toEqual({location:"Georgia",drawDate:"2026-12-27",drawTime:"13:10",firstLo:"103",secondLo:"04",thirdLo:"06",receiptStart:"2026-12-27T13:00"});
});


it("warns rather than showing success if saved response lost the confirmed receipt start",async()=>{
 localStorage.setItem("token","test-admin");
 fetchMock.mockImplementation(async(_url:string,init?:RequestInit)=>new Response(JSON.stringify(
   init?.method==="POST"?{...result,receiptStart:null}:{items:[],hasMore:false}),{status:init?.method==="POST"?201:200}));
 render(<MemoryRouter><AdminDrawResults/></MemoryRouter>);
 fireEvent.change(screen.getByLabelText("Kote"),{target:{value:"Florida"}});
 fireEvent.change(screen.getByLabelText("Dat tiraj"),{target:{value:"2026-12-27"}});
 fireEvent.change(screen.getByLabelText("Lè tiraj (Brasília)"),{target:{value:"01:45"}});
 fireEvent.change(screen.getByLabelText("Dat kòmansman fich"),{target:{value:"2026-12-26"}});
 fireEvent.change(screen.getByLabelText("Lè kòmansman fich (Brasília)"),{target:{value:"17:30"}});
 fireEvent.change(screen.getByRole('textbox',{name:/Premye Lò/}),{target:{value:"669"}});
 fireEvent.change(screen.getByRole('textbox',{name:/Dezyèm Lò/}),{target:{value:"12"}});
 fireEvent.change(screen.getByRole('textbox',{name:/Twazyèm Lò/}),{target:{value:"37"}});
 fireEvent.click(screen.getByRole("button",{name:"Verifye rezilta a"}));
 fireEvent.click(screen.getByRole("button",{name:"Pibliye rezilta"}));
 expect(await screen.findByText(/Peryòd fich la pa anrejistre/)).toBeInTheDocument();
 expect(screen.queryByText(/Rezilta a pibliye avèk siksè/)).toBeNull();
 expect(screen.getByRole("heading",{name:"Modifye rezilta"})).toBeTruthy();
});

it("registers the separate four-digit result, preserves leading zeros, and lets admin edit it",async()=>{
 localStorage.setItem("token","test-admin");
 vi.spyOn(window,"scrollTo").mockImplementation(()=>{});
 const separate={...result,location:"Florida",receiptStart:"2026-12-26T15:30",loto4:"0086"};
 let records=[separate];
 fetchMock.mockImplementation(async(url:string,init?:RequestInit)=>{
   if(init?.method==="PATCH"){
     const saved={...JSON.parse(String(init.body)),id:1};
     records=[saved];return new Response(JSON.stringify(saved),{status:200});
   }
   const location=new URL(url).searchParams.get("location");
   return new Response(JSON.stringify({items:records.filter(r=>r.location===location),hasMore:false}),{status:200});
 });
 render(<MemoryRouter><AdminDrawResults/></MemoryRouter>);
 fireEvent.change(screen.getByLabelText("Kote"),{target:{value:"Florida"}});
 await screen.findByText("0086");
 fireEvent.click(screen.getByRole("button",{name:"Modifye"}));
 const input=screen.getByRole("textbox",{name:/Loto 4 \(Katchif\)/});
 expect(input).toHaveValue("0086");
 fireEvent.change(input,{target:{value:"008"}});
 expect(screen.getByRole("button",{name:"Verifye rezilta a"})).toBeDisabled();
 fireEvent.change(input,{target:{value:"0042"}});
 fireEvent.click(screen.getByRole("button",{name:"Verifye rezilta a"}));
 expect(within(screen.getByRole("group",{name:"Konfime rezilta"})).getByText("Loto 4: 0042")).toBeInTheDocument();
 expect(fetchMock.mock.calls.filter(([,init])=>init?.method==="PATCH")).toHaveLength(0);
 fireEvent.click(screen.getByRole("button",{name:"Mete ajou rezilta"}));
 await screen.findByText(/Rezilta a modifye avèk siksè/);
 const patch=fetchMock.mock.calls.find(([,init])=>init?.method==="PATCH");
 expect(JSON.parse(patch![1].body)).toMatchObject({loto4:"0042",firstLo:"669",secondLo:"12",thirdLo:"37",receiptStart:separate.receiptStart});
});
it("shows the separately published Loto 4 in public history",async()=>{
 fetchMock.mockResolvedValue(new Response(JSON.stringify({items:[{...result,loto4:"0086"}],hasMore:false}),{status:200}));
 render(<MemoryRouter initialEntries={["/rezilta?location=Florida"]}><DrawResults/></MemoryRouter>);
 expect(await screen.findByText("0086")).toBeInTheDocument();
 expect(screen.getByText("Loto 4:",{exact:false})).toBeInTheDocument();
});
