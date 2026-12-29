import {sweep} from './collision.js'
export const moving=(o,t)=>({...o,x:o.x+o.range*Math.sin(t*2*Math.PI/o.period)})
export function contact(s,u,v){
 const l=s.level,c=sweep(s.x,s.y,u,v)
 for(const h of l.hazards)c.poly(h.points,h,0)
 for(const a of l.stars)if(!s.stars.includes(a.id))c.circle(a.x,a.y,25,a,1)
 c.rect(l.goal,2)
 if(!s.lock)for(const a of l.portals)c.circle(a.x,a.y,31,a,3)
 for(const o of l.platforms)o.points?c.line(...o.points.flat(),o):c.rect(o)
 for(const a of l.movingPlatforms)c.rect(moving(a,s.t))
 for(const edge of [[0,72,0,570],[360,72,360,570],[0,72,360,72]])c.line(...edge,{kind:'wall'})
 return c.result()
}
