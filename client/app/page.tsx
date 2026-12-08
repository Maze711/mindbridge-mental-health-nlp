import Link from "next/link";

export default function Home() {
  return (
    <section className="flex w-full flex-1 items-center px-6 py-16 sm:py-24 lg:px-12">
      <div className="grid w-full items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          An Intelligent Conversational Agent for Mental Health Support
        </h1>
        <div className="w-full">
          <p className="text-lg leading-8 text-foreground/80">
            Share how you feel and receive empathetic supportive responses,
            coping strategies, and gentle check-ins from an AI companion that
            knows when to point you toward real help.
          </p>
          <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className="flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
            >
              Start your wellness journey
            </Link>
            <Link
              href="/chat"
              className="flex h-12 w-full items-center justify-center rounded-full border border-border bg-transparent px-6 font-medium text-foreground transition-colors hover:bg-muted sm:w-auto"
            >
              Talk to the AI agent
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
