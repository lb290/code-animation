layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aUV;
layout(location=2) in vec4 aTint;
uniform mat4 uProj, uView;
out vec2 vUV; out vec3 vWorld; out vec4 vTint;
void main(){
  vWorld = aPos; vUV = aUV; vTint = aTint;
  gl_Position = uProj * uView * vec4(aPos, 1.0);
}
