import { useState } from 'react'
import { attempt } from '@/utils/attempt'
import { describeCidr } from '@/utils/cidr'
import { ErrorText, fieldClass, Rows, Toolbar, ToolPage } from './shared'

export default function CidrCalculator() {
  const [input, setInput] = useState('192.168.1.10/24')
  const { value, error } = attempt(input, () => describeCidr(input))

  return (
    <ToolPage title="IP / CIDR Calculator" subtitle="Find a subnet's range, mask and host count">
      <Toolbar>
        <input
          aria-label="Address and prefix"
          className={`${fieldClass} min-w-0 flex-1 font-mono`}
          placeholder="192.168.1.10/24 or 2001:db8::1/64"
          spellCheck={false}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </Toolbar>
      <ErrorText>{error}</ErrorText>
      {value && <Rows rows={value} />}
    </ToolPage>
  )
}
