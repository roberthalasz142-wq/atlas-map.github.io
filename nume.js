const positions={
ISL:[-18.5,65], SWE:[15.2,62], NOR:[9,61.8],FIN:[26.4,64.7],DNK:[9.5,56.3],GBR:[-2.7,54.1],IRL:[-8,53.35],FRA:[2.3,46.6],ESP:[-3.5,39.2],PRT:[-8.1,39.95],DEU:[10.3,51],NLD:[5.6,52.2],BEL:[4.55,50.7],LUX:[6,49.8],CHE:[8.2,46.7],AUT:[14,47.55],ITA:[12.6,43.25],POL:[19.3,51.7],CZE:[15.5,49.7],SVK:[19.65,48.73],HUN:[19.6,47],ROU:[24.6,46.05],MDA:[28.5,47.4],UKR:[32.9,48.7],BLR:[28,53.45],RUS:[42,57.5],LTU:[23.7,55.38],LVA:[25.3,56.75],EST:[25.6,58.64],GRC:[22.3,39.3],BGR:[25.7,42.7],TUR:[34.2,39.15],CYP:[33,35],SRB:[21,44],HRV:[16.4,45.55],SVN:[14.9,46.15],MNE:[19.3,42.85],BIH:[17.8,44.1],ALB:[20,40.86],KOS:[20.8,42.55],MKD:[21.7,41.55],GEO:[43.3,42.3],ARM:[45.3,40.35],AZE:[47.75,40.4],KAZ:[53,48]
}
const features=[]
function group(type,text){
for(let line of text.trim().split('\n')){
 let [n,lon,lat,min,a,size]=line.split('|')
 features.push([type,n,+lon,+lat,+min,+a||0,+size||13])
}}
group('sea',`
Oceanul Atlantic|-22.8|46.7|0|-14|20
Marea Neagră|34|43.2|0|-7|16
Marea Mediterană|6.6|38|0|-5|17
Marea Nordului|2|56.65|0|-13|14
Marea Norvegiei|1|66|0|-13|15
Marea Baltică|19.8|57.5|0|-62|13
Marea Caspică|50.8|42.2|0|64|15
Marea Barents|39|71|0|6|15
Marea Adriatică|16|42.8|0.25|40
Marea Egee|25|38|.27|-10
Marea Tireniană|12|39.6|.23|0
Marea Ionică|18.3|37.2|.22|0
Marea Azov|36.8|46|.36|-12
Marea Albă|37.5|65.8|.32|8
Marea Irlandei|-5.2|53.7|.5|-60
Marea Marmara|28.1|40.68|.9|0
Marea Ligurică|8.65|43.5|.55|0
Oceanul Arctic|12|77|0|0|19
Marea Groenlandei|-10|72|.15|0
Marea Celtică|-8|50.45|.35|0
Marea Scoției|-7|57|.65|0
Marea Balearelor|1.8|40.4|.45|0
Marea Alboran|-3.4|36.05|.5|0
Marea Cretei|25.1|35.98|.55|0
`)
group('mount',`
Alpi|10.35|46.7|0|-10|14
Carpați|24.6|47.65|0|33|13
Pirinei|.42|42.7|0|9|13
Munții Scandinaviei|14.15|65.4|0|-55|13
Caucaz|43|43.4|0|36|14
Ural|59.35|60.2|0|-55|15
Apenini|13.35|42.4|.24|47
Balcani|25.28|42.88|.39|-3
Alpii Dinarici|17.36|43.76|.38|45
Munții Scoției|-4.75|57.13|.4|-22
Pennini|-2.24|54.3|.55|64
Masivul Central|3.12|45.13|.4|-12
Vosgi|7.1|48.18|.85|-70
Jura|6.3|46.7|1|-44
Pădurea Neagră|8.2|48.3|.85|-74
Sudeți|16.35|50.55|.75|25
Tatra|20.05|49.2|.65|0
Alpii Iulieni|13.7|46.4|1.4|0
Munții Cantabrici|-5|43.08|.32|11
Sierra Nevada|-3.33|37.08|.45|10
Serra da Estrela|-7.55|40.3|.58|-34
Carpații Meridionali|24.48|45.49|.73|-5
Carpații Orientali|25.85|46.52|.83|63
Munții Apuseni|22.85|46.51|.8|10
Munții Făgăraș|24.68|45.58|2.4|-5
Munții Bucegi|25.45|45.4|3|70
Retezat|22.86|45.36|2|0
Rodopi|24.5|41.68|.65|10
Rila|23.55|42.14|1.1|0
Pind|21.2|39.55|.55|57
Olimp|22.35|40.08|.8|0
Munții Pontici|38|40.65|.32|15
Taurus|33.3|37|.32|10
Kebnekaise|18.53|67.9|.39|0
Jotunheimen|8.25|61.6|.47|-12
Galdhøpiggen|8.31|61.64|1|0
Mont Blanc|6.87|45.83|.72|-12
Elbrus|42.44|43.35|.65|0
Etna|15|37.75|.62|0
Troodos|32.86|34.94|1|0
Ardeni|5.6|50.2|.93|25
Harz|10.63|51.75|1|0
Durmitor|19|43.14|1|0
`)
group('gulf',`
Golful Biscaya|-5.68|45.65|0|-15
Golful Botnic|20.1|62.7|0|-65
Golful Finic|26.8|59.98|0|1
Golful Riga|23.65|57.72|.3|-15
Golful Gdańsk|18.95|54.63|.4|-12
Golful Odesa|30.89|46.5|.35|0
Golful Lion|4.4|42.7|.3|0
Golful Genova|8.9|44|.38|0
Golful Veneția|12.83|45.15|.52|-10
Golful Trieste|13.55|45.65|1.3|0
Golful Napoli|14.18|40.7|.6|0
Golful Taranto|17.23|39.98|.48|0
Golful Corint|22.6|38.27|.58|0
Golful Valencia|-.04|39.33|.38|0
Golful Cádiz|-7|36.54|.35|0
Golful Kotor|18.64|42.46|1|0
Golful Burgas|27.6|42.5|.65|0
Golful Musura|29.71|45.2|.84|0
Golful Galway|-9.25|53.16|.62|0
Oslofjord|10.6|59.25|.5|-55
Sognefjord|6.6|61.12|.45|-10
Golful Famagusta|34.1|35.2|.8|0
Golful Antalya|30.87|36.4|.36|0
`)
group('strait',`
Str. Gibraltar|-5.55|35.97|0|0
Bosfor|29.06|41.11|0|0
Dardanele|26.43|40.21|.23|-15
Canalul Mânecii|-1.7|50.16|0|-7
Str. Dover|1.45|51|.4|-20
Str. Messina|15.6|38.22|0|0
Str. Otranto|18.86|40|.28|45
Str. Kerci|36.56|45.29|.22|0
Kattegat|11.54|56.95|0|0
Skagerrak|9.3|58|.21|-15
Øresund|12.68|55.83|.39|0
Marea Centură|10.97|55.37|.65|70
Mica Centură|9.73|55.36|1.1|70
Str. Danemarcei|-27.8|66.8|0|-41
Str. Bonifacio|9.2|41.33|.4|0
Str. Siciliei|11.6|36.95|.29|-20
Canalul Maltei|14.42|36.2|.5|0
Str. Sf. Gheorghe|-5.9|52.05|.4|0
Canalul de Nord|-5.6|55|.44|-32
`)
group('lake',`
Razim|28.94|44.88|.3|0
Sinoe|28.89|44.61|1.3|0
Vidraru|24.63|45.39|.68|0
Sfânta Ana|25.89|46.13|.75|0
Izvorul Muntelui|26.04|47|.87|0
Bâlea|24.61|45.6|1.5|0
Ohrid|20.72|41.04|.32|0
Prespa|21.02|40.91|.75|0
Bled|14.1|46.36|.65|0
Zürich|8.7|47.24|.65|0
Maggiore|8.6|45.96|.65|0
Neusiedl|16.74|47.83|.55|0
Annecy|6.17|45.86|.8|0
Mývatn|-17|65.6|.55|0
Þingvallavatn|-21.1|64.2|.6|0
`)
