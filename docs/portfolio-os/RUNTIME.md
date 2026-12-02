# Runtime contracts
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
