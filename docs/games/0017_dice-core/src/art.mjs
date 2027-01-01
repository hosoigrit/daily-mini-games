// Grid cells are sampled with a small inset so adjacent images cannot bleed.
export const frames={12:[3,2],13:[6,3],14:[2,4],15:[4,3]}
export function frame(source,id,index,css=''){
 const [w,h]=frames[id]
 const x=index%w,y=Math.floor(index/w)
 return '<span aria-hidden="true" class="tile '+css+'" style="background-image:url('+source+');background-size:'+w*101+'% '+h*101+'%;background-position:'+((x*101+.5)/(101*w-100)*100)+'% '+((y*101+.5)/(101*h-100)*100)+'%"></span>'
}
const marks=[
 'M4 4L20 20M4 20L20 4M4 15l5 5m6 0 5-5',
 'M12 2v5m0 10v5M2 12h5m10 0h5M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M11 12h2',
 'M12 2Q13 9 7 11L6 8Q-1 22 12 22T18 6L16 10Z',
 'M10 3L3 6Q3 17 10 21L8 13l4-4ZM15 3l6 3q0 11-8 15l3-9-3-3z',
 'M3 4h17l-4 8H8ZM12 12v10M6 6l3 4',
 'M3 12h17l-8-8m8 8-8 8M4 7h4M4 17h4',
 'M12 2l9 4q0 12-9 16Q3 18 3 6z',
 'M3 5l17 7-17 7m7-14L3 5l4 6M20 3v18',
 'M12 2L3 7v10l9 5 9-5V7zM12 7l5 3v4l-5 3-5-3v-4z',
 'M3 21V4h4v4h3V4h4v4h3V4h4v17h-6v-6H9v6z',
 'M12 2l9 4q0 12-9 16Q3 18 3 6zM12 7v5l4 2',
 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 5v14M5 12h14',
 'M12 21C-8 8 6-2 12 7 18-2 32 8 12 21Z',
 'M2 5l5 15 3-11h4l3 11 5-15z',
 'M12 2v9M7 5a9 9 0 1 0 10 0',
 'M12 22V11Q4 13 3 4q9 0 9 7Q12 3 22 3q-1 10-10 8',
 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 'M12 21C-8 8 6-2 12 7 18-2 32 8 12 21ZM8 12h8m-4-4v8',
 'M7 6h1m8 0h1M7 12h1m8 0h1M7 18h1m8 0h1',
 'M3 10a9 9 0 1 1 3 9M3 4v6h6M12 6v6h5',
 'M4 6l3-3v16M11 5h10l-7 15',
 'M9 6q-6 6 0 12m6-12q6 6 0 12M5 3q-8 9 0 18M19 3q8 9 0 18M12 11v2',
 'M3 3h12v12H3zM9 15v6h12V9h-6',
 'M5 10h14v11H5zM8 10V6a4 4 0 1 1 8 0v4M12 14v3',
 'M5 6h14v15H5zM9 2h6M8 14h8m-4-4v8',
 'M4 13l8-9 8 9M4 20l8-9 8 9',
 'M12 1l2 8 8-4-5 8 5 5-8-1-2 6-3-7-8 2 6-6-4-7 7 4z',
 'M4 9a9 9 0 1 1 0 6M3 3v6h6M14 6l-5 7h5l-3 5',
 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l7 7M6 10h8',
 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M2 18Q1 9 21 6q0 9-19 12',
 'M1 12h22M12 1v22M3 3l18 18M3 21L21 3M12 6l6 6-6 6-6-6z',
 'M12 2l9 4q0 12-9 16Q3 18 3 6zM12 7v10M7 12h10',
 'M3 9a9 9 0 1 1 0 6M3 3v6h6M12 6v6l4 2']
export function emblem(n){
 const color=['#ff9ea6','#6ceaff','#77ffd4','#c894ff','#f9d684','#93bbff'][Math.floor((n-1)/6)]
 return '<svg class="emblem" viewBox="0 0 48 48" fill="none" style="color:'+color+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="7" width="36" height="36" rx="8" fill="#11162d"/><rect x="8" y="8" width="32" height="32" rx="7" opacity=".6"/><path d="M14 2v4m10-4v4m10-4v4M14 43v3m10-3v3m10-3v3M2 14h4m-4 10h4m-4 10h4m36-20h4m-4 10h4m-4 10h4"/><path transform="translate(12 12)" stroke-width="'+(n===19?3:2)+'" d="'+marks[n-1]+'"/></svg>'
}
