import { defineConfig } from 'astro/config'

export default defineConfig({
  output: 'static',
  site: process.env.SITE_URL || 'https://wine-to-three-website.vercel.app',
  devToolbar: { enabled: false },
})
