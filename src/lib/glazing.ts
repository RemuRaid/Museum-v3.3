import * as T from "three";

// A view-dependent sky reflection for large panes, with no extra render pass.
export function glazing() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { tint: { value: new T.Color("#aecbda") } },
    vertexShader: `
      varying vec3 viewPoint;
      varying vec3 viewNormal;
      varying vec2 paneUv;
      void main() {
        vec4 point = modelViewMatrix * vec4(position, 1.);
        viewPoint = point.xyz;
        viewNormal = normalize(normalMatrix * normal);
        paneUv = uv;
        gl_Position = projectionMatrix * point;
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      varying vec3 viewPoint;
      varying vec3 viewNormal;
      varying vec2 paneUv;
      void main() {
        vec3 eye = normalize(-viewPoint);
        vec3 normal = normalize(gl_FrontFacing ? viewNormal : -viewNormal);
        float rim = pow(1. - abs(dot(eye, normal)), 3.);
        vec3 reflectedView = reflect(-eye, normal);
        // A view-space direction rotated into world space.
        vec3 reflection = vec3(dot(viewMatrix[0].xyz, reflectedView),
          dot(viewMatrix[1].xyz, reflectedView), dot(viewMatrix[2].xyz, reflectedView));
        float haze = .5 + .5 * sin(reflection.x * 11. + sin(reflection.z * 7.) + reflection.y * 12.);
        float glint = pow(haze, 5.) * .55 + .45 * smoothstep(.22, .32, reflection.y);
        float grain = sin(paneUv.x * 1470.) * sin(paneUv.y * 680.) * .012;
        vec3 color = mix(tint, vec3(.93,.96,1.), glint * .77);
        gl_FragColor = vec4(color, clamp(.085 + .29 * rim + .15 * glint + grain, 0., .53));
        #include <colorspace_fragment>
      }
    `,
  });
}
