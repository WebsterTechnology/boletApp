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
    expect(screen.getByText("Gain Total Bòlèt 180")).toBeInTheDocument();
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
    expect(screen.queryByText(/Gain Total Bòlèt/)).not.toBeInTheDocument();
  });
  it("clears the annotation when results change or are no longer assigned",async()=>{
    render(<AdminBets/>);
    expect(await screen.findByText("Gain Total Bòlèt 180")).toBeInTheDocument();
    vi.mocked(axios.get).mockResolvedValue({data:{items:rows.map(({publishedDraw,...r})=>r)}});
    fireEvent.click(screen.getByRole("button",{name:"Refresh"}));
    await waitFor(()=>expect(screen.queryByText(/Gain Total Bòlèt/)).not.toBeInTheDocument());
  });
  it("shows the complete receipt when searching for one number",async()=>{
    render(<AdminBets/>);
    expect(await screen.findByText("Gain Total Bòlèt 180")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Search phone, number, receipt..."),{target:{value:"25"}});
    expect(screen.getByText("Gain Total Bòlèt 180")).toBeInTheDocument();
    expect(screen.getByText("*Total 8*")).toBeInTheDocument();
  });
});
