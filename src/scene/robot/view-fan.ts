import { CircleGeometry, Color, Matrix4, Mesh, ShaderMaterial, type Group } from "three";

import { HALF_PI } from "../math";

const RANGE = 430;
const ANGLE = 0.56;
const SEARCHING = new Color(1, 0.74, 0.32);
const FOUND = new Color(0.36, 0.95, 0.6);

/** Shows on the floor what the robot's camera sees; it turns green when an item is inside. */
export class ViewFan {
  private readonly uniforms = { o: { value: 0 }, c: { value: SEARCHING.clone() } };
  private readonly mesh: Mesh;
  private readonly home = new Matrix4().makeRotationX(-HALF_PI).setPosition(0, 1.4, 150);

  constructor(group: Group) {
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: this.uniforms,
      vertexShader:
        "varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "uniform float o;uniform vec3 c;varying vec2 p;void main(){float d=length(p)/430.,a=abs(atan(p.x,-p.y))/.56,w=fwidth(d)*1.6,yay=0.;for(int i=1;i<4;i++)yay=max(yay,1.-smoothstep(w*.6,w*1.6,abs(d-float(i)*.32)));float ke=smoothstep(1.,.93,a),k=(.5*(1.-d)+.62*yay*(1.-.5*d)+.45*smoothstep(.93,.985,a)*(1.-d))*ke*smoothstep(1.,.9,d);gl_FragColor=vec4(c,k*o);}",
    });
    material.extensions.derivatives = true;
    this.mesh = new Mesh(new CircleGeometry(RANGE, 48, -HALF_PI - ANGLE, ANGLE * 2), material);
    this.mesh.matrixAutoUpdate = false;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 1;
    group.add(this.mesh);
  }

  show(robot: Matrix4, opacity: number, found: boolean) {
    this.mesh.visible = opacity > 0.01;
    if (!this.mesh.visible) return;
    this.mesh.matrix.multiplyMatrices(robot, this.home);
    this.uniforms.o.value = opacity;
    this.uniforms.c.value.copy(found ? FOUND : SEARCHING);
  }
}
