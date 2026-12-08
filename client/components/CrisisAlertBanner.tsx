type CrisisAlertBannerProps = {
  title?: string;
  message?: string;
  onDismiss?: () => void;
  className?: string;
};

export function CrisisAlertBanner({
  title = "Crisis support is available",
  message = "If you or someone else may be in immediate danger, please reach out for help right away. You are not alone.",
  onDismiss,
  className = "",
}: CrisisAlertBannerProps) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border border-crisis/30 bg-crisis/5 p-4 ${className}`.trim()}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-crisis">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        </div>
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss crisis alert"
            className="rounded-full p-1 text-crisis transition-colors hover:bg-crisis/10"
          >
            <span aria-hidden="true">x</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
