import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Intel Images Classifier | AI-Powered Scene Recognition',
  description: 'Advanced CNN-based image classification for natural scenes - buildings, forests, glaciers, mountains, seas, and streets',
  keywords: 'image classification, CNN, deep learning, AI, TensorFlow, scene recognition',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
