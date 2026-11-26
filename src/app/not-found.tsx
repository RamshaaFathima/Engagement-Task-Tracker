import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-rose-gold-ivory">
      <div className="text-center px-4">
        <h1 className="text-6xl font-semibold text-rose-gold-primary mb-4">404</h1>
        <h2 className="text-xl font-medium text-charcoal mb-2">Page not found</h2>
        <p className="text-muted-grey mb-8">
          The page you&apos;re looking for doesn&apos;t exist.
        </p>
        <Button asChild>
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  )
}
