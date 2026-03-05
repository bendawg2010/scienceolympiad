import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Bishop England Science Olympiad Team Manager',
  description: 'Team management for Bishop England Science Olympiad',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
