import { preview } from 'vite'

export default async function serve() {
  const server = await preview({ preview: { host: '127.0.0.1', port: 45791, strictPort: true } })
  return async () => {
    await server.close()
  }
}
