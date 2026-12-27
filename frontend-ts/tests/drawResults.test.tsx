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
   await screen.findByText("Samdi 26 Desanm 2026");
   expect(screen.getByText("11:45 PM")).toBeTruthy();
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
   fetchMock.mockResolvedValue(new Response(JSON.stringify(result),{status:201}));
   render(<MemoryRouter><AdminDrawResults/></MemoryRouter>);
   fireEvent.change(screen.getByLabelText("Kote"),{target:{value:"Florida"}});
   fireEvent.change(screen.getByLabelText("Dat tiraj"),{target:{value:"2026-12-26"}});
   fireEvent.change(screen.getByLabelText("Lè tiraj (ET)"),{target:{value:"23:45"}});
   fireEvent.change(screen.getByLabelText(/Premye Lò/),{target:{value:"669"}});
   fireEvent.change(screen.getByLabelText(/Dezyèm Lò/),{target:{value:"12"}});
   fireEvent.change(screen.getByLabelText(/Twazyèm Lò/),{target:{value:"37"}});
   expect(screen.getByText("69")).toBeTruthy();
   fireEvent.click(screen.getByRole("button",{name:"Verifye rezilta a"}));
   expect(fetchMock).not.toHaveBeenCalled();
   const review=screen.getByRole("group",{name:"Konfime rezilta"});
   fireEvent.click(within(review).getByRole("button",{name:"Pibliye rezilta"}));
   await waitFor(()=>expect(screen.getByText(/Rezilta a pibliye avèk siksè/)).toBeTruthy());
   expect(fetchMock).toHaveBeenCalledTimes(1);
   const [,init]=fetchMock.mock.calls[0];
   expect(init.headers.Authorization).toBe("Bearer test-admin");
   expect(JSON.parse(init.body)).toEqual({location:"Florida",drawDate:"2026-12-26",drawTime:"23:45",firstLo:"669",secondLo:"12",thirdLo:"37"});
 });
});
