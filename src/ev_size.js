// À la place de la Lune : un autre astre posé à 384 400 km de la Terre, à sa vraie taille, qui se lève au-dessus d'une ville.
// Kilomètres et secondes. Tailles, masses, albédos et luminosités publiés ; brillance, marées et période en sont calculées.
// La course dans le ciel reste celle de la Lune (déclinaison nulle, latitude 45° N) ; la ville, la mer et le ciel sont une mise en scène.
import { createKit, T, TF, THREE, fmtDur, fmtDist, fr, clamp, sstep, lerp, NOISE, STARS_GLSL, makeBackdrop, BACKDROP_VERT, makeGlow } from './kit.js';
import { RING } from './ev_saturn.js';
import { EARTH_F, BALL_V as EARTH_V } from './ev_moon.js';

const D = 384400, RM = 1737.4, RE = 6371, GKM = 6.674e-20, ME = 5.972e24, MM = 7.342e22, MSUN = 1.989e30, MJ = 1.898e27, H = 3600, SID = 86164, AU = 1.495978707e8;
const DEG = Math.PI / 180, LAT = 45 * DEG, CAMH = 0.012, RA0 = 285 * DEG;
const FULL_LUX = 0.25; // pleine Lune, en lux

// mode : 0 carte · 1 Saturne · 2 Vénus · 3 Uranus · 4 Mercure · 5 Titan · 6 naine rouge · 7 naine brune · 8 photographie d'un disque · 9 naine blanche · 10 trou noir
const OBJ = [
  { id: 'saturn', name: T('Saturne'), R: 60268, f: 0.902, M: 5.683e26, alb: 0.499, mode: 1, ring: 1, rOut: 136775, open: 20, gain: 1.05,
    desc: T('Saturne mesure 120 500 km d’un bord à l’autre, 35 fois la Lune. À sa place, elle couvre 18° du ciel, et ses anneaux près de 40° : deux mains ouvertes à bout de bras. Les anneaux, des milliards de morceaux de glace, projettent leur ombre sur la planète.'),
    fate: T('Saturne pèse 95 fois la Terre : c’est la Terre qui tournerait autour d’elle, en 2,8 jours. Ses marées vaudraient 7 700 fois celles de la Lune. Et une nuit de pleine phase serait aussi claire qu’un jour très couvert.') },
  { id: 'jupiter', name: T('Jupiter'), R: 71492, f: 0.935, M: 1.898e27, alb: 0.538, mode: 0, map: 'jupiter', spin: 9.925, gain: 1.25, open: 3,
    desc: T('Jupiter : 143 000 km de diamètre, onze fois la Terre, 41 fois la Lune. Il couvre 21° du ciel. Ses bandes et la Grande Tache rouge, plus large que la Terre, défilent sous vos yeux : il fait un tour sur lui-même en moins de dix heures.'),
    fate: T('Avec 318 fois la masse de la Terre, il nous mettrait en orbite autour de lui : un tour en un jour et demi. Ses marées vaudraient 26 000 fois celles de la Lune, et une nuit de pleine phase serait plus claire qu’un jour couvert.') },
  { id: 'uranus', name: T('Uranus'), R: 25559, f: 0.977, M: 8.681e25, alb: 0.488, mode: 3, ring: 2, rOut: 51149, open: 58, gain: 1,
    desc: T('Uranus fait quatre fois la largeur de la Terre et occupe 7,6° du ciel, quinze Lunes. Elle tourne couchée sur le côté, l’axe presque dans le plan de son orbite. Ses anneaux, étroits et sombres comme du charbon, sont à peine visibles.'),
    fate: T('Une teinte bleu-vert pâle, presque sans détail : le méthane de son atmosphère absorbe le rouge. Sa masse de 14,5 Terres ferait tourner la Terre autour d’elle en une semaine.') },
  { id: 'neptune', name: T('Neptune'), R: 24764, f: 0.983, M: 1.024e26, alb: 0.442, mode: 0, map: 'neptune', spin: 16.11, gain: 1.15,
    desc: T('Neptune, à peine plus petite qu’Uranus, d’un bleu plus profond, couvre 7,4° du ciel. Ses vents sont les plus rapides du système solaire : plus de 2 000 km/h.'),
    fate: T('Pas de surface : sous les nuages de méthane, un manteau d’eau, d’ammoniac et de méthane sous pression. Sa masse de 17 Terres ferait de la Terre son satellite, avec un tour en six jours et demi.') },
  { id: 'earth', name: T('Une seconde Terre'), R: 6371, M: ME, alb: 0.434, mode: 8, map: 'earthdisc', disc: 1, gain: 1.15,
    desc: T('C’est ce que voient les astronautes depuis la Lune : la Terre y fait 3,7 fois la largeur de la Lune. Pleine, elle éclaire 49 fois plus que la pleine Lune chez nous.'),
    fate: T('Deux Terres de même masse formeraient une planète double, chacune tournant autour de leur centre commun en dix-neuf jours et demi. Les marées vaudraient 81 fois celles d’aujourd’hui.') },
  { id: 'venus', name: T('Vénus'), R: 6051.8, M: 4.867e24, alb: 0.689, mode: 2, gain: 1.1,
    desc: T('Vénus est presque la jumelle de la Terre par la taille : 1,8° dans le ciel, 3,5 Lunes. On ne voit que le sommet de ses nuages d’acide sulfurique, d’un blanc crème, sans aucun détail : c’est l’astre le plus réfléchissant de la liste.'),
    fate: T('Pleine, elle éclairerait 70 fois plus que la pleine Lune : assez pour lire. Sous ces nuages, il fait 460 °C, sous 92 fois la pression de l’air terrestre.') },
  { id: 'mars', name: T('Mars'), R: 3389.5, M: 6.417e23, alb: 0.170, mode: 0, map: 'mars', spin: 24.62, gain: 1.2,
    desc: T('Mars fait la moitié de la Terre : 1° dans le ciel, deux Lunes. À l’œil nu, on distinguerait ses plaines sombres, ses calottes polaires et peut-être Valles Marineris, un canyon long comme les États-Unis.'),
    fate: T('Pleine, elle serait cinq fois plus lumineuse que la pleine Lune, d’un orange franc. Ses marées vaudraient neuf fois celles de la Lune.') },
  { id: 'ganymede', name: T('Ganymède'), R: 2634.1, M: 1.482e23, alb: 0.43, mode: 0, map: 'ganymede', tint: [1.0, 0.93, 0.83], gain: 1.1,
    desc: T('Ganymède, le plus gros satellite du système solaire, est plus large que Mercure. Une fois et demie la Lune dans le ciel, plus claire, avec des bandes de glace striées entre des terrains sombres plus anciens.'),
    fate: T('Sous sa croûte de glace se cache probablement un océan d’eau salée d’une centaine de kilomètres de profondeur. C’est le seul satellite connu qui ait son propre champ magnétique.') },
  { id: 'titan', name: T('Titan'), R: 2574.7, M: 1.345e23, alb: 0.22, mode: 5, gain: 1,
    desc: T('Titan, la grande lune de Saturne, est noyé dans une brume orange : son atmosphère est plus épaisse que celle de la Terre. Dans le ciel, une boule orangée à peine plus large que la Lune, sans aucun relief visible.'),
    fate: T('Sous la brume : des lacs et des mers de méthane et d’éthane liquides, des dunes de grains organiques, et −180 °C.') },
  { id: 'mercury', name: T('Mercure'), R: 2439.7, M: 3.301e23, alb: 0.142, mode: 4, gain: 1.1,
    desc: T('Mercure ressemble à notre Lune : cratères, plaines de lave, pas d’atmosphère. Elle est à peine plus grande, 1,4 fois sa largeur dans le ciel.'),
    fate: T('Avec son énorme noyau de fer, elle pèse quatre fois et demie plus que la Lune : des marées quatre fois et demie plus fortes, et une pleine phase deux fois plus lumineuse.') },
  { id: 'io', name: T('Io'), R: 1821.6, M: 8.932e22, alb: 0.63, mode: 0, map: 'io', gain: 1.15,
    desc: T('Io a presque exactement la taille de la Lune. Mais c’est le monde le plus volcanique du système solaire : plus de 400 volcans actifs, des panaches de soufre jusqu’à 400 km de haut.'),
    fate: T('Jaune, orange, blanc et noir : du soufre et du dioxyde de soufre gelé. Son volcanisme vient des marées de Jupiter ; ici, celles de la Terre, bien plus faibles, ne suffiraient pas à l’entretenir.') },
  { id: 'moon', name: T('La Lune (pour comparer)'), R: RM, M: MM, alb: 0.12, mode: 8, map: 'moon', disc: 0.985, gain: 1.1,
    desc: T('La vraie Lune, l’étalon : 3 475 km de diamètre, 0,52° dans le ciel. Votre petit doigt tendu à bout de bras la cache entièrement.'),
    fate: T('Son sol est l’un des plus sombres de la liste : il ne renvoie que 12 % de la lumière, autant que l’asphalte. Elle paraît blanche parce qu’on la voit sur un ciel noir.') },
  { id: 'europa', name: T('Europe'), R: 1560.8, M: 4.80e22, alb: 0.67, mode: 0, map: 'europa', tint: [1.0, 0.9, 0.78], gain: 1.1,
    desc: T('Europe, un peu plus petite que la Lune, est couverte d’une croûte de glace parmi les plus lisses du système solaire, rayée de longues fissures brun-rouge.'),
    fate: T('Sous la glace, un océan d’eau salée qui contiendrait deux fois plus d’eau que tous les océans de la Terre. Sa glace la rendrait quatre fois et demie plus lumineuse que la pleine Lune.') },
  { id: 'pluto', name: T('Pluton et Charon'), R: 1188.3, M: 1.303e22, alb: 0.52, mode: 0, map: 'pluto', gain: 1.1, comp: { R: 606, map: 'charon', sep: 19596, M: 1.586e21 },
    desc: T('Pluton est plus petite que la Lune : 0,35° dans le ciel. Charon, sa compagne, fait la moitié de sa taille ; à cette distance, elle serait à près de 3° d’elle, six Lunes.'),
    fate: T('Le grand cœur clair de Pluton est un glacier d’azote solide, Spoutnik Planitia, aussi large que la France. Pluton et Charon montrent toujours la même face l’une à l’autre.') },
  { id: 'proxima', name: T('Proxima du Centaure, une naine rouge'), R: 107280, M: 0.1221 * MSUN, mode: 6, star: { Lbol: 0.001567, Fv: 7.57, col: [1, 0.42, 0.15], em: 1.3 }, spin: 84.9 * 24,
    desc: T('Proxima du Centaure, l’étoile la plus proche du Soleil, est une naine rouge une fois et demie plus large que Jupiter. Posée ici, elle couvre 31° du ciel, soixante Lunes. Sa surface à 2 700 °C est couverte de taches, et secouée d’éruptions violentes.'),
    fate: T('La Terre recevrait 240 fois l’énergie du Soleil, surtout en infrarouge : les océans bouilliraient et la surface monterait vers 700 °C. Elle ferait le tour de l’étoile en trois heures et quart.') },
  { id: 'luhman', name: T('Luhman 16 B, une naine brune'), R: 70970, M: 29.4 * MJ, mode: 7, star: { Lbol: 2.1e-5, Fv: 0.02, col: [0.8, 0.17, 0.07], em: 0.7 }, spin: 5.28,
    desc: T('Luhman 16 B, à 6,5 années-lumière, est une naine brune : trop légère, 29 fois Jupiter, pour allumer la fusion de l’hydrogène, elle se refroidit depuis sa naissance. De la taille de Jupiter, elle couvre 21° du ciel et luit d’un rouge sombre, à 1 050 °C.'),
    fate: T('Sa météo a été cartographiée : des bandes et des trouées dans des nuages de silicates et de fer. La Terre recevrait trois fois l’énergie du Soleil, surtout en infrarouge : assez pour que l’effet de serre s’emballe et que les océans finissent par s’évaporer.') },
  { id: 'siriusb', name: T('Sirius B, une naine blanche'), R: 5634, M: 1.018 * MSUN, mode: 9, star: { Lbol: 0.02448, Fv: 380, col: [0.82, 0.89, 1], em: 30 },
    desc: T('Sirius B, compagne de l’étoile la plus brillante du ciel, est une naine blanche : le cœur mis à nu d’une étoile morte. Toute la masse du Soleil dans une boule plus petite que la Terre, à 25 000 °C. Dans le ciel : 1,7°, trois Lunes, aveuglante.'),
    fate: T('Elle verserait sur la Terre 3 700 fois l’énergie du Soleil. Mais la question ne se pose pas : sa marée, 28 millions de fois celle de la Lune, disloquerait la Terre à cette distance.') },
  { id: 'bh', name: T('Un trou noir de dix masses solaires'), R: 29.53, M: 10 * MSUN, mode: 10,
    desc: T('Dix masses solaires derrière un horizon de 59 km de diamètre. Son ombre ne ferait qu’une minute et demie d’arc : invisible. Ce qu’on verrait, c’est la lumière des étoiles déviée, un anneau d’Einstein de 1,4°, près de trois Lunes, où les étoiles se dédoublent et s’étirent en arcs.'),
    fate: T('De jour, rien : le ciel bleu est partout pareil, sa déformation ne se voit pas. Mais la Terre n’y survivrait pas : la marée, 270 millions de fois celle de la Lune, l’aurait mise en pièces bien avant cette distance.') },
];
const BYID = Object.fromEntries(OBJ.map(o => [o.id, o]));
// grands satellites : rayon, demi-grand axe (km), période (jours, négative si rétrograde). « close » : ceux qui passent près de la Terre ; « lat » : écart voulu entre la Terre et le plan de l'orbite
const MOONS = {
  saturn: [{ n: T('Mimas'), r: 198.2, a: 185539, P: 0.942, map: 'mimas' }, { n: T('Encelade'), r: 252.1, a: 237948, P: 1.370, map: 'enceladus', gain: 1.25 }, { n: T('Téthys'), r: 531.1, a: 294619, P: 1.888, map: 'tethys', close: 2 },
    { n: T('Dioné'), r: 561.4, a: 377396, P: 2.737, map: 'dione', close: 1 }, { n: T('Rhéa'), r: 763.8, a: 527108, P: 4.518, map: 'rhea', close: 3 }, { n: T('Titan'), r: 2574.7, a: 1221870, P: 15.945, mode: 5 }, { n: T('Japet'), r: 734.5, a: 3560820, P: 79.32, map: 'iapetus' }],
  jupiter: [{ n: T('Io'), r: 1821.6, a: 421700, P: 1.769, map: 'io', close: 1 }, { n: T('Europe'), r: 1560.8, a: 671034, P: 3.551, map: 'europa', tint: [1, 0.9, 0.78], close: 2 }, { n: T('Ganymède'), r: 2634.1, a: 1070412, P: 7.155, map: 'ganymede', tint: [1, 0.93, 0.83] }, { n: T('Callisto'), r: 2410.3, a: 1882709, P: 16.689, map: 'callisto', tint: [0.95, 0.88, 0.78], gain: 0.8 }],
  uranus: [{ n: T('Miranda'), r: 235.8, a: 129390, P: 1.413, mode: 4, tint: [1.1, 1.1, 1.1] }, { n: T('Ariel'), r: 578.9, a: 190900, P: 2.520, mode: 4, tint: [1.35, 1.35, 1.35], close: 1 }, { n: T('Umbriel'), r: 584.7, a: 266000, P: 4.144, mode: 4, tint: [0.75, 0.75, 0.75], close: 2 },
    { n: T('Titania'), r: 788.9, a: 435910, P: 8.706, mode: 4, tint: [1.15, 1.1, 1.05], close: 3 }, { n: T('Obéron'), r: 761.4, a: 583520, P: 13.463, mode: 4, tint: [1.0, 0.95, 0.9] }],
  neptune: [{ n: T('Triton'), r: 1353.4, a: 354759, P: -5.877, lat: 15, mode: 4, tint: [1.45, 1.3, 1.25], close: 1 }],
};
// élongation (angle Soleil-astre vu de la Terre) de chaque phase
const PH = { full: 180, gib: 135, q1: 90, cres: 45 };

const SKYF = /* glsl */`
uniform vec3 uSun,uOD,uOK;uniform float uAir;
vec3 skyOne(vec3 d,vec3 s){float day=smoothstep(-.12,.12,s.y);float y=max(d.y,0.);
  vec3 col=mix(vec3(.62,.72,.88),vec3(.11,.28,.64),pow(y,.45))*day;
  col+=vec3(1.,.9,.72)*pow(max(dot(d,s),0.),30.)*.25*day;
  float tw=smoothstep(.25,-.2,s.y)*smoothstep(-.35,-.02,s.y);vec2 dh=normalize(d.xz+1e-5),sh=normalize(s.xz+1e-5);
  col+=(vec3(.55,.24,.1)*exp(-y*5.)*pow(max(dot(dh,sh),0.),2.)+vec3(.03,.05,.1)*exp(-y*2.))*tw;
  return col;}
vec3 skyAll(vec3 d){return uAir*(skyOne(d,uSun)+skyOne(d,uOD)*uOK+vec3(.002,.0025,.005));}
vec3 extinct(vec3 d){if(uAir<.5)return vec3(1.);float y=max(d.y,0.);float X=min(1./(y+.035*exp(-y*12.)),28.);return exp(-vec3(.045,.085,.18)*X);}
`;
// la ville (à l'est, une plus petite à l'ouest) et les collines du rivage, en degrés d'azimut et de hauteur
const CITY = /* glsl */`
uniform float uNight;uniform vec3 uCityL;
float secE(float a){return smoothstep(42.,50.,a)*(1.-smoothstep(130.,138.,a));}
float secW(float a){return smoothstep(238.,244.,a)*(1.-smoothstep(282.,290.,a));}
vec2 heights(float a){float w=.85,c=floor(a/w),h=pow(hash11(c*.731+1.),1.6)*1.5+.35;
  if(hash11(c*1.93+4.)>.88)h+=1.6*hash11(c*3.17+2.);
  float c2=floor((a+.37)/1.3),h2=.4+hash11(c2*2.37+9.),c3=floor((a+.2)/.45),h3=.25+.5*hash11(c3*5.1+3.);
  float hc=max(max(h,h2*.9),h3)*(secE(a)+.45*secW(a));
  float t1=(abs(a-82.)<.45?2.6:0.)+(abs(a-82.)<.16?.6:0.)+max(0.,1.-abs(a-82.)/.06)*.9;
  float t2=(abs(a-97.)<.55?3.:0.)+(abs(a-97.)<.2?.7:0.)+max(0.,1.-abs(a-97.)/.07)*1.;
  hc=max(hc,max(t1,t2));
  float hill=.09+.2*fbm3(vec3(a*.03,1.7,.3))+.05*vnoise(vec3(a*.4,2.,5.));
  return vec2(hc,hill);}
vec4 city(vec3 d){
  float a=degrees(atan(d.x,-d.z));if(a<0.)a+=360.;float alt=degrees(asin(clamp(d.y,-1.,1.)));
  if(alt>6.||alt<-.6)return vec4(0.);
  vec2 hh=heights(a);float h=max(hh.x,hh.y),aw=fwidth(alt)*.7+1e-4,sec=max(secE(a),secW(a));
  float base=mix(-.069,-.40,step(.05,sec));
  float cov=(1.-smoothstep(h-aw,h+aw,alt))*smoothstep(base-aw,base+aw,alt);if(cov<=0.)return vec4(0.);
  bool bld=hh.x>hh.y&&alt<hh.x;
  vec3 facade=bld?mix(vec3(.30,.31,.34),vec3(.48,.44,.39),hash11(floor(a/.85)*5.1+floor(a/.45))):vec3(.11,.13,.10);
  vec2 fh=-normalize(d.xz+1e-5);float sunI=smoothstep(-.1,.15,uSun.y);
  float ls=sunI*(.3+.7*max(dot(fh,normalize(uSun.xz+1e-5)),0.)*smoothstep(-.05,.1,uSun.y));float lo=.2+.8*max(dot(fh,normalize(uOD.xz+1e-5)),0.);
  vec3 col=facade*(vec3(1.,.95,.88)*ls+uCityL*lo+vec3(.015,.018,.03));
  col=mix(col,skyAll(vec3(d.x,.03,d.z))*.9,bld?.22:.5);
  vec2 cell=vec2(a/.09,(alt-base)/.11);float px=max(fwidth(cell.x),fwidth(cell.y));
  if(bld){float lit=step(.72,hash31(vec3(floor(cell),7.)));vec2 f=fract(cell);float shape=step(.22,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.8);
    float win=mix(lit*shape*1.4,.28*.36*.3,smoothstep(.35,.9,px));vec3 wc=mix(vec3(1.,.76,.42),vec3(.78,.86,1.),step(.8,hash31(vec3(floor(cell),3.))));
    col+=wc*win*1.25*uNight;}
  else{float lit=step(.985,hash31(vec3(floor(cell*vec2(.5,1.)),9.)));col+=vec3(1.,.8,.5)*lit*uNight*.8*(1.-smoothstep(.4,1.,px));}
  float shore=step(alt,base+.05)*step(.05,sec);col+=vec3(1.,.82,.55)*shore*step(.55,hash11(floor(a/.05)))*uNight*1.2;
  return vec4(col,cov);}
`;
// étoiles de taille fixe à l'écran, même au fort grossissement
const STARS_PX = STARS_GLSL.replace('smoothstep(sz*(.5+m),0.,dd)', 'smoothstep(min(sz*(.5+m),1.4*uPxA*sc*(.6+m)),0.,dd)');
const SKY_F = /* glsl */`precision highp float;varying vec2 vUv;uniform mat3 uBasis,uEq;uniform float uTan,uAspect,uStarB,uSunB,uBHe,uBHs,uPxA;uniform vec3 uMWA,uBH;
${NOISE}${STARS_PX}${SKYF}
void main(){vec3 d=normalize(uBasis*vec3(vUv.x*uTan*uAspect,vUv.y*uTan,-1.));vec3 sky=skyAll(d),sd=d;float sh=1.;
  if(uBHe>0.){float c=clamp(dot(d,uBH),-1.,1.),th=acos(c);
    if(th<uBHs)sh=0.;else if(th<uBHe*14.){float b=th-uBHe*uBHe/th;vec3 ax=d-uBH*c;float la=length(ax);ax=la>1e-7?ax/la:vec3(1.,0.,0.);sd=normalize(uBH*cos(b)+ax*sin(b));}}
  float L=dot(sky,vec3(.3,.5,.2));vec3 e=extinct(d);
  // au grossissement, des étoiles plus faibles apparaissent, comme aux jumelles
  vec3 q=uEq*sd;float zk=1.-smoothstep(.0003,.0015,uPxA);vec3 deep=zk>0.?(starLayer(q,700.,.6,.2)*.45+starLayer(q,1600.,.55,.2)*.3*(1.-smoothstep(.00012,.0005,uPxA)))*zk:vec3(0.);
  vec3 col=sky+(skyStars(q,uMWA,1.)+deep)*uStarB*(1.-smoothstep(.004,.09,L))*sh*e;
  float sc=dot(d,uSun);col+=(vec3(1.,.94,.84)*smoothstep(.999984,.999991,sc)*40.+vec3(1.,.85,.65)*pow(max(sc,0.),900.)*1.5)*e*uSunB;
  gl_FragColor=vec4(col,1.);}`;
const CITY_F = /* glsl */`precision highp float;varying vec2 vUv;uniform mat3 uBasis;uniform float uTan,uAspect;${NOISE}${SKYF}${CITY}
void main(){vec3 d=normalize(uBasis*vec3(vUv.x*uTan*uAspect,vUv.y*uTan,-1.));vec4 c=city(d);if(c.a<.003)discard;gl_FragColor=c;}`;
const SEA_V = 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const SEA_F = /* glsl */`precision highp float;varying vec3 vW;uniform float uT,uOR;uniform vec3 uOG;${NOISE}${SKYF}${CITY}
float hgt(vec2 p){return vnoise(vec3(p*.12,uT*.35))+.5*vnoise(vec3(p*.37,uT*.6+3.))+.25*vnoise(vec3(p*1.1,uT*.9+7.));}
void main(){vec3 d=normalize(vW-cameraPosition);vec2 p=vW.xz*1000.;float fw=fwidth(p.x)+fwidth(p.y);
  float e=.4,h0=hgt(p),amp=.55/(1.+fw*.25);vec3 n=normalize(vec3((h0-hgt(p+vec2(e,0.)))*amp,1.,(h0-hgt(p+vec2(0.,e)))*amp));
  vec3 r=reflect(d,n);r.y=abs(r.y);float fres=.02+.98*pow(1.-clamp(dot(-d,n),0.,1.),5.);
  vec3 col=skyAll(r)*fres+vec3(.003,.007,.01)*uAir*(.2+uCityL+smoothstep(-.1,.15,uSun.y));
  vec4 cr=city(r);col=mix(col,cr.rgb*.85,cr.a*.9);
  col+=vec3(1.,.9,.75)*pow(max(dot(r,uSun),0.),700.)*5.*extinct(uSun)*step(0.,uSun.y);
  float c=dot(r,uOD);col+=uOG*smoothstep(uOR,mix(uOR,1.,.6),c);
  gl_FragColor=vec4(col,1.);}`;
const BALL_V = 'varying vec3 vO,vN,vW;varying vec2 vUv;uniform float uF2;void main(){vO=position;vUv=uv;vN=normalize(mat3(modelMatrix)*vec3(normal.x,normal.y*uF2,normal.z));vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const BALL_F = /* glsl */`precision highp float;varying vec3 vO,vN,vW;varying vec2 vUv;
uniform sampler2D uMap;uniform float uMode,uGain,uEm,uTime,uDisc,uFl;uniform vec3 uTint,uCol,uSunO;uniform vec4 uMS[8],uOcc;
${NOISE}${RING}${SKYF}
// ombre des satellites (pénombre comprise : le Soleil fait 0,53°) et ombre de la planète sur ses satellites
float shad(vec3 w){float s=1.;for(int i=0;i<8;i++){vec4 m=uMS[i];if(m.w<=0.)continue;vec3 oc=m.xyz-w;float t=dot(oc,uSun);if(t<=0.)continue;
    float d=length(oc-uSun*t),pr=t*.00466,r=m.w,occ=min(1.,r*r/(pr*pr+1e-6));s*=1.-occ*(1.-smoothstep(abs(r-pr),r+pr,d));}
  if(uOcc.w>0.){vec3 oc=uOcc.xyz-w;float t=dot(oc,uSun);if(t>0.)s*=smoothstep(uOcc.w*.97,uOcc.w*1.03,length(oc-uSun*t));}
  return s;}
void main(){vec3 N=normalize(vN),p=normalize(vO),V=normalize(vW-cameraPosition);float mu=dot(N,uSun),vz=max(dot(N,-V),0.);
  if(uAir>.5&&V.y<-.0002)discard;
  float lit=pow(max(mu,0.),.75)*smoothstep(-.02,.1,mu);vec3 alb=vec3(0.),em=vec3(0.);
  if(uMode<.5)alb=texture2D(uMap,vUv).rgb*uTint;
  else if(uMode<1.5){float lat=asin(clamp(p.y,-1.,1.)),w=fbm3(vec3(p.x*3.,p.y*14.,p.z*3.))-.5,b=sin(lat*22.+w*2.2)*.5+.5,b2=sin(lat*7.+1.)*.5+.5;
    alb=mix(vec3(.84,.71,.49),vec3(.97,.90,.72),b);alb=mix(alb,vec3(.78,.63,.42),.35*b2*smoothstep(.2,.9,abs(p.y)));alb=mix(alb,vec3(.60,.60,.52),smoothstep(.8,.98,abs(p.y))*.6);
    vec3 P=vec3(p.x,p.y*uFl,p.z);if(uSunO.y*P.y<0.){float t=-P.y/uSunO.y;lit*=1.-.88*ringTau(length(P.xz+uSunO.xz*t),1.);}}
  else if(uMode<2.5){float w=fbm3(vec3(p.x*2.,p.y*6.,p.z*2.));alb=vec3(.93,.87,.70)*(.94+.1*w)*(1.-.07*smoothstep(.3,.8,sin(p.y*9.+w*3.)*.5+.5));}
  else if(uMode<3.5)alb=vec3(.67,.87,.90)*(.97+.03*sin(p.y*16.))*(1.-.08*smoothstep(.6,1.,p.y));
  else if(uMode<4.5){float hl=fbm(p*3.+5.),cr=fbm3(p*10.);alb=mix(vec3(.40,.38,.35),vec3(.62,.60,.56),smoothstep(.35,.7,hl))*(.8+.4*cr);
    alb*=1.-.25*smoothstep(.66,.72,vnoise(p*14.))-.15*smoothstep(.7,.76,vnoise(p*33.));alb+=vec3(.22)*smoothstep(.8,.84,vnoise(p*21.+3.));alb*=uTint;}
  else if(uMode<5.5){alb=vec3(.86,.58,.27)*(.95+.08*fbm3(p*3.))*(.85+.3*pow(1.-vz,2.));lit=smoothstep(-.25,.6,mu)*.95;}
  else if(uMode<6.5){float s=smoothstep(.52,.66,fbm3(p*2.6+3.)),g=fbm(p*38.);em=uCol*uEm*(.35+.65*pow(vz,.55))*(1.-.6*s)*(.9+.2*g);}
  else if(uMode<7.5){float lat=asin(clamp(p.y,-1.,1.)),w=fbm3(vec3(p.x*3.,p.y*9.,p.z*3.)),b=sin(lat*12.+w*3.)*.5+.5,cl=fbm(p*4.+vec3(uTime*.00002,0.,0.));
    em=mix(vec3(.10,.012,.03),uCol,.25+.75*smoothstep(.3,.85,b*.35+cl*.75))*uEm*(.45+.55*pow(vz,.4));}
  else if(uMode<8.5)alb=texture2D(uMap,.5+p.xy*.5*uDisc).rgb*uTint;
  else em=uCol*uEm*(.55+.45*pow(vz,.35));
  vec3 col=(alb*lit*shad(vW)*uGain+em)*extinct(V)+skyAll(V);
  gl_FragColor=vec4(col,1.);}`;
const RING_V = 'varying vec2 vXY;varying vec3 vW;void main(){vXY=position.xy;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const RING_F = /* glsl */`precision highp float;varying vec2 vXY;varying vec3 vW;uniform vec3 uSunO,uCamO;uniform float uCamY,uKR,uFl,uGain;${NOISE}${RING}${SKYF}
float g(float r,float c,float w){float W=max(w,fwidth(r)*.8);return exp(-pow((r-c)/W,2.))*w/W;}
float uTau(float r){return clamp((g(r,1.637,.0015)+g(r,1.652,.0015)+g(r,1.666,.0015)+g(r,1.750,.002)+g(r,1.786,.002)+g(r,1.846,.0015)+g(r,1.863,.0015)+g(r,1.890,.002)+g(r,2.001,.003)*1.5)*.6,0.,.9);}
void main(){float r=length(vXY);float k=clamp(1.-fwidth(r)*110.,0.,1.);float tau;vec3 alb;
  if(uKR<1.5){tau=ringTau(r,k);alb=mix(vec3(.56,.49,.41),vec3(.99,.94,.83),smoothstep(.1,.8,tau));}else{tau=uTau(r);alb=vec3(.07);}
  if(tau<.004)discard;
  vec3 P=vec3(vXY.x,0.,-vXY.y);
  // à 384 400 km, le tampon de profondeur ne sait plus départager l'anneau et la planète : on calcule si la planète cache ce point de l'anneau
  vec3 o=vec3(uCamO.x,uCamO.y/uFl,uCamO.z),rd=P-uCamO;rd.y/=uFl;float qa=dot(rd,rd),qb=dot(o,rd),qd=qb*qb-qa*(dot(o,o)-1.);
  if(qd>0.){float t=(-qb-sqrt(qd))/qa;if(t>0.&&t<1.)discard;}
  if(uAir>.5&&normalize(vW-cameraPosition).y<-.0002)discard;
  vec3 Sq=normalize(vec3(uSunO.x,uSunO.y/uFl,uSunO.z));float bq=dot(P,Sq),disc=bq*bq-(dot(P,P)-1.),shadow=smoothstep(0.,.006,disc)*step(bq,0.);
  vec3 col=uSunO.y*uCamY>0.?alb*(.35+.65*tau)*.95:alb*(4.*tau*(1.-tau)*.32+.02);col*=(1.-.97*shadow)*smoothstep(-.02,.05,abs(uSunO.y))*uGain;
  vec3 V=normalize(vW-cameraPosition);gl_FragColor=vec4(col*extinct(V)+skyAll(V),tau);}`;

export function start() {
  const POLE = new THREE.Vector3(0, Math.sin(LAT), -Math.cos(LAT)), Q0 = new THREE.Vector3(0, Math.cos(LAT), Math.sin(LAT)), EAST = new THREE.Vector3(1, 0, 0);
  // direction du ciel (angle horaire H, déclinaison dec) dans le repère local : x vers l'est, y vers le zénith, −z vers le nord
  const eq = (Hh, dec, o) => o.copy(Q0).multiplyScalar(Math.cos(Hh) * Math.cos(dec)).addScaledVector(EAST, -Math.sin(Hh) * Math.cos(dec)).addScaledVector(POLE, Math.sin(dec));
  const ECEN = new THREE.Vector3(0, -RE, 0), CAM0 = new THREE.Vector3(0, CAMH, 0), ORIG = new THREE.Vector3();
  const geoDir = new THREE.Vector3(), objP = new THREE.Vector3(), sunD = new THREE.Vector3(), axis = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), SUNP = new THREE.Vector3(), toCam = new THREE.Vector3();
  const bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3(), M4 = new THREE.Matrix4(), Qi = new THREE.Quaternion(), ex = new THREE.Vector3(), ey = new THREE.Vector3();
  let O = BYID.saturn, time = 0, objAlt = 0, OBJPOI, SATPOI, MSAT, SAT = null, near = null, ML = [], flip = false;
  const theta = (t) => -Math.PI / 2 + 2 * Math.PI * t / SID;
  const elong = (k) => (PH[k.opt.ph] || 180) * DEG;
  const MTXT = { saturn: T('La Terre serait elle-même l’une des lunes de Saturne, entre les orbites de Dioné et de Rhéa. Téthys, Dioné et Rhéa, larges de 1 000 à 1 500 km, passeraient à 130 000 à 210 000 km de nous : chacune aussi grande que la Lune dans le ciel, et elles font le tour de Saturne en deux à quatre jours et demi. En vrai, la Terre et Dioné, presque sur la même orbite, finiraient sans doute par se percuter ou se repousser.'),
    jupiter: T('La Terre se retrouverait juste à l’intérieur de l’orbite d’Io. Tous les deux jours environ, Io passerait à 43 000 km de nous : un disque jaune et orange presque dix fois plus large que la Lune, qui traverse le ciel en quelques heures. Europe paraîtrait un peu plus grande que la Lune, Ganymède un peu plus petite, Callisto bien plus petite.'),
    uranus: T('Vu d’ici, les orbites de ses satellites sont très inclinées par rapport à la Terre : aucun ne s’approche à moins de 300 000 km. Ariel, Umbriel, Titania et Obéron resteraient de petits disques, de l’ordre d’un tiers de la Lune.'),
    neptune: T('Triton tourne à l’envers, contre le sens de rotation de Neptune : c’est probablement un objet capturé, venu de la ceinture de Kuiper. Son orbite passe juste à l’intérieur de celle de la Terre ici : selon son orientation, il pourrait frôler la Terre à 100 000 km tous les six jours, trois fois plus large que la Lune.') };
  const journalOf = (o) => [{ t: -2 * H, title: o.name, text: o.desc }, { t: 2.2 * H, title: T('Ce qui arriverait vraiment'), text: o.fate }].concat(MTXT[o.id] ? [{ t: 3.4 * H, title: T('Les satellites'), text: MTXT[o.id] }] : []);
  const kit = createKit({
    title: T('À la place de la Lune · la vraie taille des mondes'), kicker: T('Saturne, Jupiter, une naine rouge ou un trou noir, posés à 384 400 km'), h1: T('À la place de la Lune'),
    intro: T('Et si, à la place de la Lune, on mettait Saturne ? Ou Jupiter, Mars, une naine rouge, un trou noir ? Choisissez l’astre dans les réglages : chacun est posé à 384 400 km, la distance de la Lune, à sa vraie taille. Regardez-le se lever au-dessus de la ville.'),
    warn: T('Tailles, masses, albédos et luminosités sont les valeurs publiées ; la brillance, les marées et la période de révolution en sont calculées. La scène garde la course de la Lune dans le ciel : en réalité, la plupart de ces astres feraient tourner la Terre autour d’eux. Cartes de Jupiter, Neptune, Mars, Io, Europe, Ganymède, Pluton et Charon, photographies de la Terre et de la Lune : NASA. Saturne, Uranus, Vénus, Mercure, Titan et les étoiles sont dessinés d’après les images connues. La ville, la mer et le ciel sont une mise en scène.'),
    views: [{ id: 'ground', label: T('Depuis la Terre'), cam: { mode: 'look', fov: 60, yaw: Math.PI / 2, pitch: 0.15 } }, { id: 'space', label: T('Depuis l’espace'), cam: { mode: 'orbit', dist: 950000, min: 15000, max: 4e6, pitch: 0.32, yaw: 0.5, fov: 45 } }],
    options: [{ id: 'obj', type: 'select', label: T('Astre'), value: 'saturn', choices: OBJ.map(o => [o.id, o.name]) },
      { id: 'ph', type: 'select', label: T('Phase'), value: 'full', choices: [['full', T('Pleine (lever au coucher du Soleil)')], ['gib', T('Gibbeuse (lever l’après-midi)')], ['q1', T('Premier quartier (lever à midi)')], ['cres', T('Croissant (lever le matin)')]] },
      { id: 'outline', label: T('Contour de la vraie Lune'), value: true }, { id: 'moons', label: T('Satellites'), value: true }],
    onOpt: (id, v, k) => { if (id === 'obj') setObj(v); },
    t0: -2 * H, t1: 13 * H, tStart: -0.6 * H, speed0: 600, speedRange: [10, 7200], speeds: [30, 120, 300, 600, 1200, 2400, 3600],
    autoRate: () => lerp(240, 1500, sstep(0.12, 0.5, Math.abs(Math.sin(objAlt)))),
    moments: [{ label: T('Le lever'), t: 0.05 * H, view: 'ground', cam: { fov: 60, yaw: Math.PI / 2, pitch: 0.15 } }, { label: T('Au-dessus de la ville'), t: 1.3 * H, view: 'ground', cam: { fov: 60 }, focus: 1 },
      { label: T('En gros plan'), t: 1.6 * H, view: 'ground', focus: 1, zoom: 1 }, { label: T('Au plus haut'), t: 6 * H, view: 'ground', cam: { fov: 60 }, focus: 1 },
      MSAT = { label: T('Un satellite au plus près'), t: 3 * H, view: 'ground', sat: 1 }, { label: T('Le coucher'), t: 11.9 * H, view: 'ground', cam: { fov: 60, yaw: -Math.PI / 2, pitch: 0.15 } }, { label: T('Depuis l’espace'), t: 3 * H, view: 'space', cam: { dist: 950000, pitch: 0.32 } }],
    journal: journalOf(O),
    pois: [OBJPOI = { id: 'obj', label: O.name, pos: () => grp.position, r: () => O.R * (O.ring ? 2.4 : O.comp ? 18 : O.mode === 10 ? 3000 : 1.3) }, SATPOI = { id: 'sat', label: T('Satellite'), pos: (t, k) => k.opt.moons && SAT ? SAT.mesh.position : null, r: () => SAT ? SAT.r * 5 : 1000 }, { id: 'earth', label: T('Terre'), pos: (t, k) => k.view === 'space' ? earth.position : null, r: 9000 }, { id: 'sun', label: T('Soleil'), far: true, pos: () => SUNP }],
    clock: (t) => {
      const hs = ((12 + (theta(t) + elong(kit)) / (2 * Math.PI) * 24) % 24 + 24) % 24, hh = Math.floor(hs), mm = Math.floor((hs - hh) * 60);
      const alt = objAlt / DEG;
      return [TF('Heure locale : {0} h {1}', [hh, String(mm).padStart(2, '0')]), alt > -0.5 ? TF('{0} : {1}° au-dessus de l’horizon', [O.name, fr(alt, 0)]) : TF('{0} : sous l’horizon', [O.name])];
    },
    data: () => {
      const ang = 2 * Math.atan(O.R / D) / DEG, rat = ang / 0.518, tide = O.M / MM, mtot = O.M + (O.comp ? O.comp.M : 0), P = 2 * Math.PI * Math.sqrt(D * D * D / (GKM * (ME + mtot))), roche = 1.26 * RE * Math.cbrt(O.M / ME);
      let s = TF('{0} : <b>{1} km</b> de diamètre, à 384 400 km comme la Lune', [O.name, fr(Math.round(2 * O.R), 0)]) + '<br>';
      if (O.mode === 10) { const e = 2 * Math.sqrt(2 * O.R / D) / DEG; s += TF('Anneau d’Einstein : <b>{0}°</b>, {1} fois la largeur de la Lune · ombre : {2} minute d’arc', [fr(e, 2), fr(e / 0.518, 1), fr(2 * 2.598 * O.R / D / DEG * 60, 1)]) + '<br>'; }
      else s += TF('Dans le ciel : <b>{0}°</b>, {1} fois la largeur de la Lune', [fr(ang, ang < 2 ? 2 : 1), fr(rat, rat < 3 ? 2 : 1)]) + (O.ring ? ' · ' + TF('anneaux : {0}°', [fr(2 * Math.atan(O.rOut / D) / DEG, 0)]) : '') + '<br>';
      if (O.star) { const F = O.star.Lbol / Math.pow(D / AU, 2), Tc = 255 * Math.pow(1 + F, 0.25) - 273.15; s += TF('Énergie reçue : <b>{0} fois</b> celle du Soleil · la Terre monterait vers {1} °C', [fr(F, F < 10 ? 1 : 0), fr(Math.round(Tc / 10) * 10, 0)]) + '<br>'; }
      else if (O.alb) { const b = O.alb / 0.12 * Math.pow(O.R / RM, 2), lux = b * FULL_LUX;
        const cmp = lux < 0.7 ? T('comme la pleine Lune') : lux < 8 ? T('de quoi lire un gros titre') : lux < 50 ? T('assez pour lire') : lux < 500 ? T('un salon éclairé') : T('un jour très couvert');
        s += TF('Pleine : <b>{0} fois</b> la pleine Lune, environ {1} lux, {2}', [fr(b, b < 10 ? 1 : 0), fr(lux, lux < 10 ? 1 : 0), cmp]) + '<br>'; }
      const sg = (x) => { const q = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / q) * q; };
      s += TF('Marées : <b>{0} fois</b> celles de la Lune · un tour l’un autour de l’autre : {1}', [tide < 10 ? fr(tide, tide < 1 ? 2 : 1) : tide < 1e6 ? fr(sg(tide), 0) : TF('{0} millions', [fr(sg(tide) / 1e6, 0)]), fmtDur(P)]);
      if (roche > D) s += ' · ' + T('<b>la marée disloquerait la Terre</b>');
      if (near) s += '<br>' + TF('Satellite le plus proche : <b>{0}</b>, à {1} · {2}° dans le ciel, {3} fois la Lune', [near.n, fmtDist(near.d), fr(near.ang, near.ang < 1 ? 2 : 1), fr(near.ang / 0.518, 1)]);
      return s;
    },
    distLabel: (d) => fmtDist(d), bloom: [0.45, 0.5, 0.95], exposure: 1.0,
    onView: (id, k) => { if (id === 'space') { const el = elong(k); k.cam.target.set(D * 0.45, 0, 0); k.cam.yaw = Math.atan2(Math.cos(el), Math.sin(el) + 1); } },
    onJump: (m, k) => { if (m && m.sat) { if (SAT) { k.setOpt('ph', SAT.ph); k.setFocus(SATPOI); k.cam.fov = clamp(2 * Math.atan(SAT.r / SAT.dmin) / DEG * 5, 3, 45); } else { k.setFocus(OBJPOI); k.cam.fov = 60; } } if (m && m.focus) k.setFocus(OBJPOI); if (m && m.zoom) k.cam.fov = O.mode === 10 ? 6 : clamp(2 * Math.atan((O.ring ? O.rOut : O.comp ? O.comp.sep * 1.5 : O.R) / D) / DEG * 1.6, 1.2, 55); },
    update(t, dt, k) {
      time += dt; const gnd = k.view === 'ground', th = theta(t), el = elong(k), u = U;
      sky.visible = true; sea.visible = cityM.visible = gnd; earth.visible = orbit.visible = !gnd;
      const camP = gnd ? CAM0 : k.camera.position;
      if (gnd) {
        eq(th, 0, geoDir); objP.copy(ECEN).addScaledVector(geoDir, D); eq(th + el, 0, sunD); SUNP.copy(sunD).multiplyScalar(1e9);
        eq(th + (flip ? 0 : Math.PI), Math.PI / 2 - (O.open || 20) * DEG, axis);
        // les étoiles tournent avec le ciel : repère équatorial (x vers l'ascension droite 0, z vers le pôle)
        ex.copy(Q0).multiplyScalar(Math.cos(th)).addScaledVector(EAST, -Math.sin(th)); ey.copy(Q0).multiplyScalar(Math.sin(th)).addScaledVector(EAST, Math.cos(th));
        tmp.copy(ex).multiplyScalar(Math.cos(RA0)).addScaledVector(ey, -Math.sin(RA0)); ey.multiplyScalar(Math.cos(RA0)).addScaledVector(ex, Math.sin(RA0)); ex.copy(tmp);
        sky.material.uniforms.uEq.value.set(ex.x, ex.y, ex.z, ey.x, ey.y, ey.z, POLE.x, POLE.y, POLE.z);
        k.cam.pos.copy(CAM0); k.cam.near = 0.001; k.cam.far = 2e6;
      } else {
        objP.set(D, 0, 0); tmp.set(Math.cos(el), 0.06, Math.sin(el)).normalize(); sunD.copy(tmp); SUNP.copy(sunD).multiplyScalar(1e9);
        axis.set(-Math.sin((O.open || 20) * DEG), Math.cos((O.open || 20) * DEG), 0.25).normalize();
        sky.material.uniforms.uEq.value.set(1, 0, 0, 0, 0, -1, 0, 1, 0);
        earth.rotation.y = 2 * Math.PI * t / SID; earth.material.uniforms.uSun.value.copy(sunD);
        if (!k.focusId) k.cam.target.set(D * 0.45, 0, 0); k.cam.near = Math.max(10, k.cam.dist * 0.002); k.cam.far = 1e7;
      }
      grp.position.copy(objP); toCam.copy(camP).sub(objP).normalize();
      // repère de l'astre : y = axe de rotation, z = vers l'observateur (perpendiculaire à l'axe)
      if (O.mode === 8) { bz.copy(toCam); by.copy(axis).addScaledVector(bz, -axis.dot(bz)).normalize(); }
      else { by.copy(axis); tmp.copy(gnd ? ECEN : ORIG).sub(objP).normalize(); bz.copy(tmp).addScaledVector(by, -tmp.dot(by)).normalize(); }
      bx.crossVectors(by, bz); M4.makeBasis(bx, by, bz); grp.quaternion.setFromRotationMatrix(M4); grp.scale.setScalar(O.R);
      Qi.copy(grp.quaternion).invert(); const sunO = tmp.copy(sunD).applyQuaternion(Qi); BU.uSunO.value.copy(sunO); RU.uCamY.value = tmp2.copy(camP).sub(objP).applyQuaternion(Qi).y; RU.uCamO.value.copy(tmp2).divideScalar(O.R);
      ball.rotation.y = O.spin ? 2 * Math.PI * t / (O.spin * H) : 0; BU.uTime.value = time;
      // satellites : position sur l'orbite, ombres croisées, ordre de dessin (la profondeur est trop imprécise à ces distances)
      const showM = k.opt.moons && ML.length > 0; near = null; let ni = 0;
      for (let i = 0; i < MPOOL.length; i++) { const mm = MPOOL[i], m = ML[i]; mm.mesh.visible = showM && !!m; BU.uMS.value[i].set(0, 0, 0, 0); if (!mm.mesh.visible) continue;
        const lam = m.lam0 + 2 * Math.PI * t / (m.P * 86400); tmp.set(m.a * Math.sin(lam), -m.a * Math.cos(lam) * Math.sin(m.psi), m.a * Math.cos(lam) * Math.cos(m.psi)).applyQuaternion(grp.quaternion);
        mm.mesh.position.copy(objP).add(tmp); mm.mesh.scale.setScalar(m.r); mm.mesh.lookAt(objP); mm.u.uOcc.value.set(objP.x, objP.y, objP.z, O.R);
        BU.uMS.value[i].set(mm.mesh.position.x, mm.mesh.position.y, mm.mesh.position.z, m.r);
        const dd = mm.mesh.position.distanceTo(gnd ? CAM0 : ORIG), ang = 2 * Math.atan(m.r / dd) / DEG; if (!near || ang > near.ang) near = { n: m.n, d: dd, ang };
      }
      // vue de l'espace : les orbites et un repère pour chaque satellite (ils sont trop petits pour être vus à cette échelle)
      orbG.visible = showM && !gnd; orbG.position.copy(objP); orbG.quaternion.copy(grp.quaternion);
      MPOOL.forEach((mm, i) => { const m = ML[i]; mm.line.visible = mm.dot.visible = orbG.visible && !!m; if (!mm.line.visible) return; mm.line.scale.setScalar(m.a); mm.line.rotation.x = m.psi; mm.dot.position.copy(mm.mesh.position); mm.dot.scale.setScalar(Math.max(mm.mesh.position.distanceTo(camP) * 0.012, m.r * 3)); });
      const order = [{ o: ball, d: objP.distanceTo(camP) }].concat(MPOOL.filter(mm => mm.mesh.visible).map(mm => ({ o: mm.mesh, d: mm.mesh.position.distanceTo(camP) }))).sort((a, b) => b.d - a.d);
      order.forEach((e, i) => { e.o.renderOrder = -60 + i * 2; }); ring.renderOrder = ball.renderOrder + 1; comp.renderOrder = ball.renderOrder;
      for (const mt of FAR) mt.depthTest = !gnd;
      // le ciel, la mer, la ville
      const tc = tmp2.copy(objP).sub(camP).normalize(); objAlt = Math.asin(clamp(tc.y, -1, 1));
      u.uSun.value.copy(sunD); u.uOD.value.copy(tc); u.uAir.value = gnd ? 1 : 0; u.uT.value = time;
      const day = sstep(-0.12, 0.12, sunD.y), up = sstep(-0.05, 0.08, tc.y), angR = Math.atan(O.R / D);
      let lum = 0, lc = [1, 1, 1];
      if (O.star) { lum = Math.min(Math.sqrt(O.star.Fv), O.mode === 9 ? 1.3 : 0.6); lc = O.star.col; }
      else if (O.alb) { const kph = (1 - Math.cos(el)) / 2; lum = Math.sqrt(O.alb / 0.12 * Math.pow(O.R / RM, 2) * FULL_LUX / 110000) * kph; lc = [1, 0.95, 0.86]; }
      u.uOK.value.set(lc[0] * 0.55 * lum, lc[1] * 0.8 * lum, lc[2] * lum);
      const ext = Math.exp(-0.085 * Math.min(1 / (Math.max(tc.y, 0) + 0.035 * Math.exp(-Math.max(tc.y, 0) * 12)), 28));
      const og = O.star ? O.star.em * 0.12 : O.alb ? Math.min(0.1 + O.alb * 0.4, 0.4) * (1 - Math.cos(el)) / 2 : 0;
      u.uOG.value.set(lc[0] * og * ext * up, lc[1] * og * ext * up, lc[2] * og * ext * up); u.uOR.value = Math.cos(angR * (O.ring ? 1.6 : 1) + 0.01);
      const ol = 0.8 * lum * up * ext; u.uCityL.value.set(lc[0] * ol, lc[1] * ol, lc[2] * ol); u.uNight.value = 1 - sstep(-0.08, 0.1, sunD.y);
      SU.uStarB.value = gnd ? 1 : 1.3; SU.uSunB.value = 1; SU.uMWA.value.set(-0.8676, -0.198, 0.456);
      if (O.mode === 10) { const Dc = objP.distanceTo(camP); SU.uBH.value.copy(objP).sub(camP).normalize(); SU.uBHe.value = Math.sqrt(2 * O.R / Dc); SU.uBHs.value = 2.598 * O.R / Dc; } else SU.uBHe.value = 0;
      glow.visible = O.mode === 9; if (glow.visible) { glow.position.copy(objP); glow.scale.setScalar(O.R * (O.mode === 9 ? 7 : 2.8)); glow.material.color.setRGB(lc[0], lc[1], lc[2]); glow.material.opacity = (O.mode === 9 ? 1 : 0.5) * ext; }
      // contour de la vraie Lune, posé devant l'astre
      outline.visible = gnd && k.opt.outline && O.id !== 'moon'; if (outline.visible) { outline.position.copy(camP).addScaledVector(tc, 200000); outline.lookAt(camP); outline.scale.setScalar(RM * 200000 / D); }
      OBJPOI.label = O.name;
    },
    post: (t, k) => { const c = k.camera, a = [sky, cityM]; SU.uPxA.value = 2 * Math.tan(c.fov * Math.PI / 360) / Math.max(k.renderer.domElement.height, 1); for (const m of a) { const q = m.material.uniforms; q.uBasis.value.setFromMatrix4(c.matrixWorld); q.uTan.value = Math.tan(c.fov * Math.PI / 360); q.uAspect.value = c.aspect; } },
  });
  const S = kit.scene;
  // uniformes partagés par le ciel, la mer, la ville et les astres
  const U = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uOD: { value: new THREE.Vector3(1, 0, 0) }, uOK: { value: new THREE.Vector3() }, uAir: { value: 1 }, uT: { value: 0 }, uNight: { value: 1 }, uCityL: { value: new THREE.Vector3() }, uOG: { value: new THREE.Vector3() }, uOR: { value: 0.99 } };
  const bk = () => ({ uBasis: { value: new THREE.Matrix3() }, uTan: { value: 1 }, uAspect: { value: 1 } });
  const SU = { ...U, ...bk(), uEq: { value: new THREE.Matrix3() }, uStarB: { value: 1 }, uSunB: { value: 1 }, uBHe: { value: 0 }, uBHs: { value: 0 }, uPxA: { value: 0.001 }, uMWA: { value: new THREE.Vector3(0, 0, 1) }, uBH: { value: new THREE.Vector3(1, 0, 0) } };
  const sky = makeBackdrop(new THREE.ShaderMaterial({ uniforms: SU, vertexShader: BACKDROP_VERT, fragmentShader: SKY_F })); S.add(sky);
  const cityM = makeBackdrop(new THREE.ShaderMaterial({ uniforms: { ...U, ...bk() }, vertexShader: BACKDROP_VERT, fragmentShader: CITY_F, transparent: true })); cityM.renderOrder = 10; S.add(cityM);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(60, 128), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SEA_V, fragmentShader: SEA_F })); sea.rotation.x = -Math.PI / 2; sea.renderOrder = 1; S.add(sea);
  // l'astre : une boule (aplatie si besoin), des anneaux, un compagnon
  const tex = {}; const loadTex = (n) => { if (!n) return null; if (!tex[n]) { const x = new THREE.TextureLoader().load(window.ASSETS[n]); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; x.wrapS = THREE.RepeatWrapping; tex[n] = x; } return tex[n]; };
  const ballU = () => ({ ...U, uMS: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uOcc: { value: new THREE.Vector4() }, uMap: { value: null }, uMode: { value: 0 }, uGain: { value: 1 }, uEm: { value: 0 }, uTime: { value: 0 }, uDisc: { value: 1 }, uFl: { value: 1 }, uF2: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uCol: { value: new THREE.Vector3(1, 1, 1) }, uSunO: { value: new THREE.Vector3(0, 1, 0) } });
  const BU = ballU(), CU = ballU(); CU.uSunO = BU.uSunO;
  const grp = new THREE.Group(); S.add(grp);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 112), new THREE.ShaderMaterial({ uniforms: BU, vertexShader: BALL_V, fragmentShader: BALL_F, transparent: true })); grp.add(ball);
  const comp = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ uniforms: CU, vertexShader: BALL_V, fragmentShader: BALL_F, transparent: true })); grp.add(comp);
  const RU = { ...U, uSunO: BU.uSunO, uCamO: { value: new THREE.Vector3(0, 0, 10) }, uCamY: { value: 1 }, uKR: { value: 1 }, uFl: { value: 0.902 }, uGain: { value: 1 } };
  const MGEO = new THREE.SphereGeometry(1, 96, 64), MPOOL = Array.from({ length: 8 }, () => { const u = ballU(); u.uSunO = BU.uSunO; const mesh = new THREE.Mesh(MGEO, new THREE.ShaderMaterial({ uniforms: u, vertexShader: BALL_V, fragmentShader: BALL_F, transparent: true })); mesh.visible = false; S.add(mesh); return { mesh, u }; });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.36, 384, 1), new THREE.ShaderMaterial({ uniforms: RU, vertexShader: RING_V, fragmentShader: RING_F, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.renderOrder = 2; grp.add(ring);
  const orbG = new THREE.Group(); S.add(orbG); const OGEO = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 257 }, (_, i) => new THREE.Vector3(Math.sin(i / 128 * Math.PI), 0, Math.cos(i / 128 * Math.PI))));
  for (const mm of MPOOL) { mm.line = new THREE.LineLoop(OGEO, new THREE.LineBasicMaterial({ color: 0xe0cfa0, transparent: true, opacity: 0.4, depthWrite: false })); orbG.add(mm.line); mm.dot = makeGlow(0xfff2d8, 1, 0.9); S.add(mm.dot); }
  const FAR = [ball.material, comp.material, ...MPOOL.map(mm => mm.mesh.material)];
  const glow = makeGlow(0xffffff, 1, 1); S.add(glow);
  const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, i) => new THREE.Vector3(Math.cos(i / 64 * Math.PI), Math.sin(i / 64 * Math.PI), 0))), new THREE.LineBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false }));
  outline.renderOrder = 12; outline.frustumCulled = false; S.add(outline);
  const out2 = new THREE.LineLoop(outline.geometry, new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthTest: false, depthWrite: false })); out2.scale.setScalar(1.012); out2.renderOrder = 11; outline.add(out2);
  // vue de l'espace : la Terre et l'orbite de la Lune
  const earth = new THREE.Mesh(new THREE.SphereGeometry(RE, 128, 80), new THREE.ShaderMaterial({ uniforms: { uSun: { value: new THREE.Vector3(1, 0, 0) }, uHeat: { value: 0 }, uOcean: { value: 1 }, uOxy: { value: 1 }, uLife: { value: 1 }, uT: { value: 0 } }, vertexShader: EARTH_V.replace('vO=position', 'vO=position/6371.'), fragmentShader: EARTH_F })); S.add(earth);
  const orbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 257 }, (_, i) => new THREE.Vector3(Math.cos(i / 128 * Math.PI) * D, 0, Math.sin(i / 128 * Math.PI) * D))), new THREE.LineBasicMaterial({ color: 0x8fa0c8, transparent: true, opacity: 0.45, depthWrite: false })); S.add(orbit);

  function setObj(id) {
    O = BYID[id] || BYID.saturn; const f = O.f || 1;
    BU.uMap.value = loadTex(O.map); BU.uMode.value = O.mode; BU.uGain.value = O.gain || 1; BU.uDisc.value = O.disc || 1; BU.uFl.value = f; BU.uF2.value = 1 / (f * f); ball.scale.set(1, f, 1);
    BU.uTint.value.set(...(O.tint || [1, 1, 1])); BU.uEm.value = O.star ? O.star.em : 0; if (O.star) BU.uCol.value.set(...O.star.col);
    ball.visible = O.mode !== 10; ring.visible = !!O.ring; RU.uKR.value = O.ring || 1; RU.uFl.value = f;
    comp.visible = !!O.comp; if (O.comp) { CU.uMap.value = loadTex(O.comp.map); CU.uMode.value = 0; CU.uGain.value = 1.1; comp.scale.setScalar(O.comp.R / O.R); comp.position.set(O.comp.sep / O.R, 0, 0); }
    planMoons(); kit.setJournal(journalOf(O)); const sp = document.querySelector('#pois .poi span'); if (sp) sp.textContent = O.name;
  }
  // on règle la phase de chaque satellite pour que ses passages au plus près tombent la nuit, quand il est haut dans le ciel, à des heures différentes
  // on règle chaque satellite pour que ses passages au plus près tombent quand il est haut dans le ciel, à des heures différentes ;
  // on choisit la face de la planète tournée vers nous, et, pour le moment « au plus près », la phase qui l'éclaire en pleine nuit
  function planMoons() {
    const list = MOONS[O.id] || []; ML = list.map(m => ({ ...m })); SAT = null; flip = false; if (!ML.length) return;
    const g = new THREE.Vector3(), p = new THREE.Vector3(), ax = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), w = new THREE.Vector3(), sd = new THREE.Vector3();
    const frame = (tt, fl) => { const th = theta(tt); eq(th, 0, g); p.copy(ECEN).addScaledVector(g, D); eq(th + (fl ? 0 : Math.PI), Math.PI / 2 - (O.open || 20) * DEG, ax);
      Y.copy(ax); e.copy(ECEN).sub(p).normalize(); Z.copy(e).addScaledVector(Y, -e.dot(Y)).normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); q.setFromRotationMatrix(M); };
    const R = (i) => { const x = Math.sin(i * 12.9898 + 7.1) * 43758.5453; return x - Math.floor(x); };
    const plan = (fl) => {
      frame(3 * H, fl); const eL = e.clone().applyQuaternion(q.clone().invert()), latE = Math.asin(clamp(eL.y, -1, 1)), used = [], res = {}; let score = 0;
      ML.forEach((m, i) => { m.psi = m.lat ? -(latE - Math.sign(latE) * m.lat * DEG) : 0; m.dmin = Math.hypot(m.a * Math.sin(m.psi + latE), m.a * Math.cos(m.psi + latE) - D); });
      ML.filter(x => x.close).sort((a, b) => a.close - b.close).forEach((m, n) => {
        let best = null;
        for (let tc = 0.6 * H; tc <= 11.4 * H; tc += 0.2 * H) {
          if (used.some(u => Math.abs(u - tc) < 1.8 * H)) continue; frame(tc, fl);
          w.set(0, -m.a * Math.sin(m.psi), m.a * Math.cos(m.psi)).applyQuaternion(q).add(p).sub(CAM0).normalize();
          if (!best || w.y > best.alt) best = { tc, alt: w.y, dir: w.clone() };
        }
        if (best) { used.push(best.tc); res[m.n] = best; score += best.alt * (n ? 0.3 : 1); }
      });
      return { score, res };
    };
    const a0 = plan(false), a1 = plan(true); flip = a1.score > a0.score; const A = flip ? a1 : plan(false);
    ML.forEach((m, i) => { const b = A.res[m.n]; m.lam0 = b ? -2 * Math.PI * b.tc / (m.P * 86400) : 2 * Math.PI * R(i + O.R); if (b) { m.tc = b.tc; if (!SAT || m.close < SAT.close) SAT = m; } });
    if (SAT) { const b = A.res[SAT.n]; let bs = -1; for (const ph in PH) { eq(theta(b.tc) + PH[ph] * DEG, 0, sd); const sc = (1 - b.dir.dot(sd)) / 2 * (1 - sstep(-0.2, 0, sd.y)); if (sc > bs) { bs = sc; SAT.ph = ph; } } MSAT.t = SAT.tc; }
    ML.forEach((m, i) => { const mm = MPOOL[i]; m.mesh = mm.mesh; const u = mm.u; u.uMap.value = loadTex(m.map); u.uMode.value = m.mode !== undefined ? m.mode : 0; u.uGain.value = m.gain || 1.1; u.uTint.value.set(...(m.tint || [1, 1, 1])); u.uEm.value = 0; });
    const sp = document.querySelectorAll('#pois .poi span'); if (sp[1] && SAT) sp[1].textContent = SAT.n;
  }
  setObj(kit.opt.obj);
  kit.run();
}
