export const worlds=['はじまりの丘','ぷるぷるの森','ふわふわ雲海','おほしさまの宇宙']
export const load=name=>fetch('./data/'+name+'.json').then(r=>r.json())
