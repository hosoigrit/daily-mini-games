export function point(x,y,b){
 return [(x-b.left)*360/b.width,(y-b.top)*640/b.height]
}
export function legal([x,y]){return x>=0&&x<360&&y>=72&&y<560}
export function can(s,a,ms){
 const d=Math.hypot(s.x-a[0],s.y-a[1])
 return legal(a)&&(s.mode==='ready'?d<=27:s.mode==='fly'&&s.air&&ms>=180&&d>27)
}
export function shoot(s,a,b,ms=0){
 const x=a[0]-b[0],y=a[1]-b[1],d=Math.hypot(x,y)
 if(!can(s,a,ms)||!legal(b)||d<=8)return false
 const k=8*Math.min(110,d)/d
 if(s.mode==='fly')s.air--
 Object.assign(s,{vx:x*k,vy:y*k,shots:s.shots+1,mode:'fly',rest:0,ride:null})
 s.events.push('launch')
 return true
}
