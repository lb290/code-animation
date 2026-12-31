// Canvas 2D signage: unlit sRGB atlas + soft aerial fog + per-pass dim (CIELO day/night).
// The atlas is uploaded as RGBA8 (sRGB bytes) and decoded to linear here for the HDR scene target.
in vec2 vUV; in vec3 vWorld; in vec4 vTint;
uniform sampler2D uTex;
uniform vec3 uCamPos, uFogColor;
uniform float uFogDensity, uFogMax, uDim;
out vec4 oCol;
void main(){
  vec4 c = texture(uTex, vUV);
  if (c.a < 0.02) discard;
  // atlas is uploaded as RGBA8 (sRGB bytes): decode to linear for the HDR scene target
  vec3 col = pow(max(c.rgb, 0.0), vec3(2.2)) * vTint.rgb * vTint.a * uDim;
  float dist = length(uCamPos - vWorld);
  float fog = 1.0 - exp(-pow(dist * uFogDensity, 1.18));
  col = mix(col, uFogColor, clamp(fog, 0.0, uFogMax));
  oCol = vec4(col, 1.0);
}