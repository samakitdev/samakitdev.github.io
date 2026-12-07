import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Moon, Save, SaveOff, Sun, Wrench } from 'lucide-react'
import { useSelector, useDispatch } from 'react-redux'
import { toggleTheme } from '@/store/slices/themeSlice'
import { toggleRememberInputs } from '@/store/slices/prefsSlice'
import type { RootState } from '@/store'
import { Button } from './ui/button'

export default function Topbar() {
  const dark = useSelector((state: RootState) => state.theme.dark)
  const remember = useSelector((state: RootState) => state.prefs.rememberInputs)
  const dispatch = useDispatch()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return (
    <header className="flex h-14 items-center gap-3 border-b px-3 sm:px-6">
      <Wrench className="h-5 w-5 shrink-0 text-muted-foreground" />
      <Link to="/" className="truncate text-sm font-medium">SamaKit</Link>
      <div className="flex-1" />
      <Button
        variant="ghost"
        size="sm"
        className="gap-2 text-muted-foreground"
        aria-pressed={remember}
        aria-label="Save inputs"
        onClick={() => dispatch(toggleRememberInputs())}
        title={remember
          ? 'Inputs are saved in this browser. Click to stop saving them and delete the saved copies.'
          : 'Inputs are not saved. Click to save them in this browser.'}
      >
        {remember ? <Save className="h-4 w-4" /> : <SaveOff className="h-4 w-4" />}
        <span className="hidden sm:inline">{remember ? 'Saving inputs' : 'Not saving inputs'}</span>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => dispatch(toggleTheme())}
        title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>
    </header>
  )
}
