export function start(level){
 return {level,...level.spawn,safe:level.spawn,vx:0,vy:0,t:0,mode:'ready',air:1,shots:0,stars:[],events:[],lock:0,rest:0}
}
export function rescue(s){
 Object.assign(s,s.safe,{vx:0,vy:0,mode:'ready',rest:0,ride:null,lock:0})
}
