// Hand-drawn marks for the on-screen controls, chart and printable pieces.
const bits={
  boat:'<path fill="#f2a833" d="M29 4 12 8l17 5z"/><path d="M30 6v42" stroke="#14354b" stroke-width="2.2"/><path fill="#ed4e2f" d="M27 11 4 43l23-3z"/><path fill="#b5301d" d="m4 43 23-3V29z"/><path fill="#ffe5a5" stroke="#b97430" stroke-width="1" d="M34 15v25l24 3z"/><path fill="#ffbd55" d="m34 40 24 3-24-8z"/><path fill="#18394c" d="M1 46h62L51 58H14z"/><path fill="#eb5835" d="m1 46 4 4h54l4-4z"/><path fill="#2c8592" d="M11 61h43l-6 2H18z"/>',
  buoy:'<circle cx="32" cy="12" r="8" stroke="#163749" fill="none" stroke-width="5"/><path d="m25 17-9 25h32l-9-25Z" fill="#ffb827"/><path fill="#233c4b" d="m22 25-4 10h28l-4-10z"/><ellipse cx="32" cy="50" rx="26" ry="10" fill="#183347"/><path fill="#dc6c2b" d="M6 44h52v6H6z"/><ellipse cx="32" cy="44" rx="26" ry="10" fill="#ffc23c"/><path d="M25 17 14 43m25-26 11 26" stroke="#e77716" stroke-width="3"/>',
  house:'<ellipse cx="32" cy="54" rx="31" ry="8" fill="#a06b44"/><path d="M7 27 32 6l24 22v25H7z" fill="#ffbe51"/><path fill="#c66931" d="M8 28h47v4H8z"/><path d="M1 28 32 2l31 26-6 4L32 11 7 32Z" fill="#bf3529"/><path d="M26 53V32h12v21m-26-7V35h8v11m24 0V35h8v11" stroke="#fff3d9" stroke-width="3" fill="#174360"/><circle cx="32" cy="22" r="4" fill="#16455b"/><path d="M25 53h14l6 10H19z" fill="#e6ba7b"/>',
  pines:'<ellipse cx="32" cy="54" rx="31" ry="8" fill="#919e52"/><path d="M29 54V35h6v19M11 55V43h5v12m32 0V43h5v12" fill="#8a5838"/><path fill="#115d50" d="M32 1 19 23h5L14 34h7l-8 12h38L43 34h7L40 23h5Z"/><path fill="#308867" d="M32 1v45h19L43 34h7L40 23h5Z"/><path fill="#598b39" d="M12 20 3 35h4L0 49h24L17 35h4Z"/><path fill="#91a82f" d="M51 21 41 36h4l-7 13h26l-8-13h5Z"/>',
  light:'<path d="M12 60 18 52H47L54 60Z" fill="#a98664"/><path d="m23 22-6 32h30l-6-32Z" fill="#fffae6" stroke="#8d745c" stroke-width="1"/><path d="M21.7 28h20.6l1.3 7H20.4Zm-2.5 14h25.6l1.3 7H18z" fill="#e34130"/><path d="M22 12h20v11H22z" fill="#ffbf3b" stroke="#11374c" stroke-width="2.5"/><path d="M19 12 32 2l13 10H19" fill="#da3926"/><path d="M16 21h32v5H16zm13 34v-9a3 3 0 0 1 6 0v9Z" fill="#15394a"/><path d="m7 13 9 3-10 2m52-5-10 3 11 3" fill="#f5aa2a"/>',
  water:'<circle cx="32" cy="32" r="24" fill="#278c91" stroke="#fff1cc" stroke-width="4"/><path fill="none" stroke="#fffcde" stroke-linecap="round" stroke-width="5" d="M21 32h22M32 21v22"/>',
  mark:'<path fill="#d34529" d="M31 3 4 40l25-5Z"/><path fill="#f29039" d="m31 3 1 32 23 2Z"/><path fill="#163947" d="M4 42h56l-12 9H17z"/><path d="M4 56q7-4 14 0t14 0q7-4 14 0t14 0" stroke="#176866" stroke-linecap="round" fill="none" stroke-width="4"/>',
};
const paths={
  arrow:'M3 12h17m-7-7 7 7-7 7',back:'M21 12H4m7-7-7 7 7 7',
  turn:'M19 10c-1.2-2.5-4-4-7-4-5 0-9 2.5-9 6s4 6 9 6 9-2.6 9-6M14 10h6V4',
  chart:'m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16',
  cube:'M12 2 2.8 7v10l9.2 5 9.2-5V7L12 2Zm0 20V12M3 7l9 5 9-5',
  aim:'M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0',other:'M8 9a4.2 4.2 0 1 1 6 3.7c-1.6.7-2 1.3-2 3.1m0 4.2h.01',viable:'M3 12 9 18 21 5',
  pair:'M2 18v-2c0-2 2-4 5-4s5 2 5 4v2m0 0v-1c0-2.5 2-5 5-5 2.7 0 5 2 5 5v1M7 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6m10 0a3 3 0 1 1 0 6 3 3 0 0 1 0-6',
  book:'M12 6c-3-2.4-6-2.5-10-2v15c4-.6 7-.4 10 2 3-2.4 6-2.6 10-2V4c-4-.5-7-.4-10 2Zm0 0v15',
  open:'M3 17V5h7l2 3h8v4M3 19l3-7h16l-3 7Z',
  close:'m6 6 12 12M6 18 18 6',more:'M11.9 5H12m0 7h.1M12 19h.1',
  download:'M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4',
  up:'M12 16V4m-5 5 5-5 5 5M3 16v4h18v-4',
  print:'M6 8V3h12v5m-12 9H3V8h18v9h-3m-12-3h12v7H6zm11-3h1',
  again:'M3 12a9 9 0 1 1 3 6.7M3 6v6h6',
  mail:'M3 5h18v14H3ZM4 6l8 7 8-7',
  edit:'M4 17 16 4a2.9 2.9 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
  plus:'M12 4v16M4 12h16',info:'M12 11v6m0-10h.01M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0',
  check:'M3 12 9 18 21 5',
  fold:'M3 7v13h18V7H3Zm0 0 9-5 9 5M8 12l4 3 4-3',
  left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 5v2'
};
export function icon(key){
  if(Object.hasOwn(bits,key))return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">'+bits[key]+'</svg>';
  if(!Object.hasOwn(paths,key))throw new Error('Unknown icon '+key);
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+paths[key]+'"/></svg>';
}
