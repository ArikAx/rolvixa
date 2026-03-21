import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  allowedDevOrigins: ['172.26.240.1'],
  serverExternalPackages: ['pg', '@prisma/adapter-pg', '@node-rs/argon2', 'pdfjs-dist', 'pdfjs-dist/legacy/build/pdf.mjs'],
  turbopack: {
    resolveExtensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json'],
  },
  webpack(config, { isServer }) {
    if (isServer) {
      config.resolve ??= {}
      config.resolve.extensionAlias = {
        '.js': ['.ts', '.tsx', '.js', '.jsx'],
        '.mjs': ['.mts', '.mjs'],
        '.cjs': ['.cts', '.cjs'],
      }
    }
    return config
  },
}

export default nextConfig
