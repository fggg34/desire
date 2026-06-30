import Image from 'next/image'
import Link from 'next/link'
import { Gift, Truck, Star } from 'lucide-react'

const perks = [
  { icon: Star, title: 'Earn Points', desc: '1 point per 1 Lek spent' },
  { icon: Gift, title: 'Exclusive Rewards', desc: 'Redeem for products & samples' },
  { icon: Truck, title: 'Member Shipping', desc: 'Free delivery from 4,000 Lek' },
]

export function LoyaltyBanner() {
  return (
    <section className="relative overflow-hidden my-4 mx-6 md:mx-10" aria-label="Loyalty program">
      <div className="relative">
        <Image
          src="/images/loyalty-bg.jpg"
          alt=""
          fill
          aria-hidden="true"
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-beige/80" />
        <div className="relative max-w-6xl mx-auto px-8 py-16 md:py-20">
          <div className="text-center mb-12">
            <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground mb-3">Members</p>
            <h2 className="font-serif text-4xl md:text-5xl font-light mb-4">
              Join the Loyalty Club
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
              Earn points on every purchase and unlock exclusive benefits, early access to new arrivals, and complimentary samples.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {perks.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center">
                <div className="inline-flex items-center justify-center w-10 h-10 border border-foreground/20 mb-4">
                  <Icon size={18} className="text-foreground" />
                </div>
                <h3 className="font-medium text-sm tracking-wide mb-1">{title}</h3>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center">
            <Link
              href="/login"
              className="inline-block bg-foreground text-background text-xs tracking-[0.25em] uppercase px-10 py-4 hover:bg-foreground/85 transition-colors"
            >
              Become a Member
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
