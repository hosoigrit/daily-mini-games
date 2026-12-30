// All geometry uses the same 360 by 640 playfield. Half-open edges.
export const quad=(x,y,r,b)=>[[x,y],[r,y],[r,b],[x,b]]
export function inside(poly,x,y){
 let hit=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j]
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit
 }
 return hit
}
export function topHit(items,x,y){
 for(let i=items.length-1;i>=0;i--)if(inside(items[i].poly,x,y))return items[i]
}
export function zones(id,front){
 const shadow=id==='B12'&&front,feet=front&&id[0]==='C'
 return {face:quad(.15,.06,.85,.65),body:quad(0,0,1,1),
 feet:feet?quad(.15,.69,.85,1):[],shadow:shadow?quad(.38,0,1,1):[],
 essential:quad(0,0,1,1),protected:quad(0,0,1,1),
 tap:quad(shadow?0:.16,.03,shadow?1:.84,.97)}
}
export function plan(id,count,width,random){
 const min=44*360/width,travel=id==='B09'||id==='C03'?9:0
 for(const n of [40,30,20,12,8].filter(v=>v<=count&&(v===8)===(count===8))){
  const cols=n>=30?5:n===20?4:3,dy=450/Math.ceil(n/cols)
  if(dy<min+2*travel+2||360/cols<min+2)continue
  for(let trial=0;trial<=12;trial++){
   const slots=[]
   for(let j=0;j<n;j++){
    const front=n===8&&j>=6,row=Math.floor(j/cols),cw=front?180:360/cols
    const x=front?(j===6?90:270):cw*(j%cols+.5)
    const offset=trial===12||front?0:(random()-.5)*4
    const y=front?488:120+(row+.5)*dy+offset
    const h=front?163:Math.min(dy-2*travel-2,cw-2)
    const w=Math.min(cw-2,h*1.2963)
    const radius=Math.max(min,h)/2+travel
    const low=y-radius,high=y+radius
    if(low<115||high>571||slots.some(p=>Math.abs(p.x-x)<(cw+p.cw)/2-.01&&p.high>low))break
    slots.push({x,y,w,h,cw,low,high,front})
   }
   if(slots.length===n)return {slots,trial,n}
  }
 }
 return null
}
