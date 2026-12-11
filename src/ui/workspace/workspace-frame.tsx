import type { WorkspaceFrameProps } from "./contracts";

/** 04 composes ordered DOM work with 03's optional renderer; no graphics download here. */
export function WorkspaceFrame({
  scene,
  children,
  supporting,
  sceneLabel = "River scene",
  writing = false,
}: WorkspaceFrameProps) {
  return (
    <div className="fz-workspace" data-writing={writing || undefined} data-scene={!!scene}>
      <div className="fz-workspace-work">{children}</div>
      {scene ? (
        <details className="fz-workspace-scene" open>
          <summary>{sceneLabel}</summary>
          <div className="fz-workspace-scene-body">{scene}</div>
        </details>
      ) : null}
      {supporting ? <aside className="fz-workspace-support">{supporting}</aside> : null}
    </div>
  );
}
