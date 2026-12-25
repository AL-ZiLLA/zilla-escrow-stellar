import { ShaderMaterial } from "three";

// Object-space coordinates keep the machining and edge reflections registered
// to the three moving parts. Studio strips are evaluated in the shader, so the
// scene doesn't need a remote HDR map, a bloom pass or a transmission buffer.
const vertexShader = `
varying vec3 p;
varying vec3 n;
void main() {
  p = position;
  n = normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

const studio = `
varying vec3 p;
varying vec3 n;
uniform float sweep;
uniform float pulse;
uniform float lightShift;
uniform float halfHeight;
uniform float halfWidth;
uniform float radius;
float gaussian(float x, float w) { return exp(-x*x/(w*w)); }
float noise1(float x) { return fract(sin(x * 73.35)*17537.41); }
float edge(vec2 v) {
  vec2 q = abs(v) - halfWidth + radius;
  return radius - length(max(q,0.)) - min(max(q.x,q.y),0.);
}
void main() {
  vec3 N = normalize(n);
  float y = p.y / halfHeight;
  float x = dot(p.xz,vec2(.623,-.782));
  float z = dot(p.xz,vec2(.782,.623));
  float d = edge(p.xz);
  float angle = atan(N.x, N.z + .00001);
  float front = gaussian(angle-.90,.45);
  float strip = gaussian(angle-.82,.095) + .66*gaussian(angle-.59,.022)
              + .66*gaussian(angle-2.17,.07) + .51*gaussian(angle+.33,.08);
  float glint = gaussian(x-sweep,.32);
`;

const metal = `
  float scratch = noise1(floor((p.z * .72 + p.x * .24)*480.));
  float brush = (scratch-.5)*.049 + (noise1(floor(y*165.))-.5)*.021;
  float key = gaussian(x + .43*z + 1.36 + lightShift, .89);
  float fill = gaussian(x + .41*z - 1.65 - lightShift, .43);
  float broad = gaussian(x + .39*z - .86, .85);
  float top = .16 + .53*key + .22*fill + .14*broad + .026*z;
  top += .14*glint + brush*(.6+key);
  vec3 face = vec3(top*.98,top*.974,top*1.035);
  face += vec3(.54,.48,.46)*gaussian(d-.054,.012);
  face *= 1.-.25*gaussian(d-.083,.009);
  float band = .045 + .044*(1.-y) + .04*sin(4.*x) + .28*front + strip + brush*.32
             + .27*gaussian(x+2.46,.09) + .34*gaussian(x-2.30,.085);
  vec3 side = vec3(band,band*.985,band*1.045);
  side += vec3(.92,.88,.90)*(gaussian(y-.88,.047)+.55*gaussian(y+.88,.05));
  side *= 1.-.46*gaussian(y+.68,.036);
  side += vec3(.12,.008,.001)*pow(abs(y),4.);
  vec3 c = mix(side,face,smoothstep(.63,.99,N.y));
  c += vec3(.85,.84,.88)*gaussian(N.y-.59,.20)*(.45+key+strip);
  #ifdef FOOT
    c *= .84-.69*smoothstep(.09,.73,d);
    c += vec3(.21,.005,.002)*gaussian(z-.15,.83)*max(0.,N.y);
    c += vec3(.47,.032,.006)*gaussian(y-.91,.12);
  #endif
  gl_FragColor = vec4(c,1.);
}`;

// Refract the camera ray into the glass and evaluate the inset facet at
// the bottom plane. The rounded edge distance produces two internal rims.
const ruby = `
  vec3 V = normalize(vec3(.68,.49,.544));
  vec3 T = refract(-V,N,.661);
  float depth = (p.y+halfHeight)/max(.1,-T.y);
  vec2 back = p.xz + T.xz*depth;
  float inset = edge(back);
  float rim = gaussian(d-.054,.022)+gaussian(inset-.025,.035);
  float fresnel = pow(1.-max(0.,dot(N,V)),3.);
  float hot = gaussian(x+.8,.37) + .82*gaussian(x-1.65,.55);
  float core = gaussian(length(back),1.3);
  float filament = gaussian(abs(y)-.89,.045);
  vec3 c = vec3(.22,0.,.002) + vec3(.48,.002,.002)*(hot+.72*front);
  c += vec3(1.24,.157,.08)*(strip+1.45*rim+.34*fresnel+filament+.72*glint);
  c += vec3(.68,.043,.012)*(core+pulse*.65);
  c += vec3(.85,.16,.09)*gaussian(N.y-.53,.15);
  float caustic = gaussian(y+.72,.075)*smoothstep(-.5,2.,z);
  c += vec3(.70,.105,.04)*caustic + vec3(.86,.055,.015)*front;
  // Refracted light from the two thin perimeter strips on the core.
  vec2 hit = p.xz + T.xz * ((p.y-.159)/max(.1,-T.y));
  vec2 q = abs(hit) - .84;
  float border = length(max(q,0.)) + min(max(q.x,q.y),0.) - .13;
  float neon = (gaussian(border,.017)+.79*gaussian(border-.08,.019)) * step(.16,p.y);
  c += neon * vec3(1.6,.87,.51) + vec3(.56,.075,.003)*gaussian(border,.11);
  c += vec3(1.,.46,.19)*pulse*(.34*filament+.44*rim+.6*neon);
  float portal = smoothstep(.5,1.25,max(abs(back.x),abs(back.y)));
  float alpha = .27+.48*portal+.67*neon+.13*hot+.23*rim+.21*filament+.25*strip;
  gl_FragColor = vec4(c,clamp(alpha,.24,.97));
}`;

export function finish(
  kind: "lid" | "base" | "glass",
  size: number,
  height: number,
  radius: number,
) {
  const glass = kind === "glass";
  return new ShaderMaterial({
    vertexShader,
    fragmentShader: studio + (glass ? ruby : metal),
    defines: kind === "base" ? { FOOT: 1 } : {},
    transparent: glass,
    depthWrite: !glass,
    uniforms: {
      halfWidth: { value: size / 2 },
      halfHeight: { value: height / 2 },
      radius: { value: radius },
      pulse: { value: 0 },
      lightShift: { value: 0 },
      sweep: { value: -6 },
    },
  });
}
