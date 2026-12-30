import { useState } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AppProviders } from './providers/AppProviders'
import { routes } from './router/routes'
import { createStore } from './store'

export function App() {
  const [store] = useState(() => createStore())
  const [router] = useState(() => createBrowserRouter(routes))
  return (
    <AppProviders store={store}>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
