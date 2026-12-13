import { Component, lazy, Suspense, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

// The WebGL shader is loaded only when it can actually run, keeping it out of the main bundle.
const MeshGradient = lazy(() => import('@paper-design/shaders-react').then((m) => ({ default: m.MeshGradient })));

let webgl2: boolean | undefined;
/** True only if a WebGL2 context can really be created (it can exist yet be disabled). Checked once. */
function canUseWebGL(): boolean {
  if (webgl2 !== undefined) return webgl2;
  try {
    webgl2 =
      typeof window !== 'undefined' &&
      typeof window.WebGL2RenderingContext === 'function' &&
      !!document.createElement('canvas').getContext('webgl2');
  } catch {
    webgl2 = false;
  }
  return webgl2;
}

/** If the shader fails at runtime anyway, show the static gradient instead of nothing. */
class ShaderBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const BRAND_COLORS = ['#1b1a17', '#ff5a36', '#5b3df5', '#2a2722'];

/**
 * A slow, living mesh gradient for hero surfaces (the role Osmo-style
 * backgrounds play), rendered with @paper-design/shaders-react as in beUI's
 * shader background. Falls back to a static gradient without WebGL, and
 * holds still for reduced-motion users.
 */
export function AmbientBackground({ className = '' }: { className?: string }) {
  const reduceMotion = useReducedMotion();
  const fallback = <div className="h-full w-full bg-[radial-gradient(ellipse_at_70%_30%,#ff5a3655,transparent_60%),radial-gradient(ellipse_at_20%_80%,#5b3df540,transparent_55%)]" />;

  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {canUseWebGL() ? (
        <ShaderBoundary fallback={fallback}>
        <Suspense fallback={fallback}>
          <MeshGradient
            colors={BRAND_COLORS}
            distortion={0.85}
            swirl={0.25}
            grainOverlay={0.18}
            speed={reduceMotion ? 0 : 0.25}
            style={{ width: '100%', height: '100%' }}
          />
        </Suspense>
        </ShaderBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}
