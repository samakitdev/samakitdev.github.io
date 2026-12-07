import { useEffect } from 'react'
import { Moon, PanelLeft, Save, SaveOff, Search, Star, Sun } from 'lucide-react'
import { useSelector, useDispatch } from 'react-redux'
import { toggleTheme } from '@/store/slices/themeSlice'
import { toggleRememberInputs } from '@/store/slices/prefsSlice'
import { starToggled } from '@/store/slices/toolListsSlice'
import type { ToolConfig } from '@/config/tools'
import { cn } from '@/lib/utils'
import type { RootState } from '@/store'
import { Button } from './ui/button'

export default function Topbar({ tool, onMenu, onSearch }: {
  tool?: ToolConfig
  onMenu: () => void
  onSearch: () => void
}) {
  const starred = useSelector((state: RootState) => !!tool && state.toolLists.starred.includes(tool.id))
  const dark = useSelector((state: RootState) => state.theme.dark)
  const remember = useSelector((state: RootState) => state.prefs.rememberInputs)
  const dispatch = useDispatch()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b px-2 sm:gap-2 sm:px-4">
      <Button variant="ghost" size="icon" aria-label="Toggle menu" title="Toggle menu" onClick={onMenu}>
        <PanelLeft className="h-4 w-4" />
      </Button>
      <span className="truncate text-sm font-medium">{tool?.label ?? 'SamaKit'}</span>
      {tool && (
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 text-muted-foreground"
          aria-pressed={starred}
          aria-label="Star this tool"
          title={starred ? 'Remove from starred' : 'Add to starred'}
          onClick={() => dispatch(starToggled(tool.id))}
        >
          <Star className={cn('h-4 w-4', starred && 'fill-current text-foreground')} />
        </Button>
      )}
      <div className="flex-1" />
      <Button variant="ghost" size="icon" className="md:hidden" aria-label="Search tools" onClick={onSearch}>
        <Search className="h-4 w-4" />
      </Button>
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
