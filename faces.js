// The fonts the editor offers. All are open source (SIL Open Font License) and served from this site.
// A headline line is sized to fill its width, so each headline font needs its letter widths, in thousandths of an em.
export const WIDTHS = {"atkinson":{"0":652,"1":448,"2":586,"3":605,"4":626,"5":612,"6":632,"7":543,"8":625,"9":561,"a":553,"b":596,"c":520,"d":596,"e":566,"f":367,"g":597,"h":572,"i":315,"j":259,"k":567,"l":314,"m":886,"n":572,"o":573,"p":596,"q":601,"r":372,"s":534,"t":379,"u":570,"v":526,"w":723,"x":533,"y":518,"z":516,"A":690,"B":639,"C":673,"D":686,"E":580,"F":544,"G":719,"H":679,"I":458,"J":560,"K":659,"L":537,"M":842,"N":700,"O":764,"P":626,"Q":781,"R":654,"S":619,"T":617,"U":663,"V":656,"W":883,"X":699,"Y":687,"Z":621,".":243,",":243,"’":277,"?":614,"!":283,"-":374," ":320,"&":702,"“":498,"”":498,":":243},
"jakarta":{"0":700,"1":413,"2":596,"3":612,"4":662,"5":614,"6":604,"7":564,"8":633,"9":604,"a":583,"b":673,"c":611,"d":673,"e":611,"f":410,"g":648,"h":599,"i":260,"j":260,"k":586,"l":260,"m":929,"n":599,"o":651,"p":673,"q":673,"r":386,"s":515,"t":421,"u":599,"v":582,"w":912,"x":582,"y":602,"z":492,"A":732,"B":690,"C":772,"D":739,"E":589,"F":587,"G":804,"H":732,"I":287,"J":396,"K":687,"L":547,"M":912,"N":742,"O":878,"P":649,"Q":878,"R":667,"S":647,"T":552,"U":724,"V":712,"W":1032,"X":682,"Y":672,"Z":567,".":408,",":386,"’":386,"?":611,"!":400,"-":634," ":180,"&":813,"“":606,"”":606,":":408},
"fraunces":{"0":662,"1":458,"2":606,"3":552,"4":612,"5":576,"6":605,"7":516,"8":599,"9":609,"a":551,"b":600,"c":516,"d":614,"e":527,"f":380,"g":568,"h":628,"i":309,"j":309,"k":605,"l":312,"m":944,"n":628,"o":590,"p":616,"q":601,"r":465,"s":477,"t":376,"u":618,"v":555,"w":822,"x":540,"y":562,"z":484,"A":724,"B":694,"C":700,"D":790,"E":653,"F":604,"G":762,"H":840,"I":394,"J":491,"K":776,"L":623,"M":912,"N":776,"O":796,"P":681,"Q":796,"R":732,"S":599,"T":686,"U":747,"V":710,"W":1046,"X":728,"Y":686,"Z":640,".":256,",":267,"’":222,"?":514,"!":314,"-":413," ":221,"&":968,"“":440,"”":455,":":261},
"shoulders":{"0":508,"1":280,"2":488,"3":492,"4":513,"5":507,"6":501,"7":467,"8":501,"9":501,"a":483,"b":506,"c":468,"d":506,"e":468,"f":353,"g":509,"h":515,"i":235,"j":236,"k":461,"l":235,"m":772,"n":515,"o":487,"p":506,"q":506,"r":359,"s":446,"t":354,"u":511,"v":448,"w":758,"x":424,"y":455,"z":405,"A":492,"B":488,"C":500,"D":502,"E":428,"F":421,"G":504,"H":508,"I":241,"J":466,"K":503,"L":398,"M":809,"N":596,"O":509,"P":486,"Q":509,"R":490,"S":490,"T":420,"U":507,"V":502,"W":828,"X":464,"Y":448,"Z":415,".":244,",":261,"’":264,"?":496,"!":263,"-":448," ":218,"&":618,"“":455,"”":455,":":260}};
const f = (name, file, weight) => `@font-face{font-family:${name};src:url(/fonts/${file}.woff2) format("woff2");font-weight:${weight};font-stretch:50% 150%;font-display:swap}`;
// Swapping a font keeps the name the style sheets already use, so every page follows.
export const HEADS = {
  anybody: { name: 'Anybody', say: 'Stretchy and bold. The one you have now.', css: '' },
  atkinson: { name: 'Atkinson', say: 'Made for people with low vision.', css: f('Anybody', 'atkinson-bold', '100 900') },
  jakarta: { name: 'Jakarta', say: 'Round and friendly.', css: f('Anybody', 'jakarta', '200 800') },
  fraunces: { name: 'Fraunces', say: 'Soft, like an old storybook.', css: f('Anybody', 'fraunces', '100 900') },
  shoulders: { name: 'Big Shoulders', say: 'Tall and strong.', css: f('Anybody', 'bigshoulders', '100 900') },
};
export const BODIES = {
  anek: { name: 'Anek', say: 'The one you have now.', css: '' },
  atkinson: { name: 'Atkinson', say: 'Made for people with low vision.', css: f('Anek', 'atkinson', '100 599') + f('Anek', 'atkinson-bold', '600 900') },
  jakarta: { name: 'Jakarta', say: 'Round and friendly.', css: f('Anek', 'jakarta', '200 800') },
};
