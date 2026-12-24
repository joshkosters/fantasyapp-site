// Where to watch, US only. Kept apart from the chart and everyone's ticks, so editing this can't affect either.
// IMDb id | title (for reading only) | checked on | subscription | free with ads | library card | rent | buy | note
// Prices go after the service name. No price means the service had it but the price wasn't confirmed.
const WATCH=new Map(`
0108052|Schindler's List|2026-12-23||||Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99||
0060196|The Good, the Bad and the Ugly|2026-12-23||||Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99, Plex 3.99, Spectrum 3.99||
0047478|Seven Samurai|2026-12-23||Tubi|Kanopy|Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99||
0317248|City of God|2026-12-23|||Kanopy|JustWatch 3.99, Spectrum 3.99, Amazon 4.99, Apple TV 5.99, Fandango at Home 5.99|Apple TV 4.99|
0118799|Life Is Beautiful|2026-12-23||YouTube|Kanopy|JustWatch 3.99, Amazon 5.99, Apple TV 5.99, Fandango at Home 5.99|Apple TV 4.99|
0103064|Terminator 2: Judgment Day|2026-12-23|||Kanopy|Amazon 3.99, Plex 3.99, Apple TV 5.99, Fandango at Home 5.99|Apple TV 4.99|
0245429|Spirited Away|2026-12-23||||Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99, Plex 3.99||
0253474|The Pianist|2026-12-23||Tubi|Kanopy|Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99||
6019206|Kill Bill: The Whole Bloody Affair|2026-12-23|Lionsgate+, MovieSphere+|||Amazon 5.99, Fandango at Home 5.99, Plex 5.99, Apple TV 7.99||The two subscriptions are paid add-ons inside Prime Video. It was due to leave them around December 30.
0095327|Grave of the Fireflies|2026-12-23|Netflix|||Amazon||
0056058|Harakiri|2026-12-23||||Amazon 3.99, Apple TV 3.99||
0095765|Cinema Paradiso|2026-12-23|||Kanopy|Amazon 4.99, Apple TV 4.99, Fandango at Home 4.99||
0110413|Léon: The Professional|2026-12-23||Tubi||Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99, Plex 3.99, FlixFling 3.99||
0034583|Casablanca|2026-12-23|HBO Max|||Spectrum 3.99, Amazon 4.99, Apple TV 5.99, Fandango at Home 5.99|Apple TV 4.99|
1675434|The Intouchables|2026-12-23||Prime Video, Tubi||Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99||
0047396|Rear Window|2026-12-23||||Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99||Prime Video includes the 1998 remake, not this one. These prices came from an older listing.
0027977|Modern Times|2026-12-23|Prime Video, HBO Max|||Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99||
0064116|Once Upon a Time in the West|2026-12-23||YouTube||Spectrum 3.99, Amazon 4.99, Apple TV 4.99, Fandango at Home 4.99||
0910970|WALL·E|2026-12-23|Disney+|||Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99||
0021749|City Lights|2026-12-23|Prime Video, HBO Max|Tubi||Amazon 2.99, Apple TV 3.99, Fandango at Home||These prices came from an older listing.
0405094|The Lives of Others|2026-12-23||||Amazon 3.99, Apple TV 3.99, Fandango at Home 3.99, FlixFling 3.99||
`.trim().split('\n').map(r=>{
  const [id,,date,...f]=r.split('|'),list=s=>s?s.split(', ').map(x=>{const [,name,price]=x.match(/^(.+?)(?: (\d+\.\d\d))?$/);return {name,price:price&&+price}}):[];
  return [id,{date,sub:list(f[0]),free:list(f[1]),lib:list(f[2]),rent:list(f[3]),buy:list(f[4]),note:f[5]}]}));
