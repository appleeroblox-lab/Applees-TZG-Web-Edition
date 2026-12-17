export const GRAPHICS_MODES=['Low','Medium','High','Ultra','Ultra+','Ultra Extreme','Ultra Extreme+'];
const policies={
 Low:{clouds:4,scenery:3,sceneryDistance:85,effects:false,stars:70,grass:3000,mobileGrass:3500,mobileScenery:2,shadowSize:512,mobileShadowSize:512,ratio:.7,mobileRatio:.7,pixels:3500000,mobilePixels:1100000,terrainRadius:2,sharpness:0,description:'Performance · fewer clouds and decorations · effects off'},
 Medium:{clouds:8,scenery:7,sceneryDistance:150,effects:true,stars:140,grass:8000,mobileGrass:3500,mobileScenery:3,shadowSize:512,mobileShadowSize:512,ratio:1.25,mobileRatio:.9,pixels:3500000,mobilePixels:1100000,terrainRadius:2,sharpness:0,description:'Balanced · more clouds and decorations · color effects'},
 High:{clouds:12,scenery:12,sceneryDistance:250,effects:true,stars:220,grass:12000,mobileGrass:3500,mobileScenery:4,shadowSize:1024,mobileShadowSize:512,ratio:1.7,mobileRatio:1.1,pixels:3500000,mobilePixels:1100000,terrainRadius:3,sharpness:0,description:'Detailed · full clouds and decorations · depth effects'},
 Ultra:{clouds:18,scenery:18,sceneryDistance:300,effects:true,stars:360,grass:16000,mobileGrass:4500,mobileScenery:6,shadowSize:2048,mobileShadowSize:1024,ratio:1.8,mobileRatio:1.35,pixels:4500000,mobilePixels:1600000,terrainRadius:3,sharpness:.12,description:'Ultra · cloud billows, planet relief, warm highlights and sharper image · 2048px desktop shadows'},
 'Ultra+':{clouds:24,scenery:8,sceneryDistance:360,effects:true,stars:600,grass:20000,mobileGrass:5500,mobileScenery:8,shadowSize:4096,mobileShadowSize:2048,ratio:2,mobileRatio:1.6,pixels:5500000,mobilePixels:2200000,terrainRadius:4,sharpness:.22,description:'Ultra+ · finest planet relief, cloud detail and bright accretion rings · 4096px desktop shadows'}
};
for(const [name,detail] of Object.entries({"Low": [0, 1, 0, 8], "Medium": [1, 2, 0, 16], "High": [2, 4, 0.04, 24], "Ultra": [3, 8, 0.12, 40], "Ultra+": [4, 16, 0.2, 56]})){Object.assign(policies[name],{planetDetail:detail[0],anisotropy:detail[1],bloom:detail[2],trailSamples:detail[3]})}
// Keep shadow maps within the Ultra+ memory budget.
policies['Ultra Extreme']={
 ...policies['Ultra+'], extreme:true, stars:900, clouds:28, planetDetail:5, mobileDetail:3,
 grass:22000, mobileGrass:6000, sceneryDistance:390,
 ratio:2.2, mobileRatio:1.7, pixels:6200000, mobilePixels:2450000,
 description:'Ultra Extreme · finer planet relief, fuller clouds and 900 stars'
};
policies['Ultra Extreme+']={
 ...policies['Ultra Extreme'], stars:1200, clouds:32, planetDetail:6, mobileDetail:4,
 grass:24000, mobileGrass:6500, sceneryDistance:420,
 ratio:2.5, mobileRatio:1.85, pixels:7500000, mobilePixels:2800000,
 description:'Ultra Extreme+ · maximum surface detail, denser grass and 1,200 stars'
};
export function graphicsPolicy(quality='Medium'){return policies[quality]||policies.Medium}
