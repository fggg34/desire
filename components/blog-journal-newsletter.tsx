export type BlogJournalNewsletterCopy = {
  eyebrow: string
  title: string
  lead: string
  placeholder: string
  buttonLabel: string
}

export function BlogJournalNewsletter({ copy }: { copy?: Partial<BlogJournalNewsletterCopy> }) {
  void copy
  return null
}
