/** An indeterminate activity indicator for a pending application chunk. */
export function AppLoading({
  title,
}: {
  /** The app that is opening. It finishes the sentence “Opening …”. */
  title: string;
}) {
  return (
    <div
      role="status"
      className="app-loading flex min-h-32 flex-col items-center justify-center gap-3 app-label"
    >
      <span
        aria-hidden="true"
        className="activity-track relative block h-2 w-24 overflow-hidden border border-solid border-current"
      >
        <span className="absolute inset-y-0 left-0 w-1/3 bg-current" />
      </span>
      Opening {title}…
    </div>
  );
}
