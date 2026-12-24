const icons = {
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15',
 book:'M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5Q17 2 12 6v14',
 chat:'M20 13a8 8 0 0 1-8 7q-2 0-4-.8L3 21l1.6-5A8 8 0 0 1 12 4m6-3v8m-4-4h8M8 12h.1m3.6 0h.1m3.6 0h.1',
 cloud:'M6 18a5 5 0 1 1 0-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1-1 9M9 16l3 3 5-6',
 offline:'M2 2l20 20M7 18a5 5 0 0 1-2-10M10 5a6 6 0 0 1 10 5 5 5 0 0 1 1 7',
 play:'M7 4l13 8-13 8Z', stop:'M6 6h12v12H6Z', bolt:'M14 2 4 14h7l-1 8L20 10h-7Z',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 listen:'M3 16v-4a9 9 0 0 1 18 0v4M3 14a2 2 0 0 1 2-2h2v9H5a2 2 0 0 1-2-2Zm18 0a2 2 0 0 0-2-2h-2v9h2a2 2 0 0 0 2-2Z',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-4 0h8',
 edit:'M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M18 2l4 4-11 11-5 1 1-5Z',
 volume:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
 save:'M6 3h12v18l-6-4-6 4Z',
 mark:'M5 12l5 5L20 6', close:'M6 6l12 12M6 18 18 6', next:'M9 5l7 7-7 7', prev:'M15 5l-7 7 7 7',
 copy:'M9 9h12v12H9ZM15 6V3H3v12h3',
 check:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M8 12l3 3 5-6',
 retry:'M4 5v5h5M4 10A8.5 8.5 0 1 1 5 17',
 download:'M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5',
 career:'M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm5-2V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-13 5h18',
 spark:'M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2Z',
 upload:'M12 15V3m-4 4 4-4 4 4M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
 sun:'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4',
 moon:'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z',
 sliders:'M4 7h10m4 0h2M4 17h4m4 0h8M14 5v4m-6 6v4'
};
function icon(name, size = 20, solid = false) {
  return '<svg class="ic" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(solid?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[name]+'"/></svg>';
}
const flame = '<svg width="22" height="25" viewBox="0 0 24 26" aria-hidden="true"><path d="M13 1c1 7-8 9-5 14-3-1-3-4-3-4-9 16 17 20 17 5 0-5-4-9-4-9s0 4-2 4c2-6-3-10-3-10Z" fill="#ff7738"/><path d="M12 24c-6-2-4-7 1-11 0 4 4 3 4 7q0 4-5 4" fill="#ffc147"/></svg>';
