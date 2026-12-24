import { formatInvoiceAmount, type OrderInvoice } from "./order-invoice";

const WIDTH = 794, HEIGHT = 1123, MARGIN = 56, RIGHT = WIDTH-MARGIN;
const NAVY = "#10263b", TEAL = "#087d83", MUTED = "#64748b", INK = "#243345";
const FONT = "Arial, 'Noto Sans Arabic', sans-serif";
function createPage() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH*2; canvas.height = HEIGHT*2;
  const ctx = canvas.getContext("2d");
  if(!ctx) throw new Error("PDF rendering is unavailable in this browser.");
  ctx.scale(2,2);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0,0,WIDTH,HEIGHT);
  ctx.textBaseline="top";
  return {canvas,ctx};
}
function font(ctx:CanvasRenderingContext2D,size:number,bold=false) { ctx.font=(bold?"700 ":"400 ")+size+"px "+FONT; }
function text(ctx:CanvasRenderingContext2D, value:string,x:number,y:number,size=13,color=INK,bold=false,align:CanvasTextAlign="left") {
  font(ctx,size,bold);ctx.fillStyle=color;ctx.textAlign=align;
  ctx.direction=/[\u0590-\u08ff]/.test(value)?"rtl":"ltr";
  ctx.fillText(value,x,y);
  ctx.direction="ltr";ctx.textAlign="left";
}
function wrap(ctx:CanvasRenderingContext2D,value:string,max:number,size=13,bold=false):string[] {
  font(ctx,size,bold);
  const out:string[]=[];let line="";
  for(const word of (value||"—").replace(/\s+/g," ").trim().split(" ")) {
    if(ctx.measureText(word).width>max){
      if(line){out.push(line);line="";}
      let part="";
      for(const c of Array.from(word)){
        if(part&&ctx.measureText(part+c).width>max){out.push(part);part=c;}else part+=c;
      }
      line=part;
    } else if(!line||ctx.measureText(line+" "+word).width<=max){line+=(line?" ":"")+word;}
    else{out.push(line);line=word;}
  }
  if(line)out.push(line);return out.length?out:["—"];
}
function rect(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string) {ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}

export async function createOrderInvoicePdf(invoice:OrderInvoice):Promise<File> {
  const { PDFDocument } = await import("pdf-lib");
  const pdf=await PDFDocument.create();
  pdf.setTitle("ComputechsLeb - Draft invoice - "+invoice.orderNumber);
  pdf.setAuthor("ComputechsLeb");
  const pages:HTMLCanvasElement[]=[];
  let {canvas,ctx}=createPage();
  let y=0;
  const money=(n:number|null)=>formatInvoiceAmount(n,invoice.currency);
  const column=[MARGIN+10,MARGIN+324,MARGIN+448,MARGIN+558,RIGHT-10];
  function header(continued=false) {
    text(ctx,"ComputechsLeb",MARGIN,68,34,NAVY,true);
    text(ctx,"DRAFT INVOICE",RIGHT,72,23,TEAL,true,"right");
    text(ctx,"computechsleb.com",MARGIN,115,13,MUTED);
    text(ctx,"Order date: "+invoice.date,RIGHT,115,13,MUTED,false,"right");
    let cursor=160;
    for(const line of wrap(ctx,"Bill to: "+invoice.customer,RIGHT-MARGIN,14)){
      text(ctx,line,MARGIN,cursor,14,INK,true);cursor+=19;
    }
    for(const line of wrap(ctx,"Invoice number: "+(invoice.reference||"Pending assignment"),RIGHT-MARGIN,12)){
      text(ctx,line,MARGIN,cursor,12,MUTED);cursor+=17;
    }
    for(const line of wrap(ctx,"Order #"+invoice.orderNumber+"  •  "+invoice.status+"  •  "+invoice.payment,RIGHT-MARGIN,12)){
      text(ctx,line,MARGIN,cursor,12,MUTED);cursor+=17;
    }
    y=cursor+23;
    if(continued){text(ctx,"Continued",RIGHT,y-19,12,MUTED,false,"right");}
  }
  function tableHeader(){
    rect(ctx,MARGIN,y,RIGHT-MARGIN,46,NAVY);
    text(ctx,"Product",column[0],y+16,13,"#ffffff",true);
    text(ctx,"Qty",column[1],y+16,13,"#ffffff",true,"right");
    text(ctx,"Original",column[2],y+16,13,"#ffffff",true,"right");
    text(ctx,"Discount",column[3],y+16,13,"#ffffff",true,"right");
    text(ctx,"Total",column[4],y+16,13,"#ffffff",true,"right");
    y+=46;
  }
  function nextPage(withTable:boolean){
    pages.push(canvas);({canvas,ctx}=createPage());header(true);if(withTable)tableHeader();
  }
  // All prices in the table are recorded line amounts, not current product prices.
  header();tableHeader();
  invoice.lines.forEach((item,index)=>{
    const lines=wrap(ctx,item.name,294);
    let start=0;
    while(start<lines.length){
      if(y+40>HEIGHT-105)nextPage(true);
      const available=Math.max(1,Math.floor((HEIGHT-105-y-22)/17));
      const chunk=lines.slice(start,start+available);
      const rowHeight=Math.max(44,chunk.length*17+22);
      rect(ctx,MARGIN,y,RIGHT-MARGIN,rowHeight,index%2===0?"#edf3f7":"#ffffff");
      chunk.forEach((line,i)=>text(ctx,line,column[0],y+12+i*17,13));
      if(start===0){
        text(ctx,String(item.quantity),column[1],y+12,13,INK,false,"right");
        text(ctx,money(item.original),column[2],y+12,12,INK,false,"right");
        text(ctx,money(item.discount),column[3],y+12,12,INK,false,"right");
        text(ctx,money(item.total),column[4],y+12,12,INK,true,"right");
      }
      y+=rowHeight;start+=chunk.length;
    }
  });
  rect(ctx,MARGIN,y,RIGHT-MARGIN,1,"#cbd5e1");y+=27;
  const notes=["Draft for review before issuance. This document does not confirm payment or warranty coverage.", "Amounts reflect the order as loaded by admin. Original and discount amounts exclude tax.", ...invoice.warnings];
  const noteLines=notes.flatMap(note=>wrap(ctx,note,RIGHT-MARGIN,12));
  const summaryHeight=invoice.amounts.length*31+55+24+noteLines.length*18+25;
  if(y+summaryHeight>HEIGHT-92)nextPage(false);
  const left=MARGIN+284;
  for(const row of invoice.amounts){
    const label=wrap(ctx,row.label,RIGHT-left-145,12);
    const h=Math.max(31,label.length*16+10);
    if(y+h>HEIGHT-105)nextPage(false);
    label.forEach((l,i)=>text(ctx,l,left+8,y+6+i*16,12,INK));
    text(ctx,money(row.value),RIGHT-10,y+6,13,INK,false,"right");y+=h;
  }
  if(y+60>HEIGHT-105)nextPage(false);
  rect(ctx,left,y,RIGHT-left,46,TEAL);
  text(ctx,"GRAND TOTAL ("+invoice.currency+")",left+10,y+16,13,"#fff",true);
  text(ctx,money(invoice.total),RIGHT-10,y+15,14,"#fff",true,"right");
  y+=68;
  for(const note of notes)for(const line of wrap(ctx,note,RIGHT-MARGIN,12)){
    if(y+20>HEIGHT-105)nextPage(false);
    text(ctx,line,MARGIN,y,12,MUTED);y+=18;
  }
  pages.push(canvas);
  for(let i=0;i<pages.length;i++){
    const pageCanvas=pages[i], pctx=pageCanvas.getContext("2d")!;
    rect(pctx,MARGIN,HEIGHT-65,RIGHT-MARGIN,1,"#e2e8f0");
    text(pctx,"ComputechsLeb  •  Draft invoice",MARGIN,HEIGHT-50,10,MUTED);
    text(pctx,String(i+1)+" / "+pages.length,RIGHT,HEIGHT-50,10,MUTED,false,"right");
    const data=await new Promise<Blob>((resolve,reject)=>pageCanvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not render invoice page.")),"image/png"));
    const image=await pdf.embedPng(await data.arrayBuffer());
    const page=pdf.addPage([595.28,841.89]);
    page.drawImage(image,{x:0,y:0,width:595.28,height:841.89});
    pageCanvas.width=1;pageCanvas.height=1;
  }
  const bytes=await pdf.save();
  const name=(invoice.orderNumber||"order").replace(/[^a-zA-Z0-9_-]/g,"_").slice(0,60);
  return new File([new Uint8Array(bytes)],"ComputechsLeb_Invoice_"+name+".pdf",{type:"application/pdf"});
}
