// IMDb Top 250 in chart order, read from imdb.com/chart/top. Ticks are saved by IMDb id, so replacing this list keeps them.
// id | title | year | rating | votes (thousands) | minutes | certificate | genre letters
const CHART_DATE='December 22, 2026';
const GENRES='Action,Adventure,Animation,Biography,Comedy,Crime,Drama,Family,Fantasy,Film-Noir,History,Horror,Music,Musical,Mystery,Romance,Sci-Fi,Sport,Thriller,War,Western'.split(',');
const MOVIES=`0111161|The Shawshank Redemption|1994|9.3|3277|142|R|g
0068646|The Godfather|1972|9.2|2280|175|R|fg
0468569|The Dark Knight|2008|9.1|3263|152|PG-13|afg
0071562|The Godfather Part II|1974|9|1529|202|R|fg
0167260|The Lord of the Rings: The Return of the King|2003|9|2216|201|PG-13|bgi
0050083|12 Angry Men|1957|9|1017|96|Approved|fg
0108052|Schindler's List|1993|9|1618|196|R|dgk
0120737|The Lord of the Rings: The Fellowship of the Ring|2001|8.9|2262|178|PG-13|bgi
0110912|Pulp Fiction|1994|8.8|2491|154|R|fg
0167261|The Lord of the Rings: The Two Towers|2002|8.8|2004|179|PG-13|bgi
0060196|The Good, the Bad and the Ugly|1966|8.8|909|178|R|bgu
0109830|Forrest Gump|1994|8.8|2562|141|PG-13|gp
1375666|Inception|2010|8.8|2901|148|PG-13|bqs
0137523|Fight Club|1999|8.8|2695|139|R|fgs
0080684|Star Wars: Episode V - The Empire Strikes Back|1980|8.7|1538|124|PG|biq
0133093|The Matrix|1999|8.7|2302|136|R|aq
0816692|Interstellar|2014|8.7|2650|169|PG-13|bq
0099685|GoodFellas|1990|8.7|1429|145|R|dfg
0073486|One Flew Over the Cuckoo's Nest|1975|8.6|1177|133|R|g
0114369|Seven|1995|8.6|2087|127|R|fgo
0038650|It's a Wonderful Life|1946|8.6|568|130|PG|ghi
0102926|The Silence of the Lambs|1991|8.6|1773|118|R|fgl
0120815|Saving Private Ryan|1998|8.6|1678|169|R|gt
0047478|Seven Samurai|1954|8.6|409|207|Not Rated|ag
0120689|The Green Mile|1999|8.6|1603|189|R|fgi
0317248|City of God|2002|8.6|890|130|R|fg
0118799|Life Is Beautiful|1997|8.6|831|116|PG-13|egp
0103064|Terminator 2: Judgment Day|1991|8.6|1315|137|R|abq
0088763|Back to the Future|1985|8.5|1493|116|PG|beq
0076759|Star Wars: Episode IV - A New Hope|1977|8.6|1603|121|PG|abi
0172495|Gladiator|2000|8.5|1901|155|R|abg
0245429|Spirited Away|2001|8.6|998|124|PG|cbh
0253474|The Pianist|2002|8.5|1036|150|R|dgm
6751668|Parasite|2019|8.5|1216|132|R|gs
6019206|Kill Bill: The Whole Bloody Affair|2004|8.6|75|253|Unrated|afs
0095327|Grave of the Fireflies|1988|8.5|404|88|Not Rated|cgt
0056058|Harakiri|1962|8.6|96|133|Not Rated|go
0110357|The Lion King|1994|8.5|1290|88|G|cbg
0054215|Psycho|1960|8.5|802|109|R|glo
0407887|The Departed|2006|8.5|1596|151|R|fgs
2582802|Whiplash|2014|8.5|1199|106|R|gm
0482571|The Prestige|2006|8.5|1649|130|PG-13|goq
0120586|American History X|1998|8.5|1296|119|R|fg
9362722|Spider-Man: Across the Spider-Verse|2023|8.5|568|140|PG|cab
0095765|Cinema Paradiso|1988|8.5|324|174|PG|gp
0110413|Léon: The Professional|1994|8.5|1377|110|R|afg
0034583|Casablanca|1942|8.5|666|102|PG|gpt
1675434|The Intouchables|2011|8.5|1053|112|R|eg
0114814|The Usual Suspects|1995|8.5|1267|106|R|fgo
1853728|Django Unchained|2012|8.5|1933|165|R|gu
0078748|Alien|1979|8.4|1087|117|R|lq
0047396|Rear Window|1954|8.4|579|112|PG|gos
0027977|Modern Times|1936|8.5|290|87|G|egp
0064116|Once Upon a Time in the West|1968|8.5|390|145|PG-13|gu
0910970|WALL·E|2008|8.4|1355|98|G|cbh
0078788|Apocalypse Now|1979|8.4|784|147|R|got
0021749|City Lights|1931|8.5|220|87|G|egp
4154756|Avengers: Infinity War|2018|8.4|1439|149|PG-13|abq
0209144|Memento|2000|8.4|1472|113|R|os
15239678|Dune: Part Two|2024|8.4|830|166|PG-13|abg
0082971|Raiders of the Lost Ark|1981|8.4|1129|115|PG|b
4633694|Spider-Man: Into the Spider-Verse|2018|8.4|830|117|PG|cab
0405094|The Lives of Others|2006|8.4|450|137|R|gos
0051201|Witness for the Prosecution|1957|8.4|167|116|Approved|fgo
0043014|Sunset Boulevard|1950|8.4|266|110|Approved|gj
0050825|Paths of Glory|1957|8.4|245|88|Approved|gt
0361748|Inglourious Basterds|2009|8.4|1837|153|R|gt
0032553|The Great Dictator|1940|8.4|262|125|G|egt
0081505|The Shining|1980|8.4|1259|146|R|gl
0057565|High and Low|1963|8.4|75|143|Not Rated|fgo
0090605|Aliens|1986|8.4|855|137|R|abl
4154796|Avengers: Endgame|2019|8.4|1525|186|PG-13|abq
0119217|Good Will Hunting|1997|8.4|1260|126|R|gp
23849204|12th Fail|2023|8.6|181|147||dg
2380307|Coco|2017|8.4|739|105|PG|cbg
0114709|Toy Story|1995|8.3|1211|81|G|cbe
1345836|The Dark Knight Rises|2012|8.4|2046|164|PG-13|afg
0086879|Amadeus|1984|8.4|477|180|PG|dgm
5311514|Your Name.|2016|8.4|413|106||cgi
33175825|Attack on Titan: The Last Attack|2024|8.9|43|144||cab
1187043|3 Idiots|2009|8.4|495|170|PG-13|eg
0112573|Braveheart|1995|8.3|1180|178|R|gt
0119698|Princess Mononoke|1997|8.3|497|133|PG-13|cbi
0082096|Das Boot|1981|8.3|292|149||gt
0364569|Oldboy|2003|8.3|742|120|R|ago
0057012|Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb|1964|8.3|558|95|PG|et
0169547|American Beauty|1999|8.3|1295|122|R|g
8267604|Capernaum|2018|8.4|129|126|R|g
0045152|Singin' in the Rain|1952|8.3|288|103|G|enp
0087843|Once Upon a Time in America|1984|8.3|416|229|R|fg
33764258|The Odyssey|2026|8.3|639|173|R|abg
7286456|Joker|2019|8.3|1744|122|R|gs
0435761|Toy Story 3|2010|8.3|1000|103|G|cbe
0086190|Star Wars: Episode VI - Return of the Jedi|1983|8.3|1233|131|PG|abi
1255953|Incendies|2010|8.3|266|131|R|got
0091251|Come and See|1985|8.3|129|142|Not Rated|gst
0180093|Requiem for a Dream|2000|8.3|993|102|NC-17|g
0044741|Ikiru|1952|8.3|105|143|Not Rated|g
2106476|The Hunt|2012|8.3|425|115|R|g
0338013|Eternal Sunshine of the Spotless Mind|2004|8.3|1206|108|R|gpq
0053604|The Apartment|1960|8.3|226|125|Approved|egp
0056172|Lawrence of Arabia|1962|8.3|350|227|Approved|bdg
0113277|Heat|1995|8.3|829|170|R|afg
0086250|Scarface|1983|8.3|1047|170|R|fg
1049413|Up|2009|8.3|1268|96|PG|cbe
0105236|Reservoir Dogs|1992|8.2|1191|99|R|fgs
0062622|2001: A Space Odyssey|1968|8.3|800|149|G|bq
0036775|Double Indemnity|1944|8.3|185|107|Approved|fgj
0986264|Like Stars on Earth|2007|8.3|239|162|PG|gh
0053125|North by Northwest|1959|8.2|374|136|Approved|abg
0093058|Full Metal Jacket|1987|8.2|867|116|R|gt
1832382|A Separation|2011|8.3|282|123|PG-13|g
0095016|Die Hard|1988|8.2|1051|132|R|as
31514146|I Swear|2025|8.3|80|120|R|dg
0097576|Indiana Jones and the Last Crusade|1989|8.2|878|127|PG-13|b
0056592|To Kill a Mockingbird|1962|8.2|355|129|Approved|fg
0022100|M|1931|8.3|186|99|Passed|fos
0211915|Amélie|2001|8.2|852|122|R|ep
0052357|Vertigo|1958|8.2|466|128|PG|ops
0033467|Citizen Kane|1941|8.2|500|119|PG|go
0070735|The Sting|1973|8.2|309|129|PG|efg
2056785|Wildwood|2026|8.4|49|130|PG-13|cbi
0120382|The Truman Show|1998|8.2|1426|103|PG|eg
0993846|The Wolf of Wall Street|2013|8.2|1846|180|R|def
1130884|Shutter Island|2010|8.2|1706|138|R|os
0066921|A Clockwork Orange|1971|8.2|952|136|R|fq
8579674|1917|2019|8.2|796|119|R|gt
0017136|Metropolis|1927|8.2|205|150|Passed|gq
0208092|Snatch|2000|8.2|993|102|R|ef
0363163|Downfall|2004|8.2|407|156|R|dgk
6966692|Green Book|2018|8.2|716|130|PG-13|deg
0119488|L.A. Confidential|1997|8.2|669|138|R|fgo
5074352|Dangal|2016|8.3|252|161|Not Rated|adg
0040522|Bicycle Thieves|1948|8.2|195|89|Not Rated|g
0107290|Jurassic Park|1993|8.2|1211|127|PG-13|bq
0055031|Judgment at Nuremberg|1961|8.3|99|179|Approved|gkt
0372784|Batman Begins|2005|8.2|1761|140|PG-13|afg
15398776|Oppenheimer|2023|8.2|1121|180|R|dgk
0059578|For a Few Dollars More|1965|8.2|306|132|R|gu
0469494|There Will Be Blood|2007|8.2|727|158|R|g
8503618|Hamilton|2020|8.3|145|160|PG-13|dgk
0053291|Some Like It Hot|1959|8.2|310|121|Approved|emp
0058625|Woman in the Dunes|1964|8.4|28|147|Not Rated|gs
0075314|Taxi Driver|1976|8.2|1053|114|R|fg
10272386|The Father|2020|8.2|254|97|PG-13|go
0167404|The Sixth Sense|1999|8.2|1184|107|PG-13|gos
0042192|All About Eve|1950|8.2|152|138|Approved|g
0012349|The Kid|1921|8.2|148|68|Passed|egh
0089881|Ran|1985|8.2|157|160|R|agt
1392214|Prisoners|2013|8.2|976|153|R|fgo
0084787|The Thing|1982|8.2|546|109|R|loq
0477348|No Country for Old Men|2007|8.2|1228|122|R|fgs
0112641|Casino|1995|8.2|634|178|R|fg
1745960|Top Gun: Maverick|2022|8.2|918|130|PG-13|ag
0266697|Kill Bill: Vol. 1|2003|8.2|1337|111|R|afs
0457430|Pan's Labyrinth|2006|8.2|759|118|R|git
0105695|Unforgiven|1992|8.2|476|130|R|gu
0268978|A Beautiful Mind|2001|8.2|1071|135|PG-13|dgo
0347149|Howl's Moving Castle|2004|8.2|528|119|PG|cbh
4729430|Klaus|2019|8.2|250|96|PG|cbe
0040897|The Treasure of the Sierra Madre|1948|8.2|144|126|Approved|bgu
0266543|Finding Nemo|2003|8.2|1235|100|G|cbe
12042730|Project Hail Mary|2026|8.2|634|156|PG-13|beq
0080678|The Elephant Man|1980|8.2|287|124|PG|dg
0055630|Yojimbo|1961|8.2|146|110|Not Rated|ags
0057115|The Great Escape|1963|8.2|282|172|Approved|bgs
32820897|Demon Slayer: Kimetsu No Yaiba Infinity Castle|2025|8.3|93|155|R|cab
0071853|Monty Python and the Holy Grail|1975|8.1|612|91|PG|bei
0046912|Dial M for Murder|1954|8.1|209|105|PG|fgo
1305806|The Secret in Their Eyes|2009|8.2|248|129|R|gop
0031381|Gone with the Wind|1939|8.2|361|238|G|gpt
0120735|Lock, Stock and Two Smoking Barrels|1998|8.1|659|107|R|ef
0264464|Catch Me If You Can|2002|8.1|1280|141|PG-13|dfg
0071315|Chinatown|1974|8.1|383|130|R|gos
0434409|V for Vendetta|2005|8.1|1265|132|R|agq
0097165|Dead Poets Society|1989|8.1|681|128|PG|eg
1201607|Harry Potter and the Deathly Hallows: Part 2|2011|8.1|1075|130|PG-13|bhi
2096673|Inside Out|2015|8.1|943|95|PG|cbe
0117951|Trainspotting|1996|8.1|780|93|R|fg
5027774|Three Billboards Outside Ebbing, Missouri|2017|8.1|623|115|R|efg
0346336|The Best of Youth|2003|8.4|29|374|R|gp
0072684|Barry Lyndon|1975|8.1|212|185|PG|bgt
0050212|The Bridge on the River Kwai|1957|8.1|254|161|PG|bgt
0052618|Ben-Hur|1959|8.1|275|212|G|bg
0042876|Rashomon|1950|8.1|200|88|Not Rated|fgo
29623480|The Wild Robot|2024|8.1|245|102|PG|cbh
2119532|Hacksaw Ridge|2016|8.1|707|139|R|dgk
0382932|Ratatouille|2007|8.1|978|111|G|cbe
1291584|Warrior|2011|8.1|537|140|PG-13|agr
1392190|Mad Max: Fury Road|2015|8.1|1232|120|R|abq
0405159|Million Dollar Baby|2004|8.1|779|132|PG-13|gr
0118849|Children of Heaven|1997|8.2|92|89|PG|ghr
0116282|Fargo|1996|8.1|806|98|R|fgs
0096283|My Neighbor Totoro|1988|8.1|445|86|G|cbh
1205489|Gran Torino|2008|8.1|876|116|R|g
0892769|How to Train Your Dragon|2010|8.1|918|98|PG|cab
2024544|12 Years a Slave|2013|8.1|800|134|R|dgk
0353969|Memories of Murder|2003|8.1|281|131|TV-MA|fgo
0081398|Raging Bull|1980|8.1|418|129|R|dgr
2278388|The Grand Budapest Hotel|2014|8.1|996|99|R|eg
0198781|Monsters, Inc.|2001|8.1|1102|92|G|cbe
0112471|Before Sunrise|1995|8.1|389|101|R|egp
0083658|Blade Runner|1982|8.1|902|117|R|agq
1950186|Ford v Ferrari|2019|8.1|596|152|PG-13|adg
2267998|Gone Girl|2014|8.1|1200|149|R|gos
0073195|Jaws|1975|8.1|757|124|PG|bgl
30472557|Chainsaw Man - The Movie: Reze Arc|2025|8.3|76|100|R|cab
0107207|In the Name of the Father|1993|8.1|206|133|R|dfg
10872600|Spider-Man: No Way Home|2021|8.1|1099|148|PG-13|abi
5323662|A Silent Voice: The Movie|2016|8.2|155|130|Not Rated|cg
3011894|Wild Tales|2014|8.1|244|122|R|egs
0978762|Mary and Max|2009|8.1|205|92|Not Rated|ceg
0015864|The Gold Rush|1925|8.1|130|95|Approved|beg
0015324|Sherlock Jr.|1924|8.1|68|45|Passed|aep
0075148|Rocky|1976|8.1|714|120|PG|gr
0325980|Pirates of the Caribbean: The Curse of the Black Pearl|2003|8.1|1358|143|PG-13|abi
3315342|Logan|2017|8.1|952|137|R|agq
0077416|The Deer Hunter|1978|8.1|393|183|R|gt
0046268|The Wages of Fear|1953|8.1|75|156|Not Rated|bgs
0017925|The General|1926|8.1|107|78|Passed|abe
0031679|Mr. Smith Goes to Washington|1939|8.1|131|129|Approved|eg
26548265|Maharaja|2024|8.3|89|141||afg
0059742|The Sound of Music|1965|8.1|299|174|G|dgh
0046438|Tokyo Story|1953|8.1|80|137|Not Rated|g
15097216|Jai Bhim|2021|8.6|238|164|TV-MA|fg
0113247|La haine|1995|8.1|235|98|Not Rated|fg
1895587|Spotlight|2015|8.1|545|129|R|dfg
0088247|The Terminator|1984|8.1|1029|107|R|abq
0036868|The Best Years of Our Lives|1946|8.1|78|170|Approved|gpt
0050986|Wild Strawberries|1957|8.1|127|92|Not Rated|gp
0041959|The Third Man|1949|8.1|199|104|Approved|gjo
0317705|The Incredibles|2004|8|927|115|PG|cab
0047296|On the Waterfront|1954|8.1|184|108|Approved|fgs
1028532|Hachi: A Dog's Tale|2009|8.1|352|93|G|dgh
0118715|The Big Lebowski|1998|8.1|930|117|R|ef
0129167|The Iron Giant|1999|8.1|269|86|PG|cab
0381681|Before Sunset|2004|8.1|323|80|R|gp
0070047|The Exorcist|1973|8.1|512|122|R|l
0395169|Hotel Rwanda|2004|8.1|397|121|PG-13|dgk
3170832|Room|2015|8.1|488|118|R|gs
0091763|Platoon|1986|8|481|120|R|gt
0058946|The Battle of Algiers|1966|8.1|78|121|Not Rated|gt
1979320|Rush|2013|8.1|572|123|R|dgr
0032138|The Wizard of Oz|1939|8.1|477|102|G|bhi
0092005|Stand by Me|1986|8.1|500|89|R|bg
0050976|The Seventh Seal|1957|8.1|220|96|Not Rated|gi
4430212|Drishyam|2015|8.2|114|163|Not Rated|fgo
0476735|My Father and My Son|2005|8.2|103|112|Not Rated|g
0019254|The Passion of Joan of Arc|1928|8.1|70|114|Passed|dgk
0242519|Hera Pheri|2000|8.2|83|156|Not Rated|aef`.split('\n').map((r,i)=>{const [id,title,year,rating,votes,mins,cert,g]=r.split('|');return {id,title,pos:i+1,year:+year,rating:+rating,votes:+votes,mins:+mins,cert,genres:[...g].map(c=>GENRES[c.charCodeAt(0)-97])}});
