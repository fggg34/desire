'use client'

import ReactQuill from 'react-quill-new'
import 'react-quill-new/dist/quill.snow.css'

type Props = {
  id?: string
  value: string
  onChange: (html: string) => void
}

export function ProductDescriptionEditor({ id, value, onChange }: Props) {
  return (
    <div className="rounded-md border border-input bg-background">
      <ReactQuill
        id={id}
        theme="snow"
        value={value}
        onChange={onChange}
        className="[&_.ql-container]:min-h-[320px] [&_.ql-editor]:min-h-[320px] [&_.ql-editor]:text-sm [&_.ql-editor]:leading-relaxed [&_.ql-toolbar]:rounded-t-md [&_.ql-container]:rounded-b-md"
        modules={{
          toolbar: [
            [{ header: [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ color: [] }, { background: [] }],
            [{ list: 'ordered' }, { list: 'bullet' }],
            [{ align: [] }],
            ['blockquote', 'code-block'],
            ['link'],
            ['clean'],
          ],
        }}
      />
    </div>
  )
}
