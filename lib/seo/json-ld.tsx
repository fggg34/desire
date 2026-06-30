type JsonLdProps = {
  data: Record<string, unknown> | Record<string, unknown>[]
  id?: string
}

function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

/** Renders schema.org JSON-LD for crawlers and AI indexers. */
export function JsonLd({ data, id }: JsonLdProps) {
  const payload = Array.isArray(data) ? data : [data]
  const json = payload.length === 1 ? payload[0] : payload
  return (
    <script
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(json) }}
    />
  )
}
