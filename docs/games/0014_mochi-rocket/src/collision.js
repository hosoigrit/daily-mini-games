// Sweep a disc along (u,v) over a normalized time interval.
export function sweep(x,y,u,v){
 let best=null
 function hit(t,n,m,o,p){
  if(t< -1e-7||t>1||best&&(t>best.t+1e-8||Math.abs(t-best.t)<1e-8&&p>=best.p))return
  best={t:Math.max(t,0),n,m,o,p}
 }
 function circle(a,b,r,o,p){
  let i=x-a,j=y-b,d=i*u+j*v,h=i*i+j*j-r*r,k=u*u+v*v
  if(h<=0&&p<4)return hit(0,0,0,o,p)
  if(d>=0||d*d<k*h)return
  let t=h<=0?0:h/(-d+Math.sqrt(d*d-k*h))
  hit(t,(i+t*u)/r,(j+t*v)/r,o,p)
 }
 function line(a,b,c,d,o,p=4){
  circle(a,b,15,o,p);circle(c,d,15,o,p)
  let l=Math.hypot(c-a,d-b),n=(b-d)/l,m=(c-a)/l
  if(n*u+m*v>0){n=-n;m=-m}
  let speed=n*u+m*v,dist=(x-a)*n+(y-b)*m
  if(speed>=-1e-10||dist<0)return
  let t=Math.max(0,(15-dist)/speed),along=((x-a+t*u)*(c-a)+(y-b+t*v)*(d-b))/l
  if(along>=0&&along<=l)hit(t,n,m,o,p)
 }
 function poly(points,o,p){
  points.forEach((a,i)=>line(...a,...points[(i+1)%points.length],o,p))
 }
 function rect(o,p=4){
  let {x:a,y:b,w,h}=o
  poly([[a,b],[a+w,b],[a+w,b+h],[a,b+h]],o,p)
 }
 return {line,circle,rect,poly,result:()=>best}
}
