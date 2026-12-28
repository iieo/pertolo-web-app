import {
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  type Texture,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

const HEAD = 'precision highp float;varying vec2 vUv;uniform sampler2D tA;uniform vec2 uStep;\n';
const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

/** Scene, a soft copy for the miniature blur, glow of lamps, vignette. All in 8 bit, phones like that. */
export class Post {
  scene: WebGLRenderTarget;
  private readonly small: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly tiny: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly quad = new Mesh(new PlaneGeometry(2, 2));
  private readonly world = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly shared = {
    tA: { value: null as Texture | null },
    uStep: { value: new Vector2() },
  };
  readonly look = {
    tSoft: { value: null as Texture | null },
    tGlow: { value: null as Texture | null },
    /** Lower and upper edge of the sharp band and the width of the change, as shares of the height. */
    uBand: { value: new Vector2(0.12, 0.72) },
    uBlur: { value: 1 },
    uGlow: { value: 1 },
    uAspect: { value: 1 },
    uVeil: { value: 0.42 },
  };
  private readonly shrink: ShaderMaterial;
  private readonly glow: ShaderMaterial;
  private readonly blur: ShaderMaterial;
  private readonly final: ShaderMaterial;

  constructor(private readonly gl: WebGLRenderer) {
    const target = (samples = 0, depthBuffer = false) =>
      new WebGLRenderTarget(1, 1, {
        samples,
        depthBuffer,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        generateMipmaps: false,
      });
    this.scene = target(4, true);
    this.small = [target(), target()];
    this.tiny = [target(), target()];
    this.quad.frustumCulled = false;
    this.world.add(this.quad);
    const pass = (fragment: string, more = {}) =>
      new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: HEAD + fragment,
        uniforms: { ...this.shared, ...more },
        depthTest: false,
        depthWrite: false,
      });
    this.shrink = pass(
      `void main(){vec4 s=texture2D(tA,vUv+uStep*vec2(-1.,-1.))+texture2D(tA,vUv+uStep*vec2(1.,-1.))+texture2D(tA,vUv+uStep*vec2(-1.,1.))+texture2D(tA,vUv+uStep);gl_FragColor=s*.25;}`,
    );
    this.glow = pass(
      `void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec4 t=texture2D(tA,vUv+uStep*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.));s+=vec4(t.rgb*t.a,1.);}gl_FragColor=vec4(s.rgb*.5,1.);}`,
    );
    this.blur = pass(
      `void main(){vec4 s=texture2D(tA,vUv)*.227;s+=(texture2D(tA,vUv+uStep*1.385)+texture2D(tA,vUv-uStep*1.385))*.316;s+=(texture2D(tA,vUv+uStep*3.231)+texture2D(tA,vUv-uStep*3.231))*.0703;gl_FragColor=s;}`,
    );
    this.final = pass(
      `uniform sampler2D tSoft,tGlow;uniform vec2 uBand;uniform float uBlur,uGlow,uAspect,uVeil;
void main(){vec3 c=texture2D(tA,vUv).rgb,soft=texture2D(tSoft,vUv).rgb;
float far=smoothstep(uBand.y,uBand.y+.2,vUv.y)+smoothstep(uBand.x,uBand.x-.16,vUv.y)*.7;
c=mix(c,soft,clamp(far,0.,1.)*uBlur);
vec3 g=texture2D(tGlow,vUv).rgb;c=1.-(1.-c)*(1.-min(g*uGlow,vec3(.9)));
vec2 q=(vUv-.5)*vec2(min(1.2,uAspect),1.);c*=1.-smoothstep(.34,.92,length(q))*uVeil;
c+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.;
gl_FragColor=vec4(c,1.);}`,
      this.look,
    );
  }

  resize(w: number, h: number, samples: number): void {
    if (this.scene.samples !== samples) {
      this.scene.dispose();
      this.scene.samples = samples;
    }
    this.scene.setSize(w, h);
    for (const t of this.small) t.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
    for (const t of this.tiny) t.setSize(Math.max(1, w >> 4), Math.max(1, h >> 4));
    this.look.uAspect.value = w / h;
  }

  render(): void {
    const [s0, s1] = this.small;
    const [t0, t1] = this.tiny;
    this.draw(this.shrink, this.scene, s0, 1, 1);
    this.draw(this.glow, s0, t0, 1, 1);
    this.draw(this.blur, t0, t1, 1, 0);
    this.draw(this.blur, t1, t0, 0, 1);
    this.draw(this.blur, t0, t1, 2.2, 0);
    this.draw(this.blur, t1, t0, 0, 2.2);
    this.draw(this.blur, s0, s1, 1, 0);
    this.draw(this.blur, s1, s0, 0, 1);
    this.look.tSoft.value = s0.texture;
    this.look.tGlow.value = t0.texture;
    this.draw(this.final, this.scene, null, 0, 0);
  }

  private draw(
    material: ShaderMaterial,
    from: WebGLRenderTarget,
    to: WebGLRenderTarget | null,
    x: number,
    y: number,
  ): void {
    this.shared.tA.value = from.texture;
    this.shared.uStep.value.set(x / from.width, y / from.height);
    this.quad.material = material;
    this.gl.setRenderTarget(to);
    this.gl.render(this.world, this.camera);
  }

  dispose(): void {
    for (const t of [this.scene, ...this.small, ...this.tiny]) t.dispose();
    for (const m of [this.shrink, this.glow, this.blur, this.final]) m.dispose();
    this.quad.geometry.dispose();
  }
}
