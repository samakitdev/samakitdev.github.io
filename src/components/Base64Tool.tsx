import { useState, useCallback, useMemo, useRef } from 'react'
import { ArrowRight, Copy, Download, Trash2, Repeat, FileUp, Image as ImageIcon, Type } from 'lucide-react'
import { useSelector, useDispatch } from 'react-redux'
import { setBase64Input } from '@/store/slices/base64InputSlice'
import { setBase64Mode, setInputType } from '@/store/slices/base64UiSlice'
import type { RootState } from '@/store'
import { copyText } from '@/lib/clipboard'
import { downloadText, takeFile } from '@/lib/files'
import { decodeText, encodeText, toImageDataUrl } from '@/utils/base64'
import { Button } from './ui/button'
import { Textarea } from './ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { cn } from '@/lib/utils'

export default function Base64Tool() {
  const dispatch = useDispatch()
  const persistedInput = useSelector((state: RootState) => state.base64Input.text)
  const persistedMode = useSelector((state: RootState) => state.base64Ui.mode)
  const persistedInputType = useSelector((state: RootState) => state.base64Ui.inputType)
  const [input, setInput] = useState(persistedInput)
  const [mode, setMode] = useState<'encode' | 'decode'>(persistedMode)
  const [inputType, setInputTypeState] = useState<'text' | 'image'>(persistedInputType)
  const fileRef = useRef<HTMLInputElement>(null)

  const { output, error } = useMemo(() => {
    if (!input) return { output: '', error: null }
    if (inputType === 'image') {
      const invalid = mode === 'decode' && !toImageDataUrl(input)
      return { output: input, error: invalid ? 'Not a recognised image' : null }
    }
    try {
      return { output: mode === 'encode' ? encodeText(input) : decodeText(input), error: null }
    } catch (e) {
      return { output: '', error: (e as Error).message }
    }
  }, [input, mode, inputType])

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = takeFile(e)
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      setInput(dataUrl)
      dispatch(setBase64Input(dataUrl))
    }
    reader.readAsDataURL(file)
  }, [dispatch])

  const handleSwap = useCallback(() => {
    setInput(output)
    dispatch(setBase64Input(output))
  }, [output, dispatch])

  const handleClear = useCallback(() => {
    setInput('')
    dispatch(setBase64Input(''))
  }, [dispatch])

  const handleInputTypeChange = useCallback((t: 'text' | 'image') => {
    setInputTypeState(t)
    dispatch(setInputType(t))
    setInput('')
    dispatch(setBase64Input(''))
  }, [dispatch])

  const previewUrl = inputType === 'image' && mode === 'decode' ? toImageDataUrl(input) : null

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Base64 Encoder / Decoder</h1>
        <p className="text-sm text-muted-foreground">Encode text to Base64 or decode Base64 back to text</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Input</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center rounded-md border p-0.5">
                <button
                  className={cn('px-2 py-1 text-xs rounded-sm', inputType === 'text' && 'bg-muted font-medium')}
                  onClick={() => handleInputTypeChange('text')}
                >
                  <Type className="h-3.5 w-3.5 inline mr-1" />
                  Text
                </button>
                <button
                  className={cn('px-2 py-1 text-xs rounded-sm', inputType === 'image' && 'bg-muted font-medium')}
                  onClick={() => handleInputTypeChange('image')}
                >
                  <ImageIcon className="h-3.5 w-3.5 inline mr-1" />
                  Image
                </button>
              </div>
              <SeparatorDot />
              <Button
                variant={mode === 'encode' ? 'default' : 'outline'}
                size="sm"
                onClick={() => { setMode('encode'); dispatch(setBase64Mode('encode')) }}
              >
                Encode
              </Button>
              <Button
                variant={mode === 'decode' ? 'default' : 'outline'}
                size="sm"
                onClick={() => { setMode('decode'); dispatch(setBase64Mode('decode')) }}
              >
                Decode
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col">
            {inputType === 'text' ? (
              <Textarea
                placeholder={mode === 'encode' ? 'Enter text to encode...' : 'Enter Base64 to decode...'}
                className="flex-1 min-h-0 w-full resize-none font-mono text-sm"
                value={input}
                onChange={(e) => { setInput(e.target.value); dispatch(setBase64Input(e.target.value)) }}
              />
            ) : mode === 'encode' ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 rounded-md border-2 border-dashed p-6">
                <ImageIcon className="h-10 w-10 text-muted-foreground" />
                <p className="text-sm text-muted-foreground text-center">Upload an image to encode as Base64</p>
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                  <FileUp className="h-4 w-4" />
                  Choose Image
                </Button>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
                {input && (
                  <div className="w-full">
                    <img src={input} alt="" className="max-h-32 rounded object-contain mx-auto" />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col gap-3 min-h-0">
                <Textarea
                  placeholder="Paste Base64 data URL or raw Base64..."
                  className="flex-1 min-h-0 w-full resize-none font-mono text-sm"
                  value={input}
                  onChange={(e) => { setInput(e.target.value); dispatch(setBase64Input(e.target.value)) }}
                />
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} className="shrink-0">
                  <FileUp className="h-4 w-4" />
                  Upload Image
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Output</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => copyText(output)} disabled={!output}>
                <Copy className="h-4 w-4" />
                Copy
              </Button>
              <Button variant="outline" size="sm" onClick={() => downloadText(output, 'output.txt')} disabled={!output}>
                <Download className="h-4 w-4" />
                Download
              </Button>
              <Button variant="outline" size="sm" onClick={handleSwap} disabled={!output}>
                <Repeat className="h-4 w-4" />
                Swap
              </Button>
              <Button variant="outline" size="sm" onClick={handleClear}>
                <Trash2 className="h-4 w-4" />
                Clear
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col">
            <Textarea
              readOnly
              placeholder="Output will appear here..."
              className={cn('w-full resize-none font-mono text-sm', previewUrl ? 'h-32 shrink-0' : 'flex-1 min-h-0')}
              value={output}
            />
            {previewUrl && (
              <div className="flex-1 min-h-0 mt-3 rounded-md border bg-muted/30 flex items-center justify-center p-3">
                <img src={previewUrl} alt="" className="max-h-full max-w-full object-contain" />
              </div>
            )}
            {error && (
              <div className="mt-2 shrink-0">
                <Badge variant="destructive">{error}</Badge>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-center shrink-0">
        <ArrowRight className="h-5 w-5 text-muted-foreground" />
      </div>
    </div>
  )
}

function SeparatorDot() {
  return <span className="h-1 w-1 rounded-full bg-muted-foreground/30" />
}
