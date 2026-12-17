import { BrowserRouter } from 'react-router-dom'
import { QueryProvider } from './providers/QueryProvider'
import { RealtimeProvider } from './providers/RealtimeProvider'
import { ThemeProvider } from './providers/ThemeProvider'
import { AppRouter } from './routes/AppRouter'

export function App() {
  return (
    <QueryProvider>
      <BrowserRouter>
        <ThemeProvider>
          <RealtimeProvider>
            <AppRouter />
          </RealtimeProvider>
        </ThemeProvider>
      </BrowserRouter>
    </QueryProvider>
  )
}
