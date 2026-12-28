import {render,screen,fireEvent,waitFor} from "@testing-library/react";
import axios from "axios";
import {beforeEach,describe,expect,it,vi} from "vitest";
import AdminBets from "../src/pages/AdminBets";

const result={id:15,location:"Georgia",drawDate:"2026-12-27",drawTime:"13:31",firstLo:"122",secondLo:"24",thirdLo:"25",receiptStart:"2026-12-27T12:31"};
const rows=["25","24","23","22"].map((numbers,id)=>({id:id+1,userId:1,receiptId:"synthetic",type:"dechif",numbers,pwen:2,draw:"Georgia",status:"pending",createdAt:"2026-12-27T18:30:00Z",publishedDraw:result}));
beforeEach(()=>{
  localStorage.setItem("token","test");
  vi.spyOn(axios,"get").mockResolvedValue({data:{items:rows,total:rows.length}});
});
describe("Admin receipt read-only draw annotations",()=>{
  it("displays the same verified draw as the customer receipt, without changing status or totals",async()=>{
    const patch=vi.spyOn(axios,"patch"),post=vi.spyOn(axios,"post");
    render(<AdminBets/>);
    expect(await screen.findByText("2 × 60 = 120")).toBeInTheDocument();
    expect(screen.getByText("2 × 20 = 40")).toBeInTheDocument();
    expect(screen.getByText("2 × 10 = 20")).toBeInTheDocument();
    expect(screen.getByText("Gain Total fich 180 p")).toBeInTheDocument();
    expect(screen.getByText("15:30 Brasília")).toBeInTheDocument();
    expect(screen.getByText("Tiraj: 2026-12-27 15:31 (Brasília)")).toBeInTheDocument();
    expect(screen.getByText("*Total 8*")).toBeInTheDocument();
    expect(screen.getByText("PENDING",{selector:".receiptStatus"})).toBeInTheDocument();
    expect(screen.getByText("23").closest(".receiptRow")).not.toHaveClass("receiptRowMatch");
    expect(patch).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
  });
  it("does not guess a draw when no verified receipt period is available",async()=>{
    vi.mocked(axios.get).mockResolvedValue({data:{items:rows.map(({publishedDraw,...r})=>r)}});
    render(<AdminBets/>);
    expect(await screen.findByText(/Pa gen tiraj ki verifye/)).toBeInTheDocument();
    expect(screen.queryByText(/Gain Total fich/)).not.toBeInTheDocument();
  });
  it("clears the annotation when results change or are no longer assigned",async()=>{
    render(<AdminBets/>);
    expect(await screen.findByText("Gain Total fich 180 p")).toBeInTheDocument();
    vi.mocked(axios.get).mockResolvedValue({data:{items:rows.map(({publishedDraw,...r})=>r)}});
    fireEvent.click(screen.getByRole("button",{name:"Refresh"}));
    await waitFor(()=>expect(screen.queryByText(/Gain Total fich/)).not.toBeInTheDocument());
  });
  it("shows the complete receipt when searching for one number",async()=>{
    render(<AdminBets/>);
    expect(await screen.findByText("Gain Total fich 180 p")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Search phone, number, receipt..."),{target:{value:"25"}});
    expect(screen.getByText("Gain Total fich 180 p")).toBeInTheDocument();
    expect(screen.getByText("*Total 8*")).toBeInTheDocument();
  });
});

it("shows all winning games on the admin receipt with reference values",async()=>{
 const publishedDraw={...result,firstLo:"113",secondLo:"11",thirdLo:"12",loto4:"1112"};
 const sample=(id:number,type:string,numbers:string,pwen:number)=>({...rows[0],id,type,numbers,pwen,publishedDraw});
 vi.mocked(axios.get).mockResolvedValue({data:{items:[
  sample(1,"dechif","13",10),sample(2,"dechif","12",10),sample(3,"dechif","11",10),
  sample(4,"dechif","10",1),sample(5,"twachif","113",1),
  sample(6,"maryaj","1113",1),sample(7,"maryaj","1112",1),sample(8,"katchif","1112",1)
 ]}});
 render(<AdminBets/>);
 expect(await screen.findByText("Gain Total fich 5300 p")).toBeInTheDocument();
 expect(screen.getByText("1 × 500 = 500")).toBeInTheDocument();
 expect(screen.getAllByText("1 × 700 = 700")).toHaveLength(2);
 expect(screen.getByText("1 × 2500 = 2500")).toBeInTheDocument();
 expect(screen.getByText("*Total 35*")).toBeInTheDocument();
});

it("filters complete mixed-game receipts by location and keeps search, totals and verified annotations",async()=>{
 const multi = [
  ...rows,
  {...rows[0],id:10,type:"twachif",numbers:"122",pwen:1},
  {...rows[0],id:20,receiptId:"ny-only",draw:"New York",type:"maryaj",numbers:"1213",pwen:3,publishedDraw:undefined,createdAt:"2026-12-26T18:30:00Z"},
  {...rows[0],id:30,receiptId:"fl-only",draw:"Florida",type:"katchif",numbers:"1234",pwen:4,publishedDraw:undefined},
 ];
 vi.mocked(axios.get).mockResolvedValue({data:{items:multi,total:multi.length}});
 const patch=vi.spyOn(axios,"patch"),remove=vi.spyOn(axios,"delete");
 render(<AdminBets/>);
 expect(await screen.findByText("Gain Total fich 680 p")).toBeInTheDocument();
 const filter=screen.getByRole("combobox",{name:"Location"});
 expect(Array.from((filter as HTMLSelectElement).options).map(o=>o.text)).toEqual(["All Locations","New York","Georgia","Florida"]);
 fireEvent.change(filter,{target:{value:"Georgia"}});
 expect(screen.getByText("Georgia",{selector:".receiptTitle"})).toBeInTheDocument();
 expect(screen.queryByText("Florida",{selector:".receiptTitle"})).not.toBeInTheDocument();
 expect(screen.getByText("Gain Total fich 680 p")).toBeInTheDocument();
 expect(screen.getByText("*Total 9*")).toBeInTheDocument();
 expect(screen.getByText("Loto 3")).toBeInTheDocument();
 fireEvent.change(screen.getByPlaceholderText("Search phone, number, receipt..."),{target:{value:"25"}});
 expect(screen.getByText("*Total 9*")).toBeInTheDocument();
 fireEvent.change(screen.getByPlaceholderText("Search phone, number, receipt..."),{target:{value:""}});
 fireEvent.change(filter,{target:{value:"New York"}});
 expect(await screen.findByText("New York",{selector:".receiptTitle"})).toBeInTheDocument();
 expect(screen.getByText("*Total 3*")).toBeInTheDocument();
 expect(screen.queryByText("Georgia",{selector:".receiptTitle"})).not.toBeInTheDocument();
 fireEvent.change(filter,{target:{value:"Florida"}});
 expect(await screen.findByText("Florida",{selector:".receiptTitle"})).toBeInTheDocument();
 expect(screen.getByText("*Total 4*")).toBeInTheDocument();
 fireEvent.change(filter,{target:{value:"all"}});
 fireEvent.click(screen.getByRole("button",{name:"Expand All Days"}));
 expect(screen.getAllByText(/Receipt #/, {selector:".receiptSub"})).toHaveLength(3);
 expect(vi.mocked(axios.get)).toHaveBeenCalledTimes(1);
 expect(patch).not.toHaveBeenCalled();
 expect(remove).not.toHaveBeenCalled();
});
