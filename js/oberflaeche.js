// Bringt die Muster aus muster.js auf Häuser, Pflanzen, Boden und Straßen.
// Alle Kacheln liegen in einem einzigen Bildstapel. So reicht ein Stoff für ein ganzes Haus, und es gibt keine zusätzlichen Zeichenaufrufe.
import * as THREE from '../lib/three.module.js';
import { MUSTER, NAMEN, NUMMER, KACHEL, kachelBild } from './muster.js';

let stapel;
function bildstapel() {
  if (stapel) return stapel;
  const groesse = KACHEL * KACHEL * 4, daten = new Uint8Array(groesse * NAMEN.length);
  NAMEN.forEach((name, i) => kachelBild(name, daten.subarray(i * groesse, (i + 1) * groesse)));
  stapel = new THREE.DataArrayTexture(daten, KACHEL, KACHEL, NAMEN.length);
  stapel.wrapS = stapel.wrapT = THREE.RepeatWrapping; stapel.magFilter = THREE.LinearFilter; stapel.minFilter = THREE.LinearMipmapLinearFilter;
  stapel.generateMipmaps = true; stapel.anisotropy = 8; stapel.needsUpdate = true;
  return stapel;
}

const LESEN = {
  // je Körper: Eckwert muster = [quer, hoch, Nummer], siehe verschmelze() in formen.js
  teile: { vor: 'attribute vec3 muster; varying vec3 vMuster;', ecke: 'vMuster = muster;', kopf: 'varying vec3 vMuster;',
    lies: 'mOrt = vMuster.xy; mWert = texture(musterBild, vec3(mOrt, floor(vMuster.z + 0.5)));' },
  // Gelände: von oben aufgelegt, an steilen Stellen Fels von der Seite; grobe zweite Lage gegen sichtbare Wiederholung
  boden: { vor: 'attribute float fels; varying float vFels; varying vec3 vWelt; varying vec3 vSteil;', ecke: 'vFels = fels; vWelt = position; vSteil = abs(normal);', kopf: 'varying float vFels; varying vec3 vWelt; varying vec3 vSteil; uniform vec4 lagen;',
    lies: `mOrt = vWelt.xz / lagen.y; mWert = texture(musterBild, vec3(mOrt, lagen.x));
      float grob = texture(musterBild, vec3(mOrt.yx * 0.13, lagen.x)).r; mWert.r *= 0.55 + 0.9 * grob;
      vec3 felsX = texture(musterBild, vec3(vWelt.zy / lagen.w, lagen.z)).rgb, felsZ = texture(musterBild, vec3(vWelt.xy / lagen.w, lagen.z)).rgb;
      vec3 felsY = texture(musterBild, vec3(vWelt.xz / lagen.w, lagen.z)).rgb;
      mWert.rgb = mix(mWert.rgb, mix(mix(felsZ, felsX, vSteil.x / max(vSteil.x + vSteil.z, 0.001)), felsY, smoothstep(0.8, 0.95, vSteil.y)), vFels);` },
  strasse: { vor: 'varying vec3 vWelt;', ecke: 'vWelt = position;', kopf: 'varying vec3 vWelt; uniform vec4 lagen;', lies: 'mOrt = vWelt.xz / lagen.y; mWert = texture(musterBild, vec3(mOrt, lagen.x));' },
};
/** Erweitert einen MeshStandardMaterial um Muster. art: teile, boden oder strasse; lagen: Namen der Muster für boden und strasse. */
export function bemustere(stoff, art = 'teile', lagen = []) {
  const { vor, ecke, kopf, lies } = LESEN[art], [a = 'glatt', b = 'fels'] = lagen;
  stoff.onBeforeCompile = s => {
    s.uniforms.musterBild = { value: bildstapel() }; s.uniforms.lagen = { value: new THREE.Vector4(NUMMER[a], MUSTER[a].gross, NUMMER[b], MUSTER[b].gross) };
    s.vertexShader = `${vor}\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n${ecke}`);
    s.fragmentShader = `uniform sampler2DArray musterBild; ${kopf}\n${s.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec2 mOrt; vec4 mWert; ${lies}\ndiffuseColor.rgb *= mWert.r * 2.0;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= mWert.a;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 ox = dFdx(mOrt), oy = dFdy(mOrt);
          vec3 q1 = cross(py, normal), q0 = cross(normal, px), t = q1 * ox.x + q0 * oy.x, h = q1 * ox.y + q0 * oy.y; float g = max(dot(t, t), dot(h, h));
          if (g > 0.0) { vec2 r = mWert.gb * 2.0 - 1.0; g = inversesqrt(g); normal = normalize(normal + (t * r.x + h * r.y) * g); } }`);
  };
  stoff.customProgramCacheKey = () => 'muster-' + art;
  return stoff;
}
