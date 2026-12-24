# Runtime contracts

## Implemented surface

[Window runtime](../../packages/runtime/src/windows.ts) exports `createWindowRuntime` and `tileWindows`, plus the pure [geometry](../../packages/runtime/src/geometry.ts) functions for clamping, resizing by edge, snapping and first placement. The host supplies a fixed manifest list. Window state is ordered back to front. `launch` returns false for an unregistered ID and focuses an existing instance. Use `focus` to restore a minimized instance and `maximize` to toggle its size. `snap` takes `left`, `right` or `full`. `restore` undoes maximize first, then a snap. Both keep the floating bounds. `place` receives the available stage and clamps floating bounds. It also ends a snap. `close` removes the instance. `placeWindow` chooses the first bounds of a window with no saved position. `shownBounds` gives the on-screen bounds of a window in the floating layout. Tiling and compact presentation derive display bounds without overwriting saved geometry. The host owns [motion and focus transfer](DESIGN.md#window-motion).

## Target contracts

**Not implemented yet.** The following interfaces describe the intended extensions. Jobs, scheduler, IPC and multiple instances are outside the current implementation.

Framework-independent TypeScript; Zustand vanilla store is implementation detail. Public commands return typed results; immutable snapshots and subscriptions. React host maps app IDs to lazy loaders and per-app error boundaries.

```ts
interface Manifest { id: string; name: string; icon: string; instancePolicy: 'single'|'multiple'; window: {width:number;height:number;minWidth:number;minHeight:number;resizable:boolean}; fileAssociations?: readonly string[] }
interface Bounds { x:number; y:number; width:number; height:number }
interface WindowState { id:string; instanceId:string; bounds:Bounds; restoreBounds?:Bounds; mode:'floating'|'tiled'; status:'normal'|'minimized'|'maximized' }
interface Process { id:string; parentId?:string; status:'pending'|'running'|'completed'|'cancelled'|'failed'; startedAt:number; completedAt?:number; exitCode?:number }
```

Runtime API: register, launch, close instance, focus, minimize, maximize, restore, move, resize, setLayout; reject unknown IDs. Singleton launch focuses existing instance. Ordered window IDs and active ID are authoritative; active window must be visible. Closing focused window selects next visible window. Clamp geometry on viewport change; mobile presentation ignores floating geometry. Minimize does not terminate process. App lifecycle registered → starting → running → terminated/failed; cleanup subscriptions and timers on termination. Suspension optional, not implied by minimize.

Processes: spawn registered handler with AbortSignal, parent ID and output channels; cancel cooperatively; bounded output; terminal foreground waits, background returns job ID. Scheduler supports delayed/recurring registered tasks, no overlapping executions by default, cancellation and explicit missed-run policy (skip). Browser timers are best effort; no execution guarantee after tab closes or suspends. No persistence of jobs. IPC typed messages to registered recipients, bounded queues, reject unknown recipients, no arbitrary code. Events include application opened/closed, filesystem changed, preferences changed, process completed. Emit after successful state change; unsubscribe on cleanup. Monitor labels simulated metrics separately from real measurements.

Acceptance: singleton launch, focus order, resize clamping, layout switch, cancellation, scheduler fake-clock tests, IPC delivery/rejection, error isolation, resource cleanup and mobile navigation.
