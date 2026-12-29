export function mochi(c,x,y,r,ch,pose='',angle=0,a=1,b=1,crown=false){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(r*a/40,r*b/40)
 c.fillStyle=ch.color;c.strokeStyle='#54371425';c.lineWidth=2
 c.beginPath();c.moveTo(-44,9)
 if(ch.name==='みん')c.bezierCurveTo(-53,-28,-30,-46,-7,-31)
 else c.bezierCurveTo(-42,-10,-22,-35,6,-35)
 c.bezierCurveTo(36,-38,45,-9,43,10)
 if(ch.name==='ぴこ')c.bezierCurveTo(53,27,28,39,11,30)
 c.bezierCurveTo(39,36,-42,43,-44,9);c.fill();c.stroke()
 c.fillStyle=c.strokeStyle='#242221';c.lineWidth=3.6;c.lineCap='round'
 for(let u of [9,22]){
  c.beginPath()
  if(pose==='happy')c.arc(u,-5,4,Math.PI,2*Math.PI)
  else if(pose==='ouch'){c.moveTo(u-3,-10);c.lineTo(u+2,-7);c.lineTo(u-3,-4)}
  else c.ellipse(u,-7,2.7,pose==='blink'?1:5,0,0,7)
  if(pose==='happy'||pose==='ouch')c.stroke();else c.fill()
 }
 if(crown){c.fillStyle='#ffbc18';c.beginPath();c.moveTo(-11,-34);for(let p of [[-16,-51],[-5,-44],[2,-56],[10,-44],[20,-51],[15,-33]])c.lineTo(...p);c.fill()}
 c.restore()
}
export function portrait(ch){
 let e=document.createElement('canvas');e.width=240;e.height=200;mochi(e.getContext('2d'),120,104,97,ch,'',-.22);return e.toDataURL()
}
