/*
 * Sky Clouds — the GLSL of the three cloud effects (volumetric, flythrough
 * and fog) in raw WebGL2 (GLSL ES 3.00), opened up into a sky: a sun / moon
 * from the time of day, a disc, a horizon glow, cloud cover / density / slab,
 * wind and a camera. With the knobs at their defaults the result is the
 * classic look — every constant below that isn't a uniform is tuned for it.
 *
 * Every scene shader writes (colour, coverage): the alpha is how much cloud
 * covers the sky there, so the composite pass can lay crisp full-resolution
 * stars only where the sky shows through.
 */

/** One full-screen triangle, no buffers (gl_VertexID). */
export const FULLSCREEN_VERT = /* glsl */ `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

/** Shared by every scene: the classic "framing" — gl_FragCoord over a
 *  resolution `uFrame` times smaller (the view is measured in CSS px while
 *  the buffer is in device px, so at `uFrame` 2 the view is twice as wide,
 *  anchored at the bottom-left). `viewCoord` is the gl_FragCoord the scene
 *  maths sees. */
const COMMON = /* glsl */ `
uniform vec2 uResolution;   // render-target px
uniform float uFrame;       // 1 = the narrow framing, 2 = the classic wide one
uniform vec2 uParallax;     // pointer offset for the 2D scenes, in view units
vec2 viewRes() { return uResolution / uFrame; }
vec2 viewCoord() { return gl_FragCoord.xy; }
`;

/** CLOUDS — volumetric clouds (a LOD raymarcher through 3D value noise), opened up. */
export const CLOUDS_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 fragColor;
${COMMON}
uniform vec3 skyColor;
uniform vec3 cloudColor;
uniform vec3 cloudShadowColor;
uniform vec3 sunColor;
uniform vec3 sunlightColor;
uniform vec3 sunGlareColor;

uniform vec3 uSunDir;       // the light: the sun, or the moon at night
uniform mat3 uCamera;       // setCamera(ro, ta, 0), built on the CPU
uniform vec3 uOrigin;       // ro
uniform vec3 uDrift;        // speed * (time + start offset), integrated
uniform float uCover;       // + to the density offset (0 = default)
uniform float uDensity;     // default 0.4
uniform float uLayer;       // the cloud deck's height offset (0 = default)
uniform float uThickness;   // slab depth under the deck (large = an endless half-space)
uniform float uHaze;        // x the default 0.003 distance fog
uniform float uSteps;       // x the default 20/25/30/40 march steps
uniform float uNight;       // 0 day .. 1 night: lowers the sky's lift
uniform float uHorizon;     // horizon glow + the lower sky's lift (0 = off)
uniform float uSunDisc;     // a drawn disc takes over from the broad glow (0 = glow only)
uniform float uLining;      // silver lining — forward-scattered light on thin cloud (0 = off)
uniform float uStreaks;     // cirrus: the noise drawn out along the wind (0 = off)
uniform vec2 uWindDir;      // the drift's direction on the ground plane (unit)

float gPhase;               // forward-scattering lobe towards the light

// Volumetric clouds. It performs level of detail (LOD) for faster rendering
float hash(float p) {
  p = fract(p * 0.011);
  p *= (p + 7.5);
  p *= (p + p);
  return fract(p);
}

float noise( vec3 x ){
    // The noise function returns a value in the range -1.0f -> 1.0f
    vec3 p = floor(x);
    vec3 f = fract(x);
    f       = f*f*(3.0-2.0*f);
    float n = p.x + p.y*57.0 + 113.0*p.z;
    return mix(mix(mix( hash(n+0.0  ), hash(n+1.0  ),f.x),
                   mix( hash(n+57.0 ), hash(n+58.0 ),f.x),f.y),
               mix(mix( hash(n+113.0), hash(n+114.0),f.x),
                   mix( hash(n+170.0), hash(n+171.0),f.x),f.y),f.z);
}

// The classic clamp( 1.5 - p.y - 2.0 + 1.75*f, 0.0, 1.0 ), plus cover, a deck
// height and a slab floor. The floor billows with the same noise, so a deck
// seen from below has a lumpy underside, not a ceiling (deep slab = the classic look).
float shape( in vec3 p, float f ){
    float y = p.y - uLayer;
    float d = clamp( 1.5 - y - 2.0 + uCover + 1.75*f, 0.0, 1.0 );
    return d * clamp( (y + uThickness) * 2.0 + (f - 0.5) * 3.0, 0.0, 1.0 );
}

// Cirrus: squeeze the noise along the wind and stretch it across, so the
// cells become long wisps (identity at 0 — plain isotropic noise).
vec3 streak( in vec3 q ){
    if (uStreaks <= 0.0) return q;
    vec2 w = uWindDir;
    float a = dot(q.xz, w);
    float b = dot(q.xz, vec2(-w.y, w.x));
    a *= 1.0 - 0.88*uStreaks;
    b *= 1.0 + 0.6*uStreaks;
    return vec3(a*w.x - b*w.y, q.y*(1.0 + 1.5*uStreaks), a*w.y + b*w.x);
}

float map5( in vec3 p ){
    vec3 q = streak(p - uDrift);
    float f;
    f  = 0.50000*noise( q ); q = q*2.02;
    f += 0.25000*noise( q ); q = q*2.03;
    f += 0.12500*noise( q ); q = q*2.01;
    f += 0.06250*noise( q ); q = q*2.02;
    f += 0.03125*noise( q );
    return shape( p, f );
}
float map4( in vec3 p ){
    vec3 q = streak(p - uDrift);
    float f;
    f  = 0.50000*noise( q ); q = q*2.02;
    f += 0.25000*noise( q ); q = q*2.03;
    f += 0.12500*noise( q ); q = q*2.01;
    f += 0.06250*noise( q );
    return shape( p, f );
}
float map3( in vec3 p ){
    vec3 q = streak(p - uDrift);
    float f;
    f  = 0.50000*noise( q ); q = q*2.02;
    f += 0.25000*noise( q ); q = q*2.03;
    f += 0.12500*noise( q );
    return shape( p, f );
}
float map2( in vec3 p ){
    vec3 q = streak(p - uDrift);
    float f;
    f  = 0.50000*noise( q ); q = q*2.02;
    f += 0.25000*noise( q );
    return shape( p, f );
}

vec4 integrate( in vec4 sum, in float dif, in float den, in vec3 bgcol, in float t ){
    // lighting
    vec3 lin = cloudColor*1.4 + sunlightColor*dif;
    vec4 col = vec4( mix( vec3(1.0,0.95,0.8), cloudShadowColor, den ), den );
    col.xyz *= lin;
    // silver lining: thin cloud towards the light scatters it forward — the
    // bright rims round a sun (or moon) behind the clouds
    float thin = 1.0 - den;
    col.xyz += uLining * sunColor * gPhase * thin * (0.3 + 0.7*thin) * (0.35 + 0.65*dif);
    col.xyz = mix( col.xyz, bgcol, 1.0-exp(-0.003*uHaze*t*t) );
    // front to back blending
    col.a *= uDensity;
    col.rgb *= col.a;
    return sum + col*(1.0-sum.a);
}

// The classic march breaks when y leaves [-3, 2]; here only when the ray is leaving the
// deck for good, so a camera above (or under) the clouds still reaches them.
// The bounds are also clipped to where shape() can be non-zero at all — the
// noise f stays under 1, so nothing lies above layer + 1.25 + cover or under
// layer - thickness - 0.75 — which ends a ray through a thin deck (cumulus,
// cirrus, a ceiling) as soon as it is out, instead of marching on through
// empty sky. For the default deck the result is the same picture.
float gTop;                 // highest y a cloud can reach
float gBottom;              // lowest
#define LEAVING(pos) ((pos.y < gBottom && rd.y <= 0.0) || (pos.y > gTop && rd.y >= 0.0))
#define MARCH(STEPS,MAPLOD) for(int i=0; i<int(float(STEPS)*uSteps); i++) { vec3  pos = ro + t*rd; if( LEAVING(pos) || sum.a > 0.99 ) break; float den = MAPLOD( pos ); if( den>0.01 ) { float dif = clamp((den - MAPLOD(pos+0.3*uSunDir))/0.6, 0.0, 1.0 ); sum = integrate( sum, dif, den, bgcol, t ); } t += max(0.075,0.02*t) / uSteps; }

vec4 raymarch( in vec3 ro, in vec3 rd, in vec3 bgcol ){
    vec4 sum = vec4(0.0);

    gTop = min(2.0 + max(uLayer, 0.0), uLayer + 1.25 + max(uCover, 0.0));
    gBottom = max(-3.0 + uLayer, uLayer - uThickness - 0.75);
    // A camera outside the deck starts where its ray enters it.
    float t = 0.0;
    if (ro.y > gTop && rd.y < 0.0) t = (gTop - ro.y) / rd.y;
    else if (ro.y < gBottom && rd.y > 0.0) t = (gBottom - ro.y) / rd.y;

    MARCH(20,map5);
    MARCH(25,map4);
    MARCH(30,map3);
    MARCH(40,map2);

    return clamp( sum, 0.0, 1.0 );
}

vec4 render( in vec3 ro, in vec3 rd, in vec2 p ){
    // background sky
    float sun = clamp( dot(uSunDir,rd), 0.0, 1.0 );
    // two Henyey-Greenstein lobes (g 0.85 and 0.4), tamed to stay in range
    float mu = dot(uSunDir, rd);
    float h1 = 0.2775 / pow(1.7225 - 1.7*mu, 1.5);
    float h2 = 0.84 / pow(1.16 - 0.8*mu, 1.5);
    gPhase = min(0.06*h1 + 0.12*h2, 2.2);
    float day = 1.0 - uNight;
    vec3 col = skyColor - rd.y*0.2*vec3(1.0,0.5,1.0)*(0.3 + 0.7*day) + 0.15*0.5*(0.15 + 0.85*day);
    // The broad glow stands in for a sun; with a disc (and its halo, drawn in
    // the composite) it steps back, so the disc isn't lost in a white-out
    float glow = 1.0 - 0.55*clamp(uSunDisc, 0.0, 1.0);
    col += 0.2*sunColor*pow( sun, 8.0 )*glow;
    // horizon glow, warmest towards the light
    col += uHorizon*sunGlareColor*pow( 1.0 - clamp(abs(rd.y), 0.0, 1.0), 6.0 )*(0.35 + 0.65*sun*sun);
    // the lower sky lifts towards the horizon — paler and lighter, as air
    // scatters more light low down; faint at night
    float low = pow( 1.0 - clamp(rd.y, 0.0, 1.0), 4.0 );
    col = mix( col, mix(skyColor, vec3(1.0), 0.6) + 0.06, clamp(uHorizon, 0.0, 1.0)*0.7*low*(0.2 + 0.8*day) );
    // (the sun / moon disc and its halo are drawn crisp, at full size, in
    // the composite pass — behind the clouds' coverage)

    // clouds
    vec4 res = raymarch( ro, rd, col );
    col = col*(1.0-res.w) + res.xyz;

    // sun glare
    col += 0.2*sunGlareColor*pow( sun, 3.0 )*glow;

    return vec4( col, res.w );
}

void main(){
    vec2 R = viewRes();
    vec2 p = (-R + 2.0*viewCoord())/ R.y;
    vec3 rd = uCamera * normalize( vec3(p.xy,1.5) );
    fragColor = render( uOrigin, rd, p );
}
`;

/** CLOUDS2 — a cheap texture-noise flythrough, with wind and a sun. */
export const CLOUDS2_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 fragColor;
${COMMON}
uniform sampler2D iTex;
uniform vec3 skyColor;
uniform vec3 cloudColor;    // the tool's cloud-shadow slot
uniform vec3 lightColor;    // the tool's sunlight slot
uniform vec3 sunColor;
uniform vec3 sunGlareColor;
uniform vec3 uSunDir;
uniform mat3 uCamera;
uniform vec2 uFlow;         // p.xz += time*0.5*speed, integrated + turned by the wind
uniform float uSway;        // sin(time*0.25*speed)*0.25, integrated
uniform float uCover;       // 0 = default
uniform float uDensity;     // default 0.4
uniform float uLayer;       // 0 = default
uniform float uTilt;        // 0 = the horizon at 0.65
uniform float uNight;
uniform float uSunDisc;     // a drawn disc takes over from the broad glow (0 = glow only)
uniform float uHorizon;     // the lower sky's lift towards the horizon (0 = off)

// The base tap: texture(iTex, fract((s*p.zw + ceil(s*p.x)) / 200.0)).y / (s += s) * 4.0.
// Read at an explicit mip — the screen footprint of the continuous part
// (p.zw moves 0.05·t/R.y per pixel, ×s, ×256 texels) — because the implicit
// derivatives jump at every fract() wrap and ceil() step and dropped those
// pixels to the coarsest mip: a speckled mesh in thin cloud.
// \`lod\` is the first octave's; each octave doubles s: +1.
float tap(vec4 p, inout float s, float lod){
  return textureLod(iTex, (s*p.zw + ceil(s*p.x)) / 200.0, lod).y / (s += s) * 4.0;
}
// Interleaved gradient noise: an even per-pixel step jitter.
// A sin(dot(coord, coord)) jitter rings into a moiré mesh at a reduced
// render scale; same amplitude (± half a step), no structure.
float ign(vec2 c){ return fract(52.9829189 * fract(dot(c, vec2(0.06711056, 0.00583715)))); }

void main(){
    vec2 coord = viewCoord() + uParallax * uResolution.y;
    vec2 R = viewRes();
    vec4 p, d = vec4(0.8, 0, coord / R.y - 0.65 - vec2(0.0, uTilt));
    float day = 1.0 - uNight;
    // sky gradient; a horizon lift also eases how dark the zenith gets, so
    // the sky reads as a gradient down to a bright horizon, not a black
    // cap over it (0 = off)
    vec3 out1 = skyColor - d.w * (0.3 + 0.7*day) * (1.0 - 0.55*clamp(uHorizon, 0.0, 1.0));
    // the sun in this scene's frame: x forward, z right, w up
    vec3 rd = uCamera * normalize(vec3(d.z, d.w, 0.8));
    float sun = clamp(dot(uSunDir, rd), 0.0, 1.0);
    float glow = 1.0 - 0.55*clamp(uSunDisc, 0.0, 1.0);
    out1 += 0.2*sunColor*pow(sun, 8.0)*glow;
    // the lower sky lifts towards the horizon — paler and lighter;
    // d.w is 0 on the horizon line, faint at night
    float low = exp(-max(d.w, 0.0) * 3.0);
    out1 = mix(out1, mix(skyColor, vec3(1.0), 0.6) + 0.06, clamp(uHorizon, 0.0, 1.0)*0.75*low*(0.2 + 0.8*day));
    vec3 sky = out1;
    float foot = log2(0.05 * 256.0 / (200.0 * R.y)); // + log2(t·s): the mip
    float s, f, t = 200.0 + (2.0*ign(gl_FragCoord.xy) - 1.0);
    const float MAX_ITER = 100.0;
    for (float i = 1.0; i <= MAX_ITER; i += 1.0) {
      t -= 2.0; if (t < 0.0) { break; } // march step
      p = 0.05 * t * d;
      p.xz += uFlow; // movement through space
      p.x += uSway;
      s = 2.0;
      f = p.w + 1.0 - uLayer - uCover;
      float lod = foot + log2(t) + 1.0; // s = 2
      f -= tap(p, s, lod); f -= tap(p, s, lod + 1.0); f -= tap(p, s, lod + 2.0); f -= tap(p, s, lod + 3.0);
      if (f < 0.0) {
        vec3 cloudColorShading = mix(lightColor, cloudColor, -f);
        out1 = mix(out1, cloudColorShading, -f * uDensity);
      }
    }
    // coverage before the glare, so the glow round the sun isn't read as cloud
    float cover = clamp(length(out1 - sky) * 2.5, 0.0, 1.0);
    out1 += 0.2*sunGlareColor*pow(sun, 3.0)*glow;
    fragColor = vec4(out1, cover);
}
`;

/** FOG — a domain-warped fbm of 2D value noise. */
export const FOG_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 fragColor;
${COMMON}
uniform float blurFactor;
uniform vec3 baseColor;
uniform vec3 lowlightColor;
uniform vec3 midtoneColor;
uniform vec3 highlightColor;
uniform float zoom;
uniform vec2 uFlow;         // dir * time, integrated
uniform float uWind;        // turns the field, so the flow turns with it

float random (in vec2 _st) {
  return fract(sin(dot(_st.xy,
                     vec2(0.129898,0.78233)))*
        437.585453123);
}

// 2D value noise, smoothstep-interpolated
float noise (in vec2 _st) {
  vec2 i = floor(_st);
  vec2 f = fract(_st);

  // Four corners in 2D of a tile
  float a = random(i);
  float b = random(i + vec2(1.0, 0.0));
  float c = random(i + vec2(0.0, 1.0));
  float d = random(i + vec2(1.0, 1.0));

  vec2 u = f * f * (3.0 - 2.0 * f);

  return mix(a, b, u.x) +
          (c - a)* u.y * (1.0 - u.x) +
          (d - b) * u.x * u.y;
}

#define NUM_OCTAVES 6

float fbm ( in vec2 _st) {
  float v = 0.0;
  float a = blurFactor;
  vec2 shift = vec2(100.0);
  // Rotate to reduce axial bias
  mat2 rot = mat2(cos(0.5), sin(0.5),
                  -sin(0.5), cos(0.50));
  for (int i = 0; i < NUM_OCTAVES; ++i) {
      v += a * noise(_st);
      _st = rot * _st * 2.0 + shift;
      a *= (1. - blurFactor);
  }
  return v;
}

void main() {
  vec2 R = viewRes();
  vec2 st = (viewCoord() + uParallax * uResolution.y) / R.xy*3.;
  st.x *= 0.7 * R.x / R.y ; // Still keep it more landscape than square
  st *= zoom;
  float cw = cos(uWind), sw = sin(uWind);
  st = mat2(cw, sw, -sw, cw) * st;

  vec3 color = vec3(0.0);

  vec2 q = vec2(0.);
  q.x = fbm( st + 0.00*uFlow.x);
  q.y = fbm( st + vec2(1.0));

  vec2 r = vec2(0.);
  r.x = fbm( st + 1.0*q + vec2(1.7,9.2)+ uFlow.x );
  r.y = fbm( st + 1.0*q + vec2(8.3,2.8)+ uFlow.y);

  float f = fbm(st+r);

  color = mix(baseColor,
              lowlightColor,
              clamp((f*f)*4.0,0.0,1.0));

  color = mix(color,
              midtoneColor,
              clamp(length(q),0.0,1.0));

  color = mix(color,
              highlightColor,
              clamp(length(r.x),0.0,1.0));

  vec3 finalColor = mix(baseColor, color, f*f*f+.6*f*f+.5*f);
  fragColor = vec4(finalColor, 1.0);
}
`;

/**
 * The composite: the scene (or two, mid cross-fade) upscaled to the canvas,
 * with the crisp full-resolution extras where the sky shows through: the sun
 * (a limb-darkened disc and its bloom) or, at night, the moon (maria, phase,
 * limb, a soft corona), stars, film grain and a dither that keeps the
 * low-resolution gradients from banding. The scene's alpha is its cloud
 * coverage: thin cloud lets the disc through dimmed and glows with its halo.
 */
export const COMPOSITE_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 fragColor;
uniform sampler2D uSceneA;
uniform sampler2D uSceneB;
uniform float uMix;         // 0 = A, 1 = B
uniform float uSoftA;       // 1 = smooth that scene's per-pixel step jitter (CLOUDS2)
uniform float uSoftB;
uniform vec2 uResolution;   // output px
uniform float uFrame;
uniform mat3 uCamera;
uniform float uStars;       // stars x night
uniform int uRayMode;       // 0 = no sky rays (fog), 1 = CLOUDS' camera, 2 = CLOUDS2's
uniform float uTilt;        // CLOUDS2's horizon shift
uniform vec2 uParallax;     // CLOUDS2's pointer offset
uniform float uGrain;
uniform float uTime;
uniform vec3 uSunDir;       // the light: the sun, or the moon at night
uniform float uSunCos;      // cos of the disc's angular radius
uniform vec3 uSunColor;
uniform vec3 uGlareColor;
uniform float uDisc;        // disc strength (0 = no disc)
uniform float uHalo;        // the bloom round the disc
uniform float uNight;       // 0 = the sun .. 1 = the moon
uniform float uMoonPhase;   // 0 = full .. 1 = a thin crescent

float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float h31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float stars(vec3 rd) {
  float acc = 0.0;
  for (int layer = 0; layer < 3; layer++) {
    float scale = layer == 0 ? 90.0 : layer == 1 ? 190.0 : 330.0;
    vec3 p = rd * scale;
    vec3 c = floor(p);
    vec3 f = fract(p) - 0.5;
    float h = h31(c + float(layer) * 17.0);
    if (h > (layer == 0 ? 0.968 : layer == 1 ? 0.952 : 0.93)) {
      vec3 o = vec3(h31(c + 3.1), h31(c + 7.7), h31(c + 11.3)) - 0.5;
      float d = length(f - o * 0.6);
      float size = layer == 0 ? 0.17 : layer == 1 ? 0.11 : 0.08;
      float tw = 0.65 + 0.35 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
      acc += smoothstep(size, 0.0, d) * tw * (layer == 0 ? 1.0 : layer == 1 ? 0.6 : 0.35) * (0.4 + 0.6 * fract(h * 91.0));
    }
  }
  return acc;
}

// Value noise + fbm for the moon's maria and highlands.
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * vnoise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    a *= 0.5;
  }
  return v;
}

// The moon on its unit disc: rgb = its light, a = how much of the sky it hides.
vec4 moon(vec2 uv, float aa) {
  float r = length(uv);
  float edge = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
  if (edge <= 0.0) return vec4(0.0);
  vec3 n = vec3(uv, sqrt(max(0.0, 1.0 - r * r)));
  // Surface features on the sphere, foreshortened towards the limb.
  vec2 s = n.xy / (0.55 + 0.45 * n.z);
  float m = fbm(s * 1.35 + vec2(4.2, 1.7));
  float maria = smoothstep(0.47, 0.62, m);
  float high = fbm(s * 4.0 + 9.3);
  float rays = smoothstep(0.62, 0.86, vnoise(s * 4.5 + 3.0)) * (1.0 - maria);
  float albedo = mix(1.0, 0.52, maria) * (0.84 + 0.22 * high) + 0.1 * rays;
  // Phase: the sun lights it from below-right, past the terminator only earthshine.
  float a = uMoonPhase * 2.7;
  vec3 L = normalize(vec3(sin(a) * 0.92, -sin(a) * 0.38, cos(a)));
  float lit = smoothstep(-0.06, 0.1, dot(n, L));
  // Nearly flat to the limb (Lommel-Seeliger), a touch of darkening at it.
  float limb = 0.74 + 0.26 * pow(n.z, 0.6);
  vec3 tint = mix(vec3(1.0, 0.97, 0.9), uSunColor, 0.22);
  vec3 lightCol = tint * albedo * (lit * limb * 0.88 + 0.03 * (1.0 - lit));
  return vec4(lightCol, edge);
}

// CLOUDS2's step jitter is per scene pixel; a 3×3 tent (four bilinear taps
// half a texel off) melts it into the soft cloud instead of a visible hatch.
vec4 sceneTap(sampler2D tex, vec2 uv, float soft) {
  if (soft < 0.5) return texture(tex, uv);
  vec2 o = 0.5 / vec2(textureSize(tex, 0));
  return 0.25 * (texture(tex, uv + vec2(o.x, o.y)) + texture(tex, uv + vec2(-o.x, o.y))
               + texture(tex, uv + vec2(o.x, -o.y)) + texture(tex, uv - o));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec4 a = sceneTap(uSceneA, uv, uSoftA);
  vec4 b = uMix > 0.0 ? sceneTap(uSceneB, uv, uSoftB) : a;
  vec4 s = mix(a, b, uMix);
  vec3 col = s.rgb;
  float cover = clamp(s.a, 0.0, 1.0);

  if (uRayMode > 0 && (uStars > 0.001 || uDisc > 0.001 || uHalo > 0.001)) {
    vec2 R = uResolution / uFrame;
    vec2 p;
    float focal;
    if (uRayMode == 1) {
      p = (-R + 2.0 * gl_FragCoord.xy) / R.y;
      focal = 1.5;
    } else {
      p = (gl_FragCoord.xy + uParallax * uResolution.y) / R.y - 0.65 - vec2(0.0, uTilt);
      focal = 0.8;
    }
    vec3 rd = uCamera * normalize(vec3(p, focal));
    float above = smoothstep(-0.004, 0.012, rd.y);
    float moonness = smoothstep(0.3, 0.7, uNight);
    float hide = 0.0; // how much of the stars the disc covers

    // The light projected through the camera: round on screen whatever the
    // lens (the off-axis classic framing would stretch an angular disc).
    vec3 v = transpose(uCamera) * uSunDir;
    if (v.z > 0.0) {
      vec2 c = v.xy / v.z * focal;
      float rad = focal * sqrt(1.0 - uSunCos * uSunCos) / max(uSunCos, 1e-3);
      float dp = length(p - c);
      float d = dp / rad;
      float px = 2.0 / R.y;             // one output pixel in p units
      float clear = 1.0 - cover;
      // The disc first, over the sky as it is; then the halo round it.
      if (uDisc > 0.001 && d < 1.3) {
        float show = uDisc * pow(clear, 1.5) * above;
        // The sun: a white-hot core, the hour's colour at a darkened limb.
        float aaS = max(px / rad * 1.5, 0.05);
        float sunCore = 1.0 - smoothstep(1.0 - aaS, 1.0 + aaS, d);
        float mu = sqrt(max(0.0, 1.0 - d * d));
        vec3 sunCol = mix(uSunColor, vec3(1.0, 0.99, 0.96), 0.6 + 0.4 * mu) * (0.9 + 0.1 * mu) * 1.12;
        vec3 sunPix = mix(col, max(col, sunCol), sunCore);
        // The moon: crisp, at full resolution; its dark side hides the sky.
        vec4 mo = moon((p - c) / rad, max(px / rad * 1.2, 0.012));
        vec3 moonPix = mix(col, col * 0.35 + mo.rgb, mo.a);
        col = mix(col, mix(sunPix, moonPix, moonness), show);
        hide = mix(sunCore, mo.a, moonness) * show;
      }
      // Halo: a tight corona in disc radii and a wide angular bloom; it
      // reaches through cloud (lit cloud glows), the disc only through gaps.
      float corona = exp(-max(d - 1.0, 0.0) * mix(1.5, 1.05, moonness));
      float bloom = exp(-dp * mix(3.0, 2.6, moonness));
      float veil = exp(-dp * 0.85);
      vec3 sunHalo = uSunColor * (0.3 * corona + 0.18 * bloom) + uGlareColor * 0.1 * veil;
      vec3 moonHalo = mix(uSunColor, vec3(0.72, 0.82, 1.0), 0.5) * (0.32 * corona + 0.11 * bloom + 0.04 * veil);
      vec3 halo = uHalo * mix(sunHalo, moonHalo, moonness) * mix(1.0, 0.5, cover) * mix(0.35, 1.0, above);
      halo *= 1.0 - hide * moonness;
      col = 1.0 - (1.0 - col) * (1.0 - clamp(halo, 0.0, 1.0));
    }

    if (uStars > 0.001) {
      float sky = smoothstep(0.0, 0.12, rd.y) * (1.0 - cover) * (1.0 - hide);
      col += vec3(0.9, 0.94, 1.0) * stars(rd) * 1.6 * uStars * sky;
    }
  }

  float n = h21(gl_FragCoord.xy + fract(uTime * 7.31) * 517.0) - 0.5;
  col += n * (uGrain + 1.0 / 255.0);
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
