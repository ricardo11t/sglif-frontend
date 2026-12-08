import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';

const RENDER_SCALE = 0.4;

const VERT_SRC = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAG_SRC = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uDark;

float hash(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  mat2 r = mat2(.8, .6, -.6, .8);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.02 + vec2(1.7, 9.2); a *= .5; }
  return v;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float ar = uRes.x / max(uRes.y, 1.0);
  vec2 p = vec2(uv.x * ar, uv.y) * 1.25;
  float t = uTime * .07;

  vec2 d = p - vec2(uMouse.x * ar, uMouse.y) * 1.25;
  float k = exp(-dot(d, d) * 1.6);
  p += vec2(-d.y, d.x) * k * .55;

  vec2 q = vec2(fbm(p + vec2(0., t)), fbm(p + vec2(5.2, 1.3) - t * .8));
  vec2 r = vec2(fbm(p + 3. * q + vec2(1.7, 9.2) + t * 1.2), fbm(p + 3. * q + vec2(8.3, 2.8) - t));
  float f = fbm(p + 2.6 * r + vec2(t * .4, -t * .3));

  float smoke = smoothstep(.3, .85, f);
  smoke *= smoke;
  float wisp = smoothstep(.55, .75, f) * (1. - smoothstep(.75, .95, f));
  float vein = (1. - smoothstep(.0, .045, abs(f - .58))) * smoothstep(.42, .62, r.y);

  // Supabase emerald vein (#4ADE80 dark / #006139 light)
  vec3 emeraldDark = vec3(.29, .87, .50);
  vec3 emeraldLight = vec3(.00, .38, .22);

  vec3 paper = vec3(.972, .976, .980);
  vec3 lit = mix(paper, vec3(.08, .10, .09), smoke * .88);
  lit = mix(lit, emeraldLight, vein * .78);
  lit += (1. - smoke) * wisp * .03;

  vec3 night = mix(vec3(.07, .07, .07), vec3(.05, .055, .05), uv.y);
  vec3 drk = night + vec3(.65, .72, .68) * smoke * .48 + vec3(.85) * wisp * .07;
  drk += emeraldDark * vein * .78;

  vec3 col = mix(lit, drk, uDark);
  col += (hash(gl_FragCoord.xy + fract(t)) - .5) / 255.;
  gl_FragColor = vec4(col, 1.);
}`;

@Component({
  selector: 'app-smoke-canvas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas aria-hidden="true" class="absolute inset-0 h-full w-full"></canvas>`,
})
export class SmokeCanvasComponent implements AfterViewInit {
  readonly dark = input<boolean>(true);

  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);

  private darkTarget = 1;
  private redrawFn: (() => void) | null = null;

  constructor() {
    effect(() => {
      this.darkTarget = this.dark() ? 1 : 0;
      this.redrawFn?.();
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) {
      return;
    }

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false });
    } catch {
      gl = null;
    }
    if (!gl) {
      return;
    }

    const compileShader = (type: number, source: string): WebGLShader | null => {
      const shader = gl!.createShader(type);
      if (!shader) return null;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      return shader;
    };

    const vert = compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const frag = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
    const program = gl.createProgram();
    if (!vert || !frag || !program) {
      return;
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'uRes');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uMouse = gl.getUniformLocation(program, 'uMouse');
    const uDark = gl.getUniformLocation(program, 'uDark');

    const reduceMotion =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const start = performance.now();
    const mouse = { x: 0.7, y: 0.4, tx: 0.7, ty: 0.4 };
    let shade = this.darkTarget;
    let time = 40;
    let rafId = 0;
    let lastFrame = 0;

    const draw = () => {
      gl!.uniform2f(uRes, canvas.width, canvas.height);
      gl!.uniform1f(uTime, time);
      gl!.uniform2f(uMouse, mouse.x, mouse.y);
      gl!.uniform1f(uDark, shade);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (now - lastFrame < 1000 / 30 - 2) {
        return;
      }
      const dt = Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;
      time = 40 + (now - start) / 1000;
      mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 2.2);
      mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 2.2);
      shade += (this.darkTarget - shade) * Math.min(1, dt * 3.5);
      draw();
    };

    const play = () => {
      cancelAnimationFrame(rafId);
      if (reduceMotion?.matches) {
        draw();
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };

    this.redrawFn = () => {
      if (!reduceMotion?.matches) {
        return;
      }
      shade = this.darkTarget;
      draw();
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        mouse.tx = (e.clientX - rect.left) / rect.width;
        mouse.ty = 1 - (e.clientY - rect.top) / rect.height;
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * RENDER_SCALE;
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl!.viewport(0, 0, canvas.width, canvas.height);
      draw();
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    resize();

    canvas.addEventListener('pointermove', onMove);
    reduceMotion?.addEventListener('change', play);
    play();

    this.destroyRef.onDestroy(() => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      reduceMotion?.removeEventListener('change', play);
      this.redrawFn = null;
    });
  }
}
