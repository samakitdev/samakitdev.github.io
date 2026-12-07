import { useDeferredValue, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState } from '@/store'
import { setWordCounterInput } from '@/store/slices/wordCounterInputSlice'
import { countText, duration, READING_WPM, SPEAKING_WPM } from '@/utils/wordCount'
import { CopyButton, Pane, Panes, ToolPage, UploadButton } from './shared'
import { Textarea } from './ui/textarea'

export default function WordCounter() {
  const dispatch = useDispatch()
  const persisted = useSelector((state: RootState) => state.wordCounterInput.text)
  const [input, setInput] = useState(persisted)

  // Keeps typing responsive while a long text is counted.
  const deferred = useDeferredValue(input)
  const counts = useMemo(() => countText(deferred), [deferred])

  const update = (text: string) => {
    setInput(text)
    dispatch(setWordCounterInput(text))
  }

  const number = (n: number) => n.toLocaleString('en-US')
  const stats = [
    { label: 'Words', value: number(counts.words) },
    { label: 'Characters', value: number(counts.characters) },
    { label: 'Characters without spaces', value: number(counts.charactersNoSpaces) },
    { label: 'Sentences', value: number(counts.sentences) },
    { label: 'Paragraphs', value: number(counts.paragraphs) },
    { label: 'Reading time', value: duration(counts.words, READING_WPM) },
    { label: 'Speaking time', value: duration(counts.words, SPEAKING_WPM) },
  ]

  return (
    <ToolPage title="Word Counter" subtitle="Count words, characters and sentences as you type">
      <Panes>
        <Pane
          title="Text"
          actions={
            <>
              <UploadButton accept=".txt,.md,text/plain" onFile={async (file) => update(await file.text())} />
              {input && <CopyButton text={input} />}
            </>
          }
        >
          <Textarea aria-label="Text" placeholder="Type or paste your text" className="w-full flex-1 resize-none text-sm" value={input} onChange={(e) => update(e.target.value)} />
        </Pane>
        <Pane title="Counts">
          <dl className="grid flex-1 min-h-0 auto-rows-max grid-cols-2 gap-3 overflow-auto">
            {stats.map(({ label, value }) => (
              <div key={label} className="flex flex-col-reverse rounded-md border p-3">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </Pane>
      </Panes>
    </ToolPage>
  )
}
