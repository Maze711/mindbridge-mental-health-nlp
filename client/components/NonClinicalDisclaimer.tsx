type NonClinicalDisclaimerProps = {
  className?: string;
};

export function NonClinicalDisclaimer({ className = "" }: NonClinicalDisclaimerProps) {
  return (
    <p className={`text-xs leading-relaxed text-muted-foreground ${className}`.trim()}>
      MindBridge is a supportive wellness tool and is not a replacement for licensed clinical care.
    </p>
  );
}
